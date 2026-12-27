// Uji sambungan. Buka /api/cek di browser setelah keempat nilai rahasia diisi.
import { connection } from "next/server";
import { baca, MODE_CONTOH } from "@/lib/sheets";

export async function GET() {
  await connection();
  if (MODE_CONTOH) return Response.json({ terhubung: false, pesan: "Mode contoh. SHEET_ID belum diisi." });
  try {
    const [mapel, topik, soal] = await baca("MAPEL", "TOPIK", "SOAL");
    if (soal[0] && !("bentuk" in soal[0])) throw new Error("Lembar SOAL belum punya kolom bentuk. Pakai template terbaru.");
    return Response.json({ terhubung: true, mapel: mapel.map((m) => m.nama_mapel), topik: topik.length, soal: soal.length });
  } catch (e) {
    return Response.json({ terhubung: false, pesan: (e as Error).message }, { status: 500 });
  }
}
