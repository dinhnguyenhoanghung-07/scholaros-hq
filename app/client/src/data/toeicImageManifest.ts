export interface ToeicPart1Scene {
  sceneId: string;
  titleVi: string;
  altVi: string;
  svgDataUri: string;
}

function encodeSvgScene(body: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" role="img">${body}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const SCENE_LIST: ToeicPart1Scene[] = [
  {
    sceneId: 'office-laptop-docs',
    titleVi: 'Bàn làm việc văn phòng & laptop',
    altVi: 'Minh họa cảnh văn phòng với bàn làm việc, laptop mở và xấp tài liệu',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#F4EFE6"/>
      <rect x="0" y="152" width="400" height="68" fill="#DFD5C5"/>
      <rect x="260" y="24" width="96" height="82" rx="4" fill="#DCE8F2" stroke="#8A99A8" stroke-width="3"/>
      <line x1="308" y1="24" x2="308" y2="106" stroke="#8A99A8" stroke-width="2"/>
      <line x1="260" y1="65" x2="356" y2="65" stroke="#8A99A8" stroke-width="2"/>
      <circle cx="132" cy="72" r="17" fill="#3B352F"/>
      <path d="M104 146 C104 112 160 112 160 146 Z" fill="#5B7083"/>
      <path d="M148 124 L176 142" stroke="#3B352F" stroke-width="7" stroke-linecap="round"/>
      <rect x="64" y="146" width="272" height="12" rx="3" fill="#8C6D4F"/>
      <polygon points="168,146 218,146 232,114 182,114" fill="#2E3440"/>
      <rect x="164" y="142" width="58" height="4" rx="1" fill="#4C566A"/>
      <rect x="242" y="138" width="42" height="8" rx="1" fill="#FFFFFF" stroke="#B8AFA2" stroke-width="1"/>
      <rect x="248" y="133" width="32" height="5" rx="1" fill="#FAF7F2" stroke="#B8AFA2" stroke-width="1"/>
      <rect x="88" y="128" width="16" height="18" rx="2" fill="#B45309"/>
    `),
  },
  {
    sceneId: 'conference-round-table',
    titleVi: 'Phòng họp bàn bầu dục & ghế xếp gọn',
    altVi: 'Minh họa phòng họp với bàn họp hình bầu dục và những chiếc ghế xếp xung quanh',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#EFF2F5"/>
      <rect x="0" y="158" width="400" height="62" fill="#D4D9DF"/>
      <rect x="46" y="28" width="90" height="56" rx="3" fill="#FFFFFF" stroke="#9AA5B1" stroke-width="2.5"/>
      <polyline points="58,68 76,52 94,60 118,42" fill="none" stroke="#3B82F6" stroke-width="2.5"/>
      <ellipse cx="200" cy="144" rx="108" ry="28" fill="#A07855" stroke="#7B5B3E" stroke-width="2"/>
      <g fill="#2F3E4E" stroke="#1E293B" stroke-width="1.5">
        <rect x="128" y="96" width="24" height="26" rx="4"/>
        <rect x="188" y="92" width="24" height="26" rx="4"/>
        <rect x="248" y="96" width="24" height="26" rx="4"/>
        <rect x="128" y="156" width="24" height="26" rx="4"/>
        <rect x="188" y="160" width="24" height="26" rx="4"/>
        <rect x="248" y="156" width="24" height="26" rx="4"/>
      </g>
      <rect x="186" y="136" width="28" height="14" rx="2" fill="#E2E8F0"/>
    `),
  },
  {
    sceneId: 'delivery-loading-truck',
    titleVi: 'Bốc xếp thùng hàng lên xe tải đỗ',
    altVi: 'Minh họa công nhân đang nâng thùng carton xếp lên thùng sau xe tải đỗ',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#E8EEF3"/>
      <rect x="0" y="170" width="400" height="50" fill="#9CA3AF"/>
      <rect x="34" y="54" width="166" height="96" rx="4" fill="#F8FAFC" stroke="#475569" stroke-width="3"/>
      <rect x="200" y="84" width="76" height="66" rx="6" fill="#CBD5E1" stroke="#475569" stroke-width="2.5"/>
      <rect x="220" y="96" width="40" height="26" rx="3" fill="#93C5FD"/>
      <circle cx="84" cy="158" r="18" fill="#1F2937"/><circle cx="84" cy="158" r="8" fill="#9CA3AF"/>
      <circle cx="236" cy="158" r="18" fill="#1F2937"/><circle cx="236" cy="158" r="8" fill="#9CA3AF"/>
      <rect x="52" y="108" width="38" height="36" fill="#D99B52" stroke="#8C5A2B" stroke-width="2"/>
      <rect x="94" y="114" width="36" height="30" fill="#C98A42" stroke="#8C5A2B" stroke-width="2"/>
      <circle cx="318" cy="100" r="13" fill="#334155"/>
      <rect x="306" y="116" width="24" height="36" rx="4" fill="#EA580C"/>
      <line x1="312" y1="152" x2="310" y2="174" stroke="#1E293B" stroke-width="7" stroke-linecap="round"/>
      <line x1="326" y1="152" x2="332" y2="174" stroke="#1E293B" stroke-width="7" stroke-linecap="round"/>
      <rect x="266" y="112" width="34" height="28" rx="2" fill="#D99B52" stroke="#8C5A2B" stroke-width="2"/>
    `),
  },
  {
    sceneId: 'restaurant-waiter-service',
    titleVi: 'Nhân viên phục vụ rót nước tại bàn ăn',
    altVi: 'Minh họa nhân viên phục vụ đang rót nước vào ly trên bàn ăn có thực khách',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#F7EFE5"/>
      <rect x="0" y="164" width="400" height="56" fill="#D7C4B0"/>
      <circle cx="110" cy="84" r="15" fill="#4A3F35"/>
      <path d="M88 142 C88 112 132 112 132 142 Z" fill="#6D4C41"/>
      <circle cx="288" cy="84" r="15" fill="#4A3F35"/>
      <path d="M266 142 C266 112 310 112 310 142 Z" fill="#475569"/>
      <rect x="116" y="140" width="168" height="14" rx="4" fill="#FFFFFF" stroke="#B8A99A" stroke-width="2"/>
      <rect x="192" y="154" width="16" height="28" fill="#5D4037"/>
      <polygon points="154,140 164,140 162,122 156,122" fill="#BAE6FD" stroke="#38BDF8" stroke-width="1.5"/>
      <polygon points="236,140 246,140 244,122 238,122" fill="#BAE6FD" stroke="#38BDF8" stroke-width="1.5"/>
      <circle cx="204" cy="56" r="14" fill="#1E293B"/>
      <rect x="192" y="72" width="24" height="54" rx="4" fill="#1F2937"/>
      <path d="M192 84 L168 104" stroke="#1F2937" stroke-width="6" stroke-linecap="round"/>
      <polygon points="156,96 170,104 166,116 154,108" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.5"/>
      <line x1="158" y1="112" x2="159" y2="122" stroke="#38BDF8" stroke-width="2" stroke-dasharray="3,2"/>
    `),
  },
  {
    sceneId: 'reception-mounted-monitor',
    titleVi: 'Quầy lễ tân gỗ & màn hình treo tường',
    altVi: 'Minh họa sảnh lễ tân có quầy gỗ phía trước và màn hình lớn gắn trên tường',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#F1F5F9"/>
      <rect x="0" y="158" width="400" height="62" fill="#CBD5E1"/>
      <rect x="122" y="34" width="156" height="72" rx="4" fill="#0F172A" stroke="#475569" stroke-width="4"/>
      <rect x="132" y="44" width="136" height="52" fill="#1E3A8A"/>
      <rect x="144" y="54" width="52" height="8" rx="2" fill="#93C5FD"/>
      <rect x="144" y="68" width="90" height="6" rx="2" fill="#60A5FA"/>
      <rect x="144" y="80" width="70" height="6" rx="2" fill="#3B82F6"/>
      <circle cx="200" cy="116" r="12" fill="#334155"/>
      <path d="M182 140 C182 126 218 126 218 140 Z" fill="#0F766E"/>
      <rect x="86" y="138" width="228" height="44" rx="4" fill="#9A6B43" stroke="#6F4A2B" stroke-width="2"/>
      <rect x="102" y="148" width="196" height="8" rx="2" fill="#B68356"/>
      <rect x="330" y="134" width="26" height="44" rx="3" fill="#B45309"/>
      <circle cx="343" cy="118" r="18" fill="#2E7D32"/>
    `),
  },
  {
    sceneId: 'outdoor-plaza-crosswalk',
    titleVi: 'Người đi bộ qua vạch kẻ đường phố',
    altVi: 'Minh họa người đi bộ qua vạch kẻ sọc trắng rộng giữa các tòa nhà cao tầng',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#DBEAFE"/>
      <rect x="24" y="20" width="66" height="114" fill="#94A3B8"/>
      <rect x="104" y="12" width="84" height="122" fill="#64748B"/>
      <rect x="276" y="24" width="94" height="110" fill="#788596"/>
      <rect x="0" y="134" width="400" height="86" fill="#475569"/>
      <g fill="#F8FAFC">
        <polygon points="88,154 128,154 114,202 64,202"/>
        <polygon points="154,154 194,154 188,202 140,202"/>
        <polygon points="218,154 258,154 264,202 216,202"/>
        <polygon points="282,154 322,154 342,202 292,202"/>
      </g>
      <circle cx="152" cy="114" r="10" fill="#1E293B"/>
      <rect x="145" y="125" width="14" height="28" rx="3" fill="#E11D48"/>
      <line x1="148" y1="153" x2="142" y2="174" stroke="#1E293B" stroke-width="4" stroke-linecap="round"/>
      <line x1="156" y1="153" x2="164" y2="174" stroke="#1E293B" stroke-width="4" stroke-linecap="round"/>
      <circle cx="236" cy="116" r="10" fill="#1E293B"/>
      <rect x="229" y="127" width="14" height="28" rx="3" fill="#0284C7"/>
      <line x1="232" y1="155" x2="226" y2="176" stroke="#1E293B" stroke-width="4" stroke-linecap="round"/>
      <line x1="240" y1="155" x2="246" y2="176" stroke="#1E293B" stroke-width="4" stroke-linecap="round"/>
    `),
  },
  {
    sceneId: 'ticket-counter-queue',
    titleVi: 'Hàng khách đứng chờ tại quầy bán vé',
    altVi: 'Minh họa một hàng hành khách mang hành lý đứng xếp hàng trước quầy bán vé',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#F3F4F6"/>
      <rect x="0" y="164" width="400" height="56" fill="#D1D5DB"/>
      <rect x="248" y="42" width="118" height="32" rx="4" fill="#1E3A8A"/>
      <rect x="262" y="54" width="90" height="8" rx="2" fill="#93C5FD"/>
      <rect x="234" y="114" width="142" height="54" rx="4" fill="#64748B"/>
      <circle cx="305" cy="94" r="11" fill="#334155"/>
      <circle cx="80" cy="96" r="12" fill="#334155"/>
      <rect x="70" y="110" width="20" height="44" rx="4" fill="#0F766E"/>
      <rect x="92" y="134" width="16" height="26" rx="2" fill="#475569"/>
      <circle cx="144" cy="96" r="12" fill="#334155"/>
      <rect x="134" y="110" width="20" height="44" rx="4" fill="#B45309"/>
      <circle cx="198" cy="96" r="12" fill="#334155"/>
      <rect x="188" y="110" width="20" height="44" rx="4" fill="#3B82F6"/>
      <rect x="210" y="138" width="14" height="24" rx="2" fill="#334155"/>
    `),
  },
  {
    sceneId: 'engineers-blueprints-desk',
    titleVi: 'Kỹ sư xem bản vẽ trải trên bàn',
    altVi: 'Minh họa hai kỹ sư đội mũ bảo hộ cùng xem bản vẽ lớn trải trên bàn làm việc',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#EEF2F6"/>
      <rect x="0" y="154" width="400" height="66" fill="#CBD5E1"/>
      <circle cx="136" cy="70" r="15" fill="#334155"/>
      <path d="M120 66 C120 50 152 50 152 66 Z" fill="#FACC15" stroke="#CA8A04" stroke-width="2"/>
      <path d="M112 140 C112 104 160 104 160 140 Z" fill="#2563EB"/>
      <circle cx="264" cy="70" r="15" fill="#334155"/>
      <path d="M248 66 C248 50 280 50 280 66 Z" fill="#F8FAFC" stroke="#94A3B8" stroke-width="2"/>
      <path d="M240 140 C240 104 288 104 288 140 Z" fill="#EA580C"/>
      <rect x="76" y="140" width="248" height="16" rx="3" fill="#8D6E63"/>
      <polygon points="124,140 276,140 292,118 140,118" fill="#EFF6FF" stroke="#3B82F6" stroke-width="2"/>
      <line x1="156" y1="126" x2="262" y2="126" stroke="#2563EB" stroke-width="1.5"/>
      <line x1="150" y1="133" x2="254" y2="133" stroke="#60A5FA" stroke-width="1.5"/>
    `),
  },
  {
    sceneId: 'cleared-meeting-table',
    titleVi: 'Bàn họp sạch sẽ với tách đã dọn lên khay',
    altVi: 'Minh họa bàn phòng họp gọn gàng, trống trải sau khi các tách cà phê đã được dọn',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#F5F3EE"/>
      <rect x="0" y="156" width="400" height="64" fill="#DCD6CA"/>
      <rect x="52" y="118" width="224" height="14" rx="4" fill="#8C6747"/>
      <rect x="78" y="132" width="12" height="44" fill="#6B4C35"/>
      <rect x="238" y="132" width="12" height="44" fill="#6B4C35"/>
      <g fill="#44403C">
        <rect x="92" y="88" width="28" height="30" rx="4"/>
        <rect x="148" y="88" width="28" height="30" rx="4"/>
        <rect x="204" y="88" width="28" height="30" rx="4"/>
      </g>
      <rect x="304" y="106" width="66" height="58" rx="4" fill="#94A3B8" stroke="#475569" stroke-width="2"/>
      <rect x="312" y="96" width="50" height="8" rx="2" fill="#E2E8F0"/>
      <rect x="318" y="84" width="14" height="12" rx="2" fill="#FFFFFF" stroke="#64748B" stroke-width="1.5"/>
      <rect x="338" y="84" width="14" height="12" rx="2" fill="#FFFFFF" stroke="#64748B" stroke-width="1.5"/>
      <circle cx="316" cy="170" r="6" fill="#1E293B"/><circle cx="358" cy="170" r="6" fill="#1E293B"/>
    `),
  },
  {
    sceneId: 'technician-electrical-panel',
    titleVi: 'Kỹ thuật viên kiểm tra tủ điện mở',
    altVi: 'Minh họa kỹ thuật viên đứng kiểm tra hệ thống dây cáp bên trong tủ điện đang mở',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#ECEFF1"/>
      <rect x="0" y="166" width="400" height="54" fill="#CFD8DC"/>
      <rect x="196" y="44" width="110" height="106" rx="4" fill="#64748B" stroke="#334155" stroke-width="3"/>
      <rect x="210" y="56" width="82" height="82" fill="#1E293B"/>
      <path d="M224 68 C224 96 244 96 244 128" stroke="#EF4444" stroke-width="3" fill="none"/>
      <path d="M244 68 C244 96 264 96 264 128" stroke="#3B82F6" stroke-width="3" fill="none"/>
      <path d="M266 68 C266 98 278 98 278 128" stroke="#FACC15" stroke-width="3" fill="none"/>
      <rect x="306" y="44" width="38" height="106" fill="#94A3B8" stroke="#475569" stroke-width="2"/>
      <circle cx="136" cy="74" r="14" fill="#334155"/>
      <rect x="120" y="90" width="32" height="48" rx="5" fill="#0284C7"/>
      <path d="M148 102 L198 102" stroke="#0284C7" stroke-width="8" stroke-linecap="round"/>
      <rect x="112" y="114" width="16" height="22" rx="2" fill="#FACC15" stroke="#854D0E" stroke-width="1.5"/>
      <line x1="128" y1="138" x2="124" y2="174" stroke="#1E293B" stroke-width="8" stroke-linecap="round"/>
      <line x1="144" y1="138" x2="148" y2="174" stroke="#1E293B" stroke-width="8" stroke-linecap="round"/>
    `),
  },
  {
    sceneId: 'brochures-glass-display',
    titleVi: 'Thùng tờ rơi xếp cạnh tủ kính trưng bày',
    altVi: 'Minh họa những thùng tờ rơi được xếp gọn gàng bên cạnh một tủ kính trưng bày',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#F4F5F7"/>
      <rect x="0" y="164" width="400" height="56" fill="#DCE1E8"/>
      <rect x="184" y="42" width="164" height="122" rx="4" fill="#E0F2FE" stroke="#64748B" stroke-width="3.5"/>
      <line x1="184" y1="84" x2="348" y2="84" stroke="#94A3B8" stroke-width="2"/>
      <line x1="184" y1="124" x2="348" y2="124" stroke="#94A3B8" stroke-width="2"/>
      <line x1="202" y1="54" x2="236" y2="78" stroke="#FFFFFF" stroke-width="3" opacity="0.7"/>
      <rect x="208" y="64" width="32" height="18" rx="2" fill="#94A3B8"/>
      <rect x="278" y="100" width="42" height="22" rx="2" fill="#475569"/>
      <rect x="58" y="128" width="52" height="36" fill="#D99B52" stroke="#8C5A2B" stroke-width="2"/>
      <rect x="114" y="128" width="52" height="36" fill="#C98A42" stroke="#8C5A2B" stroke-width="2"/>
      <rect x="84" y="92" width="52" height="36" fill="#E3AD6B" stroke="#8C5A2B" stroke-width="2"/>
      <rect x="92" y="84" width="36" height="8" rx="1" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1"/>
    `),
  },
  {
    sceneId: 'library-bookshelves',
    titleVi: 'Giá sách thư viện & bàn đọc yên tĩnh',
    altVi: 'Minh họa giá sách thư viện xếp thẳng hàng và bàn đọc sách',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#F6F2EA"/>
      <rect x="0" y="164" width="400" height="56" fill="#DFD7C8"/>
      <rect x="44" y="34" width="130" height="130" fill="#8C6239" stroke="#5C3D20" stroke-width="3"/>
      <rect x="54" y="46" width="110" height="34" fill="#4A3320"/>
      <rect x="54" y="90" width="110" height="34" fill="#4A3320"/>
      <rect x="58" y="52" width="12" height="28" fill="#DC2626"/>
      <rect x="72" y="50" width="14" height="30" fill="#2563EB"/>
      <rect x="88" y="54" width="12" height="26" fill="#16A34A"/>
      <rect x="104" y="52" width="14" height="28" fill="#D97706"/>
      <rect x="58" y="96" width="16" height="28" fill="#7C3AED"/>
      <rect x="78" y="98" width="14" height="26" fill="#0D9488"/>
      <rect x="210" y="128" width="146" height="14" rx="3" fill="#9A714C"/>
      <rect x="228" y="142" width="10" height="30" fill="#6B4C35"/>
      <rect x="328" y="142" width="10" height="30" fill="#6B4C35"/>
      <rect x="252" y="114" width="48" height="14" rx="2" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.5"/>
    `),
  },
  {
    sceneId: 'cafe-counter-barista',
    titleVi: 'Quầy pha chế cà phê gọn gàng',
    altVi: 'Minh họa quầy pha chế đồ uống với máy pha cà phê và hàng cốc giấy',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#FAF5EE"/>
      <rect x="0" y="162" width="400" height="58" fill="#D6C7B2"/>
      <rect x="110" y="28" width="180" height="44" rx="4" fill="#292524"/>
      <rect x="128" y="44" width="144" height="8" rx="2" fill="#D6D3D1"/>
      <rect x="82" y="122" width="236" height="44" rx="4" fill="#785130" stroke="#57381E" stroke-width="2"/>
      <rect x="116" y="90" width="54" height="32" rx="4" fill="#475569"/>
      <rect x="228" y="100" width="14" height="22" rx="2" fill="#FFFFFF" stroke="#9CA3AF" stroke-width="1.5"/>
      <rect x="248" y="100" width="14" height="22" rx="2" fill="#FFFFFF" stroke="#9CA3AF" stroke-width="1.5"/>
    `),
  },
  {
    sceneId: 'warehouse-shelves-cart',
    titleVi: 'Kệ kho hàng & xe đẩy hàng',
    altVi: 'Minh họa lối đi trong kho với kệ hàng cao và xe đẩy chở thùng hàng',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#E9EDF2"/>
      <rect x="0" y="166" width="400" height="54" fill="#B8C2CC"/>
      <rect x="34" y="26" width="128" height="140" fill="none" stroke="#475569" stroke-width="4"/>
      <line x1="34" y1="74" x2="162" y2="74" stroke="#475569" stroke-width="4"/>
      <line x1="34" y1="120" x2="162" y2="120" stroke="#475569" stroke-width="4"/>
      <rect x="46" y="44" width="44" height="28" fill="#D99B52"/>
      <rect x="98" y="44" width="44" height="28" fill="#C98A42"/>
      <rect x="46" y="90" width="52" height="28" fill="#C98A42"/>
      <rect x="216" y="128" width="120" height="10" rx="2" fill="#334155"/>
      <path d="M330 88 L330 138" stroke="#334155" stroke-width="5" stroke-linecap="round"/>
      <circle cx="234" cy="148" r="12" fill="#1F2937"/>
      <circle cx="318" cy="148" r="12" fill="#1F2937"/>
      <rect x="228" y="96" width="48" height="32" fill="#E3AD6B" stroke="#8C5A2B" stroke-width="2"/>
    `),
  },
  {
    sceneId: 'train-platform-commuters',
    titleVi: 'Sân ga & đoàn tàu dừng đỗ',
    altVi: 'Minh họa sân ga đường sắt với hành khách chờ và toa tàu dừng bên cạnh',
    svgDataUri: encodeSvgScene(`
      <rect width="400" height="220" fill="#E2E8F0"/>
      <rect x="0" y="152" width="400" height="68" fill="#94A3B8"/>
      <line x1="0" y1="164" x2="400" y2="164" stroke="#FACC15" stroke-width="5"/>
      <rect x="28" y="54" width="224" height="86" rx="12" fill="#F8FAFC" stroke="#334155" stroke-width="3"/>
      <rect x="28" y="106" width="224" height="16" fill="#2563EB"/>
      <rect x="52" y="70" width="44" height="28" rx="4" fill="#93C5FD"/>
      <rect x="112" y="70" width="44" height="28" rx="4" fill="#93C5FD"/>
      <rect x="172" y="70" width="44" height="28" rx="4" fill="#93C5FD"/>
      <circle cx="312" cy="108" r="12" fill="#1E293B"/>
      <rect x="302" y="122" width="20" height="38" rx="4" fill="#0F766E"/>
      <rect x="326" y="140" width="14" height="22" rx="2" fill="#475569"/>
    `),
  },
];

