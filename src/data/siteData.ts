import { BlogPost, PhotoItem, ProductItem, SocialLink, VideoItem } from '../types';

export const PROFILE_INFO = {
  brand: 'CurveCode',
  ownerName: 'CurveCode',
  role: 'Kỹ sư phần mềm · Tác giả độc lập',
  headline: 'Xây công cụ nhỏ gọn, viết về máy tính và giữ lại vài lát cắt đời thường.',
  bio: 'Tôi là CurveCode — người thích giải mã cách hệ thống máy tính vận hành từ tầng thấp, tự tay build những sản phẩm web tối giản, nấu một nồi phở chỉn chu cuối tuần và chụp ảnh đường phố bằng điện thoại.',
  location: 'Việt Nam',
  repoUrl: 'https://github.com/curvecode/curvecode.github.io',
  heroImage: '/src/assets/images/hero_workspace_editorial_1796958401629.jpg',
};

export const SOCIAL_LINKS: SocialLink[] = [
  {
    name: 'GitHub',
    handle: '@curvecode',
    url: 'https://github.com/curvecode',
    platform: 'github',
  },
  {
    name: 'YouTube',
    handle: 'CurveCode Channel',
    url: 'https://youtube.com/@curvecode',
    platform: 'youtube',
  },
  {
    name: 'Facebook',
    handle: 'CurveCode Notes',
    url: 'https://facebook.com/curvecode',
    platform: 'facebook',
  },
  {
    name: 'Email',
    handle: 'curvecode@gmail.com',
    url: 'mailto:curvecode@gmail.com',
    platform: 'email',
  },
];

export const PRODUCTS: ProductItem[] = [
  {
    id: 'devpulse-monitor',
    name: 'DevPulse CLI',
    tagline: 'Theo dõi tài nguyên máy chủ & log build gọn nhẹ ngay trên terminal.',
    description:
      'Một công cụ CLI viết bằng Rust và TypeScript giúp quan sát CPU, RAM, I/O đĩa và luồng log CI/CD theo thời gian thực mà không cần cài đặt agent cồng kềnh.',
    category: 'devtools',
    categoryLabel: 'Công cụ Dev',
    year: '2026',
    stack: ['TypeScript', 'Rust', 'WebSocket'],
    imageUrl: '/src/assets/images/product_terminal_preview_1796958404834.jpg',
    visualType: 'image',
    repoUrl: 'https://github.com/curvecode',
    demoUrl: 'https://curvecode.github.io',
    highlights: [
      'Dung lượng binary chỉ 4.2 MB, tiêu tốn dưới 15 MB RAM khi chạy nền.',
      'Hỗ trợ xuất báo cáo hiệu năng sang JSON hoặc Markdown để đính kèm PR.',
      'Chạy trực tiếp qua SSH mà không cần mở thêm cổng tường lửa.',
    ],
  },
  {
    id: 'markpress-static',
    name: 'MarkPress Kit',
    tagline: 'Bộ khung chuyển đổi blog Jekyll sang Astro + React chạy trên GitHub Pages.',
    description:
      'Giải pháp thay thế luồng build Ruby/Jekyll cũ bằng hệ sinh thái Vite hiện đại: giữ nguyên các bài viết Markdown sẵn có, thêm hỗ trợ TOC tự động, nhúng YouTube lazy-load và tối ưu ảnh WebP.',
    category: 'web',
    categoryLabel: 'Web & Blog',
    year: '2026',
    stack: ['Astro', 'React', 'Tailwind CSS'],
    visualType: 'architecture',
    repoUrl: 'https://github.com/curvecode/curvecode.github.io',
    highlights: [
      'Tương thích 100% YAML frontmatter của Jekyll để di trú không mất URL cũ.',
      'Thời gian build trung bình 1.8 giây cho 100 bài viết Markdown.',
      'Tích hợp sẵn GitHub Actions deploy thẳng vào nhánh gh-pages.',
    ],
  },
  {
    id: 'vikey-bench',
    name: 'ViKey TypeBench',
    tagline: 'Đo độ trễ gõ phím cơ & bộ gõ tiếng Việt ngay trên trình duyệt.',
    description:
      'Ứng dụng web thuần client-side giúp người dùng kiểm tra rollover phím, độ trễ debounce của switch và đo tốc độ gõ đoạn văn tiếng Việt có dấu.',
    category: 'utility',
    categoryLabel: 'Tiện ích',
    year: '2025',
    stack: ['React', 'Web Audio API', 'Canvas'],
    visualType: 'keyboard',
    repoUrl: 'https://github.com/curvecode',
    highlights: [
      'Phân tích chính xác thời gian nhấn-nhả từng phím theo đơn vị mili-giây.',
      'Không gửi dữ liệu gõ phím ra ngoài, hoạt động hoàn toàn offline.',
      'Xuất biểu đồ phân bố tốc độ WPM theo từng đoạn văn bản.',
    ],
  },
  {
    id: 'snap-exif-cleaner',
    name: 'SnapEXIF Strip',
    tagline: 'Xem thông số ống kính & xoá toạ độ GPS trước khi đăng ảnh điện thoại.',
    description:
      'Tiện ích nhỏ chạy trực tiếp trong trình duyệt để trích xuất thông số tiêu cự, khẩu độ, ISO làm chú thích cho blog nhiếp ảnh, đồng thời xoá sạch toạ độ GPS nhạy cảm trước khi tải lên GitHub.',
    category: 'utility',
    categoryLabel: 'Tiện ích',
    year: '2025',
    stack: ['TypeScript', 'EXIF Parser', 'Canvas API'],
    visualType: 'camera',
    repoUrl: 'https://github.com/curvecode',
    highlights: [
      'Xử lý hàng loạt ảnh JPEG/HEIC ngay trên máy cá nhân với tốc độ tức thì.',
      'Tự động tạo đoạn Markdown kèm chú thích EXIF gọn đẹp.',
      'Nén ảnh sang WebP giữ nguyên dải màu phục vụ blog tĩnh.',
    ],
  },
];

