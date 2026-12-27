import { angka } from "@/lib/aturan";
import { pengguna, tolak } from "@/lib/masuk";
import { baca } from "@/lib/sheets";
import { bentukSoal, dipakai } from "@/lib/soal";

/** Semua bahan halaman admin dalam satu kali baca. */
export async function GET() {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const [atur, kelas, akun, mapel, topik, submateri, soal] = await baca("PENGATURAN", "KELAS", "AKUN", "MAPEL", "TOPIK", "SUBMATERI", "SOAL");
  return Response.json({
    atur: angka(atur), kelas, mapel, topik, submateri,
    siswa: akun.filter((a) => a.peran === "siswa").map(({ id_akun, nama, username, id_kelas, no_absen, aktif }) => ({ id_akun, nama, username, id_kelas, no_absen, aktif })),
    soal: soal.filter(dipakai).map((s) => ({ ...s, bentuk: bentukSoal(s) })),
  });
}
