# Hướng Dẫn Kết Nối Supabase Thật & Triển Khai Lên Vercel

Ứng dụng **Kho Học Liệu Số** được xây dựng theo kiến trúc **Dual-Mode (Repository Pattern)**:
- **Khi chưa có `.env`:** Tự chạy ở **Chế độ Demo cục bộ** (16 học liệu mẫu thực tế, đăng nhập thử, lưu tệp vào `IndexedDB`, có nút Xuất/Nhập JSON).
- **Khi điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`:** Tự động chuyển sang **Chế độ Production** với tài khoản Email thật, lưu trữ đám mây và bảo mật phân quyền Row-Level Security (RLS).

---

## Bước 1: Tạo dự án Supabase miễn phí
1. Truy cập [https://supabase.com](https://supabase.com) và đăng nhập (có thể dùng tài khoản GitHub).
2. Chọn **New Project** → đặt tên (ví dụ `kho-hoc-lieu-so`), chọn khu vực gần Việt Nam như **Singapore (`ap-southeast-1`)**, đặt mật khẩu Database và nhấn **Create new project**.
3. Chờ khoảng 1–2 phút để dự án khởi tạo xong.

---

## Bước 2: Khởi tạo CSDL, RLS và Storage bằng 1 câu lệnh SQL
1. Trong bảng điều khiển Supabase, chọn **SQL Editor** ở thanh bên trái → bấm **New query**.
2. Mở file [`supabase/schema.sql`](./supabase/schema.sql) trong dự án này, sao chép **toàn bộ nội dung** và dán vào SQL Editor.
3. Nhấn **Run** (hoặc `Ctrl + Enter`).
4. Khi thấy thông báo **Success**, hệ thống đã tự tạo đầy đủ:
   - 5 bảng: `profiles`, `resources`, `collections`, `collection_items`, `resource_likes`
   - Chỉ mục lọc nhanh theo chương trình GDPT 2018 & tìm kiếm tiếng Việt không dấu
   - Luật bảo mật **RLS** (học liệu `private` và `collections` chỉ chủ sở hữu thấy)
   - 2 Storage bucket: `thumbnails` (ảnh bìa công khai) và `materials` (tệp học liệu phân quyền)

---

## Bước 3: Bật đăng nhập Email & Quên mật khẩu (và tùy chọn Google OAuth)
1. Vào **Authentication → Providers**:
   - **Email**: Mặc định đã bật. Nếu muốn người dùng đăng ký xong vào dùng ngay không cần bấm link xác nhận email, bạn có thể tắt mục **Confirm email** (hoặc giữ bật để xác thực email thật).
   - **Google** *(tùy chọn)*: Bật công tắc Google, nhập `Client ID` và `Client Secret` từ Google Cloud Console, và gắn Callback URL mà Supabase cung cấp.
2. Vào **Authentication → URL Configuration**:
   - **Site URL**: nhập địa chỉ trang web sau khi deploy (ví dụ `https://kho-hoc-lieu.vercel.app`, hoặc `http://localhost:5173` khi thử ở máy).
   - **Redirect URLs**: thêm `http://localhost:5173/**` và `https://<ten-mien-cua-ban>.vercel.app/**`.

---

## Bước 4: Lấy khóa API và chạy thử trên máy
1. Vào **Project Settings → API** (hoặc **Connect → App Frameworks**).
2. Sao chép 2 giá trị:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon public key** (`eyJ...` hoặc `sb_publishable_...`)
3. Sao chép file `.env.example` thành `.env` tại thư mục gốc dự án và điền vào:
   ```env
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=khoa-anon-public-cua-ban
   VITE_SITE_URL=http://localhost:5173
   ```
4. Khởi động lại server phát triển:
   ```bash
   npm run dev
   ```
5. Biểu ngữ *“Chế độ Demo cục bộ”* sẽ tự động biến mất và trang **Hướng dẫn** sẽ báo **Đang kết nối: Supabase Production**.

---

## Bước 5: Triển khai online lên Vercel
1. Đẩy mã nguồn lên GitHub / GitLab / Bitbucket (file `.env` đã nằm trong `.gitignore` nên không bị lộ khóa).
2. Truy cập [https://vercel.com](https://vercel.com) → **Add New Project** → chọn repository dự án.
3. Giữ nguyên cấu hình Vite (`Build Command: npm run build`, `Output Directory: dist`). File `vercel.json` đã cấu hình sẵn SPA rewrite cho mọi đường dẫn (`/kho-cua-toi`, `/bo-suu-tap`, `/dat-lai-mat-khau`…).
4. Mở mục **Environment Variables**, thêm 3 biến:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_SITE_URL` = `https://<domain-vercel-cua-ban>.vercel.app`
5. Nhấn **Deploy** và cập nhật lại **Site URL** trên Supabase (Bước 3) khớp với tên miền Vercel vừa có.

---

## Mẹo tùy chỉnh nhanh thương hiệu
Chỉ cần sửa duy nhất file [`src/config/site.ts`](./src/config/site.ts) để đổi tên cổng học liệu, khẩu hiệu, email liên hệ hoặc logo (`public/favicon.svg`).
