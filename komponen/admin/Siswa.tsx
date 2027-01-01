import { useEffect, useState } from "react";
import { panggil } from "@/lib/panggil";
import Ikon from "../Ikon";
import { Kepala, LEMBAR, type Umum } from "./Admin";
import KonfirmasiHapus from "./KonfirmasiHapus";
import TahunAjaran from "./TahunAjaran";

type Baru = { id_akun?: string; nama: string; nis?: string; no_absen?: number; username: string; sandi: string };
type BarisInput = { nama: string; nis: string; no_absen: string };
type EditState = {
  id_akun: string;
  nama: string;
  nis: string;
  status_akun: string;
  tahun_lulus: string;
  id_kelas: string;
  no_absen: string;
};
type EditKelasState = { id_kelas: string; nama_kelas: string; tingkat: string; tahun_ajaran: string };
type SandiTarget = { id_akun: string; nama: string; username: string };

const KATA_SANDI = ["mangga", "pensil", "jendela", "sepeda", "kancing", "payung", "bantal", "gelas", "kertas", "sendok", "kursi", "topi"];
const buatSandiAcak = () =>
  KATA_SANDI[Math.floor(Math.random() * KATA_SANDI.length)] + String(1000 + Math.floor(Math.random() * 9000));

export default function Siswa({ isi, muat, setPesan }: Umum) {
  const tahunList = [...new Set(isi.kelas.map((k) => k.tahun_ajaran).filter(Boolean))];
  const [tahunFilter, setTahunFilter] = useState(
    isi.tahunAjaranAktif && tahunList.includes(isi.tahunAjaranAktif) ? isi.tahunAjaranAktif : "semua",
  );
  const kelasTampil = isi.kelas.filter((k) => tahunFilter === "semua" || k.tahun_ajaran === tahunFilter);
  const [kelasDipilih, setKelas] = useState(kelasTampil[0]?.id_kelas ?? isi.kelas[0]?.id_kelas ?? "");
  const kelas = kelasTampil.some((k) => k.id_kelas === kelasDipilih) ? kelasDipilih : (kelasTampil[0]?.id_kelas ?? "");

  const [baris, setBaris] = useState<BarisInput[]>([{ nama: "", nis: "", no_absen: "1" }]);
  const [modeSandi, setModeSandi] = useState<"nis" | "tetap">("nis");
  const [sandiAwal, setSandiAwal] = useState("");
  const [wajibGantiSandi, setWajibGantiSandi] = useState(true);
  const [baru, setBaru] = useState<Baru[]>([]);
  const [tambah, setTambah] = useState(false);

  const [modalTambahKelas, setModalTambahKelas] = useState(false);
  const [namaKelasBaru, setNamaKelasBaru] = useState("");
  const [tingkatBaru, setTingkatBaru] = useState("XI");
  const [tahunAjaranBaru, setTahunAjaranBaru] = useState(isi.tahunAjaranAktif || "2026/2027");

  const [editKelas, setEditKelas] = useState<EditKelasState | null>(null);
  const [edit, setEdit] = useState<EditState | null>(null);

  const [sandiTarget, setSandiTarget] = useState<SandiTarget | null>(null);
  const [sandiInput, setSandiInput] = useState("");
  const [sandiKonfirmasi, setSandiKonfirmasi] = useState("");
  const [bukaTahunAjaran, setBukaTahunAjaran] = useState(false);

  const [statusAngkatan, setStatusAngkatan] = useState("lulus");
  const [tahunLulusAngkatan, setTahunLulusAngkatan] = useState(String(new Date().getFullYear()));
  const [bukaArsip, setBukaArsip] = useState(false);
  const [konfirmasiArsip, setKonfirmasiArsip] = useState("");

  const [terpilihSiswa, setTerpilihSiswa] = useState<Set<string>>(new Set());
  const [bukaHapusTerpilih, setBukaHapusTerpilih] = useState(false);
  const [menuSiswa, setMenuSiswa] = useState<string | null>(null);
  const [hapusSatuSiswa, setHapusSatuSiswa] = useState<{ id_akun: string; nama: string; jumlahSesi: number } | null>(null);
  const [hapusKelasTarget, setHapusKelasTarget] = useState<{ id_kelas: string; nama_kelas: string } | null>(null);
  const [nilaiSiswaId, setNilaiSiswaId] = useState<string | null>(null);
  const [bukaNilaiKelas, setBukaNilaiKelas] = useState(false);

  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const siswa = isi.siswa.filter((s) => s.id_kelas === kelas).sort((a, b) => Number(a.no_absen) - Number(b.no_absen));
  const kAktif = isi.kelas.find((k) => k.id_kelas === kelas);
  const semuaTerpilih = siswa.length > 0 && siswa.every((s) => terpilihSiswa.has(s.id_akun));
  const daftarTerpilih = siswa.filter((s) => terpilihSiswa.has(s.id_akun));
  const totalSesiTerpilih = daftarTerpilih.reduce((sum, s) => sum + Number(s.jumlah_sesi ?? 0), 0);

  const absenBerikutnya = (daftar: BarisInput[]) => {
    const maksDaftar = Math.max(0, ...daftar.map((d) => Number(d.no_absen) || 0));
    const maksKelas = Math.max(0, ...siswa.map((s) => Number(s.no_absen) || 0));
    return String(Math.max(maksDaftar, maksKelas) + 1);
  };

  const bukaTambah = () => {
    const awal = Math.max(0, ...siswa.map((s) => Number(s.no_absen) || 0)) + 1;
    setBaris([{ nama: "", nis: "", no_absen: String(awal) }]);
    setTambah(true);
    setBaru([]);
    setGalat("");
  };

  const salinan = baru.map((b) => `${b.nama}${b.nis ? ` (NIS: ${b.nis})` : ""}\nUsername: ${b.username}\nKata sandi: ${b.sandi}`).join("\n\n");
  const validCount = baris.filter((b) => b.nama.trim() && b.nis.trim() && Number(b.no_absen) > 0).length;

  async function simpan() {
    if (modeSandi === "tetap" && sandiAwal.trim().length < 6) {
      setGalat("Kata sandi awal minimal 6 huruf atau angka.");
      return;
    }
    setSibuk(true);
    setGalat("");
    try {
      const kirim = baris.filter((b) => b.nama.trim() || b.nis.trim());
      setBaru(
        await panggil<Baru[]>("admin/siswa", {
          id_kelas: kelas,
          siswa: kirim,
          mode_sandi: modeSandi,
          sandi_awal: sandiAwal.trim(),
          wajib_ganti_sandi: wajibGantiSandi,
        }),
      );
      setBaris([{ nama: "", nis: "", no_absen: "1" }]);
      setSandiAwal("");
      setTambah(false);
      await muat();
    } catch (e) {
      setGalat((e as Error).message);
    }
    setSibuk(false);
  }

  async function tambahKelas(e: React.FormEvent) {
    e.preventDefault();
    setSibuk(true);
    setGalat("");
    try {
      const k = await panggil<{ id_kelas: string; nama_kelas: string }>("admin/kelas", {
        nama_kelas: namaKelasBaru,
        tingkat: tingkatBaru,
        tahun_ajaran: tahunAjaranBaru,
      });
      setNamaKelasBaru("");
      setModalTambahKelas(false);
      await muat();
      setTahunFilter(tahunAjaranBaru.trim() || "semua");
      setKelas(k.id_kelas);
      setPesan(`Kelas ${k.nama_kelas} berhasil ditambahkan.`);
    } catch (err) {
      setGalat((err as Error).message);
    }
    setSibuk(false);
  }

  async function simpanEditKelas(e: React.FormEvent) {
    e.preventDefault();
    if (!editKelas) return;
    setSibuk(true);
    setGalat("");
    try {
      await panggil("admin/kelas", editKelas, "PUT");
      setEditKelas(null);
      await muat();
      setPesan("Data kelas diperbarui.");
    } catch (err) {
      setGalat((err as Error).message);
    }
    setSibuk(false);
  }

  async function simpanEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!edit) return;
    setSibuk(true);
    setGalat("");
    try {
      await panggil("admin/siswa", edit, "PUT");
      setEdit(null);
      await muat();
      setPesan("Data siswa diperbarui.");
    } catch (err) {
      setGalat((err as Error).message);
    }
    setSibuk(false);
  }

  async function simpanSandiSiswa(e: React.FormEvent) {
    e.preventDefault();
    if (!sandiTarget) return;
    const sandi = sandiInput.trim();
    const konf = sandiKonfirmasi.trim();
    if (sandi.length < 6) {
      setGalat("Kata sandi baru minimal 6 huruf atau angka.");
      return;
    }
    if (sandi !== konf) {
      setGalat("Ulangi kata sandi baru tidak cocok.");
      return;
    }
    setSibuk(true);
    setGalat("");
    try {
      const res = await panggil<{ sandi: string }>("admin/sandi", {
        id_akun: sandiTarget.id_akun,
        sandi,
        konfirmasi: konf,
      });
      setBaru([{ nama: sandiTarget.nama, username: sandiTarget.username, sandi: res.sandi }]);
      setSandiTarget(null);
      setSandiInput("");
      setSandiKonfirmasi("");
      setPesan(`Kata sandi ${sandiTarget.nama} berhasil diubah.`);
      scrollTo(0, 0);
    } catch (err) {
      setGalat((err as Error).message);
    }
    setSibuk(false);
  }

  async function ubahStatusKelas() {
    if (!kelas) return;
    setSibuk(true);
    setGalat("");
    try {
      const res = await panggil<{ diubah: number }>("admin/angkatan/status", {
        id_kelas: kelas,
        status_akun: statusAngkatan,
        tahun_lulus: statusAngkatan === "aktif" ? "" : tahunLulusAngkatan,
      });
      await muat();
      setPesan(`Status ${res.diubah} siswa diubah menjadi ${statusAngkatan}.`);
    } catch (e) {
      setGalat((e as Error).message);
    }
    setSibuk(false);
  }

  async function arsipkanKelas() {
    if (!kelas) return;
    setSibuk(true);
    setGalat("");
    try {
      const res = await panggil<{ terarsip: number; sesiTerhapus: number; jawabanTerhapus: number }>("admin/angkatan/arsip", {
        id_kelas: kelas,
        konfirmasi: konfirmasiArsip,
      });
      setKonfirmasiArsip("");
      setBukaArsip(false);
      await muat();
      setPesan(`Arsip selesai: ${res.terarsip} akun, ${res.sesiTerhapus} sesi, ${res.jawabanTerhapus} jawaban dihapus.`);
    } catch (e) {
      setGalat((e as Error).message);
    }
    setSibuk(false);
  }

  return (
    <section className={LEMBAR}>
      <Kepala judul="Siswa & Kelas">
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-[14px] font-semibold">
            Tahun ajaran
            <select
              className="isian !min-h-10 !w-auto py-1 font-normal"
              value={tahunFilter}
              onChange={(e) => (setTahunFilter(e.target.value), setBaru([]), setEdit(null), setBukaArsip(false), setTambah(false), setTerpilihSiswa(new Set()))}
            >
              <option value="semua">Semua ({isi.kelas.length})</option>
              {tahunList.map((ta) => (
                <option key={ta} value={ta}>{ta}{ta === isi.tahunAjaranAktif ? " (Aktif)" : ""}</option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              className="tombol !min-h-10"
              onClick={() => (setBukaTahunAjaran(true), setGalat(""))}
            >
              Manajemen Tahun Ajaran
            </button>
            <button
              type="button"
              className="tombol !min-h-10"
              onClick={() => (setModalTambahKelas(true), setGalat(""))}
            >
              + Tambah kelas
            </button>
          </div>
        </div>

        <nav aria-label="Kelas" className="mt-3 flex overflow-x-auto border-b-[1.5px] border-tinta">
          {kelasTampil.map((k) => (
            <button
              key={k.id_kelas}
              type="button"
              onClick={() => (setKelas(k.id_kelas), setBaru([]), setEdit(null), setBukaArsip(false), setTambah(false), setTerpilihSiswa(new Set()))}
              aria-current={k.id_kelas === kelas ? "page" : undefined}
              className={`min-h-11 px-4 font-semibold whitespace-nowrap ${k.id_kelas === kelas ? "bg-tinta text-kertas" : "hover:bg-isian"}`}
            >
              {k.nama_kelas || k.id_kelas}
              {k.tingkat ? ` (${k.tingkat})` : ""}
              {tahunFilter === "semua" && k.tahun_ajaran ? <span className="ml-1.5 text-[13px] opacity-75">· {k.tahun_ajaran}</span> : null}
            </button>
          ))}
        </nav>
      </Kepala>

      {kAktif && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-md border-[1.5px] border-tinta bg-isian/30 px-5 py-4">
          <div>
            <p className="judul-kecil text-[22px]">
              {kAktif.nama_kelas}
              {kAktif.tingkat ? ` (${kAktif.tingkat})` : ""}
            </p>
            <p className="text-[14px] text-lirih">
              Tingkat {kAktif.tingkat || "—"} · Tahun ajaran {kAktif.tahun_ajaran || "—"} · {siswa.length} siswa
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {siswa.length > 0 && (
              <button
                type="button"
                className="tombol !min-h-10"
                onClick={() => setBukaNilaiKelas(true)}
              >
                Lihat nilai kelas
              </button>
            )}
            <button
              type="button"
              className="tombol !min-h-10"
              onClick={() => (
                setEditKelas({
                  id_kelas: kAktif.id_kelas,
                  nama_kelas: kAktif.nama_kelas,
                  tingkat: kAktif.tingkat ?? "",
                  tahun_ajaran: kAktif.tahun_ajaran ?? "",
                }),
                setGalat("")
              )}
            >
              Edit kelas
            </button>
            {!tambah && (
              <button
                type="button"
                className="tombol !min-h-10 !bg-tinta !text-kertas hover:opacity-90"
                onClick={bukaTambah}
              >
                + Tambah siswa
              </button>
            )}
          </div>
        </div>
      )}

      {baru.length > 0 && (
        <div className="mb-7 rounded-md bg-stabilo px-5 py-4">
          <p className="font-semibold">Salin sekarang. Kata sandi ini hanya tampil sekali.</p>
          <table className="my-3 w-full max-w-xl text-left text-[16px]">
            <tbody>
              {baru.map((b) => (
                <tr key={b.username} className="border-b border-tepi/40">
                  <td className="py-1.5 pr-4">{b.nama}</td>
                  <td className="pr-4"><code>{b.username}</code></td>
                  <td><code className="font-bold">{b.sandi}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex gap-6">
            <button
              type="button"
              className="tombol"
              onClick={() =>
                navigator.clipboard.writeText(salinan).then(
                  () => setPesan("Tersalin. Kirim ke siswanya masing-masing."),
                  () => setPesan("Tidak bisa menyalin otomatis. Pilih teksnya lalu salin."),
                )
              }
            >
              Salin semua
            </button>
            <button type="button" className="tombol !min-h-10" onClick={() => setBaru([])}>Sudah disalin</button>
          </div>
        </div>
      )}

      {tambah && (
        <div className="mb-7 max-w-3xl rounded-md border-[1.5px] border-tinta p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="judul-kecil text-[20px]">Tambah Siswa ke {kAktif?.nama_kelas ?? kelas}</h2>
            <button type="button" className="tombol !min-h-10 text-[14px]" onClick={() => setTambah(false)}>Tutup</button>
          </div>
          <div className="flex flex-col gap-2">
            {baris.map((b, i) => (
              <div key={i} className="grid grid-cols-[1fr_9rem_5.5rem_auto] items-center gap-2">
                <input
                  className="isian"
                  placeholder="Nama lengkap (mis. Cleosa Zelda)"
                  value={b.nama}
                  onChange={(e) => setBaris((prev) => prev.map((x, j) => (j === i ? { ...x, nama: e.target.value } : x)))}
                />
                <input
                  className="isian"
                  placeholder="NIS (unik)"
                  value={b.nis}
                  onChange={(e) => setBaris((prev) => prev.map((x, j) => (j === i ? { ...x, nis: e.target.value } : x)))}
                />
                <input
                  className="isian tabular-nums"
                  type="number"
                  min={1}
                  placeholder="Absen"
                  value={b.no_absen}
                  onChange={(e) => setBaris((prev) => prev.map((x, j) => (j === i ? { ...x, no_absen: e.target.value } : x)))}
                />
                <button
                  type="button"
                  className="tombol !min-h-11 !px-3"
                  disabled={baris.length === 1}
                  onClick={() => setBaris((prev) => prev.filter((_, j) => j !== i))}
                  aria-label={`Hapus baris ${i + 1}`}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <button
              type="button"
              className="tombol"
              onClick={() => setBaris((prev) => [...prev, { nama: "", nis: "", no_absen: absenBerikutnya(prev) }])}
            >
              + Tambah baris
            </button>
            <span className="text-[14px] text-lirih">Username dibuat otomatis (mis. Cleosa Zelda → <code>cleosa.zelda</code>).</span>
          </div>
          <div className="mt-4 rounded-md border border-garis bg-isian/30 p-4 space-y-3">
            <p className="text-[14px] font-semibold">Kata sandi awal</p>
            <div className="flex flex-wrap gap-4 text-[14px]">
              <label className="flex items-center gap-2 font-medium">
                <input
                  type="radio"
                  name="mode-sandi"
                  className="size-4 accent-tinta"
                  checked={modeSandi === "nis"}
                  onChange={() => setModeSandi("nis")}
                />
                Gunakan NIS masing-masing
              </label>
              <label className="flex items-center gap-2 font-medium">
                <input
                  type="radio"
                  name="mode-sandi"
                  className="size-4 accent-tinta"
                  checked={modeSandi === "tetap"}
                  onChange={() => setModeSandi("tetap")}
                />
                Tentukan satu sandi awal
              </label>
            </div>
            {modeSandi === "tetap" && (
              <input
                className="isian max-w-xs bg-kertas"
                type="text"
                value={sandiAwal}
                onChange={(e) => setSandiAwal(e.target.value)}
                placeholder="Minimal 6 huruf atau angka"
              />
            )}
            <label className="flex items-center gap-2 pt-1 text-[14px]">
              <input
                type="checkbox"
                className="size-4 accent-tinta"
                checked={wajibGantiSandi}
                onChange={(e) => setWajibGantiSandi(e.target.checked)}
              />
              Wajib ganti kata sandi saat login pertama
            </label>
          </div>
          {galat && <p role="alert" className="mt-3 bg-stabilo px-4 py-3 font-semibold">{galat}</p>}
          <div className="mt-5 flex items-center justify-end gap-4">
            <button type="button" className="tombol" onClick={() => setTambah(false)}>Batal</button>
            <button
              type="button"
              className="tombol !bg-tinta !text-kertas hover:opacity-90"
              disabled={sibuk || !validCount}
              onClick={simpan}
            >
              {sibuk ? "Menyimpan…" : validCount ? `Simpan ${validCount} siswa` : "Simpan siswa"}
            </button>
          </div>
        </div>
      )}

      {daftarTerpilih.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border-[1.5px] border-red-600 bg-red-50/70 px-4 py-3 dark:border-red-400 dark:bg-red-950/30">
          <span className="font-semibold text-red-700 dark:text-red-300">
            {daftarTerpilih.length} siswa dipilih
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="tombol !min-h-10 text-[14px]" onClick={() => setTerpilihSiswa(new Set())}>
              Batal pilih
            </button>
            <button
              type="button"
              className="tombol !min-h-10 !border-red-600 !text-red-600 hover:!bg-red-100 dark:!border-red-400 dark:!text-red-400 dark:hover:!bg-red-950/60"
              onClick={() => setBukaHapusTerpilih(true)}
            >
              Hapus terpilih ({daftarTerpilih.length})
            </button>
          </div>
        </div>
      )}

      <table className="w-full text-left">
        <thead>
          <tr className="border-b-[1.5px] border-tinta text-[15px]">
            <th className="w-10 py-2 pl-1">
              <input
                type="checkbox"
                className="size-4 accent-tinta"
                aria-label="Pilih semua siswa di kelas ini"
                checked={semuaTerpilih}
                disabled={!siswa.length}
                onChange={(e) => {
                  if (e.target.checked) setTerpilihSiswa(new Set(siswa.map((s) => s.id_akun)));
                  else setTerpilihSiswa(new Set());
                }}
              />
            </th>
            <th className="w-12 py-2 pl-1 font-semibold">No.</th>
            <th className="hidden font-semibold md:table-cell">NIS</th>
            <th className="font-semibold">Nama</th>
            <th className="hidden font-semibold md:table-cell">Username</th>
            <th className="font-semibold">Status</th>
            <th><span className="sr-only">Aksi</span></th>
          </tr>
        </thead>
        <tbody>
          {siswa.map((s) => (
            <tr key={s.id_akun} className="border-b border-garis">
              <td className="pl-1">
                <input
                  type="checkbox"
                  className="size-4 accent-tinta"
                  aria-label={`Pilih ${s.nama}`}
                  checked={terpilihSiswa.has(s.id_akun)}
                  onChange={(e) => {
                    const next = new Set(terpilihSiswa);
                    if (e.target.checked) next.add(s.id_akun);
                    else next.delete(s.id_akun);
                    setTerpilihSiswa(next);
                  }}
                />
              </td>
              <td className="pl-1 tabular-nums">{s.no_absen}</td>
              <td className="hidden pr-3 tabular-nums md:table-cell">{s.nis || "—"}</td>
              <td className="py-3 leading-tight">
                <span className="font-semibold">{s.nama}</span>
                <code className="block text-[14px] text-lirih md:hidden">{s.username} · NIS {s.nis || "—"}</code>
              </td>
              <td className="hidden md:table-cell"><code>{s.username}</code></td>
              <td className="text-[14px]">
                <span className={`inline-block rounded px-2 py-0.5 font-semibold ${s.status_akun === "lulus" ? "bg-stabilo" : s.status_akun === "nonaktif" ? "bg-isian text-lirih" : "border border-tinta"}`}>
                  {s.status_akun || "aktif"}
                </span>
              </td>
              <td className="relative text-right">
                <button
                  type="button"
                  aria-label={`Aksi untuk ${s.nama}`}
                  aria-expanded={menuSiswa === s.id_akun}
                  onClick={() => setMenuSiswa(menuSiswa === s.id_akun ? null : s.id_akun)}
                  className="inline-grid size-10 place-items-center rounded-md text-[20px] font-bold hover:bg-isian"
                >
                  ⋮
                </button>
                {menuSiswa === s.id_akun && (
                  <>
                    <div className="fixed inset-0 z-20" onClick={() => setMenuSiswa(null)} />
                    <div
                      role="menu"
                      className="absolute right-0 z-30 mt-1 w-48 rounded-md border-[1.5px] border-tinta bg-kertas py-1 text-left shadow-lg"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        className="block w-full px-4 py-2.5 text-[15px] font-medium hover:bg-isian"
                        onClick={() => {
                          setMenuSiswa(null);
                          setEdit({
                            id_akun: s.id_akun,
                            nama: s.nama,
                            nis: s.nis ?? "",
                            status_akun: s.status_akun || "aktif",
                            tahun_lulus: s.tahun_lulus ?? "",
                            id_kelas: s.id_kelas,
                            no_absen: s.no_absen,
                          });
                          setGalat("");
                        }}
                      >
                        Edit data
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className="block w-full px-4 py-2.5 text-[15px] font-medium hover:bg-isian"
                        onClick={() => {
                          setMenuSiswa(null);
                          setNilaiSiswaId(s.id_akun);
                        }}
                      >
                        Lihat nilai
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className="block w-full px-4 py-2.5 text-[15px] font-medium hover:bg-isian"
                        onClick={() => {
                          setMenuSiswa(null);
                          setSandiTarget({ id_akun: s.id_akun, nama: s.nama, username: s.username });
                          setSandiInput("");
                          setSandiKonfirmasi("");
                          setGalat("");
                        }}
                      >
                        Buat sandi baru
                      </button>
                      <hr className="my-1 border-garis" />
                      <button
                        type="button"
                        role="menuitem"
                        className="block w-full px-4 py-2.5 text-[15px] font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                        onClick={() => {
                          setMenuSiswa(null);
                          setHapusSatuSiswa({
                            id_akun: s.id_akun,
                            nama: s.nama,
                            jumlahSesi: Number(s.jumlah_sesi ?? 0),
                          });
                        }}
                      >
                        Hapus siswa
                      </button>
                    </div>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!siswa.length && <p className="py-4 text-lirih">Belum ada siswa di kelas ini.</p>}

      {kelas && siswa.length > 0 && (
        <div className="mt-10 space-y-4 border-t-[1.5px] border-tinta pt-6">
          <div>
            <h2 className="judul-kecil text-[22px]">Kendali Angkatan — {kAktif?.nama_kelas}</h2>
            <p className="text-[14px] text-lirih">Atur status kelulusan/akses satu kelas sekaligus atau unduh & arsipkan data angkatan.</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-md border-[1.5px] border-tinta bg-isian/30 p-5">
              <div>
                <p className="font-semibold">Status Akun Satu Kelas</p>
                <p className="mt-0.5 text-[14px] text-lirih">Ubah status seluruh siswa ({siswa.length} orang) di kelas ini sekaligus.</p>
                <div className="mt-4 space-y-3">
                  <label className="block text-[14px] font-semibold">
                    Status baru
                    <select className="isian mt-1 bg-kertas font-normal" value={statusAngkatan} onChange={(e) => setStatusAngkatan(e.target.value)}>
                      <option value="lulus">Lulus (alumni read-only)</option>
                      <option value="nonaktif">Nonaktif (hentikan akses)</option>
                      <option value="aktif">Aktif</option>
                    </select>
                  </label>
                  {statusAngkatan !== "aktif" && (
                    <label className="block text-[14px] font-semibold">
                      Tahun lulus
                      <input className="isian mt-1 bg-kertas font-normal" value={tahunLulusAngkatan} onChange={(e) => setTahunLulusAngkatan(e.target.value)} placeholder="mis. 2027" />
                    </label>
                  )}
                </div>
              </div>
              <button type="button" className="tombol mt-5 w-full !bg-tinta !text-kertas hover:opacity-90" disabled={sibuk} onClick={ubahStatusKelas}>
                Terapkan ke {siswa.length} siswa
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-md border-[1.5px] border-garis p-5">
              <div>
                <p className="font-semibold">Rekap & Arsip Data</p>
                <p className="mt-0.5 text-[14px] text-lirih">Unduh rekap nilai CSV terlebih dahulu sebelum menghapus riwayat sesi dan data pribadi.</p>
              </div>
              <div className="mt-5 flex flex-col gap-2.5">
                <a href={`/api/admin/angkatan/arsip?id_kelas=${encodeURIComponent(kelas)}`} className="tombol w-full">
                  Unduh Rekap CSV
                </a>
                <button
                  type="button"
                  className="tombol w-full !border-red-600 !text-red-600 hover:!bg-red-50 dark:!border-red-400 dark:!text-red-400 dark:hover:!bg-red-950/40"
                  onClick={() => (setBukaArsip(!bukaArsip), setGalat(""))}
                >
                  {bukaArsip ? "Tutup konfirmasi arsip" : "Arsipkan & hapus riwayat"}
                </button>
              </div>
            </div>
          </div>

          {bukaArsip && (
            <div className="rounded-md border-[1.5px] border-red-600 bg-red-50/70 p-4 dark:border-red-400 dark:bg-red-950/30">
              <p className="font-semibold text-red-700 dark:text-red-300">
                Konfirmasi Ganda: tindakan ini akan menghapus seluruh baris SESI, JAWABAN, AKSES, serta menganonimkan data pribadi siswa di kelas ini.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <input
                  className="isian max-w-xs bg-kertas"
                  placeholder='Ketik "ARSIPKAN"'
                  value={konfirmasiArsip}
                  onChange={(e) => setKonfirmasiArsip(e.target.value)}
                />
                <button
                  type="button"
                  className="tombol !border-red-600 !text-red-600 hover:!bg-red-100 disabled:opacity-45 dark:!border-red-400 dark:!text-red-400 dark:hover:!bg-red-950/60"
                  disabled={sibuk || konfirmasiArsip.trim().toUpperCase() !== "ARSIPKAN"}
                  onClick={arsipkanKelas}
                >
                  Hapus & Arsipkan
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {modalTambahKelas && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah kelas baru"
          className="naik fixed inset-0 z-40 grid place-items-end bg-tinta/40 backdrop-blur-[2px] md:place-items-center"
          onClick={(e) => e.target === e.currentTarget && setModalTambahKelas(false)}
        >
          <form onSubmit={tambahKelas} className="lembar w-full pt-5 pr-5 pb-7 md:w-[32rem] md:rounded-md md:border-[1.5px] md:border-tinta md:p-8 md:pl-12">
            <div className="mb-4 flex items-start justify-between">
              <h2 className="judul-kecil text-[26px]">Tambah Kelas Baru</h2>
              <button type="button" onClick={() => setModalTambahKelas(false)} className="-mt-2 -mr-2 grid size-11 place-items-center rounded-md hover:bg-isian" aria-label="Tutup">
                <Ikon nama="tutup" />
              </button>
            </div>
            <div className="space-y-3">
              <label className="block text-[15px] font-semibold">
                Nama kelas
                <input className="isian mt-1 font-normal" value={namaKelasBaru} onChange={(e) => setNamaKelasBaru(e.target.value)} placeholder="mis. XI-3" />
              </label>
              <label className="block text-[15px] font-semibold">
                Tingkat
                <input className="isian mt-1 font-normal" value={tingkatBaru} onChange={(e) => setTingkatBaru(e.target.value)} placeholder="mis. XI" />
              </label>
              <label className="block text-[15px] font-semibold">
                Tahun ajaran
                <input className="isian mt-1 font-normal" value={tahunAjaranBaru} onChange={(e) => setTahunAjaranBaru(e.target.value)} placeholder="mis. 2026/2027" />
              </label>
            </div>
            {galat && <p role="alert" className="mt-4 bg-stabilo px-4 py-2 font-semibold">{galat}</p>}
            <div className="mt-6 flex items-center justify-end gap-4">
              <button type="button" className="tombol" onClick={() => setModalTambahKelas(false)}>Batal</button>
              <button type="submit" className="tombol !bg-tinta !text-kertas hover:opacity-90" disabled={sibuk || !namaKelasBaru.trim() || !tingkatBaru.trim() || !tahunAjaranBaru.trim()}>
                {sibuk ? "Menyimpan…" : "Simpan kelas"}
              </button>
            </div>
          </form>
        </div>
      )}

      {editKelas && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit kelas"
          className="naik fixed inset-0 z-40 grid place-items-end bg-tinta/40 backdrop-blur-[2px] md:place-items-center"
          onClick={(e) => e.target === e.currentTarget && setEditKelas(null)}
        >
          <form onSubmit={simpanEditKelas} className="lembar w-full pt-5 pr-5 pb-7 md:w-[32rem] md:rounded-md md:border-[1.5px] md:border-tinta md:p-8 md:pl-12">
            <div className="mb-4 flex items-start justify-between">
              <h2 className="judul-kecil text-[26px]">Edit Kelas</h2>
              <button type="button" onClick={() => setEditKelas(null)} className="-mt-2 -mr-2 grid size-11 place-items-center rounded-md hover:bg-isian" aria-label="Tutup">
                <Ikon nama="tutup" />
              </button>
            </div>
            <div className="space-y-3">
              <label className="block text-[15px] font-semibold">
                Nama kelas
                <input className="isian mt-1 font-normal" value={editKelas.nama_kelas} onChange={(e) => setEditKelas({ ...editKelas, nama_kelas: e.target.value })} placeholder="XI-1" />
              </label>
              <label className="block text-[15px] font-semibold">
                Tingkat
                <input className="isian mt-1 font-normal" value={editKelas.tingkat} onChange={(e) => setEditKelas({ ...editKelas, tingkat: e.target.value })} placeholder="XI" />
              </label>
              <label className="block text-[15px] font-semibold">
                Tahun ajaran
                <input className="isian mt-1 font-normal" value={editKelas.tahun_ajaran} onChange={(e) => setEditKelas({ ...editKelas, tahun_ajaran: e.target.value })} placeholder="2026/2027" />
              </label>
            </div>
            {galat && <p role="alert" className="mt-4 bg-stabilo px-4 py-2 font-semibold">{galat}</p>}
            <div className="mt-6 flex items-center justify-between gap-4">
              <button
                type="button"
                className="tombol !border-red-600 !text-red-600 hover:!bg-red-50 dark:!border-red-400 dark:!text-red-400 dark:hover:!bg-red-950/40"
                disabled={sibuk}
                onClick={() => setHapusKelasTarget({ id_kelas: editKelas.id_kelas, nama_kelas: editKelas.nama_kelas })}
              >
                Hapus kelas
              </button>
              <div className="flex items-center gap-4">
                <button type="button" className="tombol" onClick={() => setEditKelas(null)}>Batal</button>
                <button type="submit" className="tombol !bg-tinta !text-kertas hover:opacity-90" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan kelas"}</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {edit && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit siswa"
          className="naik fixed inset-0 z-40 grid place-items-end bg-tinta/40 backdrop-blur-[2px] md:place-items-center"
          onClick={(e) => e.target === e.currentTarget && setEdit(null)}
        >
          <form onSubmit={simpanEdit} className="lembar w-full pt-5 pr-5 pb-7 md:w-[38rem] md:rounded-md md:border-[1.5px] md:border-tinta md:p-8 md:pl-12">
            <div className="mb-4 flex items-start justify-between">
              <h2 className="judul-kecil text-[26px]">Edit Data Siswa</h2>
              <button type="button" onClick={() => setEdit(null)} className="-mt-2 -mr-2 grid size-11 place-items-center rounded-md hover:bg-isian" aria-label="Tutup">
                <Ikon nama="tutup" />
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-[15px] font-semibold md:col-span-2">
                Nama lengkap
                <input className="isian mt-1 font-normal" value={edit.nama} onChange={(e) => setEdit({ ...edit, nama: e.target.value })} />
              </label>
              <label className="text-[15px] font-semibold">
                NIS
                <input className="isian mt-1 font-normal" value={edit.nis} onChange={(e) => setEdit({ ...edit, nis: e.target.value })} />
              </label>
              <label className="text-[15px] font-semibold">
                No. Absen
                <input className="isian mt-1 font-normal tabular-nums" type="number" min={1} value={edit.no_absen} onChange={(e) => setEdit({ ...edit, no_absen: e.target.value })} />
              </label>
              <label className="text-[15px] font-semibold">
                Kelas
                <select className="isian mt-1 font-normal" value={edit.id_kelas} onChange={(e) => setEdit({ ...edit, id_kelas: e.target.value })}>
                  {isi.kelas.map((k) => <option key={k.id_kelas} value={k.id_kelas}>{k.nama_kelas} ({k.tahun_ajaran})</option>)}
                </select>
              </label>
              <label className="text-[15px] font-semibold">
                Status Akun
                <select className="isian mt-1 font-normal" value={edit.status_akun} onChange={(e) => setEdit({ ...edit, status_akun: e.target.value })}>
                  <option value="aktif">aktif</option>
                  <option value="lulus">lulus (alumni)</option>
                  <option value="nonaktif">nonaktif</option>
                </select>
              </label>
              {edit.status_akun !== "aktif" && (
                <label className="text-[15px] font-semibold md:col-span-2">
                  Tahun Lulus
                  <input className="isian mt-1 font-normal" value={edit.tahun_lulus} onChange={(e) => setEdit({ ...edit, tahun_lulus: e.target.value })} placeholder="mis. 2027" />
                </label>
              )}
            </div>
            {galat && <p role="alert" className="mt-4 bg-stabilo px-4 py-2 font-semibold">{galat}</p>}
            <div className="mt-6 flex items-center justify-end gap-4">
              <button type="button" className="tombol" onClick={() => setEdit(null)}>Batal</button>
              <button type="submit" className="tombol !bg-tinta !text-kertas hover:opacity-90" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan perubahan"}</button>
            </div>
          </form>
        </div>
      )}

      {sandiTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Buat sandi baru siswa"
          className="naik fixed inset-0 z-40 grid place-items-end bg-tinta/40 backdrop-blur-[2px] md:place-items-center"
          onClick={(e) => e.target === e.currentTarget && setSandiTarget(null)}
        >
          <form onSubmit={simpanSandiSiswa} className="lembar w-full pt-5 pr-5 pb-7 md:w-[32rem] md:rounded-md md:border-[1.5px] md:border-tinta md:p-8 md:pl-12">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="judul-kecil text-[26px]">Buat Sandi Baru</h2>
                <p className="text-[14px] text-lirih">{sandiTarget.nama} (<code>{sandiTarget.username}</code>)</p>
              </div>
              <button type="button" onClick={() => setSandiTarget(null)} className="-mt-2 -mr-2 grid size-11 place-items-center rounded-md hover:bg-isian" aria-label="Tutup">
                <Ikon nama="tutup" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="sandi-baru-siswa" className="text-[15px] font-semibold">Kata sandi baru</label>
                  <button
                    type="button"
                    className="tombol !min-h-9 !px-3 text-[13px]"
                    onClick={() => {
                      const acak = buatSandiAcak();
                      setSandiInput(acak);
                      setSandiKonfirmasi(acak);
                      setGalat("");
                    }}
                  >
                    Buat sandi acak
                  </button>
                </div>
                <input
                  id="sandi-baru-siswa"
                  className="isian mt-1 font-normal"
                  type="text"
                  value={sandiInput}
                  onChange={(e) => setSandiInput(e.target.value)}
                  placeholder="Minimal 6 huruf atau angka"
                />
              </div>
              <label className="block text-[15px] font-semibold">
                Ulangi kata sandi baru
                <input
                  className="isian mt-1 font-normal"
                  type="text"
                  value={sandiKonfirmasi}
                  onChange={(e) => setSandiKonfirmasi(e.target.value)}
                  placeholder="Ketik ulang kata sandi baru"
                />
              </label>
            </div>
            {galat && <p role="alert" className="mt-4 bg-stabilo px-4 py-2 font-semibold">{galat}</p>}
            <div className="mt-6 flex items-center justify-end gap-4">
              <button type="button" className="tombol" onClick={() => setSandiTarget(null)}>Batal</button>
              <button type="submit" className="tombol !bg-tinta !text-kertas hover:opacity-90" disabled={sibuk}>
                {sibuk ? "Menyimpan…" : "Simpan sandi"}
              </button>
            </div>
          </form>
        </div>
      )}

      {bukaTahunAjaran && (
        <TahunAjaran
          isi={isi}
          onTutup={() => setBukaTahunAjaran(false)}
          onSelesai={async (taTujuan, aktifkan, pesan) => {
            setBukaTahunAjaran(false);
            await muat();
            if (aktifkan || tahunList.includes(taTujuan)) setTahunFilter(taTujuan);
            setPesan(pesan);
          }}
        />
      )}

      {bukaHapusTerpilih && daftarTerpilih.length > 0 && (
        <KonfirmasiHapus
          namaData={daftarTerpilih.length === 1 ? `siswa "${daftarTerpilih[0].nama}"` : `${daftarTerpilih.length} siswa terpilih`}
          peringatan={
            totalSesiTerpilih > 0
              ? `Terdapat ${totalSesiTerpilih} riwayat sesi pada siswa yang dipilih. Menghapus permanen akan ikut menghapus seluruh riwayat nilai, jawaban, dan keanggotaan kelasnya.`
              : daftarTerpilih.length > 1
                ? `Daftar siswa: ${daftarTerpilih.map((s) => s.nama).join(", ")}.`
                : undefined
          }
          butuhKetik={totalSesiTerpilih > 0 ? "HAPUS" : undefined}
          aksiAlternatif={
            totalSesiTerpilih > 0
              ? {
                  label: "Nonaktifkan saja (riwayat aman)",
                  onKlik: async () => {
                    for (const s of daftarTerpilih) {
                      await panggil("admin/siswa", { id_akun: s.id_akun, status_akun: "nonaktif" }, "PUT");
                    }
                    setBukaHapusTerpilih(false);
                    setTerpilihSiswa(new Set());
                    await muat();
                    setPesan(`${daftarTerpilih.length} akun dinonaktifkan.`);
                  },
                }
              : undefined
          }
          onTutup={() => setBukaHapusTerpilih(false)}
          onHapus={async (konfirmasi) => {
            await panggil("admin/siswa", { id_akuns: daftarTerpilih.map((s) => s.id_akun), konfirmasi }, "DELETE");
            setBukaHapusTerpilih(false);
            setTerpilihSiswa(new Set());
            await muat();
            setPesan(`${daftarTerpilih.length} siswa dihapus.`);
          }}
        />
      )}

      {hapusSatuSiswa && (
        <KonfirmasiHapus
          namaData={`siswa "${hapusSatuSiswa.nama}"`}
          peringatan={
            hapusSatuSiswa.jumlahSesi > 0
              ? `Siswa ini sudah memiliki ${hapusSatuSiswa.jumlahSesi} riwayat sesi. Menghapus permanen akan ikut menghapus seluruh riwayat nilai, jawaban, dan keanggotaan kelasnya.`
              : undefined
          }
          butuhKetik={hapusSatuSiswa.jumlahSesi > 0 ? "HAPUS" : undefined}
          aksiAlternatif={
            hapusSatuSiswa.jumlahSesi > 0
              ? {
                  label: "Nonaktifkan saja (riwayat aman)",
                  onKlik: async () => {
                    await panggil("admin/siswa", { id_akun: hapusSatuSiswa.id_akun, status_akun: "nonaktif" }, "PUT");
                    setHapusSatuSiswa(null);
                    await muat();
                    setPesan(`Akun ${hapusSatuSiswa.nama} dinonaktifkan.`);
                  },
                }
              : undefined
          }
          onTutup={() => setHapusSatuSiswa(null)}
          onHapus={async (konfirmasi) => {
            await panggil("admin/siswa", { id_akun: hapusSatuSiswa.id_akun, konfirmasi }, "DELETE");
            setHapusSatuSiswa(null);
            setTerpilihSiswa((prev) => {
              const next = new Set(prev);
              next.delete(hapusSatuSiswa.id_akun);
              return next;
            });
            await muat();
            setPesan(`Siswa ${hapusSatuSiswa.nama} dihapus.`);
          }}
        />
      )}

      {hapusKelasTarget && (
        <KonfirmasiHapus
          namaData={`kelas "${hapusKelasTarget.nama_kelas}"`}
          peringatan="Kelas hanya bisa dihapus jika sudah tidak memiliki siswa terdaftar."
          onTutup={() => setHapusKelasTarget(null)}
          onHapus={async () => {
            await panggil("admin/kelas", { id_kelas: hapusKelasTarget.id_kelas }, "DELETE");
            setHapusKelasTarget(null);
            setEditKelas(null);
            await muat();
            setPesan(`Kelas ${hapusKelasTarget.nama_kelas} dihapus.`);
          }}
        />
      )}

      {nilaiSiswaId && <ModalNilaiSiswa idAkun={nilaiSiswaId} onTutup={() => setNilaiSiswaId(null)} />}
      {bukaNilaiKelas && kAktif && (
        <ModalNilaiKelas
          idKelas={kAktif.id_kelas}
          namaKelas={`${kAktif.nama_kelas}${kAktif.tingkat ? ` (${kAktif.tingkat})` : ""}`}
          mapelList={isi.mapel}
          onTutup={() => setBukaNilaiKelas(false)}
        />
      )}
    </section>
  );
}

type DataNilaiSiswa = {
  siswa: { id_akun: string; nama: string; nis: string; username: string };
  ringkasanTopik: { id_topik: string; nama_topik: string; mapel: string; lulus: boolean; percobaan: number; nilaiTerakhir: number | null; perluBantuan: boolean }[];
  riwayat: { id_sesi: string; topik: string; submateri: string; jenis: string; percobaan_ke: string; jumlah_benar: number; jumlah_soal: number; nilai: number; lulus: boolean; waktu_selesai: string }[];
};

function ModalNilaiSiswa({ idAkun, onTutup }: { idAkun: string; onTutup: () => void }) {
  const [data, setData] = useState<DataNilaiSiswa | null>(null);
  const [galat, setGalat] = useState("");

  useEffect(() => {
    panggil<DataNilaiSiswa>(`admin/nilai?id_akun=${encodeURIComponent(idAkun)}`).then(setData, (e) => setGalat((e as Error).message));
  }, [idAkun]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Detail nilai siswa"
      className="naik fixed inset-0 z-40 grid place-items-end bg-tinta/40 backdrop-blur-[2px] md:place-items-center"
      onClick={(e) => e.target === e.currentTarget && onTutup()}
    >
      <div className="lembar max-h-[90svh] w-full overflow-y-auto pt-5 pr-5 pb-7 md:w-[46rem] md:rounded-md md:border-[1.5px] md:border-tinta md:p-8 md:pl-12">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="judul-kecil text-[26px]">Nilai Siswa{data ? ` — ${data.siswa.nama}` : ""}</h2>
            {data && <p className="text-[14px] text-lirih">NIS {data.siswa.nis || "—"} · <code>{data.siswa.username}</code></p>}
          </div>
          <button type="button" onClick={onTutup} className="-mt-2 -mr-2 grid size-11 place-items-center rounded-md hover:bg-isian" aria-label="Tutup">
            <Ikon nama="tutup" />
          </button>
        </div>

        {galat ? (
          <p role="alert" className="bg-stabilo px-4 py-2 font-semibold">{galat}</p>
        ) : !data ? (
          <p className="py-4 text-lirih">Memuat nilai…</p>
        ) : (
          <div className="space-y-6">
            <div>
              <h3 className="mb-2 text-[15px] font-semibold">Ringkasan Pre-test per Topik</h3>
              <table className="w-full text-left text-[15px]">
                <thead>
                  <tr className="border-b-[1.5px] border-tinta">
                    <th className="py-2 font-semibold">Mapel</th>
                    <th className="font-semibold">Topik</th>
                    <th className="text-right font-semibold">Percobaan</th>
                    <th className="text-right font-semibold">Nilai Terakhir</th>
                    <th className="text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.ringkasanTopik.map((t) => (
                    <tr key={t.id_topik} className="border-b border-garis">
                      <td className="py-2 pr-3 font-semibold">{t.mapel}</td>
                      <td className="pr-3">{t.nama_topik}</td>
                      <td className="pr-3 text-right tabular-nums">{t.percobaan}×</td>
                      <td className="pr-3 text-right font-semibold tabular-nums">{t.nilaiTerakhir ?? "—"}</td>
                      <td className="text-right">
                        <span className={`inline-block rounded px-2 py-0.5 text-[13px] font-semibold ${t.lulus ? "border border-tinta" : t.perluBantuan ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300" : "bg-isian text-lirih"}`}>
                          {t.lulus ? "Lulus" : t.perluBantuan ? "Perlu bantuan" : t.percobaan ? "Belum lulus" : "Belum mulai"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <h3 className="mb-2 text-[15px] font-semibold">Riwayat Sesi ({data.riwayat.length})</h3>
              {!data.riwayat.length ? (
                <p className="text-[14px] text-lirih">Belum ada sesi yang dikerjakan.</p>
              ) : (
                <table className="w-full text-left text-[14px]">
                  <thead>
                    <tr className="border-b-[1.5px] border-tinta">
                      <th className="py-2 font-semibold">Topik / Materi</th>
                      <th className="font-semibold">Jenis</th>
                      <th className="text-right font-semibold">Benar</th>
                      <th className="text-right font-semibold">Nilai</th>
                      <th className="text-right font-semibold">Waktu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.riwayat.map((r) => (
                      <tr key={r.id_sesi} className="border-b border-garis">
                        <td className="py-2 pr-3">
                          <span className="font-medium">{r.topik}</span>
                          {r.submateri && <span className="block text-[13px] text-lirih">{r.submateri}</span>}
                        </td>
                        <td className="pr-3 capitalize">{r.jenis}{r.percobaan_ke ? ` #${r.percobaan_ke}` : ""}</td>
                        <td className="pr-3 text-right tabular-nums">{r.jumlah_benar}/{r.jumlah_soal}</td>
                        <td className="pr-3 text-right font-semibold tabular-nums">{r.nilai}</td>
                        <td className="text-right text-lirih tabular-nums">{r.waktu_selesai.slice(0, 10)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

type DataNilaiKelas = {
  topik: { id_topik: string; nama_topik: string; id_mapel: string }[];
  rekap: {
    id_akun: string;
    no_absen: string;
    nis: string;
    nama: string;
    nilaiPerTopik: { id_topik: string; lulus: boolean; nilai: number | null; percobaan: number; perluBantuan: boolean }[];
  }[];
};

function ModalNilaiKelas({
  idKelas,
  namaKelas,
  mapelList,
  onTutup,
}: {
  idKelas: string;
  namaKelas: string;
  mapelList: { id_mapel?: string; nama_mapel?: string }[];
  onTutup: () => void;
}) {
  const [data, setData] = useState<DataNilaiKelas | null>(null);
  const [galat, setGalat] = useState("");
  const [filterMapel, setFilterMapel] = useState("semua");

  useEffect(() => {
    panggil<DataNilaiKelas>(`admin/nilai?id_kelas=${encodeURIComponent(idKelas)}`).then(setData, (e) => setGalat((e as Error).message));
  }, [idKelas]);

  const mapelAda = data ? [...new Set(data.topik.map((t) => t.id_mapel))] : [];
  const labelMapel = (id: string) => mapelList.find((m) => m.id_mapel === id)?.nama_mapel ?? id;
  const topikTampil = data ? data.topik.filter((t) => filterMapel === "semua" || t.id_mapel === filterMapel) : [];
  const idTopikTampil = new Set(topikTampil.map((t) => t.id_topik));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Rekap nilai kelas ${namaKelas}`}
      className="naik fixed inset-0 z-40 grid place-items-end bg-tinta/40 backdrop-blur-[2px] md:place-items-center"
      onClick={(e) => e.target === e.currentTarget && onTutup()}
    >
      <div className="lembar max-h-[90svh] w-full overflow-y-auto pt-5 pr-5 pb-7 md:w-[56rem] md:rounded-md md:border-[1.5px] md:border-tinta md:p-8 md:pl-12">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="judul-kecil text-[26px]">Rekap Nilai Kelas {namaKelas}</h2>
            <p className="text-[14px] text-lirih">Nilai pre-test terakhir per topik aktif.</p>
          </div>
          <div className="flex items-center gap-2">
            <a href={`/api/admin/angkatan/arsip?id_kelas=${encodeURIComponent(idKelas)}`} className="tombol !min-h-10 text-[14px]">
              Unduh CSV
            </a>
            <button type="button" onClick={onTutup} className="-mt-1 -mr-2 grid size-11 place-items-center rounded-md hover:bg-isian" aria-label="Tutup">
              <Ikon nama="tutup" />
            </button>
          </div>
        </div>

        {galat ? (
          <p role="alert" className="bg-stabilo px-4 py-2 font-semibold">{galat}</p>
        ) : !data ? (
          <p className="py-4 text-lirih">Memuat rekap nilai…</p>
        ) : !data.topik.length ? (
          <p className="py-4 text-lirih">Belum ada topik aktif untuk tingkat kelas ini.</p>
        ) : (
          <div className="space-y-4">
            {mapelAda.length > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[14px] font-semibold text-lirih">Mapel:</span>
                {["semua", ...mapelAda].map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFilterMapel(id)}
                    className={`min-h-9 rounded-md border-[1.5px] px-3 text-[14px] font-semibold ${filterMapel === id ? "border-tinta bg-tinta text-kertas" : "border-garis hover:border-tinta"}`}
                  >
                    {id === "semua" ? "Semua" : labelMapel(id)}
                  </button>
                ))}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[14px]">
                <thead>
                  <tr className="border-b-[1.5px] border-tinta">
                    <th className="sticky left-0 z-10 min-w-10 bg-kertas py-2 pr-2 font-semibold">No.</th>
                    <th className="sticky left-10 z-10 min-w-40 bg-kertas py-2 pr-3 font-semibold shadow-[1px_0_0_0_var(--garis)]">Nama</th>
                    {topikTampil.map((t) => (
                      <th key={t.id_topik} className="min-w-28 px-2 text-right font-semibold">
                        <span className="block text-[12px] text-lirih">{t.id_mapel}</span>
                        {t.nama_topik}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.rekap.map((r) => (
                    <tr key={r.id_akun} className="border-b border-garis">
                      <td className="sticky left-0 z-10 bg-kertas py-2.5 pr-2 tabular-nums">{r.no_absen}</td>
                      <td className="sticky left-10 z-10 bg-kertas py-2.5 pr-3 font-semibold shadow-[1px_0_0_0_var(--garis)]">{r.nama}</td>
                      {r.nilaiPerTopik
                        .filter((n) => idTopikTampil.has(n.id_topik))
                        .map((n) => (
                          <td key={n.id_topik} className="px-2 text-right tabular-nums">
                            {n.nilai === null ? (
                              <span className="text-lirih">—</span>
                            ) : (
                              <span className={`inline-block rounded px-2 py-0.5 font-semibold ${n.lulus ? "border border-tinta" : n.perluBantuan ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300" : "bg-stabilo"}`}>
                                {n.nilai}
                              </span>
                            )}
                          </td>
                        ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
