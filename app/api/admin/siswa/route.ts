import { hashSandi, pengguna, sandiBaru, tolak } from "@/lib/masuk";
import { baca, tambah } from "@/lib/sheets";

/** Satu nama per baris. Nomor absen mengikuti urutan baris, melanjutkan nomor terakhir di kelas itu. */
export async function POST(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const { id_kelas, daftar } = (await req.json()) as { id_kelas: string; daftar: string };
  const nama = daftar.split("\n").map((n) => n.trim()).filter(Boolean);
  if (!id_kelas || !nama.length) return tolak("Kelas dan nama wajib diisi.");
  const [akun] = await baca("AKUN");
  const terpakai = new Set(akun.map((a) => a.username));
  const nomorAkhir = Math.max(0, ...akun.map((a) => Number(a.id_akun.replace(/\D/g, "")) || 0));
  const kelas = id_kelas.toLowerCase().replace(/[^a-z0-9]/g, "");
  const absenAkhir = Math.max(0, ...akun.filter((a) => a.id_kelas === id_kelas).map((a) => Number(a.no_absen) || 0));
  const baru = nama.map((n, i) => {
    const no_absen = absenAkhir + i + 1;
    const dasar = n.toLowerCase().replace(/[^a-z0-9]/g, "") || "siswa";
    let username = `${dasar}.${kelas}`;
    if (terpakai.has(username)) username = `${dasar}${no_absen}.${kelas}`;
    terpakai.add(username);
    return { id_akun: `U${String(nomorAkhir + i + 1).padStart(3, "0")}`, nama: n, no_absen, username, sandi: sandiBaru() };
  });
  await tambah("AKUN", baru.map(({ sandi, ...b }) => ({ ...b, peran: "siswa", sandi_hash: hashSandi(sandi), id_kelas, aktif: "ya" })));
  return Response.json(baru); // sandi awal hanya dikirim sekali, di sini
}
