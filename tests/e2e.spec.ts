import { test, expect, type Page } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";

const SHOT_DIR = path.resolve("test-results/shots");
fs.mkdirSync(SHOT_DIR, { recursive: true });

function attachErrorCollector(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(`PAGEERROR: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`CONSOLE: ${msg.text()}`);
  });
  return errors;
}

async function selectRadixOption(page: Page, triggerLabel: string, optionName: string | RegExp) {
  await page.getByRole("combobox", { name: triggerLabel }).click();
  await page.getByRole("option", { name: optionName }).click();
}

test.describe("Kho Học Liệu Số – Kiểm thử E2E toàn diện", () => {
  test("1. Khách vãng lai: hiển thị công khai, ẩn riêng tư, lọc liên hoàn & tìm kiếm không dấu", async ({
    page,
  }) => {
    const errors = attachErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    // Đợi danh sách 14 học liệu công khai tải xong
    const cards = page.locator('[data-testid="resource-grid"] > [role="article"]');
    await expect(cards).toHaveCount(14);
    await expect(page.getByTestId("result-count")).toContainText("14");

    // KHÔNG được thấy 2 học liệu riêng tư của tài khoản demo
    await expect(page.getByText("Bản nháp riêng")).toHaveCount(0);
    await expect(page.getByText("Đuổi hình bắt chữ")).toHaveCount(0);

    // Chụp ảnh Desktop Light
    await page.screenshot({ path: path.join(SHOT_DIR, "desktop-light.png"), fullPage: false });

    // Kiểm tra mọi ảnh đều load thành công (naturalWidth > 0) và không tràn ngang
    const imgCheck = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll("img"));
      const broken = imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute("src"));
      return {
        total: imgs.length,
        broken,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
      };
    });
    expect(imgCheck.total).toBeGreaterThan(10);
    expect(imgCheck.broken).toEqual([]);
    expect(imgCheck.overflow).toBe(false);

    // Lọc liên hoàn: Cấp (Tiểu học) -> Lớp chỉ còn 1..5 -> chọn Lớp 3 -> Môn Toán -> Web App
    await selectRadixOption(page, "Lọc theo cấp học", "Tiểu học");
    await page.getByRole("combobox", { name: "Lọc theo lớp" }).click();
    await expect(page.getByRole("option", { name: "Lớp 3", exact: true })).toBeVisible();
    await expect(page.getByRole("option", { name: "Lớp 11", exact: true })).toHaveCount(0);
    await page.getByRole("option", { name: "Lớp 3", exact: true }).click();

    await selectRadixOption(page, "Lọc theo môn học", /^Toán$/);
    await selectRadixOption(page, "Nhóm định dạng học liệu", "Web App");

    await expect(cards).toHaveCount(1);
    await expect(page.getByTestId("result-count")).toContainText("1");
    await expect(page.getByText("Bảng cửu chương vui nhộn")).toBeVisible();

    // Bấm Xóa bộ lọc -> khôi phục đủ 14 học liệu
    await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
    await expect(cards).toHaveCount(14);
    await expect(page.getByTestId("result-count")).toContainText("14");

    // Tìm kiếm tiếng Việt KHÔNG DẤU ("dien bien phu") -> ra Chiến dịch Điện Biên Phủ
    const searchInput = page.getByRole("searchbox", { name: "Tìm kiếm học liệu" });
    await searchInput.fill("dien bien phu");
    await expect(cards).toHaveCount(1);
    await expect(page.getByText("Chiến dịch Điện Biên Phủ (1954)")).toBeVisible();

    // Tìm kiếm CÓ DẤU ("Điện Biên Phủ")
    await searchInput.fill("Điện Biên Phủ");
    await expect(cards).toHaveCount(1);

    // Xóa tìm kiếm, chuyển đổi Lưới <-> Danh sách và Sắp xếp
    await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
    await expect(cards).toHaveCount(14);
    await page.getByRole("button", { name: "Xem dạng danh sách" }).click();
    await expect(page.getByRole("button", { name: "Xem dạng danh sách" })).toHaveAttribute("aria-pressed", "true");
    await selectRadixOption(page, "Sắp xếp học liệu", "Yêu thích nhất");
    // Thẻ đầu tiên theo lượt thích cao nhất là Bảng cửu chương (215 lượt thích)
    await expect(cards.first()).toContainText("Bảng cửu chương vui nhộn");

    expect(errors).toEqual([]);
  });

  test("2. Trình xem đa định dạng: Web App iframe, Lightbox Zoom + Esc, PPTX & KHBD", async ({
    page,
  }) => {
    const errors = attachErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    // 2a. Web App -> hiển thị iframe nhúng an toàn + nút Toàn màn hình
    await page.getByTestId("resource-card-bang-cuu-chuong-vui-nhon").click();
    await expect(page.getByTestId("resource-viewer-modal")).toBeVisible();
    await expect(page.getByTestId("webapp-iframe")).toBeVisible();
    await expect(page.getByTestId("webapp-fullscreen-btn")).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "viewer-webapp.png") });
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("resource-viewer-modal")).toBeHidden();

    // 2b. Tranh ảnh -> Lightbox Zoom + chuyển ảnh + nhấn Esc đóng sạch
    await page.getByTestId("resource-card-chien-dich-dien-bien-phu-1954").click();
    await expect(page.getByTestId("lightbox-zoom-level")).toHaveText("100%");
    await page.getByRole("button", { name: "Phóng to ảnh" }).click();
    await expect(page.getByTestId("lightbox-zoom-level")).toHaveText("125%");
    await page.getByRole("button", { name: "Ảnh tiếp theo" }).click();
    await expect(page.getByText("2 / 3")).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "viewer-lightbox.png") });
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("resource-viewer-modal")).toBeHidden();

    // 2c. Trò chơi PPTX -> có luật chơi + nút tải PPTX
    await page.getByTestId("resource-card-rung-chuong-vang-tieng-viet-3").click();
    await expect(page.getByText("Luật chơi & Hướng dẫn tổ chức trên lớp")).toBeVisible();
    await expect(page.getByTestId("download-material-btn")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("resource-viewer-modal")).toBeHidden();

    // 2d. KHBD -> có khung xem PDF + nút tải
    await page.getByTestId("resource-card-khbd-toan-3-bang-nhan-6").click();
    await expect(page.getByText("Xem trước PDF trực tiếp")).toBeVisible();
    await expect(page.getByTestId("download-material-btn")).toBeVisible();
    await page.keyboard.press("Escape");

    expect(errors).toEqual([]);
  });

  test("3. Đăng ký Email, đăng Công khai + Riêng tư, lưu Bộ sưu tập & xác minh sau đăng xuất", async ({
    page,
  }) => {
    const errors = attachErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    // Mở hộp thoại đăng nhập -> chuyển tab Đăng ký
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page.getByTestId("auth-modal")).toBeVisible();
    await page.getByRole("tab", { name: "Đăng ký" }).click();

    await page.getByLabel("Họ và tên hiển thị").fill("Cô Thu Trang");
    await page.locator("#signup-email").fill("thutrang.test@gmail.com");
    await page.locator("#signup-password").fill("matkhau123");
    await page.locator("#signup-confirm-password").fill("matkhau123");
    await page.getByTestId("signup-submit").click();

    // Đã đăng nhập -> hiện link Kho của tôi
    await expect(page.getByRole("link", { name: "Kho của tôi" })).toBeVisible();

    // 3a. Đăng 1 học liệu CÔNG KHAI
    await page.getByRole("button", { name: /Đăng học liệu/i }).click();
    await expect(page.getByTestId("upload-sheet")).toBeVisible();
    await page.getByTestId("visibility-public").click();
    await page.getByLabel("Tiêu đề học liệu *").fill("Web App Công Khai Kiểm Thử");
    await page.getByLabel("Mô tả ngắn").fill("Học liệu công khai dùng để kiểm thử hiển thị.");
    await page.getByLabel(/Đường dẫn Web App/).fill("/demo-apps/bang-cuu-chuong.html");
    await page.getByTestId("upload-submit").click();
    await expect(page.getByTestId("upload-sheet")).toBeHidden();

    // 3b. Đăng 1 học liệu RIÊNG TƯ
    await page.getByRole("button", { name: /Đăng học liệu/i }).click();
    await expect(page.getByTestId("upload-sheet")).toBeVisible();
    await page.getByTestId("visibility-private").click();
    await page.getByLabel("Tiêu đề học liệu *").fill("Giáo Án Bí Mật Riêng Tư");
    await page.getByLabel("Mô tả ngắn").fill("Tài liệu nội bộ chỉ chủ sở hữu thấy.");
    await page.getByTestId("upload-submit").click();
    await expect(page.getByTestId("upload-sheet")).toBeHidden();

    // 3c. Lưu 1 học liệu công khai vào Bộ sưu tập cá nhân mới
    await page
      .getByTestId("resource-card-chien-dich-dien-bien-phu-1954")
      .getByRole("button", { name: "Lưu vào bộ sưu tập" })
      .click();
    await expect(page.getByTestId("bookmark-dialog")).toBeVisible();
    await page.getByTestId("new-collection-input").fill("Lịch sử 5 - Tuần 18");
    await page.getByTestId("create-collection-btn").click();
    await expect(page.getByTestId("bookmark-dialog").getByText("Lịch sử 5 - Tuần 18")).toBeVisible();
    await page.keyboard.press("Escape");

    // 3d. Kiểm tra trong Bộ sưu tập có đúng học liệu vừa lưu
    await page.getByRole("link", { name: "Bộ sưu tập" }).click();
    await expect(page.getByRole("heading", { name: "Lịch sử 5 - Tuần 18" })).toBeVisible();
    await expect(page.getByText("Chiến dịch Điện Biên Phủ (1954)")).toBeVisible();

    // 3e. Kiểm tra trong Kho của tôi có cả 2 học liệu (Công khai + Riêng tư)
    await page.getByRole("link", { name: "Kho của tôi" }).click();
    await expect(page.getByRole("heading", { name: "Web App Công Khai Kiểm Thử" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Giáo Án Bí Mật Riêng Tư" })).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "workspace.png") });

    // 3f. Đăng xuất -> xác nhận học liệu RIÊNG TƯ biến mất, CÔNG KHAI vẫn còn ở Kho công khai
    await page.getByRole("button", { name: "Menu tài khoản cá nhân" }).click();
    await page.getByRole("menuitem", { name: "Đăng xuất" }).click();
    await expect(page.getByRole("button", { name: "Đăng nhập" })).toBeVisible();

    await expect(page.getByRole("heading", { name: "Web App Công Khai Kiểm Thử" })).toBeVisible();
    await expect(page.getByTestId("resource-grid").getByText("Giáo Án Bí Mật Riêng Tư")).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test("4. Responsive Mobile (375x812) & Chế độ Tối (Dark mode) sạch lỗi", async ({ page }) => {
    const errors = attachErrorCollector(page);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    const cards = page.locator('[data-testid="resource-grid"] > [role="article"]');
    await expect(cards).toHaveCount(14);
    await page.screenshot({ path: path.join(SHOT_DIR, "mobile-375.png") });

    // Cuộn qua tất cả các thẻ để kích hoạt loading="lazy" rồi kiểm tra 100% ảnh naturalWidth > 0
    for (let i = 0; i < 14; i++) {
      await cards.nth(i).scrollIntoViewIfNeeded();
    }
    await page.waitForTimeout(300);

    const mobileCheck = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll("img"));
      const broken = imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute("src"));
      return {
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        broken,
      };
    });
    expect(mobileCheck.overflow, `Mobile overflow: ${mobileCheck.scrollWidth} > ${mobileCheck.innerWidth}`).toBe(false);
    expect(mobileCheck.broken).toEqual([]);

    // Kiểm tra chế độ Tối trên Desktop (cuộn lên đầu để chụp rõ cả Header, FilterBar & Cards)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole("button", { name: "Đổi giao diện Sáng hoặc Tối" }).click();
    await page.getByRole("menuitem", { name: "Chế độ Tối" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SHOT_DIR, "desktop-dark.png") });

    expect(errors).toEqual([]);
  });
});
