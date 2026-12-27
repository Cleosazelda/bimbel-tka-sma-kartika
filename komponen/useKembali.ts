import { useEffect, useRef } from "react";

/** Tombol kembali di HP menutup satu lapis layar, bukan keluar dari web. `tutup` mengembalikan false jika layar belum boleh ditutup. */
export function useKembali(tingkat: number, tutup: () => boolean | void) {
  const catatan = useRef(0); // lapis yang sudah tercatat di riwayat browser
  const abaikan = useRef(false);
  const kini = useRef({ tutup, tingkat });
  useEffect(() => void (kini.current = { tutup, tingkat }));
  useEffect(() => {
    if (window.top !== window) return;
    const kembali = () => {
      if (abaikan.current) return void (abaikan.current = false);
      if (!catatan.current) return;
      catatan.current--;
      if (kini.current.tutup() === false) {
        history.pushState(null, "");
        catatan.current++;
      }
    };
    addEventListener("popstate", kembali);
    return () => removeEventListener("popstate", kembali);
  }, []);
  useEffect(() => {
    if (window.top !== window) return;
    while (catatan.current < tingkat) {
      history.pushState(null, "");
      catatan.current++;
    }
    if (catatan.current > tingkat) {
      abaikan.current = true;
      history.go(tingkat - catatan.current);
      catatan.current = tingkat;
    }
  }, [tingkat]);
}
