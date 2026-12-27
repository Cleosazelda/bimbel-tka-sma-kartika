import { useEffect, useRef, useState } from "react";
import { panggil } from "@/lib/panggil";
import { HURUF, KATEGORI, NAMA_BENTUK, periksaSoal, type Bentuk, type IsiSoal as Soal, type SoalTampil } from "@/lib/soal";
import { siapkanGambar } from "@/lib/tautan";
import Bulat from "../Bulat";
import Ikon from "../Ikon";
import IsiSoal from "../IsiSoal";
import Teks from "../Teks";
import { Kepala, LEMBAR, type Umum } from "./Admin";
import { namaWadah } from "./DaftarSoal";
import { diWadah, HURUF_SUB, type Isi, type Wadah } from "./jenis";

const KOSONG: Soal = { bentuk: "pg", bacaan: "", pertanyaan: "", link_gambar: "", opsi: ["", "", "", "", ""], kategori: KATEGORI[0], kunci: "", pembahasan: "" };
const ARTI: Record<Bentuk, string> = { pg: "A sampai E, satu yang benar", mcma: "A sampai E, dua atau lebih yang benar", kategori: "Tiap pernyataan dijawab sendiri" };
const SISIP = [["x²", "^2"], ["x₁⁄₂", "$\\frac{1}{2}$"], ["√", "$\\sqrt{x}$"], ["≤", "≤"], ["≥", "≥"], ["×", "×"], ["÷", "÷"], ["−", "−"], ["π", "π"], ["∑", "$\\sum_{i=1}^{n}$"]];
const BUNGKUS = [["Tebal", "**"], ["Miring", "*"], ["Garis bawah", "__"]];
const DRAF = "draf-soal";

type Props = Umum & { wadah: Wadah; lama?: Isi["soal"][number]; pemeriksa: string; setPemeriksa: (n: string) => void };

function dariBaris(s: Isi["soal"][number]): Soal {
  const opsi = [s.opsi_a, s.opsi_b, s.opsi_c, s.opsi_d, s.opsi_e];
  return { bentuk: s.bentuk, bacaan: s.bacaan, pertanyaan: s.pertanyaan, link_gambar: s.link_gambar, opsi: s.bentuk === "kategori" ? opsi.filter(Boolean) : opsi, kategori: s.kategori || KATEGORI[0], kunci: s.kunci, pembahasan: s.pembahasan };
}
const tampil = (s: Soal): SoalTampil => ({
  id: "pratinjau", bentuk: s.bentuk, bacaan: s.bacaan, pertanyaan: s.pertanyaan || "Pertanyaannya muncul di sini.", gambar: siapkanGambar(s.link_gambar), kategori: s.kategori.split("/"),
  opsi: s.opsi.map((teks, i) => ({ kode: HURUF[i], teks: teks || "…" })),
});

