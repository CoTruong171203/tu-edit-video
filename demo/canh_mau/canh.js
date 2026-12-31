/* Cảnh mẫu của bản demo: dựng 3D hoàn toàn bằng mã, không dùng sản phẩm hay cảnh quay thật của ai. */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { BufferTarget, CanvasSource, Mp4OutputFormat, Output } from "mediabunny";

const W = 1080, H = 1920, FPS = 30;
const cv = document.createElement("canvas");
const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
document.body.append(cv);
const pm = new THREE.PMREMGenerator(r), MT = pm.fromScene(new RoomEnvironment(), 0.03).texture;
const em = (x) => x * x * (3 - 2 * x), kep = (x, a, b) => Math.min(b, Math.max(a, x));

function nhan() {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 1024; const g = c.getContext("2d");
  g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 2048, 1024); g.fillStyle = "#26211c"; g.textAlign = "center";
  g.font = "600 150px Montserrat"; g.letterSpacing = "26px"; g.fillText("HẠT MẦM", 1024, 400);
  g.font = "400 62px Montserrat"; g.letterSpacing = "12px"; g.fillText("serum dưỡng tóc", 1024, 540);
  g.fillRect(884, 620, 280, 4); g.font = "400 50px Montserrat"; g.letterSpacing = "8px"; g.fillText("30 ml  /  sản phẩm mẫu", 1024, 740);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}
function chai() {
  const n = new THREE.Group(), v = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
  const than = new THREE.Mesh(new THREE.LatheGeometry(v([[0, 0], [0.86, 0], [0.96, 0.03], [1, 0.12], [1, 2.55], [0.97, 2.72], [0.84, 2.88], [0.55, 2.99], [0.42, 3.05], [0.42, 3.2], [0, 3.2]]), 128),
    new THREE.MeshPhysicalMaterial({ color: "#8a3f0c", roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.04, sheen: 0, specularIntensity: 1, envMapIntensity: 1.25 }));
  const nh = new THREE.Mesh(new THREE.CylinderGeometry(1.006, 1.006, 1.62, 128, 1, true, -1.35 , 2.7), new THREE.MeshPhysicalMaterial({ map: nhan(), roughness: 0.55 })); nh.position.y = 1.36;
  const nap = new THREE.Mesh(new THREE.LatheGeometry(v([[0, 3.12], [0.52, 3.12], [0.54, 3.15], [0.54, 3.62], [0.5, 3.67], [0.3, 3.7], [0.27, 3.78], [0.3, 4.3], [0.27, 4.52], [0.16, 4.66], [0, 4.69]]), 96), new THREE.MeshPhysicalMaterial({ color: "#17130f", roughness: 0.32, clearcoat: 0.5 }));
  const vong = new THREE.Mesh(new THREE.CylinderGeometry(0.553, 0.553, 0.1, 96), new THREE.MeshStandardMaterial({ color: "#d9b27a", metalness: 1, roughness: 0.2 })); vong.position.y = 3.22;
  n.add(than, nh, nap, vong); n.traverse((m) => { m.castShadow = true; }); return n;
}
function san(mau = "#dfe0e0") {
  const s = new THREE.Scene(); s.background = new THREE.Color(mau); s.environment = MT; s.environmentIntensity = 0.75;
  const l = new THREE.DirectionalLight("#fff6ea", 2.6); l.position.set(-5, 8, 5); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.radius = 9; Object.assign(l.shadow.camera, { left: -6, right: 6, top: 7, bottom: -3 }); s.add(l);
  const nen = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: mau, roughness: 0.9 })); nen.rotation.x = -Math.PI / 2; nen.receiveShadow = true; s.add(nen); s.fog = new THREE.Fog(mau, 14, 26); s.den = l; return s;
}
const may = (fov = 26) => new THREE.PerspectiveCamera(fov, W / H, 0.05, 80);
function be(s) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.5, 128), new THREE.MeshStandardMaterial({ color: "#eeedea", roughness: 0.7 })); b.position.y = 0.25; b.receiveShadow = b.castShadow = true; s.add(b); }

