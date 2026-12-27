import type { ReactNode } from "react";

const GOSOK = "M4 14 L16 4 L7 24 L28 6 L10 34 L37 10 L18 39 L41 20 L28 41 L42 32";

/** Bulatan lembar jawab yang terisi seperti digosok pensil. */
export default function Bulat({ isi, terisi, kotak, className = "" }: { isi: ReactNode; terisi?: boolean; kotak?: boolean; className?: string }) {
  return (
    <span className={`bulat ${kotak ? "kotak" : ""} ${terisi ? "terisi" : ""} ${className}`} aria-hidden>
      {terisi && (
        <svg className="gosok" viewBox="0 0 44 44"><path d={GOSOK} /></svg>
      )}
      <span>{isi}</span>
    </span>
  );
}
