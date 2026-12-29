/**
 * Sinh ảnh bìa & ảnh minh họa dạng SVG (vector, nét sắc trên máy chiếu, dung lượng vài KB)
 * cho bộ học liệu mẫu. Chạy: node scripts/seed-art.mjs
 */
import fs from "node:fs";
import path from "node:path";

const OUT_COVERS = path.resolve("public/seed/covers");
const OUT_GALLERY = path.resolve("public/seed/gallery");
fs.mkdirSync(OUT_COVERS, { recursive: true });
fs.mkdirSync(OUT_GALLERY, { recursive: true });

const W = 1280;
const H = 800;

function frame(bg1, bg2, body, { title = "Học liệu", extraDefs = "" } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">
<title>${title}</title>
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient>
  <filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#0f172a" flood-opacity="0.18"/></filter>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter>
  <radialGradient id="glow"><stop offset="0" stop-color="#fff7c2"/><stop offset="0.45" stop-color="#fde047" stop-opacity="0.85"/><stop offset="1" stop-color="#fde047" stop-opacity="0"/></radialGradient>
  ${extraDefs}
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<circle cx="120" cy="110" r="160" fill="#ffffff" opacity="0.28" filter="url(#soft)"/>
<circle cx="1160" cy="700" r="200" fill="#ffffff" opacity="0.22" filter="url(#soft)"/>
${body}
</svg>`;
}

const sparkle = (x, y, s = 1, c = "#fbbf24") =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -22 L6 -6 L22 0 L6 6 L0 22 L-6 6 L-22 0 L-6 -6 Z" fill="${c}"/>`;

const cloud = (x, y, s = 1, c = "#ffffff", o = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" opacity="${o}"><ellipse cx="0" cy="0" rx="70" ry="42"/><ellipse cx="60" cy="-22" rx="60" ry="50"/><ellipse cx="120" cy="2" rx="62" ry="40"/><rect x="0" y="0" width="120" height="40"/></g>`;

const star = (cx, cy, r, fill) => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.42;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(" ")}" fill="${fill}"/>`;
};

const flag = (x, y, w = 220, h = 146) =>
  `<g transform="translate(${x} ${y})"><path d="M0 0 C ${w * 0.3} -18, ${w * 0.6} 18, ${w} 0 L ${w} ${h} C ${w * 0.6} ${h + 18}, ${w * 0.3} ${h - 18}, 0 ${h} Z" fill="#da251d"/>${star(w / 2, h / 2, h * 0.3, "#ffde00")}</g>`;

const art = {};

