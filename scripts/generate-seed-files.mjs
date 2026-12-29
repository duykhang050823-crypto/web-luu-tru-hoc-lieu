/**
 * Sinh file học liệu mẫu THẬT để tải về/xem thử ở chế độ demo:
 *  - 3 file trò chơi PowerPoint (.pptx) bằng pptxgenjs
 *  - 3 file PDF kế hoạch bài dạy / phiếu bài tập (in từ HTML bằng Chromium – Playwright)
 *  - Ảnh chụp màn hình trò chơi (WebP) cho thư viện ảnh
 *  - 1 gói ZIP thẻ chữ cái
 *  - src/data/seed-manifest.json (dung lượng file)
 * Chạy: node scripts/generate-seed-files.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import PptxGenJS from "pptxgenjs";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { zipSync, strToU8 } from "fflate";

const FILES = path.resolve("public/seed/files");
const GALLERY = path.resolve("public/seed/gallery");
fs.mkdirSync(FILES, { recursive: true });
fs.mkdirSync(GALLERY, { recursive: true });

const fontDir = path.resolve("node_modules/@fontsource/be-vietnam-pro/files");
const fontUrl = (w) => pathToFileURL(path.join(fontDir, `be-vietnam-pro-vietnamese-${w}-normal.woff2`)).href;
const fontUrlLatin = (w) => pathToFileURL(path.join(fontDir, `be-vietnam-pro-latin-${w}-normal.woff2`)).href;
const fontCss = [400, 600, 700, 800]
  .map(
    (w) => `@font-face{font-family:'BVP';font-weight:${w};src:url('${fontUrlLatin(w)}') format('woff2');}
@font-face{font-family:'BVP';font-weight:${w};src:url('${fontUrl(w)}') format('woff2');unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB;}`,
  )
  .join("\n");

/* ------------------------------------------------------------------ */
/* 1. Trò chơi PowerPoint                                              */
/* ------------------------------------------------------------------ */
const games = [
  {
    file: "rung-chuong-vang-tieng-viet-3.pptx",
    title: "RUNG CHUÔNG VÀNG",
    subtitle: "Ôn tập Tiếng Việt 3 – Giữa học kì I",
    bg: "7C3AED",
    accent: "FACC15",
    rules: [
      "Mỗi học sinh chuẩn bị 1 bảng con và bút dạ.",
      "Mỗi câu hỏi có 15 giây suy nghĩ, giơ bảng khi có hiệu lệnh.",
      "Trả lời sai sẽ rời sàn thi đấu, ngồi cổ vũ các bạn.",
      "Người cuối cùng trả lời đúng câu 5 sẽ RUNG CHUÔNG VÀNG!",
    ],
    questions: [
      { q: "Từ nào là từ chỉ hoạt động?", a: ["A. quyển vở", "B. chạy nhảy", "C. xinh đẹp", "D. bầu trời"], ok: 1 },
      { q: "Câu “Bé Lan rất chăm chỉ.” thuộc kiểu câu nào?", a: ["A. Ai là gì?", "B. Ai làm gì?", "C. Ai thế nào?", "D. Câu hỏi"], ok: 2 },
      { q: "Từ nào viết đúng chính tả?", a: ["A. giòng sông", "B. dòng sông", "C. dòng xông", "D. giòng xông"], ok: 1 },
      { q: "Hình ảnh so sánh: “Mặt trời như … đỏ rực.”", a: ["A. quả bóng", "B. cái bàn", "C. con mèo", "D. chiếc lá"], ok: 0 },
      { q: "Từ trái nghĩa với “siêng năng” là:", a: ["A. chăm chỉ", "B. cần cù", "C. lười biếng", "D. chịu khó"], ok: 2 },
    ],
  },
  {
    file: "o-cua-bi-mat-cong-tru-pham-vi-100.pptx",
    title: "Ô CỬA BÍ MẬT",
    subtitle: "Toán 2 – Phép cộng, phép trừ có nhớ trong phạm vi 100",
    bg: "0F766E",
    accent: "FBBF24",
    rules: [
      "Chia lớp thành 2–4 đội, lần lượt chọn 1 ô cửa từ 1 đến 5.",
      "Mở cửa là một phép tính – đội có 20 giây để trả lời.",
      "Trả lời đúng: nhận 10 điểm và mở ngôi sao may mắn (nếu có).",
      "Đội nhiều điểm nhất sau 5 ô cửa là đội chiến thắng.",
    ],
    questions: [
      { q: "Ô cửa số 1:  38 + 25 = ?", a: ["A. 53", "B. 63", "C. 513", "D. 61"], ok: 1 },
      { q: "Ô cửa số 2:  72 − 18 = ?", a: ["A. 54", "B. 64", "C. 66", "D. 56"], ok: 0 },
      { q: "Ô cửa số 3:  46 + 37 = ?", a: ["A. 73", "B. 81", "C. 83", "D. 84"], ok: 2 },
      { q: "Ô cửa số 4:  90 − 45 = ?", a: ["A. 55", "B. 45", "C. 35", "D. 50"], ok: 1 },
      { q: "Ô cửa số 5 (ngôi sao):  Lan có 64 viên bi, cho bạn 27 viên. Lan còn mấy viên?", a: ["A. 37", "B. 47", "C. 91", "D. 33"], ok: 0 },
    ],
  },
  {
    file: "duoi-hinh-bat-chu-nhap.pptx",
    title: "ĐUỔI HÌNH BẮT CHỮ",
    subtitle: "Tiếng Việt 4 – bản nháp (riêng tư)",
    bg: "312E81",
    accent: "F59E0B",
    rules: ["Quan sát bức tranh, đoán từ ngữ được gợi ý.", "Đội giơ tay nhanh nhất được quyền trả lời."],
    questions: [
      { q: "Hình 1: Con mèo + cái chìa khoá → từ gì?", a: ["A. mèo khoá", "B. khoá mèo", "C. (gợi ý của GV)", "D. —"], ok: 2 },
      { q: "Hình 2: Mặt trăng + con thuyền → từ gì?", a: ["A. thuyền trăng", "B. trăng thuyền", "C. (gợi ý của GV)", "D. —"], ok: 2 },
    ],
  },
];

