// Adegan 3D: setiap topik satu gunung yang tersusun dari bulatan lembar jawab.
// Ditulis langsung dengan WebGL2 tanpa pustaka 3D, supaya ringan dibuka di HP.

export type TopikGunung = {
  id: string;
  /** Bagian yang sudah dihitamkan, 0 sampai 1. */
  isi: number;
  /** 1 = tertutup kabut (terkunci), 0 = cerah. */
  kabut: number;
  /** 1 = memudar dan perlu ditebalkan. */
  pudar: number;
  /** Jumlah submateri di jalur menuju puncak. */
  pos: number;
  /** Ruas jalur yang diwarnai kuning: nomor submateri, atau pos untuk puncak. null berarti tidak ada. */
  langkah: number | null;
  /** Sampai mana jalur sudah dilewati. */
  lewat: number;
};
export type Sudut =
  | { mode: "awal"; gulir: number }
  | { mode: "peta"; topik: number }
  | { mode: "sub"; topik: number; sub: number }
  | { mode: "puncak"; topik: number }
  | { mode: "putih"; topik: number };
type V3 = [number, number, number];
type Warna = { kertas: V3; tinta: V3; kuning: V3 };

const JARAK = 27;
const R = 13;

// ---------- bentuk tanah ----------
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function derau(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [f, g] = [x - i, y - j];
  const [u, v] = [f * f * (3 - 2 * f), g * g * (3 - 2 * g)];
  const [a, b, c, d] = [hash(i, j), hash(i + 1, j), hash(i, j + 1), hash(i + 1, j + 1)];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const punggung = (x: number, y: number) => {
  let n = 0;
  let kuat = 0.55;
  for (let o = 0; o < 4; o++) {
    n += (1 - Math.abs(derau(x, y) * 2 - 1)) * kuat;
    [x, y] = [x * 2.03 + 5.2, y * 2.03 + 1.3];
    kuat *= 0.48;
  }
  return n;
};
export const pusat = (i: number): V3 => [i * JARAK, 0, i % 2 ? -8 : 0];
const puncakTinggi = (i: number) => 9.2 + hash(i, 3.3) * 1.4;

/** Tinggi tanah di sekitar gunung ke-i, dalam koordinat gunung itu sendiri. */
function tinggi(i: number, benih: number, x: number, z: number) {
  const s = benih * 17.3 + i * 9.1;
  // Koordinatnya dibengkokkan sedikit supaya punggung gunung tidak lurus
  const bx = x + 2.4 * (derau(x * 0.16 + s, z * 0.16) - 0.5);
  const bz = z + 2.4 * (derau(x * 0.16, z * 0.16 - s) - 0.5);
  const d = Math.hypot(x, z) / R;
  const rusuk = punggung(bx * 0.17 + s, bz * 0.17 - s);
  const tepi = Math.max(0, 1 - d * (1.16 - 0.3 * rusuk));
  const badan = Math.pow(tepi, 1.12) * (0.42 + 0.62 * Math.pow(rusuk, 1.7));
  const pucuk = 0.34 * Math.exp(-Math.pow(d * 3.1, 2)) + 0.16 * Math.exp(-Math.pow(d * 7, 2));
  return puncakTinggi(i) * (badan + pucuk) + 0.45 * derau(x * 0.35 + s, z * 0.35);
}
/** Titik di jalur pendakian, t dari 0 (kaki) sampai 1 (puncak). */
function jalur(i: number, benih: number, t: number): V3 {
  const r = R * 0.72 * (1 - t);
  const a = Math.PI / 2 + 0.62 * Math.sin(t * 6.6 + 0.4) * (1 - t * 0.35);
  const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
  return [x, tinggi(i, benih, x, z), z];
}
const letakPos = (j: number, n: number) => (n <= 1 ? 0.42 : 0.12 + (0.62 * j) / (n - 1));

// ---------- matriks ----------
type M4 = Float32Array;
const kali = (a: M4, b: M4) => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
};
const normal = (v: V3): V3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const silang = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const titik = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function pandang(mata: V3, arah: V3): M4 {
  const z = normal([mata[0] - arah[0], mata[1] - arah[1], mata[2] - arah[2]]);
  const x = normal(silang([0, 1, 0], z));
  const y = silang(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -titik(x, mata), -titik(y, mata), -titik(z, mata), 1]);
}
function lensa(fov: number, rasio: number, sx: number, sy: number): M4 {
  const f = 1 / Math.tan(fov / 2);
  const [n, j] = [0.5, 140];
  // sx dan sy menggeser gambar supaya gunung tidak tertutup panel
  return new Float32Array([f / rasio, 0, 0, 0, 0, f, 0, 0, -sx, -sy, (j + n) / (n - j), -1, 0, 0, (2 * j * n) / (n - j), 0]);
}

