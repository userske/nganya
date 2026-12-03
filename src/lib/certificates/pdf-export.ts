import type { WinnerCertificateItem } from "@/components/admin/WinnerCertificatesTab";

const A4_W_PT = 841.89;
const A4_H_PT = 595.28;
const CANVAS_W = 2339; // 200 DPI A4 landscape
const CANVAS_H = 1654;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function drawCornerFiligree(ctx: CanvasRenderingContext2D, x: number, y: number, rotDeg: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotDeg * Math.PI) / 180);

  ctx.strokeStyle = "#18181b";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 140);
  ctx.lineTo(0, 26);
  ctx.quadraticCurveTo(0, 0, 26, 0);
  ctx.lineTo(140, 0);
  ctx.stroke();

  ctx.strokeStyle = "#b8860b";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, 140);
  ctx.lineTo(14, 34);
  ctx.quadraticCurveTo(14, 14, 34, 14);
  ctx.lineTo(140, 14);
  ctx.stroke();

  ctx.fillStyle = "#b8860b";
  ctx.beginPath();
  ctx.arc(28, 28, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawGoldSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  // Ribbons
  ctx.fillStyle = "#18181b";
  ctx.beginPath();
  ctx.moveTo(cx - 32, cy + 54);
  ctx.lineTo(cx - 52, cy + 116);
  ctx.lineTo(cx - 22, cy + 96);
  ctx.lineTo(cx - 6, cy + 120);
  ctx.lineTo(cx - 2, cy + 58);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#27272a";
  ctx.beginPath();
  ctx.moveTo(cx + 32, cy + 54);
  ctx.lineTo(cx + 52, cy + 116);
  ctx.lineTo(cx + 22, cy + 96);
  ctx.lineTo(cx + 6, cy + 120);
  ctx.lineTo(cx + 2, cy + 58);
  ctx.closePath();
  ctx.fill();

  // Outer gold foil circle
  const grad = ctx.createLinearGradient(cx - 65, cy - 65, cx + 65, cy + 65);
  grad.addColorStop(0, "#8a6116");
  grad.addColorStop(0.35, "#f3d27a");
  grad.addColorStop(0.65, "#b8860b");
  grad.addColorStop(1, "#7c5806");

  ctx.fillStyle = grad;
  ctx.strokeStyle = "#7c5806";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fffdf7";
  ctx.strokeStyle = "#8a6116";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#18181b";
  ctx.textAlign = "center";
  ctx.font = "800 13px Montserrat, Arial, sans-serif";
  ctx.fillText("OFFICIAL", cx, cy - 16);
  ctx.font = "900 28px Cinzel, Georgia, serif";
  ctx.fillText("2026", cx, cy + 12);
  ctx.fillStyle = "#451a03";
  ctx.font = "800 11px Montserrat, Arial, sans-serif";
  ctx.fillText("MOMBASA", cx, cy + 29);

  ctx.restore();
}

