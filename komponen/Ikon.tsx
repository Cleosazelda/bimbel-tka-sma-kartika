const GARIS = {
  kanan: "M5 12h14M13 6l6 6-6 6",
  kiri: "M19 12H5M11 6l-6 6 6 6",
  tutup: "M6 6l12 12M18 6L6 18",
  cek: "M5 13l5 5L19 7",
  silang: "M7 7l10 10M17 7L7 17",
  gembok: "M7 11V8a5 5 0 0110 0v3M5 11h14v9H5z",
  buku: "M12 6c-2-1.6-5-2-8-2v14c3 0 6 .4 8 2 2-1.6 5-2 8-2V4c-3 0-6 .4-8 2zm0 0v14",
  putar: "M8 5l11 7-11 7z",
  tulis: "M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3",
  keluar: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
  siang: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
  malam: "M19 14.5A8 8 0 019.5 5 8 8 0 1019 14.5z",
  luar: "M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9",
  tambah: "M12 5v14M5 12h14",
  profil: "M12 12a4 4 0 100-8 4 4 0 000 8zM5 20a7 7 0 0114 0",
  api: "M12 2c.5 3.5-2 5.5-2 8 0 1.5 1 2.5 2 2.5s2-1 2-2.5c0-.9-.3-1.8-.8-2.6 2.3 1.4 3.8 3.9 3.8 6.6a5 5 0 01-10 0c0-3.2 2-6.2 5-12z",
} as const;
export type NamaIkon = keyof typeof GARIS;

export default function Ikon({ nama, ukuran = 22, className }: { nama: NamaIkon; ukuran?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={ukuran} height={ukuran} className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={GARIS[nama]} />
    </svg>
  );
}
