/**
 * Mock data for the Comic/Manga Reader.
 * Structured cleanly so it can be swapped with Supabase SDK (@supabase/supabase-js) queries later.
 */

const svgToDataUrl = (svg) =>
  `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg.trim())}`;

const createCoverSvg = () =>
  svgToDataUrl(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0%" stop-color="#F6EDE4"/>
        <stop offset="55%" stop-color="#E8D8C8"/>
        <stop offset="100%" stop-color="#C8D6CE"/>
      </linearGradient>
      <linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#8FA89B"/>
        <stop offset="100%" stop-color="#6E877B"/>
      </linearGradient>
      <linearGradient id="hill2" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#D98B70"/>
        <stop offset="100%" stop-color="#B9684C"/>
      </linearGradient>
      <radialGradient id="sun" cx="0.72" cy="0.24" r="0.32">
        <stop offset="0%" stop-color="#FFF9F2" stop-opacity="0.95"/>
        <stop offset="45%" stop-color="#F3C5A2" stop-opacity="0.5"/>
        <stop offset="100%" stop-color="#F3C5A2" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <rect width="600" height="800" fill="url(#sky)"/>
    <rect width="600" height="800" fill="url(#sun)"/>

    <!-- Soft clouds -->
    <ellipse cx="160" cy="180" rx="110" ry="28" fill="#FFFFFF" fill-opacity="0.55"/>
    <ellipse cx="430" cy="140" rx="90" ry="22" fill="#FFFFFF" fill-opacity="0.45"/>

    <!-- Distant mountains -->
    <path d="M0 470 Q140 390 290 450 T600 430 L600 800 L0 800 Z" fill="#C2CEC7" fill-opacity="0.65"/>
    <path d="M0 530 Q180 460 360 520 T600 495 L600 800 L0 800 Z" fill="url(#hill1)" fill-opacity="0.85"/>
    <path d="M0 630 Q210 565 420 620 T600 595 L600 800 L0 800 Z" fill="url(#hill2)" fill-opacity="0.9"/>

    <!-- Winding path -->
    <path d="M275 800 Q290 700 320 640 T355 545" fill="none" stroke="#F6EDE4" stroke-width="18" stroke-linecap="round" stroke-opacity="0.7"/>

    <!-- Two small traveler silhouettes -->
    <g transform="translate(292, 575)">
      <circle cx="0" cy="0" r="9" fill="#2D2A26"/>
      <path d="M-9 12 Q0 8 9 12 L12 42 L-12 42 Z" fill="#2D2A26"/>
      <circle cx="28" cy="5" r="8" fill="#4A443E"/>
      <path d="M20 16 Q28 12 36 16 L38 42 L18 42 Z" fill="#4A443E"/>
    </g>

    <!-- Editorial typography on cover -->
    <text x="48" y="88" font-family="'Be Vietnam Pro', sans-serif" font-size="15" font-weight="600" letter-spacing="3" fill="#6E6A63">CHƯƠNG 01 · BẢN THỬ NGHIỆM</text>
    <text x="48" y="148" font-family="'Be Vietnam Pro', sans-serif" font-size="44" font-weight="700" fill="#2D2A26">Hành Trình</text>
    <text x="48" y="200" font-family="'Be Vietnam Pro', sans-serif" font-size="44" font-weight="700" fill="#D17A5C">Đầu Tiên</text>
    <text x="48" y="242" font-family="'Be Vietnam Pro', sans-serif" font-size="17" font-weight="400" fill="#6E6A63">Khi nét vẽ truyền thống gặp gỡ trí tuệ nhân tạo</text>

    <rect x="48" y="732" width="110" height="28" rx="14" fill="#FFFFFF" fill-opacity="0.85"/>
    <text x="103" y="751" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-size="12" font-weight="600" fill="#2D2A26">COMICS AI</text>
  </svg>
  `);

const PAGE_THEMES = [
  {
    bg1: '#F7EFE7',
    bg2: '#E4EDE8',
    accent: '#D17A5C',
    sage: '#7C9488',
    dialogue1: 'Chào cậu! Sáng nay trời đẹp quá.',
    dialogue2: 'Chúng ta bắt đầu chuyến đi chứ?',
    sceneLabel: 'Khởi hành từ thung lũng sương',
  },
  {
    bg1: '#EEF2EF',
    bg2: '#F6E8DE',
    accent: '#C97A5F',
    sage: '#6F8B7E',
    dialogue1: 'Con đường phía trước dẫn tới thư viện cổ.',
    dialogue2: 'Nghe nói nơi đó lưu giữ mọi bản thảo.',
    sceneLabel: 'Băng qua cây cầu đá cũ',
  },
  {
    bg1: '#F5EDE4',
    bg2: '#E8E3DC',
    accent: '#D17A5C',
    sage: '#7C9488',
    dialogue1: 'Nhìn kìa, cánh cổng đang dần hiện ra!',
    dialogue2: 'Ánh sáng này thật kỳ lạ...',
    sceneLabel: 'Cánh cổng giữa rừng thông',
  },
  {
    bg1: '#E9EFEA',
    bg2: '#F2E7DF',
    accent: '#B96A4F',
    sage: '#6D8579',
    dialogue1: 'Mỗi bức tranh ở đây đều biết kể chuyện.',
    dialogue2: 'Hãy xem kỹ từng khung hình nhé.',
    sceneLabel: 'Bên trong đại sảnh ánh sáng',
  },
  {
    bg1: '#F6EAE2',
    bg2: '#E3EBE7',
    accent: '#D17A5C',
    sage: '#7C9488',
    dialogue1: 'Đây là bản phác thảo đầu tiên của thế giới này.',
    dialogue2: 'Mọi nét bút đều bắt đầu từ một ý tưởng nhỏ.',
    sceneLabel: 'Cuốn sổ tay bí mật',
  },
  {
    bg1: '#ECEEEB',
    bg2: '#F4E5DA',
    accent: '#C77255',
    sage: '#738B7F',
    dialogue1: 'Cậu có nghe thấy tiếng gió thổi qua trang giấy?',
    dialogue2: 'Như thể câu chuyện đang tự viết tiếp.',
    sceneLabel: 'Khoảnh khắc giao thoa',
  },
  {
    bg1: '#F4EBE3',
    bg2: '#DFEAE4',
    accent: '#D17A5C',
    sage: '#7C9488',
    dialogue1: 'Hoàng hôn xuống nhanh quá.',
    dialogue2: 'Nhưng hành trình mới chỉ thực sự bắt đầu.',
    sceneLabel: 'Ánh chiều trên đồi gió',
  },
  {
    bg1: '#EBF0EC',
    bg2: '#F7EDE5',
    accent: '#D17A5C',
    sage: '#7C9488',
    dialogue1: 'Hẹn gặp lại ở chương tiếp theo.',
    dialogue2: 'Cảm ơn vì đã đồng hành!',
    sceneLabel: 'Lời kết chương 01',
  },
];

const createComicPageSvg = (pageNumber) => {
  const theme = PAGE_THEMES[(pageNumber - 1) % PAGE_THEMES.length];
  return svgToDataUrl(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
    <defs>
      <linearGradient id="pbg-${pageNumber}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${theme.bg1}"/>
        <stop offset="100%" stop-color="${theme.bg2}"/>
      </linearGradient>
      <linearGradient id="panelA-${pageNumber}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFFDFB"/>
        <stop offset="100%" stop-color="${theme.bg1}"/>
      </linearGradient>
      <linearGradient id="panelB-${pageNumber}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${theme.bg2}"/>
        <stop offset="100%" stop-color="#FFFFFF"/>
      </linearGradient>
    </defs>

    <!-- Crisp paper base -->
    <rect width="600" height="800" fill="#FFFFFF"/>

    <!-- Top wide panel (soft rounded, hairline border) -->
    <rect x="34" y="34" width="532" height="225" rx="16" fill="url(#pbg-${pageNumber})" stroke="#EAE6DF" stroke-width="1.5"/>
    <circle cx="480" cy="110" r="46" fill="#FFFFFF" fill-opacity="0.55"/>
    <path d="M34 210 Q180 155 340 195 T566 175 L566 243 Q566 259 550 259 L50 259 Q34 259 34 243 Z" fill="${theme.sage}" fill-opacity="0.38"/>
    <path d="M34 232 Q220 190 410 225 T566 210 L566 243 Q566 259 550 259 L50 259 Q34 259 34 243 Z" fill="${theme.accent}" fill-opacity="0.28"/>

    <!-- Speech bubble 1 -->
    <rect x="58" y="56" width="278" height="46" rx="23" fill="#FFFFFF" stroke="#EAE6DF" stroke-width="1.2"/>
    <text x="197" y="84" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-size="13" font-weight="500" fill="#2D2A26">${theme.dialogue1}</text>

    <!-- Middle 2-column panels -->
    <rect x="34" y="275" width="258" height="225" rx="16" fill="url(#panelA-${pageNumber})" stroke="#EAE6DF" stroke-width="1.5"/>
    <circle cx="163" cy="390" r="54" fill="${theme.accent}" fill-opacity="0.16"/>
    <circle cx="163" cy="378" r="22" fill="#2D2A26" fill-opacity="0.78"/>
    <path d="M128 450 Q163 415 198 450 L205 498 L121 498 Z" fill="#2D2A26" fill-opacity="0.78"/>

    <rect x="308" y="275" width="258" height="225" rx="16" fill="url(#panelB-${pageNumber})" stroke="#EAE6DF" stroke-width="1.5"/>
    <circle cx="437" cy="382" r="52" fill="${theme.sage}" fill-opacity="0.2"/>
    <circle cx="437" cy="374" r="20" fill="#504A44" fill-opacity="0.82"/>
    <path d="M404 446 Q437 412 470 446 L476 498 L398 498 Z" fill="#504A44" fill-opacity="0.82"/>

    <!-- Speech bubble 2 -->
    <rect x="326" y="294" width="222" height="44" rx="22" fill="#FFFFFF" stroke="#EAE6DF" stroke-width="1.2"/>
    <text x="437" y="321" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-size="12" font-weight="500" fill="#2D2A26">${theme.dialogue2}</text>

    <!-- Bottom wide atmospheric panel -->
    <rect x="34" y="516" width="532" height="225" rx="16" fill="url(#pbg-${pageNumber})" stroke="#EAE6DF" stroke-width="1.5"/>
    <path d="M34 670 Q190 615 350 660 T566 640 L566 725 Q566 741 550 741 L50 741 Q34 741 34 725 Z" fill="${theme.sage}" fill-opacity="0.34"/>
    <rect x="56" y="540" width="248" height="32" rx="16" fill="#FFFFFF" fill-opacity="0.88"/>
    <text x="180" y="560" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-size="12" font-weight="600" fill="#6E6A63">${theme.sceneLabel}</text>

    <!-- Subtle page footer -->
    <text x="300" y="776" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-size="12" font-weight="500" fill="#9A948C">Trang ${pageNumber}</text>
  </svg>
  `);
};

