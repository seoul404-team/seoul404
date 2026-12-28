const size = 360;

// 원본은 보관하지 않는다. 가운데를 정사각형으로 잘라 프로필에 필요한 크기로만 줄인다.
export async function shrinkPhoto(file: File) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas unavailable");
  // 투명한 그림이 JPEG에서 검게 나오지 않게 한다.
  context.fillStyle = "white";
  context.fillRect(0, 0, size, size);
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}
