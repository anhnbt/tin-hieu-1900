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
