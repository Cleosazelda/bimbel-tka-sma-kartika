import { angka } from "@/lib/aturan";
import { periksaTopik } from "@/lib/kelengkapan";
import { pengguna, tolak } from "@/lib/masuk";
import { baca, ubah } from "@/lib/sheets";

/** Topik baru tampil ke siswa jika isinya lengkap. */
export async function POST(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const { id_topik } = await req.json();
  const [atur, submateri, soal] = await baca("PENGATURAN", "SUBMATERI", "SOAL");
  const a = angka(atur);
  const { kurang } = periksaTopik(submateri.filter((s) => s.id_topik === id_topik), soal, { soal_latihan: a.soal_latihan, soal_pretest: a.soal_pretest });
  if (kurang.length) return Response.json({ pesan: "Topik belum lengkap.", kurang }, { status: 422 });
  await ubah("TOPIK", id_topik, { status: "aktif" });
  return Response.json({ aktif: true });
}
