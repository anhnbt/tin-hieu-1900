# Tín Hiệu 1900: kịch bản và thiết kế màn xe goòng

Trạng thái: chủ dự án đã duyệt ngày 2026-12-29.

Ký hiệu nguồn: **[Chủ]** là điều chủ dự án đã nói. **[Tài liệu]** lấy từ `game_design_document_retro_tv_runner.md`. **[Đề xuất]** là lựa chọn của Claude, sửa được. Chỗ nào khác tài liệu cũ thì theo file này.

## 1. Mục đích

- Ai muốn ôn lại tuổi thơ xem và chơi Hugo trên tivi thì chơi. [Chủ]
- Ký ức cần gợi lại: nhân vật đi xe goòng vào hầm mỏ, người chơi gọi bằng điện thoại bàn. [Chủ]
- Thành công là khi người từng xem chương trình nhận ra ngay cảm giác đó trong 30 giây đầu. [Đề xuất]

**Không làm:** game cho trẻ học toán, game chạy vô tận, đổi làn, nhảy, bảng xếp hạng trên mạng, quảng cáo, tài khoản.

**Coi là hỏng nếu:** người chơi thua vì không kịp thấy vật cản; độ trễ giống lỗi máy thay vì trò vui; nhân vật nhìn giống Hugo.

## 2. Giới hạn

- Không dùng tên, hình, tiếng, lời thoại hay cốt truyện của Hugo. [Tài liệu]
- Web, ưu tiên điện thoại cầm dọc, chơi được trên máy tính. [Tài liệu]
- Mọi chữ hiển thị bằng tiếng Việt đủ dấu.
- Dự án riêng, không dùng chung code hay hình với game Mầm.

## 3. Các cách làm đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| **Viết mới bằng TypeScript + Vite + Canvas 2D (đang chọn)** | Đúng cách chơi nghiêng, cúi, ngã rẽ; nhẹ | Phải tự viết phần vẽ chiều sâu |
| Dựng trên `phanngoc/neon-lane-runner` (MIT) | Có sẵn vòng lặp, vuốt, âm thanh | Xoay quanh đổi làn và chạy vô tận, phải sửa gần hết |
| React + Tailwind như tài liệu cũ | Quen thuộc với nhiều người | Thừa cho game một màn hình |

Chủ dự án duyệt cách đầu tiên ngày 2026-12-29.

## 4. Nhân vật và câu chuyện [Đề xuất]

**Tư Lò**, bác thợ mỏ tí hon: người tròn, râu quai nón bạc, mũ bảo hộ vàng có đèn, áo xanh công nhân, khăn rằn. Tính hay cằn nhằn nhưng thương người chơi. Gọi người chơi là "cháu", xưng "bác". Tránh mọi nét giống Hugo: không phải yêu tinh, không tai to nhọn, không chỏm tóc dựng, không răng cửa lớn.

**Cô Tổng Đài**: chỉ có lời trên màn hình, giọng lịch sự kiểu tổng đài cũ. Gọi người chơi là "bạn".

**Chuyện:** hầm mỏ cũ có viên ngọc Đèn Trời. Bác Tư Lò có xe goòng và bản đồ, nhưng mắt kém nên cần người ở đầu dây bên kia chỉ đường.

## 5. Kịch bản một lượt chơi

Một lượt đi hết hầm dài khoảng 80 giây, chưa tính mở đầu.

