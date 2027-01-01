import { randomUUID } from "node:crypto";
import { acak, angka, anggotaSiswa, cekKunci, statusTopik, teksPengaturan } from "@/lib/aturan";
import { buatToken, pengguna, tolak } from "@/lib/masuk";
import { baca, type Baris } from "@/lib/sheets";
import { dipakai, untukTampil } from "@/lib/soal";

/** Memulai latihan, pre-test, atau menebalkan. Kunci tidak ikut dikirim. */
export async function POST(req: Request) {
  const p = await pengguna();
  if (!p) return tolak("Silakan masuk dulu.", 401);
  const { jenis, id_topik, id_submateri = "" } = await req.json();
  const [atur, akun, anggota, kelas, topik, submateri, soal, sesi] = await baca(
    "PENGATURAN", "AKUN", "ANGGOTA", "KELAS", "TOPIK", "SUBMATERI", "SOAL", "SESI",
  );
  const aAkun = akun.find((x) => x.id_akun === p.id_akun);
  if (!aAkun || (aAkun.status_akun || (aAkun.aktif === "tidak" ? "nonaktif" : "aktif")) === "nonaktif") {
    return tolak("Akses akun Anda telah dihentikan.", 403);
  }
  const isAlumni = (aAkun.status_akun || p.status_akun) === "lulus";
  if (isAlumni && jenis !== "latihan") return tolak("Mode alumni hanya dapat mengerjakan latihan mandiri.", 403);
  const a = angka(atur);
  const info = anggotaSiswa(p.id_akun, anggota, kelas, teksPengaturan(atur, "tahun_ajaran_aktif"));
  const tingkatSiswa = info.kelas?.tingkat ?? "";
  const topikSesuai = topik.filter((t) => t.tingkat === tingkatSiswa);
  const milikku = sesi.filter((s) => s.id_akun === p.id_akun);

  const { ini, menunggu } = cekKunci(topikSesuai, milikku, id_topik, a);
  if (!ini) return tolak("Topik tidak ditemukan.", 404);
  if (menunggu) return tolak(`Lulus pre-test ${menunggu} dulu.`, 403);

  const st = statusTopik(milikku, id_topik, a);
  const punya = new Set(submateri.filter((s) => s.id_topik === id_topik).map((s) => s.id_submateri));
  const kandidat = soal.filter((s) => dipakai(s) && punya.has(s.id_submateri));
  const percobaan_ke = st.percobaan + 1;
  let paket = 0;
  let pilih: Baris[];
  if (jenis === "pretest") {
    paket = 1;
    let pool = kandidat.filter((s) => s.jenis === "pretest" && (Number(s.paket) === 1 || !s.paket));
    if (!pool.length) {
      const tersedia = [...new Set(kandidat.filter((s) => s.jenis === "pretest").map((s) => Number(s.paket) || 1))].sort((x, y) => x - y);
      if (tersedia.length) {
        paket = tersedia[(Math.max(1, p.no_absen) + percobaan_ke - 2) % tersedia.length];
        pool = kandidat.filter((s) => s.jenis === "pretest" && Number(s.paket) === paket);
      }
    }
    pilih = acak(pool).slice(0, a.soal_pretest);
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
