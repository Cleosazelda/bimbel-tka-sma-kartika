import { randomUUID } from "node:crypto";
import { acak, angka, cekKunci, paketUntuk, statusTopik } from "@/lib/aturan";
import { buatToken, pengguna, tolak } from "@/lib/masuk";
import { baca, type Baris } from "@/lib/sheets";
import { dipakai, untukTampil } from "@/lib/soal";

/** Memulai latihan, pre-test, atau menebalkan. Kunci tidak ikut dikirim. */
export async function POST(req: Request) {
  const p = await pengguna();
  if (!p) return tolak("Silakan masuk dulu.", 401);
  const { jenis, id_topik, id_submateri = "" } = await req.json();
  const [atur, topik, submateri, soal, sesi] = await baca("PENGATURAN", "TOPIK", "SUBMATERI", "SOAL", "SESI");
  const a = angka(atur);
  const milikku = sesi.filter((s) => s.id_akun === p.id_akun);

  const { ini, menunggu } = cekKunci(topik, milikku, id_topik, a);
  if (!ini) return tolak("Topik tidak ditemukan.", 404);
  if (menunggu) return tolak(`Lulus pre-test ${menunggu} dulu.`, 403);

  const st = statusTopik(milikku, id_topik, a);
  const punya = new Set(submateri.filter((s) => s.id_topik === id_topik).map((s) => s.id_submateri));
  const kandidat = soal.filter((s) => dipakai(s) && punya.has(s.id_submateri));
  const percobaan_ke = st.percobaan + 1;
  let paket = 0;
  let pilih: Baris[];
  if (jenis === "pretest") {
    paket = paketUntuk(p.no_absen, percobaan_ke);
    pilih = kandidat.filter((s) => s.jenis === "pretest" && Number(s.paket) === paket);
  } else if (jenis === "latihan") {
    pilih = acak(kandidat.filter((s) => s.jenis === "latihan" && s.id_submateri === id_submateri)).slice(0, a.soal_latihan);
  } else if (jenis === "tebalkan" && st.lulus) {
    pilih = acak(kandidat).slice(0, a.soal_tebalkan);
  } else return tolak("Jenis sesi tidak dikenal.");
  if (!pilih.length) return tolak("Soalnya belum tersedia.", 404);

  const token = buatToken(
    { id_sesi: randomUUID(), id_akun: p.id_akun, jenis, id_topik, id_submateri, paket, percobaan_ke, soal: pilih.map((s) => s.id_soal), mulai: new Date().toISOString() },
    24,
  );
  return Response.json({
    token,
    percobaan_ke,
    // Urutan pilihan diacak, tetapi pernyataan kategori tidak. Huruf asli tetap dipakai saat menjawab.
    soal: pilih.map(untukTampil).map((s) => (s.bentuk === "kategori" ? s : { ...s, opsi: acak(s.opsi) })),
  });
}
