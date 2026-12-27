import { angka, tanggalWIB } from "@/lib/aturan";
import { pengguna, tolak } from "@/lib/masuk";
import { baca } from "@/lib/sheets";

/** Sumbangan kelas minggu ini: paling banyak satu bulatan per siswa per hari. Nama siswa tidak dikirim. */
export async function GET() {
  const p = await pengguna();
  if (!p) return tolak("Silakan masuk dulu.", 401);
  const [atur, kelas, akun, sesi] = await baca("PENGATURAN", "KELAS", "AKUN", "SESI");
  const id = akun.find((a) => a.id_akun === p.id_akun)?.id_kelas ?? "";
  const sekelas = new Set(akun.filter((a) => a.id_kelas === id).map((a) => a.id_akun));
  const hariIni = tanggalWIB();
  const hariKe = (new Date(hariIni).getUTCDay() + 6) % 7; // Senin = 0
  const senin = new Date(Date.parse(hariIni) - hariKe * 86_400_000).toISOString().slice(0, 10);
  const terisi = new Set(
    sesi.filter((s) => sekelas.has(s.id_akun)).map((s) => `${s.id_akun} ${tanggalWIB(s.waktu_selesai)}`).filter((x) => x.split(" ")[1] >= senin),
  );
  return Response.json({
    kelas: kelas.find((k) => k.id_kelas === id)?.nama_kelas ?? id, terisi: terisi.size, target: angka(atur).target_gambar_kelas,
    sisaHari: 6 - hariKe, minggu: Math.floor(Date.parse(senin) / 604_800_000), sayaHariIni: terisi.has(`${p.id_akun} ${hariIni}`),
  });
}
