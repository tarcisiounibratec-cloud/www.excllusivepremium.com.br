import { AppointmentRecord, SERVICE_STAGES } from "../data/studioData";

export function toBrazilWhatsAppDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
    return digits;
  }
  const local = digits.slice(0, 11);
  return local.length >= 10 ? `55${local}` : "";
}

export function buildStageWhatsAppMessage(
  appointment: AppointmentRecord,
  stageIndex: number,
  originUrl: string
): string {
  const stageName = SERVICE_STAGES[stageIndex] ?? SERVICE_STAGES[0];
  const cleanOrigin = originUrl.replace(/\/+$/, "");
  const stagePhotos = appointment.stagePhotos?.[String(stageIndex)] ?? [];
  const latestCaption =
    [...stagePhotos]
      .reverse()
      .find((photo) => Boolean(photo.caption?.trim()))
      ?.caption?.trim() ?? "";

  const lines = [
    `Olá, ${appointment.clientName}! Aqui é a Excllusive Embelezamento Automotivo.`,
    ``,
    `Atualização exclusiva do seu veículo ${appointment.vehicleModel} (Placa ${appointment.plate}) — Protocolo ${appointment.protocol}:`,
    `Serviço: ${appointment.serviceName}`,
    `Etapa ${stageIndex + 1} de ${SERVICE_STAGES.length}: ${stageName}`,
  ];

  if (latestCaption) {
    lines.push(`Observação da etapa: ${latestCaption}`);
  }

  if (cleanOrigin) {
    lines.push(``, `Nosso site: ${cleanOrigin}`);
  }

  lines.push(``, `Excllusive · Seu carro novo de novo.`);
  return lines.join("\n");
}

export function buildStageWhatsAppUrl(
  appointment: AppointmentRecord,
  stageIndex: number,
  originUrl: string
): string | null {
  const waDigits = toBrazilWhatsAppDigits(appointment.phone);
  if (!waDigits) return null;
  const text = buildStageWhatsAppMessage(appointment, stageIndex, originUrl);
  return `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`;
}

export async function fetchImageAsPngBlob(imageUrl: string): Promise<Blob> {
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error("Não foi possível carregar a imagem da etapa.");
  }
  const sourceBlob = await response.blob();
  if (sourceBlob.type === "image/png") {
    return sourceBlob;
  }

  if (typeof document === "undefined" || typeof Image === "undefined") {
    return sourceBlob;
  }

  const objectUrl = URL.createObjectURL(sourceBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error("Não foi possível converter a imagem para envio."));
      el.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return sourceBlob;
    ctx.drawImage(img, 0, 0);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Falha ao preparar imagem PNG."));
        }
      }, "image/png");
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function copyStageImageToClipboard(
  imageUrl: string
): Promise<boolean> {
  if (
    typeof navigator === "undefined" ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== "function" ||
    typeof ClipboardItem === "undefined"
  ) {
    return false;
  }

  try {
    const item = new ClipboardItem({
      "image/png": fetchImageAsPngBlob(imageUrl),
    });
    await navigator.clipboard.write([item]);
    return true;
  } catch {
    return false;
  }
}

export async function shareStageImageWithText(
  imageUrl: string,
  fileName: string,
  title: string,
  text: string
): Promise<"shared" | "unsupported" | "cancelled"> {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.share !== "function"
  ) {
    return "unsupported";
  }

  try {
    const response = await fetch(imageUrl);
    if (!response.ok) return "unsupported";
    const blob = await response.blob();
    const ext = blob.type === "image/png" ? "png" : "jpg";
    const safeName = fileName.endsWith(`.${ext}`)
      ? fileName
      : `${fileName}.${ext}`;
    const file = new File([blob], safeName, {
      type: blob.type || "image/jpeg",
    });

    if (
      typeof navigator.canShare === "function" &&
      !navigator.canShare({ files: [file] })
    ) {
      return "unsupported";
    }

    await navigator.share({
      title,
      text,
      files: [file],
    });
    return "shared";
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return "cancelled";
    }
    return "unsupported";
  }
}

