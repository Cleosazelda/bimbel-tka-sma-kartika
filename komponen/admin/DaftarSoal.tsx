import { useState } from "react";
import { panggil } from "@/lib/panggil";
import { NAMA_BENTUK } from "@/lib/soal";
import Ikon from "../Ikon";
import Teks from "../Teks";
import { Kepala, LEMBAR, type Umum } from "./Admin";
import { diWadah, HURUF_SUB, type Layar, type Wadah } from "./jenis";

export const namaWadah = (isi: Umum["isi"], w: Wadah) => {
  if (w.jenis === "pretest") return `Pre-test paket ${w.paket}`;
  const s = isi.submateri.filter((x) => x.id_topik === w.id_topik);
  const i = s.findIndex((x) => x.id_submateri === w.id_submateri);
  return `Latihan ${HURUF_SUB[i]}. ${s[i]?.nama_submateri}`;
};

export default function DaftarSoal({ isi, muat, tutup, setPesan, wadah, buka }: Umum & { wadah: Wadah; buka: (l: Layar) => void }) {
  const [tanya, setTanya] = useState("");
  const sub = isi.submateri.filter((s) => s.id_topik === wadah.id_topik);
  const soal = diWadah(isi.soal, sub, wadah);
  const target = wadah.jenis === "latihan" ? isi.atur.soal_latihan : isi.atur.soal_pretest;
  const penuh = wadah.jenis === "pretest" && soal.length >= target;
  async function arsipkan(id_soal: string) {
    try {
      await panggil("admin/arsip", { id_soal });
      await muat();
      setPesan("Soal disembunyikan dari siswa.");
    } catch (e) {
      setPesan((e as Error).message);
    }
    setTanya("");
  }
  return (
    <section className={LEMBAR}>
      <Kepala judul={namaWadah(isi, wadah)} kembali={isi.topik.find((t) => t.id_topik === wadah.id_topik)?.nama_topik} tutup={tutup}>
        <p className="mt-3 text-[18px]">{soal.length} dari {target} soal.{wadah.jenis === "latihan" ? ` Siswa mendapat ${target} soal acak setiap kali latihan, jadi boleh lebih.` : penuh ? " Paket ini sudah lengkap." : " Semua siswa yang mendapat paket ini mengerjakan soal yang sama."}</p>
      </Kepala>
      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2">
        {!penuh && <><button type="button" className="pensil max-w-64" onClick={() => buka({ n: "tulis", wadah })}>Tulis soal</button><button type="button" className="tautan md:ml-10" onClick={() => buka({ n: "tempel", wadah })}>Tempel banyak soal</button></>}
      </div>
      <ol className="border-t-[1.5px] border-tinta">
        {soal.map((s, i) => (
          <li key={s.id_soal} className="grid grid-cols-[2rem_1fr] gap-x-3 border-b border-garis py-4 md:grid-cols-[2.5rem_1fr_auto]">
            <span className="font-bold tabular-nums">{i + 1}</span>
            <div className="min-w-0">
              <p className="line-clamp-3 font-medium"><Teks isi={s.pertanyaan} /></p>
              <p className="mt-1 text-[15px] text-lirih">{NAMA_BENTUK[s.bentuk]}. Kunci {s.kunci.replaceAll(",", ", ")}.{wadah.jenis === "pretest" && ` Submateri ${HURUF_SUB[sub.findIndex((x) => x.id_submateri === s.id_submateri)]}.`} Diperiksa {s.diperiksa_oleh || "belum ada"}.</p>
            </div>
            <div className="col-start-2 flex items-center gap-5 md:col-start-3">
              {tanya === s.id_soal ? (
                <><span className="text-[15px]">Sembunyikan?</span><button type="button" className="tautan" onClick={() => arsipkan(s.id_soal)}>Ya</button><button type="button" className="tautan" onClick={() => setTanya("")}>Batal</button></>
              ) : (
                <><button type="button" className="tautan" onClick={() => buka({ n: "tulis", wadah, soal: s })}><Ikon nama="tulis" ukuran={18} /> Ubah</button><button type="button" className="tautan" onClick={() => setTanya(s.id_soal)}>Sembunyikan</button></>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
