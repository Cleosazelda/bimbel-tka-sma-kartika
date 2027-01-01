"use client";
import { useEffect, useRef, useState } from "react";
import type { Hasil, Koreksi, Sesi } from "@/lib/jenis";
import { panggil } from "@/lib/panggil";
import Ikon from "./Ikon";
import IsiSoal, { lengkap } from "./IsiSoal";
import Teks from "./Teks";

const JUDUL = { pretest: "Pre-test", latihan: "Latihan", tebalkan: "Menebalkan" };
export type Simpanan = { sesi: Sesi; jawaban: Record<string, string>; koreksi: Record<string, Koreksi>; i: number };
type Props = { awal: Simpanan; nama: string; simpan: (s: Simpanan) => void; onKeluar: () => void; onSelesai: (h: Hasil) => void };

export default function LayarSesi({ awal, nama, simpan, onKeluar, onSelesai }: Props) {
  const { sesi } = awal;
  const [jawaban, setJawaban] = useState(awal.jawaban);
  const [koreksi, setKoreksi] = useState(awal.koreksi);
  const [i, setI] = useState(awal.i);
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const atas = useRef<HTMLDivElement>(null);

  useEffect(() => simpan({ sesi, jawaban, koreksi, i }), [simpan, sesi, jawaban, koreksi, i]);
  useEffect(() => void atas.current?.scrollTo({ top: 0 }), [i]); // void: Chrome baru mengembalikan Promise dari scrollTo

  const s = sesi.soal[i];
  const pretest = sesi.jenis === "pretest";

  useEffect(() => {
    if (!pretest) return;
    const tahan = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    addEventListener("beforeunload", tahan);
    return () => removeEventListener("beforeunload", tahan);
  }, [pretest]);
  const k = koreksi[s.id];
  const terjawab = lengkap(s, jawaban[s.id]);
  const kosong = sesi.soal.findIndex((x) => !lengkap(x, jawaban[x.id]));
  const terakhir = i === sesi.soal.length - 1;

  async function kerja(tugas: () => Promise<void>) {
    setSibuk(true);
    setPesan("");
    try {
      await tugas();
    } catch (e) {
      setPesan((e as Error).message);
    }
    setSibuk(false);
  }
  const periksa = () => kerja(async () => {
    const h = await panggil<Koreksi>("sesi/cek", { token: sesi.token, id_soal: s.id, jawaban: jawaban[s.id] });
    setKoreksi({ ...koreksi, [s.id]: h });
  });
  const kumpulkan = () => kerja(async () => onSelesai(await panggil<Hasil>("sesi/kirim", { token: sesi.token, jawaban })));

  let tombol: { teks: string; tekan: () => void; mati?: boolean };
  if (!pretest && !k) tombol = { teks: "Periksa jawaban", tekan: periksa, mati: !terjawab };
  else if (!terakhir && (terjawab || !pretest)) tombol = { teks: "Soal berikutnya", tekan: () => setI(i + 1) };
  else if (kosong >= 0) tombol = { teks: terjawab ? `Isi soal nomor ${kosong + 1}` : terakhir ? "Kumpulkan jawaban" : "Soal berikutnya", tekan: () => setI(kosong), mati: !terjawab };
  else tombol = { teks: pretest ? "Kumpulkan jawaban" : "Selesai", tekan: kumpulkan };

  return (
    <section aria-label={`${JUDUL[sesi.jenis]} ${nama}`} className="naik fixed inset-0 z-30 flex justify-center md:py-6" style={{ animationDelay: "0.45s" }}>
      <div className="lembar flex w-full max-w-6xl flex-col md:border-[1.5px] md:border-tinta">
        <header className="flex items-center gap-3 border-b-[1.5px] border-tinta py-1 pr-1 md:pl-4">
          <div className="min-w-0 flex-1 py-1 leading-tight">
            <h2 className="font-bold">{JUDUL[sesi.jenis]} <span className="tabular-nums">{i + 1}/{sesi.soal.length}</span></h2>
            <p className="truncate text-[15px] text-lirih">{nama}</p>
          </div>
          {!pretest ? (
            <button type="button" onClick={onKeluar} className="flex min-h-12 items-center gap-2 px-3 text-[15px] font-semibold"><span className="hidden md:inline">Simpan dan keluar</span><Ikon nama="tutup" /></button>
          ) : (
            <span className="px-3 text-[13px] font-semibold text-lirih">Wajib diselesaikan</span>
          )}
        </header>
        <div className="flex min-h-0 flex-1">
          <div ref={atas} className="min-w-0 flex-1 overflow-y-auto py-5 pr-4 md:px-10 md:py-9">
            <div key={s.id} className="muncul mx-auto max-w-2xl">
              <IsiSoal soal={s} jawaban={jawaban[s.id] ?? ""} kunci={k?.kunci} pilih={k ? undefined : (j) => setJawaban({ ...jawaban, [s.id]: j })} />
              {k && (
                <div className="naik mt-6 border-t-[1.5px] border-tinta pt-4" role="status">
                  <p className="judul-kecil mb-1 text-[22px]">{k.benar ? "Benar" : "Belum tepat"}</p>
                  <p className="text-[18px]"><Teks isi={k.pembahasan} /></p>
                </div>
              )}
            </div>
          </div>
          <LembarJawab sesi={sesi} jawaban={jawaban} koreksi={koreksi} i={i} pindah={pretest ? setI : undefined} />
        </div>
        <footer className="border-t-[1.5px] border-tinta py-3 pr-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-10">
          <div className="mb-3 flex gap-[5px] md:hidden" aria-hidden>
            {sesi.soal.map((x, j) => (
              <button key={x.id} type="button" tabIndex={-1} disabled={!pretest} onClick={() => setI(j)} className="flex-1 py-2">
                <span className={`block h-[7px] border-[1.5px] border-tinta ${lengkap(x, jawaban[x.id]) ? "bg-tinta" : j === i ? "bg-kuning" : ""}`} />
              </button>
            ))}
          </div>
          {pesan && <p role="alert" className="mb-3 bg-stabilo px-3 py-2 text-[16px]">{pesan}</p>}
          <div className="flex items-center gap-3">
            {pretest && <button type="button" className="tombol !min-h-15 !px-4" disabled={i === 0} onClick={() => setI(i - 1)} aria-label="Soal sebelumnya"><Ikon nama="kiri" /></button>}
            <div className="flex-1 md:ml-auto md:max-w-sm"><button type="button" className="pensil" disabled={sibuk || tombol.mati} onClick={tombol.tekan}>{sibuk ? "Sebentar…" : tombol.teks}</button></div>
          </div>
        </footer>
      </div>
    </section>
  );
}

