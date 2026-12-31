import type { ComponentProps } from "react";
import type { MoodPopo } from "../../../shared/ui/MoodPopo";
import type { Labels } from "../../../shared/i18n/catalog";

type Line = { mood: ComponentProps<typeof MoodPopo>["mood"]; text: Labels };

export const lines = {
  first: {
    pending: { mood: "tilt", text: ["별 세 개를 나란히 놓아 볼까?", "Can we line up three stars?", "星を3つ並べてみよう！", "一起把三颗星排成一排吧！"] },
    earned: { mood: "happy", text: ["내 고향 별도 저렇게 빛나!", "My home star shines like that!", "ぼくの星もあんなふうに光るよ！", "我的家乡也这么闪亮！"] },
  },
  ten: {
    pending: { mood: "calm", text: ["별이 모이면 길이 보일 거야.", "The stars will light our way.", "星が集まれば道が見えるよ。", "星星会为我们照亮前路。"] },
    earned: { mood: "wink", text: ["발가락까지 써서 다 셌어!", "I used my toes to count them all!", "足の指まで使って数えたよ！", "连脚趾都用上才数完！"] },
  },
  hotteok: {
    pending: { mood: "tilt", text: ["호떡이랑 짝이 맞는 건 어디 있지?", "Where’s the matching pancake?", "もう一枚のホットクはどこ？", "另一张糖饼在哪儿？"] },
    earned: { mood: "happy", text: ["짝을 찾았어! 하나씩 먹자.", "A pair! One for each of us.", "そろった！一つずつ食べよう。", "配对成功！咱们一人一个。"] },
  },
  ramen: {
    pending: { mood: "calm", text: ["주문을 잘 듣고 재료를 넣어 봐.", "Listen closely to each order.", "注文をよく聞いて具を入れよう。", "听清点单再放配料。"] },
    earned: { mood: "wink", text: ["국물 한 방울도 안 남았어!", "Not a drop of broth left!", "スープまで完食！", "连汤都喝光了！"] },
  },
  drone: {
    pending: { mood: "wink", text: ["톡톡, 나도 하늘에 그림을 그릴래!", "Tap, tap! Let’s paint the sky.", "トントン、空に絵を描こう！", "点一点，在天上画画吧！"] },
    earned: { mood: "happy", text: ["한강 위에 우리 별이 떴어!", "Our star is over the river!", "漢江にぼくらの星が浮かんだ！", "我们的星星升上汉江啦！"] },
  },
  walk: {
    pending: { mood: "happy", text: ["라면 먹고 드론쇼 보러 갈래?", "Ramen, then a drone show?", "ラーメンのあと、ドローンショーを見に行こう！", "吃完拉面去看无人机秀吧？"] },
    earned: { mood: "calm", text: ["배도 부르고 야경도 멋져. 조금만 더 걷자!", "Full belly, bright lights. One more lap?", "お腹いっぱい、夜景も最高。もう少し歩こう！", "吃饱了，夜景也好美。再走一会儿吧！"] },
  },
  tour: {
    pending: { mood: "tilt", text: ["동네마다 한 판씩 해 볼까?", "One game in each neighborhood?", "各エリアで一回ずつ遊ぼう！", "每个街区都玩一局吧！"] },
    earned: { mood: "wink", text: ["다섯 동네 다 발도장을 찍었어!", "Paw prints in all five neighborhoods!", "5つのエリアに足跡を残したよ！", "五个街区都有我们的爪印啦！"] },
  },
  namsan: {
    pending: { mood: "calm", text: ["남산 꼭대기에서 별을 세어 보자.", "Let’s count stars atop Namsan.", "南山の頂上で星を数えよう。", "去南山顶上数星星吧。"] },
    earned: { mood: "happy", text: ["남산타워보다 우리가 더 반짝여!", "We outshine Namsan Tower!", "南山タワーより輝いてる！", "我们比南山塔还闪亮！"] },
  },
  mangwon: {
    pending: { mood: "wink", text: ["시장부터 한강까지 별을 따라가 보자!", "Follow the stars from the market to the river!", "市場から漢江まで星を追いかけよう！", "从市场到汉江，跟着星星走吧！"] },
    earned: { mood: "tilt", text: ["한강에 비친 별까지 다 모았어!", "We even caught the stars reflected in the river!", "漢江に映った星まで集めたよ！", "连汉江里的星星倒影都收集到了！"] },
  },
  gangnam: {
    pending: { mood: "tilt", text: ["별마당 책장 사이에도 별이 있을까?", "Any stars hiding on the library shelves?", "図書館の本棚にも星が隠れてるかな？", "图书馆的书架上也藏着星星吗？"] },
    earned: { mood: "wink", text: ["막차에 별을 가득 싣고 출발!", "Last train out, packed with stars!", "星をいっぱい乗せて終電が出発！", "载满星星的末班车出发啦！"] },
  },
  seongsu: {
    pending: { mood: "happy", text: ["따릉이 타고 서울숲에 별 찾으러 가자!", "Let’s bike to Seoul Forest and hunt for stars!", "自転車でソウルの森に星を探しに行こう！", "骑车去首尔林找星星吧！"] },
    earned: { mood: "calm", text: ["자전거 바구니가 별로 가득 찼어!", "My bike basket is full of stars!", "自転車のかごが星でいっぱい！", "车篮里装满了星星！"] },
  },
  euljiro: {
    pending: { mood: "tilt", text: ["청계천에 별을 다 모으게 해 달라고 빌어 볼까?", "Shall we wish for all the stars at the stream?", "清渓川で星が全部集まるようにお願いしようか？", "去清溪川许个愿，集齐所有星星吧？"] },
    earned: { mood: "happy", text: ["소원이 이뤄졌어! 별이 열두 개나 돼!", "Our wish came true! Twelve stars!", "願いがかなった！星が12個もあるよ！", "愿望实现了！整整十二颗星！"] },
  },
  seoul: {
    pending: { mood: "calm", text: ["서울에 남은 별을 찾아보자.", "Let’s find the last stars in Seoul.", "ソウルに残る星を探そう。", "来找首尔剩下的星星吧。"] },
    earned: { mood: "wink", text: ["서울 밤하늘을 통째로 모았어!", "We collected the whole Seoul sky!", "ソウルの夜空を丸ごと集めた！", "我们收集了首尔的整片夜空！"] },
  },
  landing: {
    pending: { mood: "tilt", text: ["첫 탐사야. 같이 가 줄래?", "My first trip! Come with me?", "初めての探査、一緒に行こう！", "第一次探索，陪我一起吧！"] },
    earned: { mood: "happy", text: ["첫 성공! 지구랑 조금 친해졌어.", "First win! Earth feels friendlier.", "初成功！地球と少し仲良くなれた。", "首次成功！和地球熟了一点。"] },
  },
  regular: {
    pending: { mood: "wink", text: ["이번엔 다른 놀이를 찾아볼까?", "Let’s try a different game.", "今度は違う遊びを探そう！", "这次换个游戏试试吧！"] },
    earned: { mood: "calm", text: ["이제 서울에서 노는 법을 알겠어!", "Now I know how to play in Seoul!", "ソウルの遊び方がわかった！", "我知道在首尔怎么玩啦！"] },
  },
  week: {
    pending: { mood: "happy", text: ["한 판씩, 일곱 번이면 돼!", "One game at a time, up to seven!", "一回ずつ、七回遊ぼう！", "一局一局，玩够七次！"] },
    earned: { mood: "wink", text: ["일주일 치 모험을 다 했어!", "A whole week of adventures!", "一週間分の冒険ができた！", "攒够一周的冒险啦！"] },
  },
  earthling: {
    pending: { mood: "sad", text: ["아직 안 깨 본 게임이 있나 봐.", "There’s still a game to beat.", "まだクリアしてないゲームがあるよ。", "还有游戏没通关呢。"] },
    earned: { mood: "happy", text: ["이제 지구에서 길 잃을 일은 없겠어!", "I’ll never get lost on Earth again!", "もう地球で迷わないよ！", "在地球上再也不会迷路了！"] },
  },
  sky: {
    pending: { mood: "tilt", text: ["구름 위엔 뭐가 있을까?", "What’s above those clouds?", "雲の上には何があるかな？", "云上有什么呢？"] },
    earned: { mood: "happy", text: ["내 우주선이 보일 뻔했어!", "I almost saw my spaceship!", "もう少しで宇宙船が見えたよ！", "差点就看到我的飞船了！"] },
  },
  crispy: {
    pending: { mood: "wink", text: ["노릇해질 때가 기회야!", "Take it out when it turns golden!", "きつね色になったらチャンス！", "炸到金黄色就捞起来！"] },
    earned: { mood: "tilt", text: ["바삭! 이 소리 들었어?", "Crunch! Did you hear that?", "サクッ！今の音、聞いた？", "咔嚓！听到了吗？"] },
  },
  chef: {
    pending: { mood: "happy", text: ["내 라면에도 달걀 하나 부탁해!", "An egg in mine, please!", "ぼくのにも卵をお願い！", "我这碗也加个蛋！"] },
    earned: { mood: "wink", text: ["이제 물 조절은 눈 감고도 하겠어!", "I could measure the water in my sleep!", "もう目を閉じても水加減はばっちり！", "闭着眼也知道放多少水啦！"] },
  },
  tower: {
    pending: { mood: "calm", text: ["책등을 맞추면 더 높이 쌓을 수 있어.", "Line up the spines to stack higher.", "背表紙をそろえて高く積もう。", "对齐书脊就能叠得更高。"] },
    earned: { mood: "happy", text: ["맨 위에 올라가서 한 권만 읽고 올게!", "I’ll read one book at the top!", "てっぺんで一冊読んでくるね！", "我去顶上看本书！"] },
  },
  train: {
    pending: { mood: "sad", text: ["발소리가 들려? 막차가 곧 떠나!", "Hear that? The last train is leaving!", "急いで、終電が出ちゃう！", "快，末班车要开了！"] },
    earned: { mood: "calm", text: ["휴, 오늘은 역에서 안 자도 되겠다.", "Whew, no sleeping at the station!", "ふう、駅で寝ずに済んだ！", "呼，今天不用睡车站了。"] },
  },
  rider: {
    pending: { mood: "happy", text: ["바람을 따라 숲을 달려 보자.", "Let’s ride with the breeze.", "風に乗って森を走ろう。", "迎着风穿过森林吧。"] },
    earned: { mood: "tilt", text: ["수염이 다 뒤로 넘어갔어!", "My whiskers are swept back!", "ひげが全部後ろになびいた！", "胡须全吹到后面去啦！"] },
  },
  honor: {
    pending: { mood: "calm", text: ["지구 예절, 나랑 같이 복습하자.", "Let’s review Earth manners.", "地球のマナーを復習しよう。", "一起复习地球礼仪吧。"] },
    earned: { mood: "wink", text: ["다음엔 내가 지구 예절 선생님이야!", "I’ll teach Earth manners next!", "次はぼくがマナーの先生！", "下次我来教地球礼仪！"] },
  },
  line: {
    pending: { mood: "tilt", text: ["슬쩍 끼어드는 사람을 잘 봐!", "Watch for line cutters!", "横入りに気をつけて！", "留意插队的人！"] },
    earned: { mood: "calm", text: ["우리 뒤에 선 사람들도 안심이래.", "Everyone behind us can relax now.", "後ろの人たちも安心だね。", "后面的人都放心了。"] },
  },
  steps: {
    pending: { mood: "wink", text: ["한 계단씩, 내 꼬리를 따라와!", "One step at a time. Follow my tail!", "一段ずつ、しっぽについてきて！", "一步一步，跟着我的尾巴走！"] },
    earned: { mood: "tilt", text: ["계단은 끝났는데 번뇌는 왜 그대로지?", "No more stairs. Why am I still worried?", "階段は終わったのに煩悩は消えないね。", "台阶爬完了，烦恼怎么还在？"] },
  },
  wish: {
    pending: { mood: "calm", text: ["동전을 던질 때마다 소원을 빌어 봐.", "Make a wish with every toss.", "投げるたびに願いを込めて。", "每投一次都许个愿吧。"] },
    earned: { mood: "happy", text: ["마지막 소원은 너랑 또 놀기야.", "My last wish was to play with you again.", "最後の願いは、また君と遊ぶこと。", "最后一个愿望是再和你一起玩。"] },
  },
  burn: {
    pending: { mood: "calm", text: ["조금 타도 괜찮아. 다음 장은 내가 볼게!", "A little burnt? I’ll watch the next one!", "焦げても大丈夫。次はぼくが見てるよ！", "焦了也没事，下块我来盯着！"] },
    earned: { mood: "sad", text: ["지구에서는 이걸 숯이라고 부른대.", "On Earth, they call this charcoal.", "地球ではこれを炭って呼ぶんだって。", "地球上管这个叫木炭。"] },
  },
  crack: {
    pending: { mood: "tilt", text: ["조각이 나도 맛은 똑같겠지?", "The pieces taste the same, right?", "割れても味は同じだよね？", "碎了味道也一样吧？"] },
    earned: { mood: "wink", text: ["딱 나눠 먹기 좋은 크기야!", "Perfect pieces for sharing!", "分けて食べるのにぴったり！", "正好分着吃！"] },
  },
  alien: {
    pending: { mood: "sad", text: ["틀린 문제는 같이 배워 보자.", "Let’s learn from our mistakes.", "間違えた問題は一緒に覚えよう。", "错题一起学吧。"] },
    earned: { mood: "calm", text: ["괜찮아. 나도 아직 배우는 중이야.", "It’s okay. I’m still learning too.", "大丈夫。ぼくもまだ勉強中だよ。", "没关系，我也还在学。"] },
  },
  lives: {
    pending: { mood: "happy", text: ["좋아하는 게임은 또 해도 재밌어.", "A favorite is always worth another go.", "好きなゲームは何回でも楽しいね。", "喜欢的游戏玩几次都开心。"] },
    earned: { mood: "wink", text: ["역시 우리는 목숨이 아홉 개라니까!", "See? We really do have nine lives!", "やっぱり猫の命は九つだね！", "看吧，我们真的有九条命！"] },
  },
  constellation: {
    pending: { mood: "happy", text: ["별 세 개짜리 게임을 늘려 보자!", "Let’s get three stars in more games!", "星3個のゲームを増やそう！", "多拿几个三星吧！"] },
    earned: { mood: "tilt", text: ["별을 이으면 고양이자리가 될까?", "Do these stars make a cat?", "つなげたら猫座になるかな？", "连起来会是猫座吗？"] },
  },
  citizen: {
    pending: { mood: "calm", text: ["모든 게임에 별 두 개씩 남겨 보자.", "Let’s leave two stars on every game.", "全ゲームに星を二つずつ残そう。", "每个游戏都留下两颗星吧。"] },
    earned: { mood: "happy", text: ["이제 내가 서울을 안내해도 되겠어!", "I could give tours of Seoul now!", "もうぼくがソウルを案内できるよ！", "现在我能当首尔导游啦！"] },
  },
} satisfies Record<string, { pending: Line; earned: Line }>;
