import { angka, statusTopik, tanggalWIB } from "@/lib/aturan";
import { pengguna, tolak } from "@/lib/masuk";
import { baca } from "@/lib/sheets";

export async function GET(req: Request) {
  const p = await pengguna();
  if (!p) return tolak("Silakan masuk dulu.", 401);
  const mapel = new URL(req.url).searchParams.get("mapel") ?? "MTK";
  const [atur, topik, submateri, sesi, akses] = await baca("PENGATURAN", "TOPIK", "SUBMATERI", "SESI", "AKSES");
  const a = angka(atur);
  const milikku = sesi.filter((s) => s.id_akun === p.id_akun);
  const bukaku = akses.filter((s) => s.id_akun === p.id_akun);

  let terbuka = true; // topik pertama selalu terbuka, berikutnya menunggu yang sebelumnya lulus
  let langkah: { jenis: string; id: string } | null = null;
  const urut = topik
    .filter((t) => t.id_mapel === mapel)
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
      // Pensil kuning: menebalkan, lalu submateri terlemah, lalu pre-test.
      if (!terkunci && st.memudar && langkah?.jenis !== "tebalkan") langkah = { jenis: "tebalkan", id: t.id_topik };
      if (!terkunci && !st.lulus && !langkah) {
        const lemah = sub.find((s) => s.id === st.lemah);
        langkah = lemah && !lemah.dipelajariLagi ? { jenis: "submateri", id: lemah.id } : { jenis: "pretest", id: t.id_topik };
      }
      terbuka = st.lulus;
      return { id: t.id_topik, nama: t.nama_topik, terkunci, ...st, submateri: terkunci ? [] : sub };
    });

  const hari = new Set(milikku.map((s) => tanggalWIB(s.waktu_selesai)));
  const segera = urut.filter((t) => t.status !== "aktif").map((t) => t.nama_topik).slice(0, 1); // topik yang masih disusun
  return Response.json({ peta, segera, langkah, hariBelajar: [...hari].sort().slice(-7), target: a.target_hari_mingguan });
}
