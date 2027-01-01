import { useMemo, useState } from "react";
import { panggil } from "@/lib/panggil";
import Ikon from "../Ikon";
import type { Isi } from "./jenis";

type AksiKelas = "naik" | "lulus" | "lewati";

type PetaKelas = {
  id_kelas_asal: string;
  nama_kelas_asal: string;
  tingkat_asal: string;
  aksi: AksiKelas;
  nama_kelas_tujuan: string;
  tingkat_tujuan: string;
  tahun_lulus: string;
  terpilih: Set<string>;
};

function saranTahunBerikutnya(ta: string) {
  const m = ta.match(/^(\d{4})\/(\d{4})$/);
  return m ? `${Number(m[1]) + 1}/${Number(m[2]) + 1}` : "";
}

function saranKelasTujuan(nama: string, tingkat: string): { aksi: AksiKelas; nama: string; tingkat: string } {
  if (tingkat === "XII") return { aksi: "lulus", nama, tingkat };
  const tBaru = tingkat === "X" ? "XI" : tingkat === "XI" ? "XII" : tingkat;
  const nBaru = tingkat && nama.startsWith(tingkat) ? tBaru + nama.slice(tingkat.length) : nama;
  return { aksi: "naik", nama: nBaru, tingkat: tBaru };
}

