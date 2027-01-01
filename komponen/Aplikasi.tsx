"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Sudut, TopikGunung } from "@/lib/gunung";
import type { Hasil, JenisSesi, Peta, Saya, Sesi, SoalBahas, Sub, Topik } from "@/lib/jenis";
import { Galat, panggil } from "@/lib/panggil";
import type { Tautan } from "@/lib/tautan";
import Awal, { JudulAwal } from "./Awal";
import GambarKelas from "./GambarKelas";
import Ikon from "./Ikon";
import LayarBahas from "./LayarBahas";
import LayarHasil from "./LayarHasil";
import LayarSesi, { type Simpanan } from "./LayarSesi";
import Materi, { type BukaMateri } from "./Materi";
import Panggung from "./Panggung";
import PanelPeta, { BulatanGunung, pelajari } from "./PetaBelajar";
import { useKembali } from "./useKembali";

const Admin = dynamic(() => import("./admin/Admin"), { ssr: false });

type Layar =
  | { n: "memuat" | "awal" | "admin" | "peta" | "kelas" | "ganti_sandi" | "profil" }
  | ({ n: "materi" } & BukaMateri)
  | { n: "sesi"; awal: Simpanan; nama: string }
  | { n: "hasil"; hasil: Hasil; sesi: Sesi; topik: Topik; hitam: number }
  | { n: "bahas"; topik: Topik; soal: SoalBahas[] };

// Gunung di halaman awal, sebelum ada data siswa
const CONTOH: TopikGunung[] = [
  { id: "a", isi: 1, kabut: 0, pudar: 0, pos: 3, langkah: null, lewat: 4 },
  { id: "b", isi: 0, kabut: 1, pudar: 0, pos: 3, langkah: null, lewat: 0 },
];

function keGunung(d: Peta): TopikGunung[] {
  return [
    ...d.peta.map((t) => {
      const n = t.submateri.length;
      const sudah = t.submateri.filter(pelajari).length;
      const sub = t.submateri.findIndex((s) => d.langkah?.jenis === "submateri" && s.id === d.langkah.id);
      const langkah = sub >= 0 ? sub : d.langkah?.jenis === "pretest" && d.langkah.id === t.id ? n : null;
      return {
        id: t.id, pos: n, langkah, kabut: t.terkunci ? 1 : 0, pudar: t.memudar ? 1 : 0, lewat: t.lulus ? n + 1 : 0,
        isi: t.lulus ? 1 : Math.max(((t.nilaiTerakhir ?? 0) / 100) * 0.9, n ? (sudah / n) * 0.5 : 0),
      };
    }),
    ...d.segera.map((nama) => ({ id: nama, isi: 0, kabut: 1, pudar: 0, pos: 0, langkah: null, lewat: 0 })),
  ];
}

const KUNCI = "sesi-bimbel";
const ambilSimpanan = (): (Simpanan & { siapa: string }) | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KUNCI) ?? "null");
    return s && Date.now() - s.sesi.dibuat < 23 * 3_600_000 ? s : null;
  } catch {
    return null;
  }
};
const simpanLokal = (isi: object | null) => {
  try {
    if (isi) localStorage.setItem(KUNCI, JSON.stringify(isi));
    else localStorage.removeItem(KUNCI);
  } catch {} // penyimpanan penuh atau dimatikan: jawaban tetap ada selama halaman terbuka
};
const kunciSesi = (s: Sesi) => (s.jenis === "latihan" ? `latihan ${s.id_submateri}` : `${s.jenis} ${s.id_topik}`);

