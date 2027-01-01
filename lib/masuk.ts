// Kata sandi, tanda masuk, dan token sesi soal.
import "server-only";
import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export type Pengguna = { id_akun: string; peran: string; no_absen: number; status_akun?: string };

export function hashSandi(sandi: string) {
  const garam = randomBytes(16).toString("hex");
  return `${garam}:${scryptSync(sandi, garam, 32).toString("hex")}`;
}
const KATA = ["mangga", "pensil", "jendela", "sepeda", "kancing", "payung", "bantal", "gelas", "kertas", "sendok", "kursi", "topi"];
export const sandiBaru = () => KATA[randomInt(KATA.length)] + randomInt(1000, 10000);
export function sandiCocok(sandi: string, simpanan: string) {
  const [garam, hash] = simpanan.split(":");
  if (!garam || !hash) return false;
  const a = Buffer.from(hash, "hex");
  const b = scryptSync(sandi, garam, 32);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Tanpa spreadsheet (mode contoh) boleh tanpa rahasia. Dengan spreadsheet, SESSION_SECRET wajib ada.
const rahasia = process.env.SESSION_SECRET || (process.env.SHEET_ID ? "" : "mode-contoh");
const tanda = (isi: string) => createHmac("sha256", rahasia).update(isi).digest("base64url");
/** Data ditandatangani server, jadi siswa tidak bisa mengubahnya. */
export function buatToken(data: object, jam: number) {
  if (!rahasia) throw new Error("SESSION_SECRET belum diisi");
  const isi = Buffer.from(JSON.stringify({ ...data, habis: Date.now() + jam * 3_600_000 })).toString("base64url");
  return `${isi}.${tanda(isi)}`;
}
export function bacaToken<T>(token = ""): T | null {
  const [isi, ttd = ""] = token.split(".");
  if (!rahasia) return null;
  const a = Buffer.from(ttd);
  const b = Buffer.from(tanda(isi));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const data = JSON.parse(Buffer.from(isi, "base64url").toString());
  return data.habis > Date.now() ? data : null;
}

export async function simpanMasuk(p: Pengguna) {
  (await cookies()).set("masuk", buatToken(p, 24 * 30), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 30, path: "/",
  });
}
export const hapusMasuk = async () => void (await cookies()).delete("masuk");
/** Dipakai di awal setiap alamat API. Mengembalikan null jika belum masuk atau perannya salah. */
export async function pengguna(...peran: string[]) {
  const p = bacaToken<Pengguna>((await cookies()).get("masuk")?.value);
  return p && (!peran.length || peran.includes(p.peran)) ? p : null;
}
export const tolak = (pesan: string, kode = 400) => Response.json({ pesan }, { status: kode });