const createBeforeSketchSvg = () =>
  svgToDataUrl(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 260" width="420" height="260">
    <rect width="420" height="260" fill="#FAF8F5"/>
    <rect x="16" y="16" width="184" height="106" rx="10" fill="#FFFFFF" stroke="#D5CFC5" stroke-width="1.2" stroke-dasharray="5 3"/>
    <rect x="220" y="16" width="184" height="106" rx="10" fill="#FFFFFF" stroke="#D5CFC5" stroke-width="1.2" stroke-dasharray="5 3"/>
    <rect x="16" y="136" width="388" height="108" rx="10" fill="#FFFFFF" stroke="#D5CFC5" stroke-width="1.2" stroke-dasharray="5 3"/>

    <!-- Sketch figures -->
    <circle cx="88" cy="68" r="16" fill="none" stroke="#8C857B" stroke-width="1.5"/>
    <path d="M64 114 Q88 86 112 114" fill="none" stroke="#8C857B" stroke-width="1.5"/>
    <ellipse cx="145" cy="44" rx="40" ry="16" fill="none" stroke="#ACA59B" stroke-width="1.2"/>
    <text x="145" y="48" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-size="10" fill="#6E6A63">Thoại thô...</text>

    <circle cx="312" cy="70" r="15" fill="none" stroke="#8C857B" stroke-width="1.5"/>
    <path d="M290 114 Q312 88 334 114" fill="none" stroke="#8C857B" stroke-width="1.5"/>

    <path d="M36 218 Q140 175 240 208 T384 190" fill="none" stroke="#B7B0A6" stroke-width="1.5"/>
    <text x="210" y="182" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-size="11" fill="#8C857B">Bố cục phác thảo chì &amp; khung thoại</text>
  </svg>
  `);

const createAfterRenderSvg = () =>
  svgToDataUrl(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 260" width="420" height="260">
    <defs>
      <linearGradient id="afterBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F7EDE4"/>
        <stop offset="100%" stop-color="#DFEAE4"/>
      </linearGradient>
    </defs>
    <rect width="420" height="260" fill="#FFFFFF"/>
    <rect x="16" y="16" width="184" height="106" rx="10" fill="url(#afterBg)" stroke="#EAE6DF" stroke-width="1.2"/>
    <rect x="220" y="16" width="184" height="106" rx="10" fill="#F3EAE2" stroke="#EAE6DF" stroke-width="1.2"/>
    <rect x="16" y="136" width="388" height="108" rx="10" fill="url(#afterBg)" stroke="#EAE6DF" stroke-width="1.2"/>

    <!-- Colored characters & scenery -->
    <circle cx="88" cy="68" r="16" fill="#2D2A26"/>
    <path d="M64 114 Q88 86 112 114 L116 122 L60 122 Z" fill="#D17A5C"/>
    <rect x="108" y="28" width="80" height="28" rx="14" fill="#FFFFFF"/>
    <text x="148" y="46" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-size="10" font-weight="600" fill="#2D2A26">Chào cậu!</text>

    <circle cx="312" cy="70" r="15" fill="#4B4640"/>
    <path d="M290 114 Q312 88 334 114 L338 122 L286 122 Z" fill="#7C9488"/>

    <path d="M16 210 Q140 165 260 202 T404 185 L404 234 Q404 244 394 244 L26 244 Q16 244 16 234 Z" fill="#7C9488" fill-opacity="0.45"/>
    <rect x="34" y="152" width="174" height="26" rx="13" fill="#FFFFFF" fill-opacity="0.9"/>
    <text x="121" y="169" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-size="10" font-weight="600" fill="#2D2A26">Hoàn thiện ánh sáng &amp; màu sắc</text>
  </svg>
  `);

