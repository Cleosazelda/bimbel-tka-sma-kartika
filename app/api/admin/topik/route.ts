import { pengguna, tolak } from "@/lib/masuk";
import { baca, hapusDimana, tambah, ubah } from "@/lib/sheets";
import { siapkanTautan } from "@/lib/tautan";

const TINGKAT_SAH = ["X", "XI", "XII"] as const;

type Kiriman = {
  id_topik?: string; id_mapel: string; nama_topik: string; tingkat: string;
  submateri: { id_submateri?: string; nama: string; link_ebook: string; link_video: string }[];
};

/** Menyimpan draf topik. Tautan boleh menyusul. Kirim id_topik untuk melanjutkan draf yang sudah ada. */
export async function POST(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const { id_topik: lama, id_mapel, nama_topik, tingkat, submateri = [] } = (await req.json()) as Kiriman;
  const tingkatBersih = String(tingkat ?? "").trim().toUpperCase();
  if (!(TINGKAT_SAH as readonly string[]).includes(tingkatBersih)) {
    return tolak("Tingkat wajib dipilih (X, XI, atau XII).");
  }
  const isi = submateri.filter((s) => s.nama.trim());
  if (!nama_topik?.trim() || !isi.length) return tolak("Nama topik dan minimal satu submateri wajib diisi.");
  for (const s of isi) for (const l of [s.link_ebook, s.link_video]) if (l && !siapkanTautan(l)) return tolak(`${s.nama}: tautannya tidak dikenali.`);

  const [topik, adaSub] = await baca("TOPIK", "SUBMATERI");
  if (lama && !topik.some((t) => t.id_topik === lama)) return tolak("Topik tidak ditemukan.", 404);
  const topikMapel = topik.filter((t) => t.id_mapel === id_mapel);
  const urutan = Math.max(0, ...topikMapel.filter((t) => t.tingkat === tingkatBersih).map((t) => Number(t.urutan) || 0)) + 1;
  const nomorId = Math.max(0, ...topikMapel.map((t) => Number(t.id_topik.replace(/\D/g, "")) || 0)) + 1;
  const id_topik = lama ?? id_mapel + String(nomorId).padStart(2, "0");
  const punya = adaSub.filter((s) => s.id_topik === id_topik);

  const baru: Record<string, string | number>[] = [];
  for (const s of isi) {
    const kini = { nama_submateri: s.nama.trim(), link_ebook: s.link_ebook.trim(), link_video: s.link_video.trim() };
    const dulu = punya.find((x) => x.id_submateri === s.id_submateri);
    if (!dulu) {
      const n = punya.length + baru.length;
      baru.push({ id_submateri: `${id_topik}-${String.fromCharCode(65 + n)}`, id_topik, urutan: n + 1, ...kini });
    } else if (Object.entries(kini).some(([k, v]) => dulu[k] !== v)) await ubah("SUBMATERI", dulu.id_submateri, kini);
  }
  await tambah("SUBMATERI", baru);
  if (!lama) {
    await tambah("TOPIK", [{ id_topik, id_mapel, urutan, nama_topik: nama_topik.trim(), status: "draf", tingkat: tingkatBersih }]);
  } else {
    const topikLama = topik.find((t) => t.id_topik === lama)!;
    const perubahan: Record<string, string | number> = {};
    if (topikLama.nama_topik !== nama_topik.trim()) perubahan.nama_topik = nama_topik.trim();
    if (topikLama.tingkat !== tingkatBersih) {
      perubahan.tingkat = tingkatBersih;
      perubahan.urutan = urutan;
    }
    if (Object.keys(perubahan).length) await ubah("TOPIK", lama, perubahan);
  }
  const semuaSub = [...punya, ...baru].map((s) => ({ id_submateri: String(s.id_submateri), nama_submateri: String(s.nama_submateri) }));
  return Response.json({ id_topik, submateri: semuaSub });
}

/** Mengarsipkan atau menghapus permanen satu atau banyak topik beserta submateri, soal, dan riwayat terkait. */
export async function DELETE(req: Request) {
  if (!(await pengguna("admin"))) return tolak("Khusus admin.", 403);
  const { id_topik = "", id_topiks = [], mode = "permanen", konfirmasi = "" } = (await req.json()) as {
    id_topik?: string;
    id_topiks?: string[];
    mode?: "arsip" | "permanen";
    konfirmasi?: string;
  };
  const daftarId = [...new Set([...(id_topiks ?? []), ...(id_topik ? [id_topik] : [])].filter(Boolean))];
  if (!daftarId.length) return tolak("Pilih minimal satu topik.");

  const [topik, submateri, sesi] = await baca("TOPIK", "SUBMATERI", "SESI");
  const targetList = topik.filter((t) => daftarId.includes(t.id_topik));
  if (!targetList.length) return tolak("Topik tidak ditemukan.", 404);
  const targetSet = new Set(targetList.map((t) => t.id_topik));

  if (mode === "arsip") {
    for (const t of targetList) {
      await ubah("TOPIK", t.id_topik, { status: "arsip" });
    }
    return Response.json({ ok: true, mode: "arsip", jumlah: targetList.length });
  }

  const adaAktif = targetList.some((t) => t.status === "aktif");
  const sesiTopik = new Set(sesi.filter((s) => targetSet.has(s.id_topik)).map((s) => s.id_sesi));
  if ((adaAktif || sesiTopik.size > 0) && konfirmasi.trim().toUpperCase() !== "HAPUS") {
    return tolak(`Topik aktif atau memiliki ${sesiTopik.size} riwayat sesi. Ketik "HAPUS" untuk menghapus permanen.`);
  }

  const subIds = new Set(submateri.filter((s) => targetSet.has(s.id_topik)).map((s) => s.id_submateri));
  if (sesiTopik.size > 0) {
    await hapusDimana("JAWABAN", (j) => sesiTopik.has(j.id_sesi));
    await hapusDimana("SESI", (s) => targetSet.has(s.id_topik));
  }
  if (subIds.size > 0) {
    await hapusDimana("AKSES", (a) => subIds.has(a.id_submateri));
    await hapusDimana("SOAL", (s) => subIds.has(s.id_submateri));
    await hapusDimana("SUBMATERI", (s) => targetSet.has(s.id_topik));
  }
  await hapusDimana("TOPIK", (t) => targetSet.has(t.id_topik));

  return Response.json({ ok: true, mode: "permanen", jumlah: targetList.length });
}
