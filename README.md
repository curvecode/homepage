# CurveCode — Trang Cá Nhân, Sản Phẩm & Blog Markdown

Trang web cá nhân tĩnh được xây dựng cho hệ sinh thái GitHub Pages (`curvecode.github.io`), tích hợp sẵn **Firebase CMS** để chỉnh sửa nội dung trực tiếp trên trình duyệt mà không cần thao tác lại mã nguồn mỗi lần đăng bài.

---

## Công nghệ đang sử dụng

### 1. Giao diện & Frontend
- **React (`^19.0.1`) & React DOM (`^19.0.1`)**: Xây dựng giao diện theo hướng thành phần (component-based), tách biệt rõ các màn hình Tổng quan, Sản phẩm, Blog, Ảnh & Video, Hướng dẫn Deploy và Quản trị CMS.
- **TypeScript (`^7.0.2`)**: Kiểm soát kiểu dữ liệu chặt chẽ cho toàn bộ mô hình bài viết, sản phẩm, ảnh, video và dịch vụ Firestore.
- **Vite (`^8.3.0`) & `@vitejs/plugin-react` (`^6.1.1`)**: Công cụ đóng gói và dev server tốc độ cao, hỗ trợ cấu hình động `VITE_BASE_PATH` để chạy mượt ở cả tên miền gốc (`username.github.io`) lẫn repo con (`username.github.io/homepage`).

### 2. Styling & Hệ thống chữ
- **Tailwind CSS (`^4.3.3`) & `@tailwindcss/vite` (`^4.3.3`)**: Framework CSS tiện ích thế hệ v4 tối ưu dung lượng bundle khi build production.
- **Lucide React (`^0.546.0`)**: Bộ biểu tượng vector tối giản cho điều hướng, liên kết mạng xã hội và thao tác quản trị.
- **Google Fonts**: Kết hợp `Bricolage Grotesque` (tiêu đề), `Fraunces` (trích dẫn biên tập), `Plus Jakarta Sans` (văn bản tiếng Việt) và `JetBrains Mono` (khối mã nguồn & thông số EXIF).

### 3. Xử lý nội dung Markdown
- **react-markdown (`^10.1.0`)**: Render nội dung Markdown sang các phần tử React an toàn (không chèn HTML thô).
- **remark-gfm (`^4.0.1`)**: Hỗ trợ chuẩn GitHub Flavored Markdown (bảng biểu, danh sách kiểm tra `- [ ]` cho công thức nấu ăn, khối mã nguồn và trích dẫn).
- **Trình xuất tệp `.md`**: Cho phép soạn thảo bài viết kèm YAML Frontmatter và tải xuống tệp `.md` chuẩn để lưu trữ trên Git.

### 4. Cơ sở dữ liệu, Xác thực & Bảo mật
- **Firebase SDK (`^13.5.0`)**:
  - **Cloud Firestore**: Lưu trữ động thông tin hồ sơ, liên kết mạng xã hội, sản phẩm, bài viết Markdown, thư viện ảnh và video YouTube với truy vấn giới hạn (`limit`, `where('published', '==', true)`).
  - **Firebase Authentication**: Đăng nhập bằng Google (`signInWithPopup`) dành riêng cho tài khoản quản trị viên (`curvecode@gmail.com`).
- **ESLint (`^10.16.0`) & `@firebase/eslint-plugin-security-rules` (`^0.0.2`)**: Kiểm tra tĩnh bộ quy tắc bảo mật `firestore.rules` (chặt chẽ theo schema trong `firebase-blueprint.json`).

### 5. Triển khai & Tự động hoá (CI/CD)
- **GitHub Pages & GitHub Actions**: Cấu hình sẵn tệp `.github/workflows/deploy.yml` dùng Node.js 22, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3` và `actions/deploy-pages@v4`, kèm `public/.nojekyll` để tránh xung đột với Jekyll cũ.

---

## Tính năng chính

- **Trang tổng quan**: Giới thiệu bản thân, liên kết trực tiếp tới GitHub, YouTube, Facebook, Email cùng các sản phẩm và bài viết nổi bật.
- **Danh mục sản phẩm**: Lọc theo nhóm (*Công cụ Dev*, *Web & Blog*, *Tiện ích*) và cửa sổ xem chi tiết kiến trúc.
- **Blog Markdown 2 chuyên mục**: Tách biệt *Kiến thức máy tính* và *Công thức nấu ăn*, hỗ trợ tìm kiếm, checklist nguyên liệu, nhúng video YouTube và tải về tệp `.md`.
- **Thư viện ảnh điện thoại & Video YouTube**: Lưới ảnh kèm thông số EXIF (tiêu cự, khẩu độ, tốc độ, ISO), trình xem Lightbox toàn màn hình và trình phát nhúng `youtube-nocookie.com`.
- **Trang Quản trị CMS (Firebase)**: Đăng nhập Google để thêm, sửa, ẩn/hiện hoặc xoá trực tiếp mọi nội dung trên trang mà không cần sửa code.

---

## Cấu trúc thư mục

```text
.
├── .github/workflows/deploy.yml   # GitHub Actions tự động build & deploy lên GitHub Pages
├── public/.nojekyll               # Tắt xử lý Jekyll mặc định trên GitHub Pages
├── src/
│   ├── assets/images/             # Hình ảnh biên tập và ảnh chụp tĩnh
│   ├── components/                # Giao diện các mục (Header, Overview, Blog, Media, Admin...)
│   ├── data/siteData.ts           # Dữ liệu mẫu khởi tạo mặc định
│   ├── services/cmsService.ts     # Tầng giao tiếp CRUD với Cloud Firestore
│   ├── utils/                     # Xử lý đường dẫn asset và xuất tệp Markdown
│   ├── firebase.ts                # Khởi tạo Firebase App, Auth, Firestore & Error Handler
│   └── App.tsx                    # Điều phối luồng ứng dụng chính
├── firebase-blueprint.json        # Lược đồ cấu trúc dữ liệu Firestore
├── firestore.rules                # Quy tắc bảo mật phân quyền đọc công khai / ghi cho Admin
├── eslint.config.js               # Cấu hình ESLint kiểm tra Security Rules
├── vite.config.ts                 # Cấu hình Vite & sao chép tài nguyên tĩnh
└── package.json                   # Danh sách thư viện và script chạy dự án
```

---

## Chạy thử ở máy cá nhân (Local)

```bash
# 1. Cài đặt các gói phụ thuộc
npm install --legacy-peer-deps

# 2. Chạy dev server tại http://localhost:3000
npm run dev

# 3. Kiểm tra kiểu TypeScript và build bản tĩnh ra thư mục dist/
npm run lint
npm run build
```

---

## Lưu ý khi triển khai lên GitHub Pages

1. Trong phần cài đặt repository GitHub: vào **Settings → Pages → Build and deployment → Source** và chọn **GitHub Actions** (giữ nguyên nhánh `gh-pages` cũ hoặc sao lưu sang `backup-jekyll` để tránh mất dữ liệu Jekyll trước đó).
2. Trong **Firebase Console → Authentication → Settings → Authorized domains**, nhớ thêm tên miền thật của bạn (ví dụ `curvecode.github.io`) để chức năng đăng nhập Google trong mục **Quản trị CMS** hoạt động trên môi trường production.
