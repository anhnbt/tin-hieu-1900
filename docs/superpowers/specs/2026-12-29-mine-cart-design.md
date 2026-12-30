# Tín Hiệu 1900: kịch bản và thiết kế màn xe goòng

Trạng thái: chủ dự án đã duyệt ngày 2026-12-29.

Ký hiệu nguồn: **[Chủ]** là điều chủ dự án đã nói. **[Tài liệu]** lấy từ `game_design_document_retro_tv_runner.md`. **[Đề xuất]** là lựa chọn của Claude, sửa được. Chỗ nào khác tài liệu cũ thì theo file này.

**Thay đổi ngày 2026-12-30 (chủ dự án yêu cầu):** không vẽ bàn phím điện thoại nữa. Chạm nửa trái, nửa phải, hoặc vuốt ở bất kỳ đâu trên trang; máy tính dùng phím mũi tên hoặc phím số. Gợi ý, lệnh đang trên đường dây và lúc quay số hiện trên tivi. Phần này thay mọi câu dưới đây nói về bàn phím trên màn hình.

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

> **Thay đổi 2026-12-30 (chủ dự án duyệt):** bỏ cảnh 2 (quay số). Nút "CHƠI" hoặc chạm tivi đánh thức bác Tư Lò và mở menu ngay. Mặc định là đường truyền không trễ; sau lần thắng đầu tiên ở mức này, Cô Tổng Đài mời thử mức 400 ms, chỉ một lần. Cảnh kết quả có "CHƠI LẠI" (vào thẳng màn vừa chơi, xe goòng thì vào thẳng bản đồ mới) và "CHỌN MÀN KHÁC". Trạng thái: `IDLE → MENU → ON_AIR → MAP → ...`. Những chỗ dưới đây nói khác thì theo ghi chú này.

| # | Cảnh | Thời lượng | Hình | Lời |
|---|---|---|---|---|
| 1 | Chờ gọi | Tới khi bấm | Tivi nhiễu nhẹ, chữ "TÍN HIỆU 1900", nút lớn "GỌI TỔNG ĐÀI", chỗ chọn đường truyền | |
| 2 | Quay số | 2,5 giây | Bàn phím tự sáng 1-9-0-0 có tiếng phím, rồi 2 hồi chuông | Cô Tổng Đài: "Tổng đài 1900 xin nghe. Mời bạn giữ máy!" |
| 3 | Lên sóng | 2 giây | Hết nhiễu, bác Tư Lò quay lại vẫy tay | "A lô! Nghe rõ không cháu? Lên xe nào!" |
| 4 | Xem bản đồ | 5 giây | Bản đồ giấy, 4 ngã rẽ, đường đúng tô đỏ, có mũi tên trái/phải ở từng ngã | "Nhìn kỹ đường đỏ nhé, bác không mở lại đâu!" |
| 5 | Trong hầm | Khoảng 70 giây | 5 đoạn hầm, xen giữa là 4 ngã rẽ | Xem mục 7 |
| 6a | Tới đích | 4 giây | Buồng ngọc sáng rực, bác giơ ngọc lên | "Đèn Trời đây rồi! Cháu giỏi quá!" |
| 6b | Hết mạng | 3 giây | Bác dí sát mặt vào kính tivi, gõ cộc cộc. Kính nứt thêm sau mỗi cú gõ, cú thứ tư thì vỡ, mảnh văng xuống | Một câu ngẫu nhiên ở mục 7 |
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

### 7.1 Hài hước

Ngày 2026-12-29 chủ dự án thấy game còn thiếu chất hài của trò chơi truyền hình ngày xưa. [Chủ] Các trò dưới đây tự nghĩ ra, không lấy của Hugo. Bảng trên là bộ câu đầu tiên; `src/text.ts` là danh sách đầy đủ hiện nay.

- **Màn mở đầu:** bác ngủ gật ở góc tivi, cứ 3,5 giây im lặng lại giục gọi điện. Bấm phím nào bác cũng giật mình rồi cười, mỗi phím một câu trả lời riêng.
- **Trong hầm:** 6 giây không có gì để nói thì bác tán gẫu. Đâm cùng một loại hai lần, hoặc né 5 lần liền thì có câu riêng. Đâm xong thấy sao quay quanh đầu.
- **Rơi vực, 3,3 giây:** xe đứng yên giữa không trung, bác nhún vai, giơ cái ô tí hon, 1,1 giây sau mới rơi.
- **Hết mạng, 5,4 giây:** gõ kính, kính vỡ thì hốt hoảng "Đừng mách mẹ nhé!", rồi lè lưỡi trêu.
- **Tới đích, 5,4 giây:** giơ ngọc, rồi ngọc rơi trúng chân.
- **Kết quả:** mỗi mức có một danh hiệu. Thua thì bác quấn băng, trán sưng cục u, ôm điện thoại dỗi.
- Bấm phím bất kỳ sau 0,5 giây vẫn bỏ qua được các cảnh, trừ lúc rơi vực.