async function buildPptx(g) {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "Kho Học Liệu Số";
  pptx.title = g.title;
  const font = "Arial";

  const s1 = pptx.addSlide();
  s1.background = { color: g.bg };
  s1.addText(g.title, { x: 0.5, y: 2.2, w: 12.3, h: 1.4, fontFace: font, fontSize: 60, bold: true, color: g.accent, align: "center" });
  s1.addText(g.subtitle, { x: 0.5, y: 3.7, w: 12.3, h: 0.8, fontFace: font, fontSize: 26, color: "FFFFFF", align: "center" });
  s1.addText("Bấm để bắt đầu ▶", { x: 4.9, y: 5.2, w: 3.5, h: 0.7, fontFace: font, fontSize: 20, color: "1F2937", fill: { color: g.accent }, align: "center", shape: pptx.ShapeType.roundRect, rectRadius: 0.2 });

  const s2 = pptx.addSlide();
  s2.background = { color: "FFFFFF" };
  s2.addText("LUẬT CHƠI", { x: 0.6, y: 0.4, w: 12, h: 0.9, fontFace: font, fontSize: 40, bold: true, color: g.bg });
  s2.addText(
    g.rules.map((r) => ({ text: r, options: { bullet: true, breakLine: true } })),
    { x: 0.8, y: 1.5, w: 11.5, h: 4.8, fontFace: font, fontSize: 26, color: "1F2937", paraSpaceAfter: 14 },
  );

  g.questions.forEach((item, i) => {
    const s = pptx.addSlide();
    s.background = { color: g.bg };
    s.addText(`CÂU ${i + 1}`, { x: 0.6, y: 0.4, w: 3, h: 0.7, fontFace: font, fontSize: 24, bold: true, color: "1F2937", fill: { color: g.accent }, align: "center", shape: pptx.ShapeType.roundRect, rectRadius: 0.15 });
    s.addText(item.q, { x: 0.6, y: 1.4, w: 12.1, h: 1.6, fontFace: font, fontSize: 34, bold: true, color: "FFFFFF" });
    item.a.forEach((ans, j) => {
      s.addText(ans, {
        x: 0.6 + (j % 2) * 6.15, y: 3.4 + Math.floor(j / 2) * 1.5, w: 5.95, h: 1.2,
        fontFace: font, fontSize: 26, color: "1F2937", fill: { color: "FFFFFF" }, shape: pptx.ShapeType.roundRect, rectRadius: 0.2, margin: 12,
      });
    });
    s.addNotes(`Đáp án đúng: ${item.a[item.ok]}`);
  });

  const end = pptx.addSlide();
  end.background = { color: g.accent };
  end.addText("CHÚC MỪNG CÁC EM! 🎉", { x: 0.5, y: 2.6, w: 12.3, h: 1.4, fontFace: font, fontSize: 54, bold: true, color: "1F2937", align: "center" });

  const out = path.join(FILES, g.file);
  const buf = await pptx.write({ outputType: "nodebuffer" });
  fs.writeFileSync(out, buf);
}

