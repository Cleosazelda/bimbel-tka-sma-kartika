import { anggotaSiswa, teksPengaturan } from "@/lib/aturan";
import { sandiCocok, simpanMasuk, tolak } from "@/lib/masuk";
import { baca } from "@/lib/sheets";

export async function POST(req: Request) {
  const { username = "", sandi = "" } = await req.json();
  const [atur, akun, kelas, anggota] = await baca("PENGATURAN", "AKUN", "KELAS", "ANGGOTA");
  const a = akun.find((x) => x.username === String(username).trim().toLowerCase());
  if (!a || !sandiCocok(String(sandi), a.sandi_hash)) return tolak("Username atau kata sandi salah.", 401);

  const status = a.status_akun || (a.aktif === "tidak" ? "nonaktif" : "aktif");
  if (status === "nonaktif") return tolak("Akses akun Anda telah dihentikan.", 403);

  const info = anggotaSiswa(a.id_akun, anggota, kelas, teksPengaturan(atur, "tahun_ajaran_aktif"));
  if (a.peran === "siswa" && status === "aktif" && !info.aktif) {
    return tolak("Akun Anda belum terdaftar di kelas pada tahun ajaran aktif.", 403);
  }

  const wajibGanti =
    a.peran === "siswa" &&
    (a.wajib_ganti_sandi === "ya" || (!a.wajib_ganti_sandi && !!a.nis && sandiCocok(a.nis, a.sandi_hash)));

  await simpanMasuk({ id_akun: a.id_akun, peran: a.peran, no_absen: info.no_absen || 1, status_akun: status });
  return Response.json({ nama: a.nama, peran: a.peran, status_akun: status, wajib_ganti_sandi: wajibGanti });
}