export const INITIAL_BLOG_POSTS: BlogPost[] = [
  {
    id: 'http3-quic-latency',
    slug: 'tai-sao-http3-chuyen-tu-tcp-sang-quic',
    title: 'Tại sao HTTP/3 chuyển từ TCP sang QUIC? Hiểu bản chất độ trễ mạng',
    excerpt:
      'Phân tích vấn đề Head-of-Line Blocking trên TCP, cách QUIC tận dụng UDP để bắt tay chỉ trong 1-RTT và tối ưu kết nối khi chuyển mạng di động.',
    category: 'computer-science',
    categoryLabel: 'Kiến thức máy tính',
    publishedAt: '04 Tháng 12, 2026',
    readingTime: '6 phút đọc',
    tags: ['Mạng máy tính', 'HTTP/3', 'QUIC'],
    content: `Trong gần ba thập kỷ, tầng giao vận của web gắn chặt với **TCP (Transmission Control Protocol)**. Dù TCP rất tin cậy, thiết kế tuần tự theo dòng byte của nó lại tạo ra nút thắt cổ chai lớn ở thời đại đa phương tiện và mạng di động.

## 1. Vấn đề Head-of-Line (HoL) Blocking trên TCP

Khi HTTP/2 ra đời, nó cho phép ghép nhiều luồng dữ liệu (multiplexing) trên **cùng một kết nối TCP**. Nghe có vẻ hoàn hảo, nhưng ở tầng hệ điều hành, nhân Linux/Windows chỉ nhìn thấy một luồng byte duy nhất.

Nếu **1 gói tin của tệp CSS** bị mất trên đường truyền:
- Tầng TCP phải dừng lại, chờ truyền lại đúng gói tin bị mất đó.
- Toàn bộ các luồng dữ liệu khác (như ảnh, API JSON) dù đã đến máy khách cũng bị kẹt trong bộ đệm, không được đẩy lên trình duyệt.

> QUIC giải quyết triệt để điều này bằng cách xây dựng cơ chế truyền tin tin cậy và mã hoá TLS 1.3 ngay trên nền UDP, tách biệt hoàn toàn từng luồng độc lập.

## 2. So sánh nhanh TCP + TLS và QUIC

| Đặc điểm kỹ thuật | HTTP/2 (TCP + TLS 1.3) | HTTP/3 (QUIC trên UDP) |
| :--- | :--- | :--- |
| Thời gian bắt tay mới | 2 - 3 RTT | 1 RTT (hoặc 0-RTT nếu nối lại) |
| Head-of-Line Blocking | Có ở tầng giao vận | Độc lập theo từng stream |
| Chuyển mạng Wi-Fi sang 4G | Ngắt kết nối, bắt tay lại | Giữ nguyên qua Connection ID |
| Tầng thực thi | Nhân hệ điều hành (Kernel) | Không gian người dùng (User-space) |

## 3. Connection Migration — Điểm sáng trên điện thoại

Thay vì định danh kết nối bằng bộ 4 giá trị \`(IP nguồn, Cổng nguồn, IP đích, Cổng đích)\` như TCP, QUIC gắn một **Connection ID (CID)** cố định vào đầu mỗi gói tin.

\`\`\`typescript
// Minh hoạ cấu trúc định danh kết nối độc lập IP trong QUIC
interface QuicPacketHeader {
  destinationConnectionId: Uint8Array; // Giữ nguyên khi đổi từ Wi-Fi sang 5G
  packetNumber: bigint;
  encryptedPayload: Uint8Array;        // Mã hoá sẵn bằng TLS 1.3
}
\`\`\`

Nhờ vậy, khi bạn đang xem video hoặc tải bài blog trên điện thoại rồi bước ra khỏi vùng phủ Wi-Fi chuyển sang 4G, kết nối vẫn tiếp tục trơn tru mà không cần bắt tay lại từ đầu.`,
  },
  {
    id: 'pho-bo-tai-lan-ha-noi',
    slug: 'pho-bo-tai-lan-bi-quyet-nuoc-dung-trong',
    title: 'Phở Bò Tái Lăn: Bí quyết nước dùng trong, ngọt xương và thơm gừng nướng',
    excerpt:
      'Ghi chép lại tỉ lệ gia vị, thời gian hầm xương ống và kỹ thuật áp chảo thịt thăn bò thật nhanh để bát phở sáng cuối tuần dậy mùi chuẩn vị.',
    category: 'cooking',
    categoryLabel: 'Công thức nấu ăn',
    publishedAt: '28 Tháng 11, 2026',
    readingTime: '5 phút đọc',
    coverImage: '/src/assets/images/recipe_pho_editorial_1796958402677.jpg',
    tags: ['Món nước', 'Bữa sáng', 'Phở Hà Nội'],
    content: `Nấu phở ở nhà không khó, cái khó nằm ở việc kiểm soát **độ trong của nước dùng** và thời điểm cho túi hương liệu vào nồi để không bị hắc mùi thuốc bắc. Đây là công thức tôi tinh chỉnh sau nhiều cuối tuần nấu cho gia đình.

## Nguyên liệu chuẩn bị (cho 4 tô lớn)

- [ ] 1.5 kg xương ống bò (chần kỹ qua nước sôi có gừng đập dập)
- [ ] 400 g thịt thăn bò hoặc lõi vai (thái mỏng ngang thớ)
- [ ] 1 củ hành tây lớn và 1 nhánh gừng già (nướng cháy vỏ trên bếp)
- [ ] Thảo mộc: 2 hoa hồi, 1 thanh quế nhỏ, 1 quả thảo quả, 1 thìa hạt mùi
- [ ] Gia vị nêm: nước mắm ngon 40 độ đạm, muối hạt, 1 viên đường phèn nhỏ
- [ ] Bánh phở tươi, hành lá, rau mùi tàu, chanh và ớt tươi

## Quy trình 3 bước giữ nước dùng trong veo

1. **Chần xương và rửa sạch bọt bẩn**: Đun sôi nồi nước đầu với chút muối, thả xương vào chần đúng 4 phút rồi đổ bỏ hoàn toàn nước này. Rửa lại xương dưới vòi nước lạnh cho sạch vụn tuỷ.
2. **Hầm lửa liu riu không đậy kín nắp**: Đổ 3.5 lít nước mới, đun sôi bùng rồi hạ ngay về mức lửa nhỏ nhất sao cho mặt nước chỉ lăn tăn. Thường xuyên hớt bọt trong 30 phút đầu và hầm tổng cộng 4 tiếng.
3. **Rang thơm gia vị khô trước khi thả nồi**: Đảo nhanh hoa hồi, quế, thảo quả trên chảo khô khoảng 90 giây đến khi dậy mùi thơm, bọc vào túi vải sạch rồi thả vào nồi nước dùng ở **45 phút cuối**.

> Mẹo nhỏ: Với kiểu tái lăn, hãy làm chảo thật nóng với một ít mỡ bò hoặc dầu ăn và tỏi băm, đảo thịt bò trên lửa lớn đúng 20 giây cho xém cạnh rồi trút thẳng vào tô bánh phở trước khi chan nước dùng đang sôi.

Chúc bạn có một buổi sáng cuối tuần ấm bụng với bát phở tự tay chuẩn bị.`,
  },
  {
    id: 'btree-vs-lsm-tree',
    slug: 'btree-va-lsm-tree-trong-co-so-du-lieu',
    title: 'B-Tree và LSM-Tree: Hai triết lý lưu trữ đứng sau mọi cơ sở dữ liệu',
    excerpt:
      'Vì sao PostgreSQL chọn B-Tree để đọc ổn định còn RocksDB hay Cassandra lại dùng LSM-Tree để tối ưu tốc độ ghi tuần tự?',
    category: 'computer-science',
    categoryLabel: 'Kiến thức máy tính',
    publishedAt: '19 Tháng 11, 2026',
    readingTime: '7 phút đọc',
    tags: ['Cơ sở dữ liệu', 'Cấu trúc dữ liệu', 'Hệ thống'],
    content: `Khi tìm hiểu sâu về cơ sở dữ liệu, mọi câu hỏi về hiệu năng đọc/ghi cuối cùng đều quy về cấu trúc dữ liệu nằm trên ổ đĩa: **B-Tree** hay **LSM-Tree (Log-Structured Merge-Tree)**.

## 1. B-Tree: Đọc nhanh, cập nhật tại chỗ (In-place)

B-Tree chia không gian lưu trữ thành các trang (pages) kích thước cố định, thường là **4 KB hoặc 16 KB**. Mỗi khi có truy vấn tìm kiếm theo khoá chính, hệ thống chỉ cần đi từ nút gốc (Root) qua 3–4 tầng nhánh là chạm tới dữ liệu.

- **Điểm mạnh**: Độ trễ đọc cực kỳ ổn định và dễ đoán \`O(log n)\`. Rất mạnh cho các truy vấn theo khoảng (\`WHERE created_at BETWEEN ...\`).
- **Điểm yếu**: Khi chèn dữ liệu ngẫu nhiên, B-Tree phải ghi đè trang ngẫu nhiên trên đĩa (random I/O) và đôi khi phải tách trang (page split), gây **khuếch đại ghi (write amplification)**.

## 2. LSM-Tree: Biến mọi thao tác ghi thành ghi nối tiếp

LSM-Tree đi theo hướng ngược lại hoàn toàn: không bao giờ sửa dữ liệu cũ tại chỗ.

1. Dữ liệu mới được ghi vào **WAL (Write-Ahead Log)** trên đĩa và đẩy vào **MemTable** (cây đỏ-đen hoặc SkipList trên RAM).
2. Khi MemTable đầy, nó được xả thẳng xuống ổ đĩa thành một tệp bất biến gọi là **SSTable (Sorted String Table)**.
3. Định kỳ, tiến trình nền (**Compaction**) sẽ gộp các SSTable cũ lại để loại bỏ bản ghi trùng lặp hoặc đã xoá.

\`\`\`text
[Ghi mới] ──▶ MemTable (RAM) ──▶ Flush tuần tự ──▶ SSTable L0 ──▶ Compaction ──▶ L1 / L2
                 │
                 └──▶ Append-only WAL (An toàn khi mất điện)
\`\`\`

## 3. Khi nào nên chọn cấu trúc nào?

- Chọn hệ quản trị dùng **B-Tree** (PostgreSQL, MySQL InnoDB) khi khối lượng đọc lớn hơn ghi, cần giao dịch ACID chặt chẽ và độ trễ đọc ổn định.
- Chọn hệ quản trị dùng **LSM-Tree** (RocksDB, Cassandra, ScyllaDB) cho hệ thống ghi log, chuỗi thời gian (time-series) hoặc lưu lượng ghi khổng lồ cần tận dụng tối đa băng thông ghi tuần tự của SSD.`,
  },
  {
    id: 'ca-phe-muoi-kem-trung',
    slug: 'ca-phe-muoi-va-kem-trung-danh-tay',
    title: 'Cà phê sữa đá & lớp kem muối cân bằng vị cho buổi sáng làm việc',
    excerpt:
      'Cách pha phin truyền thống kết hợp với lớp kem muối béo nhẹ đánh tay trong 2 phút, giúp tách cà phê đậm đà mà không bị gắt.',
    category: 'cooking',
    categoryLabel: 'Công thức nấu ăn',
    publishedAt: '10 Tháng 11, 2026',
    readingTime: '4 phút đọc',
    coverImage: '/src/assets/images/photo_coffee_morning_1796958406468.jpg',
    tags: ['Đồ uống', 'Cà phê', 'Pha chế tại nhà'],
    content: `Một ly cà phê ngon giúp khởi đầu ngày mới hứng khởi hơn hẳn, đặc biệt khi tự cân chỉnh được độ đắng, độ ngọt và độ béo đúng gu cá nhân.

## Chuẩn bị nguyên liệu

- [ ] 25 g bột cà phê rang vừa (tỉ lệ 70% Robusta, 30% Arabica)
- [ ] 65 ml nước sôi 92°C để ủ và chiết xuất phin
- [ ] 20 ml sữa đặc có đường
- [ ] 35 ml kem béo (whipping cream hoặc Rich's lùn)
- [ ] 15 ml sữa tươi không đường + 1/4 thìa cà phê muối biển mịn

## Các bước thực hiện nhanh

1. **Ủ cà phê đúng nhiệt độ**: Tráng phin qua nước nóng, cho cà phê vào lắc nhẹ cho phẳng mặt. Rót 20 ml nước nóng 92°C ủ 45 giây để bột nở đều, sau đó châm thêm 45 ml nước còn lại.
2. **Đánh kem muối trong 90 giây**: Cho kem béo, sữa tươi và muối mịn vào ca nhỏ, dùng cây tạo bọt cầm tay đánh khoảng 60–90 giây cho đến khi hỗn hợp sệt nhẹ như sữa chua uống là đạt.
3. **Hoàn thiện ly cà phê**: Khuấy đều nước cốt cà phê vừa nhỏ giọt với sữa đặc và đá viên, sau đó rót nhẹ lớp kem muối lên trên bề mặt.

> Lưu ý: Không nên đánh kem muối quá đặc vì sẽ khó hoà quyện khi uống chung với đá lạnh; độ sệt vừa phải giúp từng ngụm đều có cả vị mặn nhẹ, béo và hậu vị cà phê.`,
  },
];