export default function TahunAjaran({
  isi,
  onTutup,
  onSelesai,
}: {
  isi: Isi;
  onTutup: () => void;
  onSelesai: (tahunTujuan: string, aktifkan: boolean, pesan: string) => Promise<void>;
}) {
  const tahunList = [...new Set(isi.kelas.map((k) => k.tahun_ajaran).filter(Boolean))];
  const awalAsal = isi.tahunAjaranAktif && tahunList.includes(isi.tahunAjaranAktif) ? isi.tahunAjaranAktif : (tahunList[0] ?? "");
  const [langkah, setLangkah] = useState<1 | 2 | 3>(1);
  const [tahunAsal, setTahunAsal] = useState(awalAsal);
  const [tahunTujuan, setTahunTujuan] = useState(saranTahunBerikutnya(awalAsal));
  const [aktifkan, setAktifkan] = useState(true);
  const [pemetaan, setPemetaan] = useState<PetaKelas[]>([]);
  const [bukaDaftar, setBukaDaftar] = useState<string | null>(null);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const tahunLulusBawaan = useMemo(() => {
    const m = tahunTujuan.match(/^(\d{4})/);
    return m ? m[1] : String(new Date().getFullYear());
  }, [tahunTujuan]);

  // Kumpulkan id_akun yang sudah terdaftar di tahun ajaran tujuan
  const sudahDiTahunTujuan = useMemo(() => {
    const klsTujuan = new Set(isi.kelas.filter((k) => k.tahun_ajaran === tahunTujuan.trim()).map((k) => k.id_kelas));
    return new Set(isi.siswa.filter((s) => klsTujuan.has(s.id_kelas)).map((s) => s.id_akun));
  }, [isi.kelas, isi.siswa, tahunTujuan]);

  function lanjutKeLangkah2() {
    setGalat("");
    const ta = tahunTujuan.trim();
    if (!tahunAsal || !ta) return setGalat("Tahun ajaran asal dan tujuan wajib diisi.");
    if (ta === tahunAsal) return setGalat("Tahun ajaran tujuan harus berbeda dari tahun ajaran asal.");

    const kelasAsal = isi.kelas.filter((k) => k.tahun_ajaran === tahunAsal);
    if (!kelasAsal.length) return setGalat(`Tidak ada kelas pada tahun ajaran ${tahunAsal}.`);

    const awal: PetaKelas[] = kelasAsal.map((k) => {
      const s = saranKelasTujuan(k.nama_kelas, k.tingkat ?? "");
      const siswaAktif = isi.siswa
        .filter((x) => x.id_kelas === k.id_kelas && (x.status_akun || "aktif") === "aktif" && !sudahDiTahunTujuan.has(x.id_akun))
        .map((x) => x.id_akun);
      return {
        id_kelas_asal: k.id_kelas,
        nama_kelas_asal: k.nama_kelas,
        tingkat_asal: k.tingkat ?? "",
        aksi: siswaAktif.length ? s.aksi : "lewati",
        nama_kelas_tujuan: s.nama,
        tingkat_tujuan: s.tingkat,
        tahun_lulus: tahunLulusBawaan,
        terpilih: new Set(siswaAktif),
      };
    });
    setPemetaan(awal);
    setBukaDaftar(awal[0]?.id_kelas_asal ?? null);
    setLangkah(2);
  }

  function lanjutKeLangkah3() {
    setGalat("");
    for (const p of pemetaan) {
      if (p.aksi === "naik" && p.terpilih.size > 0 && (!p.nama_kelas_tujuan.trim() || !p.tingkat_tujuan.trim())) {
        return setGalat(`Nama kelas dan tingkat tujuan wajib diisi untuk ${p.nama_kelas_asal}.`);
      }
    }
    setLangkah(3);
  }

  const ringkasan = useMemo(() => {
    let dinaikkan = 0;
    let diluluskan = 0;
    let kelasTujuan = 0;
    for (const p of pemetaan) {
      if (p.aksi === "naik" && p.terpilih.size > 0) {
        dinaikkan += p.terpilih.size;
        kelasTujuan++;
      } else if (p.aksi === "lulus" && p.terpilih.size > 0) {
        diluluskan += p.terpilih.size;
      }
    }
    return { dinaikkan, diluluskan, kelasTujuan };
  }, [pemetaan]);

  async function jalankan() {
    setSibuk(true);
    setGalat("");
    try {
      const res = await panggil<{
        dinaikkan: number;
        diluluskan: number;
        dilewatiDuplikat: number;
        kelasDibuat: number;
        tahunAktifDiperbarui: boolean;
      }>("admin/tahun-ajaran", {
        tahun_ajaran_tujuan: tahunTujuan.trim(),
        aktifkan_tahun_ajaran: aktifkan,
        pemetaan: pemetaan.map((p) => ({
          id_kelas_asal: p.id_kelas_asal,
          aksi: p.aksi,
          nama_kelas_tujuan: p.nama_kelas_tujuan,
          tingkat_tujuan: p.tingkat_tujuan,
          tahun_lulus: p.tahun_lulus,
          id_akun_terpilih: [...p.terpilih],
        })),
      });
      const bagian: string[] = [];
      if (res.dinaikkan) bagian.push(`${res.dinaikkan} siswa dinaikkan`);
      if (res.diluluskan) bagian.push(`${res.diluluskan} siswa diluluskan`);
      if (res.dilewatiDuplikat) bagian.push(`${res.dilewatiDuplikat} duplikat dilewati`);
      if (res.tahunAktifDiperbarui) bagian.push(`tahun ajaran aktif: ${tahunTujuan.trim()}`);
      await onSelesai(tahunTujuan.trim(), aktifkan, bagian.join(", ") || "Tahun ajaran diperbarui.");
    } catch (err) {
      setGalat((err as Error).message);
    }
    setSibuk(false);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Manajemen Tahun Ajaran"
      className="naik fixed inset-0 z-40 grid place-items-end bg-tinta/40 backdrop-blur-[2px] md:place-items-center"
      onClick={(e) => e.target === e.currentTarget && onTutup()}
    >
      <div className="lembar max-h-[90svh] w-full overflow-y-auto pt-5 pr-5 pb-7 md:w-[44rem] md:rounded-md md:border-[1.5px] md:border-tinta md:p-8 md:pl-12">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="judul-kecil text-[26px]">Manajemen Tahun Ajaran</h2>
            <p className="text-[14px] text-lirih">
              Langkah {langkah} dari 3 —{" "}
              {langkah === 1 ? "Pilih Tahun Ajaran" : langkah === 2 ? "Pemetaan & Seleksi Siswa" : "Konfirmasi & Aktivasi"}
            </p>
          </div>
          <button type="button" onClick={onTutup} className="-mt-2 -mr-2 grid size-11 place-items-center rounded-md hover:bg-isian" aria-label="Tutup">
            <Ikon nama="tutup" />
          </button>
        </div>

        <div className="mb-6 grid grid-cols-3 gap-2 text-center text-[13px] font-semibold">
          {[
            { n: 1, label: "1. Tahun Ajaran" },
            { n: 2, label: "2. Pemetaan Siswa" },
            { n: 3, label: "3. Konfirmasi" },
          ].map((s) => (
            <div key={s.n} className={`rounded border px-2 py-1.5 ${langkah === s.n ? "border-tinta bg-tinta text-kertas" : langkah > s.n ? "border-tinta bg-isian" : "border-garis text-lirih"}`}>
              {s.label}
            </div>
          ))}
        </div>

        {langkah === 1 && (
          <div className="space-y-4">
            <div className="rounded-md border border-garis bg-isian/40 px-4 py-3 text-[14px]">
              Tahun ajaran aktif saat ini: <b>{isi.tahunAjaranAktif || "Belum diatur"}</b>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block text-[15px] font-semibold">
                Tahun ajaran asal
                <select
                  className="isian mt-1 font-normal"
                  value={tahunAsal}
                  onChange={(e) => {
                    setTahunAsal(e.target.value);
                    setTahunTujuan(saranTahunBerikutnya(e.target.value));
                  }}
                >
                  {tahunList.map((ta) => (
                    <option key={ta} value={ta}>{ta}</option>
                  ))}
                </select>
              </label>
              <label className="block text-[15px] font-semibold">
                Tahun ajaran tujuan
                <input
                  className="isian mt-1 font-normal"
                  value={tahunTujuan}
                  onChange={(e) => setTahunTujuan(e.target.value)}
                  placeholder="mis. 2027/2028"
                />
              </label>
            </div>
            <label className="flex items-center gap-2.5 pt-1 text-[14px] font-semibold">
              <input type="checkbox" className="size-4 accent-tinta" checked={aktifkan} onChange={(e) => setAktifkan(e.target.checked)} />
              Aktifkan tahun ajaran {tahunTujuan || "tujuan"} setelah proses selesai
            </label>
          </div>
        )}

        {langkah === 2 && (
          <div className="space-y-3">
            {pemetaan.map((p, idx) => {
              const siswaKelas = isi.siswa
                .filter((s) => s.id_kelas === p.id_kelas_asal && (s.status_akun || "aktif") === "aktif")
                .sort((a, b) => Number(a.no_absen) - Number(b.no_absen));
              const terbuka = bukaDaftar === p.id_kelas_asal;
              const update = (patch: Partial<PetaKelas>) =>
                setPemetaan((prev) => prev.map((x, i) => (i === idx ? { ...x, ...patch } : x)));

              return (
                <div key={p.id_kelas_asal} className="rounded-md border-[1.5px] border-tinta p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{p.nama_kelas_asal} <span className="text-[14px] font-normal text-lirih">({siswaKelas.length} siswa aktif)</span></p>
                      <p className="text-[13px] text-lirih">{p.terpilih.size} siswa dipilih</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        className="isian !min-h-10 !w-auto py-1 text-[14px]"
                        value={p.aksi}
                        onChange={(e) => update({ aksi: e.target.value as AksiKelas })}
                      >
                        <option value="naik">Naik ke kelas tujuan</option>
                        <option value="lulus">Luluskan angkatan</option>
                        <option value="lewati">Lewati kelas ini</option>
                      </select>
                      {p.aksi !== "lewati" && siswaKelas.length > 0 && (
                        <button type="button" className="tombol !min-h-10 text-[14px]" onClick={() => setBukaDaftar(terbuka ? null : p.id_kelas_asal)}>
                          {terbuka ? "Tutup daftar" : "Pilih siswa"}
                        </button>
                      )}
                    </div>
                  </div>

                  {p.aksi === "naik" && (
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      <label className="text-[14px] font-semibold">
                        Kelas tujuan ({tahunTujuan})
                        <input
                          className="isian mt-1 !min-h-10 py-1 font-normal"
                          value={p.nama_kelas_tujuan}
                          onChange={(e) => update({ nama_kelas_tujuan: e.target.value })}
                          placeholder="mis. XII-1"
                        />
                      </label>
                      <label className="text-[14px] font-semibold">
                        Tingkat tujuan
                        <input
                          className="isian mt-1 !min-h-10 py-1 font-normal"
                          value={p.tingkat_tujuan}
                          onChange={(e) => update({ tingkat_tujuan: e.target.value })}
                          placeholder="mis. XII"
                        />
                      </label>
                    </div>
                  )}

                  {p.aksi === "lulus" && (
                    <div className="mt-3 max-w-44">
                      <label className="text-[14px] font-semibold">
                        Tahun lulus
                        <input
                          className="isian mt-1 !min-h-10 py-1 font-normal"
                          value={p.tahun_lulus}
                          onChange={(e) => update({ tahun_lulus: e.target.value })}
                        />
                      </label>
                    </div>
                  )}

                  {terbuka && p.aksi !== "lewati" && (
                    <div className="mt-3 border-t border-garis pt-3">
                      <div className="mb-2 flex items-center justify-between text-[13px]">
                        <span className="font-semibold">Checklist siswa</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            className="tombol !min-h-8 !px-2.5 text-[12px]"
                            onClick={() => update({ terpilih: new Set(siswaKelas.filter((s) => !sudahDiTahunTujuan.has(s.id_akun)).map((s) => s.id_akun)) })}
                          >
                            Pilih semua
                          </button>
                          <button type="button" className="tombol !min-h-8 !px-2.5 text-[12px]" onClick={() => update({ terpilih: new Set() })}>
                            Kosongkan
                          </button>
                        </div>
                      </div>
                      <div className="max-h-44 space-y-1 overflow-y-auto pr-1 text-[14px]">
                        {siswaKelas.map((s) => {
                          const duplikat = p.aksi === "naik" && sudahDiTahunTujuan.has(s.id_akun);
                          return (
                            <label key={s.id_akun} className={`flex items-center gap-2 rounded px-2 py-1 hover:bg-isian ${duplikat ? "opacity-60" : ""}`}>
                              <input
                                type="checkbox"
                                className="size-4 accent-tinta"
                                disabled={duplikat}
                                checked={!duplikat && p.terpilih.has(s.id_akun)}
                                onChange={(e) => {
                                  const next = new Set(p.terpilih);
                                  if (e.target.checked) next.add(s.id_akun);
                                  else next.delete(s.id_akun);
                                  update({ terpilih: next });
                                }}
                              />
                              <span className="w-7 tabular-nums text-lirih">{s.no_absen}.</span>
                              <span className="flex-1 font-medium">{s.nama}</span>
                              <span className="text-[13px] text-lirih">{s.nis || "—"}</span>
                              {duplikat && <span className="rounded bg-stabilo px-1.5 text-[12px] font-semibold">Sudah di {tahunTujuan}</span>}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {langkah === 3 && (
          <div className="space-y-4">
            <div className="rounded-md border-[1.5px] border-tinta bg-isian/40 p-4 space-y-2 text-[15px]">
              <p><b>Tahun ajaran asal:</b> {tahunAsal}</p>
              <p><b>Tahun ajaran tujuan:</b> {tahunTujuan}</p>
              <p><b>Aktivasi tahun ajaran baru:</b> {aktifkan ? `Ya (diubah ke ${tahunTujuan})` : "Tidak"}</p>
              <hr className="border-garis" />
              <p><b>Total siswa dinaikkan:</b> {ringkasan.dinaikkan} siswa (ke {ringkasan.kelasTujuan} kelas tujuan)</p>
              <p><b>Total siswa diluluskan:</b> {ringkasan.diluluskan} siswa (status alumni read-only)</p>
            </div>
            <ul className="space-y-1 text-[14px] text-lirih">
              {pemetaan.filter((p) => p.aksi !== "lewati" && p.terpilih.size > 0).map((p) => (
                <li key={p.id_kelas_asal}>
                  • {p.nama_kelas_asal}: {p.terpilih.size} siswa →{" "}
                  {p.aksi === "naik" ? `${p.nama_kelas_tujuan} (${tahunTujuan})` : `Lulus (${p.tahun_lulus})`}
                </li>
              ))}
            </ul>
          </div>
        )}

        {galat && <p role="alert" className="mt-4 bg-stabilo px-4 py-2 font-semibold">{galat}</p>}

        <div className="mt-6 flex items-center justify-between gap-4 border-t border-garis pt-4">
          <div>
            {langkah > 1 && (
              <button type="button" className="tombol" disabled={sibuk} onClick={() => (setGalat(""), setLangkah((langkah - 1) as 1 | 2))}>
                Kembali
              </button>
            )}
          </div>
          <div className="flex items-center gap-4">
            <button type="button" className="tombol" disabled={sibuk} onClick={onTutup}>Batal</button>
            {langkah === 1 && (
              <button type="button" className="tombol !bg-tinta !text-kertas hover:opacity-90" onClick={lanjutKeLangkah2}>
                Lanjut ke Pemetaan
              </button>
            )}
            {langkah === 2 && (
              <button type="button" className="tombol !bg-tinta !text-kertas hover:opacity-90" onClick={lanjutKeLangkah3}>
                Tinjau Ringkasan
              </button>
            )}
            {langkah === 3 && (
              <button type="button" className="tombol !bg-tinta !text-kertas hover:opacity-90" disabled={sibuk || (!ringkasan.dinaikkan && !ringkasan.diluluskan)} onClick={jalankan}>
                {sibuk ? "Memproses…" : "Konfirmasi & Jalankan"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
