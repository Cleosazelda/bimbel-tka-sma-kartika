import { pengguna } from "@/lib/masuk";
import { baca, MODE_CONTOH } from "@/lib/sheets";

/** Siapa yang sedang masuk. Dipanggil sekali saat web dibuka. */
export async function GET() {
  const p = await pengguna();
  const [akun, mapel] = p ? await baca("AKUN", "MAPEL") : [[], []];
  const a = akun.find((x) => x.id_akun === p?.id_akun && x.aktif === "ya");
  return Response.json({
    contoh: MODE_CONTOH,
    saya: a ? { nama: a.nama, peran: a.peran, kelas: a.id_kelas } : null,
    mapel: mapel.sort((x, y) => Number(x.urutan) - Number(y.urutan)).map((m) => ({ id: m.id_mapel, nama: m.nama_mapel })),
  });
}
