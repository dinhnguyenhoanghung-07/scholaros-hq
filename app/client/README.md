# `app/client/` — Giao diện Frontend ScholarOS

Thư mục này là nơi giải nén mã nguồn Frontend từ gói `scholaros.zip` xuất từ Google AI Studio (`Export -> Download as .zip file`).

Sau khi anh bấm tải `scholaros.zip` về máy:
1. Toàn bộ code Frontend (`src/`, `index.html`, `package.json`, `vite.config.ts`) sẽ được đặt tại đây.
2. Kiểm tra quét sạch mọi chuỗi/biến Gemini API Key khỏi `client/`.
3. Nối trực tiếp module chuẩn hóa dữ liệu tại `../shared/migrator.ts` (`schemaVersion: 2`, lọc sạch Key/PIN, tách media > 50KB) và trỏ `VITE_AI_PROXY_URL` sang `../worker-proxy/`, trỏ trình chấm C++ sang `http://127.0.0.1:4321` (`../local-judge/`).
