# Bản Chốt Kiến Trúc, Schema JSON v2 & Spec Sprint Tuần 1

**Nguồn:** Gemini App (`Neon · Cao` — `https://gemini.google.com/app/253a4b5f07906fc8`)  
**Ngày xuất:** `09/12/2026`

---

## 1. Bản Chốt Kiến Trúc ScholarOS HQ (*Master Blueprint*)

| Thành phần | Công nghệ & Nơi chạy | Nguyên tắc vận hành bắt buộc |
| :--- | :--- | :--- |
| **Frontend (PWA)** | React + TypeScript + Vite + `vite-plugin-pwa` trên Cloudflare Pages | Chạy Local-First (đọc/ghi IndexedDB trước để phản hồi tức thì). Giữ nguyên toàn bộ 28 mục `Hướng dẫn sử dụng` tách riêng file data. |
| **AI Proxy** | Cloudflare Workers (`worker-proxy/`) | Giữ tuyệt đối Gemini API Key ở tầng server; mọi request từ PWA buộc phải kèm `X-Scholar-Token` cá nhân và kiểm soát CORS theo tên miền PWA. |
| **C++ Judge** | Node cục bộ (`local-judge/`) chạy `g++ -O2` | Bind cứng trên `127.0.0.1:4321` (không mở cổng ra mạng). Giới hạn cứng `2000ms` timeout mỗi lần chạy test, tự động xóa file tạm sau khi chấm. |
| **Đồng bộ & Lưu trữ** | Snapshot `.scholaros.json` v2 trên Google Drive `appDataFolder` | Không viết sync 2 chiều IndexedDB. Đồng bộ 1 chạm hoặc cuối phiên học, giữ xoay vòng 3 bản sao lưu gần nhất để khôi phục khi cần. |
| **Media nặng** | Thư mục Drive `ScholarOS_Media/` + bảng `mediaBlobs` cục bộ | Tuyệt đối không nhúng chuỗi base64 lớn hơn `50KB` (ảnh 8K Nano Banana, PDF đề cương, audio) vào `.scholaros.json`; chỉ lưu mã tham chiếu (`mediaManifest`). |
| **Tích hợp 4 Grok Bots** | Quick-Import 1 chạm + nút `Copy Weekly Stats` | Giao tiếp qua 2 định dạng văn bản cố định để thẻ lỗi sai từ Bot đổ thẳng vào SM-2 và số liệu Heatmap chảy thẳng về Weekly Retro. |
| **Kỷ luật 6 tuần** | Build Sprint duy nhất `3 giờ` chiều Thứ 7 | Ngày thường đóng băng tính năng (*Feature Freeze*). Tạm đóng băng học liệu `WEB202` & `SELF01` trong 6 tuần đầu để ưu tiên `ENG101`, `CS101`, `MATH101/201`. |

---

## 2. Schema JSON v2 cho `.scholaros.json` & Hợp đồng dữ liệu

### Cấu trúc chuẩn `.scholaros.json` (v2)
Mọi file xuất/nhập và snapshot đồng bộ lên Google Drive tuân thủ cấu trúc gốc này để giữ dung lượng nhẹ (`< 2MB`):

