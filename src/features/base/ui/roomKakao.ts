// 카카오디벨로퍼스의 JavaScript 키만 사용한다. 앱의 Web 도메인도 등록해야 한다.
const key = import.meta.env.VITE_KAKAO_JAVASCRIPT_KEY?.trim();
export const canSendCard = Boolean(key) && location.protocol === "https:";
type KakaoSDK = {
  init(key: string): void;
  isInitialized(): boolean;
  Share: {
    uploadImage(input: { file: FileList }): Promise<{ infos: { original: { url: string } } }>;
    sendDefault(message: object): void;
  };
};
let pending: Promise<KakaoSDK> | undefined;
function sdk() {
  if (pending) return pending;
  pending = new Promise<KakaoSDK>((resolve, reject) => {
    const get = () => (window as Window & { Kakao?: KakaoSDK }).Kakao;
    const init = () => {
      try {
        const kakao = get();
        if (!key || !kakao?.Share) throw new Error("Kakao unavailable");
        if (!kakao.isInitialized()) kakao.init(key);
        resolve(kakao);
      } catch (error) { reject(error); }
    };
    if (get()) return init();
    const script = document.createElement("script");
    script.src = "https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js";
    script.onload = init;
    script.onerror = () => { script.remove(); reject(new Error("SDK unavailable")); };
    document.head.appendChild(script);
  });
  pending.catch(() => { pending = undefined; });
  return pending;
}

// 업로드에 동의한 뒤에만 호출한다. 공유 창은 다음 탭에서 동기적으로 연다.
export async function prepareKakao(file: File, title: string, description: string, button: string) {
  if (!canSendCard || file.size > 5 * 1024 * 1024) throw new Error("Cannot upload card");
  const kakao = await sdk();
  const list = new DataTransfer();
  list.items.add(file);
  const { infos } = await kakao.Share.uploadImage({ file: list.files });
  const imageUrl = infos.original.url;
  if (!/^https?:\/\//.test(imageUrl)) throw new Error("Image URL unavailable");
  const home = new URL(import.meta.env.BASE_URL, location.origin).href;
  const link = { webUrl: home, mobileWebUrl: home };
  return () => kakao.Share.sendDefault({
    objectType: "feed",
    content: { title, description, imageUrl, link },
    buttons: [{ title: button, link }],
  });
}
