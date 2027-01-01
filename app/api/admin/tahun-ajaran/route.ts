import { pengguna, tolak } from "@/lib/masuk";
import { baca, tambah, ubah } from "@/lib/sheets";

type PemetaanKelas = {
  id_kelas_asal: string;
  aksi: "naik" | "lulus" | "lewati";
  nama_kelas_tujuan?: string;
  tingkat_tujuan?: string;
  tahun_lulus?: string;
  id_akun_terpilih: string[];
};

/**
 * Manajemen Tahun Ajaran:
 * Memproses kenaikan kelas & kelulusan per rombel secara massal berdasarkan checklist siswa,
 * mencegah duplikasi keanggotaan di tahun ajaran tujuan, dan mengaktifkan tahun ajaran baru.
 */
export async function POST(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const {
    tahun_ajaran_tujuan = "",
    aktifkan_tahun_ajaran = false,
    pemetaan = [],
  } = (await req.json()) as {
    tahun_ajaran_tujuan?: string;
    aktifkan_tahun_ajaran?: boolean;
    pemetaan?: PemetaanKelas[];
  };

  const taTujuan = tahun_ajaran_tujuan.trim();
  if (!taTujuan) return tolak("Tahun ajaran tujuan wajib diisi.");
  if (!Array.isArray(pemetaan) || !pemetaan.length) return tolak("Tidak ada pemetaan kelas yang diproses.");

  const [kelas, anggota, akun] = await baca("KELAS", "ANGGOTA", "AKUN");

  // Kumpulkan semua id_akun yang sudah terdaftar di tahun ajaran tujuan untuk mencegah duplikasi
  const kelasDiTahunTujuan = new Set(kelas.filter((k) => k.tahun_ajaran === taTujuan).map((k) => k.id_kelas));
  const sudahDiTahunTujuan = new Set(
    anggota.filter((m) => kelasDiTahunTujuan.has(m.id_kelas)).map((m) => m.id_akun),
  );

  let kelasAkhir = Math.max(0, ...kelas.map((k) => Number(k.id_kelas.replace(/\D/g, "")) || 0));
  let anggotaAkhir = Math.max(0, ...anggota.map((a) => Number(a.id_anggota.replace(/\D/g, "")) || 0));

  const kelasBaruList: Record<string, string | number>[] = [];
  const anggotaBaruList: Record<string, string | number>[] = [];
  const kelasCache = [...kelas];

  let dinaikkan = 0;
  let diluluskan = 0;
  let dilewatiDuplikat = 0;

  for (const item of pemetaan) {
    if (item.aksi === "lewati" || !item.id_akun_terpilih?.length) continue;

    if (item.aksi === "naik") {
      const namaTujuan = (item.nama_kelas_tujuan ?? "").trim();
      const tingkatTujuan = (item.tingkat_tujuan ?? "").trim().toUpperCase();
      if (!namaTujuan || !tingkatTujuan) {
        return tolak(`Nama kelas dan tingkat tujuan wajib diisi untuk kelas ${item.id_kelas_asal}.`);
      }

      let target = kelasCache.find(
        (k) =>
          k.nama_kelas.toLowerCase() === namaTujuan.toLowerCase() &&
          k.tingkat.toUpperCase() === tingkatTujuan &&
          k.tahun_ajaran === taTujuan,
      );
      if (!target) {
        const id_kelas = `KLS${String(++kelasAkhir).padStart(2, "0")}`;
        target = { id_kelas, nama_kelas: namaTujuan, tingkat: tingkatTujuan, tahun_ajaran: taTujuan };
        kelasCache.push(target);
        kelasBaruList.push(target);
      }

      const anggotaAsal = new Map(
        anggota.filter((m) => m.id_kelas === item.id_kelas_asal).map((m) => [m.id_akun, m]),
      );

      for (const idAkun of item.id_akun_terpilih) {
        if (sudahDiTahunTujuan.has(idAkun)) {
          dilewatiDuplikat++;
          continue;
        }
        const asal = anggotaAsal.get(idAkun);
        if (!asal) continue;
        sudahDiTahunTujuan.add(idAkun);
        anggotaBaruList.push({
          id_anggota: `ANG${String(++anggotaAkhir).padStart(2, "0")}`,
          id_akun: idAkun,
          id_kelas: target.id_kelas,
          no_absen: Number(asal.no_absen) || 1,
        });
        dinaikkan++;
      }
    } else if (item.aksi === "lulus") {
      const tahunLulus = (item.tahun_lulus ?? "").trim();
      for (const idAkun of item.id_akun_terpilih) {
        const s = akun.find((a) => a.id_akun === idAkun && a.peran === "siswa");
        if (!s) continue;
        await ubah("AKUN", idAkun, {
          status_akun: "lulus",
          tahun_lulus: tahunLulus || s.tahun_lulus || "",
        });
        diluluskan++;
      }
    }
  }

  if (kelasBaruList.length) await tambah("KELAS", kelasBaruList);
  if (anggotaBaruList.length) await tambah("ANGGOTA", anggotaBaruList);
  if (aktifkan_tahun_ajaran) {
    await ubah("PENGATURAN", "tahun_ajaran_aktif", { nilai: taTujuan });
  }

  return Response.json({
    dinaikkan,
    diluluskan,
    dilewatiDuplikat,
    kelasDibuat: kelasBaruList.length,
    tahunAktifDiperbarui: aktifkan_tahun_ajaran,
  });
}