export default function Aplikasi() {
  const [saya, setSaya] = useState<Saya | null>(null);
  const [layar, setLayar] = useState<Layar>({ n: "memuat" });
  const [mapel, setMapel] = useState("");
  const [data, setData] = useState<Peta | null>(null);
  const [topik, setTopik] = useState(0);
  const [sub, setSub] = useState<number | null>(null);
  const [malam, setMalam] = useState(false);
  const [tegak, setTegak] = useState(false);
  const [gulir, setGulir] = useState(0);
  const [pesan, setPesan] = useState("");
  const [tersimpan, setTersimpan] = useState<string | null>(null);
  const [loncatPretest, setLoncatPretest] = useState<Topik | null>(null);
  const siapa = saya?.saya?.nama ?? "";

  // ---------- memuat data ----------
  const muatPeta = useCallback(async (idMapel: string, pindah = true) => {
    const d = await panggil<Peta>(`peta?mapel=${idMapel}`);
    setData(d);
    const s = ambilSimpanan();
    setTersimpan(s ? kunciSesi(s.sesi) : null);
    if (pindah) {
      const id = d.langkah?.id;
      const i = d.peta.findIndex((t) => t.id === id || t.submateri.some((x) => x.id === id));
      setTopik(Math.max(0, i >= 0 ? i : d.peta.length - 1));
      setSub(null);
    }
    return d;
  }, []);
  const muat = useCallback(async () => {
    const s = await panggil<Saya>("saya");
    setSaya(s);
    if (!s.saya) return setLayar({ n: "awal" });
    scrollTo(0, 0);
    if (s.saya.peran === "admin") return setLayar({ n: "admin" });
    if (s.saya.wajib_ganti_sandi) return setLayar({ n: "ganti_sandi" });
    const simpan = ambilSimpanan();
    if (simpan && simpan.siapa !== s.saya.nama) simpanLokal(null);
    let pilihan = s.mapel[0]?.id ?? "";
    try {
      const lama = localStorage.getItem("mapel");
      if (s.mapel.some((m) => m.id === lama)) pilihan = lama!;
    } catch {}
    setMapel(pilihan);
    await muatPeta(pilihan);
    setLayar({ n: "peta" });
  }, [muatPeta]);
  const galat = useCallback((e: unknown) => {
    if (e instanceof Galat && e.kode === 401) {
      setPesan("Waktu masukmu habis. Masuk lagi, ya.");
      return setLayar({ n: "awal" });
    }
    setPesan((e as Error).message);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data awal diambil sekali setelah halaman terbuka
    muat().catch((e) => (galat(e), setLayar({ n: "awal" })));
  }, [muat, galat]);

  // ---------- tampilan ----------
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tema dipasang skrip di layout sebelum React berjalan
    setMalam(document.documentElement.dataset.tema === "malam");
    const q = matchMedia("(max-width: 767px)");
    const ubah = () => setTegak(q.matches);
    ubah();
    q.addEventListener("change", ubah);
    return () => q.removeEventListener("change", ubah);
  }, []);
  const gantiTema = () => {
    const t = malam ? "siang" : "malam";
    document.documentElement.dataset.tema = t;
    try {
      localStorage.setItem("tema", t);
    } catch {}
    setMalam(!malam);
  };
  useEffect(() => {
    if (layar.n !== "awal") return;
    const ukur = () => setGulir(Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)));
    ukur();
    addEventListener("scroll", ukur, { passive: true });
    return () => removeEventListener("scroll", ukur);
  }, [layar.n]);
  useEffect(() => {
    if (!pesan) return;
    const t = setTimeout(() => setPesan(""), 6000);
    return () => clearTimeout(t);
  }, [pesan]);

  const tingkat = layar.n === "admin" || (layar.n === "sesi" && layar.awal.sesi.jenis === "pretest") ? 0 : (["memuat", "awal", "peta"].includes(layar.n) ? 0 : 1) + (sub !== null ? 1 : 0);
  const tutup = useCallback(() => {
    setLayar((l) => (l.n === "awal" || l.n === "admin" ? l : { n: "peta" }));
    if (layar.n === "peta") setSub(null);
    if (mapel && ["sesi", "hasil", "materi"].includes(layar.n)) muatPeta(mapel, false).catch(galat);
  }, [layar.n, mapel, muatPeta, galat]);
  useKembali(tingkat, tutup);

  // ---------- aksi siswa ----------
  const pilihTopik = useCallback((i: number) => (setTopik(i), setSub(null)), []);
  const buka = async (s: Sub, jenis: "ebook" | "video") => {
    try {
      const tautan = await panggil<Tautan>("akses", { id_submateri: s.id, jenis });
      setLayar({ n: "materi", sub: s, jenis, tautan });
    } catch (e) {
      galat(e);
    }
  };
  const mulaiSesi = async (jenis: JenisSesi, t: Topik, s?: Sub) => {
    const nama = s?.nama ?? t.nama;
    const lama = jenis === "pretest" ? null : ambilSimpanan();
    if (lama && kunciSesi(lama.sesi) === (jenis === "latihan" ? `latihan ${s!.id}` : `${jenis} ${t.id}`)) return setLayar({ n: "sesi", awal: lama, nama });
    try {
      const isi = { jenis, id_topik: t.id, id_submateri: s?.id };
      const baru = await panggil<Pick<Sesi, "token" | "soal" | "percobaan_ke">>("sesi", isi);
      setLayar({ n: "sesi", nama, awal: { sesi: { ...baru, ...isi, dibuat: Date.now() }, jawaban: {}, koreksi: {}, i: 0 } });
    } catch (e) {
      galat(e);
    }
  };
  const kerjakan = async (jenis: JenisSesi, t: Topik, s?: Sub) => {
    if (jenis === "pretest" && !t.lulus && t.submateri.some((x) => x.latihan === null)) {
      setLoncatPretest(t);
      return;
    }
    await mulaiSesi(jenis, t, s);
  };
  const bahas = async (t: Topik) => {
    try {
      setLayar({ n: "bahas", topik: t, soal: await panggil<SoalBahas[]>(`pembahasan?topik=${t.id}`) });
    } catch (e) {
      galat(e);
    }
  };
  const simpan = useCallback((s: Simpanan) => {
    if (s.sesi.jenis === "pretest") return;
    simpanLokal({ ...s, siapa });
  }, [siapa]);
  const keluar = async () => {
    await panggil("keluar", {}).catch(() => {});
    setData(null);
    setTopik(0);
    setSub(null);
    setSaya((s) => s && { ...s, saya: null });
    setLayar({ n: "awal" });
  };
  const gantiMapel = async (id: string) => {
    setMapel(id);
    try {
      localStorage.setItem("mapel", id);
    } catch {}
    await muatPeta(id).catch(galat);
  };
  // Setelah bulatan dihitamkan: gunung ini menjadi hitam, lalu kamera pindah ke gunung berikutnya.
  const hitam = useCallback(() => {
    setLayar((l) => (l.n === "hasil" ? { ...l, hitam: 1 } : l));
    muatPeta(mapel, false).catch(galat);
    setTimeout(() => setLayar((l) => (l.n === "hasil" ? { ...l, hitam: 2 } : l)), 1500);
  }, [mapel, muatPeta, galat]);

  // ---------- adegan ----------
  const gunung = useMemo(() => (data && layar.n !== "awal" ? keGunung(data) : CONTOH), [data, layar.n]);
  const benih = data && layar.n !== "awal" ? 1 + Math.max(0, saya?.mapel.findIndex((m) => m.id === mapel) ?? 0) : 1;
  const adaLanjut = !!data?.peta[topik + 1];
  const lanjutKe = layar.n === "hasil" && layar.hitam === 2 && adaLanjut ? topik + 1 : topik;
  let sudut: Sudut = { mode: "peta", topik };
  if (layar.n === "awal" || layar.n === "memuat" || layar.n === "ganti_sandi") sudut = { mode: "awal", gulir };
  else if (layar.n === "sesi" || layar.n === "bahas" || (layar.n === "hasil" && !(layar.sesi.jenis === "pretest" && layar.hasil.lulus))) sudut = { mode: "putih", topik };
  else if (layar.n === "hasil") sudut = layar.hitam ? { mode: "peta", topik: lanjutKe } : { mode: "puncak", topik };
  else if (sub !== null) sudut = { mode: "sub", topik, sub };
  const bergeser = (layar.n !== "awal" && layar.n !== "memuat" && layar.n !== "ganti_sandi" && sudut.mode !== "puncak");
  const geser = !bergeser ? { x: 0, y: 0 } : tegak ? { x: 0, y: sub === null ? 0.17 : 0.3 } : { x: -0.2, y: sub === null ? -0.35 : -0.06 };
  const aksi = { pilihTopik, pilihSub: setSub, buka, kerjakan, bahas };
  const t = data?.peta[topik];
  const diPeta = layar.n === "peta" && data;

  if (layar.n === "admin") return <Admin contoh={!!saya?.contoh} mapel={saya?.mapel ?? []} malam={malam} gantiTema={gantiTema} keluar={keluar} />;
  return (
    <>
      <Panggung topik={gunung} benih={benih} sudut={sudut} geser={geser} malam={malam} topikMatahari={layar.n === "awal" ? (gulir > 0.8 ? 1 : 0) : lanjutKe}
        onGeser={diPeta ? (a) => pilihTopik(Math.min(gunung.length - 1, Math.max(0, topik + a))) : undefined}
        judul={
          layar.n === "awal" ? <JudulAwal gulir={gulir} />
          : diPeta && sub === null ? (
            <h1 key={`${mapel}${topik}`} className="judul naik absolute top-[4.4rem] left-5 max-w-[92vw] text-[clamp(27px,8.4vw,44px)] md:top-[6.4rem] md:left-10 md:max-w-[84vw] md:text-[clamp(46px,min(5.2vw,9.5svh),104px)]">
              {t?.nama ?? data.segera[topik - data.peta.length] ?? "Segera hadir"}
            </h1>
          ) : null
        }>
        {diPeta && <BulatanGunung data={data} topik={topik} sub={sub} aksi={aksi} />}
      </Panggung>

      {layar.n === "awal" && <Awal contoh={!!saya?.contoh} onMasuk={muat} />}
      {layar.n === "ganti_sandi" && <GantiSandiPertama nama={siapa} onSelesai={muat} onKeluar={keluar} />}
      {diPeta && (
        <>
          <Atas saya={saya!} mapel={mapel} data={data} malam={malam} gantiMapel={gantiMapel} gantiTema={gantiTema} keluar={keluar} bukaKelas={() => setLayar({ n: "kelas" })} bukaProfil={() => setLayar({ n: "profil" })} />
          <div className="naik fixed inset-x-0 bottom-0 z-20 md:inset-x-auto md:right-8 md:bottom-8" style={{ animationDelay: "0.3s" }}>
            <PanelPeta data={data} topik={topik} sub={sub} tersimpan={tersimpan} aksi={aksi} />
          </div>
        </>
      )}
      {layar.n === "kelas" && <GambarKelas onTutup={tutup} />}
      {layar.n === "profil" && saya?.saya && (
        <ModalProfilSiswa
          saya={saya.saya}
          onTutup={tutup}
          onSelesai={() => {
            tutup();
            setPesan("Kata sandi berhasil diperbarui.");
          }}
        />
      )}
      {layar.n === "materi" && t && (
        <Materi {...layar} onTutup={tutup} onGanti={(j) => buka(layar.sub, j)} onLatihan={() => kerjakan("latihan", t, layar.sub)} />
      )}
      {layar.n === "sesi" && (
        <LayarSesi key={layar.awal.sesi.token} awal={layar.awal} nama={layar.nama} simpan={simpan} onKeluar={tutup}
          onSelesai={(hasil) => (simpanLokal(null), setLayar({ n: "hasil", hasil, sesi: layar.awal.sesi, topik: t!, hitam: 0 }))} />
      )}
      {layar.n === "hasil" && (
        <LayarHasil hasil={layar.hasil} jenis={layar.sesi.jenis} topik={layar.topik} berikutnya={data?.peta[data.peta.findIndex((x) => x.id === layar.topik.id) + 1]?.nama}
          onHitam={hitam} onPeta={() => (layar.hitam && setTopik(lanjutKe), tutup())} onBahas={() => bahas(layar.topik)}
          onPelajari={(id) => (tutup(), setSub(Math.max(0, layar.topik.submateri.findIndex((s) => s.id === id))))}
          onUlang={() => kerjakan(layar.sesi.jenis, layar.topik, layar.topik.submateri.find((s) => s.id === layar.sesi.id_submateri))} />
      )}
      {layar.n === "bahas" && <LayarBahas nama={layar.topik.nama} soal={layar.soal} lulus={data?.peta.find((x) => x.id === layar.topik.id)?.lulus ?? false} onTutup={tutup} onUlang={() => kerjakan("pretest", layar.topik)} />}
      {loncatPretest && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi loncat ke pre-test"
          className="naik fixed inset-0 z-40 grid place-items-end bg-tinta/40 backdrop-blur-[2px] md:place-items-center"
          onClick={(e) => e.target === e.currentTarget && setLoncatPretest(null)}
        >
          <div className="lembar w-full pt-5 pr-5 pb-7 md:w-[30rem] md:rounded-md md:border-[1.5px] md:border-tinta md:p-8 md:pl-12">
            <h2 className="judul-kecil text-[24px]">Loncat ke Pre-test?</h2>
            <p className="mt-2 text-[16px]">
              Kamu yakin ingin loncat ke pre-test untuk membuka topik selanjutnya?
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button type="button" className="tombol" onClick={() => setLoncatPretest(null)}>
                Batal
              </button>
              <button
                type="button"
                className="tombol !bg-tinta !text-kertas hover:opacity-90"
                onClick={() => {
                  const target = loncatPretest;
                  setLoncatPretest(null);
                  void mulaiSesi("pretest", target);
                }}
              >
                Ya, Kerjakan Pre-test
              </button>
            </div>
          </div>
        </div>
      )}
      {pesan && <p role="alert" className="naik fixed inset-x-4 top-4 z-50 mx-auto max-w-md bg-tinta px-4 py-3 font-medium text-kertas">{pesan}</p>}
    </>
  );
}

