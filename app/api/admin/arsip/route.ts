import { pengguna, tolak } from "@/lib/masuk";
import { ubah } from "@/lib/sheets";

/** Menyembunyikan soal. Barisnya tidak dihapus, karena riwayat jawaban siswa masih menunjuk ke sana. */
export async function POST(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  await ubah("SOAL", (await req.json()).id_soal, { status: "arsip" });
  return Response.json({ arsip: true });
}
