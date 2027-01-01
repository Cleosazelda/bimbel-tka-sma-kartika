import type { Tingkat } from "@/lib/jenis";
import type { Baris } from "@/lib/sheets";
import type { Bentuk } from "@/lib/soal";

export type Isi = { atur: { soal_latihan: number; soal_pretest: number }; tahunAjaranAktif: string; kelas: Baris[]; mapel: Baris[]; topik: Baris[]; submateri: Baris[]; siswa: Baris[]; soal: (Baris & { bentuk: Bentuk })[] };
/** Tempat soal disimpan: latihan satu submateri, atau satu paket pre-test. */
export type Wadah = { id_topik: string; jenis: "latihan" | "pretest"; id_submateri?: string; paket?: number };
export type Layar = { n: "daftar" } | { n: "topik"; id?: string; langkah?: 1 | 2; tingkat?: Tingkat } | { n: "soal"; wadah: Wadah } | { n: "tulis"; wadah: Wadah; soal?: Isi["soal"][number] } | { n: "tempel"; wadah: Wadah };

export const HURUF_SUB = "ABCDEFGH";
export const diWadah = (soal: Isi["soal"], subTopik: Baris[], w: Wadah) =>
  soal.filter((s) => s.jenis === w.jenis && (w.jenis === "latihan" ? s.id_submateri === w.id_submateri : Number(s.paket) === w.paket && subTopik.some((x) => x.id_submateri === s.id_submateri)));
