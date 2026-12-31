/* Giao diện dựng: chức năng bên trái, khung xem ở giữa, điều chỉnh bên phải, timeline ở dưới.
   K là kế hoạch đang mở. Trong bộ nhớ mọi mốc đều là giây trên video thành phẩm, phụ đề là đoạn {luc, den, chu};
   raKeHoach() đổi về đúng định dạng tệp mà dung.py và bot đọc. */
const $ = (i) => document.getElementById(i), FPS = 30;
const e = (t, o = {}, ...c) => { const n = document.createElement(t); for (const [k, v] of Object.entries(o)) k.includes("-") || k === "role" ? n.setAttribute(k, v) : k === "style" ? (n.style.cssText = v) : (n[k] = v); n.append(...c.flat().filter((x) => x != null && x !== false)); return n; };
/* Tên hiện ra cho người dùng, tên tệp giữ nguyên */
const TEN_AM = { dung_ting_vui: "Ting vui", y_tuong: "Ý tưởng", phep_mau: "Phép màu", lap_lanh: "Lấp lánh", lap_lanh_2: "Lấp lánh 2", lap_lanh_3: "Lấp lánh 3", lap_lanh_4: "Lấp lánh 4", sai_1: "Sai 1", sai_2: "Sai 2", sai_3: "Sai 3", sai_4: "Sai 4", ding: "Ding", ding_2: "Ding 2", chuong_ban: "Chuông bàn", chuong_ding: "Chuông ding", thong_bao: "Thông báo", thong_bao_theo_doi: "Báo theo dõi", beep_ui: "Bíp màn hình", nhac_hieu_ui: "Nhạc hiệu", tien_ve: "Tiền về", vut_lon: "Vút lớn", vut_ngan: "Vút ngắn", vut_nhanh: "Vút nhanh", vut_tram: "Vút trầm", vut_1: "Vút 1", vut_sang: "Vút sáng", vo_giay: "Vò giấy", bong_song: "Bóng sóng", hut_bat: "Hút bật", pop_mieng: "Bật miệng", pac_chu: "Dán chữ", pois: "Mọc lên", poi_synth: "Thu nhỏ", banh_rang: "Bánh răng", go_phim: "Gõ phím", go_phim_2: "Gõ phím 2", bam_chuot: "Bấm chuột", tich: "Tích", chup_anh: "Tiếng máy ảnh", den_flash: "Đèn flash", tram_dap: "Trầm dập", ngac_nhien: "Ngạc nhiên", tich_dien: "Tích điện", tang_luc: "Tăng lực", dang_cao: "Dâng cao", vo_kinh: "Vỡ kính", chat_long: "Chất lỏng", reo_ho: "Reo hò", lat_trang: "Lật trang", gc_giot: "Giọt nước", gc_cham: "Chạm thuỷ tinh", gc_lap_lanh: "Ánh lướt", gc_tach: "Tách nhẹ", gc_crunch: "Kem trào", gc_impact: "Va trầm", gc_whoosh: "Lướt nhẹ", latin_phuc_hoi: "Latin phục hồi", rnb_nhe: "Rnb nhẹ", em_diu: "Êm dịu", nang_dan: "Nâng dần", latin_nhe: "Latin nhẹ", gc_em: "Ambient gảy đàn", gc_house: "House mỏng", gc_tinh: "Chuông thuỷ tinh", gc_groove: "Groove nhẹ", gc_dap: "Nhịp đập trầm", calm_soft: "Êm nhẹ", funk_loang_lo: "Funk loang lổ" }, hoaDau = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const so = (x) => typeof x === "number", tron = (x) => Math.round(x * 1000) / 1000, kep = (x, a, b) => Math.min(b, Math.max(a, x)), dep = (s) => TEN_AM[s] ?? hoaDau((/[\\/]/.test(s) ? s.split(/[\\/]/).pop().replace(/^(am|nhac)_[0-9a-f]{6}_|\.\w+$/g, "") : s).replaceAll("_", " "));
const phut = (t, le = 1) => { t = Math.max(0, t); const p = Math.floor(t / 60 + 1e-6); return p + ":" + Math.max(0, t - p * 60).toFixed(le).padStart(le ? 3 + le : 2, "0"); };

const HINH = {
  du_an: "M3 7.2V18a1.6 1.6 0 0 0 1.6 1.6h14.8A1.6 1.6 0 0 0 21 18V8.8a1.6 1.6 0 0 0-1.6-1.6h-7.2L10.4 5a1.6 1.6 0 0 0-1.2-.6H4.6A1.6 1.6 0 0 0 3 6z", canh: "M4.2 5.6h9.6A2.2 2.2 0 0 1 16 7.8v8.4a2.2 2.2 0 0 1-2.2 2.2H4.2A2.2 2.2 0 0 1 2 16.2V7.8a2.2 2.2 0 0 1 2.2-2.2zM16 10.6l5-3.4v9.6l-5-3.4", chu: "M4.5 7V4.8h15V7M12 4.8v14.4M8.8 19.2h6.4", phu_de: "M5 4h14a2 2 0 0 1 2 2v9.4a2 2 0 0 1-2 2h-8.4L6.4 21v-3.6H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM7.2 8.7h9.6M7.2 12.6h5.6",
  chuyen: "M5.2 4h8.2a2.2 2.2 0 0 1 2.2 2.2v8.2a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 14.4V6.200A2.200 2.200 0 0 1 5.200 4zM10.6 8.4h8.2a2.200 2.200 0 0 1 2.200 2.200v8.200a2.200 2.200 0 0 1-2.200 2.200h-8.200a2.200 2.200 0 0 1-2.200-2.200v-8.200a2.200 2.200 0 0 1 2.200-2.200z", nhac: "M9 17.600V6l11.400-2.600v11.800M9 17.600a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20.400 15.200a3 3 0 1 1-6 0 3 3 0 0 1 6 0z", sfx: "M12 3a3.200 3.200 0 0 1 3.200 3.200v5.600a3.200 3.200 0 0 1-6.400 0V6.200A3.200 3.200 0 0 1 12 3zM5.600 11.400a6.400 6.400 0 0 0 12.800 0M12 17.800V21M9 21h6",
  ghi: "M20 11v7.400a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5.600a2 2 0 0 1 2-2h8.500M7.600 8.200h5M7.600 12h3.600M11.600 15.400l.5-3L18.800 5.700a1.500 1.500 0 0 1 2.200 0 1.500 1.500 0 0 1 0 2.200l-6.500 6.700z", gop_y: "M5 4h14a2.200 2.200 0 0 1 2.200 2.200v8.600A2.200 2.200 0 0 1 19 17h-8.600l-4 3.800V17H5a2.200 2.200 0 0 1-2.200-2.200V6.200A2.200 2.200 0 0 1 5 4zM8 10.500h.01M12 10.500h.01M16 10.500h.01",
  cai: "M10.300 2.800h3.400l.6 2.700 1.700.7 2.300-1.500 2.400 2.400-1.500 2.300.7 1.700 2.700.6v3.400l-2.700.6-.7 1.700 1.500 2.300-2.400 2.400-2.300-1.500-1.700.7-.6 2.700h-3.400l-.6-2.700-1.700-.7-2.300 1.500-2.400-2.400 1.500-2.300-.7-1.700-2.700-.6v-3.400l2.700-.6.7-1.700-1.500-2.300 2.400-2.400 2.300 1.500 1.700-.7zM15 13.400a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  lui: "M8 4 3.500 8.500 8 13M3.500 8.500H15a5.700 5.700 0 0 1 0 11.400H8.500", toi: "m16 4 4.500 4.500L16 13M20.500 8.500H9a5.700 5.700 0 0 0 0 11.400h6.500", ve0: "M5 5.500v13M19 5.500v13L8.500 12z", k1: "M17 5.500v13L6.500 12z", k2: "M19 5.500v13M5 5.500v13L15.500 12z", phat: "M7.500 5v14L19 12z", dung: "M7.500 5.500h2.600v13H7.500zM13.900 5.500h2.600v13h-2.600z", vuong: "M7 7h10v10H7z", loa: "M3.500 9.300v5.400h3.700l5.300 4.300V5L7.200 9.300zM16 9a4.200 4.200 0 0 1 0 6M18.600 6.400a8 8 0 0 1 0 11.200", cam: "M3.500 9.300v5.400h3.700l5.300 4.300V5L7.200 9.300zM16.500 9.500l5 5M21.500 9.500l-5 5",
  tro: "M6 3.500 19 12l-6 1.400L10 19.500z", tach: "M8.700 7.800 20 18.500M8.700 16.200 20 5.500M9 6a2.900 2.900 0 1 1-5.800 0A2.900 2.900 0 0 1 9 6zM9 18a2.900 2.900 0 1 1-5.800 0A2.900 2.900 0 0 1 9 18z", xoa: "M4 6.800h16M9 6.800V4.600a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2.200M5.800 6.800V19a1.800 1.800 0 0 0 1.800 1.800h8.800a1.800 1.800 0 0 0 1.800-1.800V6.800M10 11v5.500M14 11v5.500", nhan: "M8.500 3.500h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.700M5.500 8.500h8.300a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5.500a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z",
  hut: "M5 4v8.500a7 7 0 0 0 14 0V4h-4.600v8.500a2.400 2.400 0 0 1-4.800 0V4zM5 8h4.600M14.400 8H19", nho: "M17.500 11a6.500 6.500 0 1 1-13 0 6.500 6.500 0 0 1 13 0zM15.800 15.800 21 21M8.300 11h5.400", to: "M17.500 11a6.500 6.500 0 1 1-13 0 6.500 6.500 0 0 1 13 0zM15.800 15.800 21 21M8.300 11h5.400M11 8.300v5.400", vua: "M4 9V5.500A1.500 1.500 0 0 1 5.500 4H9M15 4h3.500A1.500 1.500 0 0 1 20 5.500V9M20 15v3.500a1.500 1.500 0 0 1-1.500 1.500H15M9 20H5.500A1.500 1.500 0 0 1 4 18.500V15", them: "M12 5v14M5 12h14", nghe: "M4 14.500V12a8 8 0 0 1 16 0v2.500M4 14.500a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2zM20 14.500a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2z",
  doi: "M4 8h15l-3.500-3.500M20 16H5l3.500 3.500", dat: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM7.800 12.400l2.900 2.900 5.600-6", chua: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 8v4.500M12 16h.01", canh_bao: "M12 3.500 2.500 20h19zM12 10v4.500M12 17.300h.01", dong: "M5.500 5.500l13 13M18.500 5.500l-13 13", len: "m5 15 7-7 7 7", xuong: "m5 9 7 7 7-7", phai: "m9 5 7 7-7 7", tim: "M17.500 11a6.500 6.500 0 1 1-13 0 6.500 6.500 0 0 1 13 0zM15.800 15.800 21 21", chinh: "M4 7h9M17 7h3M4 12h3M11 12h9M4 17h7M15 17h5M17 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM11 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM15 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
  sao: "M12 3l1.900 6.100L20 11l-6.100 1.900L12 19l-1.900-6.100L4 11l6.100-1.900zM19 3v4M17 5h4", o_dia: "M20 6c0 1.700-3.600 3-8 3S4 7.700 4 6s3.600-3 8-3 8 1.300 8 3zM4 6v12c0 1.700 3.600 3 8 3s8-1.300 8-3V6M4 10c0 1.700 3.600 3 8 3s8-1.300 8-3M4 14c0 1.700 3.600 3 8 3s8-1.300 8-3", mang: "M8.500 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM21 5.500a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM21 18.500a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM8.200 10.600l7-3.700M8.200 13.400l7 3.700",
  may: "M5 5h14a1 1 0 0 1 1 1v9.500H4V6a1 1 0 0 1 1-1zM2 19h20", dt: "M8 2.800h8a1.500 1.500 0 0 1 1.500 1.500v15.400a1.500 1.500 0 0 1-1.500 1.500H8a1.500 1.500 0 0 1-1.500-1.500V4.300A1.500 1.500 0 0 1 8 2.800zM11 18.200h2", xem_thu: "M7.500 5v14L19 12z", phim: "M4 5h16v14H4zM8 5v14M16 5v14M4 9.700h4M4 14.300h4M16 9.700h4M16 14.300h4M8 12h8", man: "M3.500 5h17v11.500h-17zM9 20h6", song: "M3 10v4M6.500 7.500v9M10 4v16M13.500 8v8M17 6v12M20.500 10v4", thu_muc: "M3 9.700V19a1.500 1.500 0 0 0 1.500 1.500h12A1.500 1.500 0 0 0 18 19v-8a1.500 1.500 0 0 0-1.500-1.500H11L9.300 7.300A1.500 1.500 0 0 0 8.100 6.700H4.500A1.500 1.500 0 0 0 3 8.200zM17 4.500l-.6-2.300M19 6.500l2-2.300M20.300 8.700l2.500-.5", dai: "M12 7v5l3.300 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z", khung: "M4 4h16v16H4zM9 15l6-6M11.500 9H15v3.500M12.500 15H9v-3.500", bang_phim: "M3.500 10.500h17V19a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 19zM3.300 10.300l-.7-3L18.900 3.500l.7 3zM7 6.400l2.700 2.400M12 5.200l2.700 2.400M10.300 13.300v4.400l3.700-2.200z", hong: "M4 5h16v14H4zM8 5v14M16 5v14M4 9.700h4M4 14.300h4M16 9.700h4M16 14.300h4M10.500 10.500l3 3M13.500 10.500l-3 3",
};
const DAC = ["ve0", "k1", "k2", "phat", "dung", "vuong", "tro"];
const icon = (k) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "bt" + (DAC.includes(k) ? " dac" : "")); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", HINH[k]); s.append(p); return s; };
const TCT = { hoa: "Hoà cảnh", giay: "Bóng giấy", song: "Sóng trắng", song_trai: "Sóng từ trái", song_phai: "Sóng từ phải", chay_sang: "Cháy sáng", quat: "Quật ngang", mo_den: "Mờ đen", loe: "Loé trắng" };
const KIEU = { nghieng: "Nghiêng đậm", dung: "Đứng đậm", dung_nghieng: "Đứng đậm, ngả", viet: "Viết tay", phu_de: "Tròn đậm", nhan: "Nhãn mảnh", manh: "Mảnh", mont: "Montserrat mảnh", mont_dam: "Montserrat đậm", inter: "Inter" }, CO = { nghieng: 138, dung: 127, dung_nghieng: 127, viet: 83, phu_de: 64, nhan: 56, manh: 66, mont: 44, mont_dam: 44, inter: 62 };
const VAO = { cat: "Hiện ngay", phong_to: "Phóng to", bat_len: "Bật lên", truot_len: "Trượt lên", truot_xuong: "Trượt xuống", truot_trai: "Trượt từ phải", truot_phai: "Trượt từ trái", quet: "Rõ dần từng chữ", go: "Gõ con trỏ", va_cham: "Va chạm", lan: "Lăn vào", moc_len: "Mọc lên", lap_lanh: "Lấp lánh", khoi: "Rơi có khói", mo: "Mờ dần", tung_chu: "Hiện từng ký tự" };
const RA = { "": "Tự động", mo: "Mờ dần", vo_vun: "Vỡ vụn", truot_phai: "Trượt sang phải", cat: "Tắt ngay" };
const VAO_CHEN = { cat: "Cắt thẳng", hoa: "Hoà mờ", truot_len: "Trượt lên", truot_phai: "Trượt từ trái", truot_trai: "Trượt từ phải", bat: "Bật ra" }, RA_CHEN = { cat: "Cắt thẳng", hoa: "Hoà mờ", truot_xuong: "Trượt xuống", truot_trai: "Trượt sang trái" };
const KIEU_CHEN = { toan: "Đầy khung", o_tren: "Khung phía trên", dai_tren: "Dải phía trên", the: "Thẻ giữa khung", sticker: "Sticker" };
const TEN_LOAI = { doan: "Đoạn video chính", chu: "Chữ lớn", phu_de: "Phụ đề", chen: "Hình chèn", chuyen: "Chuyển cảnh", sfx: "Âm thanh", nhac: "Nhạc nền", the_ten: "Thẻ tên" };
const HANG = [["chu", "Chữ lớn", ["chu"]], ["phu_de", "Phụ đề", ["phu_de"]], ["chen", "Hình chèn", ["chen", "the_ten"]], ["chuyen", "Chuyển cảnh", ["chuyen"]], ["doan", "Video chính", ["doan"]], ["sfx", "Âm thanh", ["sfx"]], ["nhac", "Nhạc nền", ["nhac"]]];
const KHOANG = ["chu", "phu_de", "chen", "the_ten", "nhac", "phong", "lop"];      // các nhóm có luc và den

let K = null, ten = "", S = { thu_muc: [], du_an: [], am: { nhac: {}, sfx: {} } }, chon = null, tab = "du_an", ban = false, dangChay = false, tong = 0, dem = 0;
let truoc = [], sau = [], khoaCuoi = "", lucCuoi = 0;
let ban_xem = null, dangTai = false, henTai = 0, tepChen = {}, tepLop = {};
let LE = 165, U = 1, thieu = new Set(), SONG = {}, loiXem = "";      // U: số px của 1 điểm thiết kế, LE: chỗ bắt đầu giây 0 trên timeline
let z = 20, hut = true, kim = 0, DAI = {}, CANH = {}, thuMucXem = "", canhChon = "";

/* ===== Máy chủ ===== */
const goi = async (u, d) => { const r = await fetch(u, d ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) } : {}), j = await r.json(); if (j.loi && !("chay" in j)) throw Error(j.loi); return j; };
const taiDs = async () => { S = await goi("/api/tinh_trang"); return S; };
const cua = (t = ten) => S.du_an.find((d) => d.ten === t);

