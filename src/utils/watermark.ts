import { STUDIO_INFO } from "../data/studioData";

export interface WatermarkPlacement {
  targetWidth: number;
  targetHeight: number;
  x: number;
  y: number;
  opacity: number;
}

export function computeWatermarkPlacement(
  canvasWidth: number,
  canvasHeight: number,
  logoNaturalWidth: number,
  logoNaturalHeight: number
): WatermarkPlacement {
  const safeCanvasW = Math.max(100, canvasWidth);
  const safeCanvasH = Math.max(100, canvasHeight);
  const aspect =
    logoNaturalWidth > 0 && logoNaturalHeight > 0
      ? logoNaturalWidth / logoNaturalHeight
      : 2.2;

  const targetWidth = Math.max(
    110,
    Math.min(Math.round(safeCanvasW * 0.28), 320)
  );
  const targetHeight = Math.max(36, Math.round(targetWidth / aspect));
  const marginX = Math.max(16, Math.round(safeCanvasW * 0.03));
  const marginY = Math.max(16, Math.round(safeCanvasH * 0.03));

  return {
    targetWidth,
    targetHeight,
    x: Math.max(marginX, safeCanvasW - targetWidth - marginX),
    y: Math.max(marginY, safeCanvasH - targetHeight - marginY),
    opacity: 0.72,
  };
}

export function isAcceptedImageFile(file: File): boolean {
  return (
    file.type === "image/jpeg" ||
    file.type === "image/png" ||
    file.type === "image/webp"
  );
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Não foi possível carregar a imagem."));
    img.src = src;
  });
}

function createTransparentGoldLogoCanvas(
  logoImg: HTMLImageElement
): HTMLCanvasElement | null {
  const w = logoImg.naturalWidth || logoImg.width;
  const h = logoImg.naturalHeight || logoImg.height;
  if (!w || !h) return null;

  const offscreen = document.createElement("canvas");
  offscreen.width = w;
  offscreen.height = h;
  const ctx = offscreen.getContext("2d");
  if (!ctx) return null;

  ctx.drawImage(logoImg, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Strip white/light background and preserve the gold Excllusive crown & wordmark
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a === 0) continue;

    const minChannel = Math.min(r, g, b);
    const maxChannel = Math.max(r, g, b);
    const saturation = maxChannel - minChannel;

    // White or near-white neutral pixel -> transparent
    if (minChannel > 218 && saturation < 28) {
      data[i + 3] = 0;
      continue;
    }

    // Smooth anti-aliased edge transparency + crisp Excllusive gold tint
    const darkness = (255 - minChannel) / 255;
    const chroma = saturation / 255;
    const strength = Math.min(1, Math.max(darkness, chroma * 1.45));

    if (strength < 0.08) {
      data[i + 3] = 0;
    } else {
      data[i] = 245;
      data[i + 1] = 184;
      data[i + 2] = 0;
      data[i + 3] = Math.round(Math.min(255, a * strength * 1.2));
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return offscreen;
}

export async function applyExcllusiveWatermarkToFile(
  file: File
): Promise<string> {
  if (!isAcceptedImageFile(file)) {
    throw new Error("Selecione uma imagem JPG, PNG ou WebP válida.");
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("A imagem deve ter no máximo 12 MB.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const baseImg = await loadImageElement(objectUrl);
    const maxDimension = 1280;
    const ratio = Math.min(
      1,
      maxDimension / Math.max(baseImg.naturalWidth, baseImg.naturalHeight)
    );
    const targetW = Math.max(320, Math.round(baseImg.naturalWidth * ratio));
    const targetH = Math.max(240, Math.round(baseImg.naturalHeight * ratio));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Navegador sem suporte para processamento de imagem.");
    }

    ctx.drawImage(baseImg, 0, 0, targetW, targetH);

    let stampedWithLogo = false;
    try {
      const logoImg = await loadImageElement(STUDIO_INFO.logoUrl);
      const transparentLogo = createTransparentGoldLogoCanvas(logoImg);
      if (transparentLogo) {
        const placement = computeWatermarkPlacement(
          targetW,
          targetH,
          transparentLogo.width,
          transparentLogo.height
        );

        // Subtle dark corner scrim behind watermark for readability on bright paint
        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 2;

        // Subtle centered translucent watermark
        ctx.globalAlpha = 0.16;
        const centerW = Math.round(targetW * 0.42);
        const centerH = Math.round(
          centerW * (transparentLogo.height / transparentLogo.width)
        );
        ctx.drawImage(
          transparentLogo,
          Math.round((targetW - centerW) / 2),
          Math.round((targetH - centerH) / 2),
          centerW,
          centerH
        );

        // Crisp bottom-right signature watermark
        ctx.globalAlpha = placement.opacity;
        ctx.drawImage(
          transparentLogo,
          placement.x,
          placement.y,
          placement.targetWidth,
          placement.targetHeight
        );
        ctx.restore();
        stampedWithLogo = true;
      }
    } catch {
      stampedWithLogo = false;
    }

    if (!stampedWithLogo) {
      ctx.save();
      ctx.font = `700 ${Math.max(16, Math.round(targetW * 0.028))}px sans-serif`;
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
      ctx.shadowBlur = 8;
      ctx.fillStyle = "rgba(245, 184, 0, 0.78)";
      ctx.fillText("EXCLLUSIVE", targetW - 20, targetH - 18);
      ctx.restore();
    }

    return canvas.toDataURL("image/jpeg", 0.86);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
