// 편집 UI를 제외하고 현재 배치의 배경, 가구, 포포만 같은 순서로 그린다.
export async function roomCard(surface: HTMLElement): Promise<File> {
  const bounds = surface.getBoundingClientRect();
  if (!bounds.width || !bounds.height) throw new Error("Room is not visible");
  const ratio = surface.offsetWidth / bounds.width;
  const canvas = document.createElement("canvas");
  const props = Array.from(surface.querySelectorAll<HTMLElement>(".rm-stage > .rm-prop"));
  const bottom = Math.max(0, ...props.map(el => (el.getBoundingClientRect().bottom - bounds.top) * ratio));
  const w = surface.offsetWidth;
  const h = Math.min(surface.offsetHeight, Math.max(520, Math.ceil(bottom) + 42));
  canvas.width = w * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.scale(2, 2);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#c5c8d6";
  ctx.fillRect(0, 0, w, h);
  const images = new Map<string, Promise<HTMLImageElement>>();
  const load = (src: string) => {
    let pending = images.get(src);
    if (!pending) {
      const image = new Image();
      if (!src.startsWith("data:")) image.crossOrigin = "anonymous";
      image.src = src;
      pending = image.decode().then(() => image);
      images.set(src, pending);
    }
    return pending;
  };
  function box(el: Element) {
    const b = el.getBoundingClientRect();
    return [b.left - bounds.left, b.top - bounds.top, b.width, b.height].map(n => Math.round(n * ratio));
  }
  const number = (s: string, range: number) => parseFloat(s) * (s.endsWith("%") ? range / 100 : 1);
  const paint = (el: HTMLElement | SVGSVGElement): Promise<() => void> => {
    const style = getComputedStyle(el);
    const [x, y, width, height] = box(el);
    const mirror = style.transform.startsWith("matrix(-");
    if (el instanceof HTMLImageElement || el instanceof SVGSVGElement) {
      const fit = style.objectFit;
      let src: string;
      if (el instanceof SVGSVGElement) {
        const svg = el.cloneNode(true) as SVGSVGElement;
        svg.setAttribute("width", String(width * 2));
        svg.setAttribute("height", String(height * 2));
        src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
      } else src = el.currentSrc || el.src;
      return load(src).then(img => () => {
        ctx!.save();
        ctx!.translate(x + (mirror ? width : 0), y);
        if (mirror) ctx!.scale(-1, 1);
        ctx!.beginPath();
        ctx!.rect(0, 0, width, height);
        ctx!.clip();
        const scale = (fit === "cover" ? Math.max : Math.min)(width / img.width, height / img.height);
        const dw = fit === "fill" ? width : Math.round(img.width * scale);
        const dh = fit === "fill" ? height : Math.round(img.height * scale);
        ctx!.drawImage(img, Math.round((width - dw) / 2), Math.round((height - dh) / 2), dw, dh);
        ctx!.restore();
      });
    }
    const src = style.backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
    if (!src) return Promise.resolve(() => {});
    const [bw, bh] = style.backgroundSize.split(" ");
    const repeat = style.backgroundRepeat.includes("repeat-y") || style.backgroundRepeat === "no-repeat repeat";
    const [px, py, color] = [style.backgroundPositionX, style.backgroundPositionY, style.backgroundColor];
    const round = style.clipPath.startsWith("circle") || el.parentElement?.matches('[data-view]');
    const localWidth = el.offsetWidth, localHeight = el.offsetHeight;
    return load(src).then(img => () => {
      const dw = bw === "auto" ? img.width : number(bw, localWidth);
      const dh = !bh || bh === "auto" ? img.height * dw / img.width : number(bh, localHeight);
      if (!(dw > 0 && dh > 0 && width && height)) return;
      const left = number(px, localWidth - dw);
      ctx!.save();
      ctx!.translate(x, y);
      ctx!.scale(width / localWidth, height / localHeight);
      ctx!.beginPath();
      if (round) ctx!.arc(localWidth / 2, localHeight / 2, localWidth * .49, 0, Math.PI * 2);
      else ctx!.rect(0, 0, localWidth, localHeight);
      ctx!.clip();
      ctx!.fillStyle = color;
      ctx!.fillRect(0, 0, localWidth, localHeight);
      for (let top = number(py, localHeight - dh); top < localHeight; top += dh) {
        ctx!.drawImage(img, left, top, dw, dh);
        if (!repeat) break;
      }
      ctx!.restore();
    });
  };
  const hull = surface.firstElementChild;
  if (!hull) throw new Error("No scene");
  const layers = Array.from(hull.querySelectorAll<HTMLElement>("div, i, img"), paint);
  props.sort((a, b) => Number(a.style.zIndex) - Number(b.style.zIndex));
  for (const prop of props) {
    const item = prop.querySelector<HTMLElement | SVGSVGElement>("img, svg, .rm-object");
    if (!item) continue;
    const [x, y, width, height] = box(prop);
    const shadow = getComputedStyle(prop.querySelector("button")!, "::before");
    if (item instanceof HTMLImageElement && item.parentElement?.tagName === "SPAN") {
      layers.push(Promise.resolve(() => {
        ctx.fillStyle = "#302735"; ctx.fillRect(x, y, width, height);
        ctx.fillStyle = "#fff8e7"; ctx.fillRect(x + 3, y + 3, width - 6, height - 6);
      }));
    } else if (shadow.display !== "none" && shadow.content !== "none") {
      const pet = prop.classList.contains("rm-pet");
      layers.push(Promise.resolve(() => {
        ctx.fillStyle = "#17112f33";
        ctx.beginPath();
        ctx.ellipse(x + width / 2, y + height * (pet ? .985 : .935), width * .39, height * (pet ? .045 : .065), 0, 0, Math.PI * 2);
        ctx.fill();
      }));
    }
    layers.push(paint(item));
  }
  for (const draw of await Promise.all(layers)) draw();
  const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error("PNG failed")), "image/png"));
  return new File([png], "SEOUL404-Base.png", { type: png.type });
}
