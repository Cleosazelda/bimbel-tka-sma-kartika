"use client";
// Teks soal dengan penulisan sederhana: x^2, **tebal**, *miring*, __garis bawah__, dan rumus $\frac{1}{2}$.
import { Fragment, useEffect, useState, type ReactNode } from "react";

let katex: typeof import("katex").default | null = null;

function Rumus({ isi }: { isi: string }) {
  const [siap, setSiap] = useState(!!katex);
  useEffect(() => {
    if (!katex) import("katex").then((m) => ((katex = m.default), setSiap(true)));
  }, []);
  if (!siap || !katex) return <span>{isi}</span>;
  return <span dangerouslySetInnerHTML={{ __html: katex.renderToString(isi, { output: "mathml", throwOnError: false }) }} />;
}

const POLA = /\$([^$]+)\$|\*\*(.+?)\*\*|__(.+?)__|\*(\S(?:[^*]*\S)?)\*|\^\{([^}]+)\}|\^(−?-?[\w]+)/g;

export default function Teks({ isi }: { isi: string }) {
  const hasil: ReactNode[] = [];
  let akhir = 0;
  for (const m of isi.matchAll(POLA)) {
    if (m.index > akhir) hasil.push(isi.slice(akhir, m.index));
    const [semua, rumus, tebal, garis, miring, pangkat1, pangkat2] = m;
    hasil.push(
      <Fragment key={m.index}>
        {rumus ? <Rumus isi={rumus} /> : tebal ? <b><Teks isi={tebal} /></b> : garis ? <u><Teks isi={garis} /></u> : miring ? <i>{miring}</i> : <sup>{pangkat1 ?? pangkat2}</sup>}
      </Fragment>,
    );
    akhir = m.index + semua.length;
  }
  hasil.push(isi.slice(akhir));
  return <span className="whitespace-pre-line">{hasil}</span>;
}
