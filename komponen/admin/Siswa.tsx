import { useState } from "react";
import { panggil } from "@/lib/panggil";
import { Kepala, LEMBAR, type Umum } from "./Admin";

type Baru = { nama: string; username: string; sandi: string };

export default function Siswa({ isi, muat, setPesan }: Umum) {
  const [kelas, setKelas] = useState(isi.kelas[0]?.id_kelas ?? "");
  const [daftar, setDaftar] = useState("");
  const [baru, setBaru] = useState<Baru[]>([]);
  const [tambah, setTambah] = useState(false);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const siswa = isi.siswa.filter((s) => s.id_kelas === kelas).sort((a, b) => Number(a.no_absen) - Number(b.no_absen));
  const jumlah = daftar.split("\n").filter((n) => n.trim()).length;
  const salinan = baru.map((b) => `${b.nama}\nUsername: ${b.username}\nKata sandi: ${b.sandi}`).join("\n\n");

  async function simpan() {
    setSibuk(true);
    setGalat("");
    try {
      setBaru(await panggil<Baru[]>("admin/siswa", { id_kelas: kelas, daftar }));
      setDaftar("");
      setTambah(false);
      await muat();
    } catch (e) {
      setGalat((e as Error).message);
    }
    setSibuk(false);
  }
  async function sandiBaru(s: (typeof siswa)[number]) {
    try {
      const { sandi } = await panggil<{ sandi: string }>("admin/sandi", { id_akun: s.id_akun });
      setBaru([{ nama: s.nama, username: s.username, sandi }]);
      scrollTo(0, 0);
    } catch (e) {
      setPesan((e as Error).message);
    }
  }
  return (
    <section className={LEMBAR}>
      <Kepala judul="Siswa">
        <nav aria-label="Kelas" className="mt-5 flex overflow-x-auto border-b-[1.5px] border-tinta">
          {isi.kelas.map((k) => (
            <button key={k.id_kelas} type="button" onClick={() => (setKelas(k.id_kelas), setBaru([]))} aria-current={k.id_kelas === kelas ? "page" : undefined}
              className={`min-h-11 px-4 font-semibold whitespace-nowrap ${k.id_kelas === kelas ? "bg-tinta text-kertas" : "hover:bg-isian"}`}>{k.nama_kelas || k.id_kelas}</button>
          ))}
        </nav>
      </Kepala>
      {baru.length > 0 && (
        <div className="mb-7 bg-stabilo px-5 py-4">
          <p className="font-semibold">Salin sekarang. Kata sandi ini hanya tampil sekali.</p>
          <table className="my-3 w-full max-w-xl text-left text-[16px]">
            <tbody>{baru.map((b) => <tr key={b.username} className="border-b border-tepi/40"><td className="py-1.5 pr-4">{b.nama}</td><td className="pr-4"><code>{b.username}</code></td><td><code className="font-bold">{b.sandi}</code></td></tr>)}</tbody>
          </table>
          <div className="flex gap-6">
            <button type="button" className="tombol" onClick={() => navigator.clipboard.writeText(salinan).then(() => setPesan("Tersalin. Kirim ke siswanya masing-masing."), () => setPesan("Tidak bisa menyalin otomatis. Pilih teksnya lalu salin."))}>Salin semua</button>
            <button type="button" className="tautan" onClick={() => setBaru([])}>Sudah disalin</button>
          </div>
        </div>
      )}
      {tambah ? (
        <div className="mb-7 max-w-xl">
          <label className="font-semibold">Nama siswa, satu nama per baris, urut nomor absen
            <textarea className="isian mt-1 font-normal" rows={8} value={daftar} onChange={(e) => setDaftar(e.target.value)} placeholder={"Aisyah Putri\nBima Saputra\nCahya Lestari"} />
          </label>
          <p className="mt-2 mb-4 text-[15px] text-lirih">Username dan kata sandinya dibuat otomatis. Nomor absen melanjutkan yang terakhir di kelas ini.</p>
          {galat && <p role="alert" className="mb-4 bg-stabilo px-4 py-3 font-semibold">{galat}</p>}
          <div className="flex items-center gap-14">
            <div className="w-64"><button type="button" className="pensil" disabled={sibuk || !jumlah} onClick={simpan}>{sibuk ? "Menyimpan…" : jumlah ? `Simpan ${jumlah} siswa` : "Simpan siswa"}</button></div>
            <button type="button" className="tautan" onClick={() => setTambah(false)}>Batal</button>
          </div>
        </div>
      ) : <div className="mb-7 max-w-72"><button type="button" className="pensil" onClick={() => (setTambah(true), setBaru([]))}>Tambah siswa</button></div>}
      <table className="w-full text-left">
        <thead><tr className="border-b-[1.5px] border-tinta text-[15px]"><th className="w-12 py-2 pl-1 font-semibold">No.</th><th className="font-semibold">Nama</th><th className="hidden font-semibold md:table-cell">Username</th><th><span className="sr-only">Aksi</span></th></tr></thead>
        <tbody>
          {siswa.map((s) => (
            <tr key={s.id_akun} className="border-b border-garis">
              <td className="pl-1 tabular-nums">{s.no_absen}</td>
              <td className="py-3 leading-tight"><span className="font-semibold">{s.nama}</span><code className="block text-[14px] text-lirih md:hidden">{s.username}</code></td>
              <td className="hidden md:table-cell"><code>{s.username}</code></td>
              <td className="text-right"><button type="button" className="tautan text-[15px]" onClick={() => sandiBaru(s)}>Buat sandi baru</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      {!siswa.length && <p className="py-4">Belum ada siswa di kelas ini.</p>}
      <SandiAdmin setPesan={setPesan} />
    </section>
  );
}

function SandiAdmin({ setPesan }: { setPesan: (p: string) => void }) {
  const [sandi, setSandi] = useState("");
  const simpan = async () => {
    try {
      await panggil("admin/sandi", { sandi });
      setSandi("");
      setPesan("Kata sandi admin sudah diganti.");
    } catch (e) {
      setPesan((e as Error).message);
    }
  };
  return (
    <form action={simpan} className="mt-12 max-w-xl border-t-[1.5px] border-tinta pt-5">
      <label className="font-semibold">Ganti kata sandi admin
        <span className="mt-1 flex gap-2">
          <input className="isian font-normal" type="password" autoComplete="new-password" minLength={8} required value={sandi} onChange={(e) => setSandi(e.target.value)} placeholder="Minimal 8 huruf atau angka" />
          <button className="tombol flex-none">Ganti</button>
        </span>
      </label>
    </form>
  );
}