/* ===== Đọc và ghi kế hoạch ===== */
function tinhDoan() { let k = 0; for (const d of K.doan) { d.khung = Math.max(1, Math.round((d.den - d.tu) * FPS)); d._l = k / FPS; k += d.khung; d._g ??= ++dem; } tong = k / FPS; }
function doiMoc(x) {
  if (so(x)) return x;
  const m = /^(\w+)@([\d.]+)([+-][\d.]+)?$/.exec(x), ds = m ? K.doan.filter((d) => d.clip === m[1]) : [];
  if (!ds.length) return 0;
  const t = +m[2], xa = (d) => Math.max(d.tu - t, t - d.den, 0), d = ds.reduce((a, b) => (xa(b) < xa(a) ? b : a));
  return tron(kep(d._l + kep(t, d.tu, d.den) - d.tu + (+m[3] || 0), 0, tong));
}
function vaoKeHoach(g) {
  K = structuredClone(g); thieu = new Set(g.thieu ?? []);
  for (const k of ["phu_de", "chu", "chen", "lop", "nhac", "chuyen", "phong", "sfx", "the_ten", "logo_doi"]) K[k] ??= [];
  tinhDoan();
  for (const k of [...KHOANG, "chuyen", "sfx"]) if (k !== "phu_de") for (const x of K[k]) { for (const q of ["luc", "den", "gan"]) if (q in x && !(k === "nhac" && x[q] === 9999)) x[q] = doiMoc(x[q]); for (const d of x.dong ?? []) for (const q of ["luc", "gach"]) if (q in d) d[q] = doiMoc(d[q]); }
  K.logo_doi = K.logo_doi.map((p) => p.map(doiMoc));
  const pd = K.phu_de.map(([a, c]) => ({ luc: doiMoc(a), chu: c })).sort((a, b) => a.luc - b.luc);
  K.phu_de = pd.map((p, i) => ({ ...p, den: pd[i + 1]?.luc ?? tong })).filter((p) => p.chu && p.den > p.luc);
}
function raKeHoach() {
  const r = structuredClone(K), pd = [];
  K.phu_de.sort((a, b) => a.luc - b.luc);
  K.phu_de.forEach((p, i) => { pd.push([tron(p.luc), p.chu]); const n = K.phu_de[i + 1]?.luc ?? tong; if (n - p.den > 0.02) pd.push([tron(p.den), ""]); });
  r.phu_de = pd;
  r.doan = r.doan.map(({ khung, _l, _g, ...d }) => d);
  const dung = new Set([...r.doan, ...r.chen].map((x) => x.clip));
  for (const k of Object.keys(r.clip)) if (k[0] === "m" && !dung.has(k)) delete r.clip[k];
  return Object.fromEntries(["phu_de", "chu", "chen", "lop", "nhac", "chuyen", "phong", "sfx", "the_ten", "doan", "clip", "phu_de_y", "vien_phu_de", "logo_mau", "logo_doi", "ket", "lufs"].filter((k) => k in r).map((k) => [k, r[k]]).concat([["ten", ten]]));
}

/* ===== Sửa, hoàn tác ===== */
function doi(viec, khoa_ = "", o = {}) {
  const n = Date.now();
  if (!khoa_ || khoa_ !== khoaCuoi || n - lucCuoi > 900) { truoc.push(JSON.stringify(K)); if (truoc.length > 80) truoc.shift(); sau = []; }
  khoaCuoi = khoa_; lucCuoi = n;
  viec(); ban = true; capNhat(o);
}
function luiToi(a, b) { if (!a.length || !K) return; b.push(JSON.stringify(K)); K = JSON.parse(a.pop()); khoaCuoi = ""; ban = true; if (chon && !K[chon.l]?.[chon.i]) chon = null; capNhat(); }
function capNhat(o = {}) {
  tinhDoan(); if (kim > tong) toi(tong - 0.05);
  veTimeline(); if (!o.giuBang) veBang(); if (!o.giuChinh) veChinh(); veTren(); dayXem(); henChuanBi(o.cham); if (XEM.dangPhat()) henTieng();
}

/* Sau khi video chính đổi: dời chữ, phụ đề, âm thanh... theo đúng câu nói của chúng */
function doiDoan(viec, o) {
  doi(() => {
    const cu = K.doan.map((d) => ({ ...d })), tongCu = tong;
    viec(); tinhDoan();
    const moi = new Map(K.doan.map((d) => [d._g, d])), o_ = (t) => { let i = cu.length - 1; while (i > 0 && cu[i]._l > t + 1e-4) i--; return i; };
    const nguon = (i, t) => cu[i].tu + t - cu[i]._l;
    const dung = (t) => { const i = o_(t), c = moi.get(cu[i]._g), s = nguon(i, t); return c && s >= c.tu - 0.3 && s <= c.den + 0.02 ? c._l + Math.max(0, s - c.tu) : null; };
    const xuoi = (t) => { const k = o_(t); for (let i = k; i < cu.length; i++) { const c = moi.get(cu[i]._g), s = i === k ? nguon(i, t) : cu[i].tu; if (c && s < c.den - 1e-3) return c._l + Math.max(0, s - c.tu); } return null; };
    const nguoc = (t) => { const k = o_(t - 0.002); for (let i = k; i >= 0; i--) { const c = moi.get(cu[i]._g), s = i === k ? nguon(i, t) : cu[i].den; if (c && s > c.tu + 1e-3) return c._l + Math.min(s, c.den) - c.tu; } return null; };
    const doan_ = (a, b) => { let x = xuoi(a), y = nguoc(b); if (x == null || y == null) return null; if (y <= x) { if (dung(a) == null) return null; y = x + b - a; } return y - x < 0.1 ? null : [tron(x), tron(Math.min(y, tong))]; };
    const gan = [];
    for (const k of KHOANG) K[k] = K[k].filter((x) => {
      if (k === "nhac" && x.den >= tongCu - 0.02) { if (x.luc > 0.02) { const a = xuoi(x.luc); if (a == null) return false; x.luc = tron(a); } if (x.den !== 9999) x.den = tron(tong); return true; }
      const r = doan_(x.luc, x.den); if (!r) return false;
      if (k === "chen" && x.tu != null && dung(x.luc) == null) x.tu = tron(x.tu + Math.max(0, x.den - x.luc - (r[1] - r[0])));
      if (k === "chu") { gan.push([x.luc, r[0]]); for (const d of x.dong) for (const q of ["luc", "gach"]) if (q in d) d[q] = kep(tron(xuoi(d[q]) ?? r[0]), r[0], r[1]); }
      [x.luc, x.den] = r; return true;
    });
    K.sfx = K.sfx.filter((x) => { const a = dung(x.luc); if (a == null) return false; x.luc = tron(a); if (x.gan != null) { const g = gan.find((p) => Math.abs(p[0] - x.gan) < 0.02); if (!g) return false; x.gan = g[1]; } return true; });
    K.chuyen = K.chuyen.filter((x) => { const i = o_(x.luc + 0.02), c = moi.get(cu[i]._g); if (!c) return false; x.luc = tron(c._l + Math.max(0, x.luc - cu[i]._l)); return x.luc > 0.1; });
    K.logo_doi = K.logo_doi.map(([a, b]) => doan_(a, b)).filter(Boolean);
  }, "", o);
}

/* ===== Khung xem ===== */
const khoaChen = (c) => [c.anh ? c.tep : K.clip[c.clip]?.file, c.tu, c.toc_do, c.mau ?? K.clip[c.clip]?.mau].join("|"), daiChen = (c) => c.den - c.luc;
const dauDoan = () => K.doan.map((d) => [K.clip[d.clip].file, d.tu, d.khung, K.clip[d.clip].mau].join("|")).join("\n");
function thuocTinh() {      // giống bước 2 của dung.py
  const chan = K.chu.filter((c) => c.thay_phu_de ?? true).map((c) => [c.luc, c.den]);
  let pd = K.phu_de.map((p) => ({ ...p }));
  for (const p of pd) for (const [a, b] of chan) if (a - 0.05 <= p.luc && p.luc < b - 0.05 && p.den - b > 0.35) p.luc = b;
  pd = pd.filter((p) => !chan.some(([a, b]) => a - 0.05 <= p.luc && p.luc < b - 0.05));
  for (const p of pd) for (const [a] of chan) if (p.luc < a && a < p.den) p.den = a;
  for (const n of K.the_ten) if (n.day_phu_de) for (const p of pd) if (p.luc < n.den && n.luc < p.den) p.y = (n.y ?? 0.77) - 0.045;
  const nen = ban_xem.dau === dauDoan() ? { tong, doan: K.doan } : ban_xem;      // chưa cắt xong hình mới thì giữ hình cũ
  return { tong: nen.tong, doan: nen.doan.map(({ _l, khung, z0, z1, x, y, x1, y1 }) => ({ luc: _l, khung, x1, y1, z0: z0 ?? undefined, z1: z1 ?? undefined, x: x ?? undefined, y: y ?? undefined })), chen: K.chen.map((c) => ({ ...c, tep: tepChen[khoaChen(c)]?.tep })).filter((c) => c.tep), chu: K.chu, phu_de: pd, phong: K.phong, lop: K.lop.map((l) => (l.anh ? { ...l, anh: l.anh.map((a) => tepLop[a]).filter(Boolean) } : l)), chuyen: K.chuyen, nguoi: [], the_ten: K.the_ten, phu_de_y: K.phu_de_y ?? 0.7515, phu_de_kieu: K.phu_de_kieu ?? "phu_de", vien_phu_de: !!K.vien_phu_de, ket: K.ket ?? "ho_den", logo_mau: K.logo_mau ?? "den", logo_doi: K.logo_doi };
}
let henDay = 0;
function dayXem() { if (!ban_xem || ban_xem.ten !== ten || henDay) return; henDay = requestAnimationFrame(() => { henDay = 0; if (ban_xem && K) { XEM.dat(`/xem/${ten}/${ban_xem.ver}`, structuredClone(thuocTinh())); veChon(); } }); }
const canChuanBi = () => !ban_xem || ban_xem.ten !== ten || ban_xem.dau !== dauDoan() || K.chen.some((c) => { const t = tepChen[khoaChen(c)]; return !t || (!c.anh && t.dai < daiChen(c) - 0.02); });
function henChuanBi(cham) { clearTimeout(henTai); if (K && canChuanBi()) henTai = setTimeout(chuanBi, cham ? 1300 : 500); }
let henHinh = 0;
function doiHinh() {      // bản xem đã có nhưng trình duyệt còn nạp font và hình: báo cho người dùng, đừng để khung đen im lặng
  clearInterval(henHinh); const o = $("dangxem"), t0 = Date.now();
  henHinh = setInterval(() => {
    if (dangTai) return clearInterval(henHinh);
    const v = document.querySelector("#may video"); if (v?.readyState >= 2) { clearInterval(henHinh); o.hidden = true; if (!XEM.dangPhat()) XEM.toi(kim); return; }
    o.hidden = false; o.textContent = Date.now() - t0 < 20000 ? "Đang mở hình" : "Máy đang bận nên hình lên chậm. Đợi thêm hoặc bấm F5 để tải lại.";
  }, 300);
}
async function chuanBi() {
  if (dangTai) return; dangTai = true;
  const gui = raKeHoach(), dau = dauDoan(), ks = K.chen.map((c) => [khoaChen(c), daiChen(c)]), lp = K.lop.map((l) => l.anh ?? []), doan = K.doan.map((d) => ({ ...d })), t0 = ten;
  const o = $("dangxem"); o.hidden = false; o.textContent = "Đang chuẩn bị khung xem";
  const dong = setInterval(async () => { const p = await goi("/api/xem").catch(() => null); if (p && dangTai) o.textContent = `Đang chuẩn bị khung xem ${Math.round(p.p * 100)}%`; }, 700);
  let loi = "";
  try {
    const r = await goi("/api/xem", gui);
    if (t0 === ten) {
      ks.forEach(([k, d], i) => { if (!(tepChen[k]?.dai > d)) tepChen[k] = { tep: r.chen[i], dai: d }; });
      lp.forEach((a, i) => a.forEach((x, j) => (tepLop[x] = r.lop[i][j])));
      const moi = ban_xem?.ver !== r.ver || ban_xem?.ten !== ten;
      ban_xem = { ten, ver: r.ver, dau, doan, tong: r.tong }; loiXem = ""; veTrong();
      if (moi) await taiBanXem();
      dayXem(); if (moi) { setTimeout(() => XEM.toi(kim + 1 / FPS), 80); setTimeout(() => XEM.dangPhat() || XEM.toi(kim), 500); }
    }
  } catch (x) { loi = x.message; }
  clearInterval(dong); dangTai = false; o.hidden = !loi; if (loi) { o.textContent = "Chưa tạo được khung xem"; if (loi !== loiXem) hopLoi("Chưa tạo được khung xem", loi, chuanBi); loiXem = loi; veTrong(); } else if (K) doiHinh();
  if (!loi && K && canChuanBi()) henChuanBi();
}
let anhDai = null;
async function taiBanXem() {
  const g = `/xem/${ten}/${ban_xem.ver}`, im = new Image(); im.src = g + "/dai.jpg";
  await Promise.all([im.decode().then(() => (anhDai = im)).catch(() => (anhDai = null)), tieng.taiGiong(g + "/giong.wav").catch(() => {})]);
  veHinhDoan(); if (XEM.dangPhat()) henTieng();
}
const giayXem = (d, t) => { const c = ban_xem?.doan.find((x) => x.clip === d.clip && t >= x.tu - 0.02 && t <= x.den + 0.02); return c ? c._l + t - c.tu : null; };

/* ===== Âm thanh khi xem: giọng, nhạc hạ theo giọng, sound effect, cùng công thức với dung.py ===== */
const tieng = {
  ac: null, kho: {}, giong: null, muc: 0.12, nen: null, ds: [], t0: 0, c0: 0, tat: false, song: null,
  mo() { if (!this.ac) { this.ac = new AudioContext(); this.ra = this.ac.createGain(); const n = this.ac.createDynamicsCompressor(); n.threshold.value = -6; n.ratio.value = 12; n.attack.value = 0.004; n.release.value = 0.08; this.ra.connect(n).connect(this.ac.destination); this.ra.gain.value = this.tat ? 0 : 2; } return this.ac; },
  async nap(u) { return (this.kho[u] ??= fetch(u).then((r) => { if (!r.ok) throw Error(); return r.arrayBuffer(); }).then((b) => this.mo().decodeAudioData(b)).then((b) => { const x = b.getChannelData(0); let d = 0, s = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > d) d = v; s += v * v; } let k = 0; while (k < x.length && Math.abs(x[k]) <= 0.02 * d) k++; return { b, dinh: d || 1, rms: Math.sqrt(s / x.length) || 1, bo: k / b.sampleRate }; }).catch((x) => { delete this.kho[u]; throw x; })); },
  async taiGiong(u) {
    const b = await this.nap(u); for (const k of Object.keys(this.kho)) if (k.startsWith("/xem/") && k !== u) delete this.kho[k];
    const x = b.b.getChannelData(0), n = Math.round(b.b.sampleRate / 50), e_ = new Float32Array(Math.ceil(x.length / n)); let s = 0, c = 0;
    for (let i = 0; i < e_.length; i++) { let q = 0, m = 0; for (let j = i * n; j < Math.min(x.length, (i + 1) * n); j++, m++) q += x[j] * x[j]; e_[i] = Math.sqrt(q / Math.max(1, m)); if (e_[i] > 0.03) { s += q; c += m; } }
    this.muc = c ? Math.sqrt(s / c) : 0.1; this.song = e_; this.giong = b;
    const h = new Float32Array(Math.ceil(e_.length / 5)); let v = 0; for (let i = 0; i < h.length; i++) { const co = e_.slice(i * 5, i * 5 + 5).some((q) => q > 0.03) ? 1 : 0; v += (co - v) * 0.6; h[i] = 1 - 0.37 * Math.min(1, v * 1.5); } this.ha = h;
  },
  dung() { for (const n of this.ds) try { n.stop(); } catch {} this.ds = []; this.chay = false; },
  async bat(t) {
    this.dung(); const ac = this.mo(); if (ac.state === "suspended") await ac.resume();
    const viec = [...K.nhac.map((m) => this.nap("/nghe?nhom=nhac&bai=" + encodeURIComponent(m.file)).then((b) => ({ m, b }), () => null)), ...K.sfx.map((s) => this.nap("/nghe?nhom=sfx&bai=" + encodeURIComponent(s.ten)).then((b) => ({ s, b }), () => null))], lan = (this.lan = (this.lan ?? 0) + 1);
    const ds = (await Promise.all(viec)).filter(Boolean); if (lan !== this.lan || !XEM.dangPhat()) return;
    t = XEM.luc(); const c = ac.currentTime + 0.04; this.t0 = t; this.c0 = c; this.chay = true;
    const noi = (b, g) => { const n = ac.createBufferSource(), v = ac.createGain(); n.buffer = b.b; v.gain.value = g; n.connect(v).connect(this.ra); this.ds.push(n); return [n, v]; };
    if (this.giong && t < this.giong.b.duration) noi(this.giong, 1)[0].start(c, t);
    for (const { m, s, b } of ds) {
      if (m) {
        const a = m.luc, k = Math.min(tong, m.den), g = (this.muc * 10 ** ((m.db ?? -14) / 20)) / b.rms; if (t >= k - 0.05) continue;
        const [n, v] = noi(b, g), bo = m.bo_dau ?? 0, tu = Math.max(t, a), r = m.ra ?? 0.8, w = m.vao ?? 0.3; n.loop = b.b.duration - bo < k - a; n.loopStart = bo; n.loopEnd = b.b.duration;
        const N = Math.max(2, Math.ceil((k - tu) * 10)), q = new Float32Array(N); for (let i = 0; i < N; i++) { const x = tu + ((k - tu) * i) / (N - 1); q[i] = g * (this.ha?.[Math.floor(x * 10)] ?? 1) * kep((x - a) / Math.max(0.01, w), 0, 1) * kep((k - x) / Math.max(0.01, r), 0, 1); }
        v.gain.setValueCurveAtTime(q, c + tu - t, k - tu); n.start(c + tu - t, bo + ((tu - a) % Math.max(0.1, b.b.duration - bo))); n.stop(c + k - t);
      } else { const a = Math.max(0, s.luc - (s.som ?? 0)), d = Math.min(b.b.duration - b.bo, s.dai ?? 99); if (t >= a + d - 0.02) continue; const [n] = noi(b, (this.muc * 3.2 * 10 ** ((s.db ?? -7) / 20)) / b.dinh), q = Math.max(0, t - a); n.start(c + Math.max(0, a - t), b.bo + q, d - q); }
    }
  },
  thu: null, nguonThu: "",
  async nghe(nhom, bai, nut) {
    const cu = this.nguonThu; this.thu?.pause(); this.nguonThu = ""; veNghe(); if (cu === nhom + bai) return;
    XEM.dung(); this.thu = new Audio(`/nghe?nhom=${nhom}&bai=${encodeURIComponent(bai)}`); this.nguonThu = nhom + bai; this.thu.volume = 0.8; this.thu.onended = () => { this.nguonThu = ""; veNghe(); }; this.thu.ontimeupdate = veNghe; veNghe(); this.thu.play().catch(() => bao("Không phát được âm thanh này."));
  },
};
let henT = 0; const henTieng = () => { clearTimeout(henT); henT = setTimeout(() => XEM.dangPhat() && tieng.bat(), 250); };

