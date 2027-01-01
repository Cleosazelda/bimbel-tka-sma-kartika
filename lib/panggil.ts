// Semua layar memanggil server lewat berkas ini.
export class Galat extends Error {
  constructor(pesan: string, public kode: number, public data: Record<string, unknown> = {}) {
    super(pesan);
  }
}

export async function panggil<T>(alamat: string, isi?: unknown, method = "POST"): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api/${alamat}`, isi === undefined ? {} : { method, headers: { "content-type": "application/json" }, body: JSON.stringify(isi) });
  } catch {
    throw new Galat("Internetnya terputus. Coba lagi setelah tersambung.", 0);
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Galat(data.pesan ?? "Server sedang bermasalah. Coba lagi sebentar.", r.status, data);
  return data as T;
}
