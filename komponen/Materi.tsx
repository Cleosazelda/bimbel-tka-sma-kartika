"use client";
import type { Sub } from "@/lib/jenis";
import type { Tautan } from "@/lib/tautan";
import Ikon from "./Ikon";

export type BukaMateri = { sub: Sub; jenis: "ebook" | "video"; tautan: Tautan & { contoh?: boolean } };
type Props = BukaMateri & { onGanti: (jenis: "ebook" | "video") => void; onLatihan: () => void; onTutup: () => void };

/** Ebook dan video dari tautan, ditampilkan di dalam aplikasi. */
export default function Materi({ sub, jenis, tautan, onGanti, onLatihan, onTutup }: Props) {
  const lain = jenis === "ebook" ? "video" : "ebook";
  const adaLain = lain === "video" ? sub.adaVideo : sub.adaEbook;
  return (
    <section role="dialog" aria-label={sub.nama} className="naik fixed inset-0 z-30 flex flex-col bg-kertas">
      <header className="flex items-center gap-2 border-b-[1.5px] border-tinta py-1 pr-1 pl-4 md:pl-8">
        <h2 className="flex-1 truncate font-semibold">{sub.nama}</h2>
        <a href={tautan.tampil} target="_blank" rel="noreferrer" className="grid size-12 place-items-center" aria-label="Buka di tab baru"><Ikon nama="luar" /></a>
        <button type="button" onClick={onTutup} className="grid size-12 place-items-center" aria-label="Tutup"><Ikon nama="tutup" /></button>
      </header>
      <div className={`relative min-h-0 flex-1 bg-isian ${jenis === "video" ? "grid place-items-center md:p-8" : ""}`} key={tautan.tampil}>
        {tautan.contoh ? (
          <div className="grid h-full w-full place-items-center p-8 text-center"><p className="max-w-sm">{jenis === "ebook" ? "Ebook" : "Video"} dari tautan yang ditempel admin tampil di sini.</p></div>
        ) : tautan.jenis === "lain" ? (
          <div className="grid h-full w-full place-items-center p-8 text-center">
            <div className="flex max-w-sm flex-col items-center gap-4"><p>Situs ini tidak bisa ditampilkan di dalam aplikasi.</p><a className="tombol" href={tautan.tampil} target="_blank" rel="noreferrer">Buka di tab baru <Ikon nama="luar" ukuran={18} /></a></div>
          </div>
        ) : (
          <iframe src={tautan.tampil} title={`${jenis === "ebook" ? "Ebook" : "Video"} ${sub.nama}`} allow="fullscreen; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
            className={jenis === "video" ? "aspect-video max-h-full w-full max-w-6xl bg-black" : "h-full w-full"} />
        )}
      </div>
      <footer className="flex flex-wrap items-center gap-3 border-t-[1.5px] border-tinta px-4 py-3 md:px-8">
        <button type="button" className="tombol" disabled={!adaLain} onClick={() => onGanti(lain)}>{adaLain ? (lain === "video" ? "Tonton videonya" : "Baca ebooknya") : `Belum ada ${lain}`}</button>
        <button type="button" className="tombol ml-auto !bg-tinta !text-kertas hover:opacity-90" onClick={onLatihan}><Ikon nama="tulis" ukuran={18} /> Latihan 5 soal</button>
      </footer>
    </section>
  );
}
