// Menghitung isi topik yang masih kurang. Dipakai server saat topik ditampilkan ke siswa dan layar admin.
import type { Baris } from "./sheets";
import { dipakai } from "./soal";

export type Kelengkapan = {
  materi: boolean[]; // per submateri: ada ebook atau video
  latihan: number[]; // per submateri: jumlah soal
  paket: number[]; // satu paket pre-test: jumlah soal
  kurang: string[];
};

export function periksaTopik(submateri: Baris[], semua: Baris[], target: { soal_latihan: number; soal_pretest: number }): Kelengkapan {
  const id = new Set(submateri.map((s) => s.id_submateri));
  const soal = semua.filter((s) => dipakai(s) && id.has(s.id_submateri));
  const materi = submateri.map((s) => !!(s.link_ebook || s.link_video));
  const latihan = submateri.map((s) => soal.filter((x) => x.jenis === "latihan" && x.id_submateri === s.id_submateri).length);
  const jumlahPretest = soal.filter((x) => x.jenis === "pretest" && (Number(x.paket) === 1 || !x.paket)).length;
  const paket = [jumlahPretest];
  const kurang = submateri.flatMap((s, i) => [
    ...(materi[i] ? [] : [`Tautan ${s.nama_submateri}: wajib diisi (ebook atau video)`]),
    ...(latihan[i] < target.soal_latihan ? [`Latihan ${s.nama_submateri}: ${latihan[i]} dari ${target.soal_latihan} soal`] : []),
  ]);
  if (jumlahPretest < target.soal_pretest) {
    kurang.push(`Pre-test: ${jumlahPretest} dari minimal ${target.soal_pretest} soal`);
  }
  if (!submateri.length) kurang.push("Minimal 1 submateri wajib diisi");
  return { materi, latihan, paket, kurang };
}