const CANH = {
  "01-dung-rieng": [5, () => { const s = san(), c = may(), b = chai(); be(s); b.position.y = 0.5; s.add(b); const q = new THREE.PointLight("#ffffff", 0, 9); s.add(q);
    return [s, c, (p, t) => { c.position.set(0.9 - 0.7 * p, 3.4, 15.2 - 1.8 * em(p)); c.lookAt(0, 2.75, 0); b.rotation.y = -0.22 + 0.22 * em(p); q.position.set(-5 + 10 * kep((t - 0.6) / 2.6, 0, 1), 3.4, 3.2); q.intensity = 60 * Math.sin(Math.PI * kep((t - 0.6) / 2.6, 0, 1)); }]; }],
  "02-can-nhan": [4.5, () => { const s = san("#d8d9d9"), c = may(20), b = chai(); s.add(b); return [s, c, (p) => { c.position.set(-1.5 + 2.6 * p, 1.75 + 0.35 * p, 5.6); c.lookAt(-0.35 + 0.6 * p, 1.42, 0); b.rotation.y = 0.24 - 0.4 * p; }]; }],
  "03-ket-cau": [5, () => { const s = san("#efe9df"), c = may(30), g = new THREE.PlaneGeometry(9, 14, 420, 640), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), k = x + 0.55 * Math.sin(y * 0.75) + 0.2 * Math.sin(y * 1.9 + x), f = Math.sqrt(Math.sin(k * 4.1) ** 2 + 0.02) - 0.1; a.setZ(i, 0.34 * Math.pow(f, 0.62) + 0.05 * Math.sin(y * 2.3 + k * 2) + 0.12 * Math.sin(k * 0.9 + y * 0.35)); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: "#f6eee0", roughness: 0.3, clearcoat: 0.55, clearcoatRoughness: 0.25, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = 0.3; m.castShadow = m.receiveShadow = true; s.add(m); s.den.position.set(-7, 3.4, 1); s.den.intensity = 3.2; s.environmentIntensity = 0.35;
    return [s, c, (p) => { c.position.set(-0.7 + 1.4 * p, 6.2, 3.6 - 3 * p); c.lookAt(-0.4 + 1.1 * p, 0, 0.6 - 2.6 * p); }]; }],
  "04-giot-roi": [5, () => { const s = san("#e9c48c"), c = may(26), N = 260, g = new THREE.PlaneGeometry(14, 14, N, N), a = g.attributes.position, chat = new THREE.MeshPhysicalMaterial({ color: "#c9761b", roughness: 0.05, clearcoat: 1, envMapIntensity: 1.5 }), m = new THREE.Mesh(g, chat); m.rotation.x = -Math.PI / 2; m.position.y = 0.4; s.add(m); s.den.position.set(3, 7, -4);
    const giot = [0.55, 1.75, 2.95, 4.1].map((t0) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.24, 64, 64), chat); s.add(o); return [t0, o]; });
    return [s, c, (p, t) => { for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), q = Math.hypot(x, y); let h = 0; for (const [t0] of giot) { const u = t - t0; if (u > 0) { const d = q - u * 1.7; h += 0.2 * Math.exp(-u * 1.1) * Math.exp(-d * d * 2.2) * Math.cos(d * 9) + (u < 0.5 ? -0.3 * Math.sin(Math.PI * u * 2) * Math.exp(-q * q * 9) : 0); } } a.setZ(i, h); } a.needsUpdate = true; g.computeVertexNormals();
      for (const [t0, o] of giot) { const u = t - t0; o.visible = u < 0.03 && u > -1.1; o.position.set(0, 0.55 + Math.max(0, 5.2 * u * u), 0); o.scale.set(1 / (1 + 0.14 * -u), 1 + 0.24 * -u, 1 / (1 + 0.14 * -u)); }
      c.position.set(0.5 - p, 5.4 - 0.5 * p, 7 - 0.8 * p); c.lookAt(0, 0.7, 0); }]; }],
  "05-gel-bot": [4.5, () => { const s = san("#b8651a"), c = may(24); s.fog = null; s.children.filter((o) => o.isMesh).forEach((o) => s.remove(o)); const nen = new THREE.Mesh(new THREE.PlaneGeometry(20, 30), new THREE.ShaderMaterial({ fragmentShader: "varying vec2 v;void main(){float d=distance(v,vec2(.42,.6));gl_FragColor=vec4(mix(vec3(.98,.72,.34),vec3(.52,.22,.04),smoothstep(.0,.5,d)),1.);}", vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}" })); nen.position.z = -4; s.add(nen);
    const vl = new THREE.MeshPhysicalMaterial({ color: "#fff", transmission: 1, roughness: 0, ior: 1.16, thickness: 1.2, clearcoat: 1, envMapIntensity: 1.3 }), ngau = ((k) => () => (k = (k * 16807) % 2147483647) / 2147483647)(77), b = Array.from({ length: 34 }, () => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.09 + 0.5 * ngau() ** 2, 48, 48), vl); o.userData = [ngau() * 5 - 2.5, ngau() * 9 - 4.5, ngau() * 3 - 1.5, 0.25 + ngau() * 0.5]; s.add(o); return o; });
    return [s, c, (p, t) => { for (const o of b) { const [x, y, z, v] = o.userData; o.position.set(x + 0.06 * Math.sin(t * 1.4 + y), ((y + v * t + 4.5) % 9) - 4.5, z); } c.position.set(0.3 * p, 0.2 * p, 10 - 1.2 * p); c.lookAt(0, 0, 0); }]; }],
  "06-canh-ket": [5, () => { const s = san("#e4e4e2"), c = may(26), b = chai(), b2 = chai(); be(s); b.position.set(0, 0.5, 0); b2.position.set(2.0, 0.95, -1.9); b2.rotation.set(0, -0.5, 0); b2.scale.setScalar(0.86); const b3 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 2.6), new THREE.MeshStandardMaterial({ color: "#d9d7d2", roughness: 0.8 })); b3.position.set(2, 0.475, -1.9); b3.castShadow = b3.receiveShadow = true; s.add(b, b2, b3);
    return [s, c, (p) => { c.position.set(-1.6 + 0.8 * em(p), 3.1, 15.6 - 0.7 * em(p)); c.lookAt(0.25, 3.15, 0); b.rotation.y = 0.12 - 0.1 * p; }]; }],
};
window.ten = Object.keys(CANH);
window.lam = async (ten, mot) => {
  await document.fonts.load("600 50px Montserrat"); const [dai, tao] = CANH[ten], [s, c, ve] = tao(), n = Math.round(dai * FPS);
  if (mot != null) { ve(mot, mot * dai); r.render(s, c); return cv.toDataURL("image/jpeg", 0.8); }
  const o = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() }), v = new CanvasSource(cv, { codec: "avc", bitrate: 5.5e6, keyFrameInterval: 1 }); o.addVideoTrack(v, { frameRate: FPS }); await o.start();
  for (let i = 0; i < n; i++) { ve(i / (n - 1), i / FPS); r.render(s, c); await v.add(i / FPS, 1 / FPS); }
  await o.finalize(); const b = new Uint8Array(o.target.buffer); let t = ""; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(t);
};
window.san = true;
