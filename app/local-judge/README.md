# ScholarOS Local Judge (`127.0.0.1:4321`)

Dịch vụ chấm C++ cục bộ (`g++ -O2 -std=c++17`), không phụ thuộc thư viện ngoài, chỉ lắng nghe trên `127.0.0.1:4321` để bảo mật và đạt độ trễ gần `0ms`.

## Khởi chạy nhanh
```powershell
node server.mjs
```

## Endpoints (tương thích 100% `aiClient.ts` của ScholarOS)
- `GET /health` → Kiểm tra trạng thái & đường dẫn `g++`.
- `GET /api/code/capabilities` → Trả về `{ cpp: true, python: false, javascript: false, versions: { cpp } }`.
- `POST /api/code/run` (hỗ trợ cả `{ encoded: true, payload: base64 }` lẫn JSON thường, cùng alias `/api/cpp/run` & `/run`) → Chạy mã C++ với `testCases` hoặc `stdin`, giới hạn cứng `2000ms` (diệt sạch cây tiến trình con nếu gặp vòng lặp vô hạn) và luôn dọn sạch `tmp/`.
