/** Redraws a picture as a JPEG whose longest side is at most `side` pixels. */
export async function toJpegCanvas(file: File, side: number) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, side / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d")!;
  // JPEG has no transparency; without this, clear areas turn black.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas;
}

/** A web-sized copy of a photo, so a large camera picture doesn't slow the site down. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const canvas = await toJpegCanvas(file, 1600);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Empty picture"))),
      "image/jpeg",
      0.88,
    ),
  );
}
