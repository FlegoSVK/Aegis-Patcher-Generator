/**
 * Generates a valid multi-resolution Windows .ico file (32x32, 48x48, 256x256 PNG-in-ICO)
 * directly inside the browser from an uploaded banner image or a clean monogram fallback.
 */

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

async function renderIconFramePng(
  size: number,
  img: HTMLImageElement | null,
  gameName: string,
  accentColor: string,
  bgColor: string
): Promise<Uint8Array> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const pad = Math.max(1, Math.round(size * 0.04));
  const inner = size - pad * 2;
  const radius = Math.round(inner * 0.22);

  ctx.save();
  drawRoundedRectPath(ctx, pad, pad, inner, inner, radius);
  ctx.clip();

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    // Center-crop square from banner
    const srcMin = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - srcMin) / 2;
    const sy = (img.naturalHeight - srcMin) / 2;
    ctx.drawImage(img, sx, sy, srcMin, srcMin, pad, pad, inner, inner);

    // Subtle dark edge shading for crisp contrast on light or dark Windows taskbars
    const vignette = ctx.createLinearGradient(0, pad, 0, pad + inner);
    vignette.addColorStop(0, 'rgba(255,255,255,0.12)');
    vignette.addColorStop(0.5, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = vignette;
    ctx.fillRect(pad, pad, inner, inner);
  } else {
    // Clean high-contrast geometric monogram emblem in theme colors
    const grad = ctx.createLinearGradient(pad, pad, pad + inner, pad + inner);
    grad.addColorStop(0, bgColor || '#141B12');
    grad.addColorStop(1, accentColor || '#3E4B37');
    ctx.fillStyle = grad;
    ctx.fillRect(pad, pad, inner, inner);

    // Top glass highlight
    const gloss = ctx.createLinearGradient(0, pad, 0, pad + inner * 0.55);
    gloss.addColorStop(0, 'rgba(255,255,255,0.22)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(pad, pad, inner, inner * 0.55);

    // Crisp initials
    const words = (gameName || 'AE')
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const initials =
      words.length >= 2
        ? (words[0][0] + words[1][0]).toUpperCase()
        : (words[0] || 'AE').slice(0, 2).toUpperCase();

    ctx.fillStyle = '#F5F7F2';
    ctx.font = `700 ${Math.round(inner * 0.44)}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials, size / 2, size / 2 + Math.round(size * 0.02));
  }

  ctx.restore();

  // Crisp subtle outer rim
  ctx.save();
  drawRoundedRectPath(ctx, pad + 0.5, pad + 0.5, inner - 1, inner - 1, radius);
  ctx.strokeStyle = accentColor || '#6C855E';
  ctx.lineWidth = Math.max(1, size * 0.035);
  ctx.stroke();
  ctx.restore();

  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encode failed'))), 'image/png');
  });
  const ab = await blob.arrayBuffer();
  return new Uint8Array(ab);
}

/**
 * Encodes 32x32, 48x48, and 256x256 PNG frames into a standard Windows .ICO binary.
 */
export async function generateWindowsIco(
  bannerDataUrl: string | null,
  gameName: string,
  accentColor: string,
  bgColor: string
): Promise<Uint8Array> {
  let loadedImg: HTMLImageElement | null = null;
  if (bannerDataUrl) {
    try {
      loadedImg = await loadImage(bannerDataUrl);
    } catch {
      loadedImg = null;
    }
  }

  const sizes = [32, 48, 256];
  const pngFrames: { size: number; bytes: Uint8Array }[] = [];
  for (const s of sizes) {
    const bytes = await renderIconFramePng(s, loadedImg, gameName, accentColor, bgColor);
    pngFrames.push({ size: s, bytes });
  }

  const count = pngFrames.length;
  const headerSize = 6;
  const dirEntrySize = 16;
  const totalMetaSize = headerSize + count * dirEntrySize;
  const totalPngBytes = pngFrames.reduce((sum, f) => sum + f.bytes.length, 0);

  const icoBuffer = new ArrayBuffer(totalMetaSize + totalPngBytes);
  const view = new DataView(icoBuffer);
  const out = new Uint8Array(icoBuffer);

  // ICONDIR header
  view.setUint16(0, 0, true); // Reserved
  view.setUint16(2, 1, true); // Type 1 = ICO
  view.setUint16(4, count, true); // Number of images

  let dataOffset = totalMetaSize;
  for (let i = 0; i < count; i++) {
    const frame = pngFrames[i];
    const entryOffset = headerSize + i * dirEntrySize;
    view.setUint8(entryOffset + 0, frame.size >= 256 ? 0 : frame.size);
    view.setUint8(entryOffset + 1, frame.size >= 256 ? 0 : frame.size);
    view.setUint8(entryOffset + 2, 0); // Color palette
    view.setUint8(entryOffset + 3, 0); // Reserved
    view.setUint16(entryOffset + 4, 1, true); // Color planes
    view.setUint16(entryOffset + 6, 32, true); // Bits per pixel
    view.setUint32(entryOffset + 8, frame.bytes.length, true); // Data size
    view.setUint32(entryOffset + 12, dataOffset, true); // Offset

    out.set(frame.bytes, dataOffset);
    dataOffset += frame.bytes.length;
  }

  return out;
}
