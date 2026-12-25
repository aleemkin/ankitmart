/** A picture chosen on this device, before it's uploaded. */
export interface Picture {
  file: File;
  /** Shows it on the page. Free it with `closePicture`. */
  url: string;
  image: HTMLImageElement;
  /** In pixels, the way up it's seen. */
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Reads a chosen file. Fails when the browser can't show it as a picture. */
export async function openPicture(file: File): Promise<Picture> {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
  return { file, url, image, width: image.naturalWidth, height: image.naturalHeight };
}

export const closePicture = (picture: Picture) => URL.revokeObjectURL(picture.url);

/** Cuts `area` out of the picture and scales it to `size`. */
export async function cropPicture(
  { image }: Picture,
  area: Size & { x: number; y: number },
  size: Size,
): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't crop pictures");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, size.width, size.height);
  // The API saves it as WebP again, so this copy keeps nearly all of the quality. A browser that
  // can't write WebP makes a PNG.
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.95));
  if (!blob) throw new Error("The cropped picture couldn't be made");
  return new File([blob], "picture", { type: blob.type });
}