/* ------------------------------------------------------------------ */
/* 2. Ảnh chụp màn hình trò chơi (HTML → WebP)                         */
/* ------------------------------------------------------------------ */
const slideHtml = (inner, bg) => `<!doctype html><html><head><meta charset="utf-8"><style>${fontCss}
*{box-sizing:border-box;margin:0}body{width:1280px;height:720px;font-family:'BVP',sans-serif;background:#${bg};color:#fff;display:flex;flex-direction:column;justify-content:center;padding:60px 80px;line-height:1.4}
.t{font-size:88px;font-weight:800;text-align:center}.s{font-size:34px;text-align:center;margin-top:16px;opacity:.95}
.btn{margin:44px auto 0;padding:16px 40px;border-radius:999px;font-size:28px;font-weight:700;color:#1f2937}
.card{background:#fff;color:#1f2937;border-radius:28px;padding:24px 30px;font-size:34px;font-weight:600}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-top:34px}.tag{display:inline-block;padding:8px 26px;border-radius:14px;color:#1f2937;font-weight:800;font-size:28px}
.q{font-size:46px;font-weight:700;margin-top:24px}li{font-size:34px;margin:14px 0 14px 34px;color:#1f2937}
</style></head><body>${inner}</body></html>`;

function previewsFor(g, slugBase) {
  const acc = `#${g.accent}`;
  const q = g.questions[0];
  return [
    { name: `${slugBase}-1`, html: slideHtml(`<div class="t" style="color:${acc}">${g.title}</div><div class="s">${g.subtitle}</div><div class="btn" style="background:${acc}">Bấm để bắt đầu ▶</div>`, g.bg) },
    { name: `${slugBase}-2`, html: slideHtml(`<div class="t" style="color:#${g.bg};text-align:left;font-size:64px">LUẬT CHƠI</div><ul>${g.rules.map((r) => `<li>${r}</li>`).join("")}</ul>`, "FFFFFF") },
    { name: `${slugBase}-3`, html: slideHtml(`<div><span class="tag" style="background:${acc}">CÂU 1</span></div><div class="q">${q.q}</div><div class="grid">${q.a.map((a) => `<div class="card">${a}</div>`).join("")}</div>`, g.bg) },
  ];
}

