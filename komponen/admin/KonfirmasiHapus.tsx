import { useState } from "react";
import Ikon from "../Ikon";

type Props = {
  namaData: string;
  peringatan?: string;
  butuhKetik?: string;
  aksiAlternatif?: { label: string; onKlik: () => Promise<void> };
  onHapus: (konfirmasi: string) => Promise<void>;
  onTutup: () => void;
};

export default function KonfirmasiHapus({
  namaData,
  peringatan,
  butuhKetik,
  aksiAlternatif,
  onHapus,
  onTutup,
}: Props) {
  const [ketik, setKetik] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const cocok = !butuhKetik || ketik.trim().toUpperCase() === butuhKetik.toUpperCase();

  async function jalankan() {
    if (!cocok) return;
    setSibuk(true);
    setGalat("");
    try {
      await onHapus(ketik.trim());
    } catch (err) {
      setGalat((err as Error).message);
      setSibuk(false);
    }
  }

  async function jalankanAlternatif() {
    if (!aksiAlternatif) return;
    setSibuk(true);
    setGalat("");
    try {
      await aksiAlternatif.onKlik();
    } catch (err) {
      setGalat((err as Error).message);
      setSibuk(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Konfirmasi hapus ${namaData}`}
      className="naik fixed inset-0 z-50 grid place-items-end bg-tinta/50 backdrop-blur-[2px] md:place-items-center"
      onClick={(e) => !sibuk && e.target === e.currentTarget && onTutup()}
    >
      <div className="lembar w-full border-red-600 pt-5 pr-5 pb-7 md:w-[32rem] md:rounded-md md:border-[1.5px] md:p-8 md:pl-12 dark:border-red-400">
        <div className="mb-3 flex items-start justify-between gap-4">
          <h2 className="judul-kecil text-[24px] text-red-700 dark:text-red-300">Konfirmasi Hapus</h2>
          <button
            type="button"
            disabled={sibuk}
            onClick={onTutup}
            className="-mt-2 -mr-2 grid size-11 place-items-center rounded-md hover:bg-isian"
            aria-label="Tutup"
          >
            <Ikon nama="tutup" />
          </button>
        </div>

        <p className="text-[16px]">
          Apakah Anda yakin ingin menghapus <b>{namaData}</b>?
        </p>

        {peringatan && (
          <div className="mt-4 rounded-md border-[1.5px] border-red-600 bg-red-50/70 p-3.5 text-[14px] text-red-800 dark:border-red-400 dark:bg-red-950/30 dark:text-red-200">
            {peringatan}
          </div>
        )}

        {butuhKetik && (
          <label className="mt-4 block text-[14px] font-semibold">
            Ketik <code className="rounded bg-isian px-1.5 py-0.5 text-red-600 dark:text-red-400">{butuhKetik}</code> untuk melanjutkan
            <input
              className="isian mt-1.5 bg-kertas font-normal"
              value={ketik}
              onChange={(e) => setKetik(e.target.value)}
              placeholder={`Ketik "${butuhKetik}"`}
            />
          </label>
        )}

        {galat && <p role="alert" className="mt-4 bg-stabilo px-4 py-2 text-[14px] font-semibold">{galat}</p>}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            {aksiAlternatif && (
              <button type="button" className="tombol text-[14px]" disabled={sibuk} onClick={jalankanAlternatif}>
                {aksiAlternatif.label}
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button type="button" className="tombol" disabled={sibuk} onClick={onTutup}>
              Batal
            </button>
            <button
              type="button"
              className="tombol !border-red-600 !bg-red-600 !text-white hover:!bg-red-700 disabled:opacity-45 dark:!border-red-500 dark:!bg-red-600"
              disabled={sibuk || !cocok}
              onClick={jalankan}
            >
              {sibuk ? "Menghapus…" : "Ya, Hapus"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
