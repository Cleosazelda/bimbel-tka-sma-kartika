import { pengguna, tolak } from "@/lib/masuk";
import { baca, hapusDimana } from "@/lib/sheets";

/** Menghapus submateri yang sudah tersimpan beserta soal dan aksesnya (minimal tersisa 1 submateri di topik). */
export async function DELETE(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const { id_submateri = "" } = (await req.json()) as { id_submateri?: string };
  if (!id_submateri) return tolak("id_submateri wajib diisi.");

  const [submateri] = await baca("SUBMATERI");
  const target = submateri.find((s) => s.id_submateri === id_submateri);
  if (!target) return tolak("Submateri tidak ditemukan.", 404);

  const saudara = submateri.filter((s) => s.id_topik === target.id_topik);
  if (saudara.length <= 1) {
    return tolak("Minimal harus tersisa satu submateri dalam topik.");
  }

  await hapusDimana("AKSES", (a) => a.id_submateri === id_submateri);
  await hapusDimana("SOAL", (s) => s.id_submateri === id_submateri);
  await hapusDimana("SUBMATERI", (s) => s.id_submateri === id_submateri);

  return Response.json({ ok: true });
}
