import { hashSandi, pengguna, sandiBaru, sandiCocok, tolak } from "@/lib/masuk";
import { baca, ubah } from "@/lib/sheets";

/** Sandi baru untuk siswa (dikendalikan admin atau acak), atau ganti sandi admin dengan validasi sandi lama. */
export async function POST(req: Request) {
  const p = await pengguna("admin");
  if (!p) return tolak("Khusus admin.", 403);
  const { id_akun = p.id_akun, sandi = "", sandiLama = "", konfirmasi = "", acak = false } = (await req.json()) as {
    id_akun?: string;
    sandi?: string;
    sandiLama?: string;
    konfirmasi?: string;
    acak?: boolean;
  };

  const [akun] = await baca("AKUN");
  const target = akun.find((a) => a.id_akun === id_akun);
  if (!target) return tolak("Akun tidak ditemukan.", 404);

  if (id_akun === p.id_akun) {
    if (!sandiCocok(String(sandiLama), target.sandi_hash)) {
      return tolak("Kata sandi saat ini salah.", 400);
    }
    if (sandi.length < 8) return tolak("Kata sandi baru minimal 8 huruf atau angka.");
    if (sandi !== konfirmasi) return tolak("Konfirmasi kata sandi tidak cocok.");
    await ubah("AKUN", id_akun, { sandi_hash: hashSandi(sandi) });
    return Response.json({ sandi: "" });
  }

  const baru = acak ? sandiBaru() : sandi.trim();
  if (baru.length < 6) return tolak("Kata sandi siswa minimal 6 huruf atau angka.");
  if (!acak && konfirmasi !== undefined && konfirmasi !== "" && baru !== konfirmasi.trim()) {
    return tolak("Konfirmasi kata sandi tidak cocok.");
  }
  await ubah("AKUN", id_akun, { sandi_hash: hashSandi(baru) });
  return Response.json({ sandi: baru });
}
