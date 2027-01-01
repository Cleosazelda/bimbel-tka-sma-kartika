import { angka, cocok, palingLemah, statusTopik } from "@/lib/aturan";
import { bacaToken, pengguna, tolak } from "@/lib/masuk";
import { baca, tambah } from "@/lib/sheets";
import { bentukSoal } from "@/lib/soal";

type Token = { id_sesi: string; id_akun: string; jenis: string; id_topik: string; id_submateri: string; paket: number; percobaan_ke: number; soal: string[]; mulai: string };

/** Menilai dan menyimpan satu sesi. Kiriman ulang dengan id_sesi yang sama tidak ditulis dua kali. */
export async function POST(req: Request) {
  const p = await pengguna();
  const { token, jawaban = {} } = (await req.json()) as { token: string; jawaban: Record<string, string> };
  const t = bacaToken<Token>(token);
  if (!p || !t || t.id_akun !== p.id_akun) return tolak("Sesi tidak berlaku.", 403);
  if (t.soal.some((id) => !jawaban[id])) return tolak("Masih ada soal yang belum dijawab.");

  const [atur, akun, soal, sesi, lama] = await baca("PENGATURAN", "AKUN", "SOAL", "SESI", "JAWABAN");
  const aAkun = akun.find((x) => x.id_akun === p.id_akun);
  if (!aAkun || (aAkun.status_akun || (aAkun.aktif === "tidak" ? "nonaktif" : "aktif")) === "nonaktif") {
    return tolak("Akses akun Anda telah dihentikan.", 403);
  }
  const isAlumni = (aAkun.status_akun || p.status_akun) === "lulus";
  const a = angka(atur);
  const dinilai = t.soal.map((id) => {
    const s = soal.find((x) => x.id_soal === id);
    if (!s) return { id_soal: id, id_submateri: "", jawaban: jawaban[id], benar: false };
    return { id_soal: id, id_submateri: s.id_submateri, jawaban: jawaban[id], benar: cocok(jawaban[id], s.kunci, bentukSoal(s)) };
  });
  const jumlah_benar = dinilai.filter((d) => d.benar).length;
  const nilai = Math.round((jumlah_benar / dinilai.length) * 100);
  const lulus = nilai >= a.nilai_minimal;
  const { rincian, lemah } = palingLemah(dinilai);
  const selesai = new Date();
  // Terlalu cepat berarti asal klik: tersimpan, tetapi tidak dihitung untuk membuka pembahasan.
  const dihitung = lulus || (selesai.getTime() - Date.parse(t.mulai)) / 1000 >= a.waktu_minimal_detik;
  const baris = {
    id_sesi: t.id_sesi, id_akun: p.id_akun, id_topik: t.id_topik, id_submateri: t.id_submateri, jenis: t.jenis, paket: t.paket || "",
    percobaan_ke: t.jenis === "pretest" ? t.percobaan_ke : "", waktu_mulai: t.mulai, waktu_selesai: selesai.toISOString(),
    jumlah_benar, jumlah_soal: dinilai.length, nilai, lulus: lulus ? "ya" : "tidak", dihitung: dihitung ? "ya" : "tidak",
    submateri_lemah: t.jenis === "pretest" && !lulus ? lemah : "",
  };
  const sudahAda = sesi.some((s) => s.id_sesi === t.id_sesi);
  if (!isAlumni && !sudahAda) {
    // JAWABAN ditulis dulu. Baris di SESI menandai bahwa penyimpanan sudah selesai.
    if (!lama.some((j) => j.id_sesi === t.id_sesi)) await tambah("JAWABAN", dinilai.map((d) => ({ id_sesi: t.id_sesi, id_soal: d.id_soal, jawaban: d.jawaban, benar: d.benar ? "ya" : "tidak" })));
    await tambah("SESI", [baris]);
  }
  const semua = sesi.filter((s) => s.id_akun === p.id_akun);
  const teks = Object.fromEntries(Object.entries(baris).map(([k, v]) => [k, String(v)]));
  const st = statusTopik(isAlumni || sudahAda ? semua : [...semua, teks], t.id_topik, a);
  return Response.json({ nilai, jumlah_benar, jumlah_soal: dinilai.length, lulus, dihitung, rincian, lemah, pembahasanTerbuka: st.pembahasanTerbuka, sisaPercobaan: st.sisaPercobaan });
}
