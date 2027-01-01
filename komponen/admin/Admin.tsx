"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { panggil } from "@/lib/panggil";
import Ikon from "../Ikon";
import { useKembali } from "../useKembali";
import DaftarSoal from "./DaftarSoal";
import DaftarTopik from "./DaftarTopik";
import Dashboard from "./Dashboard";
import FormSoal from "./FormSoal";
import FormTopik from "./FormTopik";
import type { Isi, Layar } from "./jenis";
import Siswa from "./Siswa";
import TempelSoal from "./TempelSoal";

type Props = { contoh: boolean; mapel: { id: string; nama: string }[]; malam: boolean; gantiTema: () => void; keluar: () => void };

export default function Admin({ contoh, mapel, malam, gantiTema, keluar }: Props) {
  const [isi, setIsi] = useState<Isi | null>(null);
  const [bagian, setBagian] = useState<"dashboard" | "topik" | "siswa">("dashboard");
  const [idMapel, setIdMapel] = useState(mapel[0]?.id ?? "");
  const [tumpuk, setTumpuk] = useState<Layar[]>([{ n: "daftar" }]);
  const [pesan, setPesan] = useState("");
  const [pemeriksa, setPemeriksa] = useState("");
  const [profil, setProfil] = useState(false);
  const jaga = useRef<(() => boolean) | null>(null); // layar yang isinya belum disimpan menahan perpindahan

  const pasangJaga = useCallback((f: (() => boolean) | null) => void (jaga.current = f), []);
  const muat = useCallback(() => panggil<Isi>("admin/isi").then(setIsi, (e) => setPesan(e.message)), []);
  useEffect(() => void muat(), [muat]);
  useEffect(() => {
    if (!pesan) return;
    const t = setTimeout(() => setPesan(""), 5000);
    return () => clearTimeout(t);
  }, [pesan]);

  const layar = tumpuk[tumpuk.length - 1];
  const buka = (l: Layar) => (setTumpuk((t) => [...t, l]), scrollTo(0, 0));
  const ganti = (l: Layar) => setTumpuk((t) => [...t.slice(0, -1), l]);
  const tutup = useCallback(() => {
    if (jaga.current?.()) return false;
    setTumpuk((t) => (t.length > 1 ? t.slice(0, -1) : t));
    scrollTo(0, 0);
  }, []);
  useKembali(tumpuk.length - 1, tutup);
  const pindah = (b: typeof bagian) => {
    if (jaga.current?.()) return;
    setBagian(b);
    setTumpuk([{ n: "daftar" }]);
  };

  const umum = { isi: isi!, muat, tutup, pasangJaga, setPesan };
  const tombol = "grid size-11 place-items-center rounded-md hover:bg-isian";
  return (
    <div className="flex min-h-[100svh] flex-col">
      <header className="sticky top-0 z-20 flex items-center gap-1 border-b-[1.5px] border-tinta bg-kertas px-3 py-2 md:px-8">
        <nav aria-label="Bagian admin" className="flex">
          {(["dashboard", "topik", "siswa"] as const).map((b) => (
            <button key={b} type="button" onClick={() => pindah(b)} aria-current={bagian === b ? "page" : undefined}
              className={`min-h-11 px-4 text-[17px] font-semibold ${bagian === b ? "bg-tinta text-kertas" : "hover:bg-isian"}`}>
              {b === "dashboard" ? "Dashboard" : b === "topik" ? "Topik" : "Siswa"}
            </button>
          ))}
        </nav>
        <button type="button" onClick={gantiTema} className={`${tombol} ml-auto`} aria-label={malam ? "Pakai tampilan siang" : "Pakai tampilan malam"}><Ikon nama={malam ? "siang" : "malam"} /></button>
        <button type="button" onClick={() => setProfil(true)} className={tombol} aria-label="Profil dan sandi admin"><Ikon nama="profil" /></button>
        <button type="button" onClick={keluar} className={tombol} aria-label="Keluar"><Ikon nama="keluar" /></button>
      </header>
      {profil && <ModalProfilAdmin onTutup={() => setProfil(false)} setPesan={setPesan} />}
      {contoh && <p className="bg-stabilo px-4 py-2 text-[15px] md:px-8"><b>Mode contoh.</b> Semua tombol bisa dicoba, tetapi perubahannya hilang saat server dimulai ulang.</p>}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col md:px-8 md:py-8">
        {bagian === "dashboard" ? <Dashboard setPesan={setPesan} />
        : !isi ? <p className="p-6">Memuat…</p>
        : bagian === "siswa" ? <Siswa {...umum} />
        : layar.n === "daftar" ? <DaftarTopik {...umum} mapel={mapel} idMapel={idMapel} setIdMapel={setIdMapel} buka={buka} />
        : layar.n === "topik" ? <FormTopik key={layar.id ?? "baru"} {...umum} id={layar.id} langkahAwal={layar.langkah} tingkatAwal={layar.tingkat} idMapel={idMapel} buka={buka} ganti={ganti} />
        : layar.n === "soal" ? <DaftarSoal {...umum} wadah={layar.wadah} buka={buka} />
        : layar.n === "tulis" ? <FormSoal key={layar.soal?.id_soal ?? "baru"} {...umum} wadah={layar.wadah} lama={layar.soal} pemeriksa={pemeriksa} setPemeriksa={setPemeriksa} />
        : <TempelSoal {...umum} wadah={layar.wadah} pemeriksa={pemeriksa} setPemeriksa={setPemeriksa} />}
      </main>
      {pesan && <p role="status" className="naik fixed inset-x-4 bottom-24 z-50 mx-auto w-fit max-w-md bg-tinta px-5 py-3 font-medium text-kertas">{pesan}</p>}
    </div>
  );
}

