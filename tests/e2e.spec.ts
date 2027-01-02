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

  test("2. Đăng & lọc học liệu nhiều Lớp + nhiều Môn (Multi-select Chip Picker) ở chế độ Demo", async ({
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

    // Mở form Đăng học liệu mới
    await page.getByRole("button", { name: "Đăng học liệu mới" }).click();
    await selectRadixOption(page, "Chọn loại học liệu", "Phiếu học tập");

    // Kiểm tra validation khi bỏ chọn hết Lớp
    await page.getByLabel("Tiêu đề học liệu *").fill("Phiếu liên môn Toán – Tiếng Việt Lớp 1–2");
    await page.getByTestId("grades-clear-all").click();
    await page.getByTestId("upload-submit").click();
    await expect(page.getByRole("alert")).toContainText("tối thiểu 1 lớp");

    // Chọn nhiều Lớp: Lớp 1 + Lớp 2
    await page.getByTestId("grade-chip-1").click();
    await page.getByTestId("grade-chip-2").click();
    await expect(page.getByTestId("grades-summary")).toContainText("Lớp 1, Lớp 2");

    // Chọn nhiều Môn: Toán (đang chọn sẵn) + Tiếng Việt
    await page.getByTestId("subject-chip-tieng-viet").click();
    await expect(page.getByTestId("subjects-summary")).toContainText("Toán, Tiếng Việt");

    await page.getByTestId("upload-submit").click();
    await expect(page.getByTestId("upload-sheet")).toBeHidden();

    // Xác nhận thẻ hiển thị gọn gàng "Toán · Tiếng Việt · Lớp 1–2"
    const newCard = page.locator("article, [role='article']").filter({
      hasText: "Phiếu liên môn Toán – Tiếng Việt Lớp 1–2",
    });
    await expect(newCard.first()).toBeVisible();
    await expect(newCard.first().getByTestId("card-curriculum-meta")).toHaveText("Toán · Tiếng Việt · Lớp 1–2");

    // Lọc theo Lớp 1 -> thấy học liệu
    await selectRadixOption(page, "Lọc theo lớp", "Lớp 1");
    await expect(page.getByRole("heading", { name: "Phiếu liên môn Toán – Tiếng Việt Lớp 1–2" })).toBeVisible();

    // Lọc theo Lớp 2 -> vẫn thấy học liệu
    await selectRadixOption(page, "Lọc theo lớp", "Lớp 2");
    await expect(page.getByRole("heading", { name: "Phiếu liên môn Toán – Tiếng Việt Lớp 1–2" })).toBeVisible();

    // Lọc theo Môn Tiếng Việt -> vẫn thấy học liệu
    await selectRadixOption(page, "Lọc theo môn học", "Tiếng Việt");
    await expect(page.getByRole("heading", { name: "Phiếu liên môn Toán – Tiếng Việt Lớp 1–2" })).toBeVisible();

    // Mở Modal chi tiết -> hiển thị đủ danh sách chip Lớp & Môn
    await page.getByRole("heading", { name: "Phiếu liên môn Toán – Tiếng Việt Lớp 1–2" }).click();
    const modal = page.getByTestId("resource-viewer-modal");
    await expect(modal.getByTestId("viewer-grades-list")).toContainText("Lớp 1");
    await expect(modal.getByTestId("viewer-grades-list")).toContainText("Lớp 2");
    await expect(modal.getByTestId("viewer-subjects-list")).toContainText("Toán");
    await expect(modal.getByTestId("viewer-subjects-list")).toContainText("Tiếng Việt");
    await page.keyboard.press("Escape");

    expect(errors).toEqual([]);
  });
});
