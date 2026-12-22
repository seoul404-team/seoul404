import { build } from "vite";
import { expect, it } from "vitest";

it("온보딩 첫 화면의 세 굵기는 배포 CSS에 내장되어 별도 요청 없이 표시된다", async () => {
  const { output } = await build({
    configFile: false,
    logLevel: "silent",
    build: {
      write: false,
      cssMinify: false,
      rolldownOptions: { input: "src/features/onboarding/onboarding.scss" },
    },
  });
  const css = output.find((file) => file.fileName.endsWith(".css")).source;
  const faces = css.match(/@font-face\s*\{[^}]*\}/g);
  for (const weight of [400, 600, 700]) {
    const face = faces.find((rule) => rule.includes("Paperlogy Welcome") && rule.includes("font-weight: " + weight));
    expect(face).toContain("data:font/woff2;base64,");
    expect(face).toContain("font-display: block");
  }
});
