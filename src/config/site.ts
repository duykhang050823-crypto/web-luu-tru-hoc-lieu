/**
 * Cấu hình nhanh thương hiệu cổng học liệu.
 * Chỉ cần sửa file này để đổi tên, khẩu hiệu, logo, liên hệ.
 */
export const siteConfig = {
  name: "Kho Học Liệu Số",
  shortName: "KHLS",
  tagline: "Chia sẻ học liệu số theo chương trình GDPT 2018",
  description:
    "Web App mô phỏng, trò chơi PowerPoint, tranh ảnh minh họa và kế hoạch bài dạy — duyệt miễn phí, dùng ngay trên lớp.",
  /** Đường dẫn logo (SVG/PNG trong thư mục public). Để trống dùng logo chữ mặc định. */
  logoSrc: "/favicon.svg",
  contactEmail: "lienhe@khohoclieu.vn",
  /** Giới hạn dung lượng (MB) khi tải lên */
  maxUploadMB: {
    image: 10,
    material: 50,
  },
  /** Số học liệu hiển thị mỗi lần “Xem thêm” */
  pageSize: 24,
  /** Học liệu đăng trong N ngày gần đây được coi là “Mới đăng” */
  newWithinDays: 14,
  demoAccount: {
    email: "giaovien.demo@gmail.com",
    password: "demo1234",
    fullName: "Cô Lan (Tài khoản demo)",
  },
} as const;

export type SiteConfig = typeof siteConfig;
