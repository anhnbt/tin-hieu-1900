Vẽ hình duyệt tạo hình Tư Lò (tulo_ref)

Làm đúng MỘT nhân vật, đứng, nhìn chính diện, để chủ dự án duyệt. Chưa vẽ tư thế hay đồ vật nào khác.

## Đọc trước
- `docs/superpowers/specs/2026-12-29-mine-cart-design.md`, mục 4 và 9. Bản thiết kế thắng khi khác với skill.
- `.agents/skills/nb3-pixel-character-craft/SKILL.md`, `.agents/skills/create-game-assets/SKILL.md`, `docs/skills.md`.

## Nhân vật
Tư Lò, bác thợ mỏ tí hon người Việt, ngoài 60: người tròn, thấp, râu quai nón bạc, mày rậm, mũ bảo hộ vàng có đèn, áo xanh công nhân, khăn rằn đen trắng quấn cổ, ủng nâu. Vẻ hay cằn nhằn nhưng hiền.

Không được giống Hugo: không phải yêu tinh, tai người nhỏ và tròn, không chỏm tóc dựng, không răng cửa lớn, không đuôi. Không ghi tên game, hãng hay họa sĩ nào vào prompt. Không dùng ảnh của game khác làm mẫu.

## Kỹ thuật
- Pixel thật 128×128, PNG nền trong suốt, nhân vật cao khoảng 100-116 px, chân đặt giữa phía dưới. Không chữ.
- Tối đa 48 màu; tông nâu đất, xanh đêm, ánh đèn vàng nhạt. Không dùng đỏ cam và vàng tươi rực: hai màu đó dành cho vật cản và vàng trong game.
- Bóng dáng phải đọc được khi nhân vật thu còn 48 px.
- Câu hỏi chọn kiểu của skill đã được trả lời: dùng tỉ lệ `heroic_128` nhưng thấp và tròn hơn, chỉ một hình tham chiếu, chưa làm chuyển động.

## Tạo ảnh
- Dùng công cụ tạo ảnh có sẵn của Codex. Không dùng dịch vụ trả phí riêng, không tạo tài khoản, không cần khóa API. Nếu phiên này không có công cụ tạo ảnh thì dừng và báo lại, đừng thay bằng hình vẽ bằng code.
- Tối đa 4 lần tạo. Chọn 2 phương án tốt nhất, khác nhau rõ về tạo hình, đưa cả hai về pixel thật.
- Python: `.venv-art/Scripts/python`. Không cài gì lên máy.

## Được sửa
Chỉ `assets/tulo_ref/` và `docs/art-log.md`. Không commit, không sửa file khác.

## Giao
- `assets/tulo_ref/tulo_ref_a.png`, `tulo_ref_b.png` (128×128).
- `assets/tulo_ref/raw/`: ảnh gốc.
- `assets/tulo_ref/preview.png`: hai phương án phóng 4 lần không làm mờ, đặt trên nền xám đêm, kèm bản thu 48 px.
- `docs/art-log.md`: công cụ và model, prompt, ngày, giấy phép hoặc điều khoản cho từng ảnh.

Kiểm tra: chạy `.agents/skills/create-game-assets/scripts/asset_report.py` cho hai hình với `--expect-size 128x128 --require-alpha --max-colors 48 --json`, phải đạt. Tự mở `preview.png` nhìn lại trước khi báo xong. Báo cáo gồm đường dẫn, kết quả kiểm tra, số lần đã tạo, và điều gì chưa ổn.

Placement: this machine (local), set up on this machine.
