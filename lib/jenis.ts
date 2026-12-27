// Bentuk data yang dikirim server ke layar.
import type { SoalTampil } from "./soal";

export type Sub = { id: string; nama: string; adaEbook: boolean; adaVideo: boolean; dibaca: boolean; ditonton: boolean; latihan: number | null; dipelajariLagi: boolean };
export type Topik = {
  id: string; nama: string; terkunci: boolean; lulus: boolean; percobaan: number; nilaiTerakhir: number | null;
  pembahasanTerbuka: boolean; sisaPercobaan: number; perluBantuan: boolean; memudar: boolean; lemah: string; submateri: Sub[];
};
export type JenisSesi = "latihan" | "pretest" | "tebalkan";
export type Peta = { peta: Topik[]; segera: string[]; langkah: { jenis: "tebalkan" | "submateri" | "pretest"; id: string } | null; hariBelajar: string[]; target: number };
export type Saya = { contoh: boolean; saya: { nama: string; peran: string; kelas: string } | null; mapel: { id: string; nama: string }[] };
export type Hasil = {
  nilai: number; jumlah_benar: number; jumlah_soal: number; lulus: boolean; dihitung: boolean; lemah: string; pembahasanTerbuka: boolean; sisaPercobaan: number;
  rincian: { id_submateri: string; benar: number; total: number }[];
};
export type Sesi = { token: string; soal: SoalTampil[]; percobaan_ke: number; jenis: JenisSesi; id_topik: string; id_submateri?: string; dibuat: number };
export type Koreksi = { benar: boolean; kunci: string; pembahasan: string };
export type SoalBahas = SoalTampil & { jawabanmu: string; benar: boolean; kunci: string; pembahasan: string };
export type Kelas = { kelas: string; terisi: number; target: number; sisaHari: number; minggu: number; sayaHariIni: boolean };