/** Lembar jawab kecil di samping, terisi mengikuti jawaban siswa. */
function LembarJawab({ sesi, jawaban, koreksi, i, pindah }: { sesi: Sesi; jawaban: Record<string, string>; koreksi: Record<string, Koreksi>; i: number; pindah?: (i: number) => void }) {
  return (
    <aside className="hidden w-72 flex-none overflow-y-auto border-l-[1.5px] border-garis px-6 py-7 md:block">
      <h3 className="mb-3 text-[15px] font-semibold">Lembar jawab</h3>
      <ol>
        {sesi.soal.map((s, j) => {
          const jwb = (jawaban[s.id] ?? "").split(",");
          const isi = s.bentuk === "kategori" ? s.opsi.map((_, n) => ({ h: jwb[n]?.[0] ?? "", on: !!jwb[n] })) : s.opsi.map((o, n) => ({ h: "ABCDE"[n], on: jwb.includes(o.kode) }));
          return (
            <li key={s.id}>
              <button type="button" disabled={!pindah} onClick={() => pindah?.(j)} aria-label={`Soal ${j + 1}`} aria-current={j === i ? "step" : undefined}
                className={`flex h-11 w-full items-center gap-[7px] px-2 text-[13px] font-semibold enabled:hover:bg-isian ${j === i ? "bg-isian" : ""}`}>
                <span className="w-6 text-left text-[15px] tabular-nums">{j + 1}</span>
                {isi.map((o, n) => (
                  <span key={n} className={`grid size-[23px] place-items-center border-[1.5px] transition-colors ${s.bentuk === "mcma" ? "rounded-[5px]" : "rounded-full"} ${o.on ? "border-tinta bg-tinta text-kertas" : "border-tepi text-lirih"}`}>{o.h}</span>
                ))}
                {koreksi[s.id] && <Ikon nama={koreksi[s.id].benar ? "cek" : "silang"} ukuran={18} className="ml-auto" />}
              </button>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