/* 1. Bảng cửu chương */
art["covers/bang-cuu-chuong-vui-nhon"] = frame("#d1fae5", "#dbeafe", `
<g filter="url(#sh)"><rect x="110" y="150" width="620" height="440" rx="26" fill="#a16207"/><rect x="134" y="174" width="572" height="392" rx="14" fill="#14532d"/></g>
${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => `<circle cx="${230 + c * 120}" cy="${250 + r * 110}" r="36" fill="${["#fbbf24", "#f472b6", "#60a5fa", "#4ade80"][c]}"/>`).join("")).join("")}
<rect x="170" y="560" width="500" height="20" rx="8" fill="#854d0e"/><rect x="560" y="548" width="70" height="16" rx="4" fill="#f8fafc"/>
<g filter="url(#sh)">
 <rect x="830" y="470" width="150" height="150" rx="22" fill="#ef4444"/><text x="905" y="572" font-family="Arial, sans-serif" font-size="96" font-weight="700" fill="#fff" text-anchor="middle">3</text>
 <rect x="990" y="470" width="150" height="150" rx="22" fill="#3b82f6"/><text x="1065" y="572" font-family="Arial, sans-serif" font-size="96" font-weight="700" fill="#fff" text-anchor="middle">×</text>
 <rect x="910" y="310" width="150" height="150" rx="22" fill="#f59e0b"/><text x="985" y="412" font-family="Arial, sans-serif" font-size="96" font-weight="700" fill="#fff" text-anchor="middle">4</text>
 <rect x="960" y="150" width="150" height="150" rx="22" fill="#10b981"/><text x="1035" y="252" font-family="Arial, sans-serif" font-size="80" font-weight="700" fill="#fff" text-anchor="middle">12</text>
</g>
${sparkle(820, 200, 1.4)}${sparkle(1180, 380, 1, "#f472b6")}${sparkle(770, 660, 0.9, "#60a5fa")}
`, { title: "Bảng cửu chương vui nhộn" });

/* 2. Phân số */
const pie = (cx, cy, r, n, colors) => {
  let s = `<circle cx="${cx}" cy="${cy}" r="${r + 14}" fill="#fde68a"/>`;
  for (let i = 0; i < n; i++) {
    const a0 = (2 * Math.PI * i) / n - Math.PI / 2;
    const a1 = (2 * Math.PI * (i + 1)) / n - Math.PI / 2;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    s += `<path d="M${cx} ${cy} L${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${n === 1 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${colors[i % colors.length]}" stroke="#fff" stroke-width="8"/>`;
  }
  return `<g filter="url(#sh)">${s}</g>`;
};
art["covers/gioi-thieu-phan-so-phet"] = frame("#ffedd5", "#ede9fe", `
${pie(250, 330, 150, 2, ["#f97316", "#fdba74"])}
${pie(640, 300, 150, 3, ["#8b5cf6", "#c4b5fd", "#c4b5fd"])}
${pie(1030, 330, 150, 4, ["#10b981", "#6ee7b7", "#6ee7b7", "#6ee7b7"])}
<g filter="url(#sh)">
 <rect x="140" y="560" width="1000" height="56" rx="14" fill="#ffffff"/>
 <rect x="140" y="560" width="500" height="56" rx="14" fill="#f97316"/>
 <rect x="140" y="640" width="1000" height="56" rx="14" fill="#ffffff"/>
 ${[0, 1, 2, 3].map((i) => `<rect x="${140 + i * 250 + 4}" y="644" width="242" height="48" rx="10" fill="${i === 0 ? "#10b981" : "#d1fae5"}"/>`).join("")}
</g>
${sparkle(450, 130, 1.1)}${sparkle(860, 520, 0.8, "#8b5cf6")}
`, { title: "Giới thiệu phân số" });

/* 3. Các trạng thái của chất */
const beaker = (x, inner) => `<g filter="url(#sh)"><path d="M${x} 210 h220 v320 a40 40 0 0 1 -40 40 h-140 a40 40 0 0 1 -40 -40 Z" fill="#ffffff" fill-opacity="0.75" stroke="#94a3b8" stroke-width="6"/></g>${inner}<rect x="${x - 14}" y="196" width="248" height="22" rx="10" fill="#cbd5e1"/>`;
const ball = (x, y, c = "#3b82f6", r = 20) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - 6}" cy="${y - 6}" r="${r * 0.3}" fill="#fff" opacity="0.6"/>`;
let solid = "";
for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) solid += ball(200 + c * 46, 400 + r * 42, "#60a5fa");
let liquid = `<path d="M530 400 h220 v130 a40 40 0 0 1 -40 40 h-140 a40 40 0 0 1 -40 -40 Z" fill="#bfdbfe" opacity="0.8"/>`;
[[560, 440], [610, 470], [660, 430], [705, 480], [580, 520], [640, 525], [700, 535], [600, 420], [680, 470]].forEach(([x, y]) => (liquid += ball(x, y, "#2563eb")));
let gas = "";
[[910, 250], [1010, 300], [960, 380], [1060, 440], [900, 480], [1000, 520], [1050, 250]].forEach(([x, y]) => (gas += ball(x, y, "#a78bfa")));
art["covers/trang-thai-cua-chat-mo-phong"] = frame("#e0f2fe", "#ede9fe", `
${beaker(170, solid)}${beaker(530, liquid)}${beaker(890, gas)}
<path d="M960 690 c-20 -40 30 -60 20 -100 c40 30 50 70 30 100 Z" fill="#f97316"/><path d="M975 690 c-6 -20 14 -30 10 -50 c18 16 22 34 12 50 Z" fill="#fde047"/>
<rect x="880" y="690" width="240" height="22" rx="10" fill="#475569"/>
<path d="M940 200 q20 -40 0 -80 M1000 190 q20 -40 0 -80 M1060 200 q20 -40 0 -80" stroke="#a78bfa" stroke-width="8" fill="none" stroke-linecap="round" opacity="0.7"/>
`, { title: "Các trạng thái của chất" });

/* 4. Mạch điện */
art["covers/lap-mach-dien-mot-chieu"] = frame("#fef9c3", "#ccfbf1", `
<circle cx="640" cy="230" r="190" fill="url(#glow)"/>
<path d="M300 560 V250 H560 M720 250 H980 V560 H760 M520 560 H300" stroke="#0f766e" stroke-width="16" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
<g filter="url(#sh)">
 <path d="M590 280 a70 70 0 1 1 100 0 v40 h-100 Z" fill="#fef08a" stroke="#ca8a04" stroke-width="6"/>
 <rect x="596" y="318" width="88" height="44" rx="8" fill="#94a3b8"/>
 <path d="M620 270 l20 -40 l20 40" stroke="#ca8a04" stroke-width="5" fill="none"/>
 <rect x="520" y="520" width="240" height="84" rx="16" fill="#1e293b"/><rect x="760" y="542" width="20" height="40" rx="4" fill="#64748b"/>
 <rect x="530" y="530" width="110" height="64" rx="10" fill="#f59e0b"/>
 <circle cx="300" cy="400" r="58" fill="#ffffff" stroke="#0f766e" stroke-width="8"/><path d="M300 400 l26 -30" stroke="#ef4444" stroke-width="7" stroke-linecap="round"/>
 <circle cx="980" cy="400" r="20" fill="#0f766e"/><path d="M980 400 L1050 350" stroke="#0f766e" stroke-width="14" stroke-linecap="round"/><circle cx="980" cy="470" r="20" fill="#0f766e"/>
</g>
${sparkle(450, 160, 0.9)}${sparkle(840, 140, 1.2)}
`, { title: "Lắp mạch điện một chiều" });