export const comicData = {
  slug: 'hanh-trinh-dau-tien',
  title: 'Hành Trình Đầu Tiên',
  author: 'ComicsAI Studio',
  tag: 'Truyện ngắn · 8 trang',
  description:
    'Một câu chuyện nhẹ nhàng về hai người bạn trẻ bước vào thư viện cổ giữa thung lũng sương, nơi từng trang giấy lưu giữ ký ức và ánh sáng của những bản phác thảo đầu tiên.',
  coverUrl: createCoverSvg(),
  totalPages: 8,
  chapters: [
    { id: 'chuong-1', label: 'Chương 1: Thung lũng sương', startPage: 1 },
    { id: 'chuong-2', label: 'Chương 1 (tiếp): Thư viện cổ', startPage: 5 },
  ],
  nextEpisodeNote: 'Tập tiếp theo đang được thực hiện...',
};

export const comicPages = Array.from({ length: comicData.totalPages }, (_, index) => {
  const pageNumber = index + 1;
  return {
    page_number: pageNumber,
    chapter_id: pageNumber <= 4 ? 'chuong-1' : 'chuong-2',
    image_url: createComicPageSvg(pageNumber),
    alt: `${comicData.title} - Trang ${pageNumber}`,
  };
});

export const aiProcessData = {
  heading: 'Quá trình sáng tác cùng AI',
  subheading:
    'Tổng quan quy trình kết hợp giữa tư duy kể chuyện của tác giả và các công cụ AI hiện đại để hoàn thiện bộ truyện 8 trang.',
  tools: [
    {
      id: 'script',
      role: 'Kịch bản & Lời thoại',
      name: 'ChatGPT / Claude',
      description: 'Xây dựng nhịp truyện 8 trang, tinh chỉnh lời thoại tự nhiên bằng tiếng Việt.',
      accent: 'terracotta',
    },
    {
      id: 'art',
      role: 'Tạo hình & Khung tranh',
      name: 'Midjourney / Flux',
      description: 'Thiết kế nhân vật đồng nhất, bối cảnh màu nước dịu mắt và ánh sáng ấm.',
      accent: 'sage',
    },
    {
      id: 'post',
      role: 'Hậu kỳ & Làm nét',
      name: 'Magnific AI / Upscaler',
      description: 'Nâng cấp độ phân giải, cân bằng sắc độ giấy và khử nhiễu khung hình.',
      accent: 'terracotta',
    },
    {
      id: 'web',
      role: 'Lập trình Web & Backend',
      name: 'React + Tailwind + Supabase',
      description: 'Xây dựng trình đọc truyện hai chế độ Sách / Cuộn dọc mượt mà trên mọi thiết bị.',
      accent: 'sage',
    },
  ],
  workflowSteps: [
    {
      step: 1,
      title: 'Ý tưởng',
      detail: 'Chốt chủ đề, phong cách màu kem ấm và cấu trúc 8 trang.',
    },
    {
      step: 2,
      title: 'Kịch bản',
      detail: 'Phân cảnh từng khung tranh (storyboard) và lời thoại ngắn gọn.',
    },
    {
      step: 3,
      title: 'Tạo ảnh',
      detail: 'Sinh ảnh theo seed nhân vật, chọn lọc và chỉnh sửa hậu kỳ.',
    },
    {
      step: 4,
      title: 'Dàn trang & Web',
      detail: 'Chèn bóng thoại chuẩn font Việt và xuất bản lên trình đọc web.',
    },
  ],
  beforeAfter: {
    title: 'So sánh Trước / Sau (Before / After)',
    beforeLabel: 'Bản phác thảo & Prompt thô',
    afterLabel: 'Hoàn thiện màu sắc & Hậu kỳ',
    beforeImageUrl: createBeforeSketchSvg(),
    afterImageUrl: createAfterRenderSvg(),
    promptQuote:
      '“Soft editorial watercolor manga style, two young travelers standing before a misty valley library, warm pastel terracotta and sage green palette, clean composition, gentle morning sunlight, --ar 3:4”',
  },
  humanInTheLoop: {
    title: 'Dấu ấn con người (Human-in-the-loop)',
    points: [
      'Biên tập trực tiếp nhịp kể, cắt cúp lại khung hình để giữ cảm xúc liền mạch qua từng lần lật trang.',
      'Viết lại toàn bộ lời thoại tiếng Việt tự nhiên, căn chỉnh vị trí bóng thoại để không che mất biểu cảm nhân vật.',
      'Kiểm duyệt ánh sáng, bảng màu đồng bộ giữa cả 8 trang trước khi đưa lên giao diện web.',
    ],
  },
};
