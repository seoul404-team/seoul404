import { asset } from "../../../shared/assets/room";

async function loadImage(name: string) {
  const img = new Image();
  img.src = asset(name === "seated" ? "cat.svg" : name + ".webp");
  await img.decode();
  return img;
}

export async function shareImage(count: string, stats: string) {
  const [room, cat, logo] = await Promise.all(["room", "seated", "logo"].map(loadImage));
  await Promise.all([
    document.fonts.load("700 16px Paperlogy", count),
    document.fonts.load("400 13px Pretendard", stats),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 1040;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 300, 520);
  ctx.drawImage(room, 85, 232, 260, 300, 20, 20, 260, 300);
  ctx.drawImage(cat, 102, 159, 96, 106);
  ctx.drawImage(logo, 20, 440);
  ctx.fillStyle = "#1c1c1e";
  ctx.letterSpacing = "-0.4px";
  ctx.font = "700 16px Paperlogy";
  ctx.fillText(count, 20, 357);
  ctx.fillStyle = "#636366";
  ctx.letterSpacing = "-0.26px";
  ctx.font = "400 13px Pretendard";
  ctx.fillText(stats, 20, 388);
  return canvas.toDataURL("image/png");
}
