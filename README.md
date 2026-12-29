# Tín Hiệu 1900

Game web gợi lại trò chơi truyền hình gọi điện thập niên 2000: gọi tổng đài, nhớ bản đồ, rồi lái xe goòng qua hầm mỏ bằng bàn phím điện thoại, với độ trễ của đường dây.

**Chơi ngay: https://anhnbt.github.io/tin-hieu-1900/**

## Cách chơi

| Phím điện thoại | Bàn phím máy tính | Vuốt trên tivi | Tác dụng |
|---|---|---|---|
| 4 | ← hoặc 4 | sang trái | Nghiêng trái, chọn nhánh trái ở ngã rẽ |
| 6 | → hoặc 6 | sang phải | Nghiêng phải, chọn nhánh phải ở ngã rẽ |
| 8 | ↓ hoặc 8 | xuống | Cúi |

- Giữ phím để giữ tư thế, hoặc bật "Bấm một lần".
- Bản đồ chỉ hiện một lần trước khi vào hầm. Rẽ nhầm là rơi vực, mất 1 trong 3 mạng.
- Lệnh tới trễ 0, 400 hoặc 750 ms tùy đường truyền, nên phải bấm sớm.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm install` | Cài công cụ |
| `npm run dev` | Chơi trên máy này, cổng 5280 |
| `npm run phone` | Build rồi mở cho điện thoại cùng Wi-Fi, cổng 5290. Sửa code xong phải chạy lại |
| `npm test` | Kiểm tra luật chơi, chữ, lưu dữ liệu |
| `npm run e2e` | Kiểm tra trên trình duyệt, cổng 5281. Cần Google Chrome và `npx playwright install webkit` |
| `npm run build` | Kiểm tra kiểu và tạo bản phát hành trong `dist/` |

Mỗi lần đẩy lên `main`, GitHub tự chạy `npm test`, build rồi đưa game lên GitHub Pages. `npm run e2e` không nằm trong đó, phải chạy trên máy trước khi đẩy.

## Hình và ghi công

- Hình pixel tạo bằng AI (Nano Banana 3 và Codex), rồi `tools/build_ride_art.py` cắt và thu nhỏ vào `src/art/`. Tiếng động trộn từ bản thu của [Kenney](https://www.kenney.nl) (CC0) bằng `tools/build_sounds.py`; tiếng phím và giọng nói tạo bằng code.
- Nhân vật, hình, tiếng và lời thoại làm mới. Game không liên quan tới chương trình truyền hình hay hãng game nào.
- Skill trong `.claude/skills/` và `.agents/skills/` là của tác giả khác, giấy phép nằm trong từng thư mục. Nguồn ở `docs/skills.md`.
