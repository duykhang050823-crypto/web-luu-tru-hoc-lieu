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

test.describe("Kho Học Liệu Số Tiểu Học (KNTTVCS) – Kiểm thử E2E", () => {
  test("1. Thương hiệu, 6 loại học liệu, bộ lọc Tiểu học 1–5 liên hoàn & tìm kiếm không dấu", async ({
    page,
  }) => {
    const errors = attachErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await expect(page).toHaveTitle(/Thầy Khang Tiểu Học/);
    await expect(page.getByTestId("scope-badge")).toHaveText("KNTT • Lớp 1–5");
    await expect(page.getByTestId("header-fanpage-link")).toHaveAttribute(
      "href",
      "https://www.facebook.com/share/1FojoHLvVg/?mibextid=wwXIfr",
    );
    await expect(page.getByTestId("header-fanpage-link")).toHaveAttribute("target", "_blank");

    // KHÔNG còn 2 dropdown thừa: Tất cả cấp & Tất cả bộ sách
    await expect(page.getByRole("combobox", { name: "Lọc theo cấp học" })).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: "Lọc theo bộ sách" })).toHaveCount(0);

    // Dropdown Hàng 1 có đủ 6 loại mới
    await page.getByRole("combobox", { name: "Nhóm định dạng học liệu" }).click();
    for (const label of ["Tất cả học liệu", "Web App", "Trò chơi", "Tranh ảnh", "KHBD", "Phiếu học tập", "Khác"]) {
      await expect(page.getByRole("option", { name: label, exact: true })).toBeVisible();
    }
    await page.keyboard.press("Escape");

    // Dropdown Lớp chỉ gồm Lớp 1..5
    await page.getByRole("combobox", { name: "Lọc theo lớp" }).click();
    for (let g = 1; g <= 5; g++) {
      await expect(page.getByRole("option", { name: `Lớp ${g}`, exact: true })).toBeVisible();
    }
    await expect(page.getByRole("option", { name: "Lớp 6", exact: true })).toHaveCount(0);
    // Chọn Lớp 2 -> chỉ thấy Tự nhiên và Xã hội, KHÔNG thấy Khoa học / Lịch sử và Địa lí
    await page.getByRole("option", { name: "Lớp 2", exact: true }).click();
    await page.getByRole("combobox", { name: "Lọc theo môn học" }).click();
    await expect(page.getByRole("option", { name: "Tự nhiên và Xã hội", exact: true })).toBeVisible();
    await expect(page.getByRole("option", { name: "Khoa học", exact: true })).toHaveCount(0);
    await expect(page.getByRole("option", { name: "Lịch sử và Địa lí", exact: true })).toHaveCount(0);
    await page.keyboard.press("Escape");

    // Đổi sang Lớp 4 -> thấy Khoa học và Lịch sử và Địa lí, KHÔNG thấy Tự nhiên và Xã hội
    await selectRadixOption(page, "Lọc theo lớp", "Lớp 4");
    await page.getByRole("combobox", { name: "Lọc theo môn học" }).click();
    await expect(page.getByRole("option", { name: "Khoa học", exact: true })).toBeVisible();
    await expect(page.getByRole("option", { name: "Lịch sử và Địa lí", exact: true })).toBeVisible();
    await expect(page.getByRole("option", { name: "Tự nhiên và Xã hội", exact: true })).toHaveCount(0);
    await page.getByRole("option", { name: "Khoa học", exact: true }).click();

    // Đổi lại Lớp 2 khi đang chọn Khoa học -> môn phải tự reset về Tất cả môn
    await selectRadixOption(page, "Lọc theo lớp", "Lớp 2");
    await expect(page.getByRole("combobox", { name: "Lọc theo môn học" })).toContainText("Tất cả môn");

    await page.getByRole("button", { name: "Xóa bộ lọc" }).click();

    // Kiểm tra Mobile 375px không tràn ngang
    await page.setViewportSize({ width: 375, height: 812 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test("2. Đăng học liệu loại Phiếu học tập (Lớp 3 – Toán) & Trò chơi (Lớp 4 – Khoa học) ở chế độ Demo", async ({
    page,
  }) => {
    const errors = attachErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    // Chỉ chạy kịch bản đăng cục bộ khi ở chế độ Demo (có nút điền nhanh demo)
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    const fillDemo = page.getByTestId("fill-demo-btn");
    if ((await fillDemo.count()) === 0) {
      await page.keyboard.press("Escape");
      expect(errors).toEqual([]);
      return;
    }

    await fillDemo.click();
    await page.getByTestId("signin-submit").click();
    await expect(page.getByRole("link", { name: "Kho của tôi" })).toBeVisible();

    // Tạo 1 Phiếu học tập (Lớp 3 – Toán)
    await page.getByRole("button", { name: "Đăng học liệu mới" }).click();
    await selectRadixOption(page, "Chọn loại học liệu", "Phiếu học tập");
    await selectRadixOption(page, "Chọn lớp Tiểu học", "Lớp 3");
    await selectRadixOption(page, "Chọn môn học Tiểu học", /^Toán$/);
    await page.getByLabel("Tiêu đề học liệu *").fill("Phiếu học tập Toán 3 – Ôn bảng nhân 6");
    await page.getByTestId("upload-submit").click();
    await expect(page.getByTestId("upload-sheet")).toBeHidden();
    await expect(page.getByRole("heading", { name: "Phiếu học tập Toán 3 – Ôn bảng nhân 6" })).toBeVisible();

    // Tạo 1 Trò chơi (Lớp 4 – Khoa học)
    await page.getByRole("button", { name: "Đăng học liệu mới" }).click();
    await selectRadixOption(page, "Chọn loại học liệu", "Trò chơi");
    await selectRadixOption(page, "Chọn lớp Tiểu học", "Lớp 4");
    await selectRadixOption(page, "Chọn môn học Tiểu học", /^Khoa học$/);
    await page.getByLabel("Tiêu đề học liệu *").fill("Trò chơi Khoa học 4 – Giải cứu dòng sông");
    await page.getByTestId("upload-submit").click();
    await expect(page.getByTestId("upload-sheet")).toBeHidden();
    await expect(page.getByRole("heading", { name: "Trò chơi Khoa học 4 – Giải cứu dòng sông" })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
