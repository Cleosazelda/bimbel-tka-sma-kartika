import { angka, anggotaSiswa, statusTopik, teksPengaturan } from "@/lib/aturan";
import { pengguna, tolak } from "@/lib/masuk";
import { baca } from "@/lib/sheets";
import { untukTampil } from "@/lib/soal";

/** Kunci dan pembahasan pre-test terakhir. Terbuka setelah lulus atau setelah 3 percobaan yang dihitung. */
export async function GET(req: Request) {
  const p = await pengguna();
  if (!p) return tolak("Silakan masuk dulu.", 401);
  const idTopik = new URL(req.url).searchParams.get("topik") ?? "";
  const [atur, anggota, kelas, topik, sesi, jawaban, soal] = await baca(
    "PENGATURAN", "ANGGOTA", "KELAS", "TOPIK", "SESI", "JAWABAN", "SOAL",
  );
  const info = anggotaSiswa(p.id_akun, anggota, kelas, teksPengaturan(atur, "tahun_ajaran_aktif"));
  const tingkatSiswa = info.kelas?.tingkat ?? "";
  const dataTopik = topik.find((t) => t.id_topik === idTopik);
  if (!dataTopik || dataTopik.tingkat !== tingkatSiswa) {
    return tolak("Topik tidak ditemukan untuk tingkat kelas Anda.", 404);
  }
  const milikku = sesi.filter((s) => s.id_akun === p.id_akun);
  const st = statusTopik(milikku, idTopik, angka(atur));
  if (!st.pembahasanTerbuka) return tolak(`Pembahasan terbuka ${st.sisaPercobaan} percobaan lagi, atau begitu kamu lulus.`, 403);
  const terakhir = milikku.filter((s) => s.id_topik === idTopik && s.jenis === "pretest").sort((x, y) => x.waktu_selesai.localeCompare(y.waktu_selesai)).at(-1);
  if (!terakhir) return tolak("Belum ada riwayat pre-test.", 404);
  return Response.json(
    jawaban
      .filter((j) => j.id_sesi === terakhir.id_sesi)
      .flatMap((j) => {
        const s = soal.find((x) => x.id_soal === j.id_soal);
        if (!s) return [];
        return [{ ...untukTampil(s), jawabanmu: j.jawaban, benar: j.benar === "ya", kunci: s.kunci, pembahasan: s.pembahasan }];
      }),
  );
}
