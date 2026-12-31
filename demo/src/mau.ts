/* Đọc chuỗi lọc màu kiểu FFmpeg trong kế hoạch (curves, eq) và áp bằng WebGL, để bản web ra màu gần với bản cài máy. */
type Diem = [number, number][];
const chiaNgoai = (s: string, d: string) => { const r: string[] = []; let t = "", q = false; for (const c of s) { if (c === "'") q = !q; if (c === d && !q) { r.push(t); t = ""; } else t += c; } r.push(t); return r; };

/* Nội suy spline bậc ba tự nhiên, cùng cách với bộ lọc curves */
function duongCong(p: Diem) {
  const n = p.length, y2 = new Float64Array(n), u = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) { const s = (p[i][0] - p[i - 1][0]) / (p[i + 1][0] - p[i - 1][0]), q = s * y2[i - 1] + 2; y2[i] = (s - 1) / q; const d = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]) - (p[i][1] - p[i - 1][1]) / (p[i][0] - p[i - 1][0]); u[i] = ((6 * d) / (p[i + 1][0] - p[i - 1][0]) - s * u[i - 1]) / q; }
  for (let i = n - 2; i >= 0; i--) y2[i] = y2[i] * y2[i + 1] + u[i];
  return (x: number) => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 1; while (p[i][0] < x) i++; const h = p[i][0] - p[i - 1][0], a = (p[i][0] - x) / h, b = 1 - a; return a * p[i - 1][1] + b * p[i][1] + (((a ** 3 - a) * y2[i - 1] + (b ** 3 - b) * y2[i]) * h * h) / 6; };
}
type Eq = { c: number; b: number; s: number; g: number };
type Buoc = { lut?: Uint8Array; eq?: Eq };

export function docMau(s: string): Buoc[] {
  const ra: Buoc[] = [];
  for (const bo of chiaNgoai(s || "", ",")) {
    const i = bo.indexOf("="), ten = bo.slice(0, i), o = Object.fromEntries(chiaNgoai(bo.slice(i + 1), ":").map((x) => { const k = x.indexOf("="); return [x.slice(0, k), x.slice(k + 1).replace(/'/g, "")]; }));
    if (ten === "eq") { const so = (k: string, d: number) => (Number.isFinite(+o[k]) && o[k] !== "" ? +o[k] : d), q = { c: so("contrast", 1), b: so("brightness", 0), s: so("saturation", 1), g: so("gamma", 1) }; if (q.c !== 1 || q.b || q.s !== 1 || q.g !== 1) ra.push({ eq: q }); }
    if (ten === "curves") {
      const f = (k: string) => { const d = (o[k] ?? "").trim().split(/\s+/).filter(Boolean).map((x) => x.split("/").map(Number) as [number, number]); return d.length > 1 ? duongCong(d) : (x: number) => x; };
      const all = f(o.all != null ? "all" : "master"), k = [f("r"), f("g"), f("b")], lut = new Uint8Array(256 * 4);
      for (let x = 0; x < 256; x++) { for (let j = 0; j < 3; j++) lut[x * 4 + j] = Math.round(255 * Math.min(1, Math.max(0, all(Math.min(1, Math.max(0, k[j](x / 255))))))); lut[x * 4 + 3] = 255; }
      ra.push({ lut });
    }
  }
  return ra;
}

const VS = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
const FS = `precision highp float;varying vec2 v;uniform sampler2D anh,l0,l1;uniform vec4 eq;
vec3 tra(sampler2D l,vec3 c){c=clamp(c,0.,1.)*.99609375+.001953125;return vec3(texture2D(l,vec2(c.r,.5)).r,texture2D(l,vec2(c.g,.5)).g,texture2D(l,vec2(c.b,.5)).b);}
void main(){vec3 c=tra(l0,texture2D(anh,v).rgb);float y=dot(c,vec3(.2126,.7152,.0722));vec3 d=(c-y)*eq.z;y=pow(clamp((y-.5)*eq.x+.5+eq.y,0.,1.),1./eq.w);gl_FragColor=vec4(tra(l1,y+d),1.);}`;
const THANG = Uint8Array.from({ length: 1024 }, (_, i) => (i % 4 === 3 ? 255 : i >> 2));

export class BoMau {
  cv: OffscreenCanvas; g: WebGLRenderingContext | null; o: any = {};
  constructor(public w: number, public h: number) {
    this.cv = new OffscreenCanvas(w, h); const g = (this.g = this.cv.getContext("webgl", { preserveDrawingBuffer: true, alpha: false }) as WebGLRenderingContext | null); if (!g) return;
    const pr = g.createProgram()!; for (const [k, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]] as const) { const x = g.createShader(k)!; g.shaderSource(x, s); g.compileShader(x); g.attachShader(pr, x); } g.linkProgram(pr); g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(pr, "p"); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    ["anh", "l0", "l1"].forEach((n, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); g.uniform1i(g.getUniformLocation(pr, n), i); });
    this.o.eq = g.getUniformLocation(pr, "eq");
  }
  /* Trả về canvas đã lên màu; không có gì để chỉnh thì trả lại nguyên hình */
  ap(nguon: OffscreenCanvas, buoc: Buoc[]): OffscreenCanvas {
    const g = this.g; if (!g || !buoc.length || g.isContextLost()) return nguon;
    let vao: OffscreenCanvas = nguon;
    for (let i = 0; i < buoc.length; ) {      // mỗi lượt vẽ gộp được: đường cong, eq, đường cong
      let l0 = THANG, l1 = THANG, q: Eq = { c: 1, b: 0, s: 1, g: 1 };
      if (buoc[i]?.lut) l0 = buoc[i++].lut!; if (buoc[i]?.eq) q = buoc[i++].eq!; if (buoc[i]?.lut) l1 = buoc[i++].lut!;
      g.activeTexture(g.TEXTURE0); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, vao as any);
      [l0, l1].forEach((l, k) => { g.activeTexture(g.TEXTURE1 + k); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 256, 1, 0, g.RGBA, g.UNSIGNED_BYTE, l); });
      g.uniform4f(this.o.eq, q.c, q.b, q.s, q.g); g.viewport(0, 0, this.w, this.h); g.drawArrays(g.TRIANGLES, 0, 3); vao = this.cv;
    }
    return this.cv;
  }
}