export default function FormSoal({ isi, muat, tutup, setPesan, wadah, lama, pemeriksa, setPemeriksa }: Props) {
  const sub = isi.submateri.filter((s) => s.id_topik === wadah.id_topik);
  const [s, setS] = useState<Soal>(() => {
    if (lama) return dariBaris(lama);
    try {
      return { ...KOSONG, ...JSON.parse(localStorage.getItem(DRAF) ?? "{}") };
    } catch {
      return KOSONG;
    }
  });
  const [idSub, setIdSub] = useState(lama?.id_submateri ?? wadah.id_submateri ?? "");
  const [masalah, setMasalah] = useState<string[]>([]);
  const [sibuk, setSibuk] = useState(false);
  const [lihat, setLihat] = useState(false);
  const [coba, setCoba] = useState("");
  const [bacaan, setBacaan] = useState(!!s.bacaan);
  const [gambar, setGambar] = useState(!!s.link_gambar);
  const fokus = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);
  const awal = useRef<HTMLTextAreaElement>(null);
  const nomor = diWadah(isi.soal, sub, wadah).length + 1;
  const target = wadah.jenis === "latihan" ? isi.atur.soal_latihan : isi.atur.soal_pretest;

  // Soal baru yang belum disimpan tidak hilang walaupun halamannya tertutup.
  useEffect(() => {
    if (lama) return;
    try {
      localStorage.setItem(DRAF, JSON.stringify(s));
    } catch {}
  }, [s, lama]);

  const ubah = (b: Partial<Soal>) => (setS((x) => ({ ...x, ...b })), setMasalah([]), setCoba(""));
  const kunci = s.kunci.split(",");
  const gantiBentuk = (bentuk: Bentuk) => {
    if (bentuk === s.bentuk) return;
    const dariKategori = s.bentuk === "kategori";
    ubah({
      bentuk,
      opsi: bentuk === "kategori" ? s.opsi.slice(0, 3) : [...s.opsi, "", "", "", "", ""].slice(0, 5),
      kunci: bentuk === "kategori" || dariKategori ? "" : bentuk === "pg" ? kunci[0] : s.kunci,
    });
  };
  const tekanKunci = (i: number, label?: string) => {
    if (s.bentuk === "kategori") return ubah({ kunci: s.opsi.map((_, j) => (j === i ? label! : (kunci[j] ?? ""))).join() });
    const h = HURUF[i];
    if (s.bentuk === "pg") return ubah({ kunci: h });
    ubah({ kunci: (kunci.includes(h) ? kunci.filter((x) => x !== h) : [...kunci, h]).filter(Boolean).sort().join() });
  };
  const catatFokus = (e: React.FocusEvent<HTMLElement>) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.kolom) fokus.current = el;
  };
  /** Menyisipkan simbol di kolom yang terakhir disentuh. */
  const sisipkan = (sebelum: string, sesudah = "") => {
    const el = fokus.current;
    if (!el) return;
    const [a, b] = [el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length];
    const nilai = el.value.slice(0, a) + sebelum + el.value.slice(a, b) + sesudah + el.value.slice(b);
    const nama = el.dataset.kolom!;
    ubah(nama.startsWith("opsi") ? { opsi: s.opsi.map((o, i) => (i === Number(nama.slice(4)) ? nilai : o)) } : { [nama]: nilai });
    requestAnimationFrame(() => (el.focus(), el.setSelectionRange(a + sebelum.length, a + sebelum.length + (b - a))));
  };

  async function simpan(lanjut: boolean) {
    const m = periksaSoal(s);
    if (!idSub) m.unshift("Submaterinya belum dipilih");
    if (!pemeriksa.trim()) m.push("Nama pemeriksanya kosong");
    setMasalah(m);
    if (m.length) return;
    setSibuk(true);
    try {
      await panggil("admin/soal", { ...wadah, id_submateri: idSub, soal: s, id_soal: lama?.id_soal, diperiksa_oleh: pemeriksa });
      try {
        localStorage.removeItem(DRAF);
      } catch {}
      await muat();
      setPesan("Soal tersimpan.");
      if (!lanjut) return void tutup();
      setS({ ...KOSONG, bentuk: s.bentuk, opsi: s.bentuk === "kategori" ? ["", "", ""] : KOSONG.opsi, bacaan: s.bacaan });
      setCoba("");
      scrollTo(0, 0);
      awal.current?.focus();
    } catch (e) {
      const { data } = e as { data?: { bermasalah?: { masalah: string[] }[] } };
      setMasalah(data?.bermasalah?.[0]?.masalah ?? [(e as Error).message]);
    } finally {
      setSibuk(false);
    }
  }
  const masihKurang = !lama && nomor < target;

  return (
    <div className="grid flex-1 grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_24rem] md:items-start md:gap-6">
      <section className={`${LEMBAR} md:!pr-8`}>
        <Kepala judul={lama ? "Ubah soal" : `Soal ${nomor}`} kembali={namaWadah(isi, wadah)} tutup={tutup} />
        <div className="mb-5 flex border-b-[1.5px] border-tinta md:hidden">
          {["Tulis", "Lihat"].map((x, i) => <button key={x} type="button" onClick={() => setLihat(!!i)} className={`min-h-11 flex-1 font-semibold ${lihat === !!i ? "bg-tinta text-kertas" : ""}`}>{x}</button>)}
        </div>
        {lihat && <div className="md:hidden"><Pratinjau s={s} coba={coba} setCoba={setCoba} /></div>}
        <div className={`flex-col gap-6 md:flex ${lihat ? "hidden" : "flex"}`} onFocus={catatFokus}>
          <fieldset className="min-w-0">
            <legend className="mb-2 font-semibold">Bentuk soal</legend>
            <div className="grid gap-2 md:grid-cols-3">
              {(Object.keys(NAMA_BENTUK) as Bentuk[]).map((b) => (
                <button key={b} type="button" role="radio" aria-checked={s.bentuk === b} onClick={() => gantiBentuk(b)} className={`flex items-center gap-3 rounded-md border-[1.5px] px-3 py-3 text-left leading-tight ${s.bentuk === b ? "border-tinta" : "border-garis bg-isian hover:border-tepi"}`}>
                  <Bulat isi="" terisi={s.bentuk === b} kotak={b === "mcma"} className="!size-6" />
                  <span><span className="block font-semibold">{NAMA_BENTUK[b]}</span><span className="text-[14px] text-lirih">{ARTI[b]}</span></span>
                </button>
              ))}
            </div>
          </fieldset>
          {wadah.jenis === "pretest" && (
            <label className="font-semibold">Submateri yang diuji
              <select className="isian mt-1 font-normal" value={idSub} onChange={(e) => (setIdSub(e.target.value), setMasalah([]))}>
                <option value="">Pilih submateri</option>
                {sub.map((x, i) => <option key={x.id_submateri} value={x.id_submateri}>{HURUF_SUB[i]}. {x.nama_submateri}</option>)}
              </select>
            </label>
          )}
          <div className="sticky top-[62px] z-10 -mx-1 flex gap-1 overflow-x-auto border-y-[1.5px] border-garis bg-kertas px-1 py-1.5" aria-label="Sisipkan ke kolom yang sedang ditulis">
            {SISIP.map(([label, isi]) => <Alat key={label} label={label === "x₁⁄₂" ? <Teks isi={"$\\frac{a}{b}$"} /> : label} nama={label === "x₁⁄₂" ? "Pecahan" : label} tekan={() => sisipkan(isi)} />)}
            {BUNGKUS.map(([label, tanda]) => <Alat key={label} label={{ Tebal: <b>B</b>, Miring: <i>I</i>, "Garis bawah": <u>U</u> }[label]!} nama={label} tekan={() => sisipkan(tanda, tanda)} />)}
          </div>
          {bacaan ? (
            <label className="font-semibold">Bacaan
              <textarea className="isian mt-1 font-normal" rows={6} value={s.bacaan} data-kolom="bacaan" onChange={(e) => ubah({ bacaan: e.target.value })} placeholder="Teks yang dibaca sebelum pertanyaan" />
            </label>
          ) : null}
          <label className="font-semibold">Pertanyaan
            <textarea ref={awal} className="isian mt-1 font-normal" rows={3} value={s.pertanyaan} data-kolom="pertanyaan" onChange={(e) => ubah({ pertanyaan: e.target.value })} />
          </label>
          {gambar && (
            <label className="font-semibold">Tautan gambar
              <input className="isian mt-1 font-normal" type="url" value={s.link_gambar} onChange={(e) => ubah({ link_gambar: e.target.value.trim() })} placeholder="Tautan gambar dari Google Drive" />
            </label>
          )}
          {(!bacaan || !gambar) && (
            <div className="-mt-4 flex gap-6">
              {!bacaan && <button type="button" className="tautan" onClick={() => setBacaan(true)}><Ikon nama="tambah" ukuran={18} /> Bacaan</button>}
              {!gambar && <button type="button" className="tautan" onClick={() => setGambar(true)}><Ikon nama="tambah" ukuran={18} /> Gambar</button>}
            </div>
          )}
          <fieldset className="min-w-0">
            <legend className="font-semibold">{s.bentuk === "kategori" ? "Pernyataan" : "Pilihan jawaban"}</legend>
            <p className="mb-3 text-[15px] text-lirih">{s.bentuk === "pg" ? "Tekan hurufnya untuk menandai jawaban yang benar." : s.bentuk === "mcma" ? "Tekan huruf semua jawaban yang benar, minimal dua." : "Tandai jawaban yang benar untuk setiap pernyataan."}{s.bentuk !== "kategori" && " Urutannya diacak saat tampil ke siswa."}</p>
            {s.bentuk === "kategori" && (
              <div className="mb-3 flex flex-wrap items-center gap-2">
                {KATEGORI.map((k) => <button key={k} type="button" role="radio" aria-checked={s.kategori === k} onClick={() => ubah({ kategori: k, kunci: "" })} className={`min-h-11 rounded-md border-[1.5px] px-4 text-[16px] font-semibold ${s.kategori === k ? "border-tinta bg-tinta text-kertas" : "border-garis hover:border-tepi"}`}>{k.replace("/", " atau ")}</button>)}
              </div>
            )}
            <ol className="flex flex-col gap-2">
              {s.opsi.map((o, i) => (
                <li key={i} className="flex items-center gap-2">
                  {s.bentuk !== "kategori" && (
                    <button type="button" role={s.bentuk === "pg" ? "radio" : "checkbox"} aria-checked={kunci.includes(HURUF[i])} aria-label={`${HURUF[i]} jawaban benar`} onClick={() => tekanKunci(i)} className="grid size-12 flex-none place-items-center">
                      <Bulat isi={HURUF[i]} terisi={kunci.includes(HURUF[i])} kotak={s.bentuk === "mcma"} />
                    </button>
                  )}
                  <input className="isian" value={o} data-kolom={`opsi${i}`} onChange={(e) => ubah({ opsi: s.opsi.map((x, j) => (j === i ? e.target.value : x)) })} aria-label={s.bentuk === "kategori" ? `Pernyataan ${i + 1}` : `Pilihan ${HURUF[i]}`} />
                  {s.bentuk === "kategori" && s.kategori.split("/").map((k) => (
                    <button key={k} type="button" role="radio" aria-checked={kunci[i] === k} aria-label={`Pernyataan ${i + 1} ${k}`} onClick={() => tekanKunci(i, k)} className="grid size-12 flex-none place-items-center"><Bulat isi={k[0]} terisi={kunci[i] === k} /></button>
                  ))}
                </li>
              ))}
            </ol>
            {s.bentuk === "kategori" && (
              <div className="flex gap-6">
                {s.opsi.length < 5 && <button type="button" className="tautan" onClick={() => ubah({ opsi: [...s.opsi, ""] })}><Ikon nama="tambah" ukuran={18} /> Pernyataan</button>}
                {s.opsi.length > 3 && <button type="button" className="tautan" onClick={() => ubah({ opsi: s.opsi.slice(0, -1), kunci: kunci.slice(0, s.opsi.length - 1).join() })}>Hapus yang terakhir</button>}
              </div>
            )}
          </fieldset>
          <label className="font-semibold">Pembahasan
            <textarea className="isian mt-1 font-normal" rows={3} value={s.pembahasan} data-kolom="pembahasan" onChange={(e) => ubah({ pembahasan: e.target.value })} placeholder="Cara menemukan jawabannya, dengan kalimat pendek" />
          </label>
          <label className="font-semibold">Diperiksa oleh
            <input className="isian mt-1 font-normal" value={pemeriksa} onChange={(e) => (setPemeriksa(e.target.value), setMasalah([]))} placeholder="Nama guru atau teman yang mengecek kuncinya" />
          </label>
        </div>
        {masalah.length > 0 && <div role="alert" className="mt-6 bg-stabilo px-4 py-3"><p className="font-semibold">Belum bisa disimpan:</p><ul className="mt-1 list-disc pl-5 text-[16px]">{masalah.map((m) => <li key={m}>{m}</li>)}</ul></div>}
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 border-t-[1.5px] border-tinta pt-5">
          <div className="w-full max-w-80"><button type="button" className="pensil" disabled={sibuk} onClick={() => simpan(masihKurang)}>{sibuk ? "Menyimpan…" : masihKurang ? `Simpan, lanjut soal ${nomor + 1}` : "Simpan soal"}</button></div>
          {masihKurang && <button type="button" className="tautan" disabled={sibuk} onClick={() => simpan(false)}>Simpan dan selesai</button>}
        </div>
      </section>
      <aside className="sticky top-[84px] hidden md:block">
        <div className="max-h-[calc(100svh-7rem)] overflow-y-auto border-[1.5px] border-tinta bg-kertas p-6"><Pratinjau s={s} coba={coba} setCoba={setCoba} /></div>
      </aside>
    </div>
  );
}

function Alat({ label, nama, tekan }: { label: React.ReactNode; nama: string; tekan: () => void }) {
  return <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={tekan} aria-label={nama} title={nama} className="grid h-11 min-w-11 flex-none place-items-center rounded-md px-2 text-[17px] hover:bg-isian">{label}</button>;
}

/** Tampilan yang akan dilihat siswa. Bisa dicoba menjawab. */
function Pratinjau({ s, coba, setCoba }: { s: Soal; coba: string; setCoba: (j: string) => void }) {
  return (
    <>
      <p className="mb-4 border-b-[1.5px] border-tinta pb-2 text-[15px] font-semibold">Yang dilihat siswa</p>
      <IsiSoal soal={tampil(s)} jawaban={coba} pilih={setCoba} />
      {s.pembahasan && <div className="mt-6 border-t-[1.5px] border-tinta pt-3"><p className="judul-kecil text-[19px]">Pembahasan</p><p><Teks isi={s.pembahasan} /></p></div>}
    </>
  );
}