/* 5. Vòng tuần hoàn của nước */
art["covers/vong-tuan-hoan-cua-nuoc-tuong-tac"] = frame("#bae6fd", "#e0e7ff", `
<circle cx="170" cy="150" r="80" fill="#fbbf24"/><circle cx="170" cy="150" r="120" fill="#fde047" opacity="0.25"/>
${cloud(640, 170, 1.4, "#ffffff")}${cloud(900, 220, 1.1, "#e2e8f0")}
<path d="M960 300 l-16 60 M1010 300 l-16 60 M1060 300 l-16 60 M985 380 l-16 60 M1035 380 l-16 60" stroke="#3b82f6" stroke-width="8" stroke-linecap="round"/>
<path d="M640 520 L880 300 L1000 420 L1120 330 L1280 470 V800 H640 Z" fill="#15803d"/>
<path d="M800 380 L880 300 L940 360 Z" fill="#f8fafc"/>
<path d="M0 560 Q320 520 700 600 L700 800 H0 Z" fill="#0ea5e9"/>
<path d="M0 600 Q320 570 700 640" stroke="#7dd3fc" stroke-width="6" fill="none"/>
<path d="M1000 480 C 900 600, 800 600, 690 640" stroke="#38bdf8" stroke-width="22" fill="none" stroke-linecap="round"/>
<g stroke="#0369a1" stroke-width="7" fill="none" stroke-dasharray="4 16" stroke-linecap="round">
 <path d="M300 520 C 300 380, 420 260, 600 220"/>
 <path d="M1150 420 C 1220 560, 1100 640, 860 700"/>
</g>
<path d="M590 205 l20 18 l-26 8 z" fill="#0369a1"/>
`, { title: "Vòng tuần hoàn của nước" });

/* 6. Rung chuông vàng */
const kid = (x, y, c) => `<g transform="translate(${x} ${y})"><circle cx="0" cy="-60" r="34" fill="#fcd9b6"/><path d="M-34 -70 a34 34 0 0 1 68 0 q-34 -14 -68 0" fill="#1f2937"/><rect x="-44" y="-26" width="88" height="70" rx="26" fill="${c}"/><rect x="-46" y="-12" width="92" height="56" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="4"/></g>`;
art["covers/rung-chuong-vang-tieng-viet-3"] = frame("#7c3aed", "#db2777", `
<path d="M640 0 L380 800 H900 Z" fill="#fde68a" opacity="0.18"/>
<path d="M200 0 L60 800 H340 Z" fill="#fde68a" opacity="0.12"/><path d="M1080 0 L940 800 H1220 Z" fill="#fde68a" opacity="0.12"/>
<line x1="640" y1="0" x2="640" y2="120" stroke="#fde68a" stroke-width="10"/>
<g filter="url(#sh)">
 <path d="M640 120 c-110 0 -150 90 -150 190 c0 70 -30 110 -70 140 h440 c-40 -30 -70 -70 -70 -140 c0 -100 -40 -190 -150 -190 Z" fill="#facc15"/>
 <path d="M560 200 c-30 30 -40 80 -40 120" stroke="#fef9c3" stroke-width="18" fill="none" stroke-linecap="round" opacity="0.8"/>
 <rect x="410" y="440" width="460" height="34" rx="17" fill="#eab308"/>
 <circle cx="640" cy="500" r="36" fill="#ca8a04"/>
</g>
${kid(200, 720, "#0ea5e9")}${kid(380, 740, "#f97316")}${kid(900, 740, "#22c55e")}${kid(1080, 720, "#ef4444")}
${[[120, 120, "#fde047"], [300, 260, "#34d399"], [980, 140, "#60a5fa"], [1150, 300, "#fde047"], [820, 80, "#f472b6"], [460, 90, "#a5f3fc"]].map(([x, y, c], i) => `<rect x="${x}" y="${y}" width="22" height="12" rx="3" fill="${c}" transform="rotate(${i * 37} ${x} ${y})"/>`).join("")}
${sparkle(500, 160, 1.2, "#fef9c3")}${sparkle(800, 200, 0.9, "#fef9c3")}
`, { title: "Rung chuông vàng" });

/* 7. Ô cửa bí mật */
const door = (x, c, open = false) => `<g filter="url(#sh)"><path d="M${x} 640 V360 a95 95 0 0 1 190 0 V640 Z" fill="#7c2d12" opacity="0.25"/><path d="M${x + 10} 640 V362 a85 85 0 0 1 170 0 V640 Z" fill="${open ? "#fff7c2" : c}"/>${open ? `<circle cx="${x + 95}" cy="470" r="90" fill="url(#glow)"/>${star(x + 95, 470, 50, "#f59e0b")}<path d="M${x + 10} 640 V362 l-60 -20 V660 Z" fill="${c}"/>` : `<circle cx="${x + 150}" cy="510" r="12" fill="#fde68a"/><text x="${x + 95}" y="460" font-family="Arial, sans-serif" font-size="110" font-weight="700" fill="#ffffff" fill-opacity="0.9" text-anchor="middle">?</text>`}</g>`;
art["covers/o-cua-bi-mat-cong-tru-pham-vi-100"] = frame("#fef3c7", "#ede9fe", `
<rect x="40" y="250" width="1200" height="420" rx="30" fill="#fde7d4"/>
${Array.from({ length: 7 }, (_, r) => Array.from({ length: 12 }, (_, c) => `<rect x="${50 + c * 100 + (r % 2) * 50}" y="${262 + r * 58}" width="90" height="48" rx="8" fill="#fbd5b5" opacity="0.7"/>`).join("")).join("")}
${door(90, "#ef4444")}${door(320, "#3b82f6")}${door(550, "#22c55e", true)}${door(780, "#eab308")}${door(1010, "#a855f7")}
<rect x="30" y="640" width="1220" height="40" rx="14" fill="#92400e"/>
${sparkle(640, 170, 1.3)}${sparkle(240, 160, 0.8, "#a855f7")}${sparkle(1060, 150, 0.9, "#3b82f6")}
`, { title: "Ô cửa bí mật" });