/* ------------------------------------------------------------------ */
/* 3. PDF kế hoạch bài dạy / phiếu bài tập                             */
/* ------------------------------------------------------------------ */
const docCss = `${fontCss}
*{box-sizing:border-box}body{font-family:'BVP',sans-serif;color:#0f172a;font-size:13.5px;line-height:1.6;margin:0}
.page{padding:0 6mm}h1{font-size:22px;color:#0f766e;margin:0 0 4px;line-height:1.35}h2{font-size:15px;color:#0f766e;margin:18px 0 6px;border-bottom:2px solid #ccfbf1;padding-bottom:4px}
.meta{display:flex;gap:18px;flex-wrap:wrap;color:#475569;font-size:12.5px;margin-bottom:10px}.meta b{color:#0f172a}
table{width:100%;border-collapse:collapse;margin-top:6px}th,td{border:1px solid #cbd5e1;padding:7px 9px;vertical-align:top;text-align:left}th{background:#f0fdfa;color:#115e59}
.box{border:1.5px dashed #94a3b8;border-radius:10px;padding:10px 14px;margin:10px 0}.brand{display:flex;justify-content:space-between;color:#64748b;font-size:11px;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-bottom:14px}
.ex{margin:10px 0}.line{border-bottom:1.5px dotted #94a3b8;height:26px}.pill{display:inline-block;border:1.5px solid #94a3b8;border-radius:8px;padding:4px 14px;margin:4px}`;

