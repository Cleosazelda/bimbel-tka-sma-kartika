import { useMemo, useState } from "react";
import { panggil } from "@/lib/panggil";
import { NAMA_BENTUK, uraikanSoal } from "@/lib/soal";
import Ikon from "../Ikon";
import Teks from "../Teks";
import { Kepala, LEMBAR, type Umum } from "./Admin";
import { namaWadah } from "./DaftarSoal";
import { HURUF_SUB, type Wadah } from "./jenis";

const CONTOH = `1. Hasil dari 2^3 + 4 adalah …
A. 8
B. 10
C. 12
D. 14
E. 16
Kunci: C
Pembahasan: 2^3 = 8, lalu 8 + 4 = 12.

2. Mana saja bilangan prima?
A. 2
B. 4
C. 7
D. 9
E. 11
Kunci: A, C, E
Pembahasan: 4 dan 9 punya faktor lain.

3. Tentukan benar atau salah.
A. 5 > 3
B. 2 + 2 = 5
C. 10 habis dibagi 5
Kunci: Benar, Salah, Benar
Pembahasan: 2 + 2 = 4, jadi pernyataan kedua salah.`;

type Props = Umum & { wadah: Wadah; pemeriksa: string; setPemeriksa: (n: string) => void };

export default function TempelSoal({ isi, muat, tutup, setPesan, wadah, pemeriksa, setPemeriksa }: Props) {
  const [teks, setTeks] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const sub = isi.submateri.filter((s) => s.id_topik === wadah.id_topik);
  const pretest = wadah.jenis === "pretest";
  const contoh = pretest ? CONTOH.replace(/^(\d\. .*)$/gm, "$1").replace(/^Pembahasan/gm, "Submateri: A\nPembahasan") : CONTOH;
  const terbaca = useMemo(() => uraikanSoal(teks).map((s) => {
    const kenal = sub.some((x, i) => [HURUF_SUB[i], String(i + 1), x.nama_submateri].some((v) => v.toLowerCase() === s.submateri.trim().toLowerCase()));
    return { ...s, masalah: pretest && !kenal ? [...s.masalah, `Tulis baris "Submateri: A"`] : s.masalah };
  }), [teks, pretest, sub]);
  const rusak = terbaca.filter((s) => s.masalah.length).length;

  async function simpan() {
    if (!pemeriksa.trim()) return setGalat("Isi nama pemeriksanya.");
    setSibuk(true);
    setGalat("");
    try {
      const r = await panggil<{ tersimpan: number }>("admin/soal", { ...wadah, teks, diperiksa_oleh: pemeriksa });
      await muat();
      setPesan(`${r.tersimpan} soal tersimpan.`);
      tutup();
    } catch (e) {
      setGalat((e as Error).message);
      setSibuk(false);
    }
  }
  return (
    <section className={LEMBAR}>
      <Kepala judul="Tempel banyak soal" kembali={namaWadah(isi, wadah)} tutup={tutup}>
        <p className="mt-3 max-w-2xl">Salin dari Word atau WhatsApp dengan susunan seperti contoh. Bentuk soalnya dibaca dari kunci: satu huruf, beberapa huruf, atau Benar dan Salah.</p>
      </Kepala>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <textarea className="isian min-h-[26rem] text-[16px]" value={teks} onChange={(e) => (setTeks(e.target.value), setGalat(""))} placeholder={contoh} aria-label="Soal yang ditempel" />
          {!teks && <button type="button" className="tautan" onClick={() => setTeks(contoh)}>Coba dengan contoh ini</button>}
        </div>
        <div>
          <p className="border-b-[1.5px] border-tinta pb-2 font-semibold">{terbaca.length ? `${terbaca.length} soal terbaca${rusak ? `, ${rusak} perlu diperbaiki` : ""}` : "Hasil bacaannya muncul di sini"}</p>
          <ol>
            {terbaca.map((s) => (
              <li key={s.no} className={`grid grid-cols-[1.8rem_1fr_auto] gap-x-2 border-b border-garis px-2 py-3 ${s.masalah.length ? "bg-stabilo" : ""}`}>
                <b className="tabular-nums">{s.no}</b>
                <div className="min-w-0">
                  <p className="line-clamp-2 font-medium"><Teks isi={s.pertanyaan} /></p>
                  {s.masalah.length ? s.masalah.map((m) => <p key={m} className="text-[15px]">{m}</p>) : <p className="text-[15px] text-lirih">{NAMA_BENTUK[s.bentuk]}. Kunci {s.kunci.replaceAll(",", ", ")}.</p>}
                </div>
                <Ikon nama={s.masalah.length ? "silang" : "cek"} ukuran={20} />
              </li>
            ))}
          </ol>
        </div>
      </div>
      <label className="mt-6 block max-w-md font-semibold">Diperiksa oleh
        <input className="isian mt-1 font-normal" value={pemeriksa} onChange={(e) => (setPemeriksa(e.target.value), setGalat(""))} placeholder="Nama guru atau teman yang mengecek kuncinya" />
      </label>
      {galat && <p role="alert" className="mt-4 bg-stabilo px-4 py-3 font-semibold">{galat}</p>}
      <div className="mt-6 max-w-80"><button type="button" className="pensil" disabled={sibuk || !terbaca.length || rusak > 0} onClick={simpan}>{sibuk ? "Menyimpan…" : terbaca.length ? `Simpan ${terbaca.length} soal` : "Simpan soal"}</button></div>
    </section>
  );
}
