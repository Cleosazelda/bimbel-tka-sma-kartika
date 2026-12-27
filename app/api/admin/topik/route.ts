import { pengguna, tolak } from "@/lib/masuk";
import { baca, tambah, ubah } from "@/lib/sheets";
import { siapkanTautan } from "@/lib/tautan";

type Kiriman = {
  id_topik?: string; id_mapel: string; nama_topik: string;
  submateri: { id_submateri?: string; nama: string; link_ebook: string; link_video: string }[];
};

/** Menyimpan draf topik. Tautan boleh menyusul. Kirim id_topik untuk melanjutkan draf yang sudah ada. */
export async function POST(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const { id_topik: lama, id_mapel, nama_topik, submateri = [] } = (await req.json()) as Kiriman;
  const isi = submateri.filter((s) => s.nama.trim());
  if (!nama_topik?.trim() || !isi.length) return tolak("Nama topik dan minimal satu submateri wajib diisi.");
  for (const s of isi) for (const l of [s.link_ebook, s.link_video]) if (l && !siapkanTautan(l)) return tolak(`${s.nama}: tautannya tidak dikenali.`);

  const [topik, adaSub] = await baca("TOPIK", "SUBMATERI");
  if (lama && !topik.some((t) => t.id_topik === lama)) return tolak("Topik tidak ditemukan.", 404);
  const urutan = Math.max(0, ...topik.filter((t) => t.id_mapel === id_mapel).map((t) => Number(t.urutan))) + 1;
  const id_topik = lama ?? id_mapel + String(urutan).padStart(2, "0");
  const punya = adaSub.filter((s) => s.id_topik === id_topik);

  const baru: Record<string, string | number>[] = [];
  for (const s of isi) {
    const kini = { nama_submateri: s.nama.trim(), link_ebook: s.link_ebook.trim(), link_video: s.link_video.trim() };
    const dulu = punya.find((x) => x.id_submateri === s.id_submateri);
    if (!dulu) {
      const n = punya.length + baru.length;
      baru.push({ id_submateri: `${id_topik}-${String.fromCharCode(65 + n)}`, id_topik, urutan: n + 1, ...kini });
    } else if (Object.entries(kini).some(([k, v]) => dulu[k] !== v)) await ubah("SUBMATERI", dulu.id_submateri, kini);
  }
  await tambah("SUBMATERI", baru);
  if (!lama) await tambah("TOPIK", [{ id_topik, id_mapel, urutan, nama_topik: nama_topik.trim(), status: "draf" }]);
  else if (topik.find((t) => t.id_topik === lama)!.nama_topik !== nama_topik.trim()) await ubah("TOPIK", lama, { nama_topik: nama_topik.trim() });
  return Response.json({ id_topik });
}
