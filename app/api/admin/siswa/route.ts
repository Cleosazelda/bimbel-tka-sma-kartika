import { anggotaSiswa, teksPengaturan } from "@/lib/aturan";
import { hashSandi, pengguna, tolak } from "@/lib/masuk";
import { baca, hapusDimana, punyaKolom, tambah, ubah } from "@/lib/sheets";

type InputSiswa = { nama: string; nis: string; no_absen: number | string };

function buatUsername(nama: string, terpakai: Set<string>) {
  const kata = nama
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((k) => k.replace(/[^a-z0-9]/g, ""))
    .filter(Boolean);
  const dasar = !kata.length ? "siswa" : kata.length === 1 ? kata[0] : `${kata[0]}.${kata[kata.length - 1]}`;
  let calon = dasar;
  let urut = 2;
  while (terpakai.has(calon)) {
    calon = `${dasar}${urut++}`;
  }
  terpakai.add(calon);
  return calon;
}

/** Menambah siswa satu per satu (nama, nis, no_absen) ke AKUN dan ANGGOTA. */
export async function POST(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const {
    id_kelas,
    siswa = [],
    mode_sandi = "nis",
    sandi_awal = "",
    wajib_ganti_sandi = true,
  } = (await req.json()) as {
    id_kelas: string;
    siswa: InputSiswa[];
    mode_sandi?: "nis" | "tetap";
    sandi_awal?: string;
    wajib_ganti_sandi?: boolean;
  };
  if (!id_kelas || !Array.isArray(siswa) || !siswa.length) return tolak("Kelas dan daftar siswa wajib diisi.");
  if (mode_sandi === "tetap" && sandi_awal.trim().length < 6) {
    return tolak("Kata sandi awal minimal 6 huruf atau angka.");
  }

  const [kelas, akun, anggota] = await baca("KELAS", "AKUN", "ANGGOTA");
  if (!kelas.some((k) => k.id_kelas === id_kelas)) return tolak("Kelas tidak ditemukan.", 404);

  const nisTerpakai = new Set(akun.map((a) => String(a.nis ?? "").trim()).filter(Boolean));
  const bersih = siswa.map((s) => ({
    nama: String(s.nama ?? "").trim(),
    nis: String(s.nis ?? "").trim(),
    no_absen: Number(s.no_absen),
  }));

  for (let i = 0; i < bersih.length; i++) {
    const b = bersih[i];
    if (!b.nama || !b.nis || !Number.isFinite(b.no_absen) || b.no_absen <= 0) {
      return tolak(`Baris ${i + 1}: nama, NIS, dan nomor absen wajib diisi.`);
    }
    if (nisTerpakai.has(b.nis)) return tolak(`NIS ${b.nis} sudah terdaftar.`);
    nisTerpakai.add(b.nis);
  }

  const terpakai = new Set(akun.map((a) => a.username));
  const akunAkhir = Math.max(0, ...akun.map((a) => Number(a.id_akun.replace(/\D/g, "")) || 0));
  const anggotaAkhir = Math.max(0, ...anggota.map((a) => Number(a.id_anggota.replace(/\D/g, "")) || 0));
  const adaKolomWajib = await punyaKolom("AKUN", "wajib_ganti_sandi");

  const baru = bersih.map((b, i) => ({
    id_akun: `U${String(akunAkhir + i + 1).padStart(3, "0")}`,
    id_anggota: `ANG${String(anggotaAkhir + i + 1).padStart(2, "0")}`,
    nama: b.nama,
    nis: b.nis,
    no_absen: b.no_absen,
    username: buatUsername(b.nama, terpakai),
    sandi: mode_sandi === "tetap" ? sandi_awal.trim() : b.nis,
  }));

  await tambah(
    "AKUN",
    baru.map((b) => ({
      id_akun: b.id_akun,
      peran: "siswa",
      nis: b.nis,
      nama: b.nama,
      username: b.username,
      sandi_hash: hashSandi(b.sandi),
      status_akun: "aktif",
      tahun_lulus: "",
      ...(adaKolomWajib ? { wajib_ganti_sandi: wajib_ganti_sandi ? "ya" : "tidak" } : {}),
    })),
  );
  await tambah(
    "ANGGOTA",
    baru.map((b) => ({
      id_anggota: b.id_anggota,
      id_akun: b.id_akun,
      id_kelas,
      no_absen: b.no_absen,
    })),
  );

  return Response.json(baru.map(({ id_akun, nama, nis, no_absen, username, sandi }) => ({ id_akun, nama, nis, no_absen, username, sandi })));
}

