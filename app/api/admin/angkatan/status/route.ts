import { pengguna, tolak } from "@/lib/masuk";
import { baca, ubah } from "@/lib/sheets";

/** Mengubah status_akun dan tahun_lulus satu kelas atau satu angkatan (tahun ajaran) sekaligus. */
export async function POST(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const { id_kelas = "", tahun_ajaran = "", status_akun = "", tahun_lulus = "" } = (await req.json()) as {
    id_kelas?: string;
    tahun_ajaran?: string;
    status_akun: string;
    tahun_lulus?: string;
  };
  if (!id_kelas && !tahun_ajaran) return tolak("Pilih kelas atau tahun ajaran.");
  if (!["aktif", "lulus", "nonaktif"].includes(status_akun)) {
    return tolak("status_akun harus aktif, lulus, atau nonaktif.");
  }

  const [kelas, anggota, akun] = await baca("KELAS", "ANGGOTA", "AKUN");
  const targetKelas = new Set(
    kelas
      .filter((k) => (id_kelas ? k.id_kelas === id_kelas : k.tahun_ajaran === tahun_ajaran))
      .map((k) => k.id_kelas),
  );
  if (!targetKelas.size) return tolak("Kelas atau tahun ajaran tidak ditemukan.", 404);

  const targetAkun = new Set(anggota.filter((m) => targetKelas.has(m.id_kelas)).map((m) => m.id_akun));
  const siswa = akun.filter((a) => a.peran === "siswa" && targetAkun.has(a.id_akun));

  for (const s of siswa) {
    await ubah("AKUN", s.id_akun, {
      status_akun,
      tahun_lulus: status_akun === "aktif" ? "" : tahun_lulus.trim() || s.tahun_lulus || "",
    });
  }

  return Response.json({ diubah: siswa.length });
}