export const TOEIC_PART1_SCENES: readonly ToeicPart1Scene[] = SCENE_LIST;

const SCENE_BY_ID = new Map<string, ToeicPart1Scene>(
  SCENE_LIST.map((scene) => [scene.sceneId, scene])
);

export const PART1_QUESTION_SCENE_MAP: Record<string, string> = {
  'tdrill-p1-01': 'office-laptop-docs',
  'tb1-p1-01': 'office-laptop-docs',
  'tb1-p1-02': 'conference-round-table',
  'tb1-p1-03': 'delivery-loading-truck',
  'tb1-p1-04': 'restaurant-waiter-service',
  'tb1-p1-05': 'reception-mounted-monitor',
  'tb1-p1-06': 'outdoor-plaza-crosswalk',
  'tm1-p1-1': 'ticket-counter-queue',
  'tm1-p1-2': 'conference-round-table',
  'mt1-p1-1': 'engineers-blueprints-desk',
  'mt1-p1-2': 'cleared-meeting-table',
  'mt2-p1-1': 'technician-electrical-panel',
  'mt2-p1-2': 'brochures-glass-display',
  'cp1-p1-1': 'office-laptop-docs',
  'cp1-p1-2': 'conference-round-table',
  'cp1-p1-3': 'delivery-loading-truck',
};

