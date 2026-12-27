// Mengubah tautan yang ditempel admin menjadi alamat yang bisa tampil di dalam aplikasi.
export type Tautan = { jenis: "drive" | "youtube" | "canva" | "lain"; tampil: string };

export function siapkanTautan(alamat: string): Tautan | null {
  let u: URL;
  try {
    u = new URL(alamat.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const situs = u.hostname.replace(/^(www|m)\./, "");
  if (situs === "youtu.be" || situs === "youtube.com") {
    const id = situs === "youtu.be" ? u.pathname.slice(1) : (u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1]);
    return id ? { jenis: "youtube", tampil: `https://www.youtube.com/embed/${id}` } : null;
  }
  if (situs === "drive.google.com") {
    const id = u.pathname.match(/\/file\/d\/([\w-]+)/)?.[1] ?? u.searchParams.get("id");
    return id ? { jenis: "drive", tampil: `https://drive.google.com/file/d/${id}/preview` } : null;
  }
  if (situs === "docs.google.com") {
    const d = u.pathname.match(/^\/(document|presentation)\/d\/([\w-]+)/);
    return d ? { jenis: "drive", tampil: `https://docs.google.com/${d[1]}/d/${d[2]}/${d[1] === "document" ? "preview" : "embed"}` } : null;
  }
  if (situs === "canva.com") {
    const c = u.pathname.match(/^\/design\/[\w-]+(\/[\w-]+)?\/(view|watch)/);
    return c ? { jenis: "canva", tampil: `https://www.canva.com${c[0]}?embed` } : { jenis: "lain", tampil: u.href };
  }
  return { jenis: "lain", tampil: u.href }; // situs lain dibuka di tab baru
}

/** Tautan gambar dari Google Drive diubah supaya bisa tampil langsung di soal. */
export function siapkanGambar(alamat: string) {
  const id = alamat.match(/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1] ?? alamat.match(/drive\.google\.com\/.*[?&]id=([\w-]+)/)?.[1];
  return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w1200` : /^https:\/\//.test(alamat) ? alamat : "";
}
