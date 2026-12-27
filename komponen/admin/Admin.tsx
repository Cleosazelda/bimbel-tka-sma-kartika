"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { panggil } from "@/lib/panggil";
import Ikon from "../Ikon";
import { useKembali } from "../useKembali";
import DaftarSoal from "./DaftarSoal";
import DaftarTopik from "./DaftarTopik";
import FormSoal from "./FormSoal";
import FormTopik from "./FormTopik";
import type { Isi, Layar } from "./jenis";
import Siswa from "./Siswa";
import TempelSoal from "./TempelSoal";

type Props = { contoh: boolean; mapel: { id: string; nama: string }[]; malam: boolean; gantiTema: () => void; keluar: () => void };

export default function Admin({ contoh, mapel, malam, gantiTema, keluar }: Props) {
  const [isi, setIsi] = useState<Isi | null>(null);
  const [bagian, setBagian] = useState<"topik" | "siswa">("topik");
  const [idMapel, setIdMapel] = useState(mapel[0]?.id ?? "");
  const [tumpuk, setTumpuk] = useState<Layar[]>([{ n: "daftar" }]);
  const [pesan, setPesan] = useState("");
  const [pemeriksa, setPemeriksa] = useState("");
  const jaga = useRef<(() => boolean) | null>(null); // layar yang isinya belum disimpan menahan perpindahan

  const pasangJaga = useCallback((f: (() => boolean) | null) => void (jaga.current = f), []);
  const muat = useCallback(() => panggil<Isi>("admin/isi").then(setIsi, (e) => setPesan(e.message)), []);
  useEffect(() => void muat(), [muat]);
  useEffect(() => {
    if (!pesan) return;
    const t = setTimeout(() => setPesan(""), 5000);
    return () => clearTimeout(t);
  }, [pesan]);

  const layar = tumpuk[tumpuk.length - 1];
  const buka = (l: Layar) => (setTumpuk((t) => [...t, l]), scrollTo(0, 0));
  const ganti = (l: Layar) => setTumpuk((t) => [...t.slice(0, -1), l]);
  const tutup = useCallback(() => {
    if (jaga.current?.()) return false;
    setTumpuk((t) => (t.length > 1 ? t.slice(0, -1) : t));
    scrollTo(0, 0);
  }, []);
  useKembali(tumpuk.length - 1, tutup);
  const pindah = (b: typeof bagian) => {
    if (jaga.current?.()) return;
    setBagian(b);
    setTumpuk([{ n: "daftar" }]);
  };

  const umum = { isi: isi!, muat, tutup, pasangJaga, setPesan };
  const tombol = "grid size-11 place-items-center rounded-md hover:bg-isian";
  return (
    <div className="flex min-h-[100svh] flex-col">
      <header className="sticky top-0 z-20 flex items-center gap-1 border-b-[1.5px] border-tinta bg-kertas px-3 py-2 md:px-8">
        <nav aria-label="Bagian admin" className="flex">
          {(["topik", "siswa"] as const).map((b) => (
            <button key={b} type="button" onClick={() => pindah(b)} aria-current={bagian === b ? "page" : undefined}
              className={`min-h-11 px-4 text-[17px] font-semibold ${bagian === b ? "bg-tinta text-kertas" : "hover:bg-isian"}`}>{b === "topik" ? "Topik" : "Siswa"}</button>
          ))}
        </nav>
        <button type="button" onClick={gantiTema} className={`${tombol} ml-auto`} aria-label={malam ? "Pakai tampilan siang" : "Pakai tampilan malam"}><Ikon nama={malam ? "siang" : "malam"} /></button>
        <button type="button" onClick={keluar} className={tombol} aria-label="Keluar"><Ikon nama="keluar" /></button>
      </header>
      {contoh && <p className="bg-stabilo px-4 py-2 text-[15px] md:px-8"><b>Mode contoh.</b> Semua tombol bisa dicoba, tetapi perubahannya hilang saat server dimulai ulang.</p>}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col md:px-8 md:py-8">
        {!isi ? <p className="p-6">Memuat…</p>
        : bagian === "siswa" ? <Siswa {...umum} />
        : layar.n === "daftar" ? <DaftarTopik {...umum} mapel={mapel} idMapel={idMapel} setIdMapel={setIdMapel} buka={buka} />
        : layar.n === "topik" ? <FormTopik key={layar.id ?? "baru"} {...umum} id={layar.id} idMapel={idMapel} buka={buka} ganti={ganti} />
        : layar.n === "soal" ? <DaftarSoal {...umum} wadah={layar.wadah} buka={buka} />
        : layar.n === "tulis" ? <FormSoal key={layar.soal?.id_soal ?? "baru"} {...umum} wadah={layar.wadah} lama={layar.soal} pemeriksa={pemeriksa} setPemeriksa={setPemeriksa} />
        : <TempelSoal {...umum} wadah={layar.wadah} pemeriksa={pemeriksa} setPemeriksa={setPemeriksa} />}
      </main>
      {pesan && <p role="status" className="naik fixed inset-x-4 bottom-24 z-50 mx-auto w-fit max-w-md bg-tinta px-5 py-3 font-medium text-kertas">{pesan}</p>}
    </div>
  );
}

export type Umum = {
  isi: Isi; muat: () => Promise<void>; tutup: () => boolean | void; setPesan: (p: string) => void;
  pasangJaga: (f: (() => boolean) | null) => void; // dipakai layar yang isinya belum disimpan
};

export function Kepala({ judul, kembali, tutup, children }: { judul: string; kembali?: string; tutup?: () => void; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      {tutup && <button type="button" className="tautan -mt-2 mb-1" onClick={() => tutup()}><Ikon nama="kiri" ukuran={18} /> {kembali}</button>}
      <h1 className="judul text-[34px] md:text-[52px]">{judul}</h1>
      {children}
    </div>
  );
}
export const LEMBAR = "lembar flex-1 py-6 pr-4 md:flex-none md:py-9 md:pr-10 md:pl-14";