/* ===== Đầu phát ===== */
function toi(t, cuon = true) { kim = kep(t, 0, Math.max(0, tong - 1 / FPS)); XEM.toi(kim); veKim(cuon); if (XEM.dangPhat()) henTieng(); }
function veKim(cuon) {
  const gl = document.getElementById("gyluc"), co = dangSua(); if (gl) gl.textContent = phut(kim);
  const k = $("kim"), t = phut(co ? kim : 0), d = phut(co ? tong : 0); if (k) k.style.left = kim * z + "px";
  $("gio").textContent = `${t} / ${d}`; $("tlt").replaceChildren(...(co ? [e("b", { textContent: t }), " / " + d] : [])); veChon();
  if (cuon && k) { const c = $("cuon"), x = LE + kim * z; if (x > c.scrollLeft + c.clientWidth - 30 || x < c.scrollLeft + LE + 8) c.scrollLeft = x - (XEM.dangPhat() ? LE + 40 : c.clientWidth / 2); }
}
const batTat = () => { if (!K || !ban_xem || !dangSua()) return; tieng.mo(); tieng.thu?.pause(); tieng.nguonThu = ""; veNghe(); if (XEM.dangPhat()) XEM.dung(); else { if (kim > tong - 0.1) toi(0); XEM.phat(); } };

/* ===== Timeline ===== */
const vuaKhung = () => Math.max(2, ($("cuon").clientWidth - LE - 9 * U) / Math.max(1, dangSua() ? tong : 41.5)), tinhZ = () => { const v = +$("zoom").value / 100, a = vuaKhung(); z = a * Math.pow(Math.max(1, 220 / a), v); };
function phong(v, tam) { const c = $("cuon"), t = tam == null ? kim : (tam + c.scrollLeft - LE) / z, x = tam ?? LE + kim * z - c.scrollLeft; $("zoom").value = kep(v, 0, 100); $("zoom").style.setProperty("--p", $("zoom").value + "%"); veTimeline(); c.scrollLeft = LE + t * z - x; }
const DAI_SFX = (s) => Math.min(s.dai ?? 99, S.am.sfx[s.ten]?.dai ?? 0.5);
const viTri = (l, o) => (l === "doan" ? [o._l, o._l + o.khung / FPS] : l === "chuyen" ? [o.luc - 0.25, o.luc + 0.25] : l === "sfx" ? [o.luc, o.luc + DAI_SFX(o)] : [o.luc, Math.min(o.den, tong)]);
const nhanKhoi = (l, o) => ({ chu: () => o.dong.map((d) => (d.doan ?? [d]).map((m) => m.chu).join(" ")).join(" "), phu_de: () => o.chu.replace(/[*^]/g, ""), chen: () => (o.anh ? "Ảnh" : tenTep(K.clip[o.clip]?.file)), the_ten: () => "Thẻ tên: " + o.ten, chuyen: () => TCT[o.kieu] ?? o.kieu, sfx: () => dep(o.ten), nhac: () => dep(o.file), doan: () => "" })[l]();
const tenTep = (f = "") => f.split(/[\\/]/).pop();
const rongKhoi = (l, a, b) => Math.max(["sfx", "chuyen"].includes(l) ? 22 * U : 4, (b - a) * z - 3 * U);
function veTimeline() {
  const ray = $("ray"), co = dangSua(), T = co ? tong : 41.5; ray.classList.toggle("vang", !K);
  tinhZ(); const W = T * z + 9 * U, buoc = [0.5, 1, 2, 5, 10, 15, 30, 60].find((b) => b * z >= 130 * U) ?? 120, th = e("div", { id: "thuoc", style: `width:${W}px` });
  for (let i = 0; (i * buoc) / 5 <= T; i++) { const t = (i * buoc) / 5, l = i % 5 === 0; th.append(e("i", { className: l ? "l" : "", style: `left:${t * z}px` })); if (l && (t * z < W - 16 * U || !i)) th.append(e("span", { style: `left:${t * z}px`, textContent: buoc < 1 ? phut(t) : `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}` })); }
  if (co) th.onpointerdown = (v) => { if (v.button) return; th.setPointerCapture(v.pointerId); const m = (q) => toi((q.clientX - th.getBoundingClientRect().left) / z, false); m(v); th.onpointermove = m; th.onpointerup = th.onpointercancel = () => (th.onpointermove = null); };
  const con = [e("div", { className: "ten", id: "gocr" }), th];
  for (const [k, nhan, loai] of HANG) {
    const h = e("div", { className: "hangt " + k, style: `width:${W}px` });
    if (co) {
      for (const l of loai) K[l].forEach((o, i) => {
        const [a, b] = viTri(l, o), w = rongKhoi(l, a, b), mat = ["doan", "chen"].includes(l) && thieu.has(o.clip), chu_ = nhanKhoi(l, o);
        const n = e("div", { className: ["k", l, ["chuyen", "sfx"].includes(l) && "d", w < 26 * U && "hep", mat && "thieu", chon?.l === l && chon.i === i && "chon"].filter(Boolean).join(" "), title: `${mat ? "Không còn tệp gốc: " + tenTep(K.clip[o.clip]?.file) + ". " : ""}${chu_ || "Đoạn " + (i + 1)}, ${phut(a)} đến ${phut(b)}`, style: `left:${a * z}px;width:${w}px` },
          mat ? icon(l === "doan" ? "hong" : "canh_bao") : ["doan", "nhac"].includes(l) ? e("canvas") : w > 34 * U && !["chuyen", "sfx"].includes(l) ? e("span", { textContent: chu_ }) : null, l === "doan" && w > 34 * U && e("b", { textContent: i + 1 }));
        n.onpointerdown = (v) => keo(v, n, l, i); h.append(n);
      });
      if (k === "chen" && tab === "canh" && canhChon) { const x = CANH[thuMucXem]?.find((c) => c.duong === canhChon); if (x) h.append(e("i", { id: "cho_chen", style: `left:${kim * z}px;width:${Math.max(6, Math.min(2, tong - kim, x.dai - 0.1) * z)}px` })); }
      h.addEventListener("pointerdown", (v) => { if (v.target === h && !v.button) { chonMuc(null); toi((v.clientX - h.getBoundingClientRect().left) / z, false); } });
    }
    con.push(e("div", { className: "ten", textContent: nhan }), h);
  }
  ray.replaceChildren(...con);
  if (co) { const kn = e("div", { id: "kim" }); th.append(kn); kn.style.height = ray.offsetHeight - 22 * U + "px"; veHinhDoan(); veHinhNhac(); veCo(); }
  veKim(false);
}
const khungVe = (c) => { const n = c.parentNode, w = n.clientWidth, h = n.clientHeight, r = Math.min(devicePixelRatio || 1, 16000 / Math.max(1, w)), g = c.getContext("2d"); c.width = Math.max(1, w * r); c.height = Math.max(1, h * r); c.style.width = w + "px"; g.scale(r, r); return [g, w, h]; };
function veHinhDoan() {      // dải hình trong từng đoạn; phóng timeline lên thì thêm sóng giọng nói để cắt cho đúng câu
  if (!K || !dangSua()) return; const song = +$("zoom").value > 4;
  document.querySelectorAll("#ray .k.doan").forEach((n, i) => {
    const c = n.querySelector("canvas"), d = K.doan[i]; if (!c || !d) return; const [g, w, h] = khungVe(c), rong = (h * 36) / 64; g.fillStyle = "#24262b"; g.fillRect(0, 0, w, h); if (!ban_xem) return;
    if (anhDai) for (let x = 0; x < w; x += rong) { const t = giayXem(d, d.tu + (x + 4) / z); if (t != null) g.drawImage(anhDai, Math.min(Math.floor(t * 2), anhDai.width / 36 - 1) * 36, 0, 36, 64, x, 0, rong, h); }
    if (song && tieng.song) { const s = h * 0.3; g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(0, h - s, w, s); g.fillStyle = "#fff"; for (let x = 0; x < w; x += 2) { const t = giayXem(d, d.tu + x / z); if (t == null) continue; const v = Math.min(s, (tieng.song[Math.floor(t * 50)] ?? 0) * s * 4.2); g.fillRect(x, h - v, 1.4, v); } }
  });
}
function veHinhNhac() {
  if (!K || !dangSua()) return;
  document.querySelectorAll("#ray .k.nhac").forEach((n, i) => {
    const m = K.nhac[i], c = n.querySelector("canvas"), s = m && SONG[m.file]; if (!c || !m) return; const [g, w, h] = khungVe(c); g.fillStyle = "#c3a1f5"; if (!s?.length) { g.globalAlpha = 0.6; g.fillRect(0, h / 2 - 0.5, w, 1); return; }
    const bo = (m.bo_dau ?? 0) * 5, dai = Math.max(5, s.length - bo); for (let x = 3; x < w - 3; x += 5) { const v = Math.max(2, ((s[Math.floor(bo + (((x / z) * 5) % dai))] ?? 0) / 99) ** 1.8 * h * 0.78); g.fillRect(x, (h - v) / 2, 2, v); }
  });
}
function chonMuc(m, o = {}) { chon = m; document.querySelectorAll("#ray .k.chon").forEach((n) => n.classList.remove("chon")); if (m) { const h = [...document.querySelectorAll(`#ray .k.${m.l}`)][m.i]; h?.classList.add("chon"); } veChinh(); if (!o.giuBang) veBang(); veTren(); veChon(); }
const mucHut = (l, i) => { const p = [0, tong, kim]; for (const d of K.doan) p.push(d._l); for (const q of ["chu", "chen", "phu_de", "sfx"]) K[q].forEach((o, j) => { if (q !== l || j !== i) p.push(o.luc, ...(o.den && q !== "sfx" ? [o.den] : [])); }); return p; };
const hutVao = (t, ds) => { if (!hut) return t; let g = t, x = 7 / z; for (const p of ds) if (Math.abs(p - t) < x) { x = Math.abs(p - t); g = p; } return g; };

function diMuc(l, o, a) {      // dời cả khối; chữ lớn kéo theo tiếng, cú phóng mặt và rung đi kèm
  const d = a - o.luc;
  if (l === "chu") {
    const trongKhoi = (p) => p.luc >= o.luc - 0.05 && p.luc < o.den;
    for (const s of K.sfx) if (s.gan != null && Math.abs(s.gan - o.luc) < 0.02) { s.luc = tron(Math.max(0, s.luc + d)); s.gan = tron(a); }
    for (const p of [...K.phong, ...K.lop.filter((q) => q.kieu === "rung")]) if (trongKhoi(p)) { p.luc = tron(p.luc + d); p.den = tron(p.den + d); }
    for (const g of o.dong) for (const q of ["luc", "gach"]) if (q in g) g[q] = tron(g[q] + d);
  }
  o.luc = tron(a); if (o.den != null && o.den !== 9999) o.den = tron(o.den + d);
}
function datDau(l, o, a) { if (l === "chen" && o.tu != null) o.tu = tron(Math.max(0, o.tu + (a - o.luc) * (o.toc_do ?? 1))); if (l === "chu") { for (const s of K.sfx) if (s.gan != null && Math.abs(s.gan - o.luc) < 0.02) s.gan = tron(a); for (const g of o.dong) if (g.luc != null && g.luc < a) g.luc = tron(a); } o.luc = tron(a); }
const gioiHan = (l, i) => { if (l !== "phu_de") return [0, tong]; const p = K.phu_de; return [p[i - 1]?.den ?? 0, p[i + 1]?.luc ?? tong]; };
const daiClip = (c) => DAI[K.clip[c]?.file] ?? Infinity;

function keo(v, n, l, i) {
  if (v.button) return; v.stopPropagation(); if (chon?.l !== l || chon.i !== i) chonMuc({ l, i });
  const o = K[l][i], [a0, b0] = viTri(l, o), bb = n.getBoundingClientRect(), d = ["chuyen", "sfx"].includes(l), mep = d || bb.width < 26 * U ? "" : v.clientX - bb.left < 10 ? "trai" : bb.right - v.clientX < 10 ? "phai" : "", x0 = v.clientX, ds = mucHut(l, i), [g0, g1] = gioiHan(l, i); let a = a0, b = b0, di = false, cho = -1, moc = null;
  n.setPointerCapture(v.pointerId);
  n.onpointermove = (q) => {
    if (!di && Math.abs(q.clientX - x0) < 4) return; di = true; n.classList.add("di"); const dt = (q.clientX - x0) / z;
    if (l === "doan") {
      if (mep === "trai") { a = kep(a0 + dt, a0 - o.tu, b0 - 0.15); n.style.left = a * z + "px"; n.style.width = (b0 - a) * z + "px"; }
      else if (mep === "phai") { b = kep(b0 + dt, a0 + 0.15, a0 + daiClip(o.clip) - o.tu); n.style.width = (b - a0) * z + "px"; }
      else { const t = (q.clientX - $("thuoc").getBoundingClientRect().left) / z; cho = K.doan.findIndex((s) => t < s._l + s.khung / FPS / 2); if (cho < 0) cho = K.doan.length; moc ??= n.parentNode.appendChild(e("div", { id: "chencho" })); moc.style.left = (K.doan[cho]?._l ?? tong) * z - 1 + "px"; n.style.transform = `translateX(${q.clientX - x0}px)`; }
    } else {
      if (mep === "trai") a = kep(hutVao(a0 + dt, ds), Math.max(g0, l === "chen" && o.tu != null ? a0 - o.tu / (o.toc_do ?? 1) : 0), b0 - 0.1);
      else if (mep === "phai") b = kep(hutVao(b0 + dt, ds), a0 + 0.1, Math.min(g1, l === "chen" && !o.anh ? a0 + (daiClip(o.clip) - o.tu) / (o.toc_do ?? 1) : tong));
      else if (l === "chuyen") { const t = o.luc + dt, c = K.doan.slice(1).map((s) => s._l); const g = c.length ? c.reduce((p, s) => (Math.abs(s - t) < Math.abs(p - t) ? s : p)) : t; a = Math.abs(g - t) < 0.6 || hut ? g - 0.25 : t - 0.25; b = a + 0.5; }
      else { const w = b0 - a0; let t = hutVao(a0 + dt, ds); if (t === a0 + dt && !d) t = hutVao(b0 + dt, ds) - w; a = kep(t, g0, Math.max(g0, g1 - (d ? 0.05 : w))); b = a + w; }
      n.style.left = a * z + "px"; n.style.width = rongKhoi(l, a, b) + "px";
    }
    $("tlt").textContent = l === "doan" && cho >= 0 ? "Thả để đổi thứ tự" : `${phut(a, 2)} đến ${phut(b, 2)}, dài ${(b - a).toFixed(2)} giây`;
  };
  n.onpointerup = n.onpointercancel = (q) => {
    n.onpointermove = n.onpointerup = n.onpointercancel = null; moc?.remove(); if (!di) { if (l !== "doan" || !mep) toi((q.clientX - $("thuoc").getBoundingClientRect().left) / z, false); return; }
    if (q.type === "pointercancel") return veTimeline();
    if (l === "doan") {
      if (mep) doiDoan(() => { if (mep === "trai") o.tu = tron(Math.max(0, o.tu + a - a0)); else o.den = tron(o.den + b - b0); });
      else if (cho >= 0 && cho !== i && cho !== i + 1) { doiDoan(() => { K.doan.splice(i, 1); K.doan.splice(cho > i ? cho - 1 : cho, 0, o); }); chonMuc({ l, i: K.doan.indexOf(o) }); } else veTimeline();
    } else doi(() => { if (l === "chuyen") o.luc = tron(a + 0.25); else if (mep === "trai") datDau(l, o, a); else if (mep === "phai") o.den = tron(b); else diMuc(l, o, a); if (l === "phu_de") { K.phu_de.sort((x, y) => x.luc - y.luc); chon.i = K.phu_de.indexOf(o); } });
  };
}

function tachTai() {
  if (!dangSua()) return; const l = ["chen", "phu_de"].includes(chon?.l) ? chon.l : "doan", ds = K[l], i = l === "doan" ? ds.findIndex((d) => kim > d._l + 0.06 && kim < d._l + d.khung / FPS - 0.06) : chon.i, o = ds[i]; if (!o) return;
  if (l === "doan") doi(() => { const s = tron(o.tu + Math.round((kim - o._l) * FPS) / FPS), q = (s - o.tu) / (o.den - o.tu), zg = o.z0 != null && o.z1 != null ? tron(o.z0 + (o.z1 - o.z0) * q) : null, m = { ...o, tu: s, _g: ++dem }; if (zg != null) { m.z0 = zg; o.z1 = zg; } o.den = s; ds.splice(i + 1, 0, m); chon = { l, i: i + 1 }; });
  else { if (kim <= o.luc + 0.06 || kim >= o.den - 0.06) return; doi(() => { const m = { ...o, luc: tron(kim) }; if (l === "chen") { if (o.tu != null) m.tu = tron(o.tu + (kim - o.luc) * (o.toc_do ?? 1)); m.vao = "cat"; o.ra = "cat"; } else { const t = o.chu.split(" "), c = kep(Math.round((t.length * (kim - o.luc)) / (o.den - o.luc)), 1, Math.max(1, t.length - 1)); if (t.length > 1) { m.chu = t.slice(c).join(" "); o.chu = t.slice(0, c).join(" "); } } o.den = tron(kim); ds.splice(i + 1, 0, m); chon = { l, i: i + 1 }; }); }
}
function xoaMuc() {
  if (!dangSua() || !chon) return; const { l, i } = chon, o = K[l][i];
  if (l === "doan") { if (K.doan.length < 2) return bao("Video chính phải còn ít nhất một đoạn."); chon = null; return doiDoan(() => K.doan.splice(i, 1)); }
  chon = null;
  doi(() => {
    K[l].splice(i, 1);
    if (l === "chu") { const tr = (p) => p.luc >= o.luc - 0.05 && p.luc < o.den; K.sfx = K.sfx.filter((s) => s.gan == null || Math.abs(s.gan - o.luc) > 0.02); K.phong = K.phong.filter((p) => !tr(p)); K.lop = K.lop.filter((p) => p.kieu !== "rung" || !tr(p)); }
    if (l === "chuyen") K.sfx = K.sfx.filter((s) => s.gan != null || Math.abs(s.luc - o.luc) > 0.4);
  });
}
function nhanDoi() {
  if (!dangSua() || !chon || chon.l === "nhac") return; const { l, i } = chon, o = structuredClone(K[l][i]);
  if (l === "doan") { o._g = ++dem; doiDoan(() => K.doan.splice(i + 1, 0, o)); return chonMuc({ l, i: i + 1 }); }
  const w = l === "sfx" ? DAI_SFX(o) : l === "chuyen" ? 1 : o.den - o.luc, a = kep(o.luc + w + 0.05, 0, tong - Math.min(w, 0.2)); if (l === "phu_de" && gioiHan(l, i)[1] - a < 0.15) return bao("Không còn chỗ trống sau phụ đề này.");
  doi(() => { const d = a - o.luc; delete o.gan; o.luc = tron(a); if (o.den) o.den = tron(Math.min(o.den + d, l === "phu_de" ? gioiHan(l, i)[1] : tong)); for (const g of o.dong ?? []) if (g.luc != null) g.luc = tron(g.luc + d); K[l].splice(i + 1, 0, o); chon = { l, i: i + 1 }; });
}
const them = (l, o) => { doi(() => { K[l].push(o); K[l].sort((a, b) => a.luc - b.luc); chon = { l, i: K[l].indexOf(o) }; }); };

