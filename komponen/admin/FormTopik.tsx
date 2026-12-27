import { useEffect, useState } from "react";
import { periksaTopik } from "@/lib/kelengkapan";
import { panggil } from "@/lib/panggil";
import { siapkanTautan } from "@/lib/tautan";
import Bulat from "../Bulat";
import Ikon from "../Ikon";
import { Kepala, LEMBAR, type Umum } from "./Admin";
import { HURUF_SUB, type Layar } from "./jenis";

type Sub = { id_submateri?: string; nama: string; link_ebook: string; link_video: string };
const KOSONG: Sub = { nama: "", link_ebook: "", link_video: "" };
const KET = { drive: "Tampil di dalam aplikasi", youtube: "Diputar di dalam aplikasi", canva: "Tampil di dalam aplikasi", lain: "Dibuka di tab baru" };

type Props = Umum & { id?: string; idMapel: string; buka: (l: Layar) => void; ganti: (l: Layar) => void };

export default function FormTopik({ isi, muat, tutup, pasangJaga, setPesan, id, idMapel, buka, ganti }: Props) {
  const t = isi.topik.find((x) => x.id_topik === id);
  const tersimpan = isi.submateri.filter((s) => s.id_topik === id);
  const [nama, setNama] = useState(t?.nama_topik ?? "");
  const [sub, setSub] = useState<Sub[]>(tersimpan.length ? tersimpan.map((s) => ({ id_submateri: s.id_submateri, nama: s.nama_submateri, link_ebook: s.link_ebook, link_video: s.link_video })) : [KOSONG, KOSONG, KOSONG]);
  const [kotor, setKotor] = useState(false);
  const [tahan, setTahan] = useState(false);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const k = periksaTopik(tersimpan, isi.soal, isi.atur);
  const aktif = t?.status === "aktif";

  useEffect(() => {
    pasangJaga(() => kotor && (setTahan(true), true));
    return () => pasangJaga(null);
  }, [pasangJaga, kotor]);
  const ubah = (i: number, baru: Partial<Sub>) => (setSub(sub.map((s, j) => (j === i ? { ...s, ...baru } : s))), setKotor(true), setGalat(""));

  /** Mengembalikan id topik, atau null jika gagal. */
  async function simpan(kabar = true): Promise<string | null> {
    setSibuk(true);
    setGalat("");
    try {
      const r = await panggil<{ id_topik: string }>("admin/topik", { id_topik: id, id_mapel: t?.id_mapel ?? idMapel, nama_topik: nama, submateri: sub });
      await muat();
      pasangJaga(null);
      setKotor(false);
      setTahan(false);
      if (kabar) setPesan("Tersimpan.");
      if (!id) ganti({ n: "topik", id: r.id_topik });
      return r.id_topik;
    } catch (e) {
      setGalat((e as Error).message);
      return null;
    } finally {
      setSibuk(false);
    }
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
  const keSoal = async (w: { jenis: "latihan" | "pretest"; id_submateri?: string; paket?: number }) => {
    if (kotor && !(await simpan(false))) return;
    buka({ n: "soal", wadah: { ...w, id_topik: id! } });
  };

  return (
    <section className={LEMBAR}>
      <Kepala judul={t ? t.nama_topik : "Topik baru"} kembali="Semua topik" tutup={tutup} />
      <label className="mb-8 block max-w-2xl font-semibold">Nama topik
        <input className="isian mt-1 font-normal" value={nama} onChange={(e) => (setNama(e.target.value), setKotor(true))} placeholder="Contoh: Barisan dan deret" />
      </label>

      <h2 className="judul-kecil text-[24px]">Submateri</h2>
      <p className="mb-4 text-[16px] text-lirih">Tempel tautan ebook dan video dari Google Drive, Google Docs, Canva, atau YouTube. Akses berbagi di Drive harus &ldquo;Siapa saja yang memiliki link&rdquo;.</p>
      <ol>
        {sub.map((s, i) => {
          const n = s.id_submateri ? k.latihan[tersimpan.findIndex((x) => x.id_submateri === s.id_submateri)] : 0;
          return (
            <li key={i} className="grid gap-x-5 gap-y-3 border-t-[1.5px] border-tinta py-5 md:grid-cols-[auto_1fr_1fr]">
              <div className="flex items-center gap-3 md:col-span-3">
                <Bulat isi={HURUF_SUB[i]} terisi={!!s.nama && !!(s.link_ebook || s.link_video)} />
                <input className="isian font-semibold" value={s.nama} onChange={(e) => ubah(i, { nama: e.target.value })} aria-label={`Nama submateri ${HURUF_SUB[i]}`} placeholder={`Nama submateri ${HURUF_SUB[i]}`} />
                {!s.id_submateri && sub.length > 1 && i === sub.length - 1 && (
                  <button type="button" className="grid size-12 flex-none place-items-center rounded-md hover:bg-isian" onClick={() => setSub(sub.slice(0, -1))} aria-label={`Hapus submateri ${HURUF_SUB[i]}`}><Ikon nama="tutup" /></button>
                )}
              </div>
              <span className="hidden w-[38px] md:block" />
              <Tautan label="Tautan ebook" ikon="buku" nilai={s.link_ebook} ubah={(v) => ubah(i, { link_ebook: v })} />
              <Tautan label="Tautan video" ikon="putar" nilai={s.link_video} ubah={(v) => ubah(i, { link_video: v })} />
              {s.id_submateri && (
                <div className="flex items-center gap-4 md:col-span-2 md:col-start-2">
                  <button type="button" className="tombol" onClick={() => keSoal({ jenis: "latihan", id_submateri: s.id_submateri })}><Ikon nama="tulis" ukuran={18} /> Latihan soal</button>
                  <span className="text-[16px]">{n} dari {isi.atur.soal_latihan} soal</span>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {sub.length < 8 && <button type="button" className="tautan mb-8" onClick={() => setSub([...sub, KOSONG])}><Ikon nama="tambah" ukuran={18} /> Tambah submateri</button>}

      <h2 className="judul-kecil border-t-[1.5px] border-tinta pt-5 text-[24px]">Pre-test di akhir topik</h2>
      {id ? (
        <>
          <p className="mb-4 text-[16px] text-lirih">Tiga paket dengan soal berbeda, digilir supaya teman sebangku tidak mendapat soal yang sama.</p>
          <div className="mb-8 grid gap-2 md:grid-cols-3">
            {k.paket.map((n, i) => (
              <button key={i} type="button" className="tombol !justify-between" onClick={() => keSoal({ jenis: "pretest", paket: i + 1 })}><span>Paket {i + 1}</span><span className="font-normal">{n} dari {isi.atur.soal_pretest} soal</span></button>
            ))}
          </div>
        </>
      ) : <p className="mb-8 text-[16px] text-lirih">Simpan topik ini dulu, lalu soal latihan dan pre-test bisa ditambahkan.</p>}

      {id && !aktif && k.kurang.length > 0 && !kotor && (
        <div className="mb-6 bg-stabilo px-4 py-3">
          <p className="font-semibold">Belum bisa tampil ke siswa. Yang masih kurang:</p>
          <ul className="mt-1 list-disc pl-5 text-[16px]">{k.kurang.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t-[1.5px] border-tinta bg-kertas px-4 py-4 md:-mr-10 md:pr-10">
        {galat && <p role="alert" className="w-full bg-stabilo px-4 py-2 font-semibold">{galat}</p>}
        {tahan ? (
          <>
            <p className="font-semibold">Perubahan belum disimpan.</p>
            <button type="button" className="tombol" disabled={sibuk} onClick={async () => (await simpan()) && tutup()}>Simpan lalu keluar</button>
            <button type="button" className="tautan" onClick={() => (pasangJaga(null), setKotor(false), tutup())}>Buang perubahan</button>
          </>
        ) : kotor || !id ? (
          <button type="button" className="pensil max-w-72" disabled={sibuk} onClick={() => simpan()}>{sibuk ? "Menyimpan…" : aktif ? "Simpan perubahan" : "Simpan draf"}</button>
        ) : aktif ? (
          <p className="py-2 font-semibold">Tampil ke siswa.{k.kurang.length > 0 && <span className="font-normal"> {k.kurang.length} bagian masih kosong: {k.kurang[0].split(":")[0]}{k.kurang.length > 1 ? " dan lainnya" : ""}.</span>}</p>
        ) : (
          <button type="button" className="pensil max-w-72" disabled={sibuk || k.kurang.length > 0} onClick={terbit}>Tampilkan ke siswa</button>
        )}
      </div>
    </section>
  );
}

function Tautan({ label, ikon, nilai, ubah }: { label: string; ikon: "buku" | "putar"; nilai: string; ubah: (v: string) => void }) {
  const t = nilai ? siapkanTautan(nilai) : null;
  return (
    <label className="block min-w-0 text-[16px] font-semibold"><span className="flex items-center gap-2"><Ikon nama={ikon} ukuran={18} /> {label}</span>
      <input className="isian mt-1 font-normal" type="url" inputMode="url" value={nilai} onChange={(e) => ubah(e.target.value.trim())} placeholder="Tempel tautan di sini" aria-invalid={!!nilai && !t} />
      {nilai && <span className={`mt-1 flex items-center gap-1 text-[15px] font-normal ${t ? "" : "bg-stabilo px-2"}`}>{t ? <><Ikon nama="cek" ukuran={16} /> {KET[t.jenis]}. <a href={t.tampil} target="_blank" rel="noreferrer" className="underline">Coba buka</a></> : "Bukan tautan yang benar. Salin lagi dari tombol Bagikan."}</span>}
    </label>
  );
}
