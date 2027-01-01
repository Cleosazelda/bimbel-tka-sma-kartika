"use client";
import { useEffect, useRef, useState } from "react";
import type { Hasil, JenisSesi, Topik } from "@/lib/jenis";
import Ikon from "./Ikon";

type Props = {
  hasil: Hasil; jenis: JenisSesi; topik: Topik; berikutnya?: string; onHitam: () => void;
  onPeta: () => void; onPelajari: (idSub: string) => void; onUlang: () => void; onBahas: () => void;
};

/** Angka naik dari 0 ke nilai akhir. */
function Nilai({ ke, className }: { ke: number; className: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const mulai = performance.now();
    let id = 0;
    const maju = (t: number) => {
      const p = Math.min(1, (t - mulai) / 900);
      setN(Math.round(ke * (1 - Math.pow(1 - p, 3))));
      if (p < 1) id = requestAnimationFrame(maju);
    };
    id = requestAnimationFrame(maju);
    return () => cancelAnimationFrame(id);
  }, [ke]);
  return <span className={className} aria-label={String(ke)}>{n}</span>;
}

export default function LayarHasil(p: Props) {
  const { hasil: h, jenis, topik } = p;
  if (jenis === "pretest" && h.lulus) return <Lulus {...p} />;
  const nama = (id: string) => topik.submateri.find((s) => s.id === id);
  const huruf = (id: string) => id.split("-")[1];
  return (
    <section className="naik fixed inset-0 z-30 grid items-end overflow-y-auto md:items-center md:justify-center md:p-8" aria-label="Hasil">
      <div className="lembar w-full pt-6 pr-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:w-[34rem] md:p-10 md:pl-14">
        <p className="font-semibold">{jenis === "pretest" ? "Nilai pre-test" : jenis === "latihan" ? "Latihan selesai" : "Selesai menebalkan"}</p>
        <Nilai ke={h.nilai} className="judul -ml-1 block text-[128px] !leading-[0.86] tabular-nums md:text-[168px]" />
        {jenis === "pretest" ? (
          <>
            <p className="mt-3 text-[18px]">Butuh 80 untuk {p.berikutnya ? <>membuka <b>{p.berikutnya}</b></> : "lulus topik ini"}. {h.jumlah_benar} dari {h.jumlah_soal} soal sudah benar.</p>
            <ul className="my-5 border-t-[1.5px] border-tinta">
              {h.rincian.map((r) => (
                <li key={r.id_submateri} className={`flex items-center gap-3 border-b border-garis px-2 py-2.5 ${r.id_submateri === h.lemah ? "bg-stabilo" : ""}`}>
                  <span className="flex-1 leading-tight font-semibold">{huruf(r.id_submateri)}. {nama(r.id_submateri)?.nama}{r.id_submateri === h.lemah && <span className="block text-[14px] font-normal">Paling lemah</span>}</span>
                  <span className="flex gap-[5px]" aria-label={`${r.benar} benar dari ${r.total}`}>
                    {Array.from({ length: r.total }, (_, i) => <span key={i} className={`size-[18px] rounded-full border-2 border-tinta ${i < r.benar ? "bg-tinta" : ""}`} />)}
                  </span>
                </li>
              ))}
            </ul>
            <button type="button" className="pensil" onClick={() => p.onPelajari(h.lemah)}>Pelajari {nama(h.lemah)?.nama}</button>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="button" className="tombol" onClick={p.onPeta}>Kembali ke gunung</button>
              {h.pembahasanTerbuka && <button type="button" className="tombol" onClick={p.onBahas}>Lihat pembahasan</button>}
            </div>
            {!h.pembahasanTerbuka && <p className="mt-3 text-[15px] text-lirih">{h.dihitung ? "" : "Percobaan ini terlalu cepat, jadi tidak dihitung. "}Pembahasan terbuka {h.sisaPercobaan} percobaan lagi, atau saat kamu lulus.</p>}
          </>
        ) : (
          <>
            <p className="my-5 text-[18px]">{h.jumlah_benar} dari {h.jumlah_soal} benar. {jenis === "latihan" ? "Nilai latihan tidak mengunci apa pun." : h.lulus ? "Gunungnya kembali tebal, dan lebih lama memudar lagi." : "Belum 80, jadi besok memudar lagi."}</p>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="tombol !bg-tinta !text-kertas hover:opacity-90" onClick={p.onPeta}>Kembali ke gunung</button>
              {jenis === "latihan" && <button type="button" className="tombol" onClick={p.onUlang}>Latihan lagi</button>}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

const CORET = "M30 74 L74 26 L36 104 L112 28 L46 140 L142 36 L64 164 L168 60 L92 172 L176 96 L128 170 L170 134";

/** Siswa menghitamkan sendiri bulatannya, lalu kabut di gunung berikutnya terbuka. */
function Lulus({ hasil: h, topik, berikutnya, onHitam, onPeta, onBahas }: Props) {
  const [isi, setIsi] = useState(0);
  const lama = useRef<{ x: number; y: number } | null>(null);
  const selesai = isi >= 1;
  const tambah = (n: number) => setIsi((x) => Math.min(1, x + n));
  useEffect(() => {
    if (selesai) onHitam();
  }, [selesai, onHitam]);
  return (
    <section className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden" aria-label="Lulus">
      <header className="naik flex items-start justify-between p-5 md:p-10">
        <div>
          <p className="font-semibold">Lulus {topik.nama}</p>
          <Nilai ke={h.nilai} className="judul block text-[96px] !leading-[0.9] tabular-nums md:text-[160px]" />
        </div>
      </header>
      {!selesai ? (
        <div className="muncul flex flex-1 flex-col items-center justify-center gap-5" style={{ animationDelay: "0.6s" }}>
          <div role="img" aria-label="Bulatan untuk digosok" className="relative size-52 cursor-crosshair touch-none rounded-full border-4 border-tinta bg-kertas md:size-60"
            onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), (lama.current = { x: e.clientX, y: e.clientY }), tambah(0.05))}
            onPointerMove={(e) => {
              if (!lama.current) return;
              tambah(Math.hypot(e.clientX - lama.current.x, e.clientY - lama.current.y) / 1300);
              lama.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerUp={() => (lama.current = null)} onPointerCancel={() => (lama.current = null)}>
            <svg viewBox="0 0 200 200" className="absolute inset-0 overflow-hidden rounded-full" aria-hidden>
              <path d={CORET} pathLength={1} fill="none" stroke="var(--tinta)" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - isi} opacity={isi ? 1 : 0} />
            </svg>
          </div>
          <p className="bg-kertas px-3 py-1 text-[19px] font-semibold">Gosok sampai penuh</p>
          <button type="button" className="tombol" onClick={() => setIsi(1)}>Isi langsung</button>
        </div>
      ) : (
        <div className="naik lembar mx-0 pt-5 pr-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:m-10 md:ml-auto md:w-[25rem] md:p-8 md:pl-12" style={{ animationDelay: "1.6s" }}>
          <p className="mb-4 text-[18px]">{berikutnya ? <>Kabutnya hilang. <b>{berikutnya}</b> sudah terbuka.</> : "Semua topik yang tersedia sudah lulus."}</p>
          <div className="flex flex-col gap-3">
            <button type="button" className="pensil" onClick={onPeta}>{berikutnya ? "Ke topik berikutnya" : "Kembali ke gunung"}</button>
            <button type="button" className="tombol w-fit" onClick={onBahas}>Lihat pembahasan <Ikon nama="kanan" ukuran={18} /></button>
          </div>
        </div>
      )}
    </section>
  );
}