// ---------- shader ----------
const UMUM = `#version 300 es
precision highp float;
uniform mat4 uPV; uniform vec3 uPusat; uniform float uWaktu, uKabut, uPutih, uTop;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// 0 = tertutup kabut, 1 = terlihat jelas
float terlihat(vec3 p,float w){
  float awan=n(p.xz*.16+vec2(uWaktu*.05,-uWaktu*.03))+.5*n(p.xz*.42-vec2(uWaktu*.07,0.));
  float dasar=smoothstep(.25,2.6,p.y-awan*1.1+.35);
  float naik=smoothstep(.34,.95,p.y/uTop-awan*.2+.1)*.72;
  float v=mix(dasar,naik,uKabut)*(1.-smoothstep(46.,84.,w));
  return v*(1.-smoothstep(0.,1.,uPutih*1.9-awan*.55));
}`;
const VS_TANAH = `${UMUM}
in vec3 aPos; in float aGelap; out float vL, vGelap;
void main(){vec3 p=aPos+uPusat;gl_Position=uPV*vec4(p,1.);vL=terlihat(p,gl_Position.w);vGelap=aGelap;}`;
const FS_TANAH = `#version 300 es
precision highp float; uniform vec3 uKertas; in float vL, vGelap; out vec4 o;
void main(){if(vL<.03)discard;float a=smoothstep(.03,.5,vL);o=vec4(uKertas*(1.-.09*vGelap),1.)*a;}`;
const VS_TITIK = `${UMUM}
uniform float uSkala, uIsi, uPudar, uMalam; in vec3 aPos; in float aGelap, aUrut; out float vL, vIsi, vGelap;
void main(){
  vec3 p=aPos+uPusat; gl_Position=uPV*vec4(p,1.); float w=gl_Position.w; gl_Position.z-=.012*w;
  vL=terlihat(p,w); vGelap=mix(aGelap,1.04-aGelap,uMalam);
  float hitam=smoothstep(-.03,.03,uIsi*1.06-.03-aUrut);
  float hilang=uPudar*smoothstep(.35,.65,n(p.xz*.5+3.)+.18*sin(uWaktu*.6+p.x));
  vIsi=hitam*(1.-.85*hilang);
  gl_PointSize=max(1.,uSkala*mix(.74,.95,vIsi)/w)*mix(.35,1.,smoothstep(0.,.6,vL));
}`;
const FS_TITIK = `#version 300 es
precision highp float; uniform vec3 uTinta; in float vL, vIsi, vGelap; out vec4 o;
void main(){
  float d=length(gl_PointCoord-.5)*2., e=fwidth(d)*1.1;
  float bulat=mix(.62*smoothstep(.5,1.,vGelap),mix(.34,1.,pow(vGelap,.8)),vIsi); // belum dikerjakan: cincin, sudah: bulatan penuh
  float isi=1.-smoothstep(bulat-e,bulat+e,d);
  float cincin=(1.-smoothstep(1.-e,1.,d))*smoothstep(.74-e,.74+e*.5,d)*mix(.34,.95,vGelap)*(1.-vIsi*.8);
  float a=max(isi*step(.02,bulat),cincin)*smoothstep(.05,.7,vL);
  if(a<.01)discard; o=vec4(uTinta,1.)*a;
}`;
const VS_JALUR = `${UMUM}
uniform float uSkala, uLewat, uDari, uKe; in vec3 aPos; in float aUrut; out float vL, vJenis;
void main(){
  vec3 p=aPos+uPusat+vec3(0,.16,0); gl_Position=uPV*vec4(p,1.); float w=gl_Position.w; gl_Position.z-=.05*w;
  vL=terlihat(p,w); float kuning=step(uDari,aUrut)*step(aUrut,uKe);
  vJenis=kuning>.5?2.:step(aUrut,uLewat);
  float denyut=.5+.5*sin(aUrut*70.-uWaktu*5.);
  gl_PointSize=max(2.,uSkala*(kuning>.5?.95+.4*denyut:.72)/w);
}`;
const FS_JALUR = `#version 300 es
precision highp float; uniform vec3 uTinta, uKertas, uKuning; in float vL, vJenis; out vec4 o;
void main(){
  float d=length(gl_PointCoord-.5)*2., e=fwidth(d)*1.2; float luar=1.-smoothstep(1.-e,1.,d);
  float tepi=smoothstep(.66-e,.66+e,d); vec3 dalam=vJenis>1.5?uKuning:(vJenis>.5?uTinta:uKertas);
  float a=luar*smoothstep(.05,.45,vL); if(a<.01)discard; o=vec4(mix(dalam,uTinta,tepi),1.)*a;
}`;