async function renderCertificateToJpegBytes(
  cert: WinnerCertificateItem,
  qrDataUrl: string,
  logoImg: HTMLImageElement | null
): Promise<Uint8Array> {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext("2d")!;

  // 1. Crisp white alabaster background
  const bgGrad = ctx.createRadialGradient(
    CANVAS_W / 2,
    CANVAS_H * 0.48,
    80,
    CANVAS_W / 2,
    CANVAS_H * 0.48,
    CANVAS_W * 0.6
  );
  bgGrad.addColorStop(0, "#fffdf8");
  bgGrad.addColorStop(1, "#ffffff");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // 2. Triple Architectural Borders
  ctx.strokeStyle = "#18181b";
  ctx.lineWidth = 6;
  ctx.strokeRect(56, 56, CANVAS_W - 112, CANVAS_H - 112);

  ctx.strokeStyle = "#b8860b";
  ctx.lineWidth = 3.5;
  ctx.strokeRect(72, 72, CANVAS_W - 144, CANVAS_H - 144);

  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(86, 86, CANVAS_W - 172, CANVAS_H - 172);

  // Corner ornaments
  drawCornerFiligree(ctx, 56, 56, 0);
  drawCornerFiligree(ctx, CANVAS_W - 56, 56, 90);
  drawCornerFiligree(ctx, 56, CANVAS_H - 56, -90);
  drawCornerFiligree(ctx, CANVAS_W - 56, CANVAS_H - 56, 180);

  // 3. Logo watermark backdrop
  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.18;
    const size = 1020;
    ctx.drawImage(logoImg, (CANVAS_W - size) / 2, (CANVAS_H - size) / 2, size, size);
    ctx.restore();
  }

  // 4. Header
  ctx.textAlign = "center";
  ctx.fillStyle = "#8a6116";
  ctx.font = "700 22px Montserrat, Arial, sans-serif";
  ctx.fillText("COASTAL NGANYA AWARDS  •  MOMBASA, KENYA  •  MMXXVI", CANVAS_W / 2, 225);

  ctx.fillStyle = "#18181b";
  ctx.font = "700 72px Cinzel, Georgia, serif";
  ctx.fillText("CERTIFICATE OF RECOGNITION", CANVAS_W / 2, 315);

  ctx.fillStyle = "#52525b";
  ctx.font = "italic 32px 'Cormorant Garamond', Georgia, serif";
  ctx.fillText("Honoring Coastal Street Engineering & Culture", CANVAS_W / 2, 375);

  // Gold horizontal accents
  ctx.strokeStyle = "#b8860b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(CANVAS_W / 2 - 420, 365);
  ctx.lineTo(CANVAS_W / 2 - 290, 365);
  ctx.moveTo(CANVAS_W / 2 + 290, 365);
  ctx.lineTo(CANVAS_W / 2 + 420, 365);
  ctx.stroke();

  // 5. Recipient Name (auto-scale for long names)
  const nameText = cert.nomineeName.toUpperCase();
  let nameSize = 86;
  ctx.font = `800 ${nameSize}px Cinzel, Georgia, serif`;
  while (ctx.measureText(nameText).width > CANVAS_W - 420 && nameSize > 44) {
    nameSize -= 4;
    ctx.font = `800 ${nameSize}px Cinzel, Georgia, serif`;
  }
  ctx.fillStyle = "#18181b";
  ctx.fillText(nameText, CANVAS_W / 2, 575);

  const nameW = Math.min(ctx.measureText(nameText).width + 100, CANVAS_W - 460);
  ctx.strokeStyle = "#e4e4e7";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(CANVAS_W / 2 - nameW / 2, 608);
  ctx.lineTo(CANVAS_W / 2 + nameW / 2, 608);
  ctx.stroke();

  let yCursor = 665;
  if (cert.subtitle) {
    ctx.fillStyle = "#71717a";
    ctx.font = "600 24px Montserrat, Arial, sans-serif";
    ctx.fillText(cert.subtitle.toUpperCase(), CANVAS_W / 2, 652);
    yCursor = 710;
  }

  // 6. Engraved Rank Plaque
  const rankText = cert.isSpecial
    ? `${cert.customRankShort || "SPECIAL RECOGNITION"}  ♦  ${cert.customRankFormal || "OFFICIAL 2026 HONOREE"}`
    : cert.rank === 1
    ? "1ST PLACE  ♦  OFFICIAL CATEGORY CHAMPION"
    : cert.rank === 2
    ? "2ND PLACE  ♦  FIRST RUNNER-UP"
    : "3RD PLACE  ♦  SECOND RUNNER-UP";
  const plaqueColor = cert.rank === 1 ? "#7c5806" : cert.rank === 2 ? "#334155" : "#6b310e";

  ctx.fillStyle = "#fffdf5";
  ctx.fillRect(CANVAS_W / 2 - 470, yCursor - 42, 940, 66);
  ctx.strokeStyle = plaqueColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(CANVAS_W / 2 - 470, yCursor - 42);
  ctx.lineTo(CANVAS_W / 2 + 470, yCursor - 42);
  ctx.moveTo(CANVAS_W / 2 - 470, yCursor + 24);
  ctx.lineTo(CANVAS_W / 2 + 470, yCursor + 24);
  ctx.stroke();

  ctx.fillStyle = plaqueColor;
  ctx.font = "800 24px Cinzel, Georgia, serif";
  ctx.fillText(rankText, CANVAS_W / 2, yCursor);

  // 7. Category & Year
  ctx.fillStyle = "#52525b";
  ctx.font = "italic 34px 'Cormorant Garamond', Georgia, serif";
  ctx.fillText(
    "In official recognition of outstanding achievement in the category of",
    CANVAS_W / 2,
    yCursor + 100
  );

  ctx.fillStyle = "#8a6116";
  ctx.font = "700 50px Cinzel, Georgia, serif";
  ctx.fillText(cert.categoryName.toUpperCase(), CANVAS_W / 2, yCursor + 170);

  ctx.fillStyle = "#71717a";
  ctx.font = "600 21px Montserrat, Arial, sans-serif";
  ctx.fillText(
    cert.isSpecial
      ? "2026 OFFICIAL EDITION  •  SPECIAL AWARD HONORING COASTAL NGANYA CULTURE  •  MAMBA VILLAGE, MOMBASA"
      : `2026 OFFICIAL EDITION  •  ${cert.votes.toLocaleString()} VERIFIED PUBLIC VOTES  •  MAMBA VILLAGE, MOMBASA`,
    CANVAS_W / 2,
    yCursor + 224
  );

  // 8. Footer: Signature, Gold Seal, QR
  const footerY = CANVAS_H - 185;

  // Signature left
  ctx.textAlign = "left";
  ctx.fillStyle = "#18181b";
  ctx.font = "46px 'Great Vibes', Georgia, cursive";
  ctx.fillText("Coastal Nganya Board", 160, footerY + 25);
  ctx.strokeStyle = "#18181b";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(160, footerY + 42);
  ctx.lineTo(540, footerY + 42);
  ctx.stroke();
  ctx.fillStyle = "#52525b";
  ctx.font = "700 18px Montserrat, Arial, sans-serif";
  ctx.fillText("EXECUTIVE COMMITTEE  •  MOMBASA", 160, footerY + 72);

  // Center Seal
  drawGoldSeal(ctx, CANVAS_W / 2, footerY - 12);
  ctx.textAlign = "center";
  ctx.fillStyle = "#52525b";
  ctx.font = "700 18px Montserrat, Arial, sans-serif";
  ctx.fillText(cert.serial, CANVAS_W / 2, footerY + 125);

  // Right QR
  const qrImg = qrDataUrl ? await loadImage(qrDataUrl) : null;
  const qrBoxSize = 156;
  const qrX = CANVAS_W - 160 - qrBoxSize;
  const qrY = footerY - 65;

  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#18181b";
  ctx.lineWidth = 3;
  ctx.fillRect(qrX, qrY, qrBoxSize, qrBoxSize);
  ctx.strokeRect(qrX, qrY, qrBoxSize, qrBoxSize);
  if (qrImg) {
    ctx.drawImage(qrImg, qrX + 8, qrY + 8, qrBoxSize - 16, qrBoxSize - 16);
  }

  ctx.textAlign = "right";
  ctx.fillStyle = "#8a6116";
  ctx.font = "800 18px Montserrat, Arial, sans-serif";
  ctx.fillText("VERIFY AUTHENTICITY", qrX - 20, qrY + 56);
  ctx.fillStyle = "#52525b";
  ctx.font = "500 17px Montserrat, Arial, sans-serif";
  ctx.fillText("Scan for Category, Position", qrX - 20, qrY + 84);
  ctx.fillText("& 2026 Participation Record", qrX - 20, qrY + 108);

  const dataUrl = canvas.toDataURL("image/jpeg", 0.94);
  const base64 = dataUrl.split(",")[1];
  return base64ToUint8Array(base64);
}

