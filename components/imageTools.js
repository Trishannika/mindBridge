"use client";

// components/imageTools.js
// Browser-only image handling. Re-encodes a picked JPEG/PNG through a canvas
// as JPEG (longest side 1024px, quality 0.8). Drawing to a canvas and
// exporting a new file drops all EXIF/GPS metadata from the original.

import { IMAGE_MAX_SIDE, IMAGE_QUALITY, MAX_IMAGE_DECODED_BYTES } from "../lib/attachments.js";

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * @param {File} file
 * @returns {Promise<{ data: string, thumbUrl: string, bytes: number }>}
 *   data: base64 JPEG without the data: prefix. thumbUrl: object URL (revoke when done).
 */
export async function reencodeImage(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, IMAGE_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; // PNG transparency becomes white in JPEG
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", IMAGE_QUALITY),
  );
  if (blob.size > MAX_IMAGE_DECODED_BYTES) throw new Error("too large");
  const data = await blobToBase64(blob);
  return { data, thumbUrl: URL.createObjectURL(blob), bytes: blob.size };
}

/** Reads a text file with FileReader (UTF-8). */
export function readTextFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file, "utf-8");
  });
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
