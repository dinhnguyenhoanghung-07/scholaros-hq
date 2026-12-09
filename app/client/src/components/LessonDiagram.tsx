import React from 'react';

export type LessonDiagramId =
  | 'pointer-ram'
  | 'stack-heap'
  | 'array-1d-2d'
  | 'graph-tree'
  | 'cpp-io-flow'
  | 'data-types-bits'
  | 'operator-precedence'
  | 'branch-flow'
  | 'loop-flow'
  | 'value-vs-ref'
  | 'array-1d-memory'
  | 'array-2d-matrix'
  | 'string-memory';

export interface LessonDiagramProps {
  type: LessonDiagramId | (string & {});
}

interface DiagramMeta {
  title: string;
  subtitle: string;
}

const DIAGRAM_META: Record<string, DiagramMeta> = {
  'pointer-ram': {
    title: 'Con trỏ & Bộ nhớ RAM',
    subtitle: 'Mỗi biến nằm tại một địa chỉ bộ nhớ; con trỏ lưu địa chỉ đó và dùng *p để truy cập giá trị.',
  },
  'stack-heap': {
    title: 'Stack vs Heap trong RAM',
    subtitle: 'Stack tự động cấp phát/thu hồi theo LIFO; Heap cấp phát động qua new/delete và truy cập qua con trỏ.',
  },
  'array-1d-2d': {
    title: 'Mảng 1 chiều & Mảng 2 chiều (Row-major)',
    subtitle: 'Các phần tử mảng nằm liên tiếp trong RAM; mảng 2D được trải phẳng theo từng hàng.',
  },
  'graph-tree': {
    title: 'Cây nhị phân (BST) & Đồ thị (Graph)',
    subtitle: 'Cây có gốc và không có chu trình; Đồ thị tổng quát có thể chứa chu trình và duyệt theo BFS/DFS.',
  },
  'cpp-io-flow': {
    title: 'Luồng Nhập – Xử lý – Xuất (I/O Flow trong C++)',
    subtitle: 'Dữ liệu đi từ bàn phím qua cin vào RAM/CPU để xử lý, rồi đẩy kết quả ra màn hình qua cout.',
  },
  'data-types-bits': {
    title: 'Kiểu dữ liệu & Hộp bộ nhớ (Byte)',
    subtitle: 'Mỗi kiểu dữ liệu chiếm kích cỡ bộ nhớ khác nhau; chọn đủ lớn để tránh tràn số (Overflow).',
  },
  'operator-precedence': {
    title: 'Thứ tự ưu tiên toán tử (Operator Precedence)',
    subtitle: 'C++ thực hiện phép toán theo bậc ưu tiên từ cao xuống thấp; dùng ngoặc () để ưu tiên tính trước.',
  },
  'branch-flow': {
    title: 'Sơ đồ rẽ nhánh (if / else if / else)',
    subtitle: 'Kiểm tra biểu thức điều kiện: nếu ĐÚNG chạy nhánh if, nếu SAI đi tiếp sang else if / else.',
  },
  'loop-flow': {
    title: 'Chu trình 4 bước của vòng lặp for',
    subtitle: 'Khởi tạo chạy 1 lần đầu; sau đó lặp lại Kiểm tra → Thân lặp → Cập nhật cho tới khi điều kiện Sai.',
  },
  'value-vs-ref': {
    title: 'Tham trị (int x) vs Tham chiếu (int &x)',
    subtitle: 'Tham trị tạo bản sao độc lập; tham chiếu dùng chung 1 ô nhớ gốc nên sửa x làm a thay đổi ngay.',
  },
  'array-1d-memory': {
    title: 'Mảng 1 chiều như dãy tủ khóa liền kề trong RAM',
    subtitle: 'Mỗi phần tử int cách nhau đúng 4 Byte liên tiếp; truy cập ngoài [0..n-1] gây lỗi vượt biên.',
  },
  'array-2d-matrix': {
    title: 'Ma trận 4×4 (Mảng 2 chiều) · Đường chéo & 4 ô kề',
    subtitle: 'Phân biệt nhanh đường chéo chính (i == j), đường chéo phụ (i + j == 3) và mảng hướng loang 4 phía.',
  },
  'string-memory': {
    title: 'Chuỗi ký tự "C++20" trong bộ nhớ',
    subtitle: 'Mỗi ký tự chiếm 1 ô char liên tiếp và kết thúc bằng ký tự null \'\\0\' để báo điểm dừng chuỗi.',
  },
};

