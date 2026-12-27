"use client";
import { useState } from "react";
import type { JenisSesi, Peta, Sub, Topik } from "@/lib/jenis";
import Bulat from "./Bulat";
import Ikon from "./Ikon";
import { Titik } from "./Panggung";

const HURUF = "ABCDEFGH";
type Aksi = {
  pilihTopik: (i: number) => void; pilihSub: (i: number | null) => void;
  buka: (sub: Sub, jenis: "ebook" | "video") => Promise<void>; kerjakan: (jenis: JenisSesi, topik: Topik, sub?: Sub) => Promise<void>; bahas: (t: Topik) => void;
};
type Props = { data: Peta; topik: number; sub: number | null; aksi: Aksi };

export const pelajari = (s: Sub) => s.dibaca || s.ditonton || s.latihan !== null;

/** Bulatan yang menempel di gunung. */
export function BulatanGunung({ data, topik, sub, aksi }: Props) {
  const t = data.peta[topik];
  const jumlah = data.peta.length + data.segera.length;
  return (
    <>
      {t && !t.terkunci && (
        <>
          {t.submateri.map((s, i) => {
            const tuju = data.langkah?.jenis === "submateri" && data.langkah.id === s.id;
            return (
              <Titik key={s.id} topik={topik} sub={i}>
                <button type="button" onClick={() => aksi.pilihSub(i)} aria-label={`${HURUF[i]}. ${s.nama}`} className={`group size-12 place-items-center ${sub !== null && sub !== i ? "opacity-40" : ""}`} style={{ display: "grid" }}>
                  <Bulat isi={HURUF[i]} terisi={pelajari(s)} className={tuju ? "!bg-kuning !text-[#1f2226]" : ""} />
                  <span className="pointer-events-none absolute top-1/2 left-12 hidden -translate-y-1/2 bg-tinta px-2 py-1 text-[15px] font-semibold whitespace-nowrap text-kertas opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 md:block">{s.nama}</span>
                </button>
              </Titik>
            );
          })}
          {sub === null && (
            <Titik topik={topik} sub="puncak">
              <button type="button" onClick={() => aksi.pilihSub(null)} aria-label={`Pre-test ${t.nama}${t.lulus ? ", sudah lulus" : ""}`} className="tombol !min-h-11 !px-3 whitespace-nowrap" style={{ marginTop: -46 }}>
                {t.lulus ? <Ikon nama="cek" ukuran={18} /> : <Ikon nama="tulis" ukuran={18} />} {t.lulus ? "Lulus" : "Pre-test"}
              </button>
            </Titik>
          )}
        </>
      )}
      {[topik - 1, topik + 1].filter((i) => i >= 0 && i < jumlah && sub === null).map((i) => {
        const lain = data.peta[i];
        return (
          <Titik key={i} topik={i} sub="puncak">
            <button type="button" onClick={() => aksi.pilihTopik(i)} aria-label={`Ke topik ${i + 1}${!lain || lain.terkunci ? ", masih terkunci" : ""}`} className="bulat !size-11" style={{ marginTop: -38 }}>
              {!lain || lain.terkunci ? <Ikon nama="gembok" ukuran={20} /> : i + 1}
            </button>
          </Titik>
        );
      })}
    </>
  );
}

export default function PanelPeta({ data, topik, sub, tersimpan, aksi }: Props & { tersimpan: string | null }) {
  const jumlah = data.peta.length + data.segera.length;
  const t = data.peta[topik];
  const s = sub === null ? undefined : t?.submateri[sub];
  return (
    <aside className="lembar max-h-[56svh] overflow-y-auto pt-5 pr-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:max-h-[calc(100svh-8rem)] md:w-[25rem] md:pt-7 md:pr-7 md:pb-7" key={`${topik}-${sub}`}>
      <div className="muncul flex flex-col gap-4">
        {s && t ? (
          <PanelSub t={t} s={s} huruf={HURUF[sub!]} aksi={aksi} lemah={data.langkah?.id === s.id} />
        ) : (
          <>
            <nav aria-label="Pindah topik" className="-mt-1 -mb-2 flex items-center justify-between text-[15px] font-semibold">
              <span>Topik {topik + 1} dari {jumlah}</span>
              <span className="flex">
                <button type="button" className="grid size-11 place-items-center disabled:opacity-25" disabled={topik === 0} onClick={() => aksi.pilihTopik(topik - 1)} aria-label="Topik sebelumnya"><Ikon nama="kiri" /></button>
                <button type="button" className="grid size-11 place-items-center disabled:opacity-25" disabled={topik >= jumlah - 1} onClick={() => aksi.pilihTopik(topik + 1)} aria-label="Topik berikutnya"><Ikon nama="kanan" /></button>
              </span>
            </nav>
            {!t ? (
              <p>{jumlah ? "Topik ini masih disusun. Kabutnya hilang begitu isinya siap." : "Belum ada topik untuk mapel ini. Coba mapel lain dulu."}</p>
            ) : t.terkunci ? (
              <>
                <p>Masih tertutup kabut. Lulus pre-test <b>{data.peta[topik - 1]?.nama}</b> dulu, baru ebook, video, dan soalnya terbuka.</p>
                <button type="button" className="pensil" onClick={() => aksi.pilihTopik(data.peta.findIndex((x) => !x.lulus))}>Kembali ke topikku</button>
              </>
            ) : (
              <PanelTopik t={t} data={data} aksi={aksi} tersimpan={tersimpan} />
            )}
          </>
        )}
      </div>
    </aside>
  );
}

