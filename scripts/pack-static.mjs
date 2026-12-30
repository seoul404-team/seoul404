import { writeFile } from "node:fs/promises";
import { packRelease, releaseKey } from "../netlify/media/release.mjs";

const release = await packRelease();
await writeFile(".static/" + releaseKey, release);
console.log("검증한 정적 자료", release.byteLength, "bytes");