/** Tanggal hari Senin minggu ini menurut WIB. */
function awalMinggu() {
  const d = new Date(Date.now() + 7 * 3_600_000);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

type PropsAtas = { saya: Saya; mapel: string; data: Peta; malam: boolean; gantiMapel: (id: string) => void; gantiTema: () => void; keluar: () => void; bukaKelas: () => void; bukaProfil: () => void };
function Atas({ saya, mapel, data, malam, gantiMapel, gantiTema, keluar, bukaKelas, bukaProfil }: PropsAtas) {
  const alumni = saya.saya?.status_akun === "lulus" || data.readOnly;
  const streak = data.streak ?? 0;
  const tombol = "grid size-11 place-items-center rounded-md hover:bg-isian";
  return (
    <header className="fixed inset-x-0 top-0 z-20 flex items-center gap-1 px-3 py-2 md:px-8 md:py-5">
      <nav aria-label="Mapel" className="flex bg-kertas">
        {saya.mapel.map((m) => (
          <button key={m.id} type="button" onClick={() => gantiMapel(m.id)} aria-current={m.id === mapel ? "page" : undefined}
            className={`min-h-11 px-2.5 text-[15px] font-semibold md:px-4 md:text-[17px] ${m.id === mapel ? "bg-tinta text-kertas" : "hover:bg-isian"}`}>
            <span className="md:hidden">{{ MTK: "Mat", BIN: "Indo", BIG: "Ingg" }[m.id] ?? m.nama}</span><span className="hidden md:inline">{m.nama}</span>
          </button>
        ))}
      </nav>
      <div className="ml-auto flex items-center bg-kertas">
      {alumni ? (
        <span className="flex min-h-11 items-center px-3 text-[14px] font-semibold text-lirih">{saya.saya?.kelas || "Alumni"} (Read-only)</span>
      ) : (
        <button
          type="button"
          onClick={bukaKelas}
          className="flex min-h-11 items-center gap-1.5 rounded-md px-2.5 text-[15px] font-bold hover:bg-isian md:px-3.5"
          aria-label={`Streak belajar ${streak} hari berturut-turut`}
        >
          <svg
            viewBox="0 0 24 24"
            width={20}
            height={20}
            aria-hidden
            className={streak > 0 ? "fill-orange-500 stroke-orange-600 dark:fill-orange-400 dark:stroke-orange-400" : "fill-none stroke-lirih"}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 2c.5 3.5-2 5.5-2 8 0 1.5 1 2.5 2 2.5s2-1 2-2.5c0-.9-.3-1.8-.8-2.6 2.3 1.4 3.8 3.9 3.8 6.6a5 5 0 01-10 0c0-3.2 2-6.2 5-12z" />
          </svg>
          <span className="tabular-nums">{streak}</span>
          {saya.saya?.kelas && <span className="hidden font-semibold text-lirih md:inline">· {saya.saya.kelas}</span>}
        </button>
      )}
      <button type="button" onClick={gantiTema} className={tombol} aria-label={malam ? "Pakai tampilan siang" : "Pakai tampilan malam"}><Ikon nama={malam ? "siang" : "malam"} /></button>
      <button type="button" onClick={bukaProfil} className={tombol} aria-label="Profil dan ganti kata sandi"><Ikon nama="profil" /></button>
      <button type="button" onClick={keluar} className={tombol} aria-label="Keluar"><Ikon nama="keluar" /></button>
      </div>
    </header>
  );
}

function GantiSandiPertama({ nama, onSelesai, onKeluar }: { nama: string; onSelesai: () => Promise<void>; onKeluar: () => void }) {
  const [sandi, setSandi] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (sandi.trim().length < 6) return setGalat("Kata sandi baru minimal 6 huruf atau angka.");
    if (sandi.trim() !== konfirmasi.trim()) return setGalat("Ulangi kata sandi baru tidak cocok.");
    setSibuk(true);
    try {
      await panggil("sandi", { sandi: sandi.trim(), konfirmasi: konfirmasi.trim() });
      await onSelesai();
    } catch (err) {
      setGalat((err as Error).message);
    }
    setSibuk(false);
  }

  return (
    <div className="naik fixed inset-0 z-30 grid place-items-end md:place-items-center">
      <form onSubmit={simpan} className="lembar w-full pt-6 pr-6 pb-8 md:w-[32rem] md:rounded-md md:border-[1.5px] md:border-tinta md:p-9 md:pl-14">
        <h1 className="judul text-[30px] md:text-[36px]">Buat Kata Sandi Baru</h1>
        <p className="mt-2 text-[15px] text-lirih">
          Halo <b>{nama}</b>. Karena ini login pertamamu, buat kata sandi baru pribadi sebelum membuka peta belajar.
        </p>
        <div className="mt-5 space-y-3">
          <label className="block text-[15px] font-semibold">
            Kata sandi baru
            <input
              className="isian mt-1 font-normal"
              type="password"
              autoComplete="new-password"
              value={sandi}
              onChange={(e) => setSandi(e.target.value)}
              placeholder="Minimal 6 huruf atau angka"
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
              placeholder="Ketik ulang kata sandi baru"
            />
          </label>
        </div>
        {galat && <p role="alert" className="mt-4 bg-stabilo px-4 py-2 font-semibold">{galat}</p>}
        <div className="mt-6 flex items-center justify-between gap-4">
          <button type="button" className="tombol" onClick={onKeluar}>Keluar</button>
          <button type="submit" className="tombol !bg-tinta !text-kertas hover:opacity-90" disabled={sibuk}>
            {sibuk ? "Menyimpan…" : "Simpan & Lanjut"}
          </button>
        </div>
      </form>
    </div>
  );
}