const docs = [
  {
    file: "khbd-toan-3-bang-nhan-6.pdf",
    html: `<div class="page"><div class="brand"><span>Kho Học Liệu Số · KHBD theo Công văn 2345/BGDĐT-GDTH</span><span>Toán 3 · Kết nối tri thức</span></div>
<h1>KẾ HOẠCH BÀI DẠY – TOÁN 3<br/>Bài 8: Bảng nhân 6, bảng chia 6 (Tiết 1)</h1>
<div class="meta"><span><b>Chủ đề 2:</b> Bảng nhân, bảng chia</span><span><b>Thời lượng:</b> 35 phút</span><span><b>Người soạn:</b> Cô Lan</span></div>
<h2>I. YÊU CẦU CẦN ĐẠT</h2>
<p><b>1. Năng lực đặc thù:</b> Hình thành được bảng nhân 6; vận dụng bảng nhân 6 để tính nhẩm và giải bài toán thực tế có một bước tính.</p>
<p><b>2. Năng lực chung:</b> Tự chủ và tự học (tự hoàn thành phiếu); giao tiếp và hợp tác (chia sẻ cách lập bảng nhân trong nhóm đôi).</p>
<p><b>3. Phẩm chất:</b> Chăm chỉ, trung thực khi tự đánh giá kết quả học tập.</p>
<h2>II. ĐỒ DÙNG DẠY HỌC</h2>
<p><b>GV:</b> Máy chiếu, Web App “Bảng cửu chương vui nhộn”, 10 tấm thẻ mỗi tấm 6 chấm tròn. <b>HS:</b> SGK, bộ đồ dùng học Toán, bảng con.</p>
<h2>III. CÁC HOẠT ĐỘNG DẠY HỌC CHỦ YẾU</h2>
<table><tr><th style="width:22%">Hoạt động</th><th>Hoạt động của giáo viên</th><th>Hoạt động của học sinh</th></tr>
<tr><td><b>1. Khởi động</b><br/>(5 phút)</td><td>Tổ chức trò chơi “Hái táo” ôn bảng nhân 5 trên Web App.</td><td>Tham gia trò chơi, trả lời nhanh các phép nhân.</td></tr>
<tr><td><b>2. Khám phá</b><br/>(12 phút)</td><td>Gắn lần lượt các tấm thẻ 6 chấm tròn: 6 được lấy 1 lần, 2 lần, 3 lần… Hướng dẫn HS viết phép nhân tương ứng và phát hiện quy luật “thêm 6”.</td><td>Quan sát, nêu phép nhân 6 × 1 = 6; 6 × 2 = 12; … hoàn thiện bảng nhân 6 theo nhóm đôi.</td></tr>
<tr><td><b>3. Luyện tập</b><br/>(13 phút)</td><td>Bài 1: Tính nhẩm. Bài 2: Số? (điền vào ô trống). Bài 3: Mỗi hộp có 6 cái bánh. Hỏi 4 hộp có bao nhiêu cái bánh?</td><td>Làm bảng con, đổi chéo kiểm tra; trình bày bài giải bài 3: 6 × 4 = 24 (cái bánh).</td></tr>
<tr><td><b>4. Vận dụng</b><br/>(5 phút)</td><td>Tìm trong lớp những đồ vật có 6 phần (ví dụ: 6 chân con kiến, hộp 6 bút màu). Nhận xét tiết học.</td><td>Nêu ví dụ thực tế, đặt phép nhân tương ứng.</td></tr></table>
<h2>IV. ĐIỀU CHỈNH SAU BÀI DẠY</h2>
<div class="line"></div><div class="line"></div><div class="line"></div></div>`,
  },
  {
    file: "phieu-bai-tap-tu-chi-su-vat-tieng-viet-2.pdf",
    html: `<div class="page"><div class="brand"><span>Kho Học Liệu Số · Phiếu bài tập</span><span>Tiếng Việt 2 · Cánh Diều</span></div>
<h1>PHIẾU BÀI TẬP: TỪ CHỈ SỰ VẬT</h1>
<div class="meta"><span><b>Họ và tên:</b> ............................................</span><span><b>Lớp:</b> 2 ......</span><span><b>Ngày:</b> ....../....../......</span></div>
<div class="box"><b>Ghi nhớ:</b> Từ chỉ sự vật là từ gọi tên người, con vật, đồ vật, cây cối… Ví dụ: <i>học sinh, con mèo, cái bàn, cây bàng</i>.</div>
<div class="ex"><b>Bài 1.</b> Khoanh tròn các từ chỉ sự vật:<br/>${["quyển vở", "chạy", "con gà", "xanh biếc", "cô giáo", "hát", "cây phượng", "cái bảng", "vui vẻ"].map((w) => `<span class="pill">${w}</span>`).join("")}</div>
<div class="ex"><b>Bài 2.</b> Xếp các từ sau vào nhóm thích hợp: <i>bác sĩ, con trâu, cái cặp, cây xoài, bạn Nam, chiếc thuyền, con bướm, hoa hồng</i>.
<table><tr><th>Chỉ người</th><th>Chỉ con vật</th><th>Chỉ đồ vật</th><th>Chỉ cây cối</th></tr><tr><td style="height:70px"></td><td></td><td></td><td></td></tr></table></div>
<div class="ex"><b>Bài 3.</b> Viết 3 từ chỉ đồ vật em thường dùng ở lớp học:</div><div class="line"></div><div class="line"></div>
<div class="ex"><b>Bài 4.</b> Đặt một câu có từ chỉ sự vật vừa tìm được ở Bài 3:</div><div class="line"></div><div class="line"></div>
<div class="box" style="border-color:#f59e0b"><b>Tự đánh giá:</b> Em làm được ⭐⭐⭐ / ⭐⭐ / ⭐ (tô màu số sao)</div></div>`,
  },
  {
    file: "khbd-khoa-hoc-4-tinh-chat-cua-nuoc.pdf",
    html: `<div class="page"><div class="brand"><span>Kho Học Liệu Số · Bản nháp riêng tư</span><span>Khoa học 4 · Kết nối tri thức</span></div>
<h1>KẾ HOẠCH BÀI DẠY – KHOA HỌC 4<br/>Bài 1: Tính chất của nước và nước với cuộc sống (Tiết 1)</h1>
<div class="meta"><span><b>Chủ đề 1:</b> Chất</span><span><b>Thời lượng:</b> 35 phút</span><span><b>Trạng thái:</b> Bản nháp</span></div>
<h2>I. YÊU CẦU CẦN ĐẠT</h2><p>Quan sát và làm thí nghiệm để phát hiện một số tính chất của nước: không màu, không mùi, không vị, không có hình dạng nhất định; chảy từ cao xuống thấp, chảy lan ra khắp mọi phía; thấm qua một số vật và hoà tan một số chất.</p>
<h2>II. ĐỒ DÙNG</h2><p>Cốc thủy tinh, nước lọc, sữa, đường, muối, cát, khăn bông, giấy báo, khay nhựa.</p>
<h2>III. TIẾN TRÌNH</h2><table><tr><th style="width:24%">Hoạt động</th><th>Nội dung</th></tr>
<tr><td>1. Mở đầu (5')</td><td>Câu đố về nước; HS chia sẻ hiểu biết “Nước có ở đâu?”.</td></tr>
<tr><td>2. Hình thành kiến thức (20')</td><td>Thí nghiệm nhóm 4: so sánh cốc nước – cốc sữa; đổ nước lên khay nghiêng; thấm nước bằng khăn bông, giấy báo, túi ni lông; hoà tan đường, muối, cát.</td></tr>
<tr><td>3. Luyện tập – vận dụng (10')</td><td>Giải thích vì sao mái nhà thường dốc; vì sao áo mưa làm bằng ni lông.</td></tr></table>
<p style="color:#b45309;margin-top:14px"><i>Ghi chú riêng: bổ sung video thí nghiệm, chỉnh thời lượng HĐ2.</i></p></div>`,
  },
];

