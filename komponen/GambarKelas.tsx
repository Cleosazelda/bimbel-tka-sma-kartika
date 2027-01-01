"use client";
import { useEffect, useState } from "react";
import type { Kelas } from "@/lib/jenis";
import { panggil } from "@/lib/panggil";
import Ikon from "./Ikon";

export default function GambarKelas({ onTutup }: { onTutup: () => void }) {
  const [k, setK] = useState<Kelas | null>(null);
  const [pesan, setPesan] = useState("");
  useEffect(() => void panggil<Kelas>("kelas").then(setK, (e: Error) => setPesan(e.message)), []);

  const streak = k?.streak ?? 0;

  return (
    <section
      role="dialog"
      aria-label="Streak belajar"
      className="naik fixed inset-0 z-30 grid place-items-end bg-tinta/40 backdrop-blur-[2px] md:place-items-center"
      onClick={(e) => e.target === e.currentTarget && onTutup()}
    >
      <div className="lembar w-full pt-5 pr-5 pb-7 md:w-[30rem] md:rounded-md md:border-[1.5px] md:border-tinta md:p-8 md:pl-12">
        <div className="mb-4 flex items-start justify-between">
          <h2 className="judul-kecil text-[26px]">Streak Belajar</h2>
          <button type="button" onClick={onTutup} className="-mt-2 -mr-2 grid size-11 place-items-center rounded-md hover:bg-isian" aria-label="Tutup">
            <Ikon nama="tutup" />
          </button>
        </div>

        {pesan ? (
          <p className="bg-stabilo px-4 py-3 font-semibold">{pesan}</p>
        ) : !k ? (
          <p className="py-4 text-lirih">Memuat…</p>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-md border-[1.5px] border-tinta bg-isian/40 p-5">
              <svg
                viewBox="0 0 24 24"
                width={48}
                height={48}
                aria-hidden
                className={`flex-none ${streak > 0 ? "fill-orange-500 stroke-orange-600 dark:fill-orange-400 dark:stroke-orange-400" : "fill-none stroke-lirih"}`}
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 2c.5 3.5-2 5.5-2 8 0 1.5 1 2.5 2 2.5s2-1 2-2.5c0-.9-.3-1.8-.8-2.6 2.3 1.4 3.8 3.9 3.8 6.6a5 5 0 01-10 0c0-3.2 2-6.2 5-12z" />
              </svg>
              <div>
                <p className="judul text-[40px] leading-none tabular-nums">{streak} hari</p>
                <p className="mt-1 text-[14px] text-lirih">Belajar berturut-turut</p>
              </div>
            </div>

            <p className="text-[15px] font-medium">
              {k.sayaHariIni
                ? "Api hari ini sudah menyala! Pertahankan besok."
                : "Selesaikan 1 latihan atau pre-test hari ini agar streak tidak padam."}
            </p>

            <div className="border-t border-garis pt-3 text-[14px] text-lirih">
              {k.aktifHariIni} dari {k.totalSiswa} siswa di kelas <b>{k.kelas}</b> sudah belajar hari ini.
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