/* 8. Điện Biên Phủ */
const helmet = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="0" r="22" fill="#3f2d1d"/><path d="M-34 -6 a34 30 0 0 1 68 0 Z" fill="#4d7c0f"/><rect x="-38" y="-8" width="76" height="8" rx="4" fill="#3f6212"/><path d="M-26 22 h52 l14 90 h-80 Z" fill="#4d7c0f"/><path d="M-40 -10 l-12 -20 M30 -18 l12 -22 M0 -34 l0 -18" stroke="#65a30d" stroke-width="6" stroke-linecap="round"/></g>`;
art["covers/chien-dich-dien-bien-phu-1954"] = frame("#fdba74", "#fda4af", `
<circle cx="900" cy="330" r="130" fill="#fef3c7" opacity="0.9"/>
<path d="M0 470 L180 320 L340 430 L520 280 L700 420 L900 300 L1080 420 L1280 330 V800 H0 Z" fill="#7c9a5b" opacity="0.6"/>
<path d="M0 560 L220 420 L420 540 L640 400 L860 540 L1080 430 L1280 520 V800 H0 Z" fill="#4d7c0f" opacity="0.85"/>
<path d="M0 800 L0 650 Q300 560 560 600 Q760 520 1000 610 Q1150 660 1280 620 V800 Z" fill="#365314"/>
<line x1="600" y1="580" x2="600" y2="230" stroke="#57534e" stroke-width="10" stroke-linecap="round"/>
${flag(604, 232, 260, 170)}
${helmet(470, 600, 1.2)}${helmet(720, 610, 1.15)}${helmet(360, 640, 1)}${helmet(840, 650, 1)}
<g fill="#1c1917" opacity="0.35"><path d="M120 300 l40 -10 l30 10 l-30 6 Z"/><path d="M1100 220 l40 -10 l30 10 l-30 6 Z"/></g>
`, { title: "Chiến dịch Điện Biên Phủ 1954" });

art["gallery/dien-bien-phu-keo-phao"] = frame("#bbf7d0", "#a7f3d0", `
<path d="M0 220 L240 120 L520 240 L800 100 L1080 210 L1280 150 V800 H0 Z" fill="#4d7c0f" opacity="0.35"/>
<path d="M0 800 L0 700 L1280 260 V800 Z" fill="#3f6212"/>
<path d="M0 720 L1280 280" stroke="#a16207" stroke-width="6" stroke-dasharray="30 18" opacity="0.6"/>
<g transform="translate(330 560) rotate(-19)">
 <rect x="0" y="-40" width="300" height="46" rx="20" fill="#44403c"/><rect x="250" y="-50" width="90" height="66" rx="12" fill="#292524"/>
 <circle cx="70" cy="30" r="52" fill="#57534e" stroke="#292524" stroke-width="10"/><circle cx="230" cy="30" r="52" fill="#57534e" stroke="#292524" stroke-width="10"/>