| # | Cảnh | Thời lượng | Hình | Lời |
|---|---|---|---|---|
| 1 | Chờ gọi | Tới khi bấm | Tivi nhiễu nhẹ, chữ "TÍN HIỆU 1900", nút lớn "GỌI TỔNG ĐÀI", chỗ chọn đường truyền | |
| 2 | Quay số | 2,5 giây | Bàn phím tự sáng 1-9-0-0 có tiếng phím, rồi 2 hồi chuông | Cô Tổng Đài: "Tổng đài 1900 xin nghe. Mời bạn giữ máy!" |
| 3 | Lên sóng | 2 giây | Hết nhiễu, bác Tư Lò quay lại vẫy tay | "A lô! Nghe rõ không cháu? Lên xe nào!" |
| 4 | Xem bản đồ | 5 giây | Bản đồ giấy, 4 ngã rẽ, đường đúng tô đỏ, có mũi tên trái/phải ở từng ngã | "Nhìn kỹ đường đỏ nhé, bác không mở lại đâu!" |
| 5 | Trong hầm | Khoảng 70 giây | 5 đoạn hầm, xen giữa là 4 ngã rẽ | Xem mục 7 |
| 6a | Tới đích | 4 giây | Buồng ngọc sáng rực, bác giơ ngọc lên | "Đèn Trời đây rồi! Cháu giỏi quá!" |
| 6b | Hết mạng | 3 giây | Bác dí sát mặt vào kính tivi, gõ cộc cộc | Một câu ngẫu nhiên ở mục 7 |
| 7 | Kết quả | Tới khi bấm | Điểm, kỷ lục, nút "GỌI LẠI" | Cô Tổng Đài: "Cảm ơn bạn đã gọi. Hẹn gặp lại!" |

Cảnh 2, 3, 4 và 6 bỏ qua được bằng một lần bấm phím bất kỳ, tính từ 0,5 giây sau khi cảnh bắt đầu. Phím dùng để bỏ qua không trở thành lệnh trong hầm. Khi "GỌI LẠI", bỏ cảnh 2 và 3, vào thẳng bản đồ mới.

## 6. Cách chơi

### 6.1 Điều khiển

Xe chạy trên một đường ray, tự đi. [Chủ xác nhận xe goòng; nghiêng thay vì đổi làn là đề xuất, chưa có nguồn chắc chắn]

| Phím | Vuốt trên tivi | Máy tính | Tác dụng |
|---|---|---|---|
| 4 | Trái | ← hoặc 4 | Nghiêng trái; ở ngã rẽ thì rẽ trái |
| 6 | Phải | → hoặc 6 | Nghiêng phải; ở ngã rẽ thì rẽ phải |
| 8 | Xuống | ↓ hoặc 8 | Cúi |
| Khác | | | Chỉ kêu tiếng phím, không có tác dụng |

- Giữ phím thì giữ tư thế; thả ra thì ngồi lại. Mỗi lần bấm giữ tư thế ít nhất 0,6 giây. Một cú vuốt giữ 0,6 giây.
- Lệnh mới thay lệnh cũ; không nghiêng và cúi cùng lúc.
- Có tùy chọn "Bấm một lần" thay cho giữ phím: mỗi lần bấm giữ tư thế 0,9 giây.
- Đổi tư thế mất 0,12 giây, va chạm tính theo tư thế đích ngay từ đầu.

### 6.2 Độ trễ đường truyền

Mọi lần bấm và thả đều có tác dụng sau một khoảng trễ. Phản hồi tại bàn phím thì tức thì: phím lún, tiếng phím, rung nhẹ nếu máy hỗ trợ, đèn TX ở góc tivi nháy. [Tài liệu]

| Đường truyền | Trễ |
|---|---|
| Cáp quang | 0 ms |
| Điện thoại bàn (mặc định) | 400 ms |
| Tổng đài quá tải | 750 ms |

Đổi được ở cảnh 1 và cảnh 7. Kỷ lục lưu riêng cho từng loại.

### 6.3 Vật cản và vàng

| Loại | Hình | Tránh bằng |
|---|---|---|
| Bên trái | Xà gỗ hoặc đá nhô từ vách trái | Nghiêng phải |
| Bên phải | Xà gỗ hoặc đá nhô từ vách phải | Nghiêng trái |
| Trên trần | Xà thấp hoặc nhũ đá | Cúi |
| Vàng | Cục vàng treo sát vách trái hoặc phải | Nghiêng về phía vàng để nhặt |