export const MOBILE_PHOTOS: PhotoItem[] = [
  {
    id: 'photo-rain-alley',
    title: 'Phố nhỏ sau cơn mưa tối',
    location: 'Hoàn Kiếm, Hà Nội',
    capturedAt: 'Tháng 11, 2026',
    device: 'Điện thoại · Ống kính chính 28mm',
    focalLength: '28mm',
    aperture: 'f/1.8',
    shutter: '1/60s',
    iso: 'ISO 320',
    imageUrl: '/src/assets/images/photo_street_rain_1796958404921.jpg',
    aspect: 'portrait',
    story:
      'Chụp vội khi vừa tạnh mưa ngang qua con ngõ cũ. Ánh đèn vàng hắt xuống mặt đường ướt tạo độ tương phản tự nhiên mà không cần kéo màu quá tay.',
  },
  {
    id: 'photo-mountain-dawn',
    title: 'Sương sớm trên triền ruộng bậc thang',
    location: 'Mù Cang Chải, Yên Bái',
    capturedAt: 'Tháng 10, 2026',
    device: 'Điện thoại · Camera góc rộng',
    focalLength: '24mm',
    aperture: 'f/1.8',
    shutter: '1/1200s',
    iso: 'ISO 50',
    imageUrl: '/src/assets/images/photo_mountain_mist_1796958405112.jpg',
    aspect: 'landscape',
    story:
      'Khoảnh khắc 6 giờ sáng khi những tia nắng đầu tiên xuyên qua tầng mây mỏng, để lại lớp sương trắng vắt ngang thung lũng.',
  },
  {
    id: 'photo-balcony-coffee',
    title: 'Nắng sớm bên ly cà phê ban công',
    location: 'Góc nhà cuối tuần',
    capturedAt: 'Tháng 11, 2026',
    device: 'Điện thoại · Chế độ 2x',
    focalLength: '48mm',
    aperture: 'f/2.0',
    shutter: '1/400s',
    iso: 'ISO 64',
    imageUrl: '/src/assets/images/photo_coffee_morning_1796958406468.jpg',
    aspect: 'portrait',
    story:
      'Ánh nắng xiên qua tán lá cây tạo bóng đổ tự nhiên trên mặt bàn gỗ cũ trước khi bắt đầu một ngày viết code.',
  },
  {
    id: 'photo-pho-table',
    title: 'Thành quả bếp sáng Chủ nhật',
    location: 'Bếp nhà CurveCode',
    capturedAt: 'Tháng 11, 2026',
    device: 'Điện thoại · Góc chụp 90°',
    focalLength: '26mm',
    aperture: 'f/1.8',
    shutter: '1/125s',
    iso: 'ISO 100',
    imageUrl: '/src/assets/images/recipe_pho_editorial_1796958402677.jpg',
    aspect: 'landscape',
    story:
      'Bức ảnh đính kèm trong bài công thức phở bò tái lăn, tận dụng hoàn toàn ánh sáng cửa sổ bên hông.',
  },
  {
    id: 'photo-desk-morning',
    title: 'Bàn làm việc trước giờ họp',
    location: 'Studio cá nhân',
    capturedAt: 'Tháng 12, 2026',
    device: 'Điện thoại · 35mm crop',
    focalLength: '35mm',
    aperture: 'f/2.2',
    shutter: '1/80s',
    iso: 'ISO 160',
    imageUrl: '/src/assets/images/hero_workspace_editorial_1796958401629.jpg',
    aspect: 'landscape',
    story:
      'Bàn phím cơ, một ly pour-over và trình soạn thảo code tối giản — nơi phần lớn sản phẩm trên trang này ra đời.',
  },
];

