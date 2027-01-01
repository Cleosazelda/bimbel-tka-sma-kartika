import { useState } from "react";
import type { Tingkat } from "@/lib/jenis";
import { periksaTopik, type Kelengkapan } from "@/lib/kelengkapan";
import { panggil } from "@/lib/panggil";
import Ikon from "../Ikon";
import { Kepala, LEMBAR, type Umum } from "./Admin";
import type { Layar } from "./jenis";
import KonfirmasiHapus from "./KonfirmasiHapus";

type Props = Umum & { mapel: { id: string; nama: string }[]; idMapel: string; setIdMapel: (id: string) => void; buka: (l: Layar) => void };
const TINGKAT_LIST: Tingkat[] = ["X", "XI", "XII"];

export default function DaftarTopik({ isi, muat, setPesan, mapel, idMapel, setIdMapel, buka }: Props) {
  const [filterTingkat, setFilterTingkat] = useState<"semua" | Tingkat>("semua");
  const [terpilih, setTerpilih] = useState<Set<string>>(new Set());
  const [bukaHapus, setBukaHapus] = useState(false);

  const topik = isi.topik
    .filter((t) => t.id_mapel === idMapel && (filterTingkat === "semua" || t.tingkat === filterTingkat))
    .sort((a, b) => (a.tingkat ?? "").localeCompare(b.tingkat ?? "") || Number(a.urutan) - Number(b.urutan));
  const daftarTerpilih = topik.filter((t) => terpilih.has(t.id_topik));
  const semuaTerpilih = topik.length > 0 && topik.every((t) => terpilih.has(t.id_topik));
  const adaAktif = daftarTerpilih.some((t) => t.status === "aktif");
  const totalSesi = daftarTerpilih.reduce((sum, t) => sum + Number(t.jumlah_sesi ?? 0), 0);

  return (
    <section className={LEMBAR}>
      <Kepala judul="Topik">
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-tinta">
          <nav aria-label="Mapel" className="flex">
            {mapel.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => (setIdMapel(m.id), setTerpilih(new Set()))}
                aria-current={m.id === idMapel ? "page" : undefined}
                className={`min-h-11 px-3 text-[15px] font-semibold md:px-5 md:text-[17px] ${m.id === idMapel ? "bg-tinta text-kertas" : "hover:bg-isian"}`}
              >
                {m.nama}
              </button>
            ))}
          </nav>
          <button
            type="button"
            className="tombol mb-1 !min-h-10 !bg-tinta !text-kertas hover:opacity-90"
            onClick={() => buka({ n: "topik", tingkat: filterTingkat === "semua" ? undefined : filterTingkat })}
          >
            + Tambah topik
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[14px] font-semibold text-lirih">Tingkat:</span>
          {(["semua", ...TINGKAT_LIST] as const).map((tk) => (
            <button
              key={tk}
              type="button"
              onClick={() => (setFilterTingkat(tk), setTerpilih(new Set()))}
              className={`min-h-9 rounded-md border-[1.5px] px-3 text-[14px] font-semibold ${filterTingkat === tk ? "border-tinta bg-tinta text-kertas" : "border-garis hover:border-tinta"}`}
            >
              {tk === "semua" ? "Semua" : `Kelas ${tk}`}
            </button>
          ))}
        </div>
      </Kepala>

      {topik.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2.5 pl-1 text-[14px] font-semibold text-lirih">
            <input
              type="checkbox"
              className="size-4 accent-tinta"
              checked={semuaTerpilih}
              onChange={(e) => {
                if (e.target.checked) setTerpilih(new Set(topik.map((t) => t.id_topik)));
                else setTerpilih(new Set());
              }}
            />
            Pilih semua topik
          </label>
          {daftarTerpilih.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-md border-[1.5px] border-red-600 bg-red-50/70 px-3.5 py-2 dark:border-red-400 dark:bg-red-950/30">
              <span className="text-[14px] font-semibold text-red-700 dark:text-red-300">
                {daftarTerpilih.length} topik dipilih
              </span>
              <button type="button" className="tombol !min-h-9 !px-3 text-[14px]" onClick={() => setTerpilih(new Set())}>
                Batal
              </button>
              <button
                type="button"
                className="tombol !min-h-9 !border-red-600 !px-3 text-[14px] !text-red-600 hover:!bg-red-100 dark:!border-red-400 dark:!text-red-400 dark:hover:!bg-red-950/60"
                onClick={() => setBukaHapus(true)}
              >
                Hapus terpilih ({daftarTerpilih.length})
              </button>
            </div>
          )}
        </div>
      )}

      {!topik.length && <p className="mb-6 max-w-lg">Belum ada topik. Tambahkan topik pertama, lalu tempel tautan ebook dan video dari teman-temanmu.</p>}
      {(filterTingkat === "semua" ? [...TINGKAT_LIST, ""] : [filterTingkat]).map((tk) => {
        const grup = topik.filter((t) => (tk === "" ? !TINGKAT_LIST.includes(t.tingkat as Tingkat) : t.tingkat === tk));
        if (!grup.length) return null;
        return (
          <div key={tk || "lainnya"} className="mb-7">
            {filterTingkat === "semua" && (
              <h2 className="judul-kecil mb-1 border-b-[1.5px] border-tinta pb-1.5 text-[18px]">
                {tk ? `Kelas ${tk}` : "Belum ada tingkat"}
              </h2>
            )}
            <ol>
              {grup.map((t) => {
                const k = periksaTopik(isi.submateri.filter((s) => s.id_topik === t.id_topik), isi.soal, isi.atur);
                return (
                  <li key={t.id_topik} className="flex items-center gap-2 border-b border-garis">
                    <input
                      type="checkbox"
                      className="ml-1 size-4 flex-none accent-tinta"
                      aria-label={`Pilih topik ${t.nama_topik}`}
                      checked={terpilih.has(t.id_topik)}
                      onChange={(e) => {
                        const next = new Set(terpilih);
                        if (e.target.checked) next.add(t.id_topik);
                        else next.delete(t.id_topik);
                        setTerpilih(next);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => buka({ n: "topik", id: t.id_topik })}
                      className="grid flex-1 grid-cols-[2.6rem_1fr_auto] items-center gap-x-3 gap-y-3 py-4 text-left hover:bg-isian md:grid-cols-[4rem_1fr_auto_auto] md:gap-x-6 md:pr-3"
                    >
                      <span className="judul pl-1 text-[36px] tabular-nums md:text-[48px]">{t.urutan}</span>
                      <span className="leading-tight">
                        <span className="judul-kecil block text-[19px] md:text-[22px]">{t.nama_topik}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-[14px]">
                          {t.tingkat && (
                            <span className="inline-block rounded border border-tinta px-2 py-0.5 text-[13px] font-semibold">
                              Kelas {t.tingkat}
                            </span>
                          )}
                          <span className={`inline-block ${t.status === "aktif" ? "text-lirih" : "bg-stabilo px-2"}`}>
                            {t.status === "aktif" ? "Tampil ke siswa" : "Draf, belum tampil"}
                          </span>
                        </span>
                      </span>
                      <span className="col-span-2 col-start-2 md:col-span-1 md:col-start-auto"><Isian k={k} target={isi.atur} /></span>
                      <Ikon nama="kanan" className="col-start-3 row-start-1 md:col-start-4" />
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })}

      {bukaHapus && daftarTerpilih.length > 0 && (
        <KonfirmasiHapus
          namaData={daftarTerpilih.length === 1 ? `topik "${daftarTerpilih[0].nama_topik}"` : `${daftarTerpilih.length} topik terpilih`}
          peringatan={
            adaAktif || totalSesi > 0
              ? `Terdapat topik aktif atau ${totalSesi} riwayat sesi siswa pada topik yang dipilih. Menghapus permanen akan menghapus seluruh submateri, soal, dan riwayat sesi terkait.`
              : `Seluruh submateri dan soal pada ${daftarTerpilih.length} topik ini akan ikut terhapus permanen.`
          }
          butuhKetik={adaAktif || totalSesi > 0 ? "HAPUS" : undefined}
          aksiAlternatif={
            adaAktif || totalSesi > 0
              ? {
                  label: "Arsipkan saja (riwayat aman)",
                  onKlik: async () => {
                    await panggil("admin/topik", { id_topiks: daftarTerpilih.map((t) => t.id_topik), mode: "arsip" }, "DELETE");
                    setBukaHapus(false);
                    setTerpilih(new Set());
                    await muat();
                    setPesan(`${daftarTerpilih.length} topik diarsipkan.`);
                  },
                }
              : undefined
          }
          onTutup={() => setBukaHapus(false)}
          onHapus={async (konfirmasi) => {
            await panggil("admin/topik", { id_topiks: daftarTerpilih.map((t) => t.id_topik), mode: "permanen", konfirmasi }, "DELETE");
            setBukaHapus(false);
            setTerpilih(new Set());
            await muat();
            setPesan(`${daftarTerpilih.length} topik dihapus permanen.`);
          }}
        />
      )}
    </section>
  );
}

/** Bulatan hitam berarti bagian itu sudah lengkap. */
function Isian({ k, target }: { k: Kelengkapan; target: Umum["isi"]["atur"] }) {
  const kolom = [
    { nama: "Materi", isi: k.materi },
    { nama: "Latihan", isi: k.latihan.map((n) => n >= target.soal_latihan) },
    { nama: "Pre-test", isi: k.paket.map((n) => n >= target.soal_pretest) },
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
