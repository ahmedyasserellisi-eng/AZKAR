import type { Dhikr } from "./types";

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Continue with the temporary textarea fallback.
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "true");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function wrapArabicText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  const paragraphs = text.split(/\n+/);

  paragraphs.forEach((paragraph) => {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push("");
      return;
    }

    let line = "";
    words.forEach((word) => {
      const candidate = line ? `${line} ${word}` : word;
      if (line && context.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    });
    if (line) lines.push(line);
  });

  return lines;
}

export async function createDhikrStoryImage(dhikr: Dhikr): Promise<Blob> {
  await document.fonts.ready;

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("تعذر تجهيز صورة المشاركة على هذا الجهاز.");

  const background = context.createLinearGradient(0, 0, 1080, 1920);
  background.addColorStop(0, "#14271d");
  background.addColorStop(1, "#203d2d");
  context.fillStyle = background;
  context.fillRect(0, 0, 1080, 1920);

  context.strokeStyle = "rgba(235, 224, 187, 0.36)";
  context.lineWidth = 2;
  roundedRect(context, 54, 54, 972, 1812, 34);
  context.stroke();
  context.strokeStyle = "rgba(235, 224, 187, 0.17)";
  context.lineWidth = 1;
  roundedRect(context, 72, 72, 936, 1776, 26);
  context.stroke();

  context.fillStyle = "#d8c48a";
  context.beginPath();
  context.arc(540, 250, 7, 0, Math.PI * 2);
  context.fill();

  const styles = getComputedStyle(document.body);
  const uiFontFamily = styles.getPropertyValue("--font-ui").trim() || "Tahoma, sans-serif";
  const fontFamily = styles.getPropertyValue("--font-reading").trim() || '"Noto Naskh Arabic", Tahoma, serif';

  context.direction = "rtl";
  context.textAlign = "center";
  context.fillStyle = "#e7d7a5";
  context.font = `500 34px ${uiFontFamily}`;
  context.fillText(dhikr.type === "morning" ? "أذكار الصباح" : "أذكار المساء", 540, 340);

  context.fillStyle = "rgba(238, 243, 235, 0.58)";
  context.font = `400 25px ${uiFontFamily}`;
  context.fillText("ذِكْرٌ مِنْ أَذْكَارِ الْيَوْم", 540, 410);

  let fontSize = 66;
  let lineHeight = 94;
  let lines: string[] = [];
  const maxWidth = 820;

  do {
    context.font = `500 ${fontSize}px ${fontFamily}`;
    lines = wrapArabicText(context, dhikr.text, maxWidth);
    if (lines.length * lineHeight <= 1080) break;
    fontSize -= 2;
    lineHeight = Math.round(fontSize * 1.42);
  } while (fontSize > 34);

  const contentHeight = lines.length * lineHeight;
  let y = Math.max(625, 1050 - contentHeight / 2);
  context.font = `500 ${fontSize}px ${fontFamily}`;
  context.fillStyle = "#fbfaf4";
  context.textAlign = "center";
  context.direction = "rtl";
  lines.forEach((line) => {
    context.fillText(line, 540, y, maxWidth);
    y += lineHeight;
  });

  context.fillStyle = "rgba(238, 243, 235, 0.68)";
  context.font = `400 24px ${uiFontFamily}`;
  context.fillText(dhikr.source, 540, 1645, 820);

  context.fillStyle = "#d8c48a";
  context.fillRect(470, 1710, 140, 2);
  context.fillStyle = "#e7d7a5";
  context.font = `600 30px ${uiFontFamily}`;
  context.fillText("أذكار", 540, 1780);
  context.fillStyle = "rgba(238, 243, 235, 0.52)";
  context.font = `400 19px ${uiFontFamily}`;
  context.fillText("رفيقك اليومي", 540, 1820);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("تعذر إنشاء صورة الذكر."));
    }, "image/png");
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