/**
 * Minimal PDF 1.4 writer wrapping high-DPI JPEG pages on A4 Landscape (841.89 x 595.28 pt).
 */
function buildMultiPagePdf(jpegPages: Uint8Array[]): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // 1-indexed PDF object offsets
  let bytePos = 0;

  const pushStr = (str: string) => {
    const b = encoder.encode(str);
    chunks.push(b);
    bytePos += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    bytePos += b.length;
  };

  pushStr("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  const pageObjIds: number[] = [];
  let nextId = 3; // 1 = Catalog, 2 = Pages

  const pageRecords: Array<{
    pageId: number;
    contentId: number;
    imgId: number;
    jpeg: Uint8Array;
  }> = [];

  for (const jpeg of jpegPages) {
    const pageId = nextId++;
    const contentId = nextId++;
    const imgId = nextId++;
    pageObjIds.push(pageId);
    pageRecords.push({ pageId, contentId, imgId, jpeg });
  }

  // Object 1: Catalog
  offsets[1] = bytePos;
  pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // Object 2: Pages
  offsets[2] = bytePos;
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjIds.length} >>\nendobj\n`
  );

  for (const rec of pageRecords) {
    // Page object
    offsets[rec.pageId] = bytePos;
    pushStr(
      `${rec.pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_W_PT} ${A4_H_PT}] /Resources << /XObject << /Im0 ${rec.imgId} 0 R >> >> /Contents ${rec.contentId} 0 R >>\nendobj\n`
    );

    // Content stream
    const stream = `q\n${A4_W_PT} 0 0 ${A4_H_PT} 0 0 cm\n/Im0 Do\nQ\n`;
    offsets[rec.contentId] = bytePos;
    pushStr(
      `${rec.contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}endstream\nendobj\n`
    );

    // Image XObject
    offsets[rec.imgId] = bytePos;
    pushStr(
      `${rec.imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${CANVAS_W} /Height ${CANVAS_H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${rec.jpeg.length} >>\nstream\n`
    );
    pushBytes(rec.jpeg);
    pushStr("\nendstream\nendobj\n");
  }

  const xrefPos = bytePos;
  const totalObjs = nextId;
  pushStr(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
  for (let i = 1; i < totalObjs; i++) {
    pushStr(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  const blobParts: BlobPart[] = chunks.map(
    (c) => c.buffer.slice(c.byteOffset, c.byteOffset + c.byteLength) as ArrayBuffer
  );
  return new Blob(blobParts, { type: "application/pdf" });
}

export async function downloadCertificatesPdf(
  items: WinnerCertificateItem[],
  qrMap: Record<string, string>,
  siteOrigin: string
): Promise<void> {
  if (typeof document !== "undefined" && (document as any).fonts?.ready) {
    await (document as any).fonts.ready;
  }

  const logoImg = await loadImage(`${siteOrigin}/logo-cna.png`);
  const jpegPages: Uint8Array[] = [];

  for (const item of items) {
    const bytes = await renderCertificateToJpegBytes(item, qrMap[item.nomineeId] || "", logoImg);
    jpegPages.push(bytes);
  }

  const pdfBlob = buildMultiPagePdf(jpegPages);
  const url = URL.createObjectURL(pdfBlob);
  const a = document.createElement("a");
  a.href = url;
  a.download =
    items.length === 1
      ? `CNA-2026-${items[0].nomineeName.replace(/[^a-z0-9]+/gi, "-")}.pdf`
      : `CNA-2026-Certificates-${items.length}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
