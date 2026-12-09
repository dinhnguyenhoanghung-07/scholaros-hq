# ScholarOS AI Proxy (Cloudflare Workers)

Proxy bảo mật cho toàn bộ hệ thống **Google Gemini 4** (`Auto / Hydrogen / Neon / Carbon`, `Nano Banana 3`, `Omni 1.2`, `Lyria 3.5`, `Deep Research`), giữ tuyệt đối `GEMINI_API_KEY` ở tầng server.

## Bảo mật
- Bắt buộc header `X-Scholar-Token` khớp với biến bí mật `SCHOLAR_AUTH_TOKEN` (sai/thiếu trả `401`).
- Kiểm soát CORS chặt theo `localhost`, `127.0.0.1` và `*.pages.dev`.
- Chỉ cho phép endpoint `/v1beta/*` và giới hạn `60 req/phút` + `10MB` mỗi request.

## Chạy local với Wrangler (Tuần 2)
```powershell
copy .dev.vars.example .dev.vars
npx wrangler dev
```