/* ------------------------------------------------------------------ */
/* 4. ZIP thẻ chữ cái                                                  */
/* ------------------------------------------------------------------ */
function buildZip() {
  const letters = "a ă â b c d đ e ê g h i k l m n o ô ơ p q r s t u ư v x y".split(" ");
  const colors = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#0f766e", "#e11d48"];
  const entries = {
    "HUONG-DAN.txt": strToU8(
      "BO THE CHU CAI TIENG VIET LOP 1\r\n\r\n- 29 the chu cai dang SVG (in kho A5, ro net o moi kich thuoc).\r\n- Goi y: in 2 ban, cat roi, dung cho tro choi 'Ghep chu thanh van'.\r\n- Nguon: Kho Hoc Lieu So - chia se mien phi cho muc dich giao duc.\r\n",
    ),
  };
  letters.forEach((l, i) => {
    const c = colors[i % colors.length];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="594" viewBox="0 0 420 594"><rect width="420" height="594" rx="36" fill="#fff"/><rect x="18" y="18" width="384" height="558" rx="26" fill="${c}"/><text x="210" y="380" font-family="Segoe UI, Arial, sans-serif" font-size="300" font-weight="700" fill="#fff" text-anchor="middle">${l}</text></svg>`;
    entries[`the-chu-cai/${String(i + 1).padStart(2, "0")}-${l.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace("đ", "dd")}.svg`] = strToU8(svg);
  });
  fs.writeFileSync(path.join(FILES, "the-chu-cai-va-van-tieng-viet-1.zip"), zipSync(entries, { level: 9 }));
}

/* ------------------------------------------------------------------ */
async function main() {
  for (const g of games) await buildPptx(g);
  buildZip();

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const previewSets = [
    ...previewsFor(games[0], "rung-chuong-vang"),
    ...previewsFor(games[1], "o-cua-bi-mat"),
  ];
  for (const p of previewSets) {
    await page.setContent(p.html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const png = await page.screenshot({ type: "png" });
    await sharp(png).webp({ quality: 82 }).toFile(path.join(GALLERY, `${p.name}.webp`));
  }
  for (const d of docs) {
    await page.setContent(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>${docCss}</style></head><body>${d.html}</body></html>`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({ path: path.join(FILES, d.file), format: "A4", margin: { top: "16mm", bottom: "16mm", left: "14mm", right: "14mm" }, printBackground: true });
  }
  await browser.close();

  const manifest = {};
  for (const f of fs.readdirSync(FILES)) manifest[f] = fs.statSync(path.join(FILES, f)).size;
  fs.mkdirSync(path.resolve("src/data"), { recursive: true });
  fs.writeFileSync(path.resolve("src/data/seed-manifest.json"), JSON.stringify(manifest, null, 2));
  console.log("Đã tạo file mẫu:", manifest);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
