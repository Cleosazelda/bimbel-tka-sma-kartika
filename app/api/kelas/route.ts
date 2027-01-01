import { anggotaSiswa, hitungStreak, tanggalWIB, teksPengaturan } from "@/lib/aturan";
import { pengguna, tolak } from "@/lib/masuk";
import { baca } from "@/lib/sheets";

/** Ringkasan streak siswa & keaktifan kelas hari ini. */
export async function GET() {
  const p = await pengguna();
  if (!p) return tolak("Silakan masuk dulu.", 401);
  const [atur, kelas, anggota, akun, sesi] = await baca("PENGATURAN", "KELAS", "ANGGOTA", "AKUN", "SESI");
  const aAkun = akun.find((x) => x.id_akun === p.id_akun);
  if ((aAkun?.status_akun || p.status_akun) === "lulus") {
    return tolak("Mode alumni tidak termasuk dalam streak kelas aktif.", 403);
  }
  const tahunAktif = teksPengaturan(atur, "tahun_ajaran_aktif");
  const info = anggotaSiswa(p.id_akun, anggota, kelas, tahunAktif);
  const akunAktif = new Set(
    akun.filter((x) => x.peran === "siswa" && (x.status_akun || (x.aktif === "tidak" ? "nonaktif" : "aktif")) === "aktif").map((x) => x.id_akun),
  );
  const sekelas = new Set(
    anggota.filter((m) => m.id_kelas === info.id_kelas && akunAktif.has(m.id_akun)).map((m) => m.id_akun),
  );

  const hariIni = tanggalWIB();
  const hariku = new Set(sesi.filter((s) => s.id_akun === p.id_akun).map((s) => tanggalWIB(s.waktu_selesai)));
  const aktifHariIni = new Set(
    sesi.filter((s) => sekelas.has(s.id_akun) && tanggalWIB(s.waktu_selesai) === hariIni).map((s) => s.id_akun),
  );

  return Response.json({
    kelas: info.nama_kelas,
    streak: hitungStreak(hariku, hariIni),
    sayaHariIni: hariku.has(hariIni),
    aktifHariIni: aktifHariIni.size,
    totalSiswa: sekelas.size,
  });
}
