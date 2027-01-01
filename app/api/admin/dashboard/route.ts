import { angka, statusTopik, teksPengaturan } from "@/lib/aturan";
import { pengguna, tolak } from "@/lib/masuk";
import { baca } from "@/lib/sheets";

/** Ringkasan KPI admin: siswa aktif, rata-rata nilai per topik, dan siswa berstatus Perlu bantuan. */
export async function GET(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const url = new URL(req.url);
  const filterKelas = url.searchParams.get("id_kelas") ?? "";
  const filterTA = url.searchParams.get("tahun_ajaran") ?? "";

  const [atur, kelas, anggota, akun, topik, sesi] = await baca("PENGATURAN", "KELAS", "ANGGOTA", "AKUN", "TOPIK", "SESI");
  const a = angka(atur);
  const tahunAjaranAktif = teksPengaturan(atur, "tahun_ajaran_aktif");
  const taDipakai = filterTA === "semua" ? "" : filterTA || tahunAjaranAktif;

  const kelasCocok = new Map(
    kelas
      .filter((k) => (!taDipakai || k.tahun_ajaran === taDipakai) && (!filterKelas || k.id_kelas === filterKelas))
      .map((k) => [k.id_kelas, k]),
  );

  const anggotaCocok = anggota.filter((m) => kelasCocok.has(m.id_kelas));
  const akunMap = new Map(akun.filter((x) => x.peran === "siswa").map((x) => [x.id_akun, x]));

  const siswaTerfilter = anggotaCocok
    .flatMap((m) => {
      const ak = akunMap.get(m.id_akun);
      if (!ak) return [];
      const status = ak.status_akun || (ak.aktif === "tidak" ? "nonaktif" : "aktif");
      return [
        {
          id_akun: ak.id_akun,
          nama: ak.nama,
          nis: ak.nis ?? "",
          status_akun: status,
          id_kelas: m.id_kelas,
          nama_kelas: kelasCocok.get(m.id_kelas)?.nama_kelas ?? m.id_kelas,
          tingkat: kelasCocok.get(m.id_kelas)?.tingkat ?? "",
        },
      ];
    });

  const idSiswaAktif = new Set(siswaTerfilter.filter((s) => s.status_akun === "aktif").map((s) => s.id_akun));
  const idSiswaSemua = new Set(siswaTerfilter.map((s) => s.id_akun));
  const tingkatTerfilter = new Set([...kelasCocok.values()].map((k) => k.tingkat).filter(Boolean));

  const topikAktif = topik
    .filter((t) => t.status === "aktif" && (!tingkatTerfilter.size || tingkatTerfilter.has(t.tingkat)))
    .sort((x, y) => Number(x.urutan) - Number(y.urutan));
  const idTopikAktif = new Set(topikAktif.map((t) => t.id_topik));
  const pretestTerfilter = sesi.filter(
    (s) => s.jenis === "pretest" && idSiswaSemua.has(s.id_akun) && idTopikAktif.has(s.id_topik),
  );

  const rataRataPerTopik = topikAktif.map((t) => {
    const daftar = pretestTerfilter.filter((s) => s.id_topik === t.id_topik);
    const rata = daftar.length ? Math.round(daftar.reduce((sum, x) => sum + Number(x.nilai), 0) / daftar.length) : null;
    return {
      id_topik: t.id_topik,
      nama_topik: t.nama_topik,
      id_mapel: t.id_mapel,
      tingkat: t.tingkat,
      rata_rata: rata,
      jumlah_sesi: daftar.length,
    };
  });

  const rataRataKeseluruhan = pretestTerfilter.length
    ? Math.round(pretestTerfilter.reduce((sum, x) => sum + Number(x.nilai), 0) / pretestTerfilter.length)
    : null;

  const perluBantuan: {
    id_akun: string;
    nama: string;
    nis: string;
    nama_kelas: string;
    id_topik: string;
    nama_topik: string;
    percobaan: number;
    nilai_terakhir: number | null;
  }[] = [];

  for (const s of siswaTerfilter) {
    if (s.status_akun !== "aktif") continue;
    const sesiku = sesi.filter((x) => x.id_akun === s.id_akun);
    for (const t of topikAktif) {
      if (t.tingkat && s.tingkat && t.tingkat !== s.tingkat) continue;
      const st = statusTopik(sesiku, t.id_topik, a);
      if (st.perluBantuan) {
        perluBantuan.push({
          id_akun: s.id_akun,
          nama: s.nama,
          nis: s.nis ?? "",
          nama_kelas: s.nama_kelas,
          id_topik: t.id_topik,
          nama_topik: t.nama_topik,
          percobaan: st.percobaan,
          nilai_terakhir: st.nilaiTerakhir,
        });
      }
    }
  }

  const tahunAjaranList = [...new Set(kelas.map((k) => k.tahun_ajaran).filter(Boolean))];

  return Response.json({
    tahunAjaranAktif,
    tahunAjaranList,
    kelasList: kelas,
    jumlahSiswaAktif: idSiswaAktif.size,
    jumlahTotalSiswa: idSiswaSemua.size,
    rataRataKeseluruhan,
    rataRataPerTopik,
    perluBantuan,
  });
}
