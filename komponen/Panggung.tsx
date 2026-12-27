"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Gunung, type Sudut, type TopikGunung } from "@/lib/gunung";

const Mesin = createContext<Gunung | null>(null);
const warna = (nama: string): [number, number, number] => {
  let h = getComputedStyle(document.documentElement).getPropertyValue(nama).trim().slice(1);
  if (h.length === 3) h = [...h].map((x) => x + x).join(""); // #fff sama dengan #ffffff
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
};

type Props = {
  topik: TopikGunung[]; benih: number; sudut: Sudut; geser: { x: number; y: number }; malam: boolean;
  /** Tampil di belakang gunung. */
  judul?: ReactNode; topikMatahari: number; onGeser?: (arah: 1 | -1) => void; children?: ReactNode;
};

/** Adegan gunung di belakang semua layar siswa. Tanpa WebGL2, layar tetap bisa dipakai dengan latar polos. */
export default function Panggung({ topik, benih, sudut, geser, malam, judul, topikMatahari, onGeser, children }: Props) {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const [mesin, setMesin] = useState<Gunung | null>(null);
  const awal = useRef(true);

  useEffect(() => {
    let g: Gunung | null = null;
    try {
      g = new Gunung(kanvas.current!, matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      console.warn("Adegan 3D tidak bisa dibuka:", e);
    }
    setMesin(g);
    return () => g?.hancur();
  }, []);

  const { x, y } = geser;
  useEffect(() => mesin?.lihat(sudut, { x, y }), [mesin, sudut, x, y]);
  useEffect(() => {
    mesin?.aturTopik(topik, benih, awal.current);
    if (mesin) awal.current = false;
  }, [mesin, topik, benih]);
  useEffect(() => {
    mesin?.aturWarna({ kertas: warna("--kertas"), tinta: warna("--tinta"), kuning: warna("--kuning") }, malam);
  }, [mesin, malam]);

  // Usap ke samping untuk pindah gunung
  const mulai = useRef<{ x: number; y: number } | null>(null);
  return (
    <Mesin.Provider value={mesin}>
      <div className="panggung" onPointerDown={(e) => (mulai.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const m = mulai.current;
          mulai.current = null;
          if (m && Math.abs(e.clientX - m.x) > 60 && Math.abs(e.clientX - m.x) > 1.5 * Math.abs(e.clientY - m.y)) onGeser?.(e.clientX < m.x ? 1 : -1);
        }}>
        <Titik topik={topikMatahari} sub="matahari" className="matahari" />
        {judul}
        <canvas ref={kanvas} className={mesin ? "" : "invisible"} aria-hidden />
        {children}
      </div>
    </Mesin.Provider>
  );
}

/** Elemen HTML yang menempel di satu titik gunung. */
export function Titik({ topik, sub, className = "titik-peta", children }: { topik: number; sub: number | "puncak" | "matahari"; className?: string; children?: ReactNode }) {
  const mesin = useContext(Mesin);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => mesin?.pasang(el.current!, topik, sub), [mesin, topik, sub]);
  return <div ref={el} className={className} style={{ visibility: mesin || sub === "matahari" ? undefined : "hidden", transform: mesin ? undefined : "translate(68vw, 26vh)" }}>{children}</div>;
}