export const YOUTUBE_VIDEOS: VideoItem[] = [
  {
    id: 'yt-1',
    youtubeId: 'dQw4w9WgXcQ',
    title: 'Cách tối ưu quy trình build GitHub Pages từ Jekyll sang Vite & Astro',
    category: 'Kiến thức máy tính',
    duration: '12:40',
    publishedAt: '02 Tháng 12, 2026',
    description:
      'Demo chi tiết cấu trúc thư mục Markdown, tự động deploy lên nhánh gh-pages bằng GitHub Actions và cách giữ nguyên liên kết cũ.',
  },
  {
    id: 'yt-2',
    youtubeId: 'ysz5S6PUM-U',
    title: 'Một ngày làm việc, viết blog kỹ thuật và pha cà phê tại nhà',
    category: 'Góc làm việc',
    duration: '08:15',
    publishedAt: '21 Tháng 11, 2026',
    description:
      'Chia sẻ thiết bị góc làm việc tối giản, quy trình ghi chú kiến thức máy tính bằng Markdown và cách cân bằng thời gian.',
  },
  {
    id: 'yt-3',
    youtubeId: 'jNQXAC9IVRw',
    title: 'Hướng dẫn chọn thông số chụp ảnh đường phố đẹp trên điện thoại',
    category: 'Nhiếp ảnh di động',
    duration: '09:52',
    publishedAt: '09 Tháng 11, 2026',
    description:
      'Cách khoá đo sáng, chọn góc 28mm hoặc 48mm trên smartphone và chỉnh màu nhẹ nhàng giữ lại nét chân thực của ảnh.',
  },
];