</g>
<path d="M640 430 L1100 270" stroke="#a16207" stroke-width="7"/><path d="M630 470 L1120 310" stroke="#a16207" stroke-width="7"/>
${helmet(760, 380, 0.9)}${helmet(880, 335, 0.9)}${helmet(1000, 300, 0.9)}${helmet(820, 420, 0.85)}${helmet(950, 375, 0.85)}${helmet(1080, 340, 0.85)}${helmet(260, 640, 0.9)}
<g fill="#65a30d"><circle cx="150" cy="420" r="70"/><circle cx="210" cy="460" r="60"/><circle cx="1180" cy="180" r="60"/></g>
`, { title: "Kéo pháo vào trận địa" });

art["gallery/dien-bien-phu-chien-thang"] = frame("#fde68a", "#fecaca", `
${Array.from({ length: 12 }, (_, i) => `<path d="M640 360 L${640 + 900 * Math.cos((i * Math.PI) / 6)} ${360 + 900 * Math.sin((i * Math.PI) / 6)} L${640 + 900 * Math.cos((i * Math.PI) / 6 + 0.2)} ${360 + 900 * Math.sin((i * Math.PI) / 6 + 0.2)} Z" fill="#ffffff" opacity="0.25"/>`).join("")}
<path d="M240 800 V600 Q640 470 1040 600 V800 Z" fill="#57534e"/>
<path d="M300 600 Q640 500 980 600" stroke="#78716c" stroke-width="16" fill="none"/>
<rect x="520" y="610" width="240" height="70" rx="12" fill="#292524"/>
<line x1="640" y1="560" x2="640" y2="140" stroke="#44403c" stroke-width="12" stroke-linecap="round"/>
${flag(646, 140, 330, 210)}
${helmet(470, 520, 1.2)}${helmet(800, 520, 1.2)}
<path d="M430 470 l-40 -70 M840 470 l40 -70" stroke="#4d7c0f" stroke-width="16" stroke-linecap="round"/>
${sparkle(260, 180, 1.2, "#ffffff")}${sparkle(1060, 220, 1, "#ffffff")}
`, { title: "Lá cờ chiến thắng trên nóc hầm" });

/* 9. Vòng đời của bướm */
const leaf = (x, y, s = 1, rot = 0, c = "#22c55e") => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0 0 C 60 -70, 180 -70, 240 0 C 180 70, 60 70, 0 0 Z" fill="${c}"/><path d="M0 0 H230" stroke="#15803d" stroke-width="5"/>${[50, 100, 150, 200].map((v) => `<path d="M${v} 0 l30 -28 M${v} 0 l30 28" stroke="#15803d" stroke-width="3"/>`).join("")}</g>`;
const caterpillar = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${i * 34}" cy="${i % 2 ? -6 : 0}" r="24" fill="${i % 2 ? "#84cc16" : "#65a30d"}"/><circle cx="${i * 34}" cy="${(i % 2 ? -6 : 0) - 4}" r="8" fill="#fde047"/>`).join("")}<circle cx="200" cy="-14" r="30" fill="#4d7c0f"/><circle cx="210" cy="-22" r="7" fill="#fff"/><circle cx="212" cy="-22" r="3.5" fill="#111"/><path d="M196 -42 l-6 -24 M214 -40 l8 -22" stroke="#365314" stroke-width="4" stroke-linecap="round"/></g>`;
const chrysalis = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 v24" stroke="#78350f" stroke-width="5"/><path d="M0 24 C 50 40, 46 140, 0 180 C -46 140, -50 40, 0 24 Z" fill="#84cc16"/><path d="M-20 70 Q0 80 20 70 M-24 110 Q0 122 24 110" stroke="#fde047" stroke-width="5" fill="none"/></g>`;
const butterfly = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C -40 -120, -170 -110, -150 -10 C -140 30, -60 30, 0 0 Z" fill="#f97316"/><path d="M0 0 C 40 -120, 170 -110, 150 -10 C 140 30, 60 30, 0 0 Z" fill="#f97316"/><path d="M0 6 C -40 20, -130 50, -90 110 C -60 140, -20 80, 0 6 Z" fill="#fb923c"/><path d="M0 6 C 40 20, 130 50, 90 110 C 60 140, 20 80, 0 6 Z" fill="#fb923c"/><circle cx="-90" cy="-50" r="16" fill="#fff7ed"/><circle cx="90" cy="-50" r="16" fill="#fff7ed"/><ellipse cx="0" cy="20" rx="12" ry="70" fill="#292524"/><path d="M-4 -46 q-20 -40 -40 -46 M4 -46 q20 -40 40 -46" stroke="#292524" stroke-width="5" fill="none"/></g>`;
const eggs = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${[[0, 0], [30, -8], [58, 4], [18, 24], [48, 28]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="14" ry="16" fill="#fef9c3" stroke="#eab308" stroke-width="3"/>`).join("")}</g>`;
const arrow = (d) => `<path d="${d}" stroke="#0f766e" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="2 22"/>`;
art["covers/vong-doi-cua-buom"] = frame("#ecfccb", "#e0e7ff", `
<circle cx="640" cy="400" r="270" fill="#ffffff" opacity="0.45"/>
${leaf(250, 210, 0.9, -10)}${eggs(320, 190, 1.1)}
${leaf(800, 190, 0.8, 15, "#4ade80")}${caterpillar(830, 180, 0.9)}
${chrysalis(1000, 470, 1.1)}<path d="M940 470 h120" stroke="#78350f" stroke-width="10" stroke-linecap="round"/>
${butterfly(330, 560, 0.95)}
${arrow("M560 160 C 680 120, 760 130, 800 160")}${arrow("M1060 300 C 1100 360, 1090 420, 1060 450")}${arrow("M930 660 C 800 720, 620 720, 500 660")}${arrow("M220 450 C 180 380, 200 300, 240 260")}
`, { title: "Vòng đời của bướm" });
art["gallery/vong-doi-buom-trung"] = frame("#dcfce7", "#f0fdf4", `${leaf(220, 420, 3.5, -8)}${eggs(560, 330, 3)}<circle cx="980" cy="200" r="22" fill="#ffffff" opacity="0.8"/><circle cx="1030" cy="260" r="12" fill="#ffffff" opacity="0.8"/>`, { title: "Giai đoạn 1: Trứng" });
art["gallery/vong-doi-buom-sau"] = frame("#fef9c3", "#dcfce7", `<path d="M0 600 C 400 560, 800 620, 1280 560" stroke="#78350f" stroke-width="26" fill="none"/>${leaf(700, 520, 2, -30)}${caterpillar(250, 520, 2.6)}`, { title: "Giai đoạn 2: Sâu non" });
art["gallery/vong-doi-buom-nhong"] = frame("#e0f2fe", "#dcfce7", `<path d="M200 130 H1080" stroke="#78350f" stroke-width="30" stroke-linecap="round"/>${leaf(860, 120, 1.4, 25, "#4ade80")}${chrysalis(560, 130, 3)}<circle cx="300" cy="520" r="80" fill="#ffffff" opacity="0.4" filter="url(#soft)"/>`, { title: "Giai đoạn 3: Nhộng" });
art["gallery/vong-doi-buom-truong-thanh"] = frame("#fce7f3", "#e0e7ff", `${butterfly(640, 400, 2.4)}${sparkle(240, 200, 1.2)}${sparkle(1060, 600, 1, "#f472b6")}`, { title: "Giai đoạn 4: Bướm trưởng thành" });

/* 10. Hệ Mặt Trời */
const planets = [
  [430, 10, "#a8a29e"], [520, 16, "#fcd34d"], [620, 18, "#3b82f6"], [710, 13, "#ef4444"],
  [840, 46, "#f59e0b"], [990, 38, "#fde68a"], [1110, 26, "#67e8f9"], [1210, 25, "#6366f1"],
];
const stars = (n, seed = 7) => {
  let s = "", x = seed;
  for (let i = 0; i < n; i++) {
    x = (x * 9301 + 49297) % 233280;
    const px = (x / 233280) * W;
    x = (x * 9301 + 49297) % 233280;
    const py = (x / 233280) * H;
    s += `<circle cx="${px.toFixed(0)}" cy="${py.toFixed(0)}" r="${(i % 3) + 1}" fill="#fff" opacity="${0.4 + (i % 5) * 0.12}"/>`;
  }
  return s;
};
art["covers/he-mat-troi-infographic"] = frame("#0b1e4a", "#1e1b4b", `
${stars(120)}
<circle cx="80" cy="400" r="260" fill="#fbbf24" opacity="0.25" filter="url(#soft)"/>
<circle cx="80" cy="400" r="230" fill="#f59e0b"/><circle cx="80" cy="400" r="200" fill="#fbbf24"/>
${planets.map(([x, r]) => `<ellipse cx="80" cy="400" rx="${x - 80}" ry="${(x - 80) * 0.18}" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2"/>`).join("")}
${planets.map(([x, r, c], i) => `<circle cx="${x}" cy="400" r="${r}" fill="${c}"/>${i === 5 ? `<ellipse cx="${x}" cy="400" rx="${r * 1.9}" ry="${r * 0.45}" fill="none" stroke="#fde68a" stroke-width="6"/>` : ""}${i === 2 ? `<path d="M${x - 10} ${400 - 8} q8 -6 14 2 q-4 10 -14 4 Z" fill="#22c55e"/>` : ""}`).join("")}
`, { title: "Hệ Mặt Trời" });
art["gallery/he-mat-troi-trai-dat"] = frame("#020617", "#172554", `
${stars(140, 31)}
<circle cx="560" cy="400" r="250" fill="#1d4ed8"/>
<path d="M430 260 q60 -40 120 0 q40 40 10 90 q-50 20 -40 70 q-20 50 -70 30 q-40 -60 -20 -110 q-30 -40 0 -80 Z" fill="#16a34a"/>
<path d="M600 380 q50 -20 90 20 q20 60 -30 90 q-40 10 -60 -40 Z" fill="#22c55e"/>
${cloud(470, 520, 0.7, "#ffffff", 0.7)}
<path d="M560 150 A250 250 0 0 1 560 650 A250 250 0 0 0 560 150 Z" fill="#000" opacity="0.45"/>
<path d="M560 150 A250 250 0 0 1 560 650 A150 250 0 0 1 560 150 Z" fill="#000" opacity="0.45"/>
<circle cx="1040" cy="230" r="70" fill="#d6d3d1"/><circle cx="1020" cy="215" r="14" fill="#a8a29e"/><circle cx="1060" cy="250" r="10" fill="#a8a29e"/>
`, { title: "Trái Đất và Mặt Trăng" });

/* 11. Cây xanh */
art["covers/cac-bo-phan-cua-cay"] = frame("#e0f2fe", "#f0fdf4", `
<circle cx="1110" cy="140" r="70" fill="#fbbf24"/>
<rect x="0" y="520" width="${W}" height="280" fill="#a16207"/><rect x="0" y="510" width="${W}" height="24" fill="#65a30d"/>
<g stroke="#fef3c7" stroke-width="9" fill="none" stroke-linecap="round"><path d="M640 530 V640 M640 600 l-80 70 M640 620 l90 80 M640 660 l-40 90 M600 650 l-60 20 M690 680 l60 -10"/></g>
<path d="M640 520 V240" stroke="#15803d" stroke-width="22" stroke-linecap="round"/>
${leaf(640, 440, 0.9, -25)}${leaf(640, 360, 0.85, 205)}${leaf(640, 300, 0.7, -35, "#4ade80")}
<g transform="translate(640 210)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-40" rx="26" ry="44" fill="#f472b6" transform="rotate(${a})"/>`).join("")}<circle r="22" fill="#fde047"/></g>
<circle cx="790" cy="380" r="34" fill="#ef4444"/><path d="M790 346 v-16" stroke="#15803d" stroke-width="6"/>
${[[200, 300], [260, 360], [230, 420]].map(([x, y]) => `<path d="M${x} ${y} q-12 18 0 26 q12 -8 0 -26 Z" fill="#38bdf8"/>`).join("")}
`, { title: "Các bộ phận của cây" });
art["gallery/cay-xanh-la"] = frame("#fef9c3", "#dcfce7", `
${Array.from({ length: 6 }, (_, i) => `<path d="M${1000 + i * 30} 0 L${600 + i * 60} 800" stroke="#fde047" stroke-width="18" opacity="0.25"/>`).join("")}
${leaf(170, 420, 3.9, -12)}
${[[900, 260], [960, 200], [1010, 150], [880, 180]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="none" stroke="#38bdf8" stroke-width="5"/>`).join("")}
`, { title: "Lá cây và quang hợp" });

/* 12–16. KHBD, phiếu, ZIP, riêng tư */
const paper = (x, y, w, h, rot = 0, inner = "") => `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})" filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#ffffff"/>${inner}</g>`;
const lines = (x, y, n, w, gap = 30, c = "#cbd5e1") => Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${y + i * gap}" width="${i % 3 === 2 ? w * 0.6 : w}" height="10" rx="5" fill="${c}"/>`).join("");
const pencil = (x, y, rot, c = "#f59e0b") => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="0" y="0" width="260" height="30" rx="4" fill="${c}"/><rect x="0" y="0" width="40" height="30" fill="#f472b6"/><path d="M260 0 L300 15 L260 30 Z" fill="#fde68a"/><path d="M288 10 L300 15 L288 20 Z" fill="#1f2937"/></g>`;
art["covers/khbd-toan-3-bang-nhan-6"] = frame("#ccfbf1", "#dbeafe", `
${paper(150, 120, 500, 600, -4, `<rect x="190" y="170" width="260" height="22" rx="8" fill="#0f766e"/>${lines(190, 230, 12, 420, 36)}`)}
${paper(560, 140, 460, 560, 5, `<rect x="600" y="190" width="200" height="22" rx="8" fill="#f59e0b"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${610 + (i % 3) * 120}" y="${260 + Math.floor(i / 3) * 110}" width="96" height="86" rx="12" fill="${["#99f6e4", "#fde68a", "#c4b5fd"][i % 3]}"/><text x="${658 + (i % 3) * 120}" y="${318 + Math.floor(i / 3) * 110}" font-family="Arial, sans-serif" font-size="40" font-weight="700" fill="#0f172a" text-anchor="middle">${6 * (i + 1)}</text>`).join("")}${lines(610, 500, 5, 340, 34)}`)}
${pencil(820, 650, -20)}
<g filter="url(#sh)"><circle cx="1110" cy="250" r="64" fill="#ef4444"/><path d="M1110 186 q10 -30 34 -34" stroke="#15803d" stroke-width="8" fill="none"/></g>
${[["#f97316", 1050, 450], ["#3b82f6", 1130, 480], ["#22c55e", 1080, 540]].map(([c, x, y]) => `<rect x="${x}" y="${y}" width="70" height="70" rx="12" fill="${c}" filter="url(#sh)"/>`).join("")}
`, { title: "Kế hoạch bài dạy Toán 3" });

