import { randomUUID } from "node:crypto";
import { angka, cekKunci } from "@/lib/aturan";
import { pengguna, tolak } from "@/lib/masuk";
import { baca, tambah } from "@/lib/sheets";
import { siapkanTautan } from "@/lib/tautan";

/** Mencatat bahwa siswa membuka ebook atau video, lalu memberi alamat yang bisa ditampilkan. */
export async function POST(req: Request) {
  const p = await pengguna();
  if (!p) return tolak("Silakan masuk dulu.", 401);
  const { id_submateri, jenis } = await req.json();
  const [atur, akun, topik, submateri, sesi] = await baca("PENGATURAN", "AKUN", "TOPIK", "SUBMATERI", "SESI");
  const isAlumni = (akun.find((x) => x.id_akun === p.id_akun)?.status_akun || p.status_akun) === "lulus";
  const s = submateri.find((x) => x.id_submateri === id_submateri);
  const { ini, menunggu } = cekKunci(topik, sesi.filter((x) => x.id_akun === p.id_akun), s?.id_topik ?? "", angka(atur));
  if (!ini) return tolak("Materi tidak ditemukan.", 404);
  if (menunggu) return tolak(`Lulus pre-test ${menunggu} dulu.`, 403);
  const tautan = s && siapkanTautan(jenis === "video" ? s.link_video : s.link_ebook);
  if (!tautan) return tolak("Materi ini belum punya tautan.", 404);
  if (!isAlumni) {
    await tambah("AKSES", [{ id_akses: randomUUID(), id_akun: p.id_akun, id_submateri, jenis: jenis === "video" ? "video" : "ebook", waktu: new Date().toISOString() }]);
  }
  return Response.json(tautan);
}
