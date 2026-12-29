export type Line = {
  who: "popo" | "cat" | "sound" | "action";
  // 한국어, 영어, 일본어, 중국어 순서
  text: readonly [ko: string, en: string, ja: string, zh: string];
  mood?: "surprised" | "thinking" | "sad" | "happy";
};

// 동네에 처음 도착했을 때 나오는 대화. 순서는 챕터와 같고, 줄바꿈은 원본 게임을 따른다.
export const stories: readonly (readonly Line[])[] = [
  // 남산
  [
    { who: "popo", text: [
      "으앗! 여기는 어디지?", "Whoa! Where am I?",
      "わわっ！ここはどこ？", "哇！这是哪里？",
    ], mood: "surprised" },
    { who: "popo", text: [
      "일단 살아 있는 걸 보니,\n생존 가능한 행성인가 봐.", "Well, I’m still alive,\nso this planet must be livable.",
      "とりあえず生きてるし、\nここは住める星みたい。", "我还活着，\n看来这颗星球可以生存。",
    ], mood: "thinking" },
    { who: "sound", text: [
      "- 위치 정보 검색 중 -", "- SEARCHING FOR LOCATION -",
      "- 位置情報を検索中 -", "- 正在搜索位置信息 -",
    ] },
    { who: "sound", text: [
      "- ERROR 404 -", "- ERROR 404 -",
      "- ERROR 404 -", "- ERROR 404 -",
    ] },
    { who: "popo", text: [
      "어라? 다시 한번!", "Huh? One more time!",
      "あれ？もう一回！", "咦？再试一次！",
    ], mood: "surprised" },
    { who: "sound", text: [
      "- ERROR 404 -", "- ERROR 404 -",
      "- ERROR 404 -", "- ERROR 404 -",
    ] },
    { who: "popo", text: [
      "이 행성의 데이터가\n전부 사라졌잖아?!", "All of this planet’s data\nis gone?!",
      "この星のデータが\nぜんぶ消えてる？！", "这颗星球的数据\n全都不见了？！",
    ], mood: "surprised" },
    { who: "popo", text: [
      "이대로는 돌아갈 좌표도\n계산할 수 없겠는데.", "Without it, I can’t work out\nthe way back home.",
      "これじゃ、帰り道の座標も\n計算できないよ。", "这样一来，连回家的坐标\n都算不出来了。",
    ], mood: "sad" },
    { who: "popo", text: [
      "그럼 직접 데이터를\n수집하면 되지 않을까?", "Then why don’t I\ncollect the data myself?",
      "それなら自分でデータを\n集めればいいんじゃない？", "那我自己去收集数据，\n不就行了吗？",
    ], mood: "thinking" },
    { who: "popo", text: [
      "좋아! 미지의 행성 탐사,\n지금부터 시작이야!", "Okay! My mission to explore\nan unknown planet starts now!",
      "よし！未知の惑星探査、\nいまからスタート！", "好！未知星球探索，\n现在开始！",
    ], mood: "happy" },
  ],
  // 망원동
  [
    { who: "popo", text: [
      "이 행성의 생명체들은\n공중에 매달려 이동하는구나.", "So the creatures here travel\nby dangling in the air.",
      "この星の生き物は、\n空中にぶら下がって移動するんだ。", "原来这颗星球的生物\n是吊在空中移动的。",
    ], mood: "thinking" },
    { who: "popo", text: [
      "다음에는 그냥 걸어가야지.", "Next time, I’ll just walk.",
      "次はふつうに歩こう。", "下次还是走路吧。",
    ], mood: "sad" },
    { who: "sound", text: [
      "- 수집 데이터 저장 완료 -", "- DATA SAVED -",
      "- 収集データを保存しました -", "- 收集的数据已保存 -",
    ] },
    { who: "popo", text: [
      "오! 제법 많이 모았는걸?", "Ooh! That’s quite a lot!",
      "おお！けっこう集まったね！", "哦！收集到不少嘛！",
    ], mood: "happy" },
    { who: "popo", text: [
      "그런데 같은 장소에서는\n비슷한 정보만 수집되네.", "But one place only gives me\nthe same kind of data.",
      "でも同じ場所だと、\n似たような情報ばかりだな。", "不过在同一个地方，\n只能收集到类似的信息。",
    ], mood: "thinking" },
    { who: "popo", text: [
      "새로운 장소로 이동하면\n새로운 정보도 얻을 수 있겠지?", "If I go somewhere new,\nI’ll find new data too, right?",
      "新しい場所に行けば、\n新しい情報も見つかるよね？", "去新的地方，\n就能得到新的信息吧？",
    ], mood: "happy" },
    { who: "popo", text: [
      "다음 탐사 지역으로 출발!", "Off to the next area!",
      "次の探査エリアへ出発！", "出发，前往下一个探索区域！",
    ], mood: "happy" },
  ],
  // 강남
  [
    { who: "action", text: [
      "(전선에 연결된 드론)", "(A drone hooked up to wires)",
      "（ケーブルにつながれたドローン）", "（连着电线的无人机）",
    ] },
    { who: "popo", text: [
      "역시 지구의 비행 장치에도\n유용한 정보가 들어 있었어!", "I knew it! Earth’s flying machines\nhold useful data too!",
      "やっぱり地球の飛行装置にも\n役立つ情報が入ってた！", "果然，地球的飞行装置里\n也有有用的信息！",
    ], mood: "happy" },
    { who: "popo", text: [
      "협조해 줘서 고마워!\n이제 가도 좋아.", "Thanks for your help!\nYou can go now.",
      "協力ありがとう！\nもう行っていいよ。", "谢谢你的配合！\n现在可以走了。",
    ] },
    { who: "action", text: [
      "(풀려나는 드론! 드론은 자유를 찾았다, 바이바이!)", "(The drone is released!\nIt’s free at last. Bye-bye!)",
      "（解放されるドローン！\n自由の身だ、バイバイ！）", "（无人机被放走了！\n它重获自由，拜拜！）",
    ] },
    { who: "popo", text: [
      "그런데 지구의 모든 정보가\n기계에 저장된 건 아닌가 봐.", "But I guess not all of Earth’s data\nis stored in machines.",
      "でも地球の情報は、ぜんぶが\n機械に入ってるわけじゃないみたい。", "不过，地球的信息\n好像并不都存在机器里。",
    ], mood: "thinking" },
    { who: "popo", text: [
      "이 행성의 생명체들은\n어디에 지식을 저장하지?", "Where do the creatures here\nkeep their knowledge?",
      "この星の生き物は、\nどこに知識をしまってるの？", "这颗星球的生物\n把知识存在哪里呢？",
    ], mood: "thinking" },
    { who: "popo", text: [
      "아! 도서관이라는 곳이 있어!", "Oh! There’s a place\ncalled a library!",
      "あっ！図書館っていう\n場所があるんだ！", "啊！有个地方\n叫图书馆！",
    ], mood: "surprised" },
    { who: "popo", text: [
      "지구의 데이터 저장소라니,\n기대되는걸?", "Earth’s very own data storage?\nI can’t wait!",
      "地球のデータ保管所だなんて、\n楽しみだな！", "地球的数据仓库，\n真让人期待！",
    ], mood: "happy" },
  ],
  // 성수
  [
    { who: "popo", text: [
      "지구의 이동 장치는\n왜 그렇게 빠른 거야?!", "Why are Earth’s vehicles\nso fast?!",
      "地球の乗り物って、\nなんであんなに速いの？！", "地球的交通工具\n怎么那么快？！",
    ], mood: "surprised" },
    { who: "popo", text: [
      "책에서 배운 지식만으로는\n조금 부족한 것 같아.", "What I learned from books\ndoesn’t seem to be enough.",
      "本で学んだ知識だけじゃ、\nちょっと足りないみたい。", "光靠书本上的知识，\n好像还不太够。",
    ], mood: "thinking" },
    { who: "popo", text: [
      "역시 현지 생명체에게\n직접 물어보는 게 좋겠어.", "I’d better ask\none of the locals directly.",
      "やっぱり現地の生き物に\n直接聞くのがよさそう。", "还是直接问问\n当地的生物吧。",
    ], mood: "thinking" },
    { who: "popo", text: [
      "외형 위장 상태, 이상 없음.\n지구 언어팩, 작동 확인.", "Disguise: no problems found.\nEarth language pack: working.",
      "変装の状態、異常なし。\n地球の言語パック、動作確認。", "外形伪装，一切正常。\n地球语言包，运行正常。",
    ] },
    { who: "popo", text: [
      "완벽해! 누가 봐도\n평범한 지구 생명체야!", "Perfect! Anyone would think\nI’m an ordinary Earth creature!",
      "完ぺき！どこから見ても\nふつうの地球の生き物だ！", "完美！不管谁来看，\n我都是普通的地球生物！",
    ], mood: "happy" },
    { who: "popo", text: [
      "아마도.", "Probably.",
      "たぶん。", "大概吧。",
    ], mood: "thinking" },
    { who: "popo", text: [
      "좋아! 첫 접촉을 시도하자!", "Okay! Time for first contact!",
      "よし！初めての接触に挑戦だ！", "好！尝试第一次接触吧！",
    ], mood: "happy" },
  ],
  // 을지로
  [
    { who: "popo", text: [
      "네 덕분에 데이터 복구가\n거의 다 끝났어!", "Thanks to you, the data\nis almost fully restored!",
      "きみのおかげで、データの復旧が\nもうすぐ終わるよ！", "多亏了你，\n数据就快全部恢复了！",
    ], mood: "happy" },
    { who: "cat", text: [
      "이제 곧 집으로 돌아가겠네!", "Then you’ll be going home soon!",
      "じゃあ、もうすぐおうちに帰れるね！", "那你很快就能回家了！",
    ], mood: "happy" },
    { who: "popo", text: [
      "응! 그런데 이번에는\n무사히 도착할 수 있을까?", "Yeah! But will I get there\nsafely this time?",
      "うん！でも今度は\n無事に着けるかな？", "嗯！不过这次\n能平安到达吗？",
    ], mood: "thinking" },
    { who: "cat", text: [
      "아! 서울에는 소원을 비는\n특별한 장소들이 있어.", "Oh! Seoul has special places\nfor making wishes.",
      "あっ！ソウルには願いごとをする\n特別な場所があるの。", "啊！首尔有一些\n可以许愿的特别地方。",
    ], mood: "surprised" },
    { who: "cat", text: [
      "해방촌 108계단을 오르면\n소원이 이루어진다는 이야기도 있고,", "They say your wish comes true\nif you climb the 108 Steps\nin Haebangchon.",
      "解放村の108階段をのぼると\n願いがかなうっていう話もあるし、", "听说爬上解放村的\n108级台阶，愿望就会实现。",
    ] },
    { who: "cat", text: [
      "청계천에 동전을 던지면\n행운이 찾아온다고 해.", "And if you toss a coin\ninto Cheonggyecheon Stream,\ngood luck will find you.",
      "清渓川にコインを投げると、\n幸運がやってくるんだって。", "还有人说，往清溪川里\n投一枚硬币，就会有好运。",
    ] },
    { who: "popo", text: [
      "동전으로 행운을 얻는다고?\n어떤 원리로 작동하는 거지?", "Good luck from a coin?\nHow does that work?",
      "コインで幸運が手に入るの？\nどんな仕組みなんだろう？", "用硬币就能换来好运？\n这是什么原理？",
    ], mood: "surprised" },
    { who: "cat", text: [
      "원리 같은 건 몰라도 돼.\n그냥 마음을 담는 거야!", "You don’t need to know how.\nJust put your heart into it!",
      "仕組みなんて知らなくていいの。\nただ心をこめるんだよ！", "不懂原理也没关系。\n只要用心许愿就好！",
    ], mood: "happy" },
    { who: "popo", text: [
      "마음을 담는 거라...", "Put my heart into it...",
      "心をこめる、か...", "用心许愿啊...",
    ], mood: "thinking" },
    { who: "popo", text: [
      "좋아! 이것도 지구에서만\n얻을 수 있는 정보겠지?", "Okay! That must be data\nI can only find on Earth, right?",
      "よし！これも地球でしか\n手に入らない情報だよね？", "好！这也是只有在地球\n才能得到的信息吧？",
    ], mood: "happy" },
    { who: "popo", text: [
      "떠나기 전에 조금만 더\n같이 둘러보자!", "Let’s look around together\na little more before I go!",
      "出発する前に、もう少しだけ\nいっしょに見て回ろう！", "出发之前，\n我们再一起逛逛吧！",
    ], mood: "happy" },
  ],
];

export const talkCopy = {
  label: ["동네 이야기", "Neighborhood story", "街のお話", "街区故事"],
  popo: ["포포", "Popo", "ポポ", "波波"],
  cat: ["흰냥이", "White Cat", "白ネコ", "小白猫"],
} as const;