/* ===== Chọn và kéo ngay trên khung xem ===== */
const dangHien = (o) => kim >= o.luc - 0.02 && kim < o.den;
const doChu = document.createElement("canvas").getContext("2d"), FX = { nghieng: "XNghieng", dung: "XDung", dung_nghieng: "XDung", viet: "XViet", phu_de: "XPhuDe", nhan: "XNhan", manh: "XManh" };
const rongChu = (s, kieu, co) => { doChu.font = `100px ${FX[kieu] ?? "Montserrat,Inter"},"Segoe UI"`; return (doChu.measureText(s).width * co) / 100 / 1080; };
function khungMuc() {      // tâm x, tâm y, rộng, cao theo tỉ lệ khung hình
  if (!K || !chon) return null; const { l, i } = chon, o = K[l][i]; if (!o || !("den" in o) || !dangHien(o)) return null;
  if (l === "chu") return { x: o.x ?? 0.5, y: o.y ?? 0.66, xoay: o.xoay ?? 0, keo: true, w: Math.min(1.02, Math.max(0.08, ...o.dong.map((d) => rongChu((d.doan ?? [d]).map((m) => m.chu).join(" "), d.kieu ?? "nghieng", d.co ?? CO[d.kieu ?? "nghieng"]))) + 0.03), h: o.dong.reduce((s, d) => s + (d.co ?? CO[d.kieu ?? "nghieng"]) * 1.16, 0) / 1920 };
  if (l === "phu_de") return { x: 0.5, y: K.phu_de_y ?? 0.7515, w: Math.min(1, rongChu(o.chu.replace(/[*^]/g, ""), "phu_de", 64) + 0.05), h: 0.045 };
  if (l === "the_ten") return { x: 0.5, y: (o.y ?? 0.77) + 0.04, w: 0.96, h: 0.085 };
  if (l === "chen" && o.kieu && !["toan", "dai_tren"].includes(o.kieu)) { const [r, c] = coChen(o); return { x: o.x ?? 0.5, y: o.y ?? (o.kieu === "o_tren" ? 0.19 : 0.63), keo: true, w: r / 1080, h: c / 1920 }; }
  return null;
}
const coChen = (o) => (o.kieu === "o_tren" ? [o.rong ?? 760, o.cao ?? 500] : o.kieu === "sticker" ? [o.rong ?? 330, o.cao ?? 330] : [o.rong ?? 661, o.cao ?? 440]);
function veChon() { const k = $("khungchon"), r = dangSua() ? khungMuc() : null; k.hidden = !r; if (r) { k.className = r.keo ? "" : "khong"; k.style.cssText = `left:${(r.x - r.w / 2) * 100}%;width:${r.w * 100}%;top:${(r.y - r.h / 2) * 100}%;height:${r.h * 100}%;transform:rotate(${r.xoay ?? 0}deg)`; } }
$("cham").onpointerdown = (v) => {
  if (!K || v.button) return; const b = $("cham").getBoundingClientRect(), x = (v.clientX - b.left) / b.width, y = (v.clientY - b.top) / b.height, x0 = v.clientX, y0 = v.clientY, kh = "keoxem" + Date.now(), xong = () => { $("cham").onpointermove = null; lucCuoi = 0; veChinh(); };
  if (v.target.tagName === "B" && chon) {      // kéo góc: to nhỏ cả khối
    const r = khungMuc(), o = K[chon.l][chon.i]; if (!r?.keo) return; XEM.dung(); $("cham").setPointerCapture(v.pointerId);
    const cx = b.left + r.x * b.width, cy = b.top + r.y * b.height, d0 = Math.max(8, Math.hypot(x0 - cx, y0 - cy)), goc = chon.l === "chu" ? o.dong.map((d) => d.co ?? CO[d.kieu ?? "nghieng"]) : coChen(o);
    $("cham").onpointermove = (q) => { const s = Math.hypot(q.clientX - cx, q.clientY - cy) / d0; doi(() => { if (chon.l === "chu") o.dong.forEach((d, i) => { const c = Math.round(kep(goc[i] * s, 20, 320)); d.co = c; for (const m of d.doan ?? []) m.co = c; }); else { o.rong = Math.round(kep(goc[0] * s, 200, 1080) / 10) * 10; o.cao = Math.round(kep(goc[1] * s, 150, 1400) / 10) * 10; } }, kh, { giuBang: true, giuChinh: true }); lucCuoi = Infinity; };
    $("cham").onpointerup = $("cham").onpointercancel = xong; return;
  }
  let m = null;
  for (const l of ["chu", "the_ten", "chen", "phu_de"]) { if (m) break; K[l].forEach((o, i) => { if (m || !dangHien(o)) return; const cu = chon; chon = { l, i }; const r = khungMuc(); chon = cu; if (r && Math.abs(y - r.y) < r.h / 2 + 0.012 && Math.abs(x - r.x) < r.w / 2 + 0.03) m = { l, i }; }); }
  if (!m) { const i = K.chen.findIndex((c) => dangHien(c) && (c.kieu ?? "toan") === "toan"); m = i >= 0 ? { l: "chen", i } : { l: "doan", i: Math.max(0, K.doan.findLastIndex((d) => d._l <= kim + 1e-3)) }; }
  chonMuc(m); const r = khungMuc(); if (!r) return; XEM.dung(); $("cham").setPointerCapture(v.pointerId);
  const o = K[m.l][m.i], ox = o.x ?? 0.5, oy = m.l === "phu_de" ? K.phu_de_y ?? 0.7515 : o.y ?? r.y;
  $("cham").onpointermove = (q) => { const dx = (q.clientX - x0) / b.width, dy = (q.clientY - y0) / b.height; if (Math.abs(dx) + Math.abs(dy) < 0.008) return; doi(() => { const ny = tron(kep(oy + dy, 0.03, 0.97)); if (m.l === "phu_de") K.phu_de_y = ny; else { o.y = ny; if (m.l !== "the_ten") o.x = Math.abs(ox + dx - 0.5) < 0.02 ? 0.5 : tron(kep(ox + dx, 0, 1)); } }, kh, { giuBang: true, giuChinh: true }); lucCuoi = Infinity; };
  $("cham").onpointerup = $("cham").onpointercancel = xong;
};

/* ===== Ô nhập và nút ===== */
const phay = (x, le = 1) => (+x).toFixed(le).replace(".", ","), docSo = (s) => { const m = /^(?:(\d+):)?(\d*\.?\d+|\d+\.)$/.exec(s.trim().replace(",", ".")); return m ? (+m[1] || 0) * 60 + +m[2] : NaN; };
const nut = (t, f, { hinh, ...o } = {}) => e("button", { onclick: f, ...o }, hinh && icon(hinh), t), nutI = (k, t, f) => e("button", { className: "i", title: t, "aria-label": t, onclick: f }, icon(k));
const oNhap = (nhan, n, lop = "") => e("label", { className: "o " + lop }, e("span", { textContent: nhan }), n);
const oChu = (nhan, v, f, dai, lop = "ngan") => { const n = e(dai ? "textarea" : "input", { value: v ?? "" }); if (!dai) n.type = "text"; n.oninput = () => f(n.value); return nhan ? oNhap(nhan, n, lop) : n; };
const oChon = (nhan, v, ds, f, lop = "ngan", dau) => { const n = e("select", {}, ...Object.entries(v in ds ? ds : { [v]: dep(String(v)), ...ds }).map(([k, t]) => e("option", { value: k, textContent: t }))); n.value = v; n.onchange = () => f(n.value); const h = dau ? e("span", { className: "chonhinh" }, dau, n) : n; if (!nhan) return h; return oNhap(nhan, h, lop); };
function oSo(nhan, v, f, a = 0, b = 9999, { gio = false, buoc = 0.1, lop = "ngan", trong = false } = {}) {      // ô số có mũi tên lên xuống, nhận cả dấu phẩy lẫn dạng phút:giây
  let c = +v; const hien = () => (trong ? String(Math.round(c)) : gio ? phut(c) : phay(c)), n = e("input", { type: "text", inputMode: "decimal", value: hien(), title: gio || trong ? "" : phay(c, 2) }), dat = (x) => { c = tron(kep(x, a, b)); n.value = hien(); f(c); };
  if (nhan) n.setAttribute("aria-label", nhan); n.onfocus = () => { n.select(); n._m = true; }; n.onmouseup = () => { if (n._m && n.selectionStart === n.selectionEnd) n.select(); n._m = false; }; n.onchange = () => { const x = docSo(n.value); isNaN(x) ? (n.value = hien()) : dat(x); }; n.onkeydown = (q) => { const d = { ArrowUp: 1, ArrowDown: -1 }[q.key]; if (d) { q.preventDefault(); dat(c + d * buoc * (q.shiftKey ? 10 : 1)); } };
  const mt = (k, d) => e("button", { type: "button", tabIndex: -1, "aria-hidden": "true", onclick: (q) => { q.preventDefault(); dat(c + d * buoc); } }, icon(k)), h = e("span", { className: "so" }, n, e("span", {}, mt("len", 1), mt("xuong", -1))); h.dat = (x) => { c = x; n.value = hien(); };
  return nhan ? e("label", { className: "o " + lop }, e("span", { textContent: nhan }), h) : h;
}
const mucTruot = (n) => n.style.setProperty("--p", ((n.value - n.min) / Math.max(1e-6, n.max - n.min)) * 100 + "%");
const oTruot = (nhan, v, a, b, st, hien, f, lop = "") => { const n = e("input", { type: "range", min: a, max: b, step: st }), kem = lop === "kem", r = kem ? oSo("", v, (x) => { n.value = x; mucTruot(n); f(x); }, a, b, { buoc: st, trong: true }) : e("output", { textContent: hien(+v) }); n.value = v; mucTruot(n); n.oninput = () => { mucTruot(n); kem ? r.dat(+n.value) : (r.textContent = hien(+n.value)); f(+n.value); }; return e("label", { className: "o truot " + lop }, e("span", { textContent: nhan }), n, r); };
const oTich = (nhan, v, f) => { const n = e("input", { type: "checkbox", checked: !!v }); n.onchange = () => f(n.checked); return e("label", { className: "tich" }, n, nhan); };
const pt = (x) => Math.round(x * 100) + "%", db = (x) => (x > 0 ? "+" : "") + String(x).replace(".", ",") + " dB", h2 = (t) => e("h2", { textContent: t }), h3 = (t) => e("h3", { textContent: t }), p_ = (t, c = "") => e("p", { textContent: t, className: c }), hr = () => e("hr");
const MO = new Set(), gapLai = (k, ten_, ...ds) => { const d = e("details", { className: "them", open: MO.has(k) }, e("summary", { textContent: ten_ }), ...ds.filter(Boolean)); d.ontoggle = () => (d.open ? MO.add(k) : MO.delete(k)); return d; };
const tenDep = (t) => t.replaceAll("-", " "), gb = (b) => (b >= 1e9 ? phay(b / 2 ** 30) + " GB" : b >= 1e6 ? Math.round(b / 2 ** 20) + " MB" : b ? Math.max(1, Math.round(b / 1024)) + " KB" : "0 MB");
const dangTao = () => tab === "du_an" && !!mauForm.mo;
function dangSua() { return !!K && !dangTao() && tab !== "cai"; }

/* ===== Báo tin, hộp thoại ===== */
let henBao = 0;
function bao(s, { nut: t, lam, giu: g, sao } = {}) {
  const o = $("toast"); clearTimeout(henBao); o.hidden = false; o.replaceChildren(...[sao && icon("sao"), e("span", { textContent: s }), t && nut(t, () => { o.hidden = true; lam(); }, { className: "c" }), nutI("dong", "Đóng thông báo", () => (o.hidden = true))].filter(Boolean));
  if (!g) henBao = setTimeout(() => (o.hidden = true), t ? 20000 : 7000);
}
function hop(lop, ...n) { XEM.dung(); tieng.thu?.pause(); tieng.nguonThu = ""; veNghe(); const h = $("hop"); h.className = lop; h.replaceChildren(...n.flat().filter(Boolean)); if (!h.open) h.showModal(); return h; }
/* Sự kiện close tới muộn, nên dọn hộp ngay lúc đóng để không xoá nhầm hộp mở kế tiếp */
function dongHop() { const h = $("hop"), f = h._xong; h._xong = null; if (h.open) h.close(); h.replaceChildren(); f?.(); }
$("hop").addEventListener("close", () => { if (!$("hop").open && $("hop").children.length) dongHop(); });
$("hop").addEventListener("click", (v) => { if (v.target === $("hop") && !$("hop")._xong) { const b = $("hop").getBoundingClientRect(); if (v.clientX < b.left || v.clientX > b.right || v.clientY < b.top || v.clientY > b.bottom) dongHop(); } });
const dauHop = (t) => e("div", { className: "h" }, e("h1", { textContent: t }), nutI("dong", "Đóng", dongHop));
function hopLoi(t, chu, thuLai, buoc) {
  const lai = thuLai && nut("Thử lại", () => { dongHop(); thuLai(); }, { className: "c" });
  hop("loi", dauHop(t), chu && e("p", { textContent: chu, className: chu.length > 260 ? "dai_" : "" }), buoc && e("ol", {}, ...buoc.map((x) => e("li", { textContent: x }))), e("div", { className: "n" }, nut(lai ? "Để sau" : "Đóng", dongHop), lai)); lai?.focus();
}
const loi = (x, thuLai) => { const s = x.message ?? String(x); if (/Failed to fetch|NetworkError/.test(s)) return hopLoi("Mất kết nối với app", "Cửa sổ đen của app đã đóng. Bấm đúp tệp Mở app.bat để mở lại, việc đang sửa ở đây vẫn còn.", thuLai); if (/^CapCut đang mở/.test(s)) return hopLoi("CapCut đang mở", "App chỉ tạo được dự án khi CapCut đã đóng.", thuLai, ["Lưu việc trong CapCut.", "Đóng hẳn CapCut rồi bấm Thử lại."]); hopLoi("Chưa làm được việc này", s, thuLai); };
const hoi = (t, chu, ...ds) => new Promise((xong) => { let r = null; const b = ds.map(([k, ten_, chinh]) => nut(ten_, () => { r = k; dongHop(); }, chinh ? { className: "c" } : {})); hop("loi", dauHop(t), p_(chu), e("div", { className: "n" }, ...b)); $("hop")._xong = () => xong(r); b.at(-1).focus(); });
async function hoiLuu() { if (!ban || !K) return true; const r = await hoi("Dự án này chưa lưu", `Bạn đã sửa ${tenDep(ten)} nhưng chưa lưu.`, ["bo", "Bỏ các sửa đổi"], ["luu", "Lưu", true]); if (r === "luu") return luu(); if (r === "bo") { ban = false; return true; } return false; }