- Mỗi thời điểm chỉ có một vật cần phản ứng, luôn tránh được.
- Vật hiện rõ trước khi tới 2,6 giây ở đoạn 1, giảm đều còn 1,9 giây ở đoạn 5. Con số này giữ như nhau với mọi đường truyền, nên trễ 750 ms vẫn còn ít nhất 1,15 giây để nhìn và bấm.
- Khoảng cách giữa hai vật: 1,8 giây ở đoạn 1, giảm đều còn 1,3 giây ở đoạn 5.
- Vật sinh ngẫu nhiên: khoảng 30% vàng, phần còn lại chia đều ba loại; không quá 2 vật cản cùng loại liền nhau.
- **Chỗ tập:** ba vật đầu tiên của đoạn 1 luôn là trái, phải, trần. Mỗi vật kèm hình phím cần bấm, hiện đúng lúc nên bấm với độ trễ đang chọn. Đâm ở đây không mất mạng, bác nhắc "Đường dây chậm lắm, bấm sớm lên cháu!". Lượt sau, loại nào người chơi đã tránh được thì không hiện hình phím nữa. [Đề xuất]
- Mỗi đoạn dài khoảng 11 giây.

### 6.4 Ngã rẽ

- Mỗi lượt sinh 4 ngã rẽ, mỗi ngã rẽ trái hoặc phải, không cả 4 giống nhau.
- Biển "NGÃ RẼ" hiện trước 3 giây. Từ lúc đó tới lúc rẽ không có vật cản nào. Ghi đang chỉ về một phía ngẫu nhiên và nhìn thấy được.
- Lệnh 4 hoặc 6 cuối cùng **đã bấm** trước khi tới chỗ rẽ quyết định hướng, kể cả khi lệnh còn trên đường dây. Bấm trước khi biển hiện cũng tính, nếu đã qua vật cản cuối của đoạn. Không bấm thì xe theo ghi đang chỉ. (Sửa sau khi chủ dự án chơi thử: luật cũ tính theo lúc lệnh tới nơi, nên bấm đúng vẫn rơi vực.)
- Bản đồ ghi "BẮT ĐẦU" và số 1 đến 4 ở từng ngã rẽ. Biển trong hầm ghi cùng số, ví dụ "NGÃ RẼ 2/4".
- Rẽ đúng: cộng điểm, đi tiếp.
- Rẽ nhầm: ray cụt, xe rơi xuống vực, cảnh 2,5 giây, mất 1 mạng. [Chủ: rơi vực] Còn mạng thì xe trở lại ngay sau ngã rẽ đó, trên đường đúng.

### 6.5 Mạng và điểm

- 3 mạng, hiện bằng 3 đèn mũ. Đâm thì mất 1 mạng, xe khựng 0,6 giây, sau đó không va chạm trong 1,5 giây.
- Hết mạng vì đâm hoặc vì rơi vực đều sang cảnh 6b.

| Việc | Điểm |
|---|---|
| Tránh một vật cản | 20 |
| Nhặt vàng | 50 |
| Rẽ đúng | 200 |
| Tới đích | 500, cộng 300 cho mỗi mạng còn lại |

### 6.6 Trạng thái

`IDLE → DIALING → ON_AIR → MAP → RIDING ⇄ (HIT | FALLING) → (TREASURE | KNOCK_SCREEN) → RESULT → MAP`

Chuyển tab hoặc khóa máy khi đang trong hầm thì tạm dừng, hiện "Đường dây tạm giữ. Bấm phím bất kỳ để nối lại." Lệnh đang chờ trong hàng đợi bị xóa.

### 6.7 Nền của luật chơi

- Luật chạy theo nhịp cố định, tách khỏi tốc độ vẽ; mọi bộ đếm, kể cả hàng đợi trễ, dừng khi tạm dừng.
- Mỗi lượt sinh từ một mã số; cùng mã và cùng lệnh thì ra cùng kết quả, để kiểm thử lại được.
- "GỌI LẠI" tạo lượt mới từ một chỗ duy nhất, không xóa từng biến.

## 7. Lời thoại

Hiện trong bong bóng, kèm tiếng "ư a" tạo bằng code; không có giọng đọc. Trong hầm chỉ nói ở các sự kiện dưới, mỗi câu 1,5 giây, không che vật cản.

