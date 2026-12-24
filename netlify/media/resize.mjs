export const heroWidth = 960;
export const galleryWidth = 640;

export async function openPhoto(bytes) {
  const { default: sharp } = await import("sharp");
  return sharp(bytes, { limitInputPixels: 40_000_000, failOn: "error" });
}

export function webPhoto(image, cap) {
  return image.clone().autoOrient()
    .resize(cap, cap, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 76, effort: 4 }).toBuffer({ resolveWithObject: true });
}
