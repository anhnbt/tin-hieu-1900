Vẽ Tư Lò ngồi xe và xe goòng, nhìn từ sau (tulo_sit, cart)

Hai hình này để thử trong bản game đang chạy bằng hình khối. Chỉ làm đúng hai ID này.

## Đọc trước
- `docs/superpowers/specs/2026-12-29-mine-cart-design.md`, mục 4 và 9.
- `docs/art-log.md`. Chủ dự án đã duyệt mẫu A: `assets/tulo_ref/tulo_ref_a.png`. Đây là chuẩn cho màu, chất liệu, độ dày viền và tỉ lệ. Dùng nó làm ảnh đầu vào khi tạo.
- `.agents/skills/nb3-pixel-character-craft/skills/nb3-pixel-prop-craft/SKILL.md` cho xe, `.agents/skills/gamedev-craft-visual-readability/SKILL.md` để tự kiểm tra.

## Hai hình
Người chơi nhìn theo sau xe đang chạy vào hầm. Game vẽ Tư Lò trước, rồi vẽ xe đè lên. Xe che phần dưới của Tư Lò.

**`tulo_sit`: 96×96 mỗi khung, 2 khung.** Nhìn thẳng từ sau lưng, không thấy mặt. Thấy sau mũ vàng đất, mép râu bạc ló hai bên má, hai tai người nhỏ, nút khăn rằn ở gáy, lưng áo xanh, hai tay bám thành xe. Mũ rộng khoảng 48 px, tâm mũ ở khoảng hàng 26. Từ hàng 66 trở xuống sẽ bị xe che, vẫn vẽ liền tới đáy. Cân giữa theo chiều ngang. Khung 2 chỉ xóc nhẹ xuống 1 px, cùng một người, không đổi chi tiết.

**`cart`: 96×64 mỗi khung, 2 khung.** Xe goòng sắt cũ nhìn thẳng từ sau: miệng rộng khoảng 92 px ở trên, đáy hẹp hơn, đinh tán, vài vết gỉ nâu, hai bánh ló ở dưới, tâm bánh cách tâm xe khoảng 30 px mỗi bên. Miệng xe ở khoảng hàng 2-9. Không vẽ người và đường ray. Khung 2 chỉ khác vị trí bánh.

## Kỹ thuật
- PNG nền trong suốt, pixel thật, không chữ, tối đa 48 màu chung cho cả hai hình. Lấy màu từ mẫu A khi có thể.
- Không đỏ cam, không vàng tươi rực: hai màu đó dành cho vật cản và vàng. Gỉ sắt phải là nâu trầm.
- Nổi rõ trên vách hầm màu `#3a2d29` và `#2b2430`.
- Không được giống Hugo. Không ghi tên game, hãng hay họa sĩ vào prompt, không dùng ảnh game khác.

## Tạo ảnh
- Công cụ tạo ảnh có sẵn của Codex. Không dịch vụ trả phí riêng, không khóa API. Tối đa 6 lần tạo cho cả hai hình.
- Tạo một khung cho mỗi hình rồi làm khung 2 bằng cách dịch pixel, để hai khung không lệch nhau.
- Python: `.venv-art/Scripts/python`. Không cài gì lên máy.

## Được sửa
Chỉ `assets/tulo_sit/`, `assets/cart/` và `docs/art-log.md`. Không commit, không sửa file khác.

## Giao
- `assets/tulo_sit/tulo_sit.png` (192×96) và `assets/cart/cart.png` (192×64): hai khung xếp ngang.
- `assets/<id>/raw/`: ảnh gốc.
- `assets/cart/preview.png`: ghép đúng như game trên nền `#3a2d29`, khung 320×240, tâm `tulo_sit` ở (160, 164), tâm `cart` ở (160, 212), xe đè lên người; phóng 3 lần không làm mờ, cả hai khung cạnh nhau.
- `docs/art-log.md`: thêm mục cho từng hình: công cụ, prompt, ảnh đầu vào, ngày, điều khoản.

Kiểm tra: `asset_report.py` của `create-game-assets` cho hai file với `--expect-size` đúng cỡ trên, `--require-alpha --max-colors 48 --json`, phải đạt. Tự mở `preview.png`, so với mẫu A: có nhận ra cùng một người không, tay có khớp miệng xe không. Báo cáo gồm đường dẫn, kết quả kiểm tra, số lần tạo và điều gì chưa ổn.

Placement: this machine (local), set up on this machine.
