import { periksaTopik, type Kelengkapan } from "@/lib/kelengkapan";
import Ikon from "../Ikon";
import { Kepala, LEMBAR, type Umum } from "./Admin";
import type { Layar } from "./jenis";

type Props = Umum & { mapel: { id: string; nama: string }[]; idMapel: string; setIdMapel: (id: string) => void; buka: (l: Layar) => void };

export default function DaftarTopik({ isi, mapel, idMapel, setIdMapel, buka }: Props) {
  const topik = isi.topik.filter((t) => t.id_mapel === idMapel).sort((a, b) => Number(a.urutan) - Number(b.urutan));
  return (
    <section className={LEMBAR}>
      <Kepala judul="Topik">
        <nav aria-label="Mapel" className="mt-5 flex border-b-[1.5px] border-tinta">
          {mapel.map((m) => (
            <button key={m.id} type="button" onClick={() => setIdMapel(m.id)} aria-current={m.id === idMapel ? "page" : undefined}
              className={`min-h-11 px-3 text-[15px] font-semibold md:px-5 md:text-[17px] ${m.id === idMapel ? "bg-tinta text-kertas" : "hover:bg-isian"}`}>{m.nama}</button>
          ))}
        </nav>
      </Kepala>
      {!topik.length && <p className="mb-6 max-w-lg">Belum ada topik. Tambahkan topik pertama, lalu tempel tautan ebook dan video dari teman-temanmu.</p>}
      <ol className="mb-7">
        {topik.map((t) => {
          const k = periksaTopik(isi.submateri.filter((s) => s.id_topik === t.id_topik), isi.soal, isi.atur);
          return (
            <li key={t.id_topik} className="border-b border-garis">
              <button type="button" onClick={() => buka({ n: "topik", id: t.id_topik })} className="grid w-full grid-cols-[2.6rem_1fr_auto] items-center gap-x-3 gap-y-3 py-4 text-left hover:bg-isian md:grid-cols-[4rem_1fr_auto_auto] md:gap-x-6 md:pr-3">
                <span className="judul pl-1 text-[36px] tabular-nums md:text-[48px]">{t.urutan}</span>
                <span className="leading-tight">
                  <span className="judul-kecil block text-[19px] md:text-[22px]">{t.nama_topik}</span>
                  <span className={`mt-1 inline-block text-[15px] ${t.status === "aktif" ? "" : "bg-stabilo px-2"}`}>{t.status === "aktif" ? "Tampil ke siswa" : "Draf, belum tampil"}</span>
                </span>
                <span className="col-span-2 col-start-2 md:col-span-1 md:col-start-auto"><Isian k={k} target={isi.atur} /></span>
                <Ikon nama="kanan" className="col-start-3 row-start-1 md:col-start-4" />
              </button>
            </li>
          );
        })}
      </ol>
      <button type="button" className="pensil max-w-72" onClick={() => buka({ n: "topik" })}>Tambah topik</button>
    </section>
  );
}

/** Bulatan hitam berarti bagian itu sudah lengkap. */
function Isian({ k, target }: { k: Kelengkapan; target: Umum["isi"]["atur"] }) {
  const kolom = [
    { nama: "Materi", isi: k.materi },
    { nama: "Latihan", isi: k.latihan.map((n) => n >= target.soal_latihan) },
    { nama: "Pre-test", isi: k.paket.map((n) => n === target.soal_pretest) },
  ];
  return (
    <span className="flex gap-6 text-[14px]">
      {kolom.map((x) => (
        <span key={x.nama} aria-label={`${x.nama} ${x.isi.filter(Boolean).length} dari ${x.isi.length} lengkap`}>
          {x.nama}
          <span className="mt-1 flex gap-1" aria-hidden>{x.isi.map((ada, i) => <span key={i} className={`size-4 rounded-full border-2 border-tinta ${ada ? "bg-tinta" : ""}`} />)}</span>
        </span>
      ))}
    </span>
  );
}
