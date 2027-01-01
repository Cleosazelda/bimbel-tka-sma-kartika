import { randomUUID } from "node:crypto";
import { angka, anggotaSiswa, cekKunci, teksPengaturan } from "@/lib/aturan";
import { pengguna, tolak } from "@/lib/masuk";
import { baca, tambah } from "@/lib/sheets";
import { siapkanTautan } from "@/lib/tautan";

/** Mencatat bahwa siswa membuka ebook atau video, lalu memberi alamat yang bisa ditampilkan. */
export async function POST(req: Request) {
  const p = await pengguna();
  if (!p) return tolak("Silakan masuk dulu.", 401);
  const { id_submateri, jenis } = await req.json();
  const [atur, akun, anggota, kelas, topik, submateri, sesi] = await baca(
    "PENGATURAN", "AKUN", "ANGGOTA", "KELAS", "TOPIK", "SUBMATERI", "SESI",
  );
  const aAkun = akun.find((x) => x.id_akun === p.id_akun);
  if (!aAkun || (aAkun.status_akun || (aAkun.aktif === "tidak" ? "nonaktif" : "aktif")) === "nonaktif") {
    return tolak("Akses akun Anda telah dihentikan.", 403);
  }
  const isAlumni = (aAkun.status_akun || p.status_akun) === "lulus";
  const info = anggotaSiswa(p.id_akun, anggota, kelas, teksPengaturan(atur, "tahun_ajaran_aktif"));
  const tingkatSiswa = info.kelas?.tingkat ?? "";
  const topikSesuai = topik.filter((t) => t.tingkat === tingkatSiswa);
  const s = submateri.find((x) => x.id_submateri === id_submateri);
  const { ini, menunggu } = cekKunci(topikSesuai, sesi.filter((x) => x.id_akun === p.id_akun), s?.id_topik ?? "", angka(atur));
  if (!ini) return tolak("Materi tidak ditemukan.", 404);
  if (menunggu) return tolak(`Lulus pre-test ${menunggu} dulu.`, 403);
  const tautan = s && siapkanTautan(jenis === "video" ? s.link_video : s.link_ebook);
  if (!tautan) return tolak("Materi ini belum punya tautan.", 404);
  if (!isAlumni) {
    await tambah("AKSES", [{ id_akses: randomUUID(), id_akun: p.id_akun, id_submateri, jenis: jenis === "video" ? "video" : "ebook", waktu: new Date().toISOString() }]);
  }
  return Response.json(tautan);
}