art["covers/phieu-bai-tap-tu-chi-su-vat-tieng-viet-2"] = frame("#fce7f3", "#fef3c7", `
${paper(170, 110, 560, 620, -3, `
<rect x="210" y="150" width="240" height="22" rx="8" fill="#e11d48"/>
<g transform="translate(260 260)"><circle r="56" fill="#fdba74"/><path d="M-50 -30 l10 -50 l30 30 Z M50 -30 l-10 -50 l-30 30 Z" fill="#fdba74"/><circle cx="-20" cy="-6" r="7" fill="#111"/><circle cx="20" cy="-6" r="7" fill="#111"/><path d="M-10 18 q10 10 20 0" stroke="#111" stroke-width="4" fill="none"/></g>
<g transform="translate(460 250)"><path d="M-70 0 L0 -60 L70 0 Z" fill="#ef4444"/><rect x="-56" y="0" width="112" height="80" fill="#fde68a"/><rect x="-14" y="30" width="28" height="50" fill="#92400e"/></g>
<g transform="translate(640 250)"><rect x="-10" y="10" width="20" height="70" fill="#92400e"/><circle cy="-10" r="50" fill="#22c55e"/></g>
${[0, 1, 2].map((i) => `<rect x="${210 + i * 180}" y="360" width="150" height="46" rx="10" fill="none" stroke="#94a3b8" stroke-width="4" stroke-dasharray="10 8"/>`).join("")}
${lines(210, 450, 8, 470, 34)}`)}
${pencil(700, 620, -35, "#3b82f6")}${pencil(760, 680, -10, "#22c55e")}${pencil(820, 600, 15, "#e11d48")}
${sparkle(1040, 200, 1.4)}${sparkle(1140, 360, 0.9, "#e11d48")}
`, { title: "Phiếu bài tập Tiếng Việt 2" });

