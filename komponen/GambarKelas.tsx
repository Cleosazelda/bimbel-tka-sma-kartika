"use client";
import { useEffect, useState } from "react";
import type { Kelas } from "@/lib/jenis";
import { panggil } from "@/lib/panggil";
import Ikon from "./Ikon";

const [KOLOM, BARIS] = [15, 7];
// Setiap minggu gambarnya berganti. Nilainya ukuran bulatan, 0 sampai 1.
const GAMBAR: ((x: number, y: number) => number)[] = [
  (x, y) => (Math.hypot(x - 11, y - 1.6) < 1.7 ? 1 : y > 1.2 + Math.abs(x - 5) * 0.85 || y > 3 + Math.abs(x - 11) * 0.7 ? 0.9 : 0.22),
  (x, y) => (y > 3.4 + 1.3 * Math.sin(x * 0.85) ? 0.95 : y > 1.9 + 1.2 * Math.sin(x * 0.85 + 1) ? 0.55 : 0.2),
  (x, y) => (Math.hypot(x - 7, y - 3) < 3.4 && Math.hypot(x - 8.7, y - 2.3) > 2.9 ? 1 : (x * 7 + y * 5) % 11 === 0 ? 0.6 : 0.2),
];

export default function GambarKelas({ onTutup }: { onTutup: () => void }) {
  const [k, setK] = useState<Kelas | null>(null);
  const [pesan, setPesan] = useState("");
  useEffect(() => void panggil<Kelas>("kelas").then(setK, (e: Error) => setPesan(e.message)), []);
  const total = KOLOM * BARIS;
  const terisi = k ? Math.min(total, Math.round((k.terisi / k.target) * total)) : 0;
  const gambar = GAMBAR[(k?.minggu ?? 0) % GAMBAR.length];
  // Urutan terisi diacak tetap, supaya gambarnya muncul merata
  const urut = (i: number) => (i * 47 + 13) % total;
  return (
    <section role="dialog" aria-label="Gambar kelas" className="naik fixed inset-0 z-30 grid place-items-end md:place-items-center" onClick={(e) => e.target === e.currentTarget && onTutup()}>
      <div className="lembar w-full pt-5 pr-5 pb-7 md:w-[38rem] md:border-[1.5px] md:border-tinta md:p-8 md:pl-12">
        <div className="mb-4 flex items-start justify-between">
          <h2 className="judul text-[32px]">Gambar kelas {k?.kelas}</h2>
          <button type="button" onClick={onTutup} className="-mt-2 -mr-2 grid size-12 place-items-center" aria-label="Tutup"><Ikon nama="tutup" /></button>
        </div>
        <svg viewBox={`-0.6 -0.6 ${KOLOM + 0.2} ${BARIS + 0.2}`} className="w-full" role="img" aria-label={`${terisi} dari ${total} bulatan terisi`}>
          {Array.from({ length: total }, (_, i) => {
            const [x, y] = [i % KOLOM, Math.floor(i / KOLOM)];
            const ada = urut(i) < terisi;
            return (
              <g key={i}>
                <circle cx={x} cy={y} r={0.42} fill="none" stroke="var(--garis)" strokeWidth={0.05} />
                {ada && <circle className="muncul" style={{ animationDelay: `${urut(i) * 12}ms` }} cx={x} cy={y} r={0.12 + 0.33 * gambar(x, y)} fill="var(--tinta)" />}
              </g>
            );
          })}
        </svg>
        <p className="mt-4">{pesan || (k ? `Sudah ${k.terisi} dari ${k.target} bulatan. ${k.sayaHariIni ? "Bulatanmu hari ini sudah masuk." : "Selesaikan satu sesi untuk mengisi bulatanmu hari ini."} ${k.sisaHari ? `Tinggal ${k.sisaHari} hari sebelum gambarnya berganti.` : "Besok gambarnya berganti."}` : "Memuat…")}</p>
      </div>
    </section>
  );
}
