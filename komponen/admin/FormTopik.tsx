import { useEffect, useState } from "react";
import type { Tingkat } from "@/lib/jenis";
import { periksaTopik } from "@/lib/kelengkapan";
import { panggil } from "@/lib/panggil";
import { siapkanTautan } from "@/lib/tautan";
import Bulat from "../Bulat";
import Ikon from "../Ikon";
import { Kepala, LEMBAR, type Umum } from "./Admin";
import { HURUF_SUB, type Layar } from "./jenis";
import KonfirmasiHapus from "./KonfirmasiHapus";

type Sub = { id_submateri?: string; nama: string; link_ebook: string; link_video: string };
const KOSONG: Sub = { nama: "", link_ebook: "", link_video: "" };
const KET = { drive: "Tampil di dalam aplikasi", youtube: "Diputar di dalam aplikasi", canva: "Tampil di dalam aplikasi", lain: "Dibuka di tab baru" };
const TINGKAT_LIST: Tingkat[] = ["X", "XI", "XII"];

type Props = Umum & { id?: string; langkahAwal?: 1 | 2; tingkatAwal?: Tingkat; idMapel: string; buka: (l: Layar) => void; ganti: (l: Layar) => void };

export default function FormTopik({ isi, muat, tutup, pasangJaga, setPesan, id, langkahAwal = 1, tingkatAwal, idMapel, buka, ganti }: Props) {
  const t = isi.topik.find((x) => x.id_topik === id);
  const tersimpan = isi.submateri.filter((s) => s.id_topik === id);
  const [langkah, setLangkah] = useState<1 | 2>(langkahAwal);
  const [nama, setNama] = useState(t?.nama_topik ?? "");
  const [tingkat, setTingkat] = useState<"" | Tingkat>(
    t?.tingkat && TINGKAT_LIST.includes(t.tingkat as Tingkat) ? (t.tingkat as Tingkat) : (tingkatAwal ?? ""),
  );
  const [sub, setSub] = useState<Sub[]>(
    tersimpan.length
      ? tersimpan.map((s) => ({ id_submateri: s.id_submateri, nama: s.nama_submateri, link_ebook: s.link_ebook, link_video: s.link_video }))
      : [KOSONG, KOSONG, KOSONG],
  );
  const [kotor, setKotor] = useState(false);
  const [tahan, setTahan] = useState(false);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [hapusTopik, setHapusTopik] = useState(false);
  const [hapusSub, setHapusSub] = useState<{ id_submateri: string; nama: string; jumlahSoal: number } | null>(null);

  const k = periksaTopik(tersimpan, isi.soal, isi.atur);
  const aktif = t?.status === "aktif";
  const jumlahSesiTopik = Number(t?.jumlah_sesi ?? 0);

  useEffect(() => {
    pasangJaga(() => kotor && (setTahan(true), true));
    return () => pasangJaga(null);
  }, [pasangJaga, kotor]);

  const ubah = (i: number, baru: Partial<Sub>) => (
    setSub(sub.map((s, j) => (j === i ? { ...s, ...baru } : s))),
    setKotor(true),
    setGalat("")
  );

  /** Menyimpan topik + submateri, mengembalikan { id_topik, submateri } atau null jika gagal. */
  async function simpan(kabar = true, langkahSetelah?: 1 | 2): Promise<{ id_topik: string; submateri: { id_submateri: string; nama_submateri: string }[] } | null> {
    if (!nama.trim()) {
      setGalat("Nama topik wajib diisi.");
      return null;
    }
    if (!tingkat) {
      setGalat("Tingkat kelas wajib dipilih (X, XI, atau XII).");
      return null;
    }
    const subValid = sub.filter((s) => s.nama.trim());
    if (!subValid.length) {
      setGalat("Minimal satu nama submateri wajib diisi.");
      return null;
    }
    setSibuk(true);
    setGalat("");
    try {
      const r = await panggil<{ id_topik: string; submateri: { id_submateri: string; nama_submateri: string }[] }>("admin/topik", {
        id_topik: id,
        id_mapel: t?.id_mapel ?? idMapel,
        nama_topik: nama,
        tingkat,
        submateri: sub,
      });
      await muat();
      pasangJaga(null);
      setKotor(false);
      setTahan(false);
      if (kabar) setPesan("Tersimpan.");
      if (!id) ganti({ n: "topik", id: r.id_topik, langkah: langkahSetelah });
      return r;
    } catch (e) {
      setGalat((e as Error).message);
      return null;
    } finally {
      setSibuk(false);
    }
  }

  async function lanjutStep2() {
    if (kotor || !id) {
      const r = await simpan(false, 2);
      if (!r) return;
    }
    setGalat("");
    setLangkah(2);
    scrollTo(0, 0);
  }

  async function terbit() {
    if (kotor && !(await simpan(false))) return;
    try {
      await panggil("admin/terbit", { id_topik: id });
      await muat();
      setPesan(`${nama} sudah tampil ke siswa.`);
    } catch (e) {
      setGalat((e as Error).message);
    }
  }

  const keLatihan = async (index: number) => {
    const s = sub[index];
    if (!s.nama.trim()) {
      setGalat(`Isi nama submateri ${HURUF_SUB[index]} dulu sebelum menambah latihan soal.`);
      return;
    }
    let idTopik = id;
    let idSub = s.id_submateri;
    if (kotor || !idTopik || !idSub) {
      const r = await simpan(false);
      if (!r) return;
      idTopik = r.id_topik;
      const cocok = r.submateri.find((x) => x.nama_submateri.trim().toLowerCase() === s.nama.trim().toLowerCase());
      idSub = cocok?.id_submateri ?? r.submateri[index]?.id_submateri;
    }
    if (!idSub || !idTopik) {
      setGalat("Gagal menyiapkan submateri.");
      return;
    }
    buka({ n: "soal", wadah: { jenis: "latihan", id_topik: idTopik, id_submateri: idSub } });
  };

  const kePretest = async (paket: number) => {
    if (kotor && !(await simpan(false))) return;
    buka({ n: "soal", wadah: { jenis: "pretest", paket, id_topik: id! } });
  };

  const jumlahPretest = k.paket[0] ?? 0;

  return (
    <section className={LEMBAR}>
      <Kepala judul={t ? t.nama_topik : "Topik baru"} kembali="Semua topik" tutup={tutup}>
        <div className="mt-4 grid max-w-md grid-cols-2 gap-2 text-center text-[13px] font-semibold">
          <button
            type="button"
            onClick={() => setLangkah(1)}
            className={`rounded border px-3 py-1.5 ${langkah === 1 ? "border-tinta bg-tinta text-kertas" : "border-tinta bg-isian"}`}
          >
            1. Materi & Latihan
          </button>
          <button
            type="button"
            onClick={lanjutStep2}
            className={`rounded border px-3 py-1.5 ${langkah === 2 ? "border-tinta bg-tinta text-kertas" : "border-garis text-lirih hover:border-tinta"}`}
          >
            2. Pre-test & Terbitkan
          </button>
        </div>
      </Kepala>

      {langkah === 1 && (
        <>
          <div className="mb-8 grid max-w-2xl gap-4 md:grid-cols-[1fr_11rem]">
            <label className="block font-semibold">
              Nama topik <span className="text-red-600 dark:text-red-400">*</span>
              <input
                className="isian mt-1 font-normal"
                value={nama}
                onChange={(e) => (setNama(e.target.value), setKotor(true), setGalat(""))}
                placeholder="Contoh: Barisan dan deret"
              />
            </label>
            <label className="block font-semibold">
              Tingkat <span className="text-red-600 dark:text-red-400">*</span>
              <select
                className="isian mt-1 font-normal"
                value={tingkat}
                onChange={(e) => (setTingkat(e.target.value as "" | Tingkat), setKotor(true), setGalat(""))}
              >
                <option value="">Pilih tingkat</option>
                {TINGKAT_LIST.map((tk) => (
                  <option key={tk} value={tk}>Kelas {tk}</option>
                ))}
              </select>
            </label>
          </div>

          <h2 className="judul-kecil text-[24px]">Submateri & Latihan</h2>
          <p className="mb-4 text-[16px] text-lirih">
            Tempel tautan ebook dan video dari Google Drive, Google Docs, Canva, atau YouTube. Akses berbagi di Drive harus &ldquo;Siapa saja yang memiliki link&rdquo;.
          </p>
          <ol>
            {sub.map((s, i) => {
              const idxSimpan = tersimpan.findIndex((x) => x.id_submateri === s.id_submateri);
              const n = idxSimpan >= 0 ? k.latihan[idxSimpan] : 0;
              const kurangLatihan = s.nama.trim() && n < isi.atur.soal_latihan;
              return (
                <li key={i} className="grid gap-x-5 gap-y-3 border-t-[1.5px] border-tinta py-5 md:grid-cols-[auto_1fr_1fr]">
                  <div className="flex items-center gap-3 md:col-span-3">
                    <Bulat isi={HURUF_SUB[i]} terisi={!!s.nama && !!(s.link_ebook || s.link_video)} />
                    <input
                      className="isian font-semibold"
                      value={s.nama}
                      onChange={(e) => ubah(i, { nama: e.target.value })}
                      aria-label={`Nama submateri ${HURUF_SUB[i]}`}
                      placeholder={`Nama submateri ${HURUF_SUB[i]} *`}
                    />
                    {!s.id_submateri && sub.length > 1 && i === sub.length - 1 && (
                      <button
                        type="button"
                        className="grid size-12 flex-none place-items-center rounded-md hover:bg-isian"
                        onClick={() => setSub(sub.slice(0, -1))}
                        aria-label={`Hapus submateri ${HURUF_SUB[i]}`}
                      >
                        <Ikon nama="tutup" />
                      </button>
                    )}
                    {s.id_submateri && tersimpan.length > 1 && (
                      <button
                        type="button"
                        className="tombol !min-h-10 !border-red-600 !px-3 !text-red-600 hover:!bg-red-50 dark:!border-red-400 dark:!text-red-400 dark:hover:!bg-red-950/40"
                        onClick={() =>
                          setHapusSub({
                            id_submateri: s.id_submateri!,
                            nama: s.nama || `Submateri ${HURUF_SUB[i]}`,
                            jumlahSoal: isi.soal.filter((x) => x.id_submateri === s.id_submateri).length,
                          })
                        }
                        aria-label={`Hapus submateri ${HURUF_SUB[i]}`}
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                  <span className="hidden w-[38px] md:block" />
                  <Tautan label="Tautan ebook" ikon="buku" nilai={s.link_ebook} ubah={(v) => ubah(i, { link_ebook: v })} />
                  <Tautan label="Tautan video" ikon="putar" nilai={s.link_video} ubah={(v) => ubah(i, { link_video: v })} />
                  <div className="flex flex-wrap items-center gap-4 md:col-span-2 md:col-start-2">
                    <button type="button" className="tombol" disabled={sibuk} onClick={() => keLatihan(i)}>
                      <Ikon nama="tulis" ukuran={18} /> {n > 0 ? "Kelola latihan soal" : "+ Tambah latihan soal"}
                    </button>
                    <span className={`text-[15px] ${kurangLatihan ? "font-semibold text-red-600 dark:text-red-400" : "text-lirih"}`}>
                      {n} dari {isi.atur.soal_latihan} soal wajib
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
          {sub.length < 8 && (
            <button type="button" className="tombol mb-8" onClick={() => setSub([...sub, KOSONG])}>
              <Ikon nama="tambah" ukuran={18} /> Tambah submateri
            </button>
          )}
        </>
      )}

      {langkah === 2 && (
        <div className="mb-8">
          <h2 className="judul-kecil text-[24px]">Pre-test di akhir topik</h2>
          <p className="mt-1 mb-4 text-[16px] text-lirih">
            Lengkapi minimal {isi.atur.soal_pretest} soal pre-test (boleh lebih) untuk mengevaluasi pemahaman siswa di akhir topik ini.
          </p>
          <div className="max-w-sm">
            <button
              type="button"
              className={`tombol w-full !justify-between ${jumlahPretest < isi.atur.soal_pretest ? "!border-red-600 dark:!border-red-400" : ""}`}
              onClick={() => kePretest(1)}
            >
              <span>Kelola soal Pre-test <span className="text-red-600 dark:text-red-400">*</span></span>
              <span className={`font-normal ${jumlahPretest < isi.atur.soal_pretest ? "font-semibold text-red-600 dark:text-red-400" : ""}`}>
                {jumlahPretest} dari minimal {isi.atur.soal_pretest} soal
              </span>
            </button>
          </div>
        </div>
      )}

      {id && k.kurang.length > 0 && !kotor && (
        <div className="mb-6 rounded-md border-[1.5px] border-red-600 bg-red-50/70 px-4 py-3 text-red-700 dark:border-red-400 dark:bg-red-950/30 dark:text-red-300">
          <p className="font-semibold">Data wajib yang masih belum lengkap:</p>
          <ul className="mt-1 list-disc pl-5 text-[15px]">
            {k.kurang.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </div>
      )}

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t-[1.5px] border-tinta bg-kertas px-4 py-4 md:-mr-10 md:pr-10">
        {galat && (
          <p role="alert" className="w-full text-[15px] font-semibold text-red-600 dark:text-red-400">
            * {galat}
          </p>
        )}
        {tahan ? (
          <>
            <p className="font-semibold">Perubahan belum disimpan.</p>
            <button type="button" className="tombol" disabled={sibuk} onClick={async () => (await simpan()) && tutup()}>
              Simpan lalu keluar
            </button>
            <button type="button" className="tombol" onClick={() => (pasangJaga(null), setKotor(false), tutup())}>
              Buang perubahan
            </button>
          </>
        ) : langkah === 1 ? (
          <>
            {kotor && id && (
              <button type="button" className="tombol" disabled={sibuk} onClick={() => simpan()}>
                {sibuk ? "Menyimpan…" : "Simpan draf"}
              </button>
            )}
            <button type="button" className="tombol !bg-tinta !text-kertas hover:opacity-90" disabled={sibuk} onClick={lanjutStep2}>
              {sibuk ? "Menyimpan…" : "Selanjutnya (Pre-test)"}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="tombol" disabled={sibuk} onClick={() => setLangkah(1)}>
              Kembali
            </button>
            {aktif ? (
              <span className="py-2 font-semibold text-lirih">Sudah tampil ke siswa</span>
            ) : (
              <button
                type="button"
                className="tombol !bg-tinta !text-kertas hover:opacity-90"
                disabled={sibuk || k.kurang.length > 0}
                onClick={terbit}
              >
                Tampilkan ke siswa
              </button>
            )}
          </>
        )}

        {id && (
          <button
            type="button"
            className="tombol ml-auto !border-red-600 !text-red-600 hover:!bg-red-50 dark:!border-red-400 dark:!text-red-400 dark:hover:!bg-red-950/40"
            disabled={sibuk}
            onClick={() => setHapusTopik(true)}
          >
            Hapus topik
          </button>
        )}
      </div>

      {hapusTopik && t && (
        <KonfirmasiHapus
          namaData={`topik "${t.nama_topik}"`}
          peringatan={
            aktif || jumlahSesiTopik > 0
              ? `Topik ini berstatus aktif${jumlahSesiTopik > 0 ? ` dan memiliki ${jumlahSesiTopik} riwayat sesi siswa` : ""}. Menghapus permanen akan menghapus seluruh submateri, soal, dan riwayat sesi terkait.`
              : `Seluruh submateri dan ${isi.soal.filter((x) => tersimpan.some((s) => s.id_submateri === x.id_submateri)).length} soal di topik ini akan ikut terhapus.`
          }
          butuhKetik={aktif || jumlahSesiTopik > 0 ? "HAPUS" : undefined}
          aksiAlternatif={
            aktif || jumlahSesiTopik > 0
              ? {
                  label: "Arsipkan saja (riwayat aman)",
                  onKlik: async () => {
                    await panggil("admin/topik", { id_topik: t.id_topik, mode: "arsip" }, "DELETE");
                    setHapusTopik(false);
                    pasangJaga(null);
                    setKotor(false);
                    await muat();
                    setPesan(`Topik "${t.nama_topik}" diarsipkan.`);
                    tutup();
                  },
                }
              : undefined
          }
          onTutup={() => setHapusTopik(false)}
          onHapus={async (konfirmasi) => {
            await panggil("admin/topik", { id_topik: t.id_topik, mode: "permanen", konfirmasi }, "DELETE");
            setHapusTopik(false);
            pasangJaga(null);
            setKotor(false);
            await muat();
            setPesan(`Topik "${t.nama_topik}" dihapus permanen.`);
            tutup();
          }}
        />
      )}

      {hapusSub && (
        <KonfirmasiHapus
          namaData={`submateri "${hapusSub.nama}"`}
          peringatan={
            hapusSub.jumlahSoal > 0
              ? `Terdapat ${hapusSub.jumlahSoal} soal di submateri ini yang akan ikut terhapus permanen.`
              : undefined
          }
          onTutup={() => setHapusSub(null)}
          onHapus={async () => {
            await panggil("admin/submateri", { id_submateri: hapusSub.id_submateri }, "DELETE");
            setSub((prev) => prev.filter((x) => x.id_submateri !== hapusSub.id_submateri));
            setHapusSub(null);
            await muat();
            setPesan(`Submateri "${hapusSub.nama}" dihapus.`);
          }}
        />
      )}
    </section>
  );
}

function Tautan({ label, ikon, nilai, ubah }: { label: string; ikon: "buku" | "putar"; nilai: string; ubah: (v: string) => void }) {
  const t = nilai ? siapkanTautan(nilai) : null;
  return (
    <label className="block min-w-0 text-[16px] font-semibold">
      <span className="flex items-center gap-2">
        <Ikon nama={ikon} ukuran={18} /> {label}
      </span>
      <input
        className="isian mt-1 font-normal"
        type="url"
        inputMode="url"
        value={nilai}
        onChange={(e) => ubah(e.target.value.trim())}
        placeholder="Tempel tautan di sini"
        aria-invalid={!!nilai && !t}
      />
      {nilai && (
        <span className={`mt-1 flex items-center gap-1 text-[15px] font-normal ${t ? "" : "text-red-600 dark:text-red-400"}`}>
          {t ? (
            <>
              <Ikon nama="cek" ukuran={16} /> {KET[t.jenis]}.{" "}
              <a href={t.tampil} target="_blank" rel="noreferrer" className="underline">
                Coba buka
              </a>
            </>
          ) : (
            "Bukan tautan yang benar. Salin lagi dari tombol Bagikan."
          )}
        </span>
      )}
    </label>
  );
}
