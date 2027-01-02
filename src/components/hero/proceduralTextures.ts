import * as THREE from "three";

export interface HeroPBRTextureBundle {
  paperMap: THREE.CanvasTexture;
  paperBump: THREE.CanvasTexture;
  paperRoughness: THREE.CanvasTexture;
  coverBump: THREE.CanvasTexture;
  coverRoughness: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodRoughness: THREE.CanvasTexture;
  pedestalMap: THREE.CanvasTexture;
  pedestalBump: THREE.CanvasTexture;
  pedestalRoughness: THREE.CanvasTexture;
  dispose: () => void;
}

/** Deterministic pseudo-random helper so procedural textures stay crisp and consistent across renders */
function seededNoise(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  {
    isColor,
    repeat = [1, 1],
    anisotropy = 4,
  }: { isColor: boolean; repeat?: [number, number]; anisotropy?: number },
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = anisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tạo bộ Procedural CanvasTexture PBR nhẹ (256px–512px) theo chuẩn threejs-pbr-textures:
 * - Albedo dùng THREE.SRGBColorSpace
 * - Bump / Roughness dùng THREE.NoColorSpace (linear)
 * - Không phụ thuộc tải ảnh ngoài; gọi dispose() sạch khi unmount hoặc đổi theme
 */
export function createHeroPBRTextures(isDark: boolean, maxAnisotropy = 4): HeroPBRTextureBundle {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  /* 1. TRANG SÁCH / PHIẾU HỌC TẬP: giấy cotton mịn có dòng kẻ bài học mờ + bump & roughness */
  const paperW = 512;
  const paperH = 512;
  const paperColorCanvas = document.createElement("canvas");
  paperColorCanvas.width = paperW;
  paperColorCanvas.height = paperH;
  const pCtx = paperColorCanvas.getContext("2d")!;

  const paperGrad = pCtx.createLinearGradient(0, 0, paperW, 0);
  if (isDark) {
    paperGrad.addColorStop(0, "#D3E0EC");
    paperGrad.addColorStop(0.14, "#E8F0F8");
    paperGrad.addColorStop(0.88, "#EEF4FA");
    paperGrad.addColorStop(1, "#DCE7F2");
  } else {
    paperGrad.addColorStop(0, "#E7EFF7");
    paperGrad.addColorStop(0.14, "#FAFBFD");
    paperGrad.addColorStop(0.88, "#FFFFFF");
    paperGrad.addColorStop(1, "#EDF3F8");
  }
  pCtx.fillStyle = paperGrad;
  pCtx.fillRect(0, 0, paperW, paperH);

  // Sợi giấy cotton vi mô
  const randPaper = seededNoise(101);
  for (let i = 0; i < 3200; i++) {
    const x = randPaper() * paperW;
    const y = randPaper() * paperH;
    const alpha = 0.015 + randPaper() * 0.03;
    pCtx.fillStyle = randPaper() > 0.5 ? `rgba(15, 42, 66, ${alpha})` : `rgba(255, 255, 255, ${alpha * 1.4})`;
    pCtx.fillRect(x, y, 2 + randPaper() * 3, 1);
  }

  // Dải tiêu đề bài học màu lam nhẹ + dòng kẻ ô li / dòng kẻ vở Tiểu học tinh tế
  pCtx.fillStyle = isDark ? "rgba(0, 176, 240, 0.24)" : "rgba(0, 176, 240, 0.16)";
  pCtx.fillRect(36, 44, paperW - 72, 16);
  pCtx.strokeStyle = isDark ? "rgba(15, 42, 66, 0.16)" : "rgba(0, 119, 182, 0.14)";
  pCtx.lineWidth = 1.5;
  for (let y = 96; y <= paperH - 54; y += 34) {
    pCtx.beginPath();
    pCtx.moveTo(36, y);
    pCtx.lineTo(paperW - 36, y);
    pCtx.stroke();
  }
  // Lề đỏ dịu như vở Tiểu học
  pCtx.strokeStyle = "rgba(244, 63, 94, 0.16)";
  pCtx.lineWidth = 1.5;
  pCtx.beginPath();
  pCtx.moveTo(68, 36);
  pCtx.lineTo(68, paperH - 36);
  pCtx.stroke();

  const paperBumpCanvas = document.createElement("canvas");
  paperBumpCanvas.width = 256;
  paperBumpCanvas.height = 256;
  const pbCtx = paperBumpCanvas.getContext("2d")!;
  pbCtx.fillStyle = "#808080";
  pbCtx.fillRect(0, 0, 256, 256);
  const randPB = seededNoise(202);
  for (let i = 0; i < 4500; i++) {
    const v = Math.floor(110 + randPB() * 36);
    pbCtx.fillStyle = `rgb(${v},${v},${v})`;
    pbCtx.fillRect(randPB() * 256, randPB() * 256, 2, 1);
  }
  // Hằn nhẹ các dòng kẻ
  pbCtx.strokeStyle = "rgba(108, 108, 108, 0.45)";
  pbCtx.lineWidth = 1;
  for (let y = 48; y <= 230; y += 17) {
    pbCtx.beginPath();
    pbCtx.moveTo(16, y);
    pbCtx.lineTo(240, y);
    pbCtx.stroke();
  }

  const paperRoughCanvas = document.createElement("canvas");
  paperRoughCanvas.width = 256;
  paperRoughCanvas.height = 256;
  const prCtx = paperRoughCanvas.getContext("2d")!;
  prCtx.fillStyle = "#C6C6C6"; // ~0.78 độ nhám giấy tự nhiên
  prCtx.fillRect(0, 0, 256, 256);
  const randPR = seededNoise(303);
  for (let i = 0; i < 3000; i++) {
    const v = Math.floor(182 + randPR() * 44);
    prCtx.fillStyle = `rgb(${v},${v},${v})`;
    prCtx.fillRect(randPR() * 256, randPR() * 256, 3, 2);
  }

  /* 2. BÌA SÁCH & MẢNH GHÉP: vân vải dệt chéo / đất nặn mịn (micro-grain) */
  const coverBumpCanvas = document.createElement("canvas");
  coverBumpCanvas.width = 256;
  coverBumpCanvas.height = 256;
  const cbCtx = coverBumpCanvas.getContext("2d")!;
  cbCtx.fillStyle = "#808080";
  cbCtx.fillRect(0, 0, 256, 256);
  // Sợi vải dệt mịn hai chiều
  for (let y = 0; y < 256; y += 4) {
    cbCtx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";
    cbCtx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 4) {
    cbCtx.fillStyle = x % 8 === 0 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)";
    cbCtx.fillRect(x, 0, 2, 256);
  }
  const randCB = seededNoise(404);
  for (let i = 0; i < 2400; i++) {
    const v = Math.floor(114 + randCB() * 28);
    cbCtx.fillStyle = `rgb(${v},${v},${v})`;
    cbCtx.fillRect(randCB() * 256, randCB() * 256, 2, 2);
  }

  const coverRoughCanvas = document.createElement("canvas");
  coverRoughCanvas.width = 256;
  coverRoughCanvas.height = 256;
  const crCtx = coverRoughCanvas.getContext("2d")!;
  crCtx.fillStyle = "#9C9C9C"; // ~0.61 satin matte cloth-bound
  crCtx.fillRect(0, 0, 256, 256);
  const randCR = seededNoise(505);
  for (let i = 0; i < 2800; i++) {
    const v = Math.floor(136 + randCR() * 48);
    crCtx.fillStyle = `rgb(${v},${v},${v})`;
    crCtx.fillRect(randCR() * 256, randCR() * 256, 3, 2);
  }

  /* 3. BÚT CHÌ GỖ SƠN MỜ: vân gỗ chạy dọc thân bút + độ nhám gỗ sơn */
  const woodColorCanvas = document.createElement("canvas");
  woodColorCanvas.width = 256;
  woodColorCanvas.height = 256;
  const wcCtx = woodColorCanvas.getContext("2d")!;
  const woodGrad = wcCtx.createLinearGradient(0, 0, 256, 0);
  woodGrad.addColorStop(0, "#F59E0B");
  woodGrad.addColorStop(0.5, "#FBBF24");
  woodGrad.addColorStop(1, "#F59E0B");
  wcCtx.fillStyle = woodGrad;
  wcCtx.fillRect(0, 0, 256, 256);
  const randWood = seededNoise(606);
  for (let i = 0; i < 90; i++) {
    const x = randWood() * 256;
    wcCtx.fillStyle = randWood() > 0.5 ? "rgba(180, 83, 9, 0.14)" : "rgba(255, 251, 235, 0.16)";
    wcCtx.fillRect(x, 0, 1 + randWood() * 2.5, 256);
  }

  const woodRoughCanvas = document.createElement("canvas");
  woodRoughCanvas.width = 256;
  woodRoughCanvas.height = 256;
  const wrCtx = woodRoughCanvas.getContext("2d")!;
  wrCtx.fillStyle = "#8A8A8A"; // ~0.54 sơn mờ satin
  wrCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    const v = Math.floor(118 + randWood() * 44);
    wrCtx.fillStyle = `rgb(${v},${v},${v})`;
    wrCtx.fillRect(randWood() * 256, 0, 2, 256);
  }

  /* 4. BỆ DIORAMA STUDIO PHA SỨ – LAM XÁM (threejs-terrain-blending cho studio) */
  const pedSize = 512;
  const pedColorCanvas = document.createElement("canvas");
  pedColorCanvas.width = pedSize;
  pedColorCanvas.height = pedSize;
  const pedCtx = pedColorCanvas.getContext("2d")!;

  const cx = pedSize / 2;
  const cy = pedSize / 2;
  const pedGrad = pedCtx.createRadialGradient(cx * 0.92, cy * 0.88, 18, cx, cy, pedSize * 0.52);
  if (isDark) {
    pedGrad.addColorStop(0, "#19304A");
    pedGrad.addColorStop(0.52, "#122338");
    pedGrad.addColorStop(0.84, "#0C1929");
    pedGrad.addColorStop(1, "#08121F");
  } else {
    pedGrad.addColorStop(0, "#FFFFFF");
    pedGrad.addColorStop(0.46, "#EEF5FB");
    pedGrad.addColorStop(0.82, "#DFEAf3");
    pedGrad.addColorStop(1, "#D2DCE6");
  }
  pedCtx.fillStyle = pedGrad;
  pedCtx.fillRect(0, 0, pedSize, pedSize);

  // Hạt khoáng sứ mờ (fine porcelain/terrazzo micro-speckle phá sự phẳng)
  const randPed = seededNoise(707);
  for (let i = 0; i < 4200; i++) {
    const x = randPed() * pedSize;
    const y = randPed() * pedSize;
    const r = 0.7 + randPed() * 1.4;
    if (isDark) {
      pedCtx.fillStyle = randPed() > 0.45 ? "rgba(56, 189, 248, 0.055)" : "rgba(216, 216, 216, 0.04)";
    } else {
      pedCtx.fillStyle = randPed() > 0.5 ? "rgba(0, 119, 182, 0.045)" : "rgba(15, 42, 66, 0.035)";
    }
    pedCtx.beginPath();
    pedCtx.arc(x, y, r, 0, Math.PI * 2);
    pedCtx.fill();
  }

  // Vòng đồng tâm điêu khắc mảnh trên bệ
  pedCtx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.18)" : "rgba(0, 176, 240, 0.18)";
  pedCtx.lineWidth = 2;
  pedCtx.beginPath();
  pedCtx.arc(cx, cy, pedSize * 0.34, 0, Math.PI * 2);
  pedCtx.stroke();

  const pedBumpCanvas = document.createElement("canvas");
  pedBumpCanvas.width = 256;
  pedBumpCanvas.height = 256;
  const pedBCtx = pedBumpCanvas.getContext("2d")!;
  pedBCtx.fillStyle = "#808080";
  pedBCtx.fillRect(0, 0, 256, 256);
  // Gợn đồng tâm nhẹ nhàng
  for (let r = 16; r < 124; r += 10) {
    pedBCtx.strokeStyle = r % 20 === 0 ? "rgba(148,148,148,0.45)" : "rgba(110,110,110,0.4)";
    pedBCtx.lineWidth = 2;
    pedBCtx.beginPath();
    pedBCtx.arc(128, 128, r, 0, Math.PI * 2);
    pedBCtx.stroke();
  }
  const randPBump = seededNoise(808);
  for (let i = 0; i < 2200; i++) {
    const v = Math.floor(118 + randPBump() * 24);
    pedBCtx.fillStyle = `rgb(${v},${v},${v})`;
    pedBCtx.fillRect(randPBump() * 256, randPBump() * 256, 2, 2);
  }

  const pedRoughCanvas = document.createElement("canvas");
  pedRoughCanvas.width = 256;
  pedRoughCanvas.height = 256;
  const pedRCtx = pedRoughCanvas.getContext("2d")!;
  const pedRGrad = pedRCtx.createRadialGradient(128, 128, 14, 128, 128, 128);
  // Tâm bệ bóng satin nhẹ (0.42), viền ngoài mờ mịn (0.76) để tạo chuyển tiếp tự nhiên
  pedRGrad.addColorStop(0, "#6B6B6B");
  pedRGrad.addColorStop(0.65, "#9A9A9A");
  pedRGrad.addColorStop(1, "#C2C2C2");
  pedRCtx.fillStyle = pedRGrad;
  pedRCtx.fillRect(0, 0, 256, 256);

  const paperMap = finalizeTexture(paperColorCanvas, { isColor: true, repeat: [1, 1], anisotropy: aniso });
  const paperBump = finalizeTexture(paperBumpCanvas, { isColor: false, repeat: [2, 2], anisotropy: aniso });
  const paperRoughness = finalizeTexture(paperRoughCanvas, { isColor: false, repeat: [2, 2], anisotropy: aniso });

  const coverBump = finalizeTexture(coverBumpCanvas, { isColor: false, repeat: [3, 3], anisotropy: aniso });
  const coverRoughness = finalizeTexture(coverRoughCanvas, { isColor: false, repeat: [3, 3], anisotropy: aniso });

  const woodMap = finalizeTexture(woodColorCanvas, { isColor: true, repeat: [1, 1], anisotropy: aniso });
  const woodRoughness = finalizeTexture(woodRoughCanvas, { isColor: false, repeat: [1, 1], anisotropy: aniso });

  const pedestalMap = finalizeTexture(pedColorCanvas, { isColor: true, repeat: [1, 1], anisotropy: aniso });
  const pedestalBump = finalizeTexture(pedBumpCanvas, { isColor: false, repeat: [1, 1], anisotropy: aniso });
  const pedestalRoughness = finalizeTexture(pedRoughCanvas, { isColor: false, repeat: [1, 1], anisotropy: aniso });

  return {
    paperMap,
    paperBump,
    paperRoughness,
    coverBump,
    coverRoughness,
    woodMap,
    woodRoughness,
    pedestalMap,
    pedestalBump,
    pedestalRoughness,
    dispose() {
      paperMap.dispose();
      paperBump.dispose();
      paperRoughness.dispose();
      coverBump.dispose();
      coverRoughness.dispose();
      woodMap.dispose();
      woodRoughness.dispose();
      pedestalMap.dispose();
      pedestalBump.dispose();
      pedestalRoughness.dispose();
    },
  };
}