export function resolveToeicPart1Scene(questionId: string, audioText?: string): ToeicPart1Scene {
  const mappedId = PART1_QUESTION_SCENE_MAP[questionId];
  if (mappedId && SCENE_BY_ID.has(mappedId)) {
    return SCENE_BY_ID.get(mappedId)!;
  }
  const text = (audioText || '').toLowerCase();
  if (/laptop|typing|document/.test(text)) return SCENE_BY_ID.get('office-laptop-docs')!;
  if (/truck|loading|cardboard/.test(text)) return SCENE_BY_ID.get('delivery-loading-truck')!;
  if (/waiter|pouring|glasses/.test(text)) return SCENE_BY_ID.get('restaurant-waiter-service')!;
  if (/monitor|reception/.test(text)) return SCENE_BY_ID.get('reception-mounted-monitor')!;
  if (/pedestrian|crosswalk/.test(text)) return SCENE_BY_ID.get('outdoor-plaza-crosswalk')!;
  if (/ticket|passenger/.test(text)) return SCENE_BY_ID.get('ticket-counter-queue')!;
  if (/blueprint|engineer/.test(text)) return SCENE_BY_ID.get('engineers-blueprints-desk')!;
  if (/coffee|cleared/.test(text)) return SCENE_BY_ID.get('cleared-meeting-table')!;
  if (/electrical|panel|cables/.test(text)) return SCENE_BY_ID.get('technician-electrical-panel')!;
  if (/brochure|display case/.test(text)) return SCENE_BY_ID.get('brochures-glass-display')!;
  if (/chair|table/.test(text)) return SCENE_BY_ID.get('conference-round-table')!;
  return SCENE_BY_ID.get('library-bookshelves')!;
}
