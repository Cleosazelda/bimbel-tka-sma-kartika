import { cocok } from "@/lib/aturan";
import { bacaToken, pengguna, tolak } from "@/lib/masuk";
import { baca } from "@/lib/sheets";
import { bentukSoal } from "@/lib/soal";

/** Benar atau salah beserta pembahasan, khusus latihan dan menebalkan. */
export async function POST(req: Request) {
  const p = await pengguna();
  const { token, id_soal, jawaban } = await req.json();
  const t = bacaToken<{ id_akun: string; jenis: string; soal: string[] }>(token);
  if (!p || !t || t.id_akun !== p.id_akun || !t.soal.includes(id_soal)) return tolak("Sesi tidak berlaku.", 403);
  if (t.jenis === "pretest") return tolak("Pembahasan pre-test belum terbuka.", 403);
  const [soal] = await baca("SOAL");
  const s = soal.find((x) => x.id_soal === id_soal);
  if (!s) return tolak("Soal tidak ditemukan.", 404);
  return Response.json({ benar: cocok(jawaban, s.kunci, bentukSoal(s)), kunci: s.kunci, pembahasan: s.pembahasan });
}
