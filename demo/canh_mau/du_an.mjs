/* node canh_mau/du_an.mjs <kế hoạch sản phẩm đã tự dựng.json>: ghi src/du_an_mau.json gồm bản tự dựng và một bản khoe hiệu ứng chữ */
import { readFileSync, writeFileSync } from "node:fs";
const F = "src/du_an_mau.json", M = JSON.parse(readFileSync(F, "utf8")), sp = JSON.parse(readFileSync(process.argv[2], "utf8")); delete sp.thieu;
const c = (t) => ({ file: "Cảnh mẫu/" + t, mau: "eq=saturation=1.05:contrast=1.03:brightness=0:gamma=0.98" });
const chu = {
  ten: "Hieu-ung-chu-mau", dang: "promotion", huong: "mẫu hiệu ứng", tieng_goc: false, ket: "ho_den", lufs: -12, phu_de_y: 0.86, logo_mau: "khong", logo_doi: [], the_ten: [],
  clip: { a: c("06-canh-ket.mp4"), b: c("03-ket-cau.mp4"), c: c("04-giot-roi.mp4"), d: c("05-gel-bot.mp4"), e: c("01-dung-rieng.mp4"), f: c("02-can-nhan.mp4") },
  doan: [["a", 0, 2.8, 1, 1.06], ["b", 0.5, 3.3, 1.05, 1], ["c", 0.4, 3.8, 1, 1.04], ["d", 0.5, 3.3, 1, 1.08], ["e", 0.6, 4.6, 1, 1.05]].map(([clip, tu, den, z0, z1]) => ({ clip, tu, den, z0, z1, x: 0.5, y: 0.4 })),
  chu: [
    { luc: 0.3, den: 2.6, y: 0.72, dong: [{ chu: "TÓC KHÔ XƠ", kieu: "dung", mau: "trang", co: 150, vao: "va_cham" }, { chu: "thử cách này nhé", kieu: "viet", mau: "vang", co: 96, vao: "quet", luc: 1.2 }] },
    { luc: 3.3, den: 5.4, y: 0.5, dong: [{ chu: "KẾT CẤU", kieu: "nghieng", mau: "vang", co: 170, vao: "bat_len" }, { chu: "mịn như kem tươi", kieu: "phu_de", mau: "trang", co: 72, vao: "truot_len", luc: 3.8 }] },
    { luc: 6.4, den: 8.7, y: 0.2, dong: [{ chu: "MỖI TỐI 3 GIỌT", kieu: "dung_nghieng", mau: "trang", co: 128, vao: "lap_lanh" }] },
    { luc: 9.5, den: 11.5, y: 0.5, dong: [{ chu: "KHÔNG BẾT DÍNH", kieu: "dung", mau: "vang", co: 138, vao: "khoi", ra: "vo_vun" }] },
    { luc: 12.6, den: 15, y: 0.1, dong: [{ chu: "NHẮN TIN NGAY", kieu: "nghieng", mau: "vang", co: 160, vao: "phong_to" }, { chu: "bấm vào chữ này để sửa", kieu: "viet", mau: "trang", co: 84, vao: "quet", luc: 13.2 }] },
  ],
  phu_de: [[5.8, "nhỏ vào lòng bàn tay"], [7.1, "xoa đều *phần đuôi tóc*"], [8.9, ""]],
  chen: [{ clip: "f", tu: 1.2, luc: 10, den: 11.4, kieu: "the", vao: "bat", ra: "hoa", y: 0.72, z0: 1, z1: 1.08, vien: true }],
  lop: [], phong: [{ luc: 1.2, den: 2.7, z: 1.12, x: 0.4, y: 0.6 }],
  chuyen: [{ kieu: "song", luc: 2.8 }, { kieu: "quat", luc: 5.6 }, { kieu: "chay_sang", luc: 9 }, { kieu: "giay", luc: 11.8 }],
  nhac: [{ file: "gc_groove", luc: 0, den: 9999, db: -8, vao: 0.2, ra: 0.8 }],
  sfx: [{ ten: "gc_impact", luc: 0.45, db: -9 }, { ten: "gc_whoosh", luc: 2.7, db: -8 }, { ten: "gc_whoosh", luc: 5.5, db: -8 }, { ten: "gc_lap_lanh", luc: 6.4, db: -12 }, { ten: "gc_whoosh", luc: 8.9, db: -8 }, { ten: "gc_crunch", luc: 11.8, db: -9 }, { ten: "gc_cham", luc: 12.6, db: -10 }],
  ly_do: { mau: "bản mẫu dựng tay để xem các kiểu chữ và chuyển cảnh" },
};
writeFileSync(F, JSON.stringify({ clip: M.clip, du_an: [sp, chu] }, null, 1));
