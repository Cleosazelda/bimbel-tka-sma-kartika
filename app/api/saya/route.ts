import { anggotaSiswa, teksPengaturan } from "@/lib/aturan";
import { pengguna, sandiCocok } from "@/lib/masuk";
import { baca, MODE_CONTOH } from "@/lib/sheets";

/** Siapa yang sedang masuk. Dipanggil sekali saat web dibuka. */
export async function GET() {
  const p = await pengguna();
  const [atur, akun, anggota, kelas, mapel] = p ? await baca("PENGATURAN", "AKUN", "ANGGOTA", "KELAS", "MAPEL") : [[], [], [], [], []];
  const a = akun.find((x) => x.id_akun === p?.id_akun);
  const status = a ? a.status_akun || (a.aktif === "tidak" ? "nonaktif" : "aktif") : "nonaktif";
  const info = a && a.peran === "siswa" ? anggotaSiswa(a.id_akun, anggota, kelas, teksPengaturan(atur, "tahun_ajaran_aktif")) : null;
  const sah = a && status !== "nonaktif" && (a.peran !== "siswa" || status === "lulus" || !!info?.aktif);
  const namaKelas = status === "lulus" ? (a?.tahun_lulus ? `Alumni ${a.tahun_lulus}` : "Alumni") : info?.nama_kelas ?? "";
  const wajibGanti =
    !!sah &&
    a.peran === "siswa" &&
    (a.wajib_ganti_sandi === "ya" || (!a.wajib_ganti_sandi && !!a.nis && sandiCocok(a.nis, a.sandi_hash)));
  return Response.json({
    contoh: MODE_CONTOH,
    saya: sah ? { nama: a.nama, peran: a.peran, kelas: namaKelas, status_akun: status, tahun_lulus: a.tahun_lulus || "", wajib_ganti_sandi: wajibGanti } : null,
    mapel: mapel.sort((x, y) => Number(x.urutan) - Number(y.urutan)).map((m) => ({ id: m.id_mapel, nama: m.nama_mapel })),
  });
}
