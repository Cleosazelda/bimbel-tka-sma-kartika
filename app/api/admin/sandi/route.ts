import { hashSandi, pengguna, sandiBaru, tolak } from "@/lib/masuk";
import { baca, ubah } from "@/lib/sheets";

/** Sandi baru untuk siswa yang lupa, atau sandi pilihan sendiri untuk admin. */
export async function POST(req: Request) {
  const p = await pengguna("admin");
  if (!p) return tolak("Khusus admin.", 403);
  const { id_akun = p.id_akun, sandi } = (await req.json()) as { id_akun?: string; sandi?: string };
  const [akun] = await baca("AKUN");
  if (!akun.some((a) => a.id_akun === id_akun)) return tolak("Akun tidak ditemukan.", 404);
  if (id_akun === p.id_akun && (sandi?.length ?? 0) < 8) return tolak("Sandi admin minimal 8 huruf atau angka.");
  const baru = id_akun === p.id_akun ? sandi! : sandiBaru();
  await ubah("AKUN", id_akun, { sandi_hash: hashSandi(baru) });
  return Response.json({ sandi: id_akun === p.id_akun ? "" : baru });
}