function PanelTopik({ t, data, aksi, tersimpan }: { t: Topik; data: Peta; aksi: Aksi; tersimpan: string | null }) {
  const lemah = t.submateri.findIndex((s) => data.langkah?.jenis === "submateri" && data.langkah.id === s.id);
  const lanjut = data.peta[data.peta.indexOf(t) + 1];
  const utama = t.memudar
    ? { teks: "Tebalkan topik ini", kecil: "5 soal, sebelum memudar lagi", tekan: () => aksi.kerjakan("tebalkan", t) }
    : t.lulus
      ? lanjut && !lanjut.lulus ? { teks: "Ke topik berikutnya", kecil: lanjut.nama, tekan: () => aksi.pilihTopik(data.peta.indexOf(lanjut)) } : null
      : lemah >= 0
        ? { teks: `Pelajari ${HURUF[lemah]}. ${t.submateri[lemah].nama}`, kecil: "Bagian yang paling banyak salah", tekan: () => aksi.pilihSub(lemah) }
        : { teks: tersimpan === `pretest ${t.id}` ? "Lanjutkan pre-test" : t.percobaan ? "Coba pre-test lagi" : "Kerjakan pre-test", kecil: "10 soal, lulus dengan nilai 80", tekan: () => aksi.kerjakan("pretest", t) };
  return (
    <>
      {utama && <button type="button" className="pensil" onClick={utama.tekan}><span>{utama.teks}<small>{utama.kecil}</small></span></button>}
      <div>
        <p className="mb-1 text-[15px] text-lirih">{t.lulus ? "Sudah lulus. Materinya tetap bisa dibuka." : "Boleh dibuka dulu, boleh dilewati."}</p>
        <ul className="border-t-[1.5px] border-tinta">
          {t.submateri.map((s, i) => (
            <li key={s.id} className="border-b border-garis">
              <button type="button" onClick={() => aksi.pilihSub(i)} className="flex min-h-14 w-full items-center gap-3 py-2 text-left hover:bg-isian">
                <Bulat isi={HURUF[i]} terisi={pelajari(s)} className="!size-8 !text-[14px]" />
                <span className="flex-1 leading-tight font-semibold">{s.nama}</span>
                {s.latihan !== null && <span className="text-[15px] text-lirih tabular-nums">Latihan {s.latihan}</span>}
                <Ikon nama="kanan" ukuran={18} className="text-lirih" />
              </button>
            </li>
          ))}
        </ul>
      </div>
      {t.percobaan > 0 && (
        <p className="text-[15px]">
          Nilai pre-test terakhir <b>{t.nilaiTerakhir}</b>.{" "}
          {t.pembahasanTerbuka ? <button type="button" className="tautan !min-h-0" onClick={() => aksi.bahas(t)}>Lihat pembahasan</button> : `Pembahasan terbuka ${t.sisaPercobaan} percobaan lagi, atau saat kamu lulus.`}
        </p>
      )}
      {!t.lulus && lemah >= 0 && <button type="button" className="tautan -my-2 self-start" onClick={() => aksi.kerjakan("pretest", t)}>Langsung coba pre-test lagi</button>}
    </>
  );
}

function PanelSub({ t, s, huruf, aksi, lemah }: { t: Topik; s: Sub; huruf: string; aksi: Aksi; lemah: boolean }) {
  const [tekan, setTekan] = useState("");
  const pilihan = [
    { id: "ebook", ikon: "buku" as const, nama: "Baca ebook", ada: s.adaEbook, sudah: s.dibaca, buka: () => aksi.buka(s, "ebook") },
    { id: "video", ikon: "putar" as const, nama: "Tonton video", ada: s.adaVideo, sudah: s.ditonton, buka: () => aksi.buka(s, "video") },
    { id: "latihan", ikon: "tulis" as const, nama: "Latihan 5 soal", ada: true, sudah: s.latihan !== null, buka: () => aksi.kerjakan("latihan", t, s) },
  ];
  return (
    <>
      <button type="button" className="tautan -mt-2 self-start" onClick={() => aksi.pilihSub(null)}><Ikon nama="kiri" ukuran={18} /> Kembali ke gunung</button>
      <h2 className="judul-kecil text-[25px]">{huruf}. {s.nama}</h2>
      {lemah && <p className="-mt-1 w-fit bg-stabilo px-2 text-[16px]">Paling banyak salah di sini. Pilih cara belajarmu.</p>}
      <div className="flex flex-col gap-2">
        {pilihan.map((p) => (
          <button key={p.id} type="button" disabled={!p.ada || !!tekan} onClick={() => (setTekan(p.id), p.buka().finally(() => setTekan("")))}
            className="flex min-h-16 items-center gap-4 rounded-md border-[1.5px] border-tinta px-4 text-left font-semibold transition-colors enabled:hover:bg-isian disabled:border-garis disabled:text-lirih">
            <Ikon nama={p.ikon} ukuran={26} />
            <span className="flex-1 leading-tight">{p.nama}<span className="block text-[14px] font-normal text-lirih">{!p.ada ? "Tautannya belum ditambahkan" : p.id === "latihan" && s.latihan !== null ? `Nilai terakhir ${s.latihan}` : p.sudah ? "Sudah dibuka" : p.id === "latihan" ? "Pembahasannya langsung muncul" : "Terbuka di dalam aplikasi"}</span></span>
            {p.sudah && <Ikon nama="cek" ukuran={20} />}
          </button>
        ))}
      </div>
      <p className="text-[15px] text-lirih">Semuanya opsional.</p>
    </>
  );
}