| Lúc | Câu (chọn ngẫu nhiên, không lặp câu vừa dùng) |
|---|---|
| Vào hầm | "Bám chắc nhé cháu!" / "Tối thui à, cháu nhìn giùm bác!" |
| Đâm bên cạnh | "Ui da, cái vai bác!" / "Nghiêng người chứ cháu!" |
| Đâm trên đầu | "Cốp! May có cái mũ!" / "Cúi xuống chứ cháu ơi!" |
| Nhặt vàng (tối đa 1 lần mỗi đoạn) | "Vàng kìa, vàng kìa!" / "Tối nay có phở rồi!" |
| Thấy ngã rẽ | "Trái hay phải đây cháu?" / "Bản đồ chỉ hướng nào nhỉ?" |
| Rẽ đúng | "Nhớ giỏi đấy!" / "Đúng đường rồi!" |
| Rơi vực | "Ơ... hết đường ray rồiiii!" / "Bác đã bảo nhìn kỹ bản đồ màaaa!" |
| Còn 1 mạng | "Còn mỗi cái đèn này thôi đấy!" |
| Gõ màn hình, đường truyền có trễ | "Này, bấm sớm hơn chút đi!" / "Cháu ngủ quên bên điện thoại à?" / "Mẹ gọi ăn cơm rồi hả cháu?" |
| Gõ màn hình, cáp quang | "Mạng nhanh thế mà còn trượt!" / "Cháu ngủ quên bên điện thoại à?" |

Toàn bộ chữ nằm trong một file `src/text.ts`.

## 8. Bố cục và cảm giác

- Khung dọc 9:16 dùng `100dvh`, không cuộn. Trên: tivi CRT có viền nhựa, sọc ngang, kính lồi nhẹ. Dưới: bàn phím 12 phím, phím 4, 6, 8 nổi bật. Máy tính: cùng khung, đặt giữa màn hình.
- Hình trong tivi tỉ lệ 4:3, vẽ ở **320×240** rồi phóng to không làm mờ.
- Góc nhìn từ sau xe, nhìn sâu vào hầm. [Đề xuất]
- Trong tivi: 3 đèn, điểm, độ trễ (ví dụ "TRỄ 400"), đèn TX.
- Va chạm rung hình ngắn; máy bật giảm chuyển động thì không rung, không nhấp nháy, sọc đứng yên.
- Âm thanh tạo bằng code: tiếng phím DTMF chuẩn, chuông, bánh xe lạch cạch nhanh dần, va chạm, vàng, rơi, gõ kính. Chỉ mở sau lần bấm đầu tiên. Có nút tắt tiếng, trình duyệt nhớ lựa chọn.

## 9. Đồ họa: Codex làm

