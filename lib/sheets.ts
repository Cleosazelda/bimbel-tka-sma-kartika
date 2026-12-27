// Satu-satunya berkas yang berbicara dengan Google Sheets.
import "server-only";
import { auth, sheets } from "@googleapis/sheets";
import contoh from "@/data/contoh.json";

export type Baris = Record<string, string>;

// Selama SHEET_ID kosong, web memakai data contoh di memori. Berguna untuk mencoba, tetapi tidak tersimpan.
export const MODE_CONTOH = !process.env.SHEET_ID;
const memori = MODE_CONTOH ? (structuredClone(contoh) as Record<string, (string | number)[][]>) : null;

const klien = sheets({
  version: "v4",
  auth: new auth.JWT({
    email: process.env.GOOGLE_CLIENT_EMAIL,
    // Di Vercel, baris baru pada kunci tersimpan sebagai \n dan tanda kutipnya ikut tertempel
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/^"|"$/g, "").replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  }),
});
const spreadsheetId = process.env.SHEET_ID;

// Lembar yang jarang berubah disimpan 60 detik supaya tidak membaca Sheets terus-menerus.
const SIMPAN = ["PENGATURAN", "KELAS", "AKUN", "MAPEL", "TOPIK", "SUBMATERI", "SOAL"];
const simpanan = new Map<string, { sampai: number; isi: Baris[]; kolom: string[] }>();

// Google menolak sementara jika terlalu ramai (kode 429). Coba lagi maksimal 3 kali.
async function ulangi<T>(kerja: () => Promise<T>, sisa = 3): Promise<T> {
  try {
    return await kerja();
  } catch (e) {
    const kode = Number((e as { status?: number; code?: number }).status ?? (e as { code?: number }).code);
    if (sisa === 0 || ![429, 500, 503].includes(kode)) throw e;
    await new Promise((r) => setTimeout(r, (4 - sisa) * 1000 + Math.random() * 1000));
    return ulangi(kerja, sisa - 1);
  }
}

/** Membaca beberapa lembar sekaligus. Baris pertama setiap lembar adalah nama kolom. */
export async function baca(...lembar: string[]): Promise<Baris[][]> {
  const sekarang = Date.now();
  const perlu = lembar.filter((n) => (simpanan.get(n)?.sampai ?? 0) < sekarang);
  const baru = new Map<string, Baris[]>();
  if (perlu.length) {
    const isiLembar = memori
      ? perlu.map((n) => memori[n])
      : (
          await ulangi(() =>
            klien.spreadsheets.values.batchGet({ spreadsheetId, ranges: perlu, valueRenderOption: "UNFORMATTED_VALUE" }),
          )
        ).data.valueRanges!.map((r) => r.values);
    perlu.forEach((nama, i) => {
      const [kolom = [], ...sisa] = (isiLembar[i] ?? []) as unknown[][];
      const isi = sisa
        .filter((b) => b.some((sel) => sel !== "" && sel != null))
        .map((b) => Object.fromEntries(kolom.map((k, j) => [String(k), String(b[j] ?? "")])));
      baru.set(nama, isi);
      simpanan.set(nama, { sampai: SIMPAN.includes(nama) ? sekarang + 60_000 : 0, isi, kolom: kolom.map(String) });
    });
  }
  return lembar.map((n) => baru.get(n) ?? simpanan.get(n)!.isi);
}

/** Menambah baris di bawah data terakhir. Urutan kolom mengikuti baris pertama lembar. */
export async function tambah(lembar: string, isi: Record<string, string | number>[]) {
  if (!isi.length) return;
  if (!simpanan.has(lembar)) await baca(lembar);
  const values = susun(lembar, simpanan.get(lembar)!.kolom, isi);
  if (memori) memori[lembar].push(...values);
  else
    await ulangi(() =>
      klien.spreadsheets.values.append({
        spreadsheetId,
        range: `${lembar}!A1`,
        valueInputOption: "RAW", // teks seperti "=1+2" tetap menjadi teks
        insertDataOption: "INSERT_ROWS",
        requestBody: { values },
      }),
    );
  simpanan.delete(lembar);
}

function susun(lembar: string, kolom: string[], isi: Record<string, string | number>[]) {
  const hilang = Object.keys(isi[0]).filter((k) => !kolom.includes(k));
  if (hilang.length) throw new Error(`Lembar ${lembar} belum punya kolom ${hilang.join(", ")}. Pakai template terbaru.`);
  return isi.map((b) => kolom.map((k) => b[k] ?? ""));
}

/** Mengubah beberapa kolom pada satu baris, dicari lewat id di kolom pertama. */
export async function ubah(lembar: string, id: string, isi: Record<string, string | number>) {
  const semua: unknown[][] = memori
    ? memori[lembar]
    : ((
        await ulangi(() =>
          klien.spreadsheets.values.get({ spreadsheetId, range: lembar, valueRenderOption: "UNFORMATTED_VALUE" }),
        )
      ).data.values ?? []);
  const kolom = (semua[0] ?? []).map(String);
  const n = semua.findIndex((b, i) => i > 0 && String(b[0]) === id);
  if (n < 0) throw new Error(`${lembar}: ${id} tidak ditemukan`);
  const lama = Object.fromEntries(kolom.map((k, j) => [k, (semua[n][j] ?? "") as string | number]));
  susun(lembar, kolom, [isi]);
  const [baris] = susun(lembar, kolom, [{ ...lama, ...isi }]);
  if (memori) memori[lembar][n] = baris;
  else
    await ulangi(() =>
      klien.spreadsheets.values.update({
        spreadsheetId,
        range: `${lembar}!A${n + 1}`,
        valueInputOption: "RAW",
        requestBody: { values: [baris] },
      }),
    );
  simpanan.delete(lembar);
}
