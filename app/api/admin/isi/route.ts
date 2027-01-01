import { angka, anggotaSiswa, teksPengaturan } from "@/lib/aturan";
import { pengguna, tolak } from "@/lib/masuk";
import { baca } from "@/lib/sheets";
import { bentukSoal, dipakai } from "@/lib/soal";

/** Semua bahan halaman admin dalam satu kali baca. */
export async function GET() {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const [atur, kelas, anggota, akun, mapel, topik, submateri, soal, sesi, jawaban] = await baca(
    "PENGATURAN", "KELAS", "ANGGOTA", "AKUN", "MAPEL", "TOPIK", "SUBMATERI", "SOAL", "SESI", "JAWABAN",
  );
  const tahunAjaranAktif = teksPengaturan(atur, "tahun_ajaran_aktif");

  const sesiPerAkun = new Map<string, number>();
  const sesiPerTopik = new Map<string, number>();
  for (const s of sesi) {
    sesiPerAkun.set(s.id_akun, (sesiPerAkun.get(s.id_akun) ?? 0) + 1);
    sesiPerTopik.set(s.id_topik, (sesiPerTopik.get(s.id_topik) ?? 0) + 1);
  }
  const jawabanPerSoal = new Map<string, number>();
  for (const j of jawaban) {
    jawabanPerSoal.set(j.id_soal, (jawabanPerSoal.get(j.id_soal) ?? 0) + 1);
  }

  return Response.json({
    atur: angka(atur),
    tahunAjaranAktif,
    kelas,
    mapel,
    topik: topik
      .filter((t) => t.status !== "arsip")
      .map((t) => ({ ...t, jumlah_sesi: String(sesiPerTopik.get(t.id_topik) ?? 0) })),
    submateri,
    siswa: akun
      .filter((a) => a.peran === "siswa")
      .map((a) => {
        const info = anggotaSiswa(a.id_akun, anggota, kelas, tahunAjaranAktif);
        return {
          id_akun: a.id_akun,
          nis: a.nis ?? "",
          nama: a.nama,
          username: a.username,
          status_akun: a.status_akun || (a.aktif === "tidak" ? "nonaktif" : "aktif"),
          tahun_lulus: a.tahun_lulus ?? "",
          id_kelas: info.id_kelas,
          no_absen: info.no_absen ? String(info.no_absen) : "",
          id_anggota: info.anggota?.id_anggota ?? "",
          jumlah_sesi: String(sesiPerAkun.get(a.id_akun) ?? 0),
        };
      }),
    soal: soal
      .filter(dipakai)
      .map((s) => ({ ...s, bentuk: bentukSoal(s), jumlah_jawaban: String(jawabanPerSoal.get(s.id_soal) ?? 0) })),
  });
}
