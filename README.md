# Tự edit video

App tự dựng video dọc 9:16 cho salon, spa và mỹ phẩm. Bạn đưa cảnh quay vào, app chọn đoạn, cắt quãng im, đặt phụ đề, chuyển cảnh, nhạc không lời và tiếng động, rồi mở bản dựng trên timeline để bạn sửa và xuất MP4.

Dùng thử, không cần đăng nhập: https://tu-edit-video.quartz-wildebeest.workers.dev

Có hai bản dùng chung một giao diện (`web/`) và một bộ dựng hình (`dung_hinh/`):

| | Bản web (`demo/`) | Bản cài máy (thư mục gốc) |
|---|---|---|
| Chạy ở đâu | Trong trình duyệt, không cần máy chủ | Máy Windows có card NVIDIA |
| Clip của bạn | Ở lại trong trình duyệt | Ở lại trên máy |
| Nghe lời nói | PhoWhisper base | faster-whisper, bản lớn hơn nên nghe đúng hơn |
| Hiểu nội dung cảnh | Theo độ nét, màu, chuyển động, tiếng nói | Thêm nhận diện nội dung bằng SigLIP 2 |
| Tách người khỏi nền | Không | Có |

## Chạy bản web

Cần Node 22 trở lên và Chrome hoặc Edge mới.

```powershell
cd demo
npm install
npm run dev
```

Mở http://localhost:5197. Lần đầu làm video có người nói, trình duyệt tải mô hình nghe tiếng Việt khoảng 77 MB từ Hugging Face rồi nhớ lại.

Đưa lên Cloudflare Workers (tệp tĩnh, không có máy chủ riêng):

```powershell
npm run deploy
```

## Chạy bản cài máy

1. Cài Python 3.12, FFmpeg và Node, rồi chạy `pip install -r requirements.txt`.
2. Tạo thư mục công cụ, đặt đường dẫn vào biến môi trường `TU_EDIT_CONG_CU`. Trong đó cần thư mục `remotion` đã cài `@remotion/cli`, `remotion`, `react`, `react-dom` cùng phiên bản với `demo/package.json`.
3. Chạy `python tai_mo_hinh.py` để tải SigLIP 2. Mô hình faster-whisper đặt ở `cache/faster-whisper` trong thư mục công cụ.
4. Đặt `yunet.onnx` (tìm mặt) và `rvm_mobilenetv3_fp32.torchscript` (tách người) vào `mo_hinh/`.
5. Đặt logo của bạn vào `thuong_hieu/logo_trang.png` và `thuong_hieu/logo_den.png`, ghi tên hãng vào `ten_thuong_hieu` trong `tri_thuc/tu_dien.json`.
6. Bấm đúp `Mở app.bat`.

Phần nối với bot riêng và phần ghi dự án CapCut không có trong kho mã này.

## Các phần chính

- `web/`: giao diện, timeline, bảng chỉnh.
- `dung_hinh/`: chữ, chuyển cảnh, lớp phủ viết bằng Remotion. Khung xem và bản xuất dùng chung nên giống nhau.
- `lap_ke_hoach.py`, `dao_dien.py`, `san_pham.py`: chọn câu, chọn cảnh, chọn kỹ thuật theo nội dung từng clip.
- `tri_thuc/`: số đo học từ 21 clip mẫu (đã ẩn tên), từ điển sửa lỗi nghe.
- `demo/src/lap.ts`: bản rút gọn của bộ lập kế hoạch, chạy trong trình duyệt.
- `demo/src/phim.ts`, `xuat.tsx`: đọc, cắt, ghép và mã hoá video bằng WebCodecs.
- `demo/canh_mau/`: mã tạo 6 cảnh mẫu 3D. Sản phẩm "Hạt Mầm" là hàng tưởng tượng.

## Thư viện và giấy phép

| Thư viện | Dùng để | Giấy phép |
|---|---|---|
| [Remotion](https://github.com/remotion-dev/remotion) | Dựng hình, khung xem, xuất | Giấy phép riêng: miễn phí cho cá nhân và công ty tối đa 3 người, đông hơn phải mua |
| [Mediabunny](https://github.com/Vanilagy/mediabunny) | Đọc, ghi, cắt video trong trình duyệt | MPL-2.0 |
| [Transformers.js](https://github.com/huggingface/transformers.js) | Chạy mô hình nghe trong trình duyệt | Apache-2.0 |
| [PhoWhisper](https://github.com/VinAIResearch/PhoWhisper) | Nghe tiếng Việt | BSD-3-Clause |
| [faster-whisper](https://github.com/SYSTRAN/faster-whisper) | Nghe lời nói trên máy | MIT |
| [three.js](https://github.com/mrdoob/three.js) | Tạo cảnh mẫu | MIT |

Bộ xuất trong trình duyệt của Remotion gửi số liệu sử dụng về Remotion mỗi lần xuất. Số liệu này không có video của bạn.

Font trong `font/` theo giấy phép OFL, xem các tệp `OFL-*.txt`. Nhạc và tiếng động `gc_*` do bộ tạo âm của app tổng hợp. Mã nguồn của app chưa gắn giấy phép mở.
