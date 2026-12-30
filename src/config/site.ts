/**
 * Cấu hình nhanh thương hiệu cổng học liệu.
 * Chuyên biệt: Cấp Tiểu học (Lớp 1–5) – Bộ sách Kết nối tri thức với cuộc sống.
 */
export const siteConfig = {
  name: "Thầy Khang Tiểu Học",
  shortName: "Thầy Khang Tiểu Học",
  tagline: "Học liệu • Trò chơi • Công nghệ",
  scopeBadge: "KNTT • Lớp 1–5",
  description:
    "Kho Học Liệu Số Tiểu Học – Thầy Khang Tiểu Học (Bộ sách Kết nối tri thức với cuộc sống, Lớp 1–5): Web App mô phỏng, Trò chơi, Tranh ảnh, KHBD và Phiếu học tập.",
  /** Đường dẫn logo chính thức trong thư mục public */
  logoSrc: "/logo-thay-khang.jpg",
  /** Liên kết Fanpage Facebook chính thức */
  fanpageUrl: "https://www.facebook.com/share/1FojoHLvVg/?mibextid=wwXIfr",
  fanpageName: "Fanpage Thầy Khang Tiểu Học",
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