/* ===== Điều chỉnh, cột phải ===== */
const giu = { giuChinh: true, giuBang: true };
function veChinh() {
  const c = $("chinh"), y = c.scrollTop; c.className = K && chon && ["chu", "chuyen", "sfx"].includes(chon.l) && !(K[chon.l][chon.i]?.dong?.length > 1) ? "thoang" : ""; const o_ = () => [...c.querySelectorAll("input,select,textarea,button")], vt = o_().indexOf(document.activeElement), cu = c.dataset.muc;
  if (dangTao() || tab === "cai") return c.replaceChildren();
  if (!K) return c.replaceChildren(h2("Điều chỉnh"), e("div", { className: "rong_ chinh_" }, icon("chinh"), p_("Mở một dự án để chỉnh.")));
  const o = chon && K[chon.l][chon.i]; c.replaceChildren(...(o ? [h2(chon.l === "doan" ? `${TEN_LOAI.doan} ${chon.i + 1}` : TEN_LOAI[chon.l]), ...CHINH[chon.l](o, `${chon.l}${chon.i}`)] : chinhDuAn()).flat().filter(Boolean));
  c.dataset.muc = o ? chon.l + chon.i : ""; if (cu === c.dataset.muc) { c.scrollTop = y; if (vt >= 0) o_()[vt]?.focus({ preventScroll: true }); } else c.scrollTop = 0;
}
const s_ = (o, k, id, them_ = {}) => (v) => doi(() => { if (v === "" || v == null) delete o[k]; else o[k] = v; }, id + k, { ...giu, ...them_ });
const hop2 = (...a) => e("div", { className: "doi" }, ...a);
const thoiGian = (l, o, lop = "doc") => hop2(oSo("Bắt đầu", o.luc, (v) => doi(() => diMuc(l, o, kep(v, gioiHan(l, chon.i)[0], tong - 0.1))), 0, 9999, { gio: true, lop }), oSo("Kéo dài", Math.min(o.den, tong) - o.luc, (v) => doi(() => (o.den = tron(Math.min(o.luc + v, gioiHan(l, chon.i)[1])))), 0.1, 9999, { gio: true, lop }));
const ngang = (o, id) => oTruot("Vị trí ngang", o.x ?? 0.5, 0, 1, 0.005, pt, s_(o, "x", id)), docV = (o, id, y0) => oTruot("Vị trí dọc", o.y ?? y0, 0.03, 0.97, 0.005, pt, s_(o, "y", id), "ngan");
const nutTach = () => nut("Tách tại vạch phát", tachTai, { hinh: "tach" }), nutNhan = () => nut("Nhân đôi", nhanDoi, { hinh: "nhan" }), nutBo = (t = "Xoá") => nut(t, xoaMuc, { hinh: "xoa" }), hangNut = (...a) => e("div", { className: "nut" + (a.length < 3 ? " to" : "") }, ...a);
const RMAU = /,eq=brightness=(-?[\d.]+):contrast=([\d.]+):saturation=([\d.]+)$/;
function chinhMau(id) {
  const c = K.clip[id], goc = c.mau ?? S.mau_goc, m = RMAU.exec(goc), v = m ? m.slice(1).map(Number) : [0, 1, 1], nen = goc.replace(RMAU, ""), dat = (i) => (x) => { v[i] = x; doi(() => (c.mau = v[0] || v[1] !== 1 || v[2] !== 1 ? `${nen},eq=brightness=${v[0]}:contrast=${v[1]}:saturation=${v[2]}` : nen), "mau" + id + i, { ...giu, cham: true }); };
  return [hr(), h3("Màu của clip này"), oTruot("Sáng", v[0], -0.2, 0.2, 0.01, pt, dat(0), "ngan"), gapLai("mau", "Chỉnh thêm màu", oTruot("Tương phản", v[1], 0.7, 1.4, 0.01, pt, dat(1)), oTruot("Đậm màu", v[2], 0, 1.8, 0.02, pt, dat(2)), p_("Áp dụng cho mọi đoạn cắt từ clip này. Khung xem đổi sau vài giây.", "mo nho_"))];
}
const anh = (f, t, o = {}) => { const n = e("img", { alt: "", loading: "lazy", src: `/anh?w=360&t=${tron(t)}&f=${encodeURIComponent(f)}`, ...o }); n.onerror = () => (n.style.visibility = "hidden"); return n; };
const chonDau = (o, id, dai) => { const f = K.clip[o.clip]?.file, max = Math.max(0, (DAI[f] ?? o.tu + 5) - dai), im = anh(f, o.tu, { alt: "Khung hình bắt đầu", style: "width:11rem;border-radius:.8rem;display:block;margin-bottom:1.4rem" }); let h; return [oTruot("Lấy từ giây", o.tu, 0, max, 0.1, (x) => phut(x), (v) => { clearTimeout(h); h = setTimeout(() => (im.src = `/anh?w=360&t=${tron(v)}&f=${encodeURIComponent(f)}`), 250); doi(() => (o.tu = tron(v)), id + "tu", { ...giu, cham: true }); }), im]; };
const phongTo = (o, id) => [oTruot("Phóng lúc đầu", o.z0 ?? 1, 1, 2, 0.01, pt, s_(o, "z0", id)), oTruot("Phóng lúc cuối", o.z1 ?? o.z0 ?? 1, 1, 2, 0.01, pt, s_(o, "z1", id))];
const MAU_CHU = { vang: "Vàng", trang: "Trắng", den: "Đen" }, MA_MAU = { vang: "#f6d32d", trang: "#ffffff", den: "#000000" };
const CHINH = {
  doan: (o, id) => [e("div", { className: "doi" }, oSo("Từ giây", o.tu, (v) => doiDoan(() => (o.tu = Math.min(v, o.den - 0.15)))), oSo("Đến giây", o.den, (v) => doiDoan(() => (o.den = Math.max(Math.min(v, daiClip(o.clip)), o.tu + 0.15))))),
    ...phongTo(o, id), oTruot("Tâm phóng, ngang", o.x ?? 0.5, 0, 1, 0.01, pt, s_(o, "x", id)), oTruot("Tâm phóng, dọc", o.y ?? 0.36, 0, 1, 0.01, pt, s_(o, "y", id)),
    hangNut(nutTach(), nutNhan(), nutBo("Xoá đoạn")), thieu.has(o.clip) && p_("Không còn tệp gốc: " + K.clip[o.clip].file, "nho_"), ...chinhMau(o.clip), p_(`${tenTep(K.clip[o.clip].file)}, dài ${phay(o.khung / FPS)} giây`, "mo nho_")],
  chu: (o, id) => { const nhieu = o.dong.length > 1; return [...o.dong.flatMap((d, i) => [nhieu && h3(`Dòng ${i + 1}`), ...(d.doan ?? [d]).map((m, j) => oChu("Nội dung", m.chu, (v) => doi(() => (m.chu = v), id + i + "-" + j, giu))),
    e("div", { className: "doi" }, oChon("Font", d.kieu ?? "nghieng", KIEU, (v) => doi(() => { d.kieu = v; d.co = CO[v]; for (const m of [d, ...(d.doan ?? [])]) for (const q of ["font", "dam", "gian"]) delete m[q]; for (const m of d.doan ?? []) { m.co = CO[v]; if (v !== "mont") delete m.kieu; } })), oChon("Màu", d.mau ?? "trang", MAU_CHU, (v) => doi(() => { d.mau = v; for (const m of d.doan ?? []) m.mau = v; }, id + i + "mau"), "ngan", e("i", { style: `background:${MA_MAU[d.mau ?? "trang"] ?? d.mau};box-shadow:0 0 0 1px #fff3` }))),
    oTruot("Cỡ chữ", d.co ?? CO[d.kieu ?? "nghieng"], 20, 320, 1, String, (v) => doi(() => { d.co = v; for (const m of d.doan ?? []) m.co = v; }, id + i + "co", giu), "ngan"),
    e("div", { className: "doi" }, oChon("Chữ vào", d.vao ?? "cat", VAO, (v) => { doi(() => { d.vao = v; delete d.dai; }, id + i + "vao", giu); xemThu(o); }), oChon("Chữ ra", d.ra ?? "", RA, s_(d, "ra", id + i))),
    nhieu && gapLai("dong", "Chỉnh thêm dòng này", oSo("Hiện lúc", d.luc ?? o.luc, (v) => doi(() => (d.luc = tron(kep(v, o.luc, o.den - 0.1)))), 0, 9999, { gio: true }), nut("Bỏ dòng này", () => doi(() => o.dong.splice(i, 1))))]),
    docV(o, id, 0.66), gapLai("chu", "Chỉnh thêm", thoiGian("chu", o), ngang(o, id), oTruot("Xoay", o.xoay ?? 0, -30, 30, 1, (x) => x + "°", s_(o, "xoay", id)), oTich("Mũi tên chỉ vào chữ", o.mui_ten, s_(o, "mui_ten", id)), oTich("Ẩn phụ đề khi chữ này hiện", o.thay_phu_de ?? true, s_(o, "thay_phu_de", id)), nut("Thêm dòng", () => doi(() => o.dong.push({ chu: "CHỮ MỚI", kieu: "nghieng", mau: "vang", vao: "phong_to" })), { hinh: "them" })), hangNut(nutNhan(), nutBo())]; },
  phu_de: (o, id) => [oChu("", o.chu, (v) => doi(() => (o.chu = v), id + "chu", { giuChinh: true }), true), e("div", { style: "height:1.8rem" }), thoiGian("phu_de", o), hr(), h3("Mọi phụ đề"), oTruot("Vị trí dọc", K.phu_de_y ?? 0.7515, 0.1, 0.95, 0.005, pt, s_(K, "phu_de_y", id), "ngan"), oTich("Viền đen quanh chữ", K.vien_phu_de, s_(K, "vien_phu_de", id)), hangNut(nutTach(), nutBo())],
  chen: (o, id) => { const k = o.kieu ?? "toan", nho = !["toan", "dai_tren"].includes(k), [r, c] = coChen(o); return [thoiGian("chen", o, "ngan"), oChon("Cách hiện", k, KIEU_CHEN, (v) => doi(() => { o.kieu = v; for (const q of ["x", "y", "rong", "cao"]) delete o[q]; })),
    e("div", { className: "doi" }, oChon("Vào", o.vao ?? (k === "toan" ? "hoa" : "bat"), VAO_CHEN, s_(o, "vao", id)), oChon("Ra", o.ra ?? "hoa", RA_CHEN, s_(o, "ra", id))),
    ...(nho ? [docV(o, id, k === "o_tren" ? 0.19 : 0.63), oTruot("Rộng", r, 200, 1080, 10, String, s_(o, "rong", id), "kem"), oTruot("Cao", c, 150, 1400, 10, String, s_(o, "cao", id), "kem")] : []), ...(o.anh ? [] : chonDau(o, id, daiChen(o))),
    hangNut(!o.anh && nutTach(), nutNhan(), nutBo()), gapLai("chen", "Chỉnh thêm", nho && ngang(o, id), ...phongTo(o, id), oTruot("Lấy phần dọc của hình", o.cat_y ?? 0.5, 0, 1, 0.01, pt, s_(o, "cat_y", id))), ...(o.anh ? [] : chinhMau(o.clip)), p_(o.anh ? tenTep(o.tep) : tenTep(K.clip[o.clip]?.file), "mo nho_")]; },
  the_ten: (o, id) => [oChu("Tên khách", o.ten, s_(o, "ten", id, { giuBang: true })), oChu("Dòng phụ", o.phu, (v) => doi(() => (o.phu = v), id + "phu", giu)), thoiGian("the_ten", o, "ngan"), oChon("Kiểu", o.kieu ?? "tron", { tron: "Vòng xanh", mui_ten: "Mũi tên hồng" }, s_(o, "kieu", id)), oTruot("Vị trí dọc", o.y ?? 0.77, 0.05, 0.92, 0.005, pt, s_(o, "y", id), "ngan"), oTich("Đẩy phụ đề lên trên thẻ", o.day_phu_de, s_(o, "day_phu_de", id)), hangNut(nutNhan(), nutBo())],
  chuyen: (o, id) => { const im = e("img", { alt: "", src: `/hinh/${o.kieu}.jpg` }); im.onerror = () => (im.style.visibility = "hidden"); return [oChon("Kiểu", o.kieu, TCT, (v) => { doi(() => { o.kieu = v; delete o.dai; }, id + "kieu"); xemThu(o); }, "ngan", im), oSo("Tại giây", o.luc, (v) => doi(() => (o.luc = tron(kep(v, 0.1, tong)))), 0, 9999, { lop: "ngan hepso" }), oTruot("Kéo dài", o.dai ?? 0.5, 0.2, 1.5, 0.05, (x) => phay(x, 2) + " giây", s_(o, "dai", id), "ngan"), hangNut(nut("Xem thử", () => xemThu(o), { hinh: "xem_thu" }), nutBo())]; },
  sfx: (o, id) => [hr(), h3(dep(o.ten)), oSo("Tại giây", o.luc, (v) => doi(() => (o.luc = tron(kep(v, 0, tong - 0.05)))), 0, 9999, { lop: "ngan hepso" }), oTruot("Âm lượng", o.db ?? -7, -30, 6, 1, db, s_(o, "db", id), "ngan"), hangNut(nut("Nghe riêng", () => tieng.nghe("sfx", o.ten), { hinh: "nghe" }), nut("Đổi âm khác", () => { mauForm.thay = o; moTab("sfx"); }, { hinh: "doi" }), nutBo()), S.am.sfx[o.ten] && p_("Hợp với: " + S.am.sfx[o.ten].vai, "mo nho_")],
  nhac: (o, id) => [oTruot("Âm lượng so với giọng", o.db ?? -14, -36, 0, 1, db, s_(o, "db", id), "hop"), oTruot("Bỏ đoạn đầu bài", o.bo_dau ?? 0, 0, Math.max(1, (S.am.nhac[o.file]?.dai ?? 60) - 10), 0.5, (x) => phut(x, 0), (v) => { s_(o, "bo_dau", id)(v); veHinhNhac(); }, "hop"), oTruot("Nhỏ dần lúc cuối", o.ra ?? 0.8, 0.1, 5, 0.1, (x) => phay(x) + " giây", s_(o, "ra", id), "hop"), gapLai("nhac", "Chỉnh thêm", thoiGian("nhac", o)), hangNut(tab !== "nhac" && nut("Đổi bài khác", () => moTab("nhac"), { hinh: "doi" }), nutBo()), p_("Đang dùng: " + dep(o.file), "mo nho_")],
};
const taiVe = () => e("a", { href: "/video?ten=" + encodeURIComponent(ten), download: ten + ".mp4" }).click(), moThuMuc = () => goi("/api/mo", { ten }).catch(loi);
function chinhDuAn() {
  const logo = K.logo_doi.length ? "tu" : K.logo_mau ?? "den", d = cua();
  return [h2("Cả video"), p_("Dài " + phut(tong)), oTruot("Vị trí phụ đề", K.phu_de_y ?? 0.7515, 0.1, 0.95, 0.005, pt, s_(K, "phu_de_y", "da")), oTich("Viền đen quanh phụ đề", K.vien_phu_de, s_(K, "vien_phu_de", "da")),
    oChon("Logo", logo, { ...(K.logo_doi.length ? { tu: "Tự đổi theo nền" } : {}), den: "Đen", trang: "Trắng", khong: "Không hiện logo" }, (v) => v !== "tu" && doi(() => { K.logo_mau = v; K.logo_doi = []; }), ""),
    oChon("Kết video", K.ket ?? "ho_den", { ho_den: "Hố đen", mo_den: "Mờ đen", cat: "Hết là dừng" }, s_(K, "ket", "da"), ""), oTruot("Độ to khi xuất", K.lufs ?? -10, -20, -8, 0.5, (x) => String(x).replace(".", ",") + " LUFS", s_(K, "lufs", "da")),
    ...K.nhac.slice(0, 1).map((m) => oTruot("Nhạc so với giọng", m.db ?? -14, -36, 0, 1, db, s_(m, "db", "da"))), e("div", { style: "height:.8rem" }),
    S.tu_xa ? d?.video && nut("Tải video đã xuất về máy", taiVe, { className: "c ngang", hinh: "du_an" }) : nut("Mở thư mục video đã xuất", moThuMuc, { className: "c ngang", hinh: "du_an" }), d?.video && nut(d.bot && !d.tu_xuat ? `Xem bản ${d.bot} đã xuất` : "Xem bản đã xuất", () => hopXong(), { className: "ngang", hinh: "phat", style: "margin-top:1.2rem" })];
}
const xemThu = (o) => { if (!ban_xem) return; tieng.mo(); toi(Math.max(0, o.luc - 0.7)); setTimeout(() => { XEM.phat(); const h = o.den ?? o.luc + 0.9, id = setInterval(() => { if (!XEM.dangPhat()) return clearInterval(id); if (XEM.luc() >= h) { XEM.dung(); clearInterval(id); } }, 60); }, 120); };

/* ===== Chức năng, cột trái ===== */
const TAB = { du_an: "Dự án", canh: "Cảnh quay", chu: "Chữ lớn", phu_de: "Phụ đề", chuyen: "Chuyển cảnh", nhac: "Nhạc", sfx: "Âm thanh", ghi: "Ghi chú", gop_y: "Góp ý", cai: "Cài đặt" };
const mauForm = {}; let trangCd = "o_dia", moChinh = false;
function moTab(t) { if (t !== "sfx") mauForm.thay = null; XEM.dung(); tieng.thu?.pause(); tieng.nguonThu = ""; tab = t; document.activeElement?.blur(); veHet(); $("bang").scrollTop = 0; if (t === "nhac") taiSong(); if (t === "cai") moCd(trangCd); }
function veHet() { veKhung(); veThanh(); veBang(); veTimeline(); veChinh(); veTren(); veTrong(); veTT(); }
function veKhung() {
  const c = document.body.classList, nho = innerWidth < 1400; c.toggle("tao", dangTao()); c.toggle("chat", dangTao() && mauForm.dang === "san_pham"); c.toggle("rong", tab === "chuyen"); c.toggle("cai", tab === "cai"); c.toggle("nho", nho); c.toggle("mo_", nho && moChinh);
  $("mochinh").replaceChildren(icon(moChinh ? "dong" : "phai")); $("mochinh").setAttribute("aria-expanded", moChinh); U = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10; LE = 165 * U;
}
function veThanh() { $("thanh").replaceChildren(...Object.entries(TAB).filter(([k]) => k !== "cai" || !S.tu_xa).map(([k, t]) => e("button", { role: "tab", "aria-selected": String(k === tab), title: t, onclick: () => (k === "du_an" && tab === k && mauForm.mo && S.du_an.length && !dangChay ? (mauForm.mo = false, veHet()) : moTab(k)) }, k === "chu" ? e("span", { className: "aa", textContent: "Aa" }) : icon(k), t))); }
function veTrong() {
  const t = $("trong"), o = (...n) => { t.hidden = false; t.replaceChildren(...n); }; t.className = "";
  if (tab === "cai") return; if (dangTao()) return o(icon("bang_phim"), p_("Bản dựng sẽ hiện ở đây."));
  if (!K) { if (S.ban === undefined && !S.du_an.length && !S.xong) return o(); t.className = "dau"; return o(e("div", { className: "vong" }, e("i"), e("i"), e("i"), e("i")), p_("Chọn thư mục cảnh thô, app sẽ dựng bản đầu tiên."), p_("Video gốc của bạn không bị thay đổi.")); }
  if (ban_xem?.ten === ten) return (t.hidden = true); o(p_(loiXem ? "Chưa tạo được khung xem." : "Đang chuẩn bị khung xem. Lần đầu mở dự án mất khoảng nửa phút."), ...(loiXem ? [nut("Thử lại", chuanBi)] : []));
}
function veBang() {
  const b = $("bang"), y = b.scrollTop, tr = document.activeElement, giuO = tr && b.contains(tr) && ["INPUT", "TEXTAREA", "SELECT"].includes(tr.tagName); if (giuO) return;
  b.setAttribute("aria-label", TAB[tab]); b.classList.toggle("khoa_", dangTao() && dangLap()); b.replaceChildren(...(dangTao() ? bangTao() : [h2(TAB[tab]), ...(K || ["du_an", "cai"].includes(tab) ? BANG[tab]() : [p_("Mở một dự án trước.", "mo")])]).flat().filter(Boolean)); b.scrollTop = y; veNghe();
}
async function chonThuMuc(xong) { bao("Chọn thư mục ở cửa sổ Windows vừa mở. Nếu không thấy, tìm ở thanh tác vụ.", { giu: true }); try { const r = await goi("/api/chon_thu_muc", {}); $("toast").hidden = true; if (r.huy) return; await taiDs(); xong(r.duong); } catch (x) { $("toast").hidden = true; loi(x); } }
const dsThuMuc = () => Object.fromEntries(S.thu_muc.map((x) => [x.duong, `${x.ten} (${x.so} clip)`])), thuVe = (v) => { document.activeElement?.blur(); veBang(); return v; };
let gopY = [];
const TEN_MUC = { chu: "Chữ lớn", phu_de: "Phụ đề", chen: "Hình chèn", the_ten: "Thẻ tên", chuyen: "Chuyển cảnh", doan: "Đoạn video", sfx: "Âm thanh", nhac: "Nhạc" };
function veCo() { const t = $("thuoc"); if (!t || !dangSua()) return; t.querySelectorAll(".co").forEach((n) => n.remove()); t.append(...gopY.filter((g) => !g.xong).map((g) => e("b", { className: "co", title: "Góp ý: " + g.chu, style: `left:${g.luc * z}px` }))); }

