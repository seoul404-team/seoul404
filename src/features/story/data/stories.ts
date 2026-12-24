export type Line = {
  who: "popo" | "cat" | "sound" | "action";
  text: string;
  mood?: "surprised" | "thinking" | "sad" | "happy";
};

// 동네에 처음 도착했을 때 나오는 대화. 순서는 챕터와 같고, 줄바꿈은 원본 게임을 따른다.
export const stories: readonly (readonly Line[])[] = [
  // 남산
  [
    { who: "popo", text: "으앗! 여기는 어디지?", mood: "surprised" },
    { who: "popo", text: "일단 살아 있는 걸 보니,\n생존 가능한 행성인가 봐.", mood: "thinking" },
    { who: "sound", text: "- 위치 정보 검색 중 -" },
    { who: "sound", text: "- ERROR 404 -" },
    { who: "popo", text: "어라? 다시 한번!", mood: "surprised" },
    { who: "sound", text: "- ERROR 404 -" },
    { who: "popo", text: "이 행성의 데이터가\n전부 사라졌잖아?!", mood: "surprised" },
    { who: "popo", text: "이대로는 돌아갈 좌표도\n계산할 수 없겠는데.", mood: "sad" },
    { who: "popo", text: "그럼 직접 데이터를\n수집하면 되지 않을까?", mood: "thinking" },
    { who: "popo", text: "좋아! 미지의 행성 탐사,\n지금부터 시작이야!", mood: "happy" },
  ],
  // 망원동
  [
    { who: "popo", text: "이 행성의 생명체들은\n공중에 매달려 이동하는구나.", mood: "thinking" },
    { who: "popo", text: "다음에는 그냥 걸어가야지.", mood: "sad" },
    { who: "sound", text: "- 수집 데이터 저장 완료 -" },
    { who: "popo", text: "오! 제법 많이 모았는걸?", mood: "happy" },
    { who: "popo", text: "그런데 같은 장소에서는\n비슷한 정보만 수집되네.", mood: "thinking" },
    { who: "popo", text: "새로운 장소로 이동하면\n새로운 정보도 얻을 수 있겠지?", mood: "happy" },
    { who: "popo", text: "다음 탐사 지역으로 출발!", mood: "happy" },
  ],
  // 강남
  [
    { who: "action", text: "(전선에 연결된 드론)" },
    { who: "popo", text: "역시 지구의 비행 장치에도\n유용한 정보가 들어 있었어!", mood: "happy" },
    { who: "popo", text: "협조해 줘서 고마워!\n이제 가도 좋아." },
    { who: "action", text: "(풀려나는 드론! 드론은 자유를 찾았다, 바이바이!)" },
    { who: "popo", text: "그런데 지구의 모든 정보가\n기계에 저장된 건 아닌가 봐.", mood: "thinking" },
    { who: "popo", text: "이 행성의 생명체들은\n어디에 지식을 저장하지?", mood: "thinking" },
    { who: "popo", text: "아! 도서관이라는 곳이 있어!", mood: "surprised" },
    { who: "popo", text: "지구의 데이터 저장소라니,\n기대되는걸?", mood: "happy" },
  ],
  // 성수
  [
    { who: "popo", text: "지구의 이동 장치는\n왜 그렇게 빠른 거야?!", mood: "surprised" },
    { who: "popo", text: "책에서 배운 지식만으로는\n조금 부족한 것 같아.", mood: "thinking" },
    { who: "popo", text: "역시 현지 생명체에게\n직접 물어보는 게 좋겠어.", mood: "thinking" },
    { who: "popo", text: "외형 위장 상태, 이상 없음.\n지구 언어팩, 작동 확인." },
    { who: "popo", text: "완벽해! 누가 봐도\n평범한 지구 생명체야!", mood: "happy" },
    { who: "popo", text: "아마도.", mood: "thinking" },
    { who: "popo", text: "좋아! 첫 접촉을 시도하자!", mood: "happy" },
  ],
  // 을지로
  [
    { who: "popo", text: "네 덕분에 데이터 복구가\n거의 다 끝났어!", mood: "happy" },
    { who: "cat", text: "이제 곧 집으로 돌아가겠네!", mood: "happy" },
    { who: "popo", text: "응! 그런데 이번에는\n무사히 도착할 수 있을까?", mood: "thinking" },
    { who: "cat", text: "아! 서울에는 소원을 비는\n특별한 장소들이 있어.", mood: "surprised" },
    { who: "cat", text: "해방촌 108계단을 오르면\n소원이 이루어진다는 이야기도 있고," },
    { who: "cat", text: "청계천에 동전을 던지면\n행운이 찾아온다고 해." },
    { who: "popo", text: "동전으로 행운을 얻는다고?\n어떤 원리로 작동하는 거지?", mood: "surprised" },
    { who: "cat", text: "원리 같은 건 몰라도 돼.\n그냥 마음을 담는 거야!", mood: "happy" },
    { who: "popo", text: "마음을 담는 거라...", mood: "thinking" },
    { who: "popo", text: "좋아! 이것도 지구에서만\n얻을 수 있는 정보겠지?", mood: "happy" },
    { who: "popo", text: "떠나기 전에 조금만 더\n같이 둘러보자!", mood: "happy" },
  ],
];
