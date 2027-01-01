import { pengguna, tolak } from "@/lib/masuk";
import { baca, hapusDimana, tambah, ubah } from "@/lib/sheets";
import { keBaris, periksaSoal, uraikanSoal, type IsiSoal } from "@/lib/soal";

type Kiriman = {
  id_topik: string; jenis: "latihan" | "pretest"; id_submateri?: string; paket?: number; diperiksa_oleh?: string;
  teks?: string; // banyak soal yang ditempel
  soal?: IsiSoal; // satu soal dari formulir
  id_soal?: string; // diisi saat memperbaiki soal yang sudah ada
};

/** Menyimpan soal dari formulir atau tempelan. Ditolak seluruhnya jika ada satu soal bermasalah. */
export async function POST(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const k = (await req.json()) as Kiriman;
  const pemeriksa = (k.diperiksa_oleh ?? "").trim();
  const [submateri, soal] = await baca("SUBMATERI", "SOAL");
  const punya = submateri.filter((s) => s.id_topik === k.id_topik);

  const daftar = (k.soal ? [{ ...k.soal, no: 1, submateri: "", masalah: periksaSoal(k.soal) }] : uraikanSoal(k.teks ?? "")).map((s) => {
    const tanda = s.submateri.trim().toLowerCase(); // huruf di peta (A, B, C), nomor urut, atau namanya
    const sub = k.jenis === "latihan" || k.soal ? punya.find((x) => x.id_submateri === k.id_submateri)
      : punya.find((x) => [x.id_submateri.split("-")[1], x.urutan, x.nama_submateri].some((v) => v.toLowerCase() === tanda));
    if (!sub) s.masalah.push("Submaterinya belum ditulis atau tidak dikenal");
    return { ...s, id_submateri: sub?.id_submateri ?? "" };
  });
  if (!daftar.length) return tolak("Tidak ada soal yang terbaca. Mulai dengan angka, misalnya 1.");
  const bermasalah = daftar.filter((s) => s.masalah.length);
  if (bermasalah.length) return Response.json({ pesan: "Perbaiki dulu soal ini.", bermasalah: bermasalah.map((s) => ({ no: s.no, masalah: s.masalah })) }, { status: 422 });

  const paket = k.jenis === "pretest" ? String(k.paket) : "";
  if (k.id_soal) {
    if (!soal.some((s) => s.id_soal === k.id_soal)) return tolak("Soal tidak ditemukan.", 404);
    // id tetap, supaya riwayat jawaban siswa tidak terputus
    await ubah("SOAL", k.id_soal, keBaris(daftar[0], { id_soal: k.id_soal, id_submateri: daftar[0].id_submateri, jenis: k.jenis, paket, diperiksa_oleh: pemeriksa }));
    return Response.json({ tersimpan: 1 });
  }
  // id selalu diawali id submateri, misalnya MTK01-B-L03 atau MTK01-B-P2-01
  const akhir = new Map<string, number>();
  const baris = daftar.map((s) => {
    const awalan = s.id_submateri + (k.jenis === "latihan" ? "-L" : `-P${k.paket}-`);
    const nomor = soal.filter((x) => x.id_soal.startsWith(awalan)).map((x) => Number(x.id_soal.slice(awalan.length)) || 0);
    const n = (akhir.get(awalan) ?? Math.max(0, ...nomor)) + 1;
    akhir.set(awalan, n);
    return keBaris(s, { id_soal: awalan + String(n).padStart(2, "0"), id_submateri: s.id_submateri, jenis: k.jenis, paket, diperiksa_oleh: pemeriksa });
  });
  await tambah("SOAL", baris);
  return Response.json({ tersimpan: daftar.length });
}

/** Menghapus soal secara permanen jika belum pernah dijawab siswa. */
export async function DELETE(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const { id_soal = "" } = (await req.json()) as { id_soal?: string };
  if (!id_soal) return tolak("id_soal wajib diisi.");

  const [soal, jawaban] = await baca("SOAL", "JAWABAN");
  if (!soal.some((s) => s.id_soal === id_soal)) return tolak("Soal tidak ditemukan.", 404);

  const dipakai = jawaban.filter((j) => j.id_soal === id_soal).length;
  if (dipakai > 0) {
    return tolak(`Soal sudah pernah dijawab ${dipakai} kali. Gunakan "Sembunyikan" agar riwayat nilai siswa tidak rusak.`);
  }

  await hapusDimana("SOAL", (s) => s.id_soal === id_soal);
  return Response.json({ ok: true });
}