## 8. Bố cục và cảm giác

- Khung dọc 9:16 dùng `100dvh`, không cuộn. Trên: tivi CRT có viền nhựa, sọc ngang, kính lồi nhẹ. Dưới: bàn phím 12 phím, phím 4, 6, 8 nổi bật. Máy tính: cùng khung, đặt giữa màn hình.
- Hình trong tivi tỉ lệ 4:3, vẽ ở **320×240** rồi phóng to không làm mờ.
- Góc nhìn từ sau xe, nhìn sâu vào hầm. [Đề xuất]
- Trong tivi: 3 đèn, điểm, độ trễ (ví dụ "TRỄ 400"), đèn TX.
- Va chạm rung hình ngắn; máy bật giảm chuyển động thì không rung, không nhấp nháy, sọc đứng yên.
- Âm thanh: tiếng phím DTMF chuẩn, chuông và giọng "ư a" tạo bằng code. Bánh xe lạch cạch nhanh dần, va chạm, nghiêng người, ghi đường ray, vàng, rơi, gõ kính, kính vỡ, nhấc máy, bật tivi trộn từ bản thu CC0 của Kenney, có tiếng vọng hầm (sửa ngày 2026-12-29 sau khi chủ dự án thấy tiếng cũ không ổn). Chỉ mở sau lần bấm đầu tiên. Có nút tắt tiếng, trình duyệt nhớ lựa chọn.

### 8.1 Chuyển động và phản hồi tức thì

Ngày 2026-12-29 chủ dự án yêu cầu mọi màn đều có chuyển động và giao diện phản hồi ngay khi bấm. [Chủ] Cách làm bên dưới là đề xuất.

- **Bấm là thấy ngay, luật trễ giữ nguyên.** Khi lệnh còn trên đường dây: phím có vạch chạy đầy dần, đèn TX sáng, bóng mờ của Tư Lò hiện ở tư thế sắp tới. Va chạm vẫn chỉ tính theo tư thế thật.
- **Ngã rẽ:** đường vừa bấm sáng lên ngay và xe chạy vào đúng đường đó, vì luật 6.4 tính theo lúc bấm.
- Nút gọi, đường truyền, tắt tiếng, "Bấm một lần" đổi ngay lúc bấm. Bàn phím hiện trước khi hình giải nén xong.
- **Bản đồ:** cả đường đúng hiện nhạt ngay từ đầu để không mất giây nào để nhớ, nét đỏ đậm chạy theo trong 1,4 giây.
- Mỗi cảnh có chuyển động lúc vào, lúc ra và khi có sự kiện. Phần HTML chỉ dùng `transform` và `opacity` cho chuyển động liên tục.
- Máy bật giảm chuyển động: không có chuyển động trang trí nào; vạch, bóng mờ và đường đã chọn vẫn hiện, đứng yên.

## 9. Đồ họa: pixel retro

Ngày 2026-12-29 chủ dự án chọn phong cách A (`assets/concept/a-pixel-view.jpg`) và cấp key Google để vẽ. [Chủ] Mục này thay kế hoạch cũ để code vẽ vách hầm và Codex vẽ từng hình rời.

**Cách làm:** ảnh gốc 2K tạo bằng `tools/nano_banana.py` theo prompt trong `assets/ride/prompts/`. `tools/build_ride_art.py` cắt, thu về đúng cỡ pixel, giới hạn màu rồi ghi vào `src/art/`. Mọi hình nằm ngay trong file chương trình, nên game không bao giờ thiếu hình giữa chừng. Không đưa ảnh Hugo làm mẫu.

| Phần | Cách vẽ |
|---|---|
| Vách, trần, nền, đường ray | Hai ảnh đá và ray phủ lên hộp hầm theo từng điểm ảnh (`src/render/tunnel.ts`), sáng quanh đèn, tối dần về xa |
| Khung gỗ, đèn, đá, tinh thể, thùng, vật cản, vàng, ngã rẽ | Mỗi hình có 16 cỡ làm sẵn, để pixel không rỗ khi ở xa |
| Tư Lò trên xe | Ngồi, nghiêng, cúi, bị đâm, thêm nửa nghiêng và nửa cúi trong 0,12 giây |
| Vẫy tay, gõ kính, rơi, giơ ngọc | 2 hình mỗi cảnh, cảnh gõ kính 4 hình |
| Vực, buồng ngọc, giấy bản đồ | Ảnh cả màn hình |
| Đường trên bản đồ, mũi tên, khung tivi, bàn phím | Code |

Màu có nghĩa cố định: đỏ cam chỉ cho mép vật cản trong hầm mỏ (màn đà điểu và leo dây không viền, chủ dự án bỏ ngày 2026-12-30), vàng tươi chỉ cho vàng và viên ngọc (ánh đèn dùng vàng nhạt hơn). Vật cản và vàng phải khác nhau cả về hình dáng và nhận ra được khi còn nhỏ ở xa. Không có chữ trong hình.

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