/* Bot giao video mới thì gắn nhãn Mới cho tới khi mở xem */
let daXem = null; try { daXem = JSON.parse(localStorage.getItem("daXem")); } catch {}
const ghiDaXem = () => { try { localStorage.setItem("daXem", JSON.stringify([...daXem])); } catch {} };
const xemDuAn = (t) => { daXem.add(t); ghiDaXem(); };

const HO = { "": ["Tự chọn", "tu_chon"], lab: ["Trắng xám", "lab"], tone: ["Một màu", "tone"], dark: ["Nền tối", "dark"], science: ["Có công dụng", "science"], texture: ["Cận kết cấu", "texture"] };
function bangTao() {
  const f = mauForm, ds = dsThuMuc(), dau = e("div", { className: "hd2" }, h2("Tạo video mới"), S.du_an.length > 0 && nutI("dong", "Quay lại danh sách dự án", () => { f.mo = false; veHet(); }));
  if (!(f.tm in ds)) f.tm = S.thu_muc[0]?.duong ?? ""; f.dang ??= ""; f.them ??= ""; if (f.them && !(f.them in ds)) f.them = ""; const goc = S.thu_muc.find((x) => x.duong === f.tm)?.goc, sp = f.dang === "san_pham";
  const them_ = !S.tu_xa && nut("Chọn thư mục khác", () => chonThuMuc((v) => { f.tm = v; veBang(); }), { className: "ngang" });
  if (!S.thu_muc.length) return [dau, p_("Chọn thư mục chứa cảnh quay của video.", "mo"), !S.tu_xa && nut("Chọn thư mục", () => chonThuMuc((v) => { f.tm = v; veBang(); }), { className: "c ngang to" })];
  const the = (k, t, c, h) => e("button", { className: "dang" + (k === "san_pham" ? " sp" : ""), "aria-pressed": String(f.dang === k), title: "Bấm lần nữa để app tự nhận dạng video", onclick: () => { f.dang = f.dang === k ? "" : k; veKhung(); veBang(); } }, e("img", { alt: "", src: `/hinh/${h}.jpg` }), e("span", {}, e("b", { textContent: t }), e("span", { textContent: c })));
  return [dau, oChon("", f.tm, ds, (v) => { f.tm = v; thuVe(); }, "", icon("du_an")), them_, !goc && p_("Thư mục này nằm trong Video thô nên bot cũng quét và tự edit.", "mo nho_"),
    h3("Dạng video"), the("promotion", "Người nói", "Ưu đãi, kiến thức, lời mời", "nguoi_noi"), the("customer", "Khách hàng", "Khách kể trải nghiệm", "khach"), the("san_pham", "Sản phẩm", "Không cần người nói", "san_pham"), !f.dang && p_("Chưa chọn thì app tự nhận dạng video.", "mo nho_"),
    f.dang === "customer" && [h3("Thẻ tên khách"), oChu("", f.khach, (v) => (f.khach = v)), e("p", { className: "mo", style: "margin-top:.8rem", textContent: "Chỉ điền khi khách đã đồng ý." })],
    sp && [h3("Phong cách"), e("div", { className: "luoipc" }, ...Object.entries(HO).map(([k, [t, h]]) => e("button", { className: "pc", "aria-pressed": String((f.ho ?? "") === k), onclick: () => { f.ho = k; veBang(); } }, e("img", { alt: "", src: `/hinh/${h}.jpg` }), t))), h3("Tên sản phẩm ở cảnh kết"), oChu("", f.ten_sp, (v) => (f.ten_sp = v)), h3("Chữ công dụng"), Object.assign(oChu("", f.chu_sp, (v) => (f.chu_sp = v), true), { placeholder: "Mỗi dòng một ý" }), e("p", { className: "mo nho_", style: "margin:.8rem 0 1rem", textContent: "Bỏ trống thì video không có chữ." })],
    !sp && (f.moThem || f.them ? oChon("", f.them, { "": "Không thêm hình chèn", ...ds }, (v) => { f.them = v; f.moThem = !!v; thuVe(); }, "", icon("du_an")) : nut("Thêm thư mục hình chèn", () => { f.moThem = true; veBang(); $("bang").querySelectorAll("select")[1]?.focus(); }, { className: "ngang", hinh: "du_an", style: "justify-content:flex-start;gap:2rem;margin-top:1.8rem" })),
    nut("Để app tự dựng", lapMoi, { className: "c ngang to", disabled: dangChay }), gapLai("dat_ten", sp ? "Đặt tên video, thêm hình" : "Đặt tên video", sp && oNhap("Lấy thêm cảnh từ", oChon("", f.them, { "": "Không lấy thêm", ...ds }, (v) => (f.them = v)), "doc"), sp && p_("Tên video"), oChu("", f.ten, (v) => (f.ten = v)), e("p", { className: "mo nho_", style: "margin-top:.8rem", textContent: "Bỏ trống thì lấy tên thư mục và giờ tạo." }))];
}
const dongDs = (l, o, i, chu_, hinh) => e("button", { "aria-current": String(chon?.l === l && chon.i === i), onclick: () => { chonMuc({ l, i }); toi(o.luc + 0.01); } }, hinh, e("span", { textContent: chu_ }), e("time", { textContent: phut(o.luc) }));
const BANG = {
  du_an() {
    const moi = () => { mauForm.mo = true; XEM.dung(); veHet(); taiDs().then(() => veBang()).catch(() => {}); };
    if (!S.du_an.length) { return [e("div", { className: "rong_" }, icon("thu_muc"), p_("Chưa có dự án nào."), nut("Tạo video mới", moi, { className: "c" }))]; }
    return [nut("Tạo video mới", moi, { className: "c ngang", hinh: "them" }), ...S.du_an.map((d) => { const i = e("img", { alt: "", loading: "lazy", src: `/anh_du_an?ten=${encodeURIComponent(d.ten)}&v=${Math.round(d.sua ?? 0)}` }); i.onerror = () => i.replaceWith(e("i")); const xong = d.tu_xuat ?? d.video;
      return e("button", { className: "duan", "aria-current": String(d.ten === ten), title: d.ten, onclick: () => mo(d.ten) }, i, e("span", {}, e("span", { className: "d" }, e("b", { textContent: tenDep(d.ten) }), d.bot && !daXem?.has(d.ten) && e("span", { className: "moi_", textContent: "Mới" })), e("small", {}, (d.bot || xong) && icon("dat"), d.bot ? `${d.bot}, ${xong ? "bản bạn sửa đã xuất" : "bot đã xuất"}` : xong ? "Đã xuất video" : "Chưa xuất"))); })];
  },
  canh() {
    const ds = dsThuMuc(), o = CANH[thuMucXem], c = o?.find((x) => x.duong === canhChon), xem_ = async (v) => { thuMucXem = v; canhChon = ""; thuVe(); veTimeline(); await taiCanh(v); veBang(); }, trong_ = () => { const i = e("img", { alt: "", src: "/hinh/trong_thu_muc.png" }); i.onerror = () => i.remove(); return e("div", { className: "rong_", style: "padding-top:3rem" }, i, p_("Thư mục này không có video nào.", "mo")); };
    return [oChon("", thuMucXem, ds, xem_, "", icon("du_an")), c ? e("div", { className: "hai" }, nut("Chèn đè tại vạch phát", () => chenCanh(c), { hinh: "chuyen" }), nut("Nối vào video chính", () => noiCanh(c), { hinh: "them" })) : !S.tu_xa && nut("Chọn thư mục khác", () => chonThuMuc(xem_), { className: "ngang", style: "margin-bottom:2.2rem" }),
      !o ? p_("Đang đọc danh sách cảnh.", "mo") : !o.length ? trong_() : e("div", { className: "luoi" }, ...o.map((x) => e("button", { className: "canh", title: x.ten, "aria-label": `${x.ten}, dài ${phut(x.dai, 0)}`, "aria-pressed": String(x.duong === canhChon), onclick: () => { canhChon = canhChon === x.duong ? "" : x.duong; veBang(); veTimeline(); }, ondblclick: () => chenCanh(x) }, anh(x.duong, Math.min(1, x.dai / 2)), e("i", { textContent: phut(x.dai, 0) }))))];
  },
  chu() {
    const v = (chu, kieu, mau, vao) => ({ chu, kieu, mau, vao }), M = [["Nhấn vàng", [v("CHỮ MỚI", "nghieng", "vang", "phong_to")], "font-family:XNghieng;color:#ffdc1e;font-size:3.7rem"], ["Đứng vàng", [v("CHỮ MỚI", "dung", "vang", "va_cham")], "font-family:XDung;color:#ffdc1e;font-size:3.5rem"], ["Viết tay", [v("lời dẫn", "viet", "trang", "quet")], "font-family:XViet;font-size:3.8rem"], ["Trắng gọn", [v("Chữ mới", "phu_de", "trang", "truot_len")], "font-family:XPhuDe;font-size:2.8rem"], ["Nhãn mảnh", [v("Chữ mới", "manh", "trang", "mo")], "font-family:XManh;font-size:3.2rem;font-weight:400"], ["Hai dòng", [v("lời dẫn", "viet", "trang", "quet"), v("CHỮ MỚI", "nghieng", "vang", "phong_to")], ""]];
    return [p_("Bấm một mẫu để thêm chữ tại vạch phát."), e("div", { className: "mauchu" }, ...M.map(([t, d, s]) => e("button", { style: s, "aria-label": t, onclick: () => { const a = tron(Math.min(kim, tong - 0.5)); them("chu", { luc: a, den: tron(Math.min(a + 1.8, tong)), y: 0.66, dong: structuredClone(d) }); toi(a + 0.7); } }, s ? t : [e("span", { style: "font-family:XViet;font-size:2.7rem", textContent: "Hai dòng" }), e("span", { style: "font-family:XNghieng;font-size:3rem;color:#ffdc1e", textContent: "HAI DÒNG" })]))), hr(), h3("Đang có"), e("div", { className: "dsc" }, ...K.chu.map((c, i) => dongDs("chu", c, i, nhanKhoi("chu", c), icon("chu"))), ...K.the_ten.map((c, i) => dongDs("the_ten", c, i, nhanKhoi("the_ten", c), icon("phu_de")))),
      nut("Thêm thẻ tên khách", () => { const a = tron(Math.min(kim, tong - 1)); them("the_ten", { luc: a, den: tron(Math.min(a + 5, tong)), ten: "Tên khách", phu: "", day_phu_de: true }); toi(a + 1.5); }, { className: "ngang", style: "margin-top:1.6rem" })];
  },
  phu_de: () => [p_("Đặt từ giữa hai dấu * để tô vàng."), nut("Thêm tại vạch phát", themPhuDe, { className: "ngang", hinh: "nhan" }), ...K.phu_de.map((p, i) => {
    const to = e("div"), ve = () => to.replaceChildren(...p.chu.split(/(\*[^*]*\*)/).map((s) => (/^\*.*\*$/.test(s) ? e("i", { textContent: s }) : s))), n = oChu("", p.chu, (v) => { doi(() => (p.chu = v), "bangpd" + i, { giuBang: true, giuChinh: chon?.l !== "phu_de" || chon.i !== i }); ve(); }); ve(); n.title = "Đặt từ giữa hai dấu * để tô vàng"; n.setAttribute("aria-label", "Phụ đề " + phut(p.luc)); n.onscroll = () => (to.scrollLeft = n.scrollLeft);
    n.onfocus = () => { if (chon?.l !== "phu_de" || chon.i !== i) { document.querySelectorAll(".pd.chon").forEach((x) => x.classList.remove("chon")); n.closest(".pd").classList.add("chon"); chonMuc({ l: "phu_de", i }, { giuBang: true }); toi(p.luc + 0.01); } };
    return e("div", { className: "pd" + (chon?.l === "phu_de" && chon.i === i ? " chon" : "") }, e("button", { textContent: phut(p.luc), onclick: () => { chonMuc({ l: "phu_de", i }); toi(p.luc + 0.01); } }), e("div", { className: "to_" }, n, to)); })],
  chuyen() { const o = chon?.l === "chuyen" ? K.chuyen[chon.i] : null; return [p_(o ? "Bấm một kiểu để đổi chuyển cảnh đang chọn." : "Bấm một kiểu để thêm ở vết cắt gần vạch phát nhất."), e("div", { className: "luoict" }, ...Object.entries(TCT).map(([k, t]) => { const i = e("img", { alt: "", src: `/hinh/${k}.jpg` }); i.onerror = () => (i.style.visibility = "hidden"); return e("button", { className: "ctc", "aria-pressed": String(o?.kieu === k), onclick: () => datChuyen(k) }, i, t); })), o && nut("Thêm chuyển cảnh mới", () => chonMuc(null), { className: "ngang", hinh: "them", style: "margin-top:1.6rem" })]; },
  nhac: () => [oTich("Chỉ nhạc không lời", mauForm.khongLoi ?? true, (v) => { mauForm.khongLoi = v; thuVe(); }), ...Object.entries(S.am.nhac).filter(([k, m]) => !(mauForm.khongLoi ?? true) || m.loi_hat === "không" || K.nhac.some((n) => n.file === k)).sort(([a], [b]) => K.nhac.some((n) => n.file === b) - K.nhac.some((n) => n.file === a)).map(([k, m]) => {
    const dg = K.nhac.some((n) => n.file === k), s = e("i", { className: "song" }); s.style.setProperty("--s", songNho(k));
    return e("div", { className: "bai" + (dg ? " dung" : ""), "data-k": "nhac" + k }, e("button", { className: "nutn", "aria-label": "Nghe " + dep(k), onclick: () => tieng.nghe("nhac", k) }), e("span", { style: "min-width:0" }, e("b", { textContent: dep(k), title: dep(k) }), e("small", { textContent: `${m.chat}, nhịp ${Math.round(m.bpm)}${m.loi_hat === "có" ? ", có giọng hát" : m.loi_hat === "nghi" ? ", có thể có giọng hát" : ""}` })), s, dg ? e("span", { className: "dg", textContent: "Đang dùng" }) : nut("Dùng", () => { const i = chon?.l === "nhac" ? chon.i : 0; doi(() => { if (K.nhac[i]) { K.nhac[i].file = k; delete K.nhac[i].bo_dau; } else K.nhac.push({ file: k, luc: 0, den: 9999, db: -14, ra: 0.8 }); chon = { l: "nhac", i: K.nhac[i] ? i : K.nhac.length - 1 }; }); }, { className: "c" })); })],
  sfx() {
    const doiAm = chon?.l === "sfx" && mauForm.thay === K.sfx[chon.i] ? mauForm.thay : null, dc = chon?.l === "sfx" ? K.sfx[chon.i]?.ten : "", ds = e("div"), ve = () => { const q = (mauForm.q ?? "").toLowerCase().trim(); ds.replaceChildren(...Object.entries(S.am.sfx).filter(([k, m]) => !q || (dep(k) + " " + m.vai).toLowerCase().includes(q)).map(([k, m]) => e("div", { className: "am" + (dc === k ? " chon" : ""), "data-k": "sfx" + k }, e("button", { className: "nutn", "aria-label": "Nghe " + dep(k), onclick: () => tieng.nghe("sfx", k) }), e("b", { textContent: dep(k), title: dep(k) }), e("span", { textContent: m.vai, title: m.vai }), e("button", { className: "cg", title: doiAm ? "Thay âm đang chọn" : "Thêm tại vạch phát", "aria-label": (doiAm ? "Thay bằng " : "Thêm ") + dep(k), onclick: () => { if (doiAm) { mauForm.thay = null; doi(() => (doiAm.ten = k)); } else them("sfx", { ten: k, luc: tron(Math.min(kim, tong - 0.05)), db: -10 }); } }, icon("them"))))); if (!ds.children.length) ds.append(p_("Không có âm nào khớp.", "mo")); veNghe(); };
    const n = e("input", { type: "search", value: mauForm.q ?? "", placeholder: "Tìm: ding, tiền, chuyển cảnh", "aria-label": "Tìm âm thanh" }); n.oninput = () => { mauForm.q = n.value; ve(); }; ve(); return [e("span", { className: "tim" }, icon("tim"), n), doiAm && p_("Bấm dấu cộng để thay âm đang chọn.", "mo"), ds];
  },
  gop_y() {
    const f = mauForm, o = chon && K[chon.l]?.[chon.i], nk = o && chon.l !== "doan" ? nhanKhoi(chon.l, o) : "", muc = o ? TEN_MUC[chon.l] + (chon.l === "doan" ? " " + (chon.i + 1) : ": " + nk) : "", n = e("textarea", { value: f.gy ?? "", placeholder: "Chữ to quá, cho nhỏ lại và đặt thấp hơn", "aria-label": "Nội dung góp ý" }); n.oninput = () => (f.gy = n.value); n.onfocus = () => XEM.dung();
    const gui = async () => { const chu = n.value.trim(); if (!chu) return n.focus(); try { gopY = await goi("/api/gop_y", { ten, luc: kim, chu, cho: f.gycho ?? "clip", muc }); f.gy = ""; f.gycho = "clip"; thuVe(); veCo(); } catch (x) { loi(x); } }; n.onkeydown = (v) => { if (v.key === "Enter" && (v.ctrlKey || v.metaKey)) { v.preventDefault(); gui(); } };
    return [e("p", { className: "tai", style: "margin-top:0!important" }, "Tại giây ", e("b", { id: "gyluc", textContent: phut(kim) }), muc && ", " + (nk ? muc.slice(0, -nk.length) : muc), nk && e("b", { textContent: nk })), n, oChon("Áp dụng cho", f.gycho ?? "clip", { clip: "Chỉ video này", moi: "Mọi video sau này" }, (v) => (f.gycho = v), "apdung"), nut("Lưu góp ý", gui, { className: "c ngang", title: "Ctrl+Enter" }), hr(), h3("Đã ghi"),
      gopY.length ? gopY.map((g) => e("div", { className: "gy" + (g.xong ? " xong" : "") }, icon("gop_y"), e("button", { className: "t", title: g.chu, onclick: () => toi(g.luc) }, e("b", { textContent: g.chu }), e("small", { textContent: [phut(g.luc), g.cho === "moi" ? "Mọi video sau này" : "Chỉ video này", g.xong && "Đã sửa"].filter(Boolean).join(", ") })), nutI("xoa", "Xoá góp ý", async () => { try { gopY = await goi("/api/gop_y", { ten, xoa: g.id }); thuVe(); veCo(); } catch (x) { loi(x); } }), icon("phai"))) : p_("Chưa có góp ý nào. Ghi xong thì nhắn Claude đọc góp ý của dự án này.", "mo")];
  },
  ghi() {
    const N = { huong: "Hướng", moc: "Câu mở", nhac: "Nhạc", mau: "Màu", luot_noi: "Lượt nói", chuyen_canh: "Chuyển cảnh", hinh_chen: "Hình chèn", man_hinh_soi: "Màn hình soi", canh: "Các cảnh", canh_dung_san: "Cảnh dựng sẵn", thieu_canh: "Còn thiếu cảnh", bo_qua: "Clip bỏ qua" }, L = K.ly_do ?? {}, xep = ["moc", "huong", "nhac", "chuyen_canh"], g = Object.entries(L).filter(([k, v]) => k !== "can_xem_lai" && (Array.isArray(v) ? v.length : v)).sort(([a], [b]) => (xep.includes(a) ? xep.indexOf(a) : a === "thieu_canh" ? 99 : 9) - (xep.includes(b) ? xep.indexOf(b) : b === "thieu_canh" ? 99 : 9)), can = [L.can_xem_lai ?? []].flat().filter(Boolean);
    const giay = (s) => { const m = /(\d+):(\d\d(?:[.,]\d+)?)/.exec(s) ?? /(?:giây|từ)\s*()(\d+(?:[.,]\d+)?)/i.exec(s); const t = m ? (+m[1] || 0) * 60 + +m[2].replace(",", ".") : NaN; return t < tong ? t : NaN; };
    return [p_("Lý do app chọn cách dựng này."), ...can.map((s) => { const t = giay(s); return e("div", { className: "can" }, e("span", {}, e("b", { textContent: "Cần xem lại" }), s), !isNaN(t) && nut("Tới " + phut(t, 0), () => toi(t))); }), g.length ? e("dl", {}, ...g.flatMap(([k, v]) => [e("dt", { textContent: N[k] ?? dep(k) }), e("dd", { textContent: Array.isArray(v) ? v.join("; ") : typeof v === "object" ? JSON.stringify(v) : v })])) : !can.length && p_("Dự án này không có ghi chú.", "mo")];
  },
  cai: () => [["o_dia", "Dung lượng"], ["mang", "Chia sẻ trong mạng"], ["du_an", "Thư mục cảnh"]].map(([k, t]) => e("button", { className: "mcd", "aria-current": String(trangCd === k), onclick: () => moCd(k) }, icon(k), t, icon("phai"))),
};

