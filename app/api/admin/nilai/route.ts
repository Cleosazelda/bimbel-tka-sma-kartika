import { angka, statusTopik } from "@/lib/aturan";
import { pengguna, tolak } from "@/lib/masuk";
import { baca } from "@/lib/sheets";

/** Mengambil riwayat nilai satu siswa (id_akun) atau rekap nilai satu kelas (id_kelas). */
export async function GET(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const url = new URL(req.url);
  const idAkun = url.searchParams.get("id_akun") ?? "";
  const idKelas = url.searchParams.get("id_kelas") ?? "";
  if (!idAkun && !idKelas) return tolak("Pilih siswa atau kelas.");

  const [atur, akun, anggota, kelas, mapel, topik, submateri, sesi] = await baca(
    "PENGATURAN", "AKUN", "ANGGOTA", "KELAS", "MAPEL", "TOPIK", "SUBMATERI", "SESI",
  );
  const a = angka(atur);
  const topikAktif = topik.filter((t) => t.status !== "arsip").sort((x, y) => Number(x.urutan) - Number(y.urutan));
  const topikMap = new Map(topik.map((t) => [t.id_topik, t]));
  const subMap = new Map(submateri.map((s) => [s.id_submateri, s]));
  const mapelMap = new Map(mapel.map((m) => [m.id_mapel, m.nama_mapel]));

  if (idAkun) {
    const siswa = akun.find((x) => x.id_akun === idAkun && x.peran === "siswa");
    if (!siswa) return tolak("Siswa tidak ditemukan.", 404);
    const sesiku = sesi
      .filter((s) => s.id_akun === idAkun)
      .sort((x, y) => y.waktu_selesai.localeCompare(x.waktu_selesai));

    const ringkasanTopik = topikAktif.map((t) => {
      const st = statusTopik(sesiku, t.id_topik, a);
      return {
        id_topik: t.id_topik,
        nama_topik: t.nama_topik,
        mapel: mapelMap.get(t.id_mapel) ?? t.id_mapel,
        status_topik: t.status,
        lulus: st.lulus,
        percobaan: st.percobaan,
        nilaiTerakhir: st.nilaiTerakhir,
        perluBantuan: st.perluBantuan,
      };
    });

    const riwayat = sesiku.map((s) => ({
      id_sesi: s.id_sesi,
      topik: topikMap.get(s.id_topik)?.nama_topik ?? s.id_topik,
      submateri: s.id_submateri ? (subMap.get(s.id_submateri)?.nama_submateri ?? s.id_submateri) : "",
      jenis: s.jenis,
      percobaan_ke: s.percobaan_ke,
      jumlah_benar: Number(s.jumlah_benar),
      jumlah_soal: Number(s.jumlah_soal),
      nilai: Number(s.nilai),
      lulus: s.lulus === "ya",
      waktu_selesai: s.waktu_selesai,
    }));

    return Response.json({
      siswa: { id_akun: siswa.id_akun, nama: siswa.nama, nis: siswa.nis ?? "", username: siswa.username },
      ringkasanTopik,
      riwayat,
    });
  }

  const kls = kelas.find((k) => k.id_kelas === idKelas);
  if (!kls) return tolak("Kelas tidak ditemukan.", 404);
  const anggotaKelas = anggota
    .filter((m) => m.id_kelas === idKelas)
    .sort((x, y) => Number(x.no_absen) - Number(y.no_absen));
  const akunMap = new Map(akun.filter((x) => x.peran === "siswa").map((x) => [x.id_akun, x]));

  const daftarTopik = topikAktif.filter((t) => t.status === "aktif" && (!kls.tingkat || t.tingkat === kls.tingkat));
  const rekap = anggotaKelas.flatMap((m) => {
    const s = akunMap.get(m.id_akun);
    if (!s) return [];
    const sesiku = sesi.filter((x) => x.id_akun === s.id_akun);
    const nilaiPerTopik = daftarTopik.map((t) => {
      const st = statusTopik(sesiku, t.id_topik, a);
      return {
        id_topik: t.id_topik,
        lulus: st.lulus,
        nilai: st.nilaiTerakhir,
        percobaan: st.percobaan,
        perluBantuan: st.perluBantuan,
      };
    });
    return [{
      id_akun: s.id_akun,
      no_absen: m.no_absen,
      nis: s.nis ?? "",
      nama: s.nama,
      nilaiPerTopik,
    }];
  });

  return Response.json({
    kelas: kls,
    topik: daftarTopik.map((t) => ({ id_topik: t.id_topik, nama_topik: t.nama_topik, id_mapel: t.id_mapel })),
    rekap,
  });
}
