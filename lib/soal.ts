// Bentuk soal TKA, pemeriksaan isi, dan pembaca soal yang ditempel dari Word atau WhatsApp.
import type { Baris } from "./sheets";
import { siapkanGambar } from "./tautan";

export type Bentuk = "pg" | "mcma" | "kategori";
export type IsiSoal = {
  bentuk: Bentuk; bacaan: string; pertanyaan: string; link_gambar: string; opsi: string[]; kategori: string; kunci: string; pembahasan: string;
};
export type SoalTampil = {
  id: string; bentuk: Bentuk; bacaan: string; pertanyaan: string; gambar: string; opsi: { kode: string; teks: string }[]; kategori: string[];
};
export type SoalTempel = IsiSoal & { no: number; submateri: string; masalah: string[] };

export const HURUF = "ABCDE";
export const NAMA_BENTUK: Record<Bentuk, string> = { pg: "Satu jawaban", mcma: "Beberapa jawaban", kategori: "Benar atau Salah" };
/** Pasangan label untuk soal kategori. Label pertama selalu yang bernilai benar. */
export const KATEGORI = ["Benar/Salah", "Sesuai/Tidak sesuai"];
const KOLOM = ["opsi_a", "opsi_b", "opsi_c", "opsi_d", "opsi_e"];

/** Template lama belum punya kolom bentuk, jadi ditebak dari kuncinya. */
export const bentukSoal = (s: Baris): Bentuk => (s.bentuk as Bentuk) || (s.kunci.includes(",") ? "mcma" : "pg");
export const dipakai = (s: Baris) => s.status !== "arsip";

/** Mengubah baris lembar SOAL menjadi bahan tampilan. Kunci tidak ikut. */
export function untukTampil(s: Baris): SoalTampil {
  return {
    id: s.id_soal, bentuk: bentukSoal(s), bacaan: s.bacaan, pertanyaan: s.pertanyaan, gambar: siapkanGambar(s.link_gambar),
    opsi: KOLOM.flatMap((k, i) => (s[k] ? [{ kode: HURUF[i], teks: s[k] }] : [])), kategori: (s.kategori || KATEGORI[0]).split("/"),
  };
}

/** Daftar masalah satu soal. Kosong berarti siap disimpan. */
export function periksaSoal(s: IsiSoal): string[] {
  const m: string[] = [];
  const kunci = s.kunci.split(",").filter(Boolean);
  if (!s.pertanyaan.trim()) m.push("Pertanyaannya kosong");
  if (s.opsi.some((o) => !o.trim())) m.push(s.bentuk === "kategori" ? "Ada pernyataan yang kosong" : "Ada pilihan yang kosong");
  if (new Set(s.opsi).size < s.opsi.length && s.opsi.every((o) => o.trim())) m.push("Ada pilihan yang sama");
  if (s.bentuk === "kategori") {
    const label = s.kategori.split("/");
    if (s.opsi.length < 3) m.push("Pernyataannya kurang dari 3");
    if (kunci.length !== s.opsi.length || kunci.some((k) => !label.includes(k))) m.push(`Setiap pernyataan perlu kunci ${label.join(" atau ")}`);
  } else {
    if (s.opsi.length < 5) m.push("Pilihannya belum lengkap A sampai E");
    if (!kunci.length) m.push("Belum ada kunci");
    else if (kunci.some((k) => k.length !== 1 || !s.opsi[HURUF.indexOf(k)])) m.push(`Kunci ${s.kunci} tidak ada di pilihan`);
    else if (s.bentuk === "pg" && kunci.length > 1) m.push("Kuncinya lebih dari satu. Ubah bentuknya menjadi Beberapa jawaban");
    else if (s.bentuk === "mcma" && kunci.length < 2) m.push("Soal beberapa jawaban perlu minimal 2 kunci");
  }
  if (!s.pembahasan.trim()) m.push("Belum ada pembahasan");
  if (s.link_gambar && !siapkanGambar(s.link_gambar)) m.push("Tautan gambarnya tidak dikenali");
  return m;
}

const LABEL = { kunci: "kunci", jawaban: "kunci", pembahasan: "pembahasan", bacaan: "bacaan", gambar: "link_gambar", submateri: "submateri" } as const;

export function uraikanSoal(teks: string): SoalTempel[] {
  const hasil: SoalTempel[] = [];
  let kini: SoalTempel | undefined;
  let isi: "pertanyaan" | "opsi" | (typeof LABEL)[keyof typeof LABEL] = "pertanyaan";
  for (const mentah of teks.replace(/\r/g, "").split("\n")) {
    const baris = mentah.trim();
    if (!baris) continue;
    const nomor = baris.match(/^(\d+)[.)]\s*(.*)$/);
    if (nomor && Number(nomor[1]) === (kini?.no ?? 0) + 1) {
      kini = { no: Number(nomor[1]), bentuk: "pg", pertanyaan: nomor[2], opsi: [], kategori: "", kunci: "", pembahasan: "", bacaan: "", link_gambar: "", submateri: "", masalah: [] };
      hasil.push(kini);
      isi = "pertanyaan";
      continue;
    }
    if (!kini) continue;
    const label = baris.match(/^(kunci|jawaban|pembahasan|bacaan|gambar|submateri)\s*:\s*(.*)$/i);
    const opsi = baris.match(/^([A-Ea-e])[.)]\s+(.*)$/);
    if (label) {
      isi = LABEL[label[1].toLowerCase() as keyof typeof LABEL];
      kini[isi] = label[2];
    } else if (opsi && opsi[1].toUpperCase() === HURUF[kini.opsi.length]) {
      kini.opsi.push(opsi[2]);
      isi = "opsi";
    } else if (isi === "opsi") kini.opsi[kini.opsi.length - 1] += " " + baris;
    else kini[isi] = `${kini[isi]} ${baris}`.trim(); // lanjutan baris sebelumnya
  }
  for (const s of hasil) {
    // Bentuk soal dibaca dari kuncinya: "B", "A, C", atau "Benar, Salah, Benar"
    const potong = s.kunci.replace(/\.$/, "").split(/\s*(?:,|;|\bdan\b)\s*/i).filter(Boolean);
    const pasangan = KATEGORI.find((k) => potong.length > 1 && potong.every((p) => k.toLowerCase().split("/").includes(p.toLowerCase())));
    if (pasangan) {
      s.bentuk = "kategori";
      s.kategori = pasangan;
      s.kunci = potong.map((p) => pasangan.split("/").find((x) => x.toLowerCase() === p.toLowerCase())).join();
    } else {
      s.kunci = [...new Set(potong.join(" ").toUpperCase().split(/\s+/).filter(Boolean))].sort().join();
      s.bentuk = s.kunci.includes(",") ? "mcma" : "pg";
    }
    s.masalah = periksaSoal(s);
  }
  return hasil;
}

export const keBaris = (s: IsiSoal, tetap: { id_soal: string; id_submateri: string; jenis: string; paket: string; diperiksa_oleh: string }): Baris => ({
  ...tetap, bentuk: s.bentuk, bacaan: s.bacaan, pertanyaan: s.pertanyaan, link_gambar: s.link_gambar,
  ...Object.fromEntries(KOLOM.map((k, i) => [k, s.opsi[i] ?? ""])),
  kategori: s.bentuk === "kategori" ? s.kategori : "", kunci: s.kunci, pembahasan: s.pembahasan, status: "",
});
