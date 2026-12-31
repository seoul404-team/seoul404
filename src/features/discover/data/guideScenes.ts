// 가이드 사진 위에 얹는 포포와 화살표. 사진 크기 1606×979 안의 자리를 그대로 적는다.
export const sceneSize = { width: 1606, height: 979 };
type Scene = {
  popo: { pose: "basic" | "search" | "tilt" | "jump" | "sparkle" | "hello"; at: [left: number, top: number]; flip?: true };
  shadow: [left: number, top: number, width: number];
  arrows: { at: [left: number, top: number]; to?: "left" | "up" | "down"; width?: number }[];
};
export const guideScenes: Record<string, Scene[]> = {
  metro: [
    { popo: { pose: "tilt", at: [400, 690] }, shadow: [443, 872, 131], arrows: [{ at: [1282, 313], to: "left" }] },
    { popo: { pose: "search", at: [400, 690] }, shadow: [429, 872, 165], arrows: [{ at: [738, 356] }] },
    { popo: { pose: "basic", at: [400, 690] }, shadow: [436, 872, 151], arrows: [{ at: [742, 279] }] },
    { popo: { pose: "jump", at: [320, 680] }, shadow: [343, 888, 179], arrows: [{ at: [1172, 804], to: "up" }, { at: [742, 780], to: "down" }] },
    { popo: { pose: "sparkle", at: [150, 690] }, shadow: [175, 872, 110], arrows: [{ at: [962, 640] }] },
  ],
  subway: [
    { popo: { pose: "sparkle", at: [341, 692] }, shadow: [366, 875, 110], arrows: [{ at: [853, 502] }] },
    { popo: { pose: "search", at: [1164, 692] }, shadow: [1194, 875, 165], arrows: [{ at: [377, 84] }] },
    { popo: { pose: "hello", at: [1094, 692] }, shadow: [1144, 875, 124], arrows: [{ at: [658, 558], to: "left" }] },
  ],
  bus: [
    { popo: { pose: "basic", at: [1170, 690] }, shadow: [1206, 872, 151], arrows: [{ at: [1046, 242] }] },
    { popo: { pose: "tilt", at: [400, 680] }, shadow: [443, 862, 131], arrows: [{ at: [970, 360] }] },
    { popo: { pose: "search", at: [640, 690] }, shadow: [669, 872, 165], arrows: [{ at: [764, 204], to: "left" }] },
    { popo: { pose: "hello", at: [1150, 394] }, shadow: [1200, 576, 124], arrows: [{ at: [718, 494], to: "left" }] },
    { popo: { pose: "sparkle", at: [680, 320] }, shadow: [705, 502, 110], arrows: [{ at: [1066, 303] }] },
    { popo: { pose: "hello", at: [590, 640] }, shadow: [640, 822, 124], arrows: [{ at: [1258, 348] }] },
  ],
  topup: [
    { popo: { pose: "sparkle", at: [400, 690] }, shadow: [425, 872, 110], arrows: [{ at: [738, 316] }, { at: [1284, 318], to: "left" }] },
    { popo: { pose: "search", at: [400, 690] }, shadow: [429, 872, 165], arrows: [{ at: [1284, 358], to: "left" }] },
    { popo: { pose: "jump", at: [320, 680] }, shadow: [343, 888, 179], arrows: [{ at: [962, 794], to: "up" }, { at: [1166, 808], to: "up" }] },
    { popo: { pose: "hello", at: [400, 690] }, shadow: [450, 872, 124], arrows: [{ at: [752, 342] }, { at: [956, 766], to: "down" }] },
  ],
  transfer: [
    { popo: { pose: "hello", at: [420, 690] }, shadow: [470, 872, 124], arrows: [{ at: [1000, 493] }] },
    { popo: { pose: "basic", at: [760, 690] }, shadow: [796, 872, 151], arrows: [{ at: [1030, 331] }] },
    { popo: { pose: "tilt", at: [640, 690] }, shadow: [683, 872, 131], arrows: [{ at: [1046, 73], to: "left" }] },
    { popo: { pose: "sparkle", at: [330, 640] }, shadow: [355, 822, 110], arrows: [{ at: [776, 296] }] },
  ],
  taxi: [
    { popo: { pose: "basic", at: [400, 640] }, shadow: [436, 822, 151], arrows: [{ at: [786, 718] }] },
    { popo: { pose: "tilt", at: [725, 690] }, shadow: [768, 872, 131], arrows: [{ at: [490, 626], to: "left" }, { at: [1214, 642], to: "up" }] },
    { popo: { pose: "hello", at: [1215, 205] }, shadow: [1265, 387, 124], arrows: [{ at: [827, 606], to: "up" }, { at: [1069, 614], to: "up" }] },
    { popo: { pose: "search", at: [1330, 690] }, shadow: [1359, 872, 165], arrows: [{ at: [965, 700], to: "left" }] },
  ],
  airport: [
    { popo: { pose: "basic", at: [760, 690] }, shadow: [796, 872, 151], arrows: [{ at: [565, 181] }] },
    { popo: { pose: "search", at: [480, 690] }, shadow: [509, 872, 165], arrows: [{ at: [882, 321] }] },
    { popo: { pose: "tilt", at: [480, 590] }, shadow: [523, 772, 131], arrows: [{ at: [1262, 404], to: "up" }, { at: [1422, 404], to: "up" }] },
    { popo: { pose: "sparkle", at: [300, 590] }, shadow: [325, 772, 110], arrows: [{ at: [659, 438], to: "down" }] },
  ],
  arex: [
    { popo: { pose: "tilt", at: [440, 690] }, shadow: [483, 872, 131], arrows: [{ at: [742, 546] }, { at: [1350, 546], to: "left" }] },
    { popo: { pose: "basic", at: [440, 690] }, shadow: [476, 872, 151], arrows: [{ at: [341, 309], to: "up" }, { at: [1052, 392], to: "up" }] },
    { popo: { pose: "search", at: [240, 640] }, shadow: [269, 822, 165], arrows: [{ at: [520, 526] }, { at: [752, 708], to: "up" }] },
    { popo: { pose: "hello", at: [380, 690] }, shadow: [430, 872, 124], arrows: [{ at: [476, 218] }] },
  ],
  change: [
    { popo: { pose: "sparkle", at: [590, 540] }, shadow: [615, 722, 110], arrows: [{ at: [846, 655] }] },
    { popo: { pose: "basic", at: [880, 690] }, shadow: [916, 872, 151], arrows: [{ at: [1089, 312], to: "up" }] },
    { popo: { pose: "tilt", at: [380, 690] }, shadow: [423, 872, 131], arrows: [{ at: [607, 341], to: "up" }] },
    { popo: { pose: "hello", at: [310, 700] }, shadow: [360, 882, 124], arrows: [{ at: [480, 126] }] },
  ],
  "last-train": [
    { popo: { pose: "basic", at: [650, 730] }, shadow: [686, 912, 151], arrows: [{ at: [812, 254] }, { at: [812, 418] }] },
    { popo: { pose: "search", at: [620, 700] }, shadow: [649, 882, 165], arrows: [{ at: [952, 387] }, { at: [952, 603] }] },
    { popo: { pose: "tilt", at: [650, 740] }, shadow: [693, 922, 131], arrows: [{ at: [905, 460] }, { at: [880, 662] }] },
    { popo: { pose: "hello", at: [330, 760] }, shadow: [380, 942, 124], arrows: [{ at: [770, 103] }] },
  ],
  kiosk: [
    { popo: { pose: "tilt", at: [110, 502] }, shadow: [153, 684, 131], arrows: [{ at: [839, 64] }] },
    { popo: { pose: "basic", at: [120, 502] }, shadow: [157, 684, 151], arrows: [{ at: [562, 467] }] },
    { popo: { pose: "search", at: [120, 502] }, shadow: [150, 684, 165], arrows: [{ at: [1241, 839], to: "left" }] },
    { popo: { pose: "sparkle", at: [120, 502] }, shadow: [146, 684, 110], arrows: [{ at: [562, 447] }] },
    { popo: { pose: "hello", at: [331, 742] }, shadow: [382, 925, 124], arrows: [{ at: [719, 802] }] },
  ],
  waiting: [
    { popo: { pose: "basic", at: [330, 730] }, shadow: [366, 912, 151], arrows: [{ at: [1095, 325] }] },
    { popo: { pose: "tilt", at: [300, 720] }, shadow: [343, 902, 131], arrows: [{ at: [830, 478] }] },
    { popo: { pose: "search", at: [330, 720] }, shadow: [359, 902, 165], arrows: [{ at: [803, 340] }, { at: [911, 501], to: "up" }] },
    { popo: { pose: "hello", at: [250, 680] }, shadow: [300, 862, 124], arrows: [{ at: [1042, 400] }, { at: [950, 655] }] },
  ],
  book: [
    { popo: { pose: "search", at: [230, 640] }, shadow: [259, 822, 165], arrows: [{ at: [664, 200] }, { at: [1075, 396], to: "left" }] },
    { popo: { pose: "sparkle", at: [1290, 690] }, shadow: [1315, 872, 110], arrows: [{ at: [613, 323] }, { at: [613, 443] }, { at: [1082, 574], to: "left" }] },
    { popo: { pose: "tilt", at: [1230, 700] }, shadow: [1273, 882, 131], arrows: [{ at: [526, 333] }, { at: [990, 505], to: "left" }, { at: [530, 577] }] },
    { popo: { pose: "hello", at: [280, 680] }, shadow: [330, 862, 124], arrows: [{ at: [786, 245] }, { at: [768, 609] }] },
  ],
  table: [
    { popo: { pose: "search", at: [620, 150] }, shadow: [649, 332, 165], arrows: [{ at: [22, 334] }] },
    { popo: { pose: "tilt", at: [755, 75] }, shadow: [798, 257, 131], arrows: [{ at: [485, 329], to: "down" }, { at: [733, 311] }] },
    { popo: { pose: "hello", at: [445, 245] }, shadow: [495, 427, 124], arrows: [{ at: [711, 562] }] },
  ],
  self: [
    { popo: { pose: "basic", at: [80, 690] }, shadow: [116, 872, 151], arrows: [{ at: [464, 58] }, { at: [1042, 80] }] },
    { popo: { pose: "tilt", at: [440, 720] }, shadow: [483, 902, 131], arrows: [{ at: [493, 489] }, { at: [917, 778], to: "left" }] },
    { popo: { pose: "sparkle", at: [1130, 690] }, shadow: [1155, 872, 110], arrows: [{ at: [347, 617], to: "up" }, { at: [958, 733], to: "left" }] },
  ],
  veg: [
    { popo: { pose: "hello", at: [170, 680] }, shadow: [220, 862, 124], arrows: [{ at: [382, 484] }, { at: [1122, 687], to: "left" }] },
    { popo: { pose: "search", at: [170, 720] }, shadow: [199, 902, 165], arrows: [{ at: [386, 44], to: "down" }, { at: [1152, 48], to: "down" }] },
    { popo: { pose: "tilt", at: [1270, 680] }, shadow: [1313, 862, 131], arrows: [{ at: [336, 204], to: "down" }, { at: [1369, 330], to: "left" }] },
  ],
  bibim: [
    { popo: { pose: "basic", at: [1240, 740] }, shadow: [1276, 922, 151], arrows: [{ at: [1164, 309], to: "down" }, { at: [1069, 766], to: "left" }] },
    { popo: { pose: "search", at: [1350, 715] }, shadow: [1379, 897, 165], arrows: [{ at: [717, 346], to: "down" }, { at: [1403, 220], to: "down" }] },
    { popo: { pose: "sparkle", at: [1345, 740] }, shadow: [1370, 922, 110], arrows: [{ at: [436, 824], to: "up" }, { at: [1356, 32], to: "down" }] },
  ],
  ssam: [
    { popo: { pose: "tilt", at: [95, 690] }, shadow: [138, 872, 131], arrows: [{ at: [393, 535] }, { at: [191, 466], to: "up" }] },
    { popo: { pose: "search", at: [30, 735] }, shadow: [59, 917, 165], arrows: [{ at: [467, 548] }, { at: [767, 344], to: "down" }] },
    { popo: { pose: "jump", at: [285, 466] }, shadow: [308, 674, 179], arrows: [{ at: [767, 310], to: "down" }, { at: [1040, 480], to: "left" }] },
  ],
  banchan: [
    { popo: { pose: "basic", at: [130, 700] }, shadow: [166, 882, 151], arrows: [{ at: [384, 729] }, { at: [1080, 468], to: "left" }] },
    { popo: { pose: "search", at: [1310, 690] }, shadow: [1339, 872, 165], arrows: [{ at: [804, 164], to: "down" }, { at: [871, 539], to: "down" }] },
    { popo: { pose: "sparkle", at: [1290, 700] }, shadow: [1315, 882, 110], arrows: [{ at: [219, 551] }, { at: [1271, 504], to: "up" }] },
  ],
  bill: [
    { popo: { pose: "search", at: [1250, 715] }, shadow: [1279, 897, 165], arrows: [{ at: [500, 460] }, { at: [985, 638], to: "left" }] },
    { popo: { pose: "basic", at: [1200, 600] }, shadow: [1236, 782, 151], arrows: [{ at: [573, 609] }, { at: [407, 233], to: "up" }] },
    { popo: { pose: "hello", at: [215, 640] }, shadow: [265, 822, 124], arrows: [{ at: [519, 644] }, { at: [931, 795], to: "left" }] },
  ],
  cash: [
    { popo: { pose: "search", at: [440, 600] }, shadow: [469, 782, 165], arrows: [{ at: [752, 306] }] },
    { popo: { pose: "tilt", at: [500, 640] }, shadow: [543, 822, 131], arrows: [{ at: [850, 626] }] },
    { popo: { pose: "jump", at: [250, 630] }, shadow: [273, 838, 179], arrows: [{ at: [548, 716] }] },
    { popo: { pose: "sparkle", at: [250, 650] }, shadow: [275, 832, 110], arrows: [{ at: [524, 626] }] },
  ],
  store: [
    { popo: { pose: "search", at: [55, 398] }, shadow: [84, 580, 165], arrows: [{ at: [993, 580], to: "left" }, { at: [529, 637] }] },
    { popo: { pose: "tilt", at: [1205, 715] }, shadow: [1248, 897, 131], arrows: [{ at: [500, 551] }, { at: [1012, 600], to: "left" }] },
    { popo: { pose: "sparkle", at: [1310, 689] }, shadow: [1335, 871, 110], arrows: [{ at: [393, 600] }, { at: [1364, 468], to: "left" }] },
  ],
  atm: [
    { popo: { pose: "basic", at: [285, 735] }, shadow: [321, 917, 151], arrows: [{ at: [464, 8] }, { at: [531, 158] }] },
    { popo: { pose: "search", at: [1200, 508] }, shadow: [1229, 690, 165], arrows: [{ at: [400, 82] }, { at: [962, 192], to: "left" }] },
    { popo: { pose: "tilt", at: [1200, 506] }, shadow: [1243, 688, 131], arrows: [{ at: [957, 194], to: "left" }, { at: [534, 425], to: "up" }, { at: [772, 425], to: "up" }] },
  ],
  exchange: [
    { popo: { pose: "basic", at: [740, 775] }, shadow: [776, 957, 151], arrows: [{ at: [329, 441] }, { at: [936, 308], to: "left" }] },
    { popo: { pose: "tilt", at: [70, 715] }, shadow: [113, 897, 131], arrows: [{ at: [566, 414], to: "down" }, { at: [1015, 426], to: "down" }] },
    { popo: { pose: "search", at: [1350, 775] }, shadow: [1379, 957, 165], arrows: [{ at: [1364, 468], to: "left" }, { at: [690, 724], to: "up" }, { at: [1054, 783], to: "up" }] },
  ],
  card: [
    { popo: { pose: "search", at: [1150, 715] }, shadow: [1179, 897, 165], arrows: [{ at: [426, 470] }, { at: [526, 680] }] },
    { popo: { pose: "tilt", at: [1240, 650] }, shadow: [1283, 832, 131], arrows: [{ at: [1040, 345], to: "left" }] },
    { popo: { pose: "sparkle", at: [1240, 510] }, shadow: [1265, 692, 110], arrows: [{ at: [1040, 345], to: "left" }, { at: [621, 696], to: "down" }, { at: [1096, 664], to: "down" }] },
  ],
  refund: [
    { popo: { pose: "search", at: [240, 650] }, shadow: [269, 832, 165], arrows: [{ at: [543, 404] }, { at: [990, 711], to: "left" }] },
    { popo: { pose: "tilt", at: [560, 746] }, shadow: [603, 928, 131], arrows: [{ at: [190, 834], to: "up" }, { at: [1042, 604], to: "left" }, { at: [1273, 835], to: "up" }] },
    { popo: { pose: "hello", at: [1350, 690] }, shadow: [1400, 872, 124], arrows: [{ at: [531, 729] }, { at: [1219, 504], to: "left" }] },
  ],
  tax: [
    { popo: { pose: "basic", at: [150, 731] }, shadow: [186, 913, 151], arrows: [{ at: [560, 261] }, { at: [1071, 268], to: "left" }] },
    { popo: { pose: "hello", at: [1290, 700] }, shadow: [1340, 882, 124], arrows: [{ at: [476, 760] }, { at: [786, 260], to: "left" }] },
    { popo: { pose: "search", at: [1310, 650] }, shadow: [1339, 832, 165], arrows: [{ at: [1095, 622], to: "left" }, { at: [616, 689] }] },
  ],
  "airport-tax": [
    { popo: { pose: "search", at: [150, 690] }, shadow: [179, 872, 165], arrows: [{ at: [770, 516], to: "down" }, { at: [948, 530], to: "down" }, { at: [1333, 670], to: "left" }] },
    { popo: { pose: "basic", at: [110, 715] }, shadow: [146, 897, 151], arrows: [{ at: [981, 384], to: "left" }, { at: [379, 647] }] },
    { popo: { pose: "tilt", at: [1150, 690] }, shadow: [1193, 872, 131], arrows: [{ at: [483, 314] }, { at: [1257, 218], to: "up" }] },
    { popo: { pose: "sparkle", at: [1375, 740] }, shadow: [1400, 922, 110], arrows: [{ at: [804, 628], to: "down" }, { at: [1110, 618], to: "down" }] },
  ],
  duty: [
    { popo: { pose: "basic", at: [1330, 720] }, shadow: [1366, 902, 151], arrows: [{ at: [333, 690] }, { at: [846, 484], to: "down" }] },
    { popo: { pose: "tilt", at: [1190, 690] }, shadow: [1233, 872, 131], arrows: [{ at: [990, 540], to: "left" }, { at: [498, 647] }] },
    { popo: { pose: "sparkle", at: [1290, 690] }, shadow: [1315, 872, 110], arrows: [{ at: [539, 185], to: "up" }, { at: [950, 773], to: "left" }, { at: [938, 505], to: "left" }] },
  ],
  complaint: [
    { popo: { pose: "tilt", at: [1310, 690] }, shadow: [1353, 872, 131], arrows: [{ at: [352, 527] }, { at: [1133, 649], to: "left" }] },
    { popo: { pose: "search", at: [1310, 690] }, shadow: [1339, 872, 165], arrows: [{ at: [342, 453] }, { at: [322, 670] }, { at: [1110, 425], to: "left" }] },
    { popo: { pose: "hello", at: [1310, 690] }, shadow: [1360, 872, 124], arrows: [{ at: [338, 427] }, { at: [334, 527] }, { at: [319, 761] }] },
  ],
  restroom: [
    { popo: { pose: "search", at: [36, 665] }, shadow: [65, 847, 165], arrows: [{ at: [1128, 492] }] },
    { popo: { pose: "tilt", at: [62, 465] }, shadow: [105, 647, 131], arrows: [{ at: [887, 140] }, { at: [632, 862], to: "up" }] },
    { popo: { pose: "hello", at: [318, 637], flip: true }, shadow: [364, 819, 131], arrows: [{ at: [815, 49] }] },
  ],
  luggage: [
    { popo: { pose: "basic", at: [1143, 750] }, shadow: [1179, 932, 151], arrows: [{ at: [488, 136] }, { at: [529, 647] }] },
    { popo: { pose: "tilt", at: [1230, 467] }, shadow: [1273, 649, 131], arrows: [{ at: [1002, 414], to: "left" }, { at: [1006, 523], to: "left" }] },
    { popo: { pose: "search", at: [1286, 700] }, shadow: [1315, 882, 165], arrows: [{ at: [1031, 544], to: "left" }, { at: [1036, 685], to: "left" }] },
  ],
  sim: [
    { popo: { pose: "search", at: [1310, 730] }, shadow: [1339, 912, 165], arrows: [{ at: [510, 464] }] },
    { popo: { pose: "tilt", at: [1310, 730] }, shadow: [1353, 912, 131], arrows: [{ at: [321, 440] }, { at: [1198, 440], to: "left" }] },
    { popo: { pose: "sparkle", at: [1310, 730] }, shadow: [1335, 912, 110], arrows: [{ at: [510, 442] }, { at: [506, 535] }] },
  ],
  wifi: [
    { popo: { pose: "basic", at: [95, 750] }, shadow: [131, 932, 151], arrows: [{ at: [498, 409] }, { at: [935, 513], to: "left" }] },
    { popo: { pose: "tilt", at: [1262, 735] }, shadow: [1305, 917, 131], arrows: [{ at: [545, 658] }, { at: [969, 518] }] },
    { popo: { pose: "sparkle", at: [1262, 735] }, shadow: [1287, 917, 110], arrows: [{ at: [555, 556] }, { at: [540, 675] }] },
  ],
  power: [
    { popo: { pose: "search", at: [214, 689] }, shadow: [243, 871, 165], arrows: [{ at: [976, 473], to: "left" }] },
    { popo: { pose: "tilt", at: [1333, 735] }, shadow: [1376, 917, 131], arrows: [{ at: [902, 570], to: "left" }, { at: [1313, 337], to: "up" }] },
    { popo: { pose: "sparkle", at: [1320, 735] }, shadow: [1345, 917, 110], arrows: [{ at: [590, 231] }, { at: [965, 452], to: "down" }] },
  ],
  trash: [
    { popo: { pose: "basic", at: [429, 750] }, shadow: [465, 932, 151], arrows: [{ at: [571, 205] }, { at: [571, 302] }] },
    { popo: { pose: "search", at: [965, 780] }, shadow: [995, 964, 165], arrows: [{ at: [129, 804], to: "up" }, { at: [732, 758], to: "up" }, { at: [1342, 753], to: "up" }] },
    { popo: { pose: "hello", at: [1038, 768] }, shadow: [1088, 951, 124], arrows: [{ at: [591, 152] }, { at: [584, 667] }] },
  ],
  post: [
    { popo: { pose: "basic", at: [357, 643] }, shadow: [393, 825, 151], arrows: [{ at: [1286, 547], to: "left" }, { at: [990, 619], to: "left" }] },
    { popo: { pose: "search", at: [214, 720] }, shadow: [243, 902, 165], arrows: [{ at: [910, 421], to: "left" }, { at: [907, 12] }] },
    { popo: { pose: "hello", at: [1345, 735] }, shadow: [1395, 917, 124], arrows: [{ at: [1193, 552], to: "left" }, { at: [888, 24] }] },
  ],
  router: [
    { popo: { pose: "basic", at: [100, 735] }, shadow: [136, 917, 151], arrows: [{ at: [839, 362] }, { at: [839, 457] }] },
    { popo: { pose: "tilt", at: [330, 775] }, shadow: [373, 957, 131], arrows: [{ at: [970, 305], to: "left" }, { at: [666, 804], to: "up" }] },
    { popo: { pose: "sparkle", at: [1340, 780] }, shadow: [1365, 962, 110], arrows: [{ at: [198, 611] }, { at: [832, 474], to: "up" }, { at: [1268, 607], to: "up" }] },
  ],
  tour: [
    { popo: { pose: "basic", at: [250, 640] }, shadow: [286, 822, 151], arrows: [{ at: [590, 293] }, { at: [1014, 450] }] },
    { popo: { pose: "tilt", at: [230, 700] }, shadow: [273, 882, 131], arrows: [{ at: [1485, 442], to: "left" }, { at: [1507, 635], to: "left" }] },
    { popo: { pose: "sparkle", at: [200, 700] }, shadow: [225, 882, 110], arrows: [{ at: [805, 350], to: "left" }, { at: [805, 472], to: "left" }, { at: [482, 706] }] },
  ],
  ambulance: [
    { popo: { pose: "search", at: [142, 680] }, shadow: [189, 862, 131], arrows: [{ at: [886, 185] }, { at: [887, 689] }] },
    { popo: { pose: "basic", at: [139, 693] }, shadow: [168, 875, 165], arrows: [{ at: [903, 112], to: "down", width: 85 }, { at: [1196, 605], width: 85 }] },
    { popo: { pose: "hello", at: [157, 689], flip: true }, shadow: [193, 871, 151], arrows: [{ at: [888, 184] }, { at: [1199, 363], to: "left" }] },
  ],
  police: [
    { popo: { pose: "search", at: [537, 631] }, shadow: [558, 823, 131], arrows: [{ at: [926, 192] }, { at: [924, 727] }] },
    { popo: { pose: "basic", at: [157, 689] }, shadow: [168, 875, 165], arrows: [{ at: [954, 258], to: "down", width: 85 }, { at: [1389, 295], to: "down", width: 85 }] },
    { popo: { pose: "hello", at: [1236, 464] }, shadow: [1276, 656, 151], arrows: [{ at: [924, 192] }] },
  ],
  fire: [
    { popo: { pose: "tilt", at: [499, 575] }, shadow: [559, 758, 131], arrows: [{ at: [767, 421] }] },
    { popo: { pose: "search", at: [137, 688] }, shadow: [166, 870, 165], arrows: [{ at: [974, 558] }] },
    { popo: { pose: "basic", at: [167, 704], flip: true }, shadow: [203, 886, 151], arrows: [{ at: [889, 185], width: 80 }, { at: [884, 722], width: 80 }] },
  ],
  pharmacy: [
    { popo: { pose: "basic", at: [139, 686], flip: true }, shadow: [186, 868, 131], arrows: [{ at: [454, 96] }] },
    { popo: { pose: "search", at: [119, 688] }, shadow: [148, 870, 165], arrows: [{ at: [1225, 354], to: "down", width: 65 }, { at: [475, 642], width: 65 }, { at: [671, 735], to: "up", width: 41 }] },
    { popo: { pose: "hello", at: [1323, 666] }, shadow: [1339, 858, 151], arrows: [{ at: [617, 349], width: 80 }, { at: [626, 432], width: 80 }, { at: [643, 518], width: 80 }] },
  ],
  emergency: [
    { popo: { pose: "tilt", at: [139, 686] }, shadow: [186, 868, 131], arrows: [{ at: [646, 155] }, { at: [634, 753] }] },
    { popo: { pose: "hello", at: [119, 688], flip: true }, shadow: [148, 870, 165], arrows: [{ at: [475, 626], width: 65 }, { at: [671, 735], to: "up", width: 41 }] },
    { popo: { pose: "basic", at: [123, 704] }, shadow: [159, 886, 151], arrows: [{ at: [901, 266] }, { at: [901, 478] }] },
  ],
  lost: [
    { popo: { pose: "tilt", at: [105, 672] }, shadow: [152, 854, 131], arrows: [{ at: [979, 277] }, { at: [988, 464] }] },
    { popo: { pose: "search", at: [120, 689] }, shadow: [149, 871, 165], arrows: [{ at: [891, 544], to: "up", width: 71 }, { at: [790, 664], width: 71 }] },
    { popo: { pose: "hello", at: [114, 708], flip: true }, shadow: [150, 890, 151], arrows: [{ at: [333, 342], width: 71 }, { at: [1182, 581], width: 71 }] },
  ],
  "station-lost": [
    { popo: { pose: "tilt", at: [139, 672] }, shadow: [186, 854, 131], arrows: [{ at: [224, 93] }, { at: [233, 214], to: "left" }, { at: [1281, 484] }] },
    { popo: { pose: "hello", at: [1214, 662] }, shadow: [1243, 845, 165], arrows: [{ at: [897, 145] }] },
    { popo: { pose: "basic", at: [155, 748], flip: true }, shadow: [191, 930, 151], arrows: [{ at: [894, 118] }, { at: [304, 435] }] },
  ],
  "taxi-lost": [
    { popo: { pose: "tilt", at: [139, 672] }, shadow: [186, 854, 131], arrows: [{ at: [496, 335] }, { at: [496, 661] }] },
    { popo: { pose: "search", at: [151, 683] }, shadow: [180, 865, 165], arrows: [{ at: [32, 302] }, { at: [698, 145] }] },
    { popo: { pose: "basic", at: [554, 687] }, shadow: [590, 869, 151], arrows: [{ at: [879, 506] }] },
  ],
  passport: [
    { popo: { pose: "tilt", at: [139, 672] }, shadow: [186, 854, 131], arrows: [{ at: [432, 181] }, { at: [852, 611] }] },
    { popo: { pose: "search", at: [151, 683] }, shadow: [180, 865, 165], arrows: [{ at: [736, 312] }, { at: [886, 445] }] },
    { popo: { pose: "basic", at: [155, 679] }, shadow: [191, 861, 151], arrows: [{ at: [712, 270] }, { at: [696, 389] }] },
  ],
  "lost-phone": [
    { popo: { pose: "tilt", at: [139, 672] }, shadow: [186, 854, 131], arrows: [{ at: [420, 368] }, { at: [588, 597], to: "down" }] },
    { popo: { pose: "search", at: [151, 683] }, shadow: [180, 865, 165], arrows: [{ at: [1021, 431] }, { at: [403, 344] }] },
    { popo: { pose: "basic", at: [155, 679] }, shadow: [191, 861, 151], arrows: [{ at: [580, 477] }, { at: [575, 710] }] },
  ],
  locker: [
    { popo: { pose: "search", at: [146, 710] }, shadow: [175, 892, 165], arrows: [{ at: [140, 356] }, { at: [510, 472], to: "up" }] },
    { popo: { pose: "tilt", at: [137, 690] }, shadow: [184, 872, 131], arrows: [{ at: [462, 488] }, { at: [462, 613] }] },
    { popo: { pose: "jump", at: [253, 691] }, shadow: [276, 899, 179], arrows: [{ at: [354, 111] }, { at: [661, 376] }] },
    { popo: { pose: "sparkle", at: [183, 703] }, shadow: [240, 885, 110], arrows: [{ at: [492, 383] }, { at: [499, 765] }] },
  ],
};
