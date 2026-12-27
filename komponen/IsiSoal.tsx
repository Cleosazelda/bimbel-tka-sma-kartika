"use client";
// Menampilkan satu soal dalam tiga bentuk TKA. Dipakai siswa, halaman pembahasan, dan pratinjau admin.
import type { SoalTampil } from "@/lib/soal";
import Bulat from "./Bulat";
import Ikon from "./Ikon";
import Teks from "./Teks";

export const PETUNJUK = {
  pg: () => "Pilih satu jawaban yang benar.",
  mcma: () => "Pilih semua jawaban yang benar. Jawaban benar lebih dari satu.",
  kategori: (k: string[]) => `Pilih ${k.join(" atau ")} untuk setiap pernyataan.`,
};

/** Jawaban disimpan sebagai "B", "A,C", atau "Benar,,Salah". */
export const lengkap = (s: SoalTampil, jawaban = "") =>
  s.bentuk === "kategori" ? jawaban.split(",").filter(Boolean).length === s.opsi.length : jawaban !== "";

type Props = { soal: SoalTampil; jawaban: string; pilih?: (jawaban: string) => void; kunci?: string };

export default function IsiSoal({ soal: s, jawaban, pilih, kunci }: Props) {
  const terpilih = jawaban.split(",");
  const benar = kunci?.split(",");
  return (
    <div className="flex flex-col gap-5">
      {s.bacaan && (
        <div className="max-h-[42svh] overflow-y-auto border-y-[1.5px] border-tinta py-3 text-[16px] leading-relaxed">
          <Teks isi={s.bacaan} />
        </div>
      )}
      <p className="text-[19px] leading-snug font-medium md:text-[22px]"><Teks isi={s.pertanyaan} /></p>
      {s.gambar && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={s.gambar} alt="Gambar soal" className="max-h-80 w-fit max-w-full bg-white" referrerPolicy="no-referrer" />
      )}
      <p className="text-[15px] text-lirih">{PETUNJUK[s.bentuk](s.kategori)}</p>
      {s.bentuk === "kategori" ? (
        <Kategori s={s} terpilih={terpilih} pilih={pilih} benar={benar} />
      ) : (
        <div role={s.bentuk === "pg" ? "radiogroup" : "group"} aria-label="Pilihan jawaban" className="flex flex-col gap-2">
          {s.opsi.map((o, i) => {
            const aktif = terpilih.includes(o.kode);
            const tepat = benar?.includes(o.kode);
            const tekan = () => {
              if (s.bentuk === "pg") return pilih?.(o.kode);
              pilih?.((aktif ? terpilih.filter((x) => x !== o.kode) : [...terpilih, o.kode]).filter(Boolean).sort().join());
            };
            return (
              <button key={o.kode} type="button" disabled={!pilih} onClick={tekan} role={s.bentuk === "pg" ? "radio" : "checkbox"} aria-checked={aktif}
                className={`flex min-h-14 items-center gap-4 rounded-md border-[1.5px] px-3 py-2 text-left transition-colors ${tepat ? "border-tinta bg-stabilo" : aktif ? "border-tinta bg-kertas" : "border-transparent bg-isian enabled:hover:border-tepi"}`}>
                <Bulat isi={"ABCDE"[i]} terisi={aktif} kotak={s.bentuk === "mcma"} />
                <span className="flex-1 text-[17px] md:text-[18px]"><Teks isi={o.teks} /></span>
                {kunci && (tepat || aktif) && <Tanda benar={!!tepat} dipilih={aktif} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Tanda({ benar, dipilih }: { benar: boolean; dipilih: boolean }) {
  return (
    <span className="flex flex-none items-center gap-1 text-[14px] font-semibold">
      <Ikon nama={benar ? "cek" : "silang"} ukuran={20} />
      {benar ? (dipilih ? "Benar" : "Seharusnya") : "Salah"}
    </span>
  );
}

function Kategori({ s, terpilih, pilih, benar }: { s: SoalTampil; terpilih: string[]; pilih?: (j: string) => void; benar?: string[] }) {
  return (
    <table className="w-full border-collapse text-[17px]">
      <thead>
        <tr className="border-b-[1.5px] border-tinta text-left text-[14px]">
          <th className="py-2 font-semibold">Pernyataan</th>
          {s.kategori.map((k) => <th key={k} className="w-18 px-1 py-2 text-center font-semibold md:w-24">{k}</th>)}
        </tr>
      </thead>
      <tbody>
        {s.opsi.map((o, i) => {
          const salah = benar && terpilih[i] !== benar[i];
          return (
            <tr key={o.kode} className={`border-b border-garis ${salah ? "bg-stabilo" : ""}`}>
              <td className="py-3 pr-2 pl-1"><Teks isi={o.teks} />{salah && <span className="mt-1 block text-[14px] font-semibold">Seharusnya {benar[i]}</span>}</td>
              {s.kategori.map((k) => (
                <td key={k} className="p-1 text-center">
                  <button type="button" disabled={!pilih} role="radio" aria-checked={terpilih[i] === k} aria-label={`${o.teks} ${k}`} className="mx-auto grid size-12 place-items-center"
                    onClick={() => pilih?.(s.opsi.map((_, j) => (j === i ? k : (terpilih[j] ?? ""))).join())}>
                    <Bulat isi={k[0]} terisi={terpilih[i] === k} />
                  </button>
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
