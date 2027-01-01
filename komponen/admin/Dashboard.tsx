import { useCallback, useEffect, useState } from "react";
import { panggil } from "@/lib/panggil";
import { Kepala, LEMBAR } from "./Admin";

type DataDashboard = {
  tahunAjaranAktif: string;
  tahunAjaranList: string[];
  kelasList: { id_kelas: string; nama_kelas: string; tahun_ajaran: string }[];
  jumlahSiswaAktif: number;
  jumlahTotalSiswa: number;
  rataRataKeseluruhan: number | null;
  rataRataPerTopik: { id_topik: string; nama_topik: string; id_mapel: string; tingkat?: string; rata_rata: number | null; jumlah_sesi: number }[];
  perluBantuan: { id_akun: string; nama: string; nis: string; nama_kelas: string; id_topik: string; nama_topik: string; percobaan: number; nilai_terakhir: number | null }[];
};

export default function Dashboard({ setPesan }: { setPesan: (p: string) => void }) {
  const [data, setData] = useState<DataDashboard | null>(null);
  const [tahunAjaran, setTahunAjaran] = useState("");
  const [idKelas, setIdKelas] = useState("");

  const muat = useCallback(async () => {
    try {
      const q = new URLSearchParams();
      if (tahunAjaran) q.set("tahun_ajaran", tahunAjaran);
      if (idKelas) q.set("id_kelas", idKelas);
      const res = await panggil<DataDashboard>(`admin/dashboard?${q.toString()}`);
      setData(res);
    } catch (e) {
      setPesan((e as Error).message);
    }
  }, [tahunAjaran, idKelas, setPesan]);

  useEffect(() => {
    void muat();
  }, [muat]);

  const kelasFilter = data?.kelasList.filter((k) => !tahunAjaran || tahunAjaran === "semua" || k.tahun_ajaran === tahunAjaran) ?? [];

  return (
    <section className={LEMBAR}>
      <Kepala judul="Dashboard">
        <div className="mt-5 flex flex-wrap gap-3">
          <label className="text-[15px] font-semibold">
            Tahun ajaran
            <select
              className="isian mt-1 min-w-40 font-normal"
              value={tahunAjaran}
              onChange={(e) => (setTahunAjaran(e.target.value), setIdKelas(""))}
            >
              <option value="">Aktif ({data?.tahunAjaranAktif || "—"})</option>
              <option value="semua">Semua tahun ajaran</option>
              {data?.tahunAjaranList.map((ta) => (
                <option key={ta} value={ta}>{ta}</option>
              ))}
            </select>
          </label>
          <label className="text-[15px] font-semibold">
            Kelas
            <select className="isian mt-1 min-w-40 font-normal" value={idKelas} onChange={(e) => setIdKelas(e.target.value)}>
              <option value="">Semua kelas</option>
              {kelasFilter.map((k) => (
                <option key={k.id_kelas} value={k.id_kelas}>{k.nama_kelas} ({k.tahun_ajaran})</option>
              ))}
            </select>
          </label>
        </div>
      </Kepala>

      {!data ? (
        <p>Memuat ringkasan…</p>
      ) : (
        <div className="space-y-8">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-md border-[1.5px] border-tinta p-4">
              <p className="text-[14px] font-semibold text-lirih">Siswa Aktif</p>
              <p className="judul mt-1 text-[38px] tabular-nums">{data.jumlahSiswaAktif}</p>
              <p className="text-[14px] text-lirih">dari {data.jumlahTotalSiswa} siswa terdaftar</p>
            </div>
            <div className="rounded-md border-[1.5px] border-tinta p-4">
              <p className="text-[14px] font-semibold text-lirih">Rata-rata Pre-test</p>
              <p className="judul mt-1 text-[38px] tabular-nums">{data.rataRataKeseluruhan ?? "—"}</p>
              <p className="text-[14px] text-lirih">skala 0 – 100</p>
            </div>
            <div className={`rounded-md border-[1.5px] border-tinta p-4 ${data.perluBantuan.length ? "bg-stabilo" : ""}`}>
              <p className="text-[14px] font-semibold text-lirih">Perlu Bantuan</p>
              <p className="judul mt-1 text-[38px] tabular-nums">{data.perluBantuan.length}</p>
              <p className="text-[14px] text-lirih">kasus belum lulus ≥ batas percobaan</p>
            </div>
          </div>

          <div>
            <h2 className="judul-kecil mb-3 text-[22px]">Rata-rata Nilai per Topik</h2>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b-[1.5px] border-tinta text-[15px]">
                  <th className="py-2 font-semibold">Mapel</th>
                  <th className="font-semibold">Tingkat</th>
                  <th className="font-semibold">Topik</th>
                  <th className="text-right font-semibold">Sesi</th>
                  <th className="text-right font-semibold">Rata-rata</th>
                </tr>
              </thead>
              <tbody>
                {data.rataRataPerTopik.map((t) => (
                  <tr key={t.id_topik} className="border-b border-garis">
                    <td className="py-2.5 pr-3 font-semibold">{t.id_mapel}</td>
                    <td className="pr-3">{t.tingkat ? `Kelas ${t.tingkat}` : "—"}</td>
                    <td className="pr-3">{t.nama_topik}</td>
                    <td className="pr-3 text-right tabular-nums text-lirih">{t.jumlah_sesi}</td>
                    <td className="text-right font-semibold tabular-nums">{t.rata_rata ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h2 className="judul-kecil mb-3 text-[22px]">Siswa Berstatus Perlu Bantuan</h2>
            {!data.perluBantuan.length ? (
              <p className="text-lirih">Tidak ada siswa yang berstatus Perlu bantuan pada filter ini.</p>
            ) : (
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b-[1.5px] border-tinta text-[15px]">
                    <th className="py-2 font-semibold">Nama</th>
                    <th className="font-semibold">NIS</th>
                    <th className="font-semibold">Kelas</th>
                    <th className="font-semibold">Topik</th>
                    <th className="text-right font-semibold">Percobaan</th>
                    <th className="text-right font-semibold">Nilai Terakhir</th>
                  </tr>
                </thead>
                <tbody>
                  {data.perluBantuan.map((s) => (
                    <tr key={`${s.id_akun}-${s.id_topik}`} className="border-b border-garis">
                      <td className="py-2.5 pr-3 font-semibold">{s.nama}</td>
                      <td className="pr-3 tabular-nums">{s.nis || "—"}</td>
                      <td className="pr-3">{s.nama_kelas}</td>
                      <td className="pr-3">{s.nama_topik}</td>
                      <td className="pr-3 text-right tabular-nums">{s.percobaan}×</td>
                      <td className="text-right font-semibold tabular-nums">{s.nilai_terakhir ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