/* ===== Nghe thử: đổi nút và sóng ngay trên hàng, không vẽ lại cả bảng ===== */
function veNghe() {
  document.querySelectorAll("#bang [data-k]").forEach((n) => { const a = n.dataset.k === tieng.nguonThu, b = n.querySelector(".nutn"), k = a ? "vuong" : "phat"; n.classList.toggle("nghe", a); if (b && b.dataset.h !== k) { b.dataset.h = k; b.replaceChildren(icon(k)); } const s = n.querySelector(".song"); if (s) s.style.setProperty("--p", a && tieng.thu?.duration ? (tieng.thu.currentTime / tieng.thu.duration) * 100 + "%" : "0%"); });
}
let dangSong = null;
async function taiSong() {
  dangSong ??= goi("/api/song").then((r) => { Object.assign(SONG, r); }).catch(() => { dangSong = null; }); await dangSong;
  for (const m of K?.nhac ?? []) if (!SONG[m.file] && /[\\/]/.test(m.file)) try { Object.assign(SONG, await goi("/api/song?bai=" + encodeURIComponent(m.file))); } catch {}
  veHinhNhac(); if (tab === "nhac") veBang();
}
const songNho = (k) => { const s = SONG[k], N = 46; let r = ""; for (let i = 0; i < N; i++) { let v = 6; if (s?.length) { v = 0; const a = Math.floor((i * s.length) / N), b = Math.max(a + 1, Math.floor(((i + 1) * s.length) / N)); for (let j = a; j < b; j++) v += s[j]; v = Math.max(6, v / (b - a)); } r += `M${i * 4 + 1.5} ${50 - v / 2}v${v}`; } return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${N * 4} 100' preserveAspectRatio='none'><path d='${r}' stroke='#fff' stroke-width='1.8'/></svg>`)}")`; };

/* ===== Cài đặt ===== */
let CD = null, chonXoa = new Set();
async function moCd(k) {
  trangCd = k; CD = null; chonXoa.clear(); veBang(); veCd(); if (k === "du_an") return; if (S.ban !== 2) return $("trangcd").replaceChildren(e("h1", { textContent: k === "mang" ? "Chia sẻ trong mạng" : "Dung lượng" }), p_("Đóng cửa sổ đen của app rồi mở lại để dùng phần này."));
  try { const r = await goi(k === "mang" ? "/api/chia_se" : "/api/dung_luong"); if (trangCd === k) { CD = r; veCd(); } } catch (x) { loi(x); }
}
function veCd() {
  const t = $("trangcd"), dau = (s) => e("h1", { textContent: s });
  if (trangCd === "du_an") {
    const g = new Map(); for (const x of S.thu_muc) { const k = x.goc || "tho"; g.set(k, { so: (g.get(k)?.so ?? 0) + x.so, n: (g.get(k)?.n ?? 0) + 1 }); }
    return t.replaceChildren(dau("Thư mục cảnh"), p_("App lấy cảnh quay từ các thư mục này. Bỏ khỏi danh sách không xoá tệp nào."), e("div", { className: "bangcd" }, ...[...g].map(([k, v]) => e("div", {}, icon("du_an"), e("b", { textContent: k === "tho" ? "Video thô" : k }), e("span", { textContent: `${v.so} clip` }), k === "tho" ? e("span", { style: "margin-left:0", className: "mo", textContent: "bot cũng quét" }) : nut("Bỏ khỏi danh sách", async () => { try { await goi("/api/bo_nguon", { goc: k }); await taiDs(); veCd(); } catch (x) { loi(x); } })))), nut("Thêm thư mục", () => chonThuMuc(() => veCd()), { className: "c xoa_" }));
  }
  if (!CD) return t.replaceChildren(dau(trangCd === "mang" ? "Chia sẻ trong mạng" : "Dung lượng"), p_(trangCd === "mang" ? "Đang xem trạng thái." : "Đang đo dung lượng."));
  if (trangCd === "mang") {
    const gat = e("input", { type: "checkbox", className: "gat", checked: CD.bat, "aria-label": "Cho máy khác vào app" }), gui = async (d) => { try { CD = await goi("/api/chia_se", d); } catch (x) { loi(x); } if (trangCd === "mang" && tab === "cai") veCd(); }; gat.onchange = () => { gat.disabled = true; gui({ bat: gat.checked }); };
    const o = (v, n) => e("input", { type: "text", readOnly: true, value: v, "aria-label": n, onfocus: (q) => q.target.select() }), chep = async () => { try { await navigator.clipboard.writeText(`${CD.link}\nMật khẩu: ${CD.mk}`); bao("Đã sao chép link và mật khẩu."); } catch { bao("Trình duyệt không cho sao chép. Bôi đen link rồi bấm Ctrl+C."); } };
    return t.replaceChildren(dau("Chia sẻ trong mạng"), p_("Máy khác xem và sửa được dự án. Họ không xoá được tệp trên máy này."), e("div", { className: "bangcd chia" }, e("label", {}, e("b", { textContent: "Cho máy khác vào app" }), gat), CD.bat && e("div", { className: "d" }, e("b", { textContent: "Link" }), o(CD.link, "Link"), nut("Sao chép link và mật khẩu", chep, { className: "c" }), e("b", { textContent: "Mật khẩu" }), o(CD.mk, "Mật khẩu"), nut("Đổi mật khẩu", () => gui({ doi: true }), { title: "Máy đang vào sẽ phải nhập mật khẩu mới" }))),
      CD.bat && e("h2", { textContent: "Máy đang vào" }), CD.bat && (CD.may.length ? e("div", { className: "bangcd" }, ...CD.may.map((m) => e("div", {}, icon(m.may === "Điện thoại" ? "dt" : "may"), e("b", { textContent: `${m.may} ${m.ip}` }), e("span", { textContent: "vào lúc " + m.vao })))) : p_("Chưa có máy nào vào. Máy đó phải dùng chung mạng với máy này.", "mo")));
  }
  const tongB = CD.phan.reduce((s, x) => s + x[1], 0), co = CD.muc.filter((m) => m.co > 0 || m.ma.startsWith("du_an:")), nutX = nut("", async () => {
    const ds = co.filter((m) => chonXoa.has(m.ma)), tb = ds.reduce((s, m) => s + m.co, 0), da = ds.filter((m) => m.ma.startsWith("du_an:")).map((m) => m.ma.slice(6));
    if ((await hoi(`Xoá ${gb(tb)}?`, ds.map((m) => m.ten).join("\n") + (da.length ? "\n\nDự án đã xoá thì không lấy lại được." : "\n\nApp tự tạo lại phần này khi bạn mở hoặc xuất dự án."), ["", "Để sau"], ["xoa", "Xoá", true])) !== "xoa") return;
    nutX.disabled = true; nutX.textContent = "Đang xoá"; try { const r = await goi("/api/xoa", { muc: ds.map((m) => m.ma) }); ban_xem = null; tepChen = {}; tepLop = {}; anhDai = null; if (da.includes(ten)) { K = null; ten = ""; chon = null; ban = false; truoc = []; sau = []; tong = 0; kim = 0; history.replaceState(null, "", location.pathname); } await taiDs(); veHet(); if (K) henChuanBi(); bao(`Đã xoá ${gb(r.da_xoa)}.`); } catch (x) { loi(x); } moCd("o_dia"); }, { className: "c xoa_" });
  const demX = () => { const b = co.filter((m) => chonXoa.has(m.ma)).reduce((s, m) => s + m.co, 0); nutX.disabled = !chonXoa.size; nutX.textContent = chonXoa.size ? `Xoá ${gb(b)} đã chọn` : "Chưa chọn mục nào"; }; demX();
  t.replaceChildren(dau("Dung lượng"), p_(`App đang dùng ${gb(tongB)} trên ổ ${CD.o}.`), e("div", { className: "phan", style: `grid-template-columns:${CD.phan.map((x) => `minmax(15rem,${Math.max(1, Math.round((x[1] / Math.max(1, tongB)) * 100))}fr)`).join(" ")}` }, ...CD.phan.map((_, i) => e("i", { className: i === CD.phan.length - 1 ? "cuoi" : "" })), ...CD.phan.map(([n, b]) => e("span", {}, n, e("b", { textContent: gb(b) })))),
    e("div", { className: "bangcd" }, ...co.map((m) => { const n = e("input", { type: "checkbox", checked: chonXoa.has(m.ma) }); n.onchange = () => { n.checked ? chonXoa.add(m.ma) : chonXoa.delete(m.ma); demX(); }; return e("label", {}, n, e("b", { textContent: m.ten }), e("span", { textContent: gb(m.co) + (m.chu ? ", " + m.chu : "") })); })), p_("Video gốc của bạn không nằm trong danh sách này."), nutX);
}
setInterval(async () => { if (tab !== "cai" || trangCd !== "mang" || !CD?.bat || document.hidden || $("hop").open) return; try { const r = await goi("/api/chia_se"); if (JSON.stringify(r) !== JSON.stringify(CD) && !$("trangcd").contains(document.activeElement)) { CD = r; veCd(); } } catch {} }, 5000);

/* ===== Cảnh, chuyển cảnh, phụ đề ===== */
async function taiCanh(d) { if (CANH[d]) return; try { CANH[d] = await goi("/api/canh?thu_muc=" + encodeURIComponent(d)); for (const x of CANH[d]) DAI[x.duong] = x.dai; } catch (x) { CANH[d] = []; bao(x.message); } }
const maClip = (f) => { const c = Object.keys(K.clip).find((k) => K.clip[k].file === f); if (c) return c; let n = 1; while ("m" + n in K.clip) n++; K.clip["m" + n] = { file: f }; return "m" + n; };
function chenCanh(x) { const a = tron(Math.min(kim, tong - 0.3)), w = Math.min(2, tong - a, x.dai - 0.1); canhChon = ""; doi(() => { const o = { clip: maClip(x.duong), tu: tron(Math.max(0, Math.min(1, x.dai - w - 0.5))), luc: a, den: tron(a + w), vao: "cat", ra: "cat", z0: 1, z1: 1.05 }; K.chen.push(o); K.chen.sort((p, q) => p.luc - q.luc); chon = { l: "chen", i: K.chen.indexOf(o) }; }); }
function noiCanh(x) { const i = chon?.l === "doan" ? chon.i : Math.max(0, K.doan.findLastIndex((d) => d._l <= kim + 1e-3)); canhChon = ""; doiDoan(() => K.doan.splice(i + 1, 0, { clip: maClip(x.duong), tu: 0, den: tron(Math.min(3, x.dai - 0.05)), z0: 1, z1: 1, x: 0.5, y: 0.36 })); chonMuc({ l: "doan", i: i + 1 }); toi(K.doan[i + 1]._l + 0.02); }
function datChuyen(k) {
  const o = chon?.l === "chuyen" ? K.chuyen[chon.i] : null; if (o) { doi(() => { o.kieu = k; delete o.dai; }); return xemThu(o); }
  const c = K.doan.slice(1).map((d) => d._l); if (!c.length) return bao("Video chính chưa có vết cắt nào. Tách đoạn trước rồi thêm chuyển cảnh."); const g = tron(c.reduce((a, b) => (Math.abs(b - kim) < Math.abs(a - kim) ? b : a))), cu = K.chuyen.find((x) => Math.abs(x.luc - g) < 0.1);
  if (cu) doi(() => { cu.kieu = k; chon = { l: "chuyen", i: K.chuyen.indexOf(cu) }; }); else them("chuyen", { kieu: k, luc: g }); xemThu(K.chuyen[chon.i]);
}
function themPhuDe() { if (K.phu_de.some((p) => kim >= p.luc - 0.01 && kim < p.den - 0.01)) return bao("Chỗ này đã có phụ đề. Đưa vạch phát tới chỗ trống, hoặc tách phụ đề đang có."); const n = K.phu_de.find((p) => p.luc > kim)?.luc ?? tong; if (n - kim < 0.15) return bao("Chỗ trống này quá ngắn để thêm phụ đề."); them("phu_de", { luc: tron(kim), den: tron(Math.min(kim + 1.5, n)), chu: "phụ đề mới" }); }

/* ===== Dự án, lưu, xuất ===== */
async function mo(t, hoi_ = true) {
  if (hoi_ && !(await hoiLuu())) return;
  try {
    const g = await goi("/api/ke_hoach?ten=" + encodeURIComponent(t)); if (!g?.doan) throw Error("Không đọc được dự án " + t); XEM.dung(); await taiDs(); gopY = await goi("/api/gop_y?ten=" + encodeURIComponent(t));
    ten = t; mauForm.gy = ""; mauForm.mo = false; truoc = []; sau = []; khoaCuoi = ""; chon = null; ban = false; kim = 0; canhChon = ""; loiXem = ""; xemDuAn(t); if (ban_xem?.ten !== t) { ban_xem = null; anhDai = null; tieng.song = tieng.giong = null; }
    vaoKeHoach(g); history.replaceState(null, "", "#" + encodeURIComponent(t)); $("zoom").value = 0; $("zoom").style.setProperty("--p", "0%"); veKhung(); veThanh(); capNhat(); veTrong(); veTT(); if (thieu.size) bao(`Có ${thieu.size} clip gốc không còn ở chỗ cũ. Các đoạn đó viền đỏ trên timeline.`); taiSong();
    const thu = [...new Set(Object.values(K.clip).map((c) => c.file.replace(/[\\/][^\\/]+$/, "")))].filter((d) => S.thu_muc.some((x) => x.duong === d)); thuMucXem = thu[0] ?? S.thu_muc[0]?.duong ?? ""; for (const d of new Set([thuMucXem, ...thu])) if (d) await taiCanh(d); if (tab === "canh") veBang();
  } catch (x) { loi(x); }
}
async function luu() { if (!K) return false; const j = JSON.stringify(K); try { await goi("/api/luu", raKeHoach()); if (JSON.stringify(K) === j) ban = false; veTren(); return true; } catch (x) { hopLoi("Chưa lưu được", x.message, luu); return false; } }
function veTren() { $("tenda").textContent = ten ? tenDep(ten) : "Tự edit video"; $("tenda").title = ten; const l = $("luu"); l.hidden = $("lui").hidden = $("toi").hidden = !K; document.querySelectorAll(".v1").forEach((n) => (n.hidden = !K)); l.className = ban ? "chua" : ""; l.replaceChildren(icon(ban ? "chua" : "dat"), ban ? "Chưa lưu" : "Đã lưu"); khoa(); }
let VC = null, anTT = false; const dangLap = () => dangChay && VC?.loai === "lap", dangXuat = () => dangChay && VC?.loai === "xuat";
function khoa() {
  const k = !dangSua(); $("capcut").hidden = !!S.tu_xa; for (const i of ["tach", "phat", "ve0", "k1", "k2"]) $(i).disabled = k; for (const i of ["soat", "nhap", "capcut"]) $(i).disabled = !K || dangChay; $("luu").disabled = !ban;
  const x = $("xuat"); x.textContent = dangXuat() ? "Đang xuất" : "Xuất video"; x.disabled = !K || dangTao() || (dangChay && !(dangXuat() && anTT)); x.style.cssText = dangXuat() ? "background:#5c5b66;border-color:#5c5b66;color:#c9c7d1" : ""; x.title = dangXuat() ? "Bấm để xem tiến độ" : "";
  $("xoa").disabled = $("nhan").disabled = k || !chon; $("lui").disabled = k || !truoc.length; $("toi").disabled = k || !sau.length;
}
/* Các bước lúc app dựng bản đầu tiên, suy từ dòng báo tiến độ của máy chủ */
const BUOC = { noi: ["Xem hình", "Nghe lời nói", "Chọn câu và cảnh", "Chọn chữ, nhạc, chuyển cảnh", "Lưu kế hoạch"], sp: ["Xem hình", "Tìm quãng đẹp", "Đo màu và nhịp", "Chọn cảnh và ráp mạch", "Lưu kế hoạch"] };
function buocLap(v, sp) { const c = v.chu ?? ""; if (/^Xong kế hoạch/.test(c)) return [4, 4]; if (sp) return /quãng đẹp/.test(c) ? [1, 1] : /Đo màu/.test(c) ? [2, 2] : /ráp mạch/.test(c) ? [3, 3] : [0, 0]; return /^Nghe/.test(c) ? [1, 1] : /lập kế hoạch/.test(c) ? [2, 3] : v.p >= 0.95 ? [2, 3] : v.p > 0.66 ? [1, 1] : [0, 0]; }
function veTT() {
  const v = VC, l = $("lap"), hien = dangLap() && dangTao(), t = $("tt"); l.hidden = !hien; $("bang").classList.toggle("khoa_", hien);
  if (hien) {
    const sp = v.sp ?? mauForm.dang === "san_pham", ds = BUOC[sp ? "sp" : "noi"], [a, b] = buocLap(v, sp), m = /[Cc]lip (\d+)\/(\d+)/.exec(v.chu ?? ""), nap = /nạp công cụ|thiếu bộ nhớ|đợi/i.test(v.chu ?? "");
    if (!l.firstChild) { l.append(e("div", { className: "anh" }), e("h1"), e("p", { className: "phu" }), e("div", { className: "tien" }, e("i")), e("ol", { role: "status" }), nut("Dừng", () => B.dung())); veAnhLap(); }
    const [, h, ph, ti, ol] = l.children; h.textContent = nap ? "Đang chuẩn bị" : "Đang " + ds[a][0].toLowerCase() + ds[a].slice(1); ph.textContent = m ? `Clip ${m[1]} trong ${m[2]}` : (v.chu ?? "").replace(/^Nghe lời nói: /, ""); ti.firstChild.style.width = Math.round(v.p * 100) + "%";
    ol.replaceChildren(...ds.map((s, i) => e("li", { className: i < a ? "xong_" : i <= b ? "dang_" : "", textContent: s })));
  } else l.replaceChildren();
  t.hidden = !dangChay || hien || anTT || tab === "cai"; if (t.hidden) return;
  $("ttc").textContent = { xuat: "Đang xuất video", soat: "Đang tạo ảnh soát", capcut: "Đang tạo dự án CapCut", lap: "Đang dựng bản đầu tiên" }[v?.loai] ?? "Đang chạy"; $("ttp").textContent = `${(v?.chu || "Bắt đầu").replace("Render hình", "Dựng hình")}, ${Math.round((v?.p ?? 0) * 100)}%`; $("ttl").firstChild.style.width = Math.round((v?.p ?? 0) * 100) + "%"; t.querySelector("small").hidden = v?.loai === "lap";
}
async function veAnhLap() { const d = mauForm.tm; if (!d) return; await taiCanh(d); const a = $("lap").firstChild; if (a) a.replaceChildren(...(CANH[d] ?? []).slice(0, 6).map((x) => anh(x.duong, Math.min(1, x.dai / 2)))); }
async function lapMoi() {
  if (mauForm.dang === "san_pham" && !S.san_pham) return bao("App đang chạy bản cũ. Đóng cửa sổ đen của app rồi mở lại để dùng dạng Sản phẩm.");
  const f = mauForm, n = new Date(), hai = (x) => String(x).padStart(2, "0"), t = ((f.ten ?? "").trim() || `${f.tm.split(/[\\/]/).pop()}-${hai(n.getDate())}${hai(n.getMonth() + 1)}-${hai(n.getHours())}h${hai(n.getMinutes())}`).normalize("NFD").replace(/\p{M}/gu, "").replace(/\u0111/g, "d").replace(/\u0110/g, "D").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
  if (S.du_an.some((d) => d.ten === t) && (await hoi("Đã có dự án tên này", `Làm lại sẽ ghi đè các chỉnh sửa của dự án ${tenDep(t)}.`, ["", "Để sau"], ["de", "Ghi đè", true])) !== "de") return; if (!(await hoiLuu())) return;
  try { await goi("/api/lap", { thu_muc: f.tm, dang: f.dang, ten: t, khach: f.dang === "customer" ? (f.khach ?? "").trim() : "", them: f.them ? [f.them] : [], ...(f.dang === "san_pham" ? { ho: f.ho ?? "", ten_sp: f.ten_sp ?? "", chu: f.chu_sp ?? "" } : {}) }); theo("lap"); } catch (x) { loi(x, lapMoi); }
}
async function viec(v, d = {}) { if (dangChay) return; if (await luu()) try { await goi("/api/" + v, { ten, ...d }); theo(v); } catch (x) { loi(x, () => viec(v, d)); } }
async function theo(loai) {
  dangChay = true; anTT = false; VC = { loai, p: 0, chu: "" }; khoa(); veBang(); veTT(); let v, hong = 0;
  do { v = await goi("/api/viec").catch(() => null); if (!v) { if (++hong > 4) break; await new Promise((r) => setTimeout(r, 1500)); continue; } hong = 0; if (v.chay) { const doiLoai = VC.loai !== v.loai; VC = v; if (doiLoai) khoa(); veTT(); await new Promise((r) => setTimeout(r, 1000)); } } while (!v || v.chay);
  dangChay = false; VC = null; if (!v) { veHet(); return loi(Error("Failed to fetch")); } await taiDs().catch(() => {}); veBang(); veTren(); veTT(); if (v.loi) { if (v.loi === "Đã dừng theo yêu cầu") return bao("Đã dừng."); return hopLoi({ xuat: "Chưa xuất được video", lap: "Chưa dựng được bản đầu tiên", soat: "Chưa tạo được ảnh soát", capcut: "Chưa tạo được dự án CapCut" }[v.loai] ?? "Chưa làm được việc này", v.loi); }
  if (v.loai === "lap") { mauForm.ten = ""; if (dangTao() || !K) mo(v.ten, false); else bao("App đã dựng xong một video mới", { sao: true, nut: "Mở", lam: () => mo(v.ten) }); } else if (v.loai === "xuat") $("hop").open ? bao("Đã xuất xong video", { nut: "Xem", lam: () => hopXong(v.ten) }) : hopXong(v.ten); else if (v.loai === "soat") hopSoat(v.ten); else if (v.loai === "capcut") bao("Đã tạo dự án mới trong CapCut. Nếu chưa thấy thì đóng hẳn CapCut rồi mở lại.");
}

/* ===== Hộp đã xuất và ảnh soát ===== */
async function hopXong(t = ten) {
  const d = cua(t), v = e("video", { src: `/video?ten=${encodeURIComponent(t)}&v=${d?.video_luc}`, preload: "metadata", playsInline: true }), ph = e("div", { className: "phim" }, v, nut("", () => v.play(), { hinh: "phat", "aria-label": "Phát video" })), ds = e("ul"), ki = e("ul", { className: "kiem" }, e("li", {}, icon("dai"), "Đang kiểm video"));
  v.onplay = () => { ph.classList.add("dang_"); v.controls = true; ph.lastChild.hidden = true; }; const dong = (k, s) => e("li", {}, icon(k), s); v.onloadedmetadata = () => { if (!ds.children.length) ds.replaceChildren(dong("phim", "Dài " + phut(v.duration)), dong("man", `${v.videoWidth} x ${v.videoHeight}`)); };
  hop("xong", e("div", {}, ph, e("div", {}, e("h1", { textContent: d?.bot && !d.tu_xuat ? "Bot đã xuất" : "Đã xuất xong" }), ds, hr(), h2("App đã kiểm"), ki, e("div", { className: "n" }, S.tu_xa ? nut("Tải video về máy", () => e("a", { href: "/video?ten=" + encodeURIComponent(t), download: t + ".mp4" }).click(), { className: "c" }) : nut("Mở thư mục", () => goi("/api/mo", { ten: t }).catch(loi), { className: "c" }), !S.tu_xa && t === ten && nut("Tạo dự án CapCut", () => { dongHop(); viec("capcut"); }, { disabled: dangChay }), nut("Đóng", dongHop)))));
  try { const k = await goi("/api/kiem?ten=" + encodeURIComponent(t)); if (!ki.isConnected) return; ds.replaceChildren(dong("phim", "Dài " + phut(k.dai)), dong("man", `${k.w} x ${k.h}`), ...(k.lufs != null ? [dong("song", `Độ to ${phay(k.lufs).replace(",0", "")} LUFS`)] : [])); ki.replaceChildren(...k.muc.map((m) => e("li", { className: m.dat ? "ok" : "canhbao" }, icon(m.dat ? "dat" : "canh_bao"), m.luc?.length && t === ten ? nut(m.chu, () => { dongHop(); if (tab === "cai" || dangTao()) { mauForm.mo = false; moTab("du_an"); } toi(m.luc[0]); }) : m.chu))); } catch (x) { ki.replaceChildren(e("li", { className: "canhbao" }, icon("canh_bao"), S.ban === 2 ? "Chưa kiểm được: " + x.message : "Mở lại app để dùng phần kiểm")); }
}
async function hopSoat(t = ten) {
  const v = cua(t)?.soat, luoi = e("div", { className: "luois" }); hop("soat", e("div", { className: "h" }, e("div", {}, e("h1", { textContent: "Ảnh soát" }), p_("Bấm một hình để tới giây đó.")), nut("Đóng", dongHop)), luoi);
  let ds = []; try { ds = await goi("/api/soat_anh?ten=" + encodeURIComponent(t)); } catch {} if (!ds.length && !v) return luoi.replaceWith(p_("Chưa có ảnh soát. Đóng hộp này rồi bấm nút Ảnh soát ở trên để app tạo.")); if (!ds.length) return luoi.replaceWith(e("img", { alt: "Bảng ảnh soát", style: "width:100%", src: `/soat?ten=${encodeURIComponent(t)}&v=${v}` }));
  luoi.append(...ds.map((k) => nut("", () => { dongHop(); if (t === ten && dangSua()) toi(k / FPS); }))); [...luoi.children].forEach((n, i) => n.append(e("img", { alt: "", loading: "lazy", src: `/soat?ten=${encodeURIComponent(t)}&khung=${ds[i]}&v=${v}` }), phut(ds[i] / FPS)));
}

/* ===== Nối nút, phím tắt ===== */
for (const i of ["lui", "toi", "ve0", "k1", "k2", "phat", "tach", "xoa", "nhan", "hut", "nho", "to", "vua", "tro"]) $(i).append(icon(i)); $("tatam").append(icon("loa"));
const tatTieng = () => { tieng.tat = !tieng.tat; if (tieng.ra) tieng.ra.gain.value = tieng.tat ? 0 : 2; $("tatam").replaceChildren(icon(tieng.tat ? "cam" : "loa")); $("tatam").setAttribute("aria-pressed", tieng.tat); }, batHut = () => { hut = !hut; $("hut").setAttribute("aria-pressed", hut); };
const B = { lui: () => dangSua() && luiToi(truoc, sau), toi: () => dangSua() && luiToi(sau, truoc), ve0: () => toi(0), k1: () => { XEM.dung(); toi(kim - 1 / FPS); }, k2: () => { XEM.dung(); toi(kim + 1 / FPS); }, phat: batTat, tatam: tatTieng, tach: tachTai, xoa: xoaMuc, nhan: nhanDoi, hut: batHut, nho: () => phong(+$("zoom").value - 12), to: () => phong(+$("zoom").value + 12), vua: () => phong(0), luu, soat: () => viec("soat"), nhap: () => viec("xuat", { nhap: true }), xuat: () => { if (dangXuat()) { anTT = false; if (tab === "cai") moTab("du_an"); veTT(); khoa(); } else viec("xuat", { nhap: false }); }, capcut: () => viec("capcut"), dung: () => goi("/api/dung", {}).catch(loi), dong: () => { anTT = true; veTT(); khoa(); }, mochinh: () => { moChinh = !moChinh; veKhung(); } };
for (const [k, f] of Object.entries(B)) $(k).onclick = () => f();
const mTh = $("them").querySelector("menu"), dongTh = () => { mTh.hidden = true; $("themn").setAttribute("aria-expanded", "false"); }; $("themn").append(icon("xuong"));
$("themn").onclick = (v) => { v.stopPropagation(); if (!mTh.hidden) return dongTh(); mTh.replaceChildren(...["soat", "nhap", "capcut"].filter((i) => !$(i).hidden).map((i) => nut($(i).textContent, () => { dongTh(); B[i](); }, { disabled: $(i).disabled }))); mTh.hidden = false; $("themn").setAttribute("aria-expanded", "true"); }; addEventListener("click", dongTh);
$("zoom").oninput = () => phong(+$("zoom").value);
$("cuon").addEventListener("wheel", (v) => { if (v.ctrlKey) { v.preventDefault(); phong(+$("zoom").value - Math.sign(v.deltaY) * 8, v.clientX - $("cuon").getBoundingClientRect().left); } }, { passive: false });
$("keo").onpointerdown = (v) => { $("keo").setPointerCapture(v.pointerId); $("keo").onpointermove = (q) => document.documentElement.style.setProperty("--cao-tl", kep(innerHeight - q.clientY, 130, innerHeight - 320) / (10 * U) + "rem"); $("keo").onpointerup = () => ($("keo").onpointermove = null); };
addEventListener("keydown", (v) => {
  const c = v.ctrlKey || v.metaKey, k = v.key.toLowerCase(), t = v.target, go = t.matches?.("input:not([type=range],[type=checkbox]),textarea,select"); if ($("hop").open) return; if (k === "escape") dongTh();
  if (c && k === "s") { v.preventDefault(); return luu(); } if (go || !dangSua()) return;
  const f = c ? { z: v.shiftKey ? B.toi : B.lui, y: B.toi, d: nhanDoi }[k] : { " ": t.matches?.("button,[type=checkbox],summary") ? null : batTat, delete: xoaMuc, backspace: xoaMuc, s: tachTai, n: batHut, m: tatTieng, home: B.ve0, end: () => toi(tong), ...(t.type === "range" ? {} : { arrowleft: v.shiftKey ? () => toi(kim - 1) : B.k1, arrowright: v.shiftKey ? () => toi(kim + 1) : B.k2 }) }[k]; if (f) { v.preventDefault(); f(); }
});
addEventListener("beforeunload", (v) => { if (ban) v.preventDefault(); });
let henCo = 0; new ResizeObserver(() => { cancelAnimationFrame(henCo); henCo = requestAnimationFrame(() => { veKhung(); veTimeline(); }); }).observe($("cuon")); addEventListener("resize", () => { veKhung(); if (tab !== "cai") veTimeline(); });

const nutPhat = (p) => { $("phat").replaceChildren(icon(p ? "dung" : "phat")); $("phat").setAttribute("aria-label", p ? "Dừng" : "Phát"); };
XEM.gan($("may"));
XEM.nghe("khung", (t) => { if (!XEM.dangPhat()) return; kim = t; veKim(true); if (tieng.chay && Math.abs(tieng.t0 + tieng.ac.currentTime - tieng.c0 - t) > 0.18) { tieng.chay = false; henTieng(); } });
XEM.nghe("phat", () => { nutPhat(true); tieng.bat(); }); XEM.nghe("dung", () => { nutPhat(false); tieng.dung(); veChon(); }); XEM.nghe("cho", () => tieng.dung()); XEM.nghe("tiep", () => XEM.dangPhat() && tieng.bat());
for (const f of ["Nghieng", "Dung", "Viet", "PhuDe", "Nhan", "Manh"]) new FontFace("X" + f, `url(/xem/x/000000000000/${f}.ttf)`).load().then((x) => document.fonts.add(x)).catch(() => {});
veHet();
taiDs().then(async (s) => {
  S.xong = true; if (!daXem) { daXem = new Set(s.du_an.map((d) => d.ten)); ghiDaXem(); } else daXem = new Set(daXem); veHet(); if (s.ban !== 2) bao("Giao diện mới đã có. Đóng cửa sổ đen của app rồi mở lại để dùng đủ các phần mới.", { giu: true });
  const h = decodeURIComponent(location.hash.slice(1)); if (s.viec.chay) { if (s.viec.loai === "lap") mauForm.mo = true; theo(s.viec.loai); veHet(); } const dau = s.du_an.some((d) => d.ten === h) ? h : s.viec.chay && s.viec.loai === "lap" ? null : s.du_an[0]?.ten; if (dau && !mauForm.mo) await mo(dau, false);
}).catch((x) => loi(x));
/* Bot làm xong video mới thì hiện thêm trong danh sách, không đụng tới việc đang sửa */
setInterval(async () => {
  if (dangChay || document.hidden) return; const dau = (d) => d.ten + d.video_luc, cu = S.du_an.map(dau).join(), ten0 = new Set(S.du_an.map((d) => d.ten)); try { await taiDs(); } catch { return; } if (S.du_an.map(dau).join() === cu) return;
  const m = S.du_an.filter((d) => d.bot && !ten0.has(d.ten)); if (tab === "du_an" && !dangTao() && !$("bang").contains(document.activeElement)) veBang(); if (m.length) bao(m.length > 1 ? `Bot vừa giao ${m.length} video mới` : "Bot vừa giao một video mới", { sao: true, nut: "Mở", lam: () => mo(m[0].ten) });
}, 30000);