type Program = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
type Bentuk = { titik: WebGLVertexArrayObject; tanah: WebGLVertexArrayObject; jalur: WebGLVertexArrayObject; n: number; segi: number; nJalur: number; top: number; buf: WebGLBuffer[] };
type Kamera = { mata: V3; arah: V3; fov: number; sx: number; sy: number; putih: number };
type Keadaan = { isi: number; kabut: number; pudar: number; lewat: number; dari: number; ke: number };

export class Gunung {
  private gl: WebGL2RenderingContext;
  private prog: Record<"tanah" | "titik" | "jalur", Program>;
  private bentuk = new Map<number, Bentuk>();
  private topik: TopikGunung[] = [];
  private kini: Keadaan[] = [];
  private benih = 1;
  private sudut: Sudut = { mode: "awal", gulir: 0 };
  private geser = { x: 0, y: 0 };
  private kam: Kamera | null = null;
  private laju: number[] = [];
  private pv: M4 = new Float32Array(16);
  private jangkar = new Map<HTMLElement, () => V3 | null>();
  private tunjuk = { x: 0, y: 0, hx: 0, hy: 0 };
  private bingkai = 0;
  private akhir = 0;
  private diam = 0;
  private mati = false;
  private dpr: number;
  private rapat: number;
  private lambat = 0;
  private lebar = 1;
  private tinggi = 1;
  private ukur: ResizeObserver;
  malam = 0;
  warna: Warna = { kertas: [1, 1, 1], tinta: [0.12, 0.13, 0.15], kuning: [1, 0.83, 0.13] };

