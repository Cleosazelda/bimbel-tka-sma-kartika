"use client";
import type { SoalBahas } from "@/lib/jenis";
import Ikon from "./Ikon";
import IsiSoal from "./IsiSoal";
import Teks from "./Teks";

type Props = { nama: string; soal: SoalBahas[]; lulus: boolean; onTutup: () => void; onUlang: () => void };

export default function LayarBahas({ nama, soal, lulus, onTutup, onUlang }: Props) {
  const urut = soal.map((s, i) => ({ s, no: i + 1 })).sort((a, b) => Number(a.s.benar) - Number(b.s.benar));
  const salah = soal.filter((s) => !s.benar).length;
  return (
    <section className="naik fixed inset-0 z-30 flex justify-center md:py-6" aria-label="Pembahasan">
      <div className="lembar flex w-full max-w-4xl flex-col md:border-[1.5px] md:border-tinta">
        <header className="flex items-center border-b-[1.5px] border-tinta py-1 pr-1 md:pl-4">
          <div className="min-w-0 flex-1 py-1 leading-tight"><h2 className="font-bold">Pembahasan</h2><p className="truncate text-[15px] text-lirih">{nama}</p></div>
          <button type="button" onClick={onTutup} className="grid size-12 place-items-center" aria-label="Tutup"><Ikon nama="tutup" /></button>
        </header>
        <div className="flex-1 overflow-y-auto py-6 pr-4 md:px-10">
          <p className="judul mb-8 max-w-md text-[34px] md:text-[44px]">{salah ? `${salah} soal yang salah ada di urutan pertama.` : "Semua soal benar."}</p>
          <ol className="flex flex-col gap-12">
            {urut.map(({ s, no }) => (
              <li key={s.id}>
                <p className="mb-3 flex items-center gap-2 font-bold"><Ikon nama={s.benar ? "cek" : "silang"} /> Nomor {no}, {s.benar ? "benar" : "salah"}</p>
                <IsiSoal soal={s} jawaban={s.jawabanmu} kunci={s.kunci} />
                <div className="mt-4 border-t-[1.5px] border-tinta pt-3 text-[18px]"><b>Caranya.</b> <Teks isi={s.pembahasan} /></div>
              </li>
            ))}
          </ol>
        </div>
        <footer className="border-t-[1.5px] border-tinta py-3 pr-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-10">
          <div className="md:max-w-sm"><button type="button" className="pensil" onClick={lulus ? onTutup : onUlang}>{lulus ? "Kembali ke gunung" : "Coba lagi dengan soal lain"}</button></div>
        </footer>
      </div>
    </section>
  );
}
