# Nhật ký hình ảnh

## Tư Lò đứng chính diện — 2026-12-29

Cả hai ảnh dùng công cụ tạo ảnh tích hợp trong Codex của OpenAI (`image_gen.imagegen`, transparent_background=true). Công cụ không trả về tên hay phiên bản model. Mỗi phương án dùng một lần tạo, không có ảnh đầu vào.

Điều khoản cho cả A và B theo thỏa thuận sử dụng OpenAI của tài khoản tạo ảnh ([điều khoản sử dụng](https://openai.com/policies/terms-of-use/)). Không gán giấy phép CC0 của hình mẫu trong skill cho hai ảnh này.

Dùng Pillow trong .venv-art để lấy mẫu pixel, hạ độ bão hòa và giới hạn bảng màu chung ở 47 màu đục cùng một màu trong suốt. Mỗi hình cao 112 px trong khung 128×128. [Ảnh so sánh](../assets/tulo_ref/preview.png) hiển thị A bên trái và B bên phải ở mức 4× và 48×48 px.

### A — Áo hai túi, râu ngắn

[Ảnh gốc](../assets/tulo_ref/raw/a.png) · [PNG 128×128](../assets/tulo_ref/tulo_ref_a.png)

> Square transparent PNG. Original hand-crafted pixel art sprite, single full-body Vietnamese male coal miner aged 65, short and stout, roughly three heads high. Straight front view at eye level standing still, both empty hands down, both brown work boots planted slightly apart on same baseline. Warm tanned skin, small round human ears, thick expressive eyebrows, full silver beard and moustache, grumbling but kind grandfather. Muted ochre yellow hard hat with prominent centered round pale butter-yellow headlamp, blue workwear, black and white checkered Vietnamese khan ran scarf around neck. Earth browns, midnight blue shadows, no vivid yellow, no red-orange. Big crisp stepped square pixels like a 110 pixel tall sprite enlarged nearest neighbor, strong dark outline, bold flat color clusters, minimal details readable at 48px. Centered with clear margin. No text, props, background, shadow on ground, glow halo, hair tuft, pointed ears, visible teeth or tail. Wide barrel belly, short rounded beard and big cheeks, skeptical raised eyebrow, rolled sleeves, loose denim blue buttoned jacket with two pockets over navy pants. Scarf knotted on one side with short tails.

### B — Quần yếm, râu dài

[Ảnh gốc](../assets/tulo_ref/raw/b.png) · [PNG 128×128](../assets/tulo_ref/tulo_ref_b.png)

> Square transparent PNG. Original hand-crafted pixel art sprite, single full-body Vietnamese male coal miner aged 65, short and stout, roughly three heads high. Straight front view at eye level standing still, both empty hands down, both brown work boots planted slightly apart on same baseline. Warm tanned skin, small round human ears, thick expressive eyebrows, full silver beard and moustache, grumbling but kind grandfather. Muted ochre yellow hard hat with prominent centered round pale butter-yellow headlamp, blue workwear, black and white checkered Vietnamese khan ran scarf around neck. Earth browns, midnight blue shadows, no vivid yellow, no red-orange. Big crisp stepped square pixels like a 110 pixel tall sprite enlarged nearest neighbor, strong dark outline, bold flat color clusters, minimal details readable at 48px. Centered with clear margin. No text, props, background, shadow on ground, glow halo, hair tuft, pointed ears, visible teeth or tail. Sturdy square shoulders, long tapered snowy beard, smiling squint under furrowed bushy brows, broad brim ridged helmet, dark indigo bib overalls with two brass fasteners over lighter blue shirt, leather gloves, long checkered scarf end draping over left shoulder.

**Chủ dự án duyệt mẫu A ngày 2026-12-29.** Mẫu A là chuẩn tạo hình cho mọi hình Tư Lò sau này; mẫu B chỉ giữ để tham khảo.

## Tư Lò ngồi xe và xe goòng — 2026-12-29

Cả hai hình dùng công cụ tạo ảnh tích hợp trong Codex của OpenAI (`image_gen.imagegen`, transparent_background=true). Công cụ không trả tên phiên bản model. Mỗi hình dùng một lần tạo với [mẫu A đã duyệt](../assets/tulo_ref/tulo_ref_a.png) làm ảnh đầu vào. Cả hai áp dụng thỏa thuận sử dụng OpenAI của tài khoản tạo ảnh ([điều khoản sử dụng](https://openai.com/policies/terms-of-use/)).

### tulo_sit — 2026-12-29

[Ảnh gốc](../assets/tulo_sit/raw/source.png) · [Hai khung 96×96](../assets/tulo_sit/tulo_sit.png)

> One original pixel art sprite isolated on transparent background with clear margins, straight orthographic rear elevation centered symmetrical, zero perspective. Match reference sprite's chunky pixel grid, near-black stepped outline, flat shading, earthen browns and midnight blue shadows, crisp large square pixel clusters. No letters, ground, shadows outside object, vivid yellow, red or orange. Square. Rotate the exact same stocky elderly Vietnamese miner in reference to face directly AWAY, sitting with back to viewer. Show only back of head, back and arms and bottom of seated trousers. NO face, eyes, helmet lamp (on far side), feet or cart. Muted ochre yellow hardhat dome with dark strap across back, small round human ears, silver hair and silver beard peeking out on both sides. Distinct black and white checkered scarf tied in a knot at nape, short tails, broad denim blue jacket back with rolled sleeves. Both arms extend out to sides with bare hands in a gripping pose resting on an invisible horizontal rim at two thirds of image height, one at each extreme side. Helmet half width of overall sprite. Continue solid blue torso and seated bottom well below hands.

Lấy mẫu theo từng vùng để căn mũ rộng 48 px và tay chạm miệng xe. Dùng màu của mẫu A. Khung thứ hai dịch xuống 1 px, cắt phần khuất ở đáy.

### cart — 2026-12-29

[Ảnh gốc](../assets/cart/raw/source.png) · [Hai khung 96×64](../assets/cart/cart.png) · [Ghép thử hai khung](../assets/cart/preview.png)

> One original pixel art sprite isolated on transparent background with clear margins, straight orthographic rear elevation centered symmetrical, zero perspective. Match reference sprite's chunky pixel grid, near-black stepped outline, flat shading, earthen browns and midnight blue shadows, crisp large square pixel clusters. No letters, ground, shadows outside object, vivid yellow, red or orange. Landscape 3:2. Use reference for pixel art style ONLY. Draw ONLY one empty old iron mine cart from directly behind, NO person or contents, NO rails. A broad squat trapezoid rear panel with sloped sides tapering to narrower bottom. Single thick horizontal rolled steel lip straight across very top, bright silvery blue gray highlight. Solid medium slate blue-gray iron plates with chunky rivets, two vertical corner braces, sparse dark umber rust stains. At bottom two short visible dark steel wheels seen edge-on from rear, with blue-gray tread highlights, centered at 18% and 82% of width. Full cart proportions 92 pixels wide by 60 tall including wheels. No visible interior, no side view, no symbols.

Dùng màu nâu và viền của mẫu A, bổ sung sắc xám thép. Căn hai tâm bánh cách trục giữa khoảng 30 px. Khung thứ hai chỉ dịch bánh lên 1 px. Hai bộ hình dùng chung 39 màu kể cả trong suốt.

## Hai ảnh phác phong cách — 2026-12-29

Claude tạo bằng Nano Banana 3 của Google (`gemini-nano-banana-3`, 2K, 4:3) qua `tools/nano_banana.py`, mỗi ảnh một lần. Ảnh đầu vào: `assets/tulo_ref/tulo_ref_a.png`. Dùng theo điều khoản Gemini API của tài khoản chủ dự án. Đây là ảnh để chọn phong cách, không dùng thẳng trong game.

- A, pixel retro: `assets/concept/a-pixel-view.jpg`, prompt `assets/concept/prompts/a-pixel.txt`
- B, vẽ tay: `assets/concept/b-painted-view.jpg`, prompt `assets/concept/prompts/b-painted.txt`

Ảnh gốc PNG 2336×1752 chỉ giữ trên máy, không đưa vào git.

## Bộ hình trong game, phong cách A — 2026-12-29

Claude tạo bằng Nano Banana 3 của Google (`gemini-nano-banana-3`, 2K) qua `tools/nano_banana.py`, 16 ảnh, mỗi ảnh một lần. Dùng theo điều khoản Gemini API của tài khoản chủ dự án. Ảnh mẫu đầu vào: `assets/concept/a-pixel.png`; hình có Tư Lò thêm `assets/tulo_ref/tulo_ref_a.png`. Prompt của từng ảnh: `assets/ride/prompts/<tên>.txt`.

- Trong hầm: `wall`, `floor`, `poses`, `obstacles`, `cart`, `frame`, `fork`, `props`
- Các cảnh khác: `front`, `knock`, `fall`, `abyss`, `treasure`, `map`
- Trò hề, ảnh mẫu thêm `knock` và `fall`: `faces`, `gags`

`tools/build_ride_art.py` làm từ ảnh gốc ra `src/art/`. Hình tay vẫy thứ hai do script xoay cẳng tay của hình thứ nhất. Ảnh gốc ở `assets/ride/raw/`, chỉ giữ trên máy, không đưa vào git.

## Thử chuyển động đà điểu, 2026-12-29

Nano Banana 3 qua `tools/nano_banana.py`, 2 ảnh, tổng đã dùng 20 trên 20. Ảnh mẫu: `a-pixel`, `tulo_ref_a`. Lời nhắc ở `assets/ostrich/prompts/`: `parts` (bộ phận con rối), `camel` (4 nét mặt lạc đà). `tools/build_ostrich_art.py` cắt thành `src/art/ostrich.webp`.

## Hình mẫu đà điểu, 2026-12-30

Nano Banana 3, chủ dự án nâng hạn mức lên 30. `key-side`: đúng nhân vật, sai góc, giữ làm chuẩn. `key-back`: vẽ lại từ phía sau theo `key-side`, chủ dự án duyệt ngày 2026-12-30. Bộ đếm 23 trên 30, trong đó một lượt tính cho lệnh hỏng, không ra ảnh.

Sau khi duyệt: `run` (8 hình dáng chạy, mẫu `key-back`), `trees` (6 loại cây), `forest` (nền rừng). Bộ đếm 26 trên 30. Thân trên lấy từ một hình, chân lấy từ từng hình; `parts` không dùng nữa.

## 2026-12-30: vật cản, phim va chạm và màn leo dây

4 ảnh Nano Banana 3, lời nhắc ở `assets/ostrich/prompts/props.txt`, `films.txt` và `assets/rope/prompts/sheet.txt`, `tree.txt`. Bộ đếm: 30 trên 30. Thay hết hình tạm vẽ bằng code của màn đà điểu.

## 2026-12-30: cảnh rơi vực, từ sprite sheet sang rối khớp

Chủ dự án thấy hình còn tĩnh. Đã thử hai cách:

1. Tờ 12 khung (`assets/ride/prompts/fall-sheet.txt`): vẫn giật, vì các dáng cách nhau xa. Tờ khung chuyển tiếp (`fall-between.txt`) gần như chép lại dáng cũ. Tờ bơi (`swim-sheet.txt`) bị dịch vụ vẽ từ chối. Không dùng cả ba.
2. Rối cắt rời (`puppet.txt`): 4 nét mặt, thân, tay, chân, khăn, mũ, xe. Cắt bằng `tools/build_puppet_art.py`, khớp ở `src/render/puppet.ts`, chuyển động ở `src/render/fall-moves.ts`. Đang dùng cách này; các động tác khác của bác dùng lại được bộ rối này, không cần vẽ thêm.

Bộ đếm: 34 trên 60. Bỏ hai hình rơi, hình treo và hình cái ô cũ khỏi game.

## 2026-12-30: đà điểu và lợn rừng thành rối khớp, màn leo dây dùng rối

1 ảnh, `assets/ostrich/prompts/puppet.txt`: thân, hai kiểu cổ, cánh, chân đà điểu; thân và chân lợn. Bộ đếm: 35 trên 60. Leo dây, chuyền dây, treo lủng lẳng, xoay ăng-ten, bay khỏi bụi tre, ngồi ngược, đội tổ ong và cưỡi lợn đều chuyển động theo khớp (`src/render/bones.ts`, `climb-moves.ts`, `films.ts`). Bỏ 8 hình tĩnh cũ khỏi game. Còn là hình liền: liếm mật, ngất, phim lạc đà, gõ kính.