  constructor(private kanvas: HTMLCanvasElement, private tenang: boolean) {
    const gl = kanvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) throw new Error("WebGL2 tidak tersedia");
    this.gl = gl;
    const kecil = Math.min(innerWidth, innerHeight) < 700;
    this.dpr = Math.min(devicePixelRatio || 1, kecil ? 2 : 1.75);
    this.rapat = kecil ? 124 : 176;
    this.prog = { tanah: this.buat(VS_TANAH, FS_TANAH), titik: this.buat(VS_TITIK, FS_TITIK), jalur: this.buat(VS_JALUR, FS_JALUR) };
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.ukur = new ResizeObserver(() => this.sesuaikan());
    this.ukur.observe(kanvas);
    this.sesuaikan();
    addEventListener("pointermove", this.gerak, { passive: true });
    document.addEventListener("visibilitychange", this.tampak);
    this.jalan();
  }

  private buat(vs: string, fs: string): Program {
    const gl = this.gl;
    const p = gl.createProgram()!;
    for (const [jenis, isi] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(jenis)!;
      gl.shaderSource(s, isi);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      gl.attachShader(p, s);
    }
    ["aPos", "aGelap", "aUrut"].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "program");
    const u: Program["u"] = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const nama = gl.getActiveUniform(p, i)!.name;
      u[nama] = gl.getUniformLocation(p, nama);
    }
    return { p, u };
  }

  /** Menghitung bulatan satu gunung. Dilakukan sekali untuk setiap gunung. */
  private pahat(i: number): Bentuk {
    const ada = this.bentuk.get(i);
    if (ada) return ada;
    const gl = this.gl;
    const N = this.rapat;
    const L = R * 1.32;
    const langkah = (2 * L) / (N - 1);
    const data = new Float32Array(N * N * 5);
    const cahaya = normal([-0.62, 0.62, 0.42]);
    let top = 0;
    const y = (x: number, z: number) => tinggi(i, this.benih, x, z);
    for (let b = 0; b < N; b++)
      for (let k = 0; k < N; k++) {
        const x = -L + (k + (b % 2 ? 0.5 : 0)) * langkah;
        const z = -L + b * langkah;
        const t = y(x, z);
        top = Math.max(top, t);
        const m = normal([y(x - 0.18, z) - y(x + 0.18, z), 0.36, y(x, z - 0.18) - y(x, z + 0.18)]);
        const gelap = Math.min(1, Math.max(0, 0.98 - Math.max(0, titik(m, cahaya)) * 1.12));
        data.set([x, t, z, gelap, 0], (b * N + k) * 5);
      }
    for (let j = 0; j < N * N; j++) data[j * 5 + 4] = Math.min(1, Math.max(0, data[j * 5 + 1] / top + (hash(data[j * 5], data[j * 5 + 2]) - 0.5) * 0.1));
    const segi = new Uint32Array((N - 1) * (N - 1) * 6);
    let o = 0;
    for (let b = 0; b < N - 1; b++)
      for (let k = 0; k < N - 1; k++) {
        const a = b * N + k;
        segi.set([a, a + N, a + 1, a + 1, a + N, a + N + 1], o);
        o += 6;
      }
    const nJalur = 150;
    const jl = new Float32Array(nJalur * 5);
    for (let j = 0; j < nJalur; j++) {
      const t = j / (nJalur - 1);
      jl.set([...jalur(i, this.benih, t), 0, t], j * 5);
    }
    const buf: WebGLBuffer[] = [];
    const vao = (isi: Float32Array, indeks?: Uint32Array) => {
      const v = gl.createVertexArray()!;
      gl.bindVertexArray(v);
      const vb = gl.createBuffer()!;
      buf.push(vb);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, isi, gl.STATIC_DRAW);
      [[0, 3, 0], [1, 1, 12], [2, 1, 16]].forEach(([l, n, off]) => {
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, n, gl.FLOAT, false, 20, off);
      });
      if (indeks) {
        const ib = gl.createBuffer()!;
        buf.push(ib);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indeks, gl.STATIC_DRAW);
      }
      gl.bindVertexArray(null);
      return v;
    };
    const hasil = { titik: vao(data), tanah: vao(data, segi), jalur: vao(jl), n: N * N, segi: segi.length, nJalur, top, buf };
    this.bentuk.set(i, hasil);
    return hasil;
  }

  /** Mengganti isi adegan. Benih berbeda untuk setiap mapel, supaya pegunungannya berbeda. */
  aturTopik(topik: TopikGunung[], benih: number, langsung = false) {
    if (benih !== this.benih) {
      this.bentuk.forEach((b) => b.buf.forEach((x) => this.gl.deleteBuffer(x)));
      this.bentuk.clear();
      this.benih = benih;
      this.kini = [];
    }
    this.topik = topik;
    topik.forEach((t, i) => {
      if (!this.kini[i] || langsung) this.kini[i] = { ...this.tuju(t), ...(langsung ? {} : { kabut: 1 }) };
    });
    this.kini.length = topik.length;
    this.bangun();
  }
  private tuju(t: TopikGunung): Keadaan {
    const p = (j: number) => (j >= t.pos ? 1 : letakPos(j, t.pos));
    const ke = t.langkah === null ? -1 : p(t.langkah);
    return { isi: t.isi, kabut: t.kabut, pudar: t.pudar, lewat: t.lewat <= 0 ? -1 : t.lewat > t.pos ? 1 : p(t.lewat - 1), dari: t.langkah === null ? 2 : t.langkah === 0 ? 0 : p(t.langkah - 1) + 0.02, ke };
  }
  lihat(s: Sudut, geser = this.geser) {
    this.sudut = s;
    this.geser = geser;
    this.bangun();
  }
  /** Menempelkan elemen HTML ke titik di gunung. sub = nomor submateri, atau "puncak". */
  pasang(el: HTMLElement, topik: number, sub: number | "puncak" | "matahari") {
    this.jangkar.set(el, () => {
      const [cx, cy, cz] = pusat(topik);
      if (sub === "matahari") return [cx + 4.5, 7.5 + 5.5 * (this.kini[topik]?.isi ?? 0), cz - 22];
      const n = this.topik[topik]?.pos ?? 3;
      const p = jalur(topik, this.benih, sub === "puncak" ? 1 : letakPos(sub, n));
      return [cx + p[0], cy + p[1] + (sub === "puncak" ? 0.5 : 0.35), cz + p[2]];
    });
    this.bangun();
    return () => void this.jangkar.delete(el);
  }
  aturWarna(warna: Gunung["warna"], malam: boolean) {
    this.warna = warna;
    this.malam = malam ? 1 : 0;
    this.bangun();
  }
  bangun() {
    this.diam = 0;
    if (!this.bingkai && !this.mati && !document.hidden) this.bingkai = requestAnimationFrame(this.jalan);
  }

  private pose(): Kamera {
    const s = this.sudut;
    const tegak = this.lebar / this.tinggi < 0.85;
    const jauh = tegak ? 1.42 : 1;
    const k = (mata: V3, arah: V3, putih = 0): Kamera => ({
      mata: [arah[0] + (mata[0] - arah[0]) * jauh, arah[1] + (mata[1] - arah[1]) * jauh, arah[2] + (mata[2] - arah[2]) * jauh],
      arah, fov: tegak ? 0.84 : 0.62, sx: this.geser.x, sy: this.geser.y, putih,
    });
    if (s.mode === "awal") {
      const [a, b] = [pusat(0), pusat(1)];
      const [w0, , w2] = jalur(0, this.benih, 0.45);
      const kunci = [
        k([4, 5.4, 27], [5.5, 6.4, 0]),
        k([w0 - 5, 6.2, w2 + 11], [w0 + 1.4, 4.6, w2 - 2]),
        k([a[0] + 3.6, 13.6, 12.5], [a[0] + 0.6, 9.2, -1.5]),
        k([b[0] - 9, 8.6, b[2] + 24], [b[0] - 3, 6.2, b[2]]),
      ];
      const g = Math.min(kunci.length - 1.0001, Math.max(0, s.gulir * (kunci.length - 1)));
      const [i, f0] = [Math.floor(g), g % 1];
      const f = f0 * f0 * (3 - 2 * f0);
      const c = (p: V3, q: V3): V3 => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f];
      return { ...kunci[i], mata: c(kunci[i].mata, kunci[i + 1].mata), arah: c(kunci[i].arah, kunci[i + 1].arah) };
    }
    const [cx, , cz] = pusat(s.topik);
    if (s.mode === "peta") return k([cx - 3.4, 7.4, cz + (tegak ? 24.5 : 28)], [cx, 5.2, cz]);
    if (s.mode === "sub") {
      const p = jalur(s.topik, this.benih, letakPos(s.sub, this.topik[s.topik]?.pos ?? 3));
      return k([cx + p[0] - 3.2, p[1] + 3.4, cz + p[2] + 11.5], [cx + p[0] + 0.4, p[1] + 1, cz + p[2]]);
    }
    const t = puncakTinggi(s.topik);
    return k([cx + 1.2, t + 3.4, cz + 9.5], [cx, t - 0.4, cz], s.mode === "putih" ? 1 : 0);
  }

  private gerak = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || this.tenang) return;
    this.tunjuk.x = (e.clientX / innerWidth) * 2 - 1;
    this.tunjuk.y = (e.clientY / innerHeight) * 2 - 1;
    this.bangun();
  };
  private tampak = () => !document.hidden && this.bangun();
  private sesuaikan() {
    this.lebar = Math.max(1, this.kanvas.clientWidth);
    this.tinggi = Math.max(1, this.kanvas.clientHeight);
    this.kanvas.width = Math.round(this.lebar * this.dpr);
    this.kanvas.height = Math.round(this.tinggi * this.dpr);
    this.bangun();
  }

  /** Pegas teredam: kamera berangkat dan berhenti dengan halus. */
  private pegas(dt: number) {
    const t = this.pose();
    const rata = (k: Kamera) => [...k.mata, ...k.arah, k.fov, k.sx, k.sy, k.putih];
    if (!this.kam || this.tenang) {
      this.kam = t;
      this.laju = rata(t).map(() => 0);
      return false;
    }
    const [a, b] = [rata(this.kam), rata(t)];
    const w = this.sudut.mode === "awal" ? 5 : 2.9;
    let bergerak = false;
    for (let i = 0; i < a.length; i++) {
      const cepat = i === 9 ? w * 1.25 : w;
      const jarak = a[i] - b[i];
      const sisa = (this.laju[i] + cepat * jarak) * dt;
      const e = Math.exp(-cepat * dt);
      this.laju[i] = (this.laju[i] - cepat * sisa) * e;
      a[i] = b[i] + (jarak + sisa) * e;
      if (Math.abs(jarak) > 0.002 || Math.abs(this.laju[i]) > 0.004) bergerak = true;
    }
    this.kam = { mata: a.slice(0, 3) as V3, arah: a.slice(3, 6) as V3, fov: a[6], sx: a[7], sy: a[8], putih: a[9] };
    return bergerak;
  }

  private jalan = (kini = performance.now()) => {
    this.bingkai = 0;
    if (this.mati) return;
    const dt = Math.min(0.05, (kini - this.akhir) / 1000 || 0.016);
    // Kabut yang diam cukup 30 gambar per detik, supaya baterai HP awet.
    if (this.diam > 20 && kini - this.akhir < 30) {
      this.bingkai = requestAnimationFrame(this.jalan);
      return;
    }
    if (this.akhir && kini - this.akhir < 400) {
      this.lambat = this.lambat * 0.95 + (kini - this.akhir) * 0.05;
      if (this.lambat > 48 && this.dpr > 1) {
        this.dpr = Math.max(1, this.dpr * 0.75);
        this.lambat = 0;
        this.sesuaikan();
      }
    }
    this.akhir = kini;
    let bergerak = this.pegas(dt);
    this.tunjuk.hx += (this.tunjuk.x - this.tunjuk.hx) * Math.min(1, dt * 3);
    this.tunjuk.hy += (this.tunjuk.y - this.tunjuk.hy) * Math.min(1, dt * 3);
    this.topik.forEach((t, i) => {
      const [k, g] = [this.kini[i], this.tuju(t)];
      (Object.keys(k) as (keyof Keadaan)[]).forEach((n) => {
        const cepat = n === "isi" ? 1.5 : n === "kabut" ? 0.9 : 6;
        const d = g[n] - k[n];
        if (Math.abs(d) > 0.001) bergerak = true;
        k[n] = this.tenang || Math.abs(d) <= 0.001 ? g[n] : k[n] + d * (1 - Math.exp(-dt * cepat));
      });
    });
    this.gambar(kini / 1000);
    this.diam = bergerak ? 0 : this.diam + 1;
    // Saat lembar soal terbuka, adegannya tertutup kabut penuh dan tidak perlu digambar terus.
    const tertutup = this.kam!.putih > 0.985 && !bergerak;
    if (!tertutup && !(this.tenang && !bergerak) && !document.hidden) this.bingkai = requestAnimationFrame(this.jalan);
  };

  private gambar(waktu: number) {
    const gl = this.gl;
    const k = this.kam!;
    const ayun = this.tenang ? 0 : 1;
    const mata: V3 = [k.mata[0] + (this.tunjuk.hx * 1.1 + Math.sin(waktu * 0.21) * 0.35) * ayun, k.mata[1] + (-this.tunjuk.hy * 0.5 + Math.sin(waktu * 0.17) * 0.16) * ayun, k.mata[2]];
    this.pv = kali(lensa(k.fov, this.lebar / this.tinggi, k.sx, k.sy), pandang(mata, k.arah));
    gl.viewport(0, 0, this.kanvas.width, this.kanvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const skala = ((2 * R * 1.32) / (this.rapat - 1)) * (this.kanvas.height / 2 / Math.tan(k.fov / 2)) * 1.02;
    const terlihat = this.topik
      .map((t, i) => ({ i, s: this.kini[i], d: Math.abs(pusat(i)[0] - k.arah[0]) }))
      .filter((x) => x.d < JARAK * 1.7)
      .sort((a, b) => pusat(a.i)[2] - pusat(b.i)[2]);
    let pusatKini: V3 = [0, 0, 0];
    const siapkan = (p: Program, i: number, b: Bentuk, s: Keadaan) => {
      gl.useProgram(p.p);
      gl.uniformMatrix4fv(p.u.uPV, false, this.pv);
      gl.uniform3fv(p.u.uPusat, pusatKini);
      gl.uniform1f(p.u.uWaktu, this.tenang ? 3 : waktu);
      gl.uniform1f(p.u.uKabut, s.kabut);
      gl.uniform1f(p.u.uPutih, k.putih);
      gl.uniform1f(p.u.uTop, b.top);
      if (p.u.uSkala) gl.uniform1f(p.u.uSkala, skala);
      if (p.u.uMalam) gl.uniform1f(p.u.uMalam, this.malam);
      if (p.u.uTinta) gl.uniform3fv(p.u.uTinta, this.warna.tinta);
      if (p.u.uKertas) gl.uniform3fv(p.u.uKertas, this.warna.kertas);
      if (p.u.uKuning) gl.uniform3fv(p.u.uKuning, this.warna.kuning);
    };
    // Pegunungan jauh di belakang, hanya sebagai latar. Memakai bentuk gunung yang sudah ada.
    const latar = terlihat.slice(0, 2).flatMap(({ i }) => [
      { i, s: { ...this.kini[i], isi: 0, pudar: 0, kabut: 0.45 }, geser: [(i % 2 ? -9 : 15) + pusat(i)[0], -2.6, -31] as V3 },
      { i, s: { ...this.kini[i], isi: 0, pudar: 0, kabut: 0.55 }, geser: [(i % 2 ? 12 : -14) + pusat(i)[0], -3.4, -27] as V3 },
    ]);
    for (const { i, s, geser } of [...latar, ...terlihat.map((t) => ({ ...t, geser: null }))]) {
      const b = this.pahat(i);
      pusatKini = geser ?? pusat(i);
      siapkan(this.prog.tanah, i, b, s);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 2);
      gl.bindVertexArray(b.tanah);
      gl.drawElements(gl.TRIANGLES, b.segi, gl.UNSIGNED_INT, 0);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      siapkan(this.prog.titik, i, b, s);
      gl.uniform1f(this.prog.titik.u.uIsi, s.isi);
      gl.uniform1f(this.prog.titik.u.uPudar, s.pudar);
      gl.bindVertexArray(b.titik);
      gl.drawArrays(gl.POINTS, 0, b.n);
      if (!geser && s.kabut < 0.6 && this.topik[i].pos) {
        siapkan(this.prog.jalur, i, b, s);
        gl.uniform1f(this.prog.jalur.u.uLewat, s.lewat);
        gl.uniform1f(this.prog.jalur.u.uDari, s.dari);
        gl.uniform1f(this.prog.jalur.u.uKe, s.ke);
        gl.bindVertexArray(b.jalur);
        gl.drawArrays(gl.POINTS, 0, b.nJalur);
      }
    }
    gl.bindVertexArray(null);
    this.jangkar.forEach((ambil, el) => {
      const p = ambil();
      if (!p) return;
      const v = this.pv;
      const w = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15];
      const x = ((v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12]) / w) * 0.5 + 0.5;
      const y = 0.5 - ((v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13]) / w) * 0.5;
      const ada = w > 0.5 && x > -0.4 && x < 1.4 && y > -0.6 && y < 1.6;
      el.style.visibility = ada ? "" : "hidden";
      if (ada) el.style.transform = `translate3d(${(x * this.lebar).toFixed(1)}px,${(y * this.tinggi).toFixed(1)}px,0)`;
    });
  }

  hancur() {
    this.mati = true;
    cancelAnimationFrame(this.bingkai);
    this.ukur.disconnect();
    removeEventListener("pointermove", this.gerak);
    document.removeEventListener("visibilitychange", this.tampak);
  }
}