const card = (x, y, rot, c, txt) => `<g transform="rotate(${rot} ${x + 90} ${y + 110})" filter="url(#sh)"><rect x="${x}" y="${y}" width="180" height="220" rx="20" fill="#ffffff"/><rect x="${x + 12}" y="${y + 12}" width="156" height="196" rx="14" fill="${c}"/><text x="${x + 90}" y="${y + 150}" font-family="'Segoe UI', Arial, sans-serif" font-size="120" font-weight="700" fill="#ffffff" text-anchor="middle">${txt}</text></g>`;
art["covers/the-chu-cai-va-van-tieng-viet-1"] = frame("#fef9c3", "#dbeafe", `
${card(120, 150, -12, "#ef4444", "a")}${card(330, 120, -4, "#f59e0b", "ă")}${card(540, 140, 6, "#22c55e", "â")}${card(750, 130, -6, "#3b82f6", "b")}${card(960, 160, 10, "#a855f7", "c")}
<g filter="url(#sh)"><rect x="380" y="470" width="520" height="230" rx="40" fill="#0f766e"/><rect x="380" y="470" width="520" height="46" rx="20" fill="#115e59"/><rect x="420" y="486" width="440" height="12" rx="6" fill="#99f6e4"/><circle cx="860" cy="492" r="16" fill="#fbbf24"/></g>
${pencil(120, 600, -15, "#ef4444")}${pencil(920, 560, 20, "#22c55e")}
`, { title: "Thẻ chữ cái và vần Tiếng Việt" });

