import { pengguna, tolak } from "@/lib/masuk";
import { baca, hapusDimana, ubah } from "@/lib/sheets";

function targetAngkatan(kelas: Record<string, string>[], anggota: Record<string, string>[], idKelas: string, tahunAjaran: string) {
  const kls = new Set(
    kelas.filter((k) => (idKelas ? k.id_kelas === idKelas : k.tahun_ajaran === tahunAjaran)).map((k) => k.id_kelas),
  );
  const akun = new Set(anggota.filter((m) => kls.has(m.id_kelas)).map((m) => m.id_akun));
  return { kls, akun };
}

/** Unduh rekap CSV opsional sebelum mengarsipkan angkatan. */
export async function GET(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const url = new URL(req.url);
  const idKelas = url.searchParams.get("id_kelas") ?? "";
  const tahunAjaran = url.searchParams.get("tahun_ajaran") ?? "";
  if (!idKelas && !tahunAjaran) return tolak("Pilih kelas atau tahun ajaran.");

  const [kelas, anggota, akun, topik, sesi] = await baca("KELAS", "ANGGOTA", "AKUN", "TOPIK", "SESI");
  const { kls, akun: targetAkun } = targetAngkatan(kelas, anggota, idKelas, tahunAjaran);
  const namaKelas = new Map(kelas.map((k) => [k.id_kelas, k.nama_kelas]));
  const namaTopik = new Map(topik.map((t) => [t.id_topik, t.nama_topik]));
  const anggotaMap = new Map(anggota.filter((m) => kls.has(m.id_kelas)).map((m) => [m.id_akun, m]));

  const esc = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const baris: string[] = [
    ["id_akun", "nis", "nama", "kelas", "no_absen", "status_akun", "tahun_lulus", "topik", "jenis", "nilai", "lulus", "waktu_selesai"].join(","),
  ];

  for (const s of akun.filter((a) => a.peran === "siswa" && targetAkun.has(a.id_akun))) {
    const m = anggotaMap.get(s.id_akun);
    const k = m ? namaKelas.get(m.id_kelas) ?? m.id_kelas : "";
    const sesiku = sesi.filter((x) => x.id_akun === s.id_akun);
    if (!sesiku.length) {
      baris.push([s.id_akun, s.nis, s.nama, k, m?.no_absen ?? "", s.status_akun, s.tahun_lulus, "", "", "", "", ""].map(esc).join(","));
    } else {
      for (const x of sesiku) {
        baris.push(
          [s.id_akun, s.nis, s.nama, k, m?.no_absen ?? "", s.status_akun, s.tahun_lulus, namaTopik.get(x.id_topik) ?? x.id_topik, x.jenis, x.nilai, x.lulus, x.waktu_selesai]
            .map(esc)
            .join(","),
        );
      }
    }
  }

  return new Response(baris.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rekap-${(idKelas || tahunAjaran).replace(/[^a-zA-Z0-9_-]/g, "_")}.csv"`,
    },
  });
}

/** Menghapus baris SESI, JAWABAN, AKSES, dan menganonimkan data pribadi angkatan tertentu. */
export async function POST(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const { id_kelas = "", tahun_ajaran = "", konfirmasi = "" } = (await req.json()) as {
    id_kelas?: string;
    tahun_ajaran?: string;
    konfirmasi: string;
  };
  if (!id_kelas && !tahun_ajaran) return tolak("Pilih kelas atau tahun ajaran.");
  if (konfirmasi.trim().toUpperCase() !== "ARSIPKAN") {
    return tolak('Ketik "ARSIPKAN" untuk konfirmasi penghapusan data angkatan.');
  }

  const [kelas, anggota, akun, sesi] = await baca("KELAS", "ANGGOTA", "AKUN", "SESI");
  const { akun: targetAkun } = targetAngkatan(kelas, anggota, id_kelas, tahun_ajaran);
  if (!targetAkun.size) return tolak("Tidak ada siswa di kelas atau tahun ajaran tersebut.", 404);

  const targetSesi = new Set(sesi.filter((s) => targetAkun.has(s.id_akun)).map((s) => s.id_sesi));
  const jawabanTerhapus = targetSesi.size ? await hapusDimana("JAWABAN", (j) => targetSesi.has(j.id_sesi)) : 0;
  const sesiTerhapus = await hapusDimana("SESI", (s) => targetAkun.has(s.id_akun));
  await hapusDimana("AKSES", (a) => targetAkun.has(a.id_akun));

  const siswaTarget = akun.filter((a) => a.peran === "siswa" && targetAkun.has(a.id_akun));
  for (const s of siswaTarget) {
    await ubah("AKUN", s.id_akun, {
      nis: "",
      nama: "Alumni Terarsip",
      username: `arsip_${s.id_akun.toLowerCase()}`,
      sandi_hash: "",
      status_akun: "nonaktif",
    });
  }

  return Response.json({ terarsip: siswaTarget.length, sesiTerhapus, jawabanTerhapus });
}
