/**
 * Cấu hình nhanh thương hiệu cổng học liệu.
 * Chuyên biệt: Cấp Tiểu học (Lớp 1–5) – Bộ sách Kết nối tri thức với cuộc sống.
 */
export const siteConfig = {
  name: "Kho Học Liệu Số Tiểu Học",
  shortName: "KHLS Tiểu Học",
  tagline: "Học liệu số Tiểu học • Kết nối tri thức với cuộc sống",
  scopeBadge: "KNTT • Lớp 1–5",
  description:
    "Web App mô phỏng, Trò chơi, Tranh ảnh, KHBD và Phiếu học tập cho học sinh & giáo viên Tiểu học (Lớp 1–5) theo bộ sách Kết nối tri thức với cuộc sống.",
  /** Đường dẫn logo (SVG/PNG trong thư mục public). */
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