Chủ dự án giao Codex, dùng skill [`nb3-pixel-character-craft`](https://github.com/cayden970207/nb3-pixel-character-craft) (code MIT; mannequin CC0). [Chủ]

**Điều cần biết về skill:** nó dựng sẵn cho nhân vật đi bộ nhìn từ trên hoặc từ bên, không có tư thế ngồi xe nhìn từ sau. Vì vậy dùng phần nhân vật để chốt tạo hình và cách tách pixel, phần `skills/nb3-pixel-prop-craft` cho đồ vật. Skill viết cho Nano Banana 3, tính khoảng 0,025 USD một ảnh theo tài liệu của nó, và bắt buộc báo số ảnh, chi phí rồi chờ đồng ý trước khi tạo.

Yêu cầu chung: PNG nền trong suốt, pixel thật theo đúng kích thước dưới, tối đa 48 màu chung, tông đất nâu, xanh đêm, ánh đèn vàng. Không có chữ trong hình. Không đưa ảnh Hugo làm mẫu.

Màu có nghĩa cố định: đỏ cam chỉ cho mép vật cản nguy hiểm, vàng tươi chỉ cho vàng và viên ngọc (ánh đèn dùng vàng nhạt hơn). Vật cản và vàng phải khác nhau cả về hình dáng, tương phản với vách hầm ít nhất 3:1, nhận ra được khi còn nhỏ ở xa. Codex dùng `gamedev-craft-visual-readability` để tự kiểm tra trên ảnh chụp trong game.

| ID | Nội dung | Kích thước | Khung |
|---|---|---|---|
| `tulo_ref` | Tư Lò đứng, chính diện, để duyệt tạo hình | 128×128 | 1 |
| `tulo_sit` | Ngồi xe, nhìn từ sau | 96×96 | 2 |
| `tulo_lean` | Nghiêng trái (nghiêng phải lật hình) | 96×96 | 2 |
| `tulo_duck` | Cúi | 96×96 | 2 |
| `tulo_hit` | Bị đâm | 96×96 | 2 |
| `tulo_wave` | Chính diện, vẫy tay | 128×128 | 2 |
| `tulo_knock` | Cận mặt, gõ kính | 160×160 | 2 gõ, 2 nói |
| `tulo_win` | Giơ viên ngọc | 128×128 | 2 |
| `cart` | Xe goòng nhìn từ sau | 96×64 | 2 |
| `cart_fall` | Xe và bác rơi, nhìn từ bên | 96×96 | 2 |
| `obs_side_beam`, `obs_side_rock` | Vật cản vách trái (vách phải lật hình) | 128×128 | 1 mỗi loại |
| `obs_top_beam`, `obs_top_rock` | Vật cản trần | 192×96 | 1 mỗi loại |
| `gold` | Cục vàng lấp lánh | 32×32 | 4 |
| `frame_timber` | Khung gỗ chống hầm, rỗng giữa | 256×192 | 1 |
| `sign_fork` | Biển ngã rẽ, để trống phần chữ | 64×64 | 1 |
| `lamp_life` | Đèn mũ sáng và tắt | 16×16 | 2 |
| `bg_abyss`, `bg_treasure`, `bg_map` | Vực, buồng ngọc, giấy bản đồ trống | 320×240 | 1 mỗi loại |

Mỗi hình ghi kèm: công cụ và model, prompt, ngày, giấy phép.

Vách hầm, đường ray, đường trên bản đồ, khung tivi và bàn phím vẽ bằng code, không cần Codex.

**Thứ tự:** `tulo_ref` trước, chủ dự án duyệt; rồi `tulo_sit` và `cart` để thử trong game; đạt mới làm phần còn lại. `tulo_sit` chỉ đặt sau khi bản hình khối đã chơi được. Trong lúc chờ, game dùng hình khối thay thế có cùng ID và kích thước, nên thay hình không phải sửa code.

## 10. Thứ tự làm và nghiệm thu

1. **Chơi được bằng hình khối:** đủ cảnh 1 đến 7, điều khiển, độ trễ, ngã rẽ, tiếng phím.
2. **Hình của Codex**, theo thứ tự ở mục 9.
3. **Hoàn thiện:** lời thoại, hiệu ứng tivi, cài như ứng dụng (PWA).

Nghiệm thu:
- Phần luật chơi tách khỏi phần vẽ, có kiểm thử tự động: lệnh có tác dụng đúng độ trễ; mọi vật cản sinh ra đều tránh được ở cả ba độ trễ; ngã rẽ đúng, sai và không bấm; mất mạng, điểm, kỷ lục; chỗ tập không trừ mạng; phím bỏ qua cảnh không thành lệnh; tạm dừng lâu không làm nhảy trạng thái.
- Đi hết một lượt bằng kiểm thử trên trình duyệt ở cỡ iPhone và máy tính.
- Không cuộn, không phóng to khi bấm nhanh, trên Safari iPhone và Chrome Android.
- Một người từng xem chương trình cũ chơi thử và nhận ra không khí đó mà không được báo trước.

## 11. Skill và phân công

| Ai | Việc | Skill |
|---|---|---|
| Claude | Kịch bản, luật chơi, điều khiển, kiểm thử, ghép hình vào game | [`gamedev-craft`](https://github.com/ndragun92/gamedev-craft) (MIT): vertical-slice, controls, onboarding, feedback, recovery; [`awesome-gamedev-agent-skills`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) (Apache-2.0): game-feel, audio-design, web-game-playtest |
| Codex | Toàn bộ hình ở mục 9 | `nb3-pixel-character-craft`, `gamedev-craft-visual-readability`, `create-game-assets` |

Skill đã cài trong thư mục dự án này, không cài chung cho cả máy; nguồn và phiên bản ở `docs/skills.md`. Khi skill khác với bản thiết kế thì theo bản thiết kế.

## 12. Người làm tự quyết

Cách vẽ chiều sâu, cấu trúc file, màu và chất liệu khung tivi, âm sắc từng tiếng, tinh chỉnh các con số ở mục 6 trong khoảng ±20% khi chơi thử, miễn vật cản vẫn tránh được ở mức trễ 750 ms.
