import { useState } from "react";
import { panggil } from "@/lib/panggil";
import { NAMA_BENTUK } from "@/lib/soal";
import Ikon from "../Ikon";
import Teks from "../Teks";
import { Kepala, LEMBAR, type Umum } from "./Admin";
import { diWadah, HURUF_SUB, type Layar, type Wadah } from "./jenis";
import KonfirmasiHapus from "./KonfirmasiHapus";

export const namaWadah = (isi: Umum["isi"], w: Wadah) => {
  if (w.jenis === "pretest") return "Pre-test";
  const s = isi.submateri.filter((x) => x.id_topik === w.id_topik);
  const i = s.findIndex((x) => x.id_submateri === w.id_submateri);
  return `Latihan ${HURUF_SUB[i]}. ${s[i]?.nama_submateri}`;
};

export default function DaftarSoal({ isi, muat, tutup, setPesan, wadah, buka }: Umum & { wadah: Wadah; buka: (l: Layar) => void }) {
  const [konfirmasi, setKonfirmasi] = useState<{ id_soal: string; nomor: number; mode: "arsip" | "hapus"; jumlahJawaban: number } | null>(null);
  const sub = isi.submateri.filter((s) => s.id_topik === wadah.id_topik);
  const soal = diWadah(isi.soal, sub, wadah);
  const target = wadah.jenis === "latihan" ? isi.atur.soal_latihan : isi.atur.soal_pretest;
  return (
    <section className={LEMBAR}>
      <Kepala judul={namaWadah(isi, wadah)} kembali={isi.topik.find((t) => t.id_topik === wadah.id_topik)?.nama_topik} tutup={tutup}>
        <p className="mt-3 text-[18px]">
          {soal.length} dari minimal {target} soal. Siswa mendapat {target} soal acak setiap kali {wadah.jenis === "latihan" ? "latihan" : "pre-test"}, jadi boleh lebih.
        </p>
      </Kepala>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <button type="button" className="tombol !bg-tinta !text-kertas hover:opacity-90" onClick={() => buka({ n: "tulis", wadah })}>+ Tulis soal</button>
        <button type="button" className="tombol" onClick={() => buka({ n: "tempel", wadah })}>Tempel banyak soal</button>
      </div>
      <ol className="border-t-[1.5px] border-tinta">
        {soal.map((s, i) => {
          const jumlahJawaban = Number(s.jumlah_jawaban ?? 0);
          return (
            <li key={s.id_soal} className="grid grid-cols-[2rem_1fr] gap-x-3 border-b border-garis py-4 md:grid-cols-[2.5rem_1fr_auto]">
              <span className="font-bold tabular-nums">{i + 1}</span>
              <div className="min-w-0">
                <p className="line-clamp-3 font-medium"><Teks isi={s.pertanyaan} /></p>
                <p className="mt-1 text-[15px] text-lirih">{NAMA_BENTUK[s.bentuk]}. Kunci {s.kunci.replaceAll(",", ", ")}.{wadah.jenis === "pretest" && ` Submateri ${HURUF_SUB[sub.findIndex((x) => x.id_submateri === s.id_submateri)]}.`}</p>
              </div>
              <div className="col-start-2 flex flex-wrap items-center gap-2.5 md:col-start-3">
                <button type="button" className="tombol !min-h-9 !px-3 text-[14px]" onClick={() => buka({ n: "tulis", wadah, soal: s })}><Ikon nama="tulis" ukuran={16} /> Ubah</button>
                <button
                  type="button"
                  className="tombol !min-h-9 !px-3 text-[14px]"
                  onClick={() => setKonfirmasi({ id_soal: s.id_soal, nomor: i + 1, mode: "arsip", jumlahJawaban })}
                >
                  Sembunyikan
                </button>
                {jumlahJawaban === 0 && (
                  <button
                    type="button"
                    className="tombol !min-h-9 !border-red-600 !px-3 text-[14px] !text-red-600 hover:!bg-red-50 dark:!border-red-400 dark:!text-red-400 dark:hover:!bg-red-950/40"
                    onClick={() => setKonfirmasi({ id_soal: s.id_soal, nomor: i + 1, mode: "hapus", jumlahJawaban })}
                  >
                    Hapus
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {konfirmasi && (
        <KonfirmasiHapus
          namaData={konfirmasi.mode === "arsip" ? `soal nomor ${konfirmasi.nomor} dari daftar siswa (sembunyikan)` : `soal nomor ${konfirmasi.nomor} secara permanen`}
          peringatan={
            konfirmasi.mode === "arsip"
              ? "Soal akan disembunyikan dari siswa, tetapi riwayat jawaban yang sudah ada tetap aman."
              : "Soal ini belum pernah dijawab siswa dan akan dihapus permanen dari Google Sheets."
          }
          onTutup={() => setKonfirmasi(null)}
          onHapus={async () => {
            if (konfirmasi.mode === "arsip") {
              await panggil("admin/arsip", { id_soal: konfirmasi.id_soal });
              setPesan("Soal disembunyikan dari siswa.");
            } else {
              await panggil("admin/soal", { id_soal: konfirmasi.id_soal }, "DELETE");
              setPesan("Soal dihapus permanen.");
            }
            setKonfirmasi(null);
            await muat();
          }}
        />
      )}
    </section>
  );
}
