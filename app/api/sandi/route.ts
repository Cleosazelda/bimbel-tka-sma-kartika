import { hashSandi, pengguna, sandiCocok, tolak } from "@/lib/masuk";
import { baca, punyaKolom, ubah } from "@/lib/sheets";

/** Siswa mengganti kata sandi sendiri: saat login pertama (tanpa sandi lama) atau dari profil (wajib sandi lama). */
export async function POST(req: Request) {
  const p = await pengguna();
  if (!p) return tolak("Silakan masuk dulu.", 401);

  const { sandiLama = "", sandi = "", konfirmasi = "" } = (await req.json()) as {
    sandiLama?: string;
    sandi?: string;
    konfirmasi?: string;
  };

  const [akun] = await baca("AKUN");
  const target = akun.find((a) => a.id_akun === p.id_akun);
  if (!target) return tolak("Akun tidak ditemukan.", 404);

  const wajib =
    target.wajib_ganti_sandi === "ya" ||
    (!target.wajib_ganti_sandi && !!target.nis && sandiCocok(target.nis, target.sandi_hash));
  if (!wajib && !sandiCocok(String(sandiLama), target.sandi_hash)) {
    return tolak("Kata sandi saat ini salah.", 400);
  }

  const baru = sandi.trim();
  if (baru.length < 6) return tolak("Kata sandi baru minimal 6 huruf atau angka.");
  if (baru !== konfirmasi.trim()) return tolak("Konfirmasi kata sandi tidak cocok.");

  const data: Record<string, string | number> = { sandi_hash: hashSandi(baru) };
  if (await punyaKolom("AKUN", "wajib_ganti_sandi")) {
    data.wajib_ganti_sandi = "tidak";
  }

  await ubah("AKUN", p.id_akun, data);
  return Response.json({ ok: true });
}