const glass = (x, h, c = "#93c5fd") => `<g filter="url(#sh)"><path d="M${x} 300 L${x + 20} 620 H${x + 160} L${x + 180} 300 Z" fill="#ffffff" fill-opacity="0.65" stroke="#94a3b8" stroke-width="5"/><path d="M${x + 4 + (300 - h) * 0} ${620 - h} L${x + 20} 620 H${x + 160} L${x + 176} ${620 - h} Z" fill="${c}" opacity="0.75"/></g>`;
art["covers/khbd-khoa-hoc-4-tinh-chat-cua-nuoc"] = frame("#e0f2fe", "#f5f3ff", `
${glass(160, 220)}${glass(420, 160, "#bae6fd")}
<g filter="url(#sh)"><path d="M720 260 h200 l30 90 v260 a20 20 0 0 1 -20 20 h-220 a20 20 0 0 1 -20 -20 v-260 Z" fill="#ffffff" fill-opacity="0.7" stroke="#94a3b8" stroke-width="5"/><path d="M950 330 q60 0 60 70 q0 60 -50 70" stroke="#94a3b8" stroke-width="12" fill="none"/></g>
<path d="M720 420 h230 v190 a20 20 0 0 1 -20 20 h-190 a20 20 0 0 1 -20 -20 Z" fill="#60a5fa" opacity="0.6"/>
${[[1040, 560], [1110, 600], [1060, 640]].map(([x, y]) => `<rect x="${x}" y="${y}" width="70" height="70" rx="12" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="5" transform="rotate(12 ${x + 35} ${y + 35})"/>`).join("")}
<path d="M560 140 q-14 22 0 32 q14 -10 0 -32 Z M600 190 q-10 16 0 24 q10 -8 0 -24 Z" fill="#38bdf8"/>
`, { title: "Tính chất của nước" });

const tile = (x, y, c, icon) => `<g filter="url(#sh)"><rect x="${x}" y="${y}" width="230" height="230" rx="28" fill="${c}"/>${icon}</g>`;
art["covers/duoi-hinh-bat-chu-nhap"] = frame("#312e81", "#7c3aed", `
${tile(250, 90, "#fde68a", `<g transform="translate(365 205)"><circle r="70" fill="#fb923c"/><path d="M-62 -30 l14 -60 l34 34 Z M62 -30 l-14 -60 l-34 34 Z" fill="#fb923c"/><circle cx="-24" cy="-8" r="9" fill="#111"/><circle cx="24" cy="-8" r="9" fill="#111"/></g>`)}
${tile(800, 90, "#bfdbfe", `<g transform="translate(915 205)"><circle cx="-40" cy="0" r="46" fill="none" stroke="#1d4ed8" stroke-width="20"/><rect x="0" y="-12" width="100" height="24" fill="#1d4ed8"/><rect x="60" y="0" width="16" height="40" fill="#1d4ed8"/></g>`)}
${tile(250, 470, "#e9d5ff", `<g transform="translate(365 585)"><path d="M20 -70 a75 75 0 1 0 0 140 a58 58 0 1 1 0 -140 Z" fill="#facc15"/></g>`)}
${tile(800, 470, "#bbf7d0", `<g transform="translate(915 585)"><path d="M-80 20 h160 l-30 40 h-100 Z" fill="#92400e"/><path d="M0 20 V-80 L60 0 Z" fill="#ffffff"/><path d="M-6 20 V-70 L-60 0 Z" fill="#f1f5f9"/></g>`)}
<circle cx="640" cy="400" r="150" fill="url(#glow)"/>
<g filter="url(#sh)"><rect x="525" y="285" width="230" height="230" rx="32" fill="#f59e0b"/><text x="640" y="465" font-family="Arial, sans-serif" font-size="190" font-weight="700" fill="#ffffff" text-anchor="middle">?</text></g>
`, { title: "Đuổi hình bắt chữ" });

let count = 0;
for (const [key, svg] of Object.entries(art)) {
  const file = path.resolve("public/seed", `${key}.svg`);
  fs.writeFileSync(file, svg.replace(/\n\s*\n/g, "\n"));
  count++;
}
console.log(`Đã tạo ${count} ảnh SVG trong public/seed/`);
