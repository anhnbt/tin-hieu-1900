# Tín Hiệu 1900

Game web gợi lại trò chơi truyền hình gọi điện thập niên 2000: chọn trò với cô tổng đài, rồi lái một bác thợ mỏ cáu kỉnh, và nếu muốn thì qua đường dây có độ trễ như ngày xưa. Có ba màn: đi xe goòng, cưỡi đà điểu và leo dây.

**Chơi ngay: https://anhnbt.github.io/tin-hieu-1900/**

## Cách chơi

Bấm "CHƠI" hoặc chạm vào tivi rồi chọn màn. Trên điện thoại, chạm hoặc vuốt ở bất kỳ đâu trên trang; trên máy tính, dùng phím mũi tên hoặc phím số.

| Điện thoại | Máy tính | Xe goòng | Đà điểu | Leo dây |
|---|---|---|---|---|
| Chạm nửa trái, hoặc vuốt trái | ← hoặc 4 | Nghiêng trái, rẽ trái | Sang làn trái, rẽ trái | Chuyền dây trái |
| Chạm nửa phải, hoặc vuốt phải | → hoặc 6 | Nghiêng phải, rẽ phải | Sang làn phải, rẽ phải | Chuyền dây phải |
| Vuốt xuống | ↓ hoặc 8 | Cúi | | |
| Vuốt lên, hoặc chạm biển ▲ | ↑ hoặc 2 | | Đi thẳng ở ngã rẽ | |
| Chạm biển "Bản đồ" | 0 | | Xem bản đồ ở ngã rẽ | |

- Giữ ngón tay hoặc phím để giữ tư thế, hoặc bật "Bấm một lần".
- Bản đồ chỉ hiện một lần trước khi vào hầm. Rẽ nhầm là rơi vực, mất 1 trong 3 mạng.
- Đường truyền "Cáp quang" không trễ. "Điện thoại bàn" trễ 400 ms và "Tổng đài quá tải" trễ 750 ms, nên phải bấm sớm. Kỷ lục lưu riêng cho từng đường truyền.
- Trên máy tính, `Enter` để bắt đầu và để chơi lại màn vừa xong.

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

- Hình pixel tạo bằng AI (Nano Banana 3 và Codex), rồi `tools/build_ride_art.py` cắt và thu nhỏ vào `src/art/`. Tiếng động trộn từ bản thu của [Kenney](https://www.kenney.nl) (CC0) bằng `tools/build_sounds.py`; tiếng phím, tiếng gió, tiếng lá và tiếng rè đường dây tạo bằng code (`src/ambience.ts`). Giọng nói tạo bằng [VieNeu-TTS](https://github.com/pnnbao97/VieNeu-TTS) (Apache-2.0), giọng có sẵn, bằng `tools/build_voices.py` và `tools/choose_voices.py`.
- Nhân vật, hình, tiếng và lời thoại làm mới. Game không liên quan tới chương trình truyền hình hay hãng game nào.
- Skill trong `.claude/skills/` và `.agents/skills/` là của tác giả khác, giấy phép nằm trong từng thư mục. Nguồn ở `docs/skills.md`.