/** Mengedit data siswa: nama, nis, status_akun, tahun_lulus, id_kelas, no_absen. */
export async function PUT(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const body = (await req.json()) as {
    id_akun: string;
    nama?: string;
    nis?: string;
    status_akun?: string;
    tahun_lulus?: string;
    id_kelas?: string;
    no_absen?: number | string;
  };
  if (!body.id_akun) return tolak("id_akun wajib diisi.");

  const [atur, kelas, akun, anggota] = await baca("PENGATURAN", "KELAS", "AKUN", "ANGGOTA");
  const target = akun.find((a) => a.id_akun === body.id_akun && a.peran === "siswa");
  if (!target) return tolak("Siswa tidak ditemukan.", 404);

  const ubahAkun: Record<string, string | number> = {};
  if (body.nama !== undefined) {
    const nama = body.nama.trim();
    if (!nama) return tolak("Nama tidak boleh kosong.");
    ubahAkun.nama = nama;
  }
  if (body.nis !== undefined) {
    const nis = String(body.nis).trim();
    if (!nis) return tolak("NIS tidak boleh kosong.");
    if (akun.some((a) => a.id_akun !== body.id_akun && String(a.nis ?? "").trim() === nis)) {
      return tolak(`NIS ${nis} sudah dipakai siswa lain.`);
    }
    ubahAkun.nis = nis;
  }
  if (body.status_akun !== undefined) {
    if (!["aktif", "lulus", "nonaktif"].includes(body.status_akun)) {
      return tolak("status_akun harus aktif, lulus, atau nonaktif.");
    }
    ubahAkun.status_akun = body.status_akun;
  }
  if (body.tahun_lulus !== undefined) {
    ubahAkun.tahun_lulus = String(body.tahun_lulus).trim();
  }
  if (Object.keys(ubahAkun).length) {
    await ubah("AKUN", body.id_akun, ubahAkun);
  }

  if (body.id_kelas !== undefined || body.no_absen !== undefined) {
    if (body.id_kelas && !kelas.some((k) => k.id_kelas === body.id_kelas)) {
      return tolak("Kelas tidak ditemukan.", 404);
    }
    const tahunAktif = teksPengaturan(atur, "tahun_ajaran_aktif");
    const info = anggotaSiswa(body.id_akun, anggota, kelas, tahunAktif);
    if (info.anggota) {
      const ubahAnggota: Record<string, string | number> = {};
      if (body.id_kelas) ubahAnggota.id_kelas = body.id_kelas;
      if (body.no_absen !== undefined) ubahAnggota.no_absen = Number(body.no_absen);
      if (Object.keys(ubahAnggota).length) {
        await ubah("ANGGOTA", info.anggota.id_anggota, ubahAnggota);
      }
    } else if (body.id_kelas) {
      const anggotaAkhir = Math.max(0, ...anggota.map((a) => Number(a.id_anggota.replace(/\D/g, "")) || 0));
      await tambah("ANGGOTA", [
        {
          id_anggota: `ANG${String(anggotaAkhir + 1).padStart(2, "0")}`,
          id_akun: body.id_akun,
          id_kelas: body.id_kelas,
          no_absen: Number(body.no_absen) || 1,
        },
      ]);
    }
  }

  return Response.json({ ok: true });
}

/** Menghapus satu atau banyak siswa beserta ANGGOTA dan riwayat SESI/JAWABAN/AKSES bila dikonfirmasi. */
export async function DELETE(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const { id_akun = "", id_akuns = [], konfirmasi = "" } = (await req.json()) as {
    id_akun?: string;
    id_akuns?: string[];
    konfirmasi?: string;
  };
  const daftarId = [...new Set([...(id_akuns ?? []), ...(id_akun ? [id_akun] : [])].filter(Boolean))];
  if (!daftarId.length) return tolak("Pilih minimal satu siswa.");

  const [akun, sesi] = await baca("AKUN", "SESI");
  const targetSet = new Set(
    akun.filter((a) => a.peran === "siswa" && daftarId.includes(a.id_akun)).map((a) => a.id_akun),
  );
  if (!targetSet.size) return tolak("Siswa tidak ditemukan.", 404);

  const sesiSiswa = new Set(sesi.filter((s) => targetSet.has(s.id_akun)).map((s) => s.id_sesi));
  if (sesiSiswa.size > 0 && konfirmasi.trim().toUpperCase() !== "HAPUS") {
    return tolak(`Terdapat ${sesiSiswa.size} riwayat sesi. Ketik "HAPUS" untuk menghapus permanen.`);
  }

  if (sesiSiswa.size > 0) {
    await hapusDimana("JAWABAN", (j) => sesiSiswa.has(j.id_sesi));
    await hapusDimana("SESI", (s) => targetSet.has(s.id_akun));
  }
  await hapusDimana("AKSES", (a) => targetSet.has(a.id_akun));
  await hapusDimana("ANGGOTA", (m) => targetSet.has(m.id_akun));
  await hapusDimana("AKUN", (a) => targetSet.has(a.id_akun));

  return Response.json({ ok: true, dihapus: targetSet.size });
}
