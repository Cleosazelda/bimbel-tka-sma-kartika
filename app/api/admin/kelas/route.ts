import { pengguna, tolak } from "@/lib/masuk";
import { baca, hapusDimana, tambah, ubah } from "@/lib/sheets";

/** Menambah kelas baru ke lembar KELAS. */
export async function POST(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const { nama_kelas = "", tingkat = "", tahun_ajaran = "" } = (await req.json()) as {
    nama_kelas?: string;
    tingkat?: string;
    tahun_ajaran?: string;
  };
  const nama = nama_kelas.trim();
  const ting = tingkat.trim().toUpperCase();
  const ta = tahun_ajaran.trim();
  if (!nama || !ting || !ta) return tolak("Nama kelas, tingkat, dan tahun ajaran wajib diisi.");

  const [kelas] = await baca("KELAS");
  if (
    kelas.some(
      (k) =>
        k.nama_kelas.toLowerCase() === nama.toLowerCase() &&
        k.tingkat.toUpperCase() === ting &&
        k.tahun_ajaran === ta,
    )
  ) {
    return tolak(`Kelas ${nama} (${ting}) tahun ajaran ${ta} sudah ada.`);
  }
  const akhir = Math.max(0, ...kelas.map((k) => Number(k.id_kelas.replace(/\D/g, "")) || 0));
  const id_kelas = `KLS${String(akhir + 1).padStart(2, "0")}`;
  const baru = { id_kelas, nama_kelas: nama, tingkat: ting, tahun_ajaran: ta };
  await tambah("KELAS", [baru]);
  return Response.json(baru);
}

/** Mengedit nama_kelas, tingkat, dan tahun_ajaran kelas yang sudah ada. */
export async function PUT(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const { id_kelas = "", nama_kelas = "", tingkat = "", tahun_ajaran = "" } = (await req.json()) as {
    id_kelas?: string;
    nama_kelas?: string;
    tingkat?: string;
    tahun_ajaran?: string;
  };
  const nama = nama_kelas.trim();
  const ting = tingkat.trim().toUpperCase();
  const ta = tahun_ajaran.trim();
  if (!id_kelas || !nama || !ting || !ta) return tolak("ID kelas, nama kelas, tingkat, dan tahun ajaran wajib diisi.");

  const [kelas] = await baca("KELAS");
  if (!kelas.some((k) => k.id_kelas === id_kelas)) return tolak("Kelas tidak ditemukan.", 404);
  if (
    kelas.some(
      (k) =>
        k.id_kelas !== id_kelas &&
        k.nama_kelas.toLowerCase() === nama.toLowerCase() &&
        k.tingkat.toUpperCase() === ting &&
        k.tahun_ajaran === ta,
    )
  ) {
    return tolak(`Kelas ${nama} (${ting}) tahun ajaran ${ta} sudah ada.`);
  }

  await ubah("KELAS", id_kelas, { nama_kelas: nama, tingkat: ting, tahun_ajaran: ta });
  return Response.json({ id_kelas, nama_kelas: nama, tingkat: ting, tahun_ajaran: ta });
}

/** Menghapus kelas jika sudah tidak memiliki anggota siswa. */
export async function DELETE(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const { id_kelas = "" } = (await req.json()) as { id_kelas?: string };
  if (!id_kelas) return tolak("id_kelas wajib diisi.");

  const [kelas, anggota] = await baca("KELAS", "ANGGOTA");
  if (!kelas.some((k) => k.id_kelas === id_kelas)) return tolak("Kelas tidak ditemukan.", 404);

  const jumlahAnggota = anggota.filter((m) => m.id_kelas === id_kelas).length;
  if (jumlahAnggota > 0) {
    return tolak(`Kelas masih memiliki ${jumlahAnggota} siswa. Pindahkan atau hapus siswa terlebih dahulu.`);
  }

  await hapusDimana("KELAS", (k) => k.id_kelas === id_kelas);
  return Response.json({ ok: true });
}
