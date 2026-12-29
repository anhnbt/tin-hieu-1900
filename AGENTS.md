# Tín Hiệu 1900: quy tắc cho mọi agent

Bản thiết kế `docs/superpowers/specs/2026-12-29-mine-cart-design.md` là nguồn duy nhất. Đọc nó trước khi làm. Nếu file này khác bản thiết kế thì theo bản thiết kế.

## Phân công
| Ai | Làm gì | Vùng file |
|---|---|---|
| Claude | Kịch bản, luật chơi, code, kiểm thử | `src/`, `tests/`, `e2e/`, `docs/superpowers/` |
| Codex | Hình ảnh | `assets/`, `docs/art-log.md` |

Hình trong game hiện do Claude tạo bằng Nano Banana 3, chủ dự án đã đồng ý ngày 2026-12-29. Không sửa tay file trong `src/art/`: sửa `tools/build_ride_art.py` rồi chạy lại. Ảnh gốc trong `assets/ride/raw/` chỉ có trên máy chủ dự án, không có trong git, đừng xóa.

Brief giao việc nằm ở `docs/briefs/`. Không sửa vùng file của bên kia.

## Luôn đúng
- Không dùng tên, hình, tiếng, lời thoại hay cốt truyện của Hugo.
- Mọi chữ người chơi thấy là tiếng Việt đủ dấu và nằm trong `src/text.ts`.
- Trang vừa màn hình, không cuộn. Hình trong tivi là 320×240, phóng to không làm mờ. Chữ là HTML đặt trên hình.
- Độ trễ 0, 400 hoặc 750 ms, mặc định 400. 3 mạng.
- `src/sim/` và `src/flow.ts` chạy theo nhịp 10 ms, không đọc đồng hồ hay số ngẫu nhiên bên ngoài.
- Tiếng va đập, vàng, kính, tàu trộn từ bản thu CC0 trong `assets/sounds/raw/` bằng `tools/build_sounds.py`, không sửa tay `src/sounds/`. Tiếng phím, chuông và giọng "ư a" tạo bằng code. Âm thanh chỉ mở sau lần bấm đầu tiên. Tiếng hỏng thì game vẫn chạy.
- Máy bật giảm chuyển động: không rung hình, không nhấp nháy.
- Đỏ cam chỉ cho mép vật cản. Vàng tươi chỉ cho vàng và viên ngọc.
- Tư Lò theo đúng mẫu `assets/tulo_ref/tulo_ref_a.png`.

## Phải hỏi chủ dự án
- Tạo ảnh trả tiền: chỉ dùng `tools/nano_banana.py`, theo số ảnh brief cho phép. Không đọc, in hay chép key trong `~/.tin-hieu-1900/gemini.env`, không tự tăng `MAX_IMAGES`.
- Thêm thư viện chạy trong game, đưa game lên mạng.

## Kiểm tra trước khi báo xong
`npm test`, `npm run build`, `npm run e2e`. Cổng: chơi 5280, kiểm thử 5281, điện thoại 5290.