export type Umum = {
  isi: Isi; muat: () => Promise<void>; tutup: () => boolean | void; setPesan: (p: string) => void;
  pasangJaga: (f: (() => boolean) | null) => void; // dipakai layar yang isinya belum disimpan
};

export function Kepala({ judul, kembali, tutup, children }: { judul: string; kembali?: string; tutup?: () => void; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      {tutup && <button type="button" className="tautan -mt-2 mb-1" onClick={() => tutup()}><Ikon nama="kiri" ukuran={18} /> {kembali}</button>}
      <h1 className="judul text-[34px] md:text-[52px]">{judul}</h1>
      {children}
    </div>
  );
}
export const LEMBAR = "lembar flex-1 py-6 pr-4 md:flex-none md:py-9 md:pr-10 md:pl-14";

function ModalProfilAdmin({ onTutup, setPesan }: { onTutup: () => void; setPesan: (p: string) => void }) {
  const [sandiLama, setSandiLama] = useState("");
  const [sandi, setSandi] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (!sandiLama) return setGalat("Masukkan kata sandi saat ini.");
    if (sandi.length < 8) return setGalat("Kata sandi baru minimal 8 huruf atau angka.");
    if (sandi !== konfirmasi) return setGalat("Konfirmasi kata sandi baru tidak cocok.");
    setSibuk(true);
    try {
      await panggil("admin/sandi", { sandiLama, sandi, konfirmasi });
      setPesan("Kata sandi admin berhasil diperbarui.");
      onTutup();
    } catch (err) {
      setGalat((err as Error).message);
    }
    setSibuk(false);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Profil dan keamanan admin"
      className="naik fixed inset-0 z-40 grid place-items-end bg-tinta/40 backdrop-blur-[2px] md:place-items-center"
      onClick={(e) => e.target === e.currentTarget && onTutup()}
    >
      <form onSubmit={simpan} className="lembar w-full pt-5 pr-5 pb-7 md:w-[32rem] md:rounded-md md:border-[1.5px] md:border-tinta md:p-8 md:pl-12">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="judul-kecil text-[26px]">Profil Admin</h2>
            <p className="text-[14px] text-lirih">Ganti kata sandi akun administrator</p>
          </div>
          <button type="button" onClick={onTutup} className="-mt-2 -mr-2 grid size-11 place-items-center rounded-md hover:bg-isian" aria-label="Tutup">
            <Ikon nama="tutup" />
          </button>
        </div>
        <div className="space-y-3">
          <label className="block text-[15px] font-semibold">
            Kata sandi saat ini
            <input
              className="isian mt-1 font-normal"
              type="password"
              autoComplete="current-password"
              value={sandiLama}
              onChange={(e) => setSandiLama(e.target.value)}
              placeholder="Masukkan sandi lama"
            />
          </label>
          <label className="block text-[15px] font-semibold">
            Kata sandi baru
            <input
              className="isian mt-1 font-normal"
              type="password"
              autoComplete="new-password"
              value={sandi}
              onChange={(e) => setSandi(e.target.value)}
              placeholder="Minimal 8 huruf atau angka"
            />
          </label>
          <label className="block text-[15px] font-semibold">
            Ulangi kata sandi baru
            <input
              className="isian mt-1 font-normal"
              type="password"
              autoComplete="new-password"
              value={konfirmasi}
              onChange={(e) => setKonfirmasi(e.target.value)}
              placeholder="Ketik ulang sandi baru"
            />
          </label>
        </div>
        {galat && <p role="alert" className="mt-4 bg-stabilo px-4 py-2 font-semibold">{galat}</p>}
        <div className="mt-6 flex items-center justify-end gap-4">
          <button type="button" className="tombol" onClick={onTutup}>Batal</button>
          <button type="submit" className="tombol" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan sandi"}</button>
        </div>
      </form>
    </div>
  );
}