function ModalProfilSiswa({
  saya,
  onTutup,
  onSelesai,
}: {
  saya: NonNullable<Saya["saya"]>;
  onTutup: () => void;
  onSelesai: () => void;
}) {
  const [sandiLama, setSandiLama] = useState("");
  const [sandi, setSandi] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (!sandiLama) return setGalat("Masukkan kata sandi saat ini.");
    if (sandi.trim().length < 6) return setGalat("Kata sandi baru minimal 6 huruf atau angka.");
    if (sandi.trim() !== konfirmasi.trim()) return setGalat("Ulangi kata sandi baru tidak cocok.");
    setSibuk(true);
    try {
      await panggil("sandi", { sandiLama, sandi: sandi.trim(), konfirmasi: konfirmasi.trim() });
      onSelesai();
    } catch (err) {
      setGalat((err as Error).message);
    }
    setSibuk(false);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Profil siswa dan ganti kata sandi"
      className="naik fixed inset-0 z-40 grid place-items-end bg-tinta/40 backdrop-blur-[2px] md:place-items-center"
      onClick={(e) => e.target === e.currentTarget && onTutup()}
    >
      <form onSubmit={simpan} className="lembar w-full pt-5 pr-5 pb-7 md:w-[32rem] md:rounded-md md:border-[1.5px] md:border-tinta md:p-8 md:pl-12">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="judul-kecil text-[26px]">{saya.nama}</h2>
            <p className="text-[14px] text-lirih">{saya.kelas || "Siswa"} · Ganti kata sandi pribadi</p>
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
              placeholder="Masukkan kata sandi saat ini"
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
              placeholder="Minimal 6 huruf atau angka"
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
              placeholder="Ketik ulang kata sandi baru"
            />
          </label>
        </div>
        {galat && <p role="alert" className="mt-4 bg-stabilo px-4 py-2 font-semibold">{galat}</p>}
        <div className="mt-6 flex items-center justify-end gap-3">
          <button type="button" className="tombol" onClick={onTutup}>Batal</button>
          <button type="submit" className="tombol !bg-tinta !text-kertas hover:opacity-90" disabled={sibuk}>
            {sibuk ? "Menyimpan…" : "Simpan sandi"}
          </button>
        </div>
      </form>
    </div>
  );
}
