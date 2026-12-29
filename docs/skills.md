# Skill đã cài cho dự án

Cài ngày 2026-12-29, chép từ GitHub. Claude đọc `.claude/skills/`, Codex đọc `.agents/skills/`.

| Nguồn | Commit | Giấy phép | Đã lấy |
|---|---|---|---|
| ndragun92/gamedev-craft | 9902ae20f9b7e4fd9680a1e79219818158b66f2e | MIT | vertical-slice, controls, onboarding, feedback, recovery (Claude); visual-readability (Codex) |
| gamedev-skills/awesome-gamedev-agent-skills | 07bce98d05ba2a91b191a1e5fc543d9ea53dc6d1 | Apache-2.0 | game-feel, audio-design, web-game-playtest (Claude); create-game-assets (Codex) |
| cayden970207/nb3-pixel-character-craft | 1da0fe15776ba2617d011099072a2704ad63b8bb | Code MIT, hình CC0 | Skill nhân vật và `nb3-pixel-prop-craft` (Codex) |

- Đã bỏ `toapis_nb3.py` khỏi `nb3-pixel-prop-craft`: script gửi ảnh tới dịch vụ trả phí ToAPIs và không chạy trên Windows. Dùng công cụ tạo ảnh của Codex thay cho bước đó.
- Không lấy phần cảnh, phần búp bê thay đồ, ảnh giới thiệu và trang xem thử của `nb3-pixel-character-craft`. Link tới các phần đó trong SKILL.md sẽ không mở được.
- Khi skill khác với bản thiết kế thì theo bản thiết kế.
- Công cụ Python của `nb3-pixel-character-craft` cần Pillow, numpy, scipy. Chạy bằng `.venv-art/Scripts/python` (bản đã thử: Pillow 13.0.0, numpy 2.6.0, scipy 1.18.1), không dùng `uv` hay Python chung của máy.