function PointerRamDiagram() {
  return (
    <svg
      viewBox="0 0 720 310"
      className="w-full h-auto block select-none text-[#1C1917] dark:text-[#F2EFE9]"
      role="img"
      aria-label="Sơ đồ Con trỏ và Bộ nhớ RAM: biến x tại địa chỉ 0x100 có giá trị 42, con trỏ p tại 0x108 lưu địa chỉ 0x100 và trỏ tới x"
    >
      <defs>
        <marker
          id="arrow-ptr-amber"
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" className="fill-[#B45309] dark:fill-[#FBBF24]" />
        </marker>
        <marker
          id="arrow-ptr-sky"
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" className="fill-[#0369A1] dark:fill-[#38BDF8]" />
        </marker>
      </defs>

      {/* RAM Column Header */}
      <text
        x="48"
        y="28"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-semibold tracking-wider uppercase font-sans"
      >
        Địa chỉ RAM
      </text>
      <text
        x="215"
        y="28"
        textAnchor="middle"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-semibold tracking-wider uppercase font-sans"
      >
        Ô nhớ (4 bytes / int)
      </text>
      <text
        x="490"
        y="28"
        textAnchor="middle"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-semibold tracking-wider uppercase font-sans"
      >
        Cơ chế tham chiếu &amp; giải tham chiếu
      </text>

      {/* Row 1: 0x100 -> int x = 42 */}
      <text
        x="48"
        y="78"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[13px] font-mono font-medium"
      >
        0x100
      </text>
      <rect
        x="120"
        y="46"
        width="190"
        height="54"
        rx="8"
        className="fill-[#FEF3C7]/70 dark:fill-[#451A03]/45 stroke-[#D97706] dark:stroke-[#F59E0B]"
        strokeWidth="1.6"
      />
      <text
        x="134"
        y="66"
        className="fill-[#92400E] dark:fill-[#FCD34D] text-[11px] font-mono font-semibold"
      >
        int x
      </text>
      <text
        x="276"
        y="83"
        textAnchor="end"
        className="fill-current text-[22px] font-mono font-bold"
      >
        42
      </text>

      {/* Row 2: 0x104 -> adjacent free/other slot */}
      <text
        x="48"
        y="142"
        className="fill-[#8A837A] dark:fill-[#78716C] text-[13px] font-mono"
      >
        0x104
      </text>
      <rect
        x="120"
        y="110"
        width="190"
        height="50"
        rx="8"
        className="fill-[#F3F1EC] dark:fill-[#1A1917] stroke-[#E6E2DA] dark:stroke-[#2D2B28]"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <text
        x="215"
        y="140"
        textAnchor="middle"
        className="fill-[#8A837A] dark:fill-[#78716C] text-[12px] font-mono"
      >
        (ô nhớ kế tiếp +4B)
      </text>

      {/* Row 3: 0x108 -> int* p = &x (holds 0x100) */}
      <text
        x="48"
        y="206"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[13px] font-mono font-medium"
      >
        0x108
      </text>
      <rect
        x="120"
        y="172"
        width="190"
        height="56"
        rx="8"
        className="fill-[#E0F2FE]/70 dark:fill-[#0C4A6E]/35 stroke-[#0284C7] dark:stroke-[#38BDF8]"
        strokeWidth="1.6"
      />
      <text
        x="134"
        y="192"
        className="fill-[#0369A1] dark:fill-[#7DD3FC] text-[11px] font-mono font-semibold"
      >
        int* p = &amp;x
      </text>
      <text
        x="276"
        y="212"
        textAnchor="end"
        className="fill-[#0369A1] dark:fill-[#38BDF8] text-[18px] font-mono font-bold"
      >
        0x100
      </text>

      {/* Pointer arrow from p (0x108) back to x (0x100) */}
      <path
        d="M 310 200 C 378 200, 382 74, 316 74"
        fill="none"
        className="stroke-[#0369A1] dark:stroke-[#38BDF8]"
        strokeWidth="2.2"
        markerEnd="url(#arrow-ptr-sky)"
      />
      <rect
        x="336"
        y="121"
        width="96"
        height="26"
        rx="6"
        className="fill-[#FAF9F6] dark:fill-[#141312] stroke-[#BAE6FD] dark:stroke-[#0369A1]"
        strokeWidth="1"
      />
      <text
        x="384"
        y="138"
        textAnchor="middle"
        className="fill-[#0369A1] dark:fill-[#7DD3FC] text-[11px] font-mono font-semibold"
      >
        p trỏ tới 0x100
      </text>

      {/* Dereference *p explanation card */}
      <rect
        x="456"
        y="48"
        width="232"
        height="90"
        rx="10"
        className="fill-[#F4F1EB] dark:fill-[#1A1917] stroke-[#E6E2DA] dark:stroke-[#2D2B28]"
        strokeWidth="1.2"
      />
      <text
        x="472"
        y="72"
        className="fill-[#B45309] dark:fill-[#FBBF24] text-[13px] font-mono font-bold"
      >
        *p = 42
      </text>
      <text
        x="472"
        y="93"
        className="fill-current text-[12px] font-sans font-medium"
      >
        Giải tham chiếu (Dereference)
      </text>
      <text
        x="472"
        y="112"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-sans"
      >
        Đi theo địa chỉ trong p tới 0x100
      </text>
      <text
        x="472"
        y="127"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-sans"
      >
        để đọc hoặc sửa trực tiếp x.
      </text>

      {/* Arrow connecting x cell to *p card */}
      <line
        x1="456"
        y1="74"
        x2="392"
        y2="74"
        className="stroke-[#B45309] dark:stroke-[#FBBF24]"
        strokeWidth="1.6"
        strokeDasharray="4 3"
        markerEnd="url(#arrow-ptr-amber)"
      />

      {/* Code snippet callout */}
      <rect
        x="456"
        y="156"
        width="232"
        height="72"
        rx="10"
        className="fill-[#F4F1EB] dark:fill-[#1A1917] stroke-[#E6E2DA] dark:stroke-[#2D2B28]"
        strokeWidth="1.2"
      />
      <text
        x="472"
        y="179"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-mono"
      >
        &amp;x  →  0x100  (địa chỉ của x)
      </text>
      <text
        x="472"
        y="198"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-mono"
      >
        p   →  0x100  (giá trị của p)
      </text>
      <text
        x="472"
        y="217"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-mono"
      >
        *p  →  42     (giá trị tại 0x100)
      </text>

      {/* Bottom Summary Strip */}
      <line
        x1="48"
        y1="252"
        x2="688"
        y2="252"
        className="stroke-[#E6E2DA] dark:stroke-[#2D2B28]"
        strokeWidth="1"
      />
      <rect
        x="48"
        y="265"
        width="198"
        height="30"
        rx="6"
        className="fill-[#F3F1EC] dark:fill-[#1E1D1B] stroke-[#E6E2DA] dark:stroke-[#2D2B28]"
      />
      <text
        x="147"
        y="284"
        textAnchor="middle"
        className="fill-current text-[11px] font-sans font-medium"
      >
        1. Toán tử &amp; lấy địa chỉ biến
      </text>

      <rect
        x="262"
        y="265"
        width="202"
        height="30"
        rx="6"
        className="fill-[#F3F1EC] dark:fill-[#1E1D1B] stroke-[#E6E2DA] dark:stroke-[#2D2B28]"
      />
      <text
        x="363"
        y="284"
        textAnchor="middle"
        className="fill-current text-[11px] font-sans font-medium"
      >
        2. Con trỏ p giữ địa chỉ 0x100
      </text>

      <rect
        x="480"
        y="265"
        width="208"
        height="30"
        rx="6"
        className="fill-[#F3F1EC] dark:fill-[#1E1D1B] stroke-[#E6E2DA] dark:stroke-[#2D2B28]"
      />
      <text
        x="584"
        y="284"
        textAnchor="middle"
        className="fill-current text-[11px] font-sans font-medium"
      >
        3. Toán tử *p truy cập giá trị 42
      </text>
    </svg>
  );
}

function StackHeapDiagram() {
  return (
    <svg
      viewBox="0 0 720 340"
      className="w-full h-auto block select-none text-[#1C1917] dark:text-[#F2EFE9]"
      role="img"
      aria-label="Sơ đồ phân vùng Stack và Heap trong RAM: Stack lưu các khung gọi hàm LIFO, Heap lưu vùng nhớ cấp phát động qua new và giải phóng bằng delete"
    >
      <defs>
        <marker
          id="arrow-sh-emerald"
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" className="fill-[#047857] dark:fill-[#34D399]" />
        </marker>
        <marker
          id="arrow-sh-muted"
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" className="fill-[#6B655E] dark:fill-[#9B958C]" />
        </marker>
      </defs>

      {/* Left Panel: STACK */}
      <rect
        x="24"
        y="16"
        width="304"
        height="306"
        rx="12"
        className="fill-[#F4F1EB]/70 dark:fill-[#1A1917] stroke-[#E6E2DA] dark:stroke-[#2D2B28]"
        strokeWidth="1.2"
      />
      <text
        x="42"
        y="42"
        className="fill-current text-[14px] font-sans font-bold"
      >
        STACK (Ngăn xếp · LIFO)
      </text>
      <text
        x="42"
        y="59"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-sans"
      >
        Tự động cấp phát &amp; thu hồi khi thoát hàm
      </text>

      {/* Stack growth indicator (top-down) */}
      <line
        x1="46"
        y1="82"
        x2="46"
        y2="254"
        className="stroke-[#6B655E] dark:stroke-[#9B958C]"
        strokeWidth="1.4"
        markerEnd="url(#arrow-sh-muted)"
      />
      <text
        x="42"
        y="272"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[10px] font-sans"
      >
        Mở rộng xuống ↓
      </text>

      {/* Stack Frame 1: main() */}
      <rect
        x="72"
        y="80"
        width="236"
        height="82"
        rx="8"
        className="fill-[#FAF9F6] dark:fill-[#141312] stroke-[#D6D1C8] dark:stroke-[#3A3733]"
        strokeWidth="1.4"
      />
      <text
        x="86"
        y="101"
        className="fill-[#B45309] dark:fill-[#FBBF24] text-[12px] font-mono font-bold"
      >
        Khung hàm main()
      </text>
      <text
        x="86"
        y="122"
        className="fill-current text-[12px] font-mono"
      >
        int n = 3;
      </text>
      <rect
        x="84"
        y="130"
        width="210"
        height="24"
        rx="5"
        className="fill-[#ECFDF5] dark:fill-[#064E3B]/45 stroke-[#059669] dark:stroke-[#34D399]"
        strokeWidth="1.1"
      />
      <text
        x="93"
        y="146"
        className="fill-[#047857] dark:fill-[#6EE7B7] text-[11.5px] font-mono font-semibold"
      >
        int* ptr = 0x7A00
      </text>

      {/* Stack Frame 2: tinhTong() */}
      <rect
        x="72"
        y="174"
        width="236"
        height="72"
        rx="8"
        className="fill-[#FEF3C7]/60 dark:fill-[#451A03]/40 stroke-[#D97706] dark:stroke-[#F59E0B]"
        strokeWidth="1.4"
      />
      <text
        x="86"
        y="195"
        className="fill-[#92400E] dark:fill-[#FCD34D] text-[12px] font-mono font-bold"
      >
        Khung hàm tinhTong()
      </text>
      <text
        x="86"
        y="214"
        className="fill-current text-[12px] font-mono"
      >
        int sum = 0;
      </text>
      <text
        x="86"
        y="233"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-sans"
      >
        Đỉnh Stack · return → tự pop
      </text>

      {/* Stack Footer Note */}
      <rect
        x="72"
        y="282"
        width="236"
        height="26"
        rx="6"
        className="fill-[#EAE6DE] dark:fill-[#262421]"
      />
      <text
        x="190"
        y="299"
        textAnchor="middle"
        className="fill-[#44403C] dark:fill-[#D6D1C8] text-[11px] font-sans font-medium"
      >
        Nhanh · Kích thước giới hạn (~1–8 MB)
      </text>

      {/* Right Panel: HEAP */}
      <rect
        x="392"
        y="16"
        width="304"
        height="306"
        rx="12"
        className="fill-[#F4F1EB]/70 dark:fill-[#1A1917] stroke-[#E6E2DA] dark:stroke-[#2D2B28]"
        strokeWidth="1.2"
      />
      <text
        x="410"
        y="42"
        className="fill-current text-[14px] font-sans font-bold"
      >
        HEAP (Vùng nhớ động)
      </text>
      <text
        x="410"
        y="59"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-sans"
      >
        Cấp phát theo yêu cầu (new / malloc)
      </text>

      {/* Free Heap space */}
      <rect
        x="412"
        y="80"
        width="234"
        height="70"
        rx="8"
        className="fill-[#FAF9F6] dark:fill-[#141312] stroke-[#D6D1C8] dark:stroke-[#3A3733]"
        strokeWidth="1.2"
        strokeDasharray="5 4"
      />
      <text
        x="529"
        y="112"
        textAnchor="middle"
        className="fill-[#8A837A] dark:fill-[#78716C] text-[12px] font-sans"
      >
        Vùng nhớ trống khả dụng
      </text>
      <text
        x="529"
        y="130"
        textAnchor="middle"
        className="fill-[#8A837A] dark:fill-[#78716C] text-[10.5px] font-mono"
      >
        (mở rộng lên ↑)
      </text>

      {/* Heap growth arrow */}
      <line
        x1="666"
        y1="252"
        x2="666"
        y2="86"
        className="stroke-[#6B655E] dark:stroke-[#9B958C]"
        strokeWidth="1.4"
        markerEnd="url(#arrow-sh-muted)"
      />

      {/* Allocated Heap block at 0x7A00 */}
      <rect
        x="412"
        y="168"
        width="234"
        height="98"
        rx="8"
        className="fill-[#ECFDF5]/80 dark:fill-[#064E3B]/35 stroke-[#059669] dark:stroke-[#34D399]"
        strokeWidth="1.6"
      />
      <text
        x="426"
        y="189"
        className="fill-[#047857] dark:fill-[#6EE7B7] text-[11.5px] font-mono font-bold"
      >
        0x7A00 · new int[3]
      </text>

      {/* 3 array boxes inside Heap block */}
      <rect
        x="426"
        y="200"
        width="64"
        height="34"
        rx="5"
        className="fill-[#FAF9F6] dark:fill-[#141312] stroke-[#059669]/60 dark:stroke-[#34D399]/60"
      />
      <text x="458" y="222" textAnchor="middle" className="fill-current text-[13px] font-mono font-bold">
        10
      </text>

      <rect
        x="497"
        y="200"
        width="64"
        height="34"
        rx="5"
        className="fill-[#FAF9F6] dark:fill-[#141312] stroke-[#059669]/60 dark:stroke-[#34D399]/60"
      />
      <text x="529" y="222" textAnchor="middle" className="fill-current text-[13px] font-mono font-bold">
        20
      </text>

      <rect
        x="568"
        y="200"
        width="64"
        height="34"
        rx="5"
        className="fill-[#FAF9F6] dark:fill-[#141312] stroke-[#059669]/60 dark:stroke-[#34D399]/60"
      />
      <text x="600" y="222" textAnchor="middle" className="fill-current text-[13px] font-mono font-bold">
        30
      </text>

      <text
        x="426"
        y="254"
        className="fill-[#047857] dark:fill-[#6EE7B7] text-[10.5px] font-sans font-medium"
      >
        Tồn tại tới khi gọi delete[] ptr
      </text>

      {/* Heap Footer Note */}
      <rect
        x="412"
        y="282"
        width="264"
        height="26"
        rx="6"
        className="fill-[#EAE6DE] dark:fill-[#262421]"
      />
      <text
        x="544"
        y="299"
        textAnchor="middle"
        className="fill-[#44403C] dark:fill-[#D6D1C8] text-[11px] font-sans font-medium"
      >
        Linh hoạt · Quên delete → Rò rỉ bộ nhớ
      </text>

      {/* Cross-region pointer arrow from Stack ptr to Heap 0x7A00 */}
      <path
        d="M 294 142 C 348 142, 350 212, 408 212"
        fill="none"
        className="stroke-[#047857] dark:stroke-[#34D399]"
        strokeWidth="2.2"
        markerEnd="url(#arrow-sh-emerald)"
      />
      <rect
        x="318"
        y="158"
        width="84"
        height="34"
        rx="6"
        className="fill-[#FAF9F6] dark:fill-[#141312] stroke-[#A7F3D0] dark:stroke-[#059669]"
        strokeWidth="1.1"
      />
      <text
        x="360"
        y="173"
        textAnchor="middle"
        className="fill-[#047857] dark:fill-[#6EE7B7] text-[10px] font-sans font-semibold"
      >
        trỏ qua
      </text>
      <text
        x="360"
        y="186"
        textAnchor="middle"
        className="fill-[#047857] dark:fill-[#6EE7B7] text-[10px] font-mono font-bold"
      >
        0x7A00
      </text>
    </svg>
  );
}

function Array1d2dDiagram() {
  const arr1d = [
    { idx: 0, val: 12, addr: '0x200' },
    { idx: 1, val: 7, addr: '0x204' },
    { idx: 2, val: 25, addr: '0x208' },
    { idx: 3, val: 4, addr: '0x20C' },
    { idx: 4, val: 19, addr: '0x210' },
  ];

  const flat2d = [
    { label: 'm[0][0]', val: 1, row: 0 },
    { label: 'm[0][1]', val: 2, row: 0 },
    { label: 'm[0][2]', val: 3, row: 0 },
    { label: 'm[1][0]', val: 4, row: 1 },
    { label: 'm[1][1]', val: 5, row: 1 },
    { label: 'm[1][2]', val: 6, row: 1 },
  ];

  return (
    <svg
      viewBox="0 0 720 340"
      className="w-full h-auto block select-none text-[#1C1917] dark:text-[#F2EFE9]"
      role="img"
      aria-label="Sơ đồ Mảng 1 chiều a[5] liên tiếp trong RAM và Mảng 2 chiều m[2][3] trải phẳng theo thứ tự hàng Row-major"
    >
      <defs>
        <marker
          id="arrow-arr-dir"
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" className="fill-[#6B655E] dark:fill-[#9B958C]" />
        </marker>
      </defs>

      {/* Section 1: 1D Array */}
      <text
        x="24"
        y="28"
        className="fill-current text-[13px] font-sans font-bold"
      >
        1. Mảng 1 chiều:
      </text>
      <text
        x="146"
        y="28"
        className="fill-[#B45309] dark:fill-[#FBBF24] text-[13px] font-mono font-bold"
      >
        int a[5] = {'{12, 7, 25, 4, 19}'}
      </text>
      <text
        x="696"
        y="28"
        textAnchor="end"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-sans"
      >
        Truy cập O(1): base + i × 4B
      </text>

      {arr1d.map((cell, i) => {
        const x = 68 + i * 116;
        return (
          <g key={cell.idx}>
            <text
              x={x + 52}
              y="56"
              textAnchor="middle"
              className="fill-[#6B655E] dark:fill-[#9B958C] text-[11.5px] font-mono font-semibold"
            >
              a[{cell.idx}]
            </text>
            <rect
              x={x}
              y="64"
              width="104"
              height="48"
              rx="6"
              className={
                cell.idx === 2
                  ? 'fill-[#FEF3C7]/80 dark:fill-[#451A03]/45 stroke-[#D97706] dark:stroke-[#F59E0B]'
                  : 'fill-[#F4F1EB] dark:fill-[#1A1917] stroke-[#D6D1C8] dark:stroke-[#383531]'
              }
              strokeWidth="1.5"
            />
            <text
              x={x + 52}
              y="95"
              textAnchor="middle"
              className="fill-current text-[18px] font-mono font-bold"
            >
              {cell.val}
            </text>
            <text
              x={x + 52}
              y="130"
              textAnchor="middle"
              className="fill-[#8A837A] dark:fill-[#9B958C] text-[11px] font-mono"
            >
              {cell.addr}
            </text>
          </g>
        );
      })}

      {/* Divider */}
      <line
        x1="24"
        y1="154"
        x2="696"
        y2="154"
        className="stroke-[#E6E2DA] dark:stroke-[#2D2B28]"
        strokeWidth="1"
      />

      {/* Section 2: 2D Array */}
      <text
        x="24"
        y="182"
        className="fill-current text-[13px] font-sans font-bold"
      >
        2. Mảng 2 chiều:
      </text>
      <text
        x="148"
        y="182"
        className="fill-[#0369A1] dark:fill-[#38BDF8] text-[13px] font-mono font-bold"
      >
        int m[2][3]
      </text>
      <text
        x="696"
        y="182"
        textAnchor="end"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-sans"
      >
        Tư duy ma trận ↔ Lưu trữ 1D theo hàng (Row-major)
      </text>

      {/* Matrix Grid (Left) */}
      <text x="114" y="206" textAnchor="middle" className="fill-[#6B655E] dark:fill-[#9B958C] text-[10.5px] font-mono">
        c=0
      </text>
      <text x="166" y="206" textAnchor="middle" className="fill-[#6B655E] dark:fill-[#9B958C] text-[10.5px] font-mono">
        c=1
      </text>
      <text x="218" y="206" textAnchor="middle" className="fill-[#6B655E] dark:fill-[#9B958C] text-[10.5px] font-mono">
        c=2
      </text>

      <text x="76" y="238" textAnchor="end" className="fill-[#B45309] dark:fill-[#FBBF24] text-[10.5px] font-mono font-semibold">
        r=0
      </text>
      <text x="76" y="284" textAnchor="end" className="fill-[#0369A1] dark:fill-[#38BDF8] text-[10.5px] font-mono font-semibold">
        r=1
      </text>

      {[0, 1].map((r) =>
        [0, 1, 2].map((c) => {
          const val = r * 3 + c + 1;
          const x = 90 + c * 52;
          const y = 214 + r * 46;
          return (
            <g key={`${r}-${c}`}>
              <rect
                x={x}
                y={y}
                width="48"
                height="40"
                rx="6"
                className={
                  r === 0
                    ? 'fill-[#FEF3C7]/75 dark:fill-[#451A03]/45 stroke-[#D97706] dark:stroke-[#F59E0B]'
                    : 'fill-[#E0F2FE]/75 dark:fill-[#0C4A6E]/35 stroke-[#0284C7] dark:stroke-[#38BDF8]'
                }
                strokeWidth="1.4"
              />
              <text
                x={x + 24}
                y={y + 26}
                textAnchor="middle"
                className="fill-current text-[15px] font-mono font-bold"
              >
                {val}
              </text>
            </g>
          );
        })
      )}

      {/* Arrow from Matrix to Row-major RAM strip */}
      <line
        x1="254"
        y1="256"
        x2="298"
        y2="256"
        className="stroke-[#6B655E] dark:stroke-[#9B958C]"
        strokeWidth="1.8"
        markerEnd="url(#arrow-arr-dir)"
      />
      <text
        x="276"
        y="246"
        textAnchor="middle"
        className="fill-[#6B655E] dark:fill-[#9B958C] text-[9.5px] font-sans font-medium"
      >
        Trải phẳng
      </text>

      {/* Row-major RAM strip (Right) */}
      <text
        x="402"
        y="214"
        textAnchor="middle"
        className="fill-[#B45309] dark:fill-[#FBBF24] text-[10.5px] font-sans font-semibold"
      >
        Hàng 0 liên tiếp
      </text>
      <text
        x="594"
        y="214"
        textAnchor="middle"
        className="fill-[#0369A1] dark:fill-[#38BDF8] text-[10.5px] font-sans font-semibold"
      >
        Hàng 1 kế tiếp ngay sau
      </text>

      {flat2d.map((item, idx) => {
        const x = 310 + idx * 64;
        return (
          <g key={item.label}>
            <rect
              x={x}
              y="224"
              width="60"
              height="48"
              rx="6"
              className={
                item.row === 0
                  ? 'fill-[#FEF3C7]/75 dark:fill-[#451A03]/45 stroke-[#D97706] dark:stroke-[#F59E0B]'
                  : 'fill-[#E0F2FE]/75 dark:fill-[#0C4A6E]/35 stroke-[#0284C7] dark:stroke-[#38BDF8]'
              }
              strokeWidth="1.4"
            />
            <text
              x={x + 30}
              y="254"
              textAnchor="middle"
              className="fill-current text-[16px] font-mono font-bold"
            >
              {item.val}
            </text>
            <text
              x={x + 30}
              y="289"
              textAnchor="middle"
              className="fill-[#6B655E] dark:fill-[#9B958C] text-[10px] font-mono"
            >
              {item.label}
            </text>
          </g>
        );
      })}

      {/* Formula bar */}
      <rect
        x="310"
        y="302"
        width="380"
        height="26"
        rx="6"
        className="fill-[#F3F1EC] dark:fill-[#1E1D1B] stroke-[#E6E2DA] dark:stroke-[#2D2B28]"
      />
      <text
        x="500"
        y="319"
        textAnchor="middle"
        className="fill-current text-[11px] font-mono"
      >
        Vị trí trong RAM: m[r][c] ↦ chỉ số = r × số_cột + c
      </text>
    </svg>
  );
}

function GraphTreeDiagram() {
  return (
    <svg
      viewBox="0 0 720 340"
      className="w-full h-auto block select-none text-[#1C1917] dark:text-[#F2EFE9]"
      role="img"
      aria-label="Sơ đồ so sánh Cây nhị phân tìm kiếm (BST) có gốc và không có chu trình với Đồ thị (Graph) tổng quát có chu trình và duyệt BFS/DFS"
    >
      <defs>
        <marker
          id="arrow-gt-dir"
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="6.5"
          markerHeight="6.5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" className="fill-[#0369A1] dark:fill-[#38BDF8]" />
        </marker>
      </defs>

      {/* Left Panel: Binary Search Tree */}
      <rect
        x="20"
        y="16"
        width="330"
        height="308"
        rx="12"
        className="fill-[#F4F1EB]/70 dark:fill-[#1A1917] stroke-[#E6E2DA] dark:stroke-[#2D2B28]"
        strokeWidth="1.2"
      />
      <text x="38" y="42" className="fill-current text-[13.5px] font-sans font-bold">
        Cây nhị phân tìm kiếm (BST)
      </text>
      <text x="38" y="59" className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-sans">
        Trái &lt; Cha &lt; Phải · Không có chu trình
      </text>

      {/* Tree Edges */}
      <line x1="185" y1="98" x2="115" y2="156" className="stroke-[#8A837A] dark:stroke-[#78716C]" strokeWidth="1.8" />
      <line x1="185" y1="98" x2="255" y2="156" className="stroke-[#8A837A] dark:stroke-[#78716C]" strokeWidth="1.8" />
      <line x1="115" y1="156" x2="72" y2="222" className="stroke-[#8A837A] dark:stroke-[#78716C]" strokeWidth="1.8" />
      <line x1="115" y1="156" x2="158" y2="222" className="stroke-[#8A837A] dark:stroke-[#78716C]" strokeWidth="1.8" />
      <line x1="255" y1="156" x2="292" y2="222" className="stroke-[#8A837A] dark:stroke-[#78716C]" strokeWidth="1.8" />

      {/* Root Badge */}
      <text x="214" y="102" className="fill-[#B45309] dark:fill-[#FBBF24] text-[10.5px] font-sans font-semibold">
        ← Gốc (Root)
      </text>

      {/* Tree Nodes */}
      {/* 8 (Root) */}
      <circle
        cx="185"
        cy="98"
        r="20"
        className="fill-[#FEF3C7] dark:fill-[#451A03] stroke-[#D97706] dark:stroke-[#F59E0B]"
        strokeWidth="2"
      />
      <text x="185" y="104" textAnchor="middle" className="fill-current text-[15px] font-mono font-bold">
        8
      </text>

      {/* 3 */}
      <circle
        cx="115"
        cy="156"
        r="19"
        className="fill-[#FAF9F6] dark:fill-[#141312] stroke-[#A8A29E] dark:stroke-[#78716C]"
        strokeWidth="1.8"
      />
      <text x="115" y="162" textAnchor="middle" className="fill-current text-[14px] font-mono font-bold">
        3
      </text>

      {/* 10 */}
      <circle
        cx="255"
        cy="156"
        r="19"
        className="fill-[#FAF9F6] dark:fill-[#141312] stroke-[#A8A29E] dark:stroke-[#78716C]"
        strokeWidth="1.8"
      />
      <text x="255" y="162" textAnchor="middle" className="fill-current text-[14px] font-mono font-bold">
        10
      </text>

      {/* Leaves: 1, 6, 14 */}
      {[
        { x: 72, label: '1' },
        { x: 158, label: '6' },
        { x: 292, label: '14' },
      ].map((leaf) => (
        <g key={leaf.label}>
          <circle
            cx={leaf.x}
            cy="222"
            r="18"
            className="fill-[#ECFDF5] dark:fill-[#064E3B]/45 stroke-[#059669] dark:stroke-[#34D399]"
            strokeWidth="1.6"
          />
          <text x={leaf.x} y="227" textAnchor="middle" className="fill-current text-[13.5px] font-mono font-bold">
            {leaf.label}
          </text>
        </g>
      ))}

      <text x="185" y="264" textAnchor="middle" className="fill-[#047857] dark:fill-[#6EE7B7] text-[10.5px] font-sans font-medium">
        Nút lá (Leaf): 1, 6, 14
      </text>

      <rect
        x="38"
        y="280"
        width="294"
        height="30"
        rx="6"
        className="fill-[#EAE6DE] dark:fill-[#262421]"
      />
      <text x="185" y="299" textAnchor="middle" className="fill-current text-[11px] font-sans font-medium">
        N đỉnh luôn có đúng N − 1 cạnh · Tìm kiếm O(log N)
      </text>

      {/* Right Panel: Graph (BFS / DFS) */}
      <rect
        x="370"
        y="16"
        width="330"
        height="308"
        rx="12"
        className="fill-[#F4F1EB]/70 dark:fill-[#1A1917] stroke-[#E6E2DA] dark:stroke-[#2D2B28]"
        strokeWidth="1.2"
      />
      <text x="388" y="42" className="fill-current text-[13.5px] font-sans font-bold">
        Đồ thị (Graph · BFS &amp; DFS)
      </text>
      <text x="388" y="59" className="fill-[#6B655E] dark:fill-[#9B958C] text-[11px] font-sans">
        Các đỉnh nối tự do · Có thể tạo chu trình
      </text>

      {/* Undirected / Directed Edges */}
      {/* A(445,105) -> B(555,95) */}
      <line
        x1="464"
        y1="103"
        x2="533"
        y2="97"
        className="stroke-[#0369A1] dark:stroke-[#38BDF8]"
        strokeWidth="1.8"
        markerEnd="url(#arrow-gt-dir)"
      />
      {/* A(445,105) -> C(435,195) */}
      <line
        x1="443"
        y1="125"
        x2="437"
        y2="173"
        className="stroke-[#0369A1] dark:stroke-[#38BDF8]"
        strokeWidth="1.8"
        markerEnd="url(#arrow-gt-dir)"
      />
      {/* B(555,95) -> D(555,195) */}
      <line
        x1="555"
        y1="115"
        x2="555"
        y2="173"
        className="stroke-[#0369A1] dark:stroke-[#38BDF8]"
        strokeWidth="1.8"
        markerEnd="url(#arrow-gt-dir)"
      />
      {/* C(435,195) <-> D(555,195) */}
      <line
        x1="455"
        y1="195"
        x2="535"
        y2="195"
        className="stroke-[#8A837A] dark:stroke-[#78716C]"
        strokeWidth="1.8"
      />
      {/* B(555,95) -- C(435,195) diagonal */}
      <line
        x1="540"
        y1="109"
        x2="450"
        y2="181"
        className="stroke-[#8A837A] dark:stroke-[#78716C]"
        strokeWidth="1.4"
        strokeDasharray="4 3"
      />
      {/* D(555,195) -> E(650,155) */}
      <line
        x1="573"
        y1="187"
        x2="630"
        y2="163"
        className="stroke-[#0369A1] dark:stroke-[#38BDF8]"
        strokeWidth="1.8"
        markerEnd="url(#arrow-gt-dir)"
      />

      {/* Cycle label */}
      <text x="495" y="216" textAnchor="middle" className="fill-[#6B655E] dark:fill-[#9B958C] text-[10px] font-sans">
        Chu trình A–B–D–C
      </text>

      {/* Graph Nodes */}
      {[
        { id: 'A', x: 445, y: 105, start: true },
        { id: 'B', x: 555, y: 95, start: false },
        { id: 'C', x: 435, y: 195, start: false },
        { id: 'D', x: 555, y: 195, start: false },
        { id: 'E', x: 650, y: 155, start: false },
      ].map((n) => (
        <g key={n.id}>
          <circle
            cx={n.x}
            cy={n.y}
            r="19"
            className={
              n.start
                ? 'fill-[#E0F2FE] dark:fill-[#0C4A6E] stroke-[#0284C7] dark:stroke-[#38BDF8]'
                : 'fill-[#FAF9F6] dark:fill-[#141312] stroke-[#A8A29E] dark:stroke-[#78716C]'
            }
            strokeWidth="1.9"
          />
          <text x={n.x} y={n.y + 5} textAnchor="middle" className="fill-current text-[14px] font-mono font-bold">
            {n.id}
          </text>
        </g>
      ))}

      {/* BFS / DFS Traversal Summary */}
      <rect
        x="388"
        y="234"
        width="294"
        height="76"
        rx="8"
        className="fill-[#FAF9F6] dark:fill-[#141312] stroke-[#E6E2DA] dark:stroke-[#2D2B28]"
        strokeWidth="1.1"
      />
      <text x="402" y="255" className="fill-[#0369A1] dark:fill-[#38BDF8] text-[11px] font-mono font-bold">
        BFS (Hàng đợi · theo lớp):
      </text>
      <text x="402" y="271" className="fill-current text-[11px] font-mono">
        A → B → C → D → E
      </text>
      <text x="402" y="291" className="fill-[#B45309] dark:fill-[#FBBF24] text-[11px] font-mono font-bold">
        DFS (Ngăn xếp · đi sâu):
      </text>
      <text x="402" y="305" className="fill-current text-[11px] font-mono">
        A → B → D → E → C  (đánh dấu visited[])
      </text>
    </svg>
  );
}

function CppIoFlowDiagram() {
  return (
    <div
      className="space-y-4 select-none"
      role="img"
      aria-label="Sơ đồ luồng nhập xuất C++: Bàn phím cin >> x, qua CPU/RAM x = x * 2, ra Màn hình cout << x. Ví dụ: Nhập 5 xuất 10."
    >
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
        {/* Input Block */}
        <div className="flex-1 rounded-xl border border-sky-300/80 dark:border-sky-700/70 bg-sky-50/80 dark:bg-sky-950/35 p-3.5 text-center shadow-xs">
          <div className="text-xl leading-none mb-1.5" aria-hidden="true">
            ⌨️
          </div>
          <div className="text-xs font-bold tracking-tight text-sky-900 dark:text-sky-200">
            Bàn phím
          </div>
          <code className="mt-1.5 inline-block px-2 py-0.5 rounded-md bg-white/90 dark:bg-[#141312] border border-sky-200 dark:border-sky-800 text-xs font-mono font-semibold text-sky-700 dark:text-sky-300">
            cin &gt;&gt; x
          </code>
          <p className="mt-1.5 text-[11px] text-sky-800/80 dark:text-sky-300/80">
            Nhận dữ liệu đầu vào
          </p>
        </div>

        {/* Arrow 1 */}
        <div className="flex md:flex-col items-center justify-center text-[#6B655E] dark:text-[#9B958C] py-0.5 md:px-1">
          <span className="text-[10px] font-mono uppercase tracking-wider mr-1.5 md:mr-0 md:mb-0.5">
            Đọc
          </span>
          <span className="text-lg font-bold leading-none hidden md:inline" aria-hidden="true">
            →
          </span>
          <span className="text-lg font-bold leading-none md:hidden" aria-hidden="true">
            ↓
          </span>
        </div>

        {/* CPU/RAM Block */}
        <div className="flex-1 rounded-xl border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/35 p-3.5 text-center shadow-xs">
          <div className="text-xl leading-none mb-1.5" aria-hidden="true">
            ⚙️
          </div>
          <div className="text-xs font-bold tracking-tight text-amber-900 dark:text-amber-200">
            CPU / RAM
          </div>
          <code className="mt-1.5 inline-block px-2 py-0.5 rounded-md bg-white/90 dark:bg-[#141312] border border-amber-200 dark:border-amber-800 text-xs font-mono font-semibold text-amber-700 dark:text-amber-300">
            x = x * 2
          </code>
          <p className="mt-1.5 text-[11px] text-amber-800/80 dark:text-amber-300/80">
            Tính toán &amp; cập nhật biến
          </p>
        </div>

        {/* Arrow 2 */}
        <div className="flex md:flex-col items-center justify-center text-[#6B655E] dark:text-[#9B958C] py-0.5 md:px-1">
          <span className="text-[10px] font-mono uppercase tracking-wider mr-1.5 md:mr-0 md:mb-0.5">
            Ghi
          </span>
          <span className="text-lg font-bold leading-none hidden md:inline" aria-hidden="true">
            →
          </span>
          <span className="text-lg font-bold leading-none md:hidden" aria-hidden="true">
            ↓
          </span>
        </div>

        {/* Output Block */}
        <div className="flex-1 rounded-xl border border-emerald-300/80 dark:border-emerald-700/70 bg-emerald-50/80 dark:bg-emerald-950/35 p-3.5 text-center shadow-xs">
          <div className="text-xl leading-none mb-1.5" aria-hidden="true">
            🖥️
          </div>
          <div className="text-xs font-bold tracking-tight text-emerald-900 dark:text-emerald-200">
            Màn hình
          </div>
          <code className="mt-1.5 inline-block px-2 py-0.5 rounded-md bg-white/90 dark:bg-[#141312] border border-emerald-200 dark:border-emerald-800 text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-300">
            cout &lt;&lt; x
          </code>
          <p className="mt-1.5 text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
            Hiển thị kết quả ra Console
          </p>
        </div>
      </div>

      {/* Live Example Strip */}
      <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F3F1EC] dark:bg-[#1E1D1B] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B655E] dark:text-[#9B958C]">
          Ví dụ chạy thử
        </span>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200 font-semibold">
            Nhập 5
          </span>
          <span className="text-[#6B655E] dark:text-[#9B958C]">→</span>
          <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200">
            5 × 2 = 10
          </span>
          <span className="text-[#6B655E] dark:text-[#9B958C]">→</span>
          <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 font-semibold">
            Xuất 10
          </span>
        </div>
      </div>
    </div>
  );
}

function DataTypesBitsDiagram() {
  const boxes = [
    {
      name: 'bool / char',
      size: '1 Byte',
      range: "true/false · 'A'",
      bytes: 1,
      minHeight: 'min-h-[96px]',
      cardCls:
        'border-sky-300/80 dark:border-sky-700/70 bg-sky-50/80 dark:bg-sky-950/35 text-sky-900 dark:text-sky-100',
      badgeCls: 'bg-sky-200/80 dark:bg-sky-900/70 text-sky-900 dark:text-sky-200',
      dotCls: 'bg-sky-500 dark:bg-sky-400',
    },
    {
      name: 'int',
      size: '4 Byte',
      range: '±2.1 tỉ (±2.1×10⁹)',
      bytes: 4,
      minHeight: 'min-h-[120px]',
      cardCls:
        'border-indigo-300/80 dark:border-indigo-700/70 bg-indigo-50/80 dark:bg-indigo-950/35 text-indigo-900 dark:text-indigo-100',
      badgeCls: 'bg-indigo-200/80 dark:bg-indigo-900/70 text-indigo-900 dark:text-indigo-200',
      dotCls: 'bg-indigo-500 dark:bg-indigo-400',
    },
    {
      name: 'long long',
      size: '8 Byte',
      range: '±9×10¹⁸ (số nguyên lớn)',
      bytes: 8,
      minHeight: 'min-h-[146px]',
      cardCls:
        'border-violet-300/80 dark:border-violet-700/70 bg-violet-50/80 dark:bg-violet-950/35 text-violet-900 dark:text-violet-100',
      badgeCls: 'bg-violet-200/80 dark:bg-violet-900/70 text-violet-900 dark:text-violet-200',
      dotCls: 'bg-violet-500 dark:bg-violet-400',
    },
    {
      name: 'double',
      size: '8 Byte',
      range: 'số thực (15–17 chữ số)',
      bytes: 8,
      minHeight: 'min-h-[146px]',
      cardCls:
        'border-emerald-300/80 dark:border-emerald-700/70 bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-100',
      badgeCls: 'bg-emerald-200/80 dark:bg-emerald-900/70 text-emerald-900 dark:text-emerald-200',
      dotCls: 'bg-emerald-500 dark:bg-emerald-400',
    },
  ];

  return (
    <div
      className="space-y-4 select-none"
      role="img"
      aria-label="Minh họa 4 chiếc hộp bộ nhớ tăng dần: bool/char 1 Byte, int 4 Byte, long long 8 Byte, double 8 Byte và cảnh báo tràn số Overflow"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        {boxes.map((box) => (
          <div
            key={box.name}
            className={`rounded-xl border-2 p-3 flex flex-col justify-between gap-2.5 ${box.minHeight} ${box.cardCls}`}
          >
            <div className="flex items-start justify-between gap-1.5">
              <code className="text-xs sm:text-sm font-mono font-bold leading-tight">
                {box.name}
              </code>
              <span
                className={`shrink-0 text-[11px] font-mono font-bold px-1.5 py-0.5 rounded ${box.badgeCls}`}
              >
                {box.size}
              </span>
            </div>

            {/* Byte blocks visualizer */}
            <div className="flex flex-wrap gap-1" aria-hidden="true">
              {Array.from({ length: box.bytes }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-2.5 w-3.5 rounded-[3px] opacity-85 ${box.dotCls}`}
                />
              ))}
            </div>

            <div className="text-[11px] font-medium leading-snug opacity-90">
              {box.range}
            </div>
          </div>
        ))}
      </div>

      {/* Overflow Warning Badge */}
      <div className="rounded-xl border border-rose-300 dark:border-rose-800/80 bg-rose-50/90 dark:bg-rose-950/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-rose-800 dark:text-rose-200">
        <div className="text-xs font-semibold flex items-center gap-2">
          <span aria-hidden="true">⚠️</span>
          <span>Tràn số (Overflow) nếu nhét số quá to vào hộp nhỏ!</span>
        </div>
        <code className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/80 dark:bg-[#141312] border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300">
          int x = 3e9; → sai thành số âm
        </code>
      </div>
    </div>
  );
}

function OperatorPrecedenceDiagram() {
  const levels = [
    {
      rank: '1',
      title: 'Ngoặc ()',
      ops: '( ... )',
      note: 'Ưu tiên CAO NHẤT',
      widthCls: 'w-full sm:w-[74%]',
      cls: 'border-rose-300/80 dark:border-rose-700/70 bg-rose-50/85 dark:bg-rose-950/35 text-rose-900 dark:text-rose-100',
      badgeCls: 'bg-rose-600 text-white dark:bg-rose-500',
    },
    {
      rank: '2',
      title: 'Tiền tố ++ -- !',
      ops: '++i  --i  !ok',
      note: 'Toán tử 1 ngôi',
      widthCls: 'w-full sm:w-[80%]',
      cls: 'border-amber-300/80 dark:border-amber-700/70 bg-amber-50/85 dark:bg-amber-950/35 text-amber-900 dark:text-amber-100',
      badgeCls: 'bg-amber-600 text-white dark:bg-amber-500',
    },
    {
      rank: '3',
      title: 'Nhân chia * / %',
      ops: '*   /   %',
      note: 'Tính trước cộng trừ',
      widthCls: 'w-full sm:w-[87%]',
      cls: 'border-emerald-300/80 dark:border-emerald-700/70 bg-emerald-50/85 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-100',
      badgeCls: 'bg-emerald-600 text-white dark:bg-emerald-500',
    },
    {
      rank: '4',
      title: 'Cộng trừ + -',
      ops: '+   -',
      note: 'Trái sang phải',
      widthCls: 'w-full sm:w-[93%]',
      cls: 'border-sky-300/80 dark:border-sky-700/70 bg-sky-50/85 dark:bg-sky-950/35 text-sky-900 dark:text-sky-100',
      badgeCls: 'bg-sky-600 text-white dark:bg-sky-500',
    },
    {
      rank: '5',
      title: 'So sánh & Logic == && ||',
      ops: '==  !=  <  >  &&  ||',
      note: 'Ưu tiên thấp hơn',
      widthCls: 'w-full',
      cls: 'border-indigo-300/80 dark:border-indigo-700/70 bg-indigo-50/85 dark:bg-indigo-950/35 text-indigo-900 dark:text-indigo-100',
      badgeCls: 'bg-indigo-600 text-white dark:bg-indigo-500',
    },
  ];

  return (
    <div
      className="space-y-4 select-none"
      role="img"
      aria-label="Bậc thang 5 tầng thứ tự ưu tiên toán tử từ Ngoặc đến So sánh Logic, kèm ví dụ 2 + 3 * 4 = 14 so với (2 + 3) * 4 = 20"
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#6B655E] dark:text-[#9B958C]">
          <span>▲ Cao nhất (tính trước)</span>
          <span>▼ Thấp dần</span>
        </div>
        <div className="flex flex-col gap-2">
          {levels.map((lvl) => (
            <div
              key={lvl.rank}
              className={`${lvl.widthCls} rounded-lg border px-3 py-2 flex flex-wrap items-center justify-between gap-2 ${lvl.cls}`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-5 h-5 rounded-md text-[11px] font-mono font-bold flex items-center justify-center shrink-0 ${lvl.badgeCls}`}
                >
                  {lvl.rank}
                </span>
                <span className="text-xs font-bold">{lvl.title}</span>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <code className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-[#141312] font-mono font-semibold">
                  {lvl.ops}
                </code>
                <span className="opacity-80 hidden sm:inline">{lvl.note}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Visual Comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F3F1EC] dark:bg-[#1E1D1B] p-3">
          <div className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C] mb-1">
            Không có ngoặc (* ưu tiên hơn +)
          </div>
          <div className="font-mono text-sm font-bold text-[#1C1917] dark:text-[#F2EFE9]">
            2 + <span className="px-1 rounded bg-emerald-200/80 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200">3 * 4</span> ={' '}
            <span className="text-emerald-700 dark:text-emerald-300">14</span>
          </div>
          <div className="mt-1 text-[11px] font-mono text-[#6B655E] dark:text-[#9B958C]">
            Bước 1: 3 * 4 = 12 → Bước 2: 2 + 12 = 14
          </div>
        </div>

        <div className="rounded-xl border border-rose-300/70 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 p-3">
          <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 mb-1">
            Có ngoặc () (tính trong ngoặc trước)
          </div>
          <div className="font-mono text-sm font-bold text-[#1C1917] dark:text-[#F2EFE9]">
            <span className="px-1 rounded bg-rose-200/80 dark:bg-rose-900/60 text-rose-900 dark:text-rose-200">(2 + 3)</span> * 4 ={' '}
            <span className="text-rose-700 dark:text-rose-300">20</span>
          </div>
          <div className="mt-1 text-[11px] font-mono text-rose-800/80 dark:text-rose-300/80">
            Bước 1: 2 + 3 = 5 → Bước 2: 5 * 4 = 20
          </div>
        </div>
      </div>
    </div>
  );
}

function BranchFlowDiagram() {
  return (
    <div
      className="space-y-3 select-none"
      role="img"
      aria-label="Sơ đồ rẽ nhánh điều kiện diem >= 8.0: nhánh Đúng xếp loại Giỏi, nhánh Sai kiểm tra else if hoặc else"
    >
      {/* Condition Box */}
      <div className="flex flex-col items-center">
        <div className="text-[11px] font-mono text-[#6B655E] dark:text-[#9B958C] mb-1">
          Kiểm tra điều kiện if
        </div>
        <div className="w-full max-w-xs rounded-xl border-2 border-indigo-400 dark:border-indigo-500 bg-indigo-50/90 dark:bg-indigo-950/45 px-4 py-3 text-center shadow-xs">
          <code className="text-sm font-mono font-bold text-indigo-900 dark:text-indigo-200">
            diem &gt;= 8.0 ?
          </code>
        </div>
      </div>

      {/* Split Connectors */}
      <div className="grid grid-cols-2 gap-3 max-w-xl mx-auto text-center text-xs font-bold">
        <div className="flex flex-col items-center text-emerald-700 dark:text-emerald-400">
          <span className="h-4 w-0.5 bg-emerald-400 dark:bg-emerald-600" aria-hidden="true" />
          <span className="mt-0.5">↓ ĐÚNG (true)</span>
        </div>
        <div className="flex flex-col items-center text-amber-700 dark:text-amber-400">
          <span className="h-4 w-0.5 bg-amber-400 dark:bg-amber-600" aria-hidden="true" />
          <span className="mt-0.5">↓ SAI (false)</span>
        </div>
      </div>

      {/* Two Branches */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* True Branch - Green */}
        <div className="rounded-xl border-2 border-emerald-300 dark:border-emerald-700/80 bg-emerald-50/85 dark:bg-emerald-950/35 p-3.5">
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[11px] font-bold">
            ✓ ĐÚNG
          </div>
          <div className="mt-2 text-sm font-bold text-emerald-900 dark:text-emerald-100">
            ✓ ĐÚNG → Xếp loại Giỏi
          </div>
          <code className="mt-2 block text-[11px] font-mono px-2.5 py-1.5 rounded-lg bg-white/85 dark:bg-[#141312] border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300">
            cout &lt;&lt; &quot;Gioi&quot;;
          </code>
        </div>

        {/* False Branch - Orange/Amber */}
        <div className="rounded-xl border-2 border-amber-300 dark:border-amber-700/80 bg-amber-50/85 dark:bg-amber-950/35 p-3.5">
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-600 text-white text-[11px] font-bold">
            ✗ SAI
          </div>
          <div className="mt-2 text-sm font-bold text-amber-900 dark:text-amber-100">
            ✗ SAI → Kiểm tra else if / else
          </div>
          <code className="mt-2 block text-[11px] font-mono px-2.5 py-1.5 rounded-lg bg-white/85 dark:bg-[#141312] border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300">
            else if (diem &gt;= 6.5) ... else ...
          </code>
        </div>
      </div>
    </div>
  );
}

function LoopFlowDiagram() {
  return (
    <div
      className="space-y-3.5 select-none"
      role="img"
      aria-label="Chu trình vòng lặp for 4 bước: 1 Khởi tạo i = 1, 2 Kiểm tra i <= 5, 3 Chạy thân lặp, 4 Cập nhật i++, quay lại bước 2, và nhánh thoát màu đỏ khi điều kiện Sai"
    >
      {/* Code Header */}
      <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F3F1EC] dark:bg-[#1E1D1B] px-3 py-2 text-center font-mono text-xs overflow-x-auto">
        <span className="text-[#6B655E] dark:text-[#9B958C]">for (</span>
        <span className="px-1 rounded bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200 font-semibold">
          ① int i = 1
        </span>
        <span className="text-[#6B655E] dark:text-[#9B958C]">; </span>
        <span className="px-1 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 font-semibold">
          ② i &lt;= 5
        </span>
        <span className="text-[#6B655E] dark:text-[#9B958C]">; </span>
        <span className="px-1 rounded bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-200 font-semibold">
          ④ i++
        </span>
        <span className="text-[#6B655E] dark:text-[#9B958C]">) {'{ '}</span>
        <span className="px-1 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 font-semibold">
          ③ thân lặp
        </span>
        <span className="text-[#6B655E] dark:text-[#9B958C]">{' }'}</span>
      </div>

      {/* 4-Step Flow */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
        <div className="rounded-xl border border-sky-300 dark:border-sky-700/80 bg-sky-50/85 dark:bg-sky-950/35 p-3 relative">
          <div className="text-xs font-bold text-sky-900 dark:text-sky-200">
            ① Khởi tạo
          </div>
          <code className="mt-1 inline-block text-xs font-mono font-bold text-sky-700 dark:text-sky-300">
            i = 1
          </code>
          <p className="mt-1 text-[11px] text-sky-800/80 dark:text-sky-300/80">
            Chạy đúng 1 lần đầu tiên
          </p>
        </div>

        <div className="rounded-xl border-2 border-amber-400 dark:border-amber-600 bg-amber-50/90 dark:bg-amber-950/40 p-3">
          <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
            ② Kiểm tra
          </div>
          <code className="mt-1 inline-block text-xs font-mono font-bold text-amber-700 dark:text-amber-300">
            i &lt;= 5 ?
          </code>
          <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
            ✓ Đúng → sang bước ③
          </p>
        </div>

        <div className="rounded-xl border border-emerald-300 dark:border-emerald-700/80 bg-emerald-50/85 dark:bg-emerald-950/35 p-3">
          <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
            ③ Chạy thân lặp
          </div>
          <code className="mt-1 inline-block text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300">
            cout &lt;&lt; i;
          </code>
          <p className="mt-1 text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
            Thực thi khối lệnh {'{ }'}
          </p>
        </div>

        <div className="rounded-xl border border-indigo-300 dark:border-indigo-700/80 bg-indigo-50/85 dark:bg-indigo-950/35 p-3">
          <div className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
            ④ Cập nhật
          </div>
          <code className="mt-1 inline-block text-xs font-mono font-bold text-indigo-700 dark:text-indigo-300">
            i++
          </code>
          <p className="mt-1 text-[11px] text-indigo-800/80 dark:text-indigo-300/80">
            Tăng biến đếm rồi lặp lại
          </p>
        </div>
      </div>

      {/* Feedback Loop & Exit Branch */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-dashed border-indigo-400 dark:border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/25 px-3 py-2 flex items-center gap-2 text-xs text-indigo-900 dark:text-indigo-200">
          <span className="font-bold text-base leading-none" aria-hidden="true">
            ↩
          </span>
          <span>
            Từ <strong>④ Cập nhật i++</strong> quay lại{' '}
            <strong>② Kiểm tra i &lt;= 5 ?</strong>
          </span>
        </div>

        <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/85 dark:bg-rose-950/40 px-3 py-2 flex items-center gap-2 text-xs text-rose-800 dark:text-rose-200">
          <span className="font-bold shrink-0">✗ SAI (i = 6):</span>
          <span className="font-semibold">Thoát vòng lặp ngay!</span>
        </div>
      </div>
    </div>
  );
}

function ValueVsRefDiagram() {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 gap-3.5 select-none"
      role="img"
      aria-label="So sánh Truyền tham trị int x tạo 2 hộp riêng biệt và Truyền tham chiếu int &x dùng chung 1 hộp bộ nhớ"
    >
      {/* Left: Pass by Value */}
      <div className="rounded-xl border border-sky-300/80 dark:border-sky-800 bg-sky-50/60 dark:bg-sky-950/25 p-3.5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-sky-900 dark:text-sky-200">
            Tham trị (Pass by Value)
          </span>
          <code className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200">
            int x
          </code>
        </div>

        <div className="flex items-center justify-center gap-2.5 py-2">
          <div className="flex-1 rounded-lg border-2 border-[#D6D1C8] dark:border-[#3A3733] bg-white dark:bg-[#141312] p-2.5 text-center">
            <div className="text-[10px] font-mono text-[#6B655E] dark:text-[#9B958C]">
              Ô nhớ gốc (0x100)
            </div>
            <div className="mt-1 text-base font-mono font-bold text-[#1C1917] dark:text-[#F2EFE9]">
              a = 5
            </div>
          </div>

          <div className="flex flex-col items-center text-[10px] font-mono text-sky-700 dark:text-sky-300 shrink-0">
            <span>copy</span>
            <span className="text-base leading-none font-bold" aria-hidden="true">
              →
            </span>
          </div>

          <div className="flex-1 rounded-lg border-2 border-sky-400 dark:border-sky-500 bg-white dark:bg-[#141312] p-2.5 text-center">
            <div className="text-[10px] font-mono text-sky-700 dark:text-sky-300">
              Bản sao (0x200)
            </div>
            <div className="mt-1 text-base font-mono font-bold text-sky-700 dark:text-sky-300">
              x = 10
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-white/85 dark:bg-[#141312] border border-sky-200 dark:border-sky-800/70 px-3 py-2 text-xs text-sky-900 dark:text-sky-200">
          2 hộp tách rời → đổi <code className="font-mono font-bold">x</code>{' '}
          <strong>KHÔNG</strong> ảnh hưởng <code className="font-mono font-bold">a</code> (vẫn là 5).
        </div>
      </div>

      {/* Right: Pass by Reference */}
      <div className="rounded-xl border border-emerald-300/80 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/25 p-3.5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
            Tham chiếu (Pass by Reference)
          </span>
          <code className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200">
            int &amp;x
          </code>
        </div>

        <div className="flex items-center justify-center gap-3 py-2">
          <div className="flex flex-col gap-2">
            <span className="px-2.5 py-1 rounded-md border border-[#D6D1C8] dark:border-[#3A3733] bg-white dark:bg-[#141312] text-xs font-mono font-bold text-center">
              a ──→
            </span>
            <span className="px-2.5 py-1 rounded-md border border-emerald-400 dark:border-emerald-600 bg-emerald-100/80 dark:bg-emerald-900/50 text-xs font-mono font-bold text-emerald-800 dark:text-emerald-200 text-center">
              x ──→
            </span>
          </div>

          <div className="flex-1 max-w-[170px] rounded-xl border-2 border-emerald-500 dark:border-emerald-400 bg-white dark:bg-[#141312] p-3 text-center shadow-xs">
            <div className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300">
              CHUNG 1 ô nhớ (0x100)
            </div>
            <div className="mt-1 flex items-center justify-center gap-2 font-mono">
              <span className="text-xs line-through text-[#8A837A]">5</span>
              <span className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                10
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-white/85 dark:bg-[#141312] border border-emerald-200 dark:border-emerald-800/70 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200">
          Cùng trỏ 1 hộp → đổi <code className="font-mono font-bold">x</code> là{' '}
          <code className="font-mono font-bold">a</code> <strong>đổi theo ngay</strong> (thành 10)!
        </div>
      </div>
    </div>
  );
}

function Array1dMemoryDiagram() {
  const cells = [
    { idx: 0, val: 12, addr: '0x100', step: 'base' },
    { idx: 1, val: 7, addr: '0x104', step: '+4B' },
    { idx: 2, val: 25, addr: '0x108', step: '+4B' },
    { idx: 3, val: 9, addr: '0x10C', step: '+4B' },
    { idx: 4, val: 18, addr: '0x110', step: '+4B' },
  ];

  return (
    <div
      className="space-y-3 select-none"
      role="img"
      aria-label="Mảng 1 chiều int a[5] = {12, 7, 25, 9, 18} nằm liền kề trong RAM từ 0x100 đến 0x110 mỗi ô +4B, và ô a[5] cảnh báo vượt biên Out of Bounds"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <code className="font-mono font-bold px-2 py-0.5 rounded bg-[#F3F1EC] dark:bg-[#1E1D1B] border border-[#E6E2DA] dark:border-[#2D2B28] text-amber-800 dark:text-amber-300">
          int a[5] = {'{12, 7, 25, 9, 18}'};
        </code>
        <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
          Dãy tủ khóa liền kề · Mỗi ô <code className="font-mono">int</code> = 4 Byte
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 items-stretch">
        {cells.map((cell) => (
          <div
            key={cell.idx}
            className="rounded-xl border-2 border-indigo-300/80 dark:border-indigo-700/80 bg-indigo-50/70 dark:bg-indigo-950/30 p-2.5 flex flex-col items-center justify-between text-center"
          >
            <span className="text-[11px] font-mono font-semibold text-indigo-700 dark:text-indigo-300">
              a[{cell.idx}]
            </span>
            <div className="my-1.5 w-full rounded-lg bg-white dark:bg-[#141312] border border-indigo-200 dark:border-indigo-800 py-1.5 text-lg font-mono font-bold text-[#1C1917] dark:text-[#F2EFE9]">
              {cell.val}
            </div>
            <div className="flex items-center gap-1 text-[10px] font-mono text-[#6B655E] dark:text-[#9B958C]">
              <span className="font-semibold">{cell.addr}</span>
              {cell.idx > 0 && (
                <span className="px-1 rounded bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                  {cell.step}
                </span>
              )}
            </div>
          </div>
        ))}

        {/* Out of Bounds Cell */}
        <div className="rounded-xl border-2 border-dashed border-rose-400 dark:border-rose-600 bg-rose-50/80 dark:bg-rose-950/35 p-2.5 flex flex-col items-center justify-between text-center">
          <span className="text-[11px] font-mono font-bold text-rose-700 dark:text-rose-300">
            a[5]
          </span>
          <div className="my-1.5 text-xs font-bold leading-snug text-rose-700 dark:text-rose-300">
            ❌ Vượt biên
            <div className="text-[10px] font-normal opacity-90">(Out of Bounds)!</div>
          </div>
          <span className="text-[10px] font-mono text-rose-600/90 dark:text-rose-400">
            0x114 · Lỗi bộ nhớ
          </span>
        </div>
      </div>
    </div>
  );
}

function Array2dMatrixDiagram() {
  const indices = [0, 1, 2, 3];

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 items-start select-none"
      role="img"
      aria-label="Ma trận 4x4 với chỉ số hàng i từ 0 đến 3, cột j từ 0 đến 3, đường chéo chính i == j màu indigo, đường chéo phụ i + j == 3 màu amber, và 4 hướng ô kề dx dy"
    >
      {/* Left: 4x4 Matrix */}
      <div className="overflow-x-auto">
        <div className="inline-grid grid-cols-[44px_repeat(4,minmax(52px,1fr))] gap-1.5 min-w-[272px] w-full">
          {/* Top-left corner */}
          <div className="flex items-center justify-center text-[10px] font-mono font-semibold text-[#6B655E] dark:text-[#9B958C]">
            i \ j
          </div>
          {/* Column headers */}
          {indices.map((j) => (
            <div
              key={`col-${j}`}
              className="py-1 text-center text-[11px] font-mono font-bold text-[#6B655E] dark:text-[#9B958C]"
            >
              j={j}
            </div>
          ))}

          {/* Rows */}
          {indices.map((i) => (
            <React.Fragment key={`row-${i}`}>
              <div className="flex items-center justify-center text-[11px] font-mono font-bold text-[#6B655E] dark:text-[#9B958C]">
                i={i}
              </div>
              {indices.map((j) => {
                const isMainDiag = i === j;
                const isSubDiag = i + j === 3;
                let cellCls =
                  'border-[#E6E2DA] dark:border-[#2D2B28] bg-white dark:bg-[#1A1917] text-[#6B655E] dark:text-[#9B958C]';
                if (isMainDiag) {
                  cellCls =
                    'border-indigo-400 dark:border-indigo-500 bg-indigo-100/90 dark:bg-indigo-950/65 text-indigo-900 dark:text-indigo-200 font-bold';
                } else if (isSubDiag) {
                  cellCls =
                    'border-amber-400 dark:border-amber-500 bg-amber-100/90 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 font-bold';
                }
                return (
                  <div
                    key={`${i}-${j}`}
                    className={`rounded-lg border py-2.5 text-center font-mono text-xs ${cellCls}`}
                  >
                    ({i},{j})
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Right: Legends & 4-Neighbor Directions */}
      <div className="space-y-3">
        {/* Diagonal Legend */}
        <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F3F1EC] dark:bg-[#1E1D1B] p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B655E] dark:text-[#9B958C]">
            Hai đường chéo quan trọng
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3.5 h-3.5 rounded bg-indigo-500 shrink-0" />
            <span>
              <strong>Đường chéo chính:</strong>{' '}
              <code className="font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                i == j
              </code>
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3.5 h-3.5 rounded bg-amber-500 shrink-0" />
            <span>
              <strong>Đường chéo phụ:</strong>{' '}
              <code className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                i + j == 3
              </code>
            </span>
          </div>
        </div>

        {/* 4 Adjacent Directions */}
        <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-white dark:bg-[#1A1917] p-3 space-y-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B655E] dark:text-[#9B958C]">
            4 hướng ô kề (Lên · Xuống · Trái · Phải)
          </div>

          <div className="grid grid-cols-3 gap-1 max-w-[210px] mx-auto text-[10px] font-mono text-center">
            <div />
            <div className="rounded-md bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-300 dark:border-emerald-700 py-1 text-emerald-800 dark:text-emerald-200 font-semibold">
              ↑ (-1, 0)
            </div>
            <div />

            <div className="rounded-md bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-300 dark:border-emerald-700 py-1 text-emerald-800 dark:text-emerald-200 font-semibold">
              ← (0, -1)
            </div>
            <div className="rounded-md bg-indigo-600 text-white py-1 font-bold">
              (i, j)
            </div>
            <div className="rounded-md bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-300 dark:border-emerald-700 py-1 text-emerald-800 dark:text-emerald-200 font-semibold">
              → (0, +1)
            </div>

            <div />
            <div className="rounded-md bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-300 dark:border-emerald-700 py-1 text-emerald-800 dark:text-emerald-200 font-semibold">
              ↓ (+1, 0)
            </div>
            <div />
          </div>

          <div className="rounded-lg bg-[#F3F1EC] dark:bg-[#141312] px-2.5 py-1.5 font-mono text-[11px] text-center space-y-0.5">
            <div>
              <span className="text-indigo-700 dark:text-indigo-300 font-semibold">dx</span> ={' '}
              {'{-1, 1, 0, 0}'}
            </div>
            <div>
              <span className="text-amber-700 dark:text-amber-300 font-semibold">dy</span> ={' '}
              {'{0, 0, -1, 1}'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StringMemoryDiagram() {
  const chars = [
    { idx: 0, ch: "'C'", ascii: '67', isNull: false },
    { idx: 1, ch: "'+'", ascii: '43', isNull: false },
    { idx: 2, ch: "'+'", ascii: '43', isNull: false },
    { idx: 3, ch: "'2'", ascii: '50', isNull: false },
    { idx: 4, ch: "'0'", ascii: '48', isNull: false },
    { idx: 5, ch: "'\\0'", ascii: '0', isNull: true },
  ];

  return (
    <div
      className="space-y-3.5 select-none"
      role="img"
      aria-label="Minh họa chuỗi C++20 lưu thành 6 ô ký tự liền kề từ chỉ số 0 đến 5 với ký tự kết thúc chuỗi null terminator \0 ở chỉ số 5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <code className="font-mono font-bold px-2 py-0.5 rounded bg-[#F3F1EC] dark:bg-[#1E1D1B] border border-[#E6E2DA] dark:border-[#2D2B28] text-sky-800 dark:text-sky-300">
          char s[] = &quot;C++20&quot;;
        </code>
        <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
          5 ký tự hiển thị + 1 ký tự kết thúc = <strong>6 Byte</strong>
        </span>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {chars.map((item) => (
          <div
            key={item.idx}
            className={`rounded-xl border-2 p-2.5 flex flex-col items-center text-center ${
              item.isNull
                ? 'border-rose-400 dark:border-rose-600 bg-rose-50/90 dark:bg-rose-950/40'
                : 'border-sky-300/80 dark:border-sky-700/75 bg-sky-50/70 dark:bg-sky-950/30'
            }`}
          >
            <span
              className={`text-[11px] font-mono font-semibold ${
                item.isNull
                  ? 'text-rose-700 dark:text-rose-300'
                  : 'text-sky-700 dark:text-sky-300'
              }`}
            >
              s[{item.idx}]
            </span>
            <div
              className={`my-1.5 w-full rounded-lg py-1.5 font-mono text-base font-bold border ${
                item.isNull
                  ? 'bg-rose-600 text-white border-rose-600 dark:bg-rose-500 dark:border-rose-500'
                  : 'bg-white dark:bg-[#141312] border-sky-200 dark:border-sky-800 text-[#1C1917] dark:text-[#F2EFE9]'
              }`}
            >
              {item.ch}
            </div>
            <span className="text-[10px] font-mono text-[#6B655E] dark:text-[#9B958C]">
              ASCII {item.ascii}
            </span>
          </div>
        ))}
      </div>

      {/* Null Terminator Callout */}
      <div className="rounded-xl border border-rose-300/80 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-900 dark:text-rose-200">
        <div className="flex items-center gap-2">
          <code className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono font-bold text-[11px]">
            \0
          </code>
          <span className="font-semibold">
            Ký tự kết thúc chuỗi (Null Terminator) tại chỉ số 5
          </span>
        </div>
        <span className="text-[11px] text-rose-800/85 dark:text-rose-300/85">
          Giúp <code className="font-mono">cout</code> / <code className="font-mono">strlen</code> biết điểm dừng!
        </span>
      </div>
    </div>
  );
}

const SVG_DIAGRAM_KEYS = new Set([
  'pointer-ram',
  'stack-heap',
  'array-1d-2d',
  'graph-tree',
]);

export const LessonDiagram: React.FC<LessonDiagramProps> = ({ type }) => {
  const key = (type || '').trim().toLowerCase();
  const meta = DIAGRAM_META[key];
  const isSvgDiagram = SVG_DIAGRAM_KEYS.has(key);

  const renderDiagram = () => {
    switch (key) {
      case 'pointer-ram':
        return <PointerRamDiagram />;
      case 'stack-heap':
        return <StackHeapDiagram />;
      case 'array-1d-2d':
        return <Array1d2dDiagram />;
      case 'graph-tree':
        return <GraphTreeDiagram />;
      case 'cpp-io-flow':
        return <CppIoFlowDiagram />;
      case 'data-types-bits':
        return <DataTypesBitsDiagram />;
      case 'operator-precedence':
        return <OperatorPrecedenceDiagram />;
      case 'branch-flow':
        return <BranchFlowDiagram />;
      case 'loop-flow':
        return <LoopFlowDiagram />;
      case 'value-vs-ref':
        return <ValueVsRefDiagram />;
      case 'array-1d-memory':
        return <Array1dMemoryDiagram />;
      case 'array-2d-matrix':
        return <Array2dMatrixDiagram />;
      case 'string-memory':
        return <StringMemoryDiagram />;
      default:
        return (
          <div className="px-4 py-6 text-center text-sm text-[#6B655E] dark:text-[#9B958C]">
            Sơ đồ minh họa chưa khả dụng cho khóa:{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#EAE6DE] dark:bg-[#2A2825] font-mono text-xs text-[#1C1917] dark:text-[#F2EFE9]">
              {key || 'unknown'}
            </code>
          </div>
        );
    }
  };

  return (
    <div className="w-full text-[#1C1917] dark:text-[#F2EFE9]">
      {meta && (
        <div className="px-4 py-2.5 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F3F1EC] dark:bg-[#1E1D1B] flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-xs font-semibold tracking-tight text-[#1C1917] dark:text-[#F2EFE9]">
            {meta.title}
          </span>
          <span className="text-[11px] font-mono text-[#6B655E] dark:text-[#9B958C]">
            {key}
          </span>
        </div>
      )}
      <div className="p-3 sm:p-4 overflow-x-auto bg-[#FAF9F6] dark:bg-[#141312]">
        <div className={isSvgDiagram ? 'min-w-[540px] max-w-full mx-auto' : 'w-full max-w-full mx-auto'}>
          {renderDiagram()}
        </div>
      </div>
      {meta && (
        <div className="px-4 py-2 text-xs leading-relaxed text-[#6B655E] dark:text-[#9B958C] border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]">
          {meta.subtitle}
        </div>
      )}
    </div>
  );
};

export default LessonDiagram;
