// Aturan belajar. Tidak menyentuh Google Sheets, jadi mudah diuji.
import type { Baris } from "./sheets";

export type Pengaturan = Record<string, number>;
export const angka = (b: Baris[]): Pengaturan => Object.fromEntries(b.map((x) => [x.kunci, Number(x.nilai)]));
export const teksPengaturan = (b: Baris[], kunci: string, bawaan = "") => b.find((x) => x.kunci === kunci)?.nilai || bawaan;

/** Mencari keanggotaan siswa di ANGGOTA (selalu abaikan id_kelas/no_absen lama di AKUN). */
export function anggotaSiswa(idAkun: string, anggota: Baris[], kelas: Baris[], tahunAjaranAktif: string) {
  const milik = anggota.filter((a) => a.id_akun === idAkun);
  const kelasAktif = new Map(
    kelas.filter((k) => !tahunAjaranAktif || k.tahun_ajaran === tahunAjaranAktif).map((k) => [k.id_kelas, k]),
  );
  const aktif = milik.find((a) => kelasAktif.has(a.id_kelas));
  const pilih = aktif ?? milik.at(-1);
  const kls = pilih ? kelas.find((k) => k.id_kelas === pilih.id_kelas) : undefined;
  return {
    aktif,
    anggota: pilih,
    kelas: kls,
    id_kelas: pilih?.id_kelas ?? "",
    nama_kelas: kls?.nama_kelas || pilih?.id_kelas || "",
    no_absen: Number(pilih?.no_absen) || 0,
  };
}

/** Tanggal menurut WIB, misalnya 2027-01-04. Server Vercel memakai UTC. */
export const tanggalWIB = (d: Date | string = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(d));
const tambahHari = (tgl: string, n: number) => new Date(Date.parse(tgl) + n * 86_400_000).toISOString().slice(0, 10);

/** Menghitung streak hari belajar berturut-turut (tetap hidup hingga akhir hari ini jika kemarin belajar). */
export function hitungStreak(hari: Set<string>, hariIni = tanggalWIB()) {
  let tgl = hari.has(hariIni) ? hariIni : tambahHari(hariIni, -1);
  if (!hari.has(tgl)) return 0;
  let n = 0;
  while (hari.has(tgl)) {
    n++;
    tgl = tambahHari(tgl, -1);
  }
  return n;
}

/** Tiga paket digilir menurut nomor absen, supaya teman sebangku tidak mendapat paket yang sama. */
export const paketUntuk = (noAbsen: number, percobaanKe: number) => ((noAbsen + percobaanKe - 2) % 3) + 1;

/**
 * Menilai satu soal menurut bentuknya. Tidak ada nilai sebagian.
 * pg "B", mcma "A,C" (urutan bebas), kategori "Benar,Salah,Benar" (urutan mengikuti pernyataan).
 */
export const cocok = (jawaban: string, kunci: string, bentuk = "pg") => {
  const pecah = (x: string) => x.toUpperCase().split(",").map((h) => h.trim()).filter(Boolean);
  const [a, b] = [pecah(jawaban), pecah(kunci)];
  if (bentuk !== "kategori") [a, b].forEach((x) => x.sort());
  return a.length > 0 && a.join() === b.join();
};

/** Status satu topik, dihitung ulang dari riwayat SESI milik satu siswa. */
export function statusTopik(sesi: Baris[], idTopik: string, atur: Pengaturan, hariIni = tanggalWIB()) {
  const urut = sesi.filter((s) => s.id_topik === idTopik).sort((a, b) => a.waktu_selesai.localeCompare(b.waktu_selesai));
  const pretest = urut.filter((s) => s.jenis === "pretest");
  const lulusPada = pretest.find((s) => s.lulus === "ya");
  const dihitung = pretest.filter((s) => s.dihitung === "ya").length;
  const terakhir = pretest.at(-1);

  // Memudar pada H+1, H+3, H+7. Menebalkan dengan nilai 80 ke atas menaikkan jaraknya.
  const jarak = [1, 3, 7];
  let tahap = 0;
  let memudarPada = "";
  if (lulusPada) {
    memudarPada = tambahHari(tanggalWIB(lulusPada.waktu_selesai), jarak[0]);
    for (const s of urut.filter((x) => x.jenis === "tebalkan")) {
      const tgl = tanggalWIB(s.waktu_selesai);
      if (!memudarPada || tgl < memudarPada) continue; // latihan tambahan tidak mengubah jadwal
      tahap = Number(s.nilai) >= atur.nilai_minimal ? tahap + 1 : 0;
      memudarPada = tahap < jarak.length ? tambahHari(tgl, jarak[tahap]) : "";
    }
  }
  return {
    lulus: !!lulusPada,
    percobaan: pretest.length,
    nilaiTerakhir: terakhir ? Number(terakhir.nilai) : null,
    pembahasanTerbuka: !!lulusPada || dihitung >= atur.batas_buka_pembahasan,
    sisaPercobaan: Math.max(0, atur.batas_buka_pembahasan - dihitung),
    perluBantuan: !lulusPada && dihitung >= atur.batas_buka_pembahasan,
    memudar: !!memudarPada && hariIni >= memudarPada,
    memudarPada,
    lemah: !lulusPada && terakhir ? terakhir.submateri_lemah : "",
    waktuTerakhir: terakhir?.waktu_selesai ?? "",
  };
}

/** Topik aktif dan topik sebelumnya yang belum lulus. Dipakai sebelum memberi soal, ebook, atau video. */
export function cekKunci(topik: Baris[], sesiku: Baris[], idTopik: string, atur: Pengaturan) {
  const ini = topik.find((t) => t.id_topik === idTopik && t.status === "aktif");
  const sebelum = topik
    .filter((t) => ini && t.id_mapel === ini.id_mapel && (!ini.tingkat || t.tingkat === ini.tingkat) && t.status === "aktif" && Number(t.urutan) < Number(ini.urutan))
    .sort((x, y) => Number(y.urutan) - Number(x.urutan))[0];
  return { ini, menunggu: sebelum && !statusTopik(sesiku, sebelum.id_topik, atur).lulus ? sebelum.nama_topik : "" };
}

/** Submateri dengan persentase benar paling rendah pada satu pre-test. */
export function palingLemah(hasil: { id_submateri: string; benar: boolean }[]) {
  const per = new Map<string, [benar: number, total: number]>();
  for (const h of hasil) {
    const [b, t] = per.get(h.id_submateri) ?? [0, 0];
    per.set(h.id_submateri, [b + Number(h.benar), t + 1]);
  }
  const rincian = [...per].map(([id_submateri, [benar, total]]) => ({ id_submateri, benar, total }));
  return { rincian, lemah: [...rincian].sort((a, b) => a.benar / a.total - b.benar / b.total)[0]?.id_submateri ?? "" };
}

export const acak = <T,>(x: T[]) => {
  const y = [...x];
  for (let i = y.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [y[i], y[j]] = [y[j], y[i]];
  }
  return y;
};
