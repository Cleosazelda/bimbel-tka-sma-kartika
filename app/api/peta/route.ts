import { angka, anggotaSiswa, hitungStreak, statusTopik, tanggalWIB, teksPengaturan } from "@/lib/aturan";
import type { Tingkat } from "@/lib/jenis";
import { pengguna, tolak } from "@/lib/masuk";
import { baca } from "@/lib/sheets";

export async function GET(req: Request) {
  const p = await pengguna();
  if (!p) return tolak("Silakan masuk dulu.", 401);
  const mapel = new URL(req.url).searchParams.get("mapel") ?? "MTK";
  const [atur, akun, anggota, kelas, topik, submateri, sesi, akses] = await baca(
    "PENGATURAN", "AKUN", "ANGGOTA", "KELAS", "TOPIK", "SUBMATERI", "SESI", "AKSES",
  );
  const a = angka(atur);
  const aAkun = akun.find((x) => x.id_akun === p.id_akun);
  if (!aAkun || (aAkun.status_akun || (aAkun.aktif === "tidak" ? "nonaktif" : "aktif")) === "nonaktif") {
    return tolak("Akses akun Anda telah dihentikan.", 403);
  }
  const readOnly = (aAkun.status_akun || p.status_akun) === "lulus";
  const info = anggotaSiswa(p.id_akun, anggota, kelas, teksPengaturan(atur, "tahun_ajaran_aktif"));
  const tingkatSiswa = info.kelas?.tingkat ?? "";
  const milikku = sesi.filter((s) => s.id_akun === p.id_akun);
  const bukaku = akses.filter((s) => s.id_akun === p.id_akun);

  let terbuka = true; // topik pertama selalu terbuka, berikutnya menunggu yang sebelumnya lulus
  let langkah: { jenis: string; id: string } | null = null;
  const urut = topik
    .filter((t) => t.id_mapel === mapel && t.tingkat === tingkatSiswa)
    .sort((x, y) => Number(x.urutan) - Number(y.urutan));
  const peta = urut
    .filter((t) => t.status === "aktif")
    .map((t) => {
      const st = statusTopik(milikku, t.id_topik, a);
      const terkunci = !terbuka;
      const sub = submateri
        .filter((s) => s.id_topik === t.id_topik)
        .sort((x, y) => Number(x.urutan) - Number(y.urutan))
        .map((s) => {
          const latihan = milikku.filter((x) => x.jenis === "latihan" && x.id_submateri === s.id_submateri);
          const buka = bukaku.filter((x) => x.id_submateri === s.id_submateri);
          return {
            id: s.id_submateri, nama: s.nama_submateri, adaEbook: !!s.link_ebook, adaVideo: !!s.link_video,
            dibaca: buka.some((x) => x.jenis === "ebook"), ditonton: buka.some((x) => x.jenis === "video"),
            latihan: latihan.length ? Number(latihan.at(-1)!.nilai) : null,
            dipelajariLagi: [...latihan.map((x) => x.waktu_selesai), ...buka.map((x) => x.waktu)].some((w) => w > st.waktuTerakhir),
          };
        });
      // Pensil kuning: menebalkan, lalu mendaki dari submateri A -> B -> C (setelah latihan dikerjakan, berapa pun nilainya), lalu ke puncak pre-test.
      if (!terkunci && st.memudar && langkah?.jenis !== "tebalkan") langkah = { jenis: "tebalkan", id: t.id_topik };
      if (!terkunci && !st.lulus && !langkah) {
        const belum = sub.find((s) => s.latihan === null);
        langkah = belum ? { jenis: "submateri", id: belum.id } : { jenis: "pretest", id: t.id_topik };
      }
      terbuka = st.lulus;
      return { id: t.id_topik, nama: t.nama_topik, tingkat: t.tingkat as Tingkat, terkunci, ...st, submateri: terkunci ? [] : sub };
    });

  const hari = readOnly ? new Set<string>() : new Set(milikku.map((s) => tanggalWIB(s.waktu_selesai)));
  const streak = readOnly ? 0 : hitungStreak(hari);
  const segera = urut.filter((t) => t.status !== "aktif").map((t) => t.nama_topik).slice(0, 1); // topik yang masih disusun
  return Response.json({ peta, segera, langkah, hariBelajar: [...hari].sort().slice(-7), streak, target: a.target_hari_mingguan, readOnly });
}
