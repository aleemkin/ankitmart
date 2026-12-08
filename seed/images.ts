// Turns sample photos into shop pictures for `pnpm db:seed`.
import sharp from "sharp";

/**
 * A photo on a plain white or transparent background becomes a cut-out, like Blinkit's product
 * pictures: the background is made transparent and the item centred with a margin, so it sits
 * on whatever colour is behind it. Any other photo is cropped to fill the frame.
 */
export async function shopPhoto(buffer: Buffer, width: number, height: number): Promise<Buffer> {
  const source = sharp(buffer).rotate().resize(1200, 1200, { fit: "inside" });
  const flat = await source.clone().flatten({ background: "#ffffff" }).toBuffer();
  let image: Buffer;
  if (await onWhite(flat)) {
    const margin = Math.round(Math.min(width, height) * 0.08);
    image = await sharp(await cutOut(await source.clone().ensureAlpha().png().toBuffer()))
      .trim({ threshold: 1 })
      .resize(width - 2 * margin, height - 2 * margin, { fit: "inside" })
      .extend({ top: margin, bottom: margin, left: margin, right: margin, background: CLEAR })
      .resize(width, height, { fit: "contain", background: CLEAR })
      .png()
      .toBuffer();
  } else {
    image = await sharp(flat)
      .resize(width, height, { fit: "cover", position: sharp.strategy.attention })
      .jpeg({ quality: 90 })
      .toBuffer();
  }
  return image;
}

const CLEAR = { r: 255, g: 255, b: 255, alpha: 0 };

/**
 * Makes the white background around an item transparent: starting from the edges, every
 * connected near-white pixel is cleared, so white inside the item (a label, an egg) stays.
 */
async function cutOut(png: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const whiteish = (i: number) => {
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    return (
      (data[i + 3] ?? 0) < 20 ||
      (Math.min(r, g, b) > 225 && Math.max(r, g, b) - Math.min(r, g, b) < 25)
    );
  };
  const seen = new Uint8Array(width * height);
  const stack: number[] = [];
  for (let x = 0; x < width; x++) stack.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y++) stack.push(y * width, y * width + width - 1);
  while (stack.length) {
    const p = stack.pop() as number;
    if (seen[p] || !whiteish(p * 4)) continue;
    seen[p] = 1;
    data[p * 4 + 3] = 0;
    const x = p % width;
    if (x > 0) stack.push(p - 1);
    if (x < width - 1) stack.push(p + 1);
    if (p >= width) stack.push(p - width);
    if (p < width * (height - 1)) stack.push(p + width);
  }
  // Soften the cut edge a little so the item doesn't look jagged.
  const soft = await sharp(data, { raw: { width, height, channels: 4 } })
    .extractChannel(3)
    .blur(0.7)
    .raw()
    .toBuffer();
  for (let p = 0; p < width * height; p++) data[p * 4 + 3] = soft[p] ?? 255;
  return sharp(data, { raw: { width, height, channels: 4 } })
    .png()
    .toBuffer();
}

/** Whether nearly all of a photo's edge is white. */
async function onWhite(buffer: Buffer): Promise<boolean> {
  const size = 64;
  const { data, info } = await sharp(buffer)
    .resize(size, size, { fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  let white = 0;
  let edge = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (x > 2 && x < size - 3 && y > 2 && y < size - 3) continue;
      const i = (y * size + x) * info.channels;
      edge++;
      if ((data[i] ?? 0) > 228 && (data[i + 1] ?? 0) > 228 && (data[i + 2] ?? 0) > 228) white++;
    }
  }
  return white / edge >= 0.75;
}