```json
{
  "schemaVersion": 2,
  "updatedAt": "2026-12-12T10:30:00.000Z",
  "deviceId": "laptop-gigabyte-win11",
  "guideDataVersion": "2026.12.1",
  "profile": {
    "focusPresets": {
      "warmup": { "workMin": 15, "breakMin": 2 },
      "deep": { "workMin": 25, "breakMin": 5 }
    },
    "examMode": {
      "active": false,
      "subject": "MATH101",
      "until": null
    }
  },
  "today": {
    "oakTree": {
      "level": 5,
      "xp": 1420,
      "streakDays": 18,
      "lastActiveDate": "2026-12-12"
    }
  },
  "courses": {
    "ENG101": { "status": "active", "currentLesson": 3, "targetScore": 800, "completedIds": ["l1", "l2"] },
    "CS101": { "status": "active", "currentLesson": 4, "solvedCount": 19, "completedIds": ["c1", "c2"] },
    "MATH101": { "status": "active", "syllabusMediaId": "med_pdf_01", "completedIds": [] },
    "MATH201": { "status": "active", "syllabusMediaId": "med_pdf_02", "completedIds": [] },
    "WEB202": { "status": "frozen", "completedIds": [] },
    "SELF01": { "status": "frozen", "completedIds": [] }
  },
  "sm2Cards": [
    {
      "id": "sm2_001",
      "tag": "ENG101",
      "front": "mitigate (v)",
      "back": "làm dịu bớt, giảm nhẹ tác động xấu",
      "interval": 6,
      "repetition": 2,
      "efactor": 2.5,
      "nextReviewAt": "2026-12-18T00:00:00.000Z",
      "updatedAt": "2026-12-12T06:40:00.000Z"
    }
  ],
  "cppArena": {
    "submissions": [
      {
        "problemId": "cs101_p12",
        "status": "AC",
        "runtimeMs": 14,
        "code": "#include <iostream>\nusing namespace std;\nint main(){return 0;}",
        "updatedAt": "2026-12-11T13:15:00.000Z"
      }
    ],
    "contestHistory": []
  },
  "notes": [
    {
      "id": "note_001",
      "courseId": "MATH101",
      "title": "Chương 1 - Giới hạn và liên tục",
      "markdown": "Ghi chú định lý và ví dụ mẫu...",
      "mediaRefs": ["med_img_01"],
      "updatedAt": "2026-12-11T14:20:00.000Z"
    }
  ],
  "heatmap365": {
    "2026-12-12": {
      "focusMinutes": 125,
      "sm2Reviewed": 34,
      "cppSolved": 2
    }
  },
  "mediaManifest": [
    {
      "mediaId": "med_img_01",
      "type": "image_8k",
      "mimeType": "image/png",
      "sizeBytes": 4820190,
      "storage": "gdrive",
      "driveFileId": null,
      "localBlobKey": "blob_med_img_01",
      "updatedAt": "2026-12-12T09:00:00.000Z"
    }
  ]
}
```

### Quy tắc nâng cấp v1 → v2 & Hợp đồng Quick-Import
- **Di cư tự động (`migrateV1ToV2`):** Nếu file nhập vào thiếu `schemaVersion` hoặc bằng `1`, tự gắn `schemaVersion: 2`, bổ sung `updatedAt`, tách chuỗi `data:image/` hoặc `data:application/pdf` lớn hơn `50KB` sang bảng `mediaBlobs` (IndexedDB) và thay bằng `mediaManifest`.
- **Hợp đồng Quick-Import cho Grok Bots (UI triển khai Tuần 5):**
```text
[SM2-CARD] Nội dung mặt trước | Nội dung mặt sau | TAG_MÔN_HỌC
```

---

## 3. Spec Sprint Tuần 1 cho Antigravity IDE (`3 giờ`)

**Mục tiêu:** Đưa mã nguồn live từ Google AI Studio về Antigravity IDE, chuẩn hóa cấu trúc dự án, tách sạch API key, chạy ổn định trên máy cá nhân và đọc/ghi được `.scholaros.json` v2 mà không làm gián đoạn bản học trên AI Studio.

### Cấu trúc Monorepo
```text
scholaros-hq/app/
├── client/                 # React + TS + Vite (UI từ AI Studio, sạch API key)
├── local-judge/            # Node server chạy g++ -O2 trên 127.0.0.1:4321
├── worker-proxy/           # Cloudflare Worker (proxy Gemini API)
├── shared/                 # TypeScript interfaces Schema v2 & hàm migrator
└── package.json            # Root scripts (dev:all, test:smoke)
```

### Tiêu chí hoàn thành (*Definition of Done*)
- Không còn bất kỳ API key nào lộ trong mã nguồn Frontend `client/`.
- File `.scholaros.json` v1 xuất từ AI Studio nạp vào local giữ nguyên dữ liệu; xuất ra có `schemaVersion: 2` & `updatedAt` (và tách media > 50KB nếu có).
- `local-judge/` trên `127.0.0.1:4321` biên dịch & chạy thật bằng `g++ -O2`: trả về `AC` cho code đúng, ngắt đúng `2000ms` với `while(true){}`, và thư mục `tmp/` sạch rỗng sau mỗi lần chấm.
- `worker-proxy/` kiểm tra header `X-Scholar-Token` (`401` nếu sai/thiếu) và giấu `GEMINI_API_KEY` trong `.dev.vars` (bị `.gitignore` chặn).
