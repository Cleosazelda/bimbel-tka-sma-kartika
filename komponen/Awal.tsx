"use client";
import { useState } from "react";
import { panggil } from "@/lib/panggil";

type Props = { contoh: boolean; onMasuk: () => Promise<void> };

/** Halaman sebelum masuk. Kameranya bergerak mengikuti gulir. */
export default function Awal({ contoh, onMasuk }: Props) {
  const keMasuk = () => {
    document.getElementById("masuk")?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => document.getElementById("username")?.focus({ preventScroll: true }), 900);
  };
  return (
    <main className="relative">
      <button type="button" onClick={keMasuk} className="tombol fixed top-4 right-4 z-20 md:top-6 md:right-8">Masuk</button>
      <section className="flex min-h-[115svh] flex-col justify-end px-5 pb-[22svh] md:px-12 md:pb-[18svh]">
        <div className="naik max-w-[26rem] md:ml-auto md:max-w-[28rem] md:bg-kertas md:p-7" style={{ animationDelay: "0.35s" }}>
          <p className="mb-5 text-[19px] leading-snug font-medium md:text-[20px]">Setiap topik TKA satu gunung. Selesaikan pre-test di puncaknya, dan gunung berikutnya keluar dari kabut.</p>
          <button type="button" className="pensil max-w-72" onClick={keMasuk}>Mulai belajar</button>
        </div>
      </section>
      <Bagian judul="Di jalurnya ada ebook, video, dan latihan.">Semuanya boleh dilewati. Kalau sudah merasa bisa, langsung saja ke puncak.</Bagian>
      <Bagian judul="Di puncaknya ada satu pre-test." kanan>10 soal dengan bentuk yang sama seperti TKA. Nilai 80 membuka topik berikutnya. Kalau belum sampai, kamu diberi tahu bagian mana yang paling lemah.</Bagian>
      <section id="masuk" className="flex min-h-[100svh] items-end justify-center p-4 md:items-center md:justify-end md:p-12">
        <Formulir contoh={contoh} onMasuk={onMasuk} />
      </section>
    </main>
  );
}

function Bagian({ judul, kanan, children }: { judul: string; kanan?: boolean; children: React.ReactNode }) {
  return (
    <section className={`flex min-h-[115svh] items-center px-5 md:px-12 ${kanan ? "md:justify-end" : ""}`}>
      <div className="lembar max-w-[30rem] py-6 pr-6">
        <h2 className="judul mb-3 text-[34px] md:text-[44px]">{judul}</h2>
        <p className="text-[18px]">{children}</p>
      </div>
    </section>
  );
}

function Formulir({ contoh, onMasuk }: Props) {
  const [pesan, setPesan] = useState("");
  const [kirim, setKirim] = useState(false);
  const [lihat, setLihat] = useState(false);
  async function masuk(data: FormData) {
    setKirim(true);
    setPesan("");
    try {
      await panggil("masuk", { username: data.get("username"), sandi: data.get("sandi") });
      await onMasuk();
    } catch (e) {
      setPesan((e as Error).message);
      setKirim(false);
    }
  }
  return (
    <form action={masuk} className="lembar flex w-full max-w-[26rem] flex-col gap-4 py-7 pr-6">
      <h2 className="judul text-[34px]">Masuk</h2>
      <label className="font-semibold">Username
        <input id="username" name="username" className="isian mt-1 font-normal" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="isi username kamu" required />
      </label>
      <label className="font-semibold">Kata sandi
        <span className="relative mt-1 block">
          <input name="sandi" type={lihat ? "text" : "password"} className="isian pr-24 font-normal" autoComplete="current-password" placeholder="isi password kamu" required />
          <button type="button" onClick={() => setLihat(!lihat)} className="absolute inset-y-0 right-0 px-4 text-[15px] font-semibold">{lihat ? "Tutup" : "Lihat"}</button>
        </span>
      </label>
      <p role="alert" className={pesan ? "bg-stabilo px-3 py-2 text-[16px]" : "hidden"}>{pesan}</p>
      <button className="pensil" disabled={kirim}>{kirim ? "Memeriksa…" : "Masuk"}</button>
      <p className="text-[15px] text-lirih">Lupa kata sandi? Minta yang baru ke admin kelasmu.</p>
      {contoh && <p className="border-t-[1.5px] border-garis pt-3 text-[15px]"><b>Mode contoh.</b> Siswa baru <code>citra.xi2</code>, siswa yang sudah lulus satu topik <code>alya.xi2</code>, atau <code>admin</code>. Sandinya <code>contoh123</code>. Data tidak tersimpan.</p>}
    </form>
  );
}

export function JudulAwal({ gulir }: { gulir: number }) {
  return (
    <h1 className="judul naik absolute inset-x-4 top-[9svh] text-[21.5vw] md:top-[5svh] md:inset-x-10 md:text-[min(17.5vw,26svh)]" style={{ opacity: Math.max(0, 1 - gulir * 5) }}>
      <span className="block" style={{ translate: `0 ${gulir * -60}vh` }}>Learn <span className="block md:pr-10 md:text-right">Quest</span></span>
    </h1>
  );
}
