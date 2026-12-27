import { sandiCocok, simpanMasuk, tolak } from "@/lib/masuk";
import { baca } from "@/lib/sheets";

export async function POST(req: Request) {
  const { username = "", sandi = "" } = await req.json();
  const [akun] = await baca("AKUN");
  const a = akun.find((x) => x.username === String(username).trim().toLowerCase() && x.aktif === "ya");
  if (!a || !sandiCocok(String(sandi), a.sandi_hash)) return tolak("Username atau kata sandi salah.", 401);
  await simpanMasuk({ id_akun: a.id_akun, peran: a.peran, no_absen: Number(a.no_absen) });
  return Response.json({ nama: a.nama, peran: a.peran });
}
