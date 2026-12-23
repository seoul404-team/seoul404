import { mediaStore } from "./store.mjs";
import { publish } from "./publish.mjs";

// 독립 저장소를 처음 구성할 때만 실행한다. 배포 디렉터리에는 사진을 쓰지 않는다.
export async function onPreBuild() {
  const store = mediaStore(process.env.CONTEXT);
  if (!await store.getMetadata("catalog")) await publish(store);
}
