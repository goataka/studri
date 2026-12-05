"use strict";

const STORAGE_KEY = "studri-phonics-v1";
const SOUND_KEY = `${STORAGE_KEY}-sound`;
const QUIZ_LENGTH = 10;
const PASS_STREAK = 3;
const MAX_WRONG_ENTRIES = 50;
const MAX_HISTORY_ENTRIES = 50;

const phonicsSounds = {
  "/s/": "ス",
  "/m/": "ム",
  "/f/": "フ",
  "/d/": "ドゥ",
  "/b/": "ブ",
  "/n/": "ヌ",
  "/p/": "プ",
  "/g/": "グ",
  "/k/": "ク",
  "/h/": "ハ",
  "/v/": "ヴ",
  "/z/": "ズ",
  "/kw/": "クゥ",
  "/ks/": "クス",
  "/t/": "トゥ",
  "/dʒ/": "ジュ",
  "/j/": "ユ",
  "/w/": "ウ",
  "/ŋg/": "ング",
  "/ŋ/": "ング",
  "/ʃ/": "シュ",
  "/ʒ/": "ジュ",
  "/tʃ/": "チ",
  "/θ/": "ス（息の音）",
  "/ð/": "ズ（声の音）",
  "/æ/": "ア",
  "/e/": "エ",
  "/ɪ/": "イ",
  "/i/": "イ",
  "/ɒ/": "オ",
  "/ʌ/": "ア（弱い）",
  "/ɑː/": "アー",
  "/ɔː/": "オー",
  "/ʊ/": "ウ",
  "/uː/": "ウー",
  "/iː/": "イー",
  "/eɪ/": "エイ",
  "/aɪ/": "アイ",
  "/oʊ/": "オウ",
  "/əʊ/": "オウ",
  "/juː/": "ユー",
  "/ɔɪ/": "オイ",
  "/aʊ/": "アウ",
  "/ə/": "ア（弱く）",
};
const phonicsLetterSounds = {
  a: "ア", b: "ブ", c: "ク", d: "ドゥ", e: "エ", f: "フ", g: "グ", h: "ハ", i: "イ",
  j: "ジュ", k: "ク", l: "ル", m: "ム", n: "ヌ", o: "オ", p: "プ", qu: "クゥ", r: "ル",
  s: "ス", t: "トゥ", u: "ア", v: "ヴ", w: "ウ", x: "クス", y: "ユ", z: "ズ",
};
const phonicsSoundPattern = new RegExp(
  Object.keys(phonicsSounds)
    .sort((left, right) => right.length - left.length)
    .map((symbol) => symbol.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|"),
  "g",
);

const alphabetLetterCourses = [
  { id: "alphabet-4", section: "母音", title: "アルファベットの母音", icon: "🔤", summary: "a・e・i・o・u の音", letters: ["a", "e", "i", "o", "u"] },
  { id: "alphabet-1", section: "子音", title: "アルファベットの子音①", icon: "🔤", summary: "b・c・d・f・g・h の音", letters: ["b", "c", "d", "f", "g", "h"] },
  { id: "alphabet-2", section: "子音", title: "アルファベットの子音②", icon: "🔤", summary: "j・k・l・m・n・p の音", letters: ["j", "k", "l", "m", "n", "p"] },
  { id: "alphabet-3", section: "子音", title: "アルファベットの子音③", icon: "🔤", summary: "r・s・t・v・w・y・z の音", letters: ["r", "s", "t", "v", "w", "y", "z"] },
];

// 今ある alphabet の問題を、そのことばの文字が属するコースへ振り分ける
const legacyAlphabetCourse = {
  fish: "alphabet-1", dog: "alphabet-1", bag: "alphabet-1",
  map: "alphabet-2", kite: "alphabet-2", jam: "alphabet-2",
  sun: "alphabet-3", van: "alphabet-3", zip: "alphabet-3", queen: "alphabet-3",
  box: "alphabet-3", red: "alphabet-3", top: "alphabet-3", yes: "alphabet-3",
};

// 文字ごとのれいことば（一覧表のれいのことば・ことばカナに基づく）
const letterExampleWords = {
  a: { word: "apple", split: "ア(ッ)・プ・ル", joined: "アップル", meaning: "りんご" },
  b: { word: "bus", split: "ブ・ア・ス", joined: "バス", meaning: "乗り物" },
  c: { word: "cat", split: "ク・ア(ッ)・トゥ・オ", joined: "キャット", meaning: "ねこ" },
  d: { word: "dog", split: "ドゥ・オ(ッ)・グ", joined: "ドッグ", meaning: "犬" },
  e: { word: "egg", split: "エ(ッ)・グ", joined: "エッグ", meaning: "たまご" },
  f: { word: "fish", split: "フ・ィ(ッ)・シュ", joined: "フィッシュ", meaning: "魚" },
  g: { word: "gorilla", split: "グ・オ・ル・イ・ル・ア", joined: "ゴリラ", meaning: "動物" },
  h: { word: "hat", split: "ハ(ッ)・トゥ・オ", joined: "ハット", meaning: "ぼうし" },
  i: { word: "ink", split: "イ・ン・ク", joined: "インク", meaning: "インク" },
  j: { word: "juice", split: "ジュー・ス", joined: "ジュース", meaning: "飲み物" },
  k: { word: "king", split: "ク・イ・ン・グ", joined: "キング", meaning: "王様" },
  l: { word: "lemon", split: "ル・エ・ム・オ・ン", joined: "レモン", meaning: "くだもの" },
  m: { word: "milk", split: "ム・イ・ル・ク", joined: "ミルク", meaning: "ぎゅうにゅう" },
  n: { word: "nut", split: "ヌ・ア(ッ)・ツ", joined: "ナッツ", meaning: "木の実" },
  o: { word: "orange", split: "オ・ル・エ・ン・ジュ・イ", joined: "オレンジ", meaning: "くだもの" },
  p: { word: "pen", split: "プ・エ・ン", joined: "ペン", meaning: "書くもの" },
  r: { word: "robot", split: "ル・オ・ブ・オ(ッ)・トゥ・オ", joined: "ロボット", meaning: "ロボット" },
  s: { word: "sun", split: "ス・ア・ン", joined: "サン", meaning: "太陽" },
  t: { word: "tomato", split: "トゥ・オ・ム・ア・トゥ・オ", joined: "トマト", meaning: "やさい" },
  u: { word: "umbrella", split: "ア・ン・ブ・ル・エ・ル・ア", joined: "アンブレラ", meaning: "かさ" },
  v: { word: "violin", split: "ブ・ア・イ・オ・ル・イ・ン", joined: "バイオリン", meaning: "がっき" },
  w: { word: "watch", split: "ウ・ォ(ッ)・チ", joined: "ウォッチ", meaning: "うでどけい" },
  y: { word: "yo-yo", split: "ユ・オー・ユ・オー", joined: "ヨーヨー", meaning: "おもちゃ" },
  z: { word: "zoo", split: "ズー", joined: "ズー", meaning: "動物園" },
};

// コースの難しさ（★1〜3）と、学年のめやす。おとなが確認しやすいよう、コースごとに決めて書く
const courseDifficulty = {
  "alphabet-4": { stars: 1, grade: "小学1年ごろ" },
  "alphabet-1": { stars: 1, grade: "小学1年ごろ" },
  "alphabet-2": { stars: 1, grade: "小学1年ごろ" },
  "alphabet-3": { stars: 1, grade: "小学1年ごろ" },
  "short-vowels": { stars: 1, grade: "小学1年ごろ" },
  "consonant-teams": { stars: 2, grade: "小学2年ごろ" },
  "silent-e": { stars: 2, grade: "小学2年ごろ" },
  "vowel-teams": { stars: 2, grade: "小学2年ごろ" },
  "consonant-blends": { stars: 2, grade: "小学2年ごろ" },
  "silent-e-2": { stars: 2, grade: "小学2年ごろ" },
  "consonant-exceptions": { stars: 3, grade: "小学3年ごろ" },
  "vowel-teams-2": { stars: 3, grade: "小学3年ごろ" },
  "r-vowels": { stars: 3, grade: "小学3年ごろ" },
  "tricky-1": { stars: 1, grade: "小学1年ごろ" },
  "tricky-2": { stars: 2, grade: "小学2年ごろ" },
  "tricky-3": { stars: 3, grade: "小学3年ごろ" },
};

const courses = [
  ...alphabetLetterCourses,
  { id: "short-vowels", title: "みじかい母音", icon: "🍎", summary: "みじかい母音の音と、3文字のことば（cat・dog など）" },
  { id: "consonant-teams", title: "子音の組み合わせ", icon: "🐚", summary: "sh・ch・th・ph・wh などのつづり" },
  { id: "silent-e", title: "サイレントe", icon: "✨", summary: "おわりのeで母音の音がかわることば" },
  { id: "vowel-teams", title: "母音のペア", icon: "🌈", summary: "ai・ee・oa・oo など、母音が2つならぶつづり" },
  ...patternLessons,
  ...trickyWordLessons,
];

const questionBank = {
  alphabet: [
    { level: 0, prompt: "sun のはじめの音はどれ？", word: "sun", display: "？・ア・ン", answer: "/s/", choices: ["/s/", "/m/", "/t/", "/f/"], explanation: "sun は ス の音で始まるよ。S の音を思い出そう。" },
    { level: 0, prompt: "map のはじめの音はどれ？", word: "map", display: "？・ア・プ", answer: "/m/", choices: ["/m/", "/n/", "/b/", "/p/"], explanation: "map は ム の音で始まるよ。くちびるをとじて出す音だよ。" },
    { level: 0, prompt: "fish のはじめの音はどれ？", word: "fish", display: "？(ッ)・シュ", answer: "/f/", choices: ["/f/", "/v/", "/s/", "/h/"], explanation: "fish は フ の音で始まるよ。" },
    { level: 0, prompt: "dog のはじめの音はどれ？", word: "dog", display: "？(ッ)・グ", answer: "/d/", choices: ["/d/", "/b/", "/g/", "/t/"], explanation: "dog は ドゥ の音で始まるよ。" },
    { level: 1, prompt: "bag のはじめの音を表す文字は？", word: "bag", display: "？・ア・グ", answer: "b", choices: ["b", "d", "p", "g"], explanation: "bag は b の音で始まることば。文字 b が ブ を表すよ。" },
    { level: 1, prompt: "kite のはじめの音を表す文字は？", word: "kite", display: "？・アイ・ト", answer: "k", choices: ["k", "h", "t", "g"], explanation: "kite は ク の音で始まるよ。ここでは k がその音を表すよ。" },
    { level: 2, prompt: "van のはじめの音はどれ？", word: "van", display: "？・ア・ン", answer: "/v/", choices: ["/v/", "/f/", "/w/", "/b/"], explanation: "van は ヴ の音で始まるよ。f の音とくべつしてみよう。" },
    { level: 2, prompt: "zip のはじめの音を表す文字は？", word: "zip", display: "？・イ・プ", answer: "z", choices: ["z", "s", "j", "x"], explanation: "zip は ズ の音で始まるよ。文字 z の音だね。" },
    { level: 3, prompt: "queen のはじめの音の組み合わせは？", word: "queen", display: "？・イー・ン", answer: "qu", choices: ["qu", "kw", "q", "ch"], explanation: "queen のはじめの音は ク・ウ。つづりでは qu がその音を表すよ。" },
    { level: 3, prompt: "box のさいごの音はどれ？", word: "box", display: "ブ・オ・？", answer: "/ks/", choices: ["/ks/", "/s/", "/z/", "/k/"], explanation: "box の x はおわりで クス の音を表すよ。" },
    { level: 0, prompt: "red のはじめの音を表す文字は？", word: "red", display: "？・エ・ド", answer: "r", choices: ["r", "h", "w", "d"], explanation: "red は r の音で始まることばだよ。" },
    { level: 1, prompt: "top のはじめの音はどれ？", word: "top", display: "？・オ・プ", answer: "/t/", choices: ["/t/", "/d/", "/p/", "/k/"], explanation: "top は トゥ の音で始まるよ。" },
    { level: 2, prompt: "jam のはじめの音を表す文字は？", word: "jam", display: "？・ア・ム", answer: "j", choices: ["j", "g", "y", "c"], explanation: "jam は ジ の音で始まるよ。文字 j が使われるね。" },
    { level: 3, prompt: "yes のはじめの音はどれ？", word: "yes", display: "？・エ・ス", answer: "/j/", choices: ["/j/", "/dʒ/", "/i/", "/w/"], explanation: "yes の y はヤ行の音 ユ だよ。" },
  ],
  "short-vowels": [
    { level: 0, prompt: "cat の母音 a の音はどれ？", word: "cat", display: "ク・？・ト", answer: "/æ/", choices: ["/æ/", "/e/", "/ɪ/", "/ʊ/"], explanation: "cat の a は短い ア の音だよ。" },
    { level: 0, prompt: "bed の母音 e の音はどれ？", word: "bed", display: "ブ・？・ド", answer: "/e/", choices: ["/e/", "/æ/", "/iː/", "/ɒ/"], explanation: "bed の e は短い エ の音だよ。" },
    { level: 0, prompt: "pig の母音 i の音はどれ？", word: "pig", display: "プ・？・グ", answer: "/ɪ/", choices: ["/ɪ/", "/aɪ/", "/e/", "/uː/"], explanation: "pig の i は短い イ の音だよ。" },
    { level: 1, prompt: "hot の母音 o の音はどれ？", word: "hot", display: "ハ・？・ト", answer: "/ɒ/", choices: ["/ɒ/", "/oʊ/", "/ʌ/", "/ɔɪ/"], explanation: "hot の o は短い オ の音だよ。" },
    { level: 1, prompt: "sun の母音 u の音はどれ？", word: "sun", display: "ス・？・ン", answer: "/ʌ/", choices: ["/ʌ/", "/uː/", "/ʊ/", "/ɒ/"], explanation: "sun の u は短い ア の音だよ。" },
    { level: 1, prompt: "map のまんなかの音に合う文字は？", word: "m_p", display: "ム・？・プ", answer: "a", choices: ["a", "e", "i", "o"], explanation: "map は m-a-p。まんなかの a が短い ア の音を表すよ。" },
    { level: 2, prompt: "hen のまんなかの音に合う文字は？", word: "h_n", display: "ハ・？・ン", answer: "e", choices: ["e", "a", "o", "i"], explanation: "hen は h-e-n。e が短い エ の音を表すよ。" },
    { level: 2, prompt: "cup のまんなかの音はどれ？", word: "cup", display: "ク・？・プ", answer: "/ʌ/", choices: ["/ʌ/", "/ɪ/", "/e/", "/iː/"], explanation: "cup の u は短い ア の音だよ。" },
    { level: 3, prompt: "fox のまんなかの音に合う文字は？", word: "f_x", display: "フ・？・クス", answer: "o", choices: ["o", "a", "i", "e"], explanation: "fox は f-o-x。o が短い オ の音を表すよ。" },
    { level: 3, prompt: "web のまんなかの音はどれ？", word: "web", display: "ウ・？・ブ", answer: "/e/", choices: ["/e/", "/æ/", "/ɒ/", "/ʊ/"], explanation: "web の e は短い エ の音だよ。" },
    { level: 0, prompt: "fin の母音 i の音はどれ？", word: "fin", display: "フ・？・ン", answer: "/ɪ/", choices: ["/ɪ/", "/iː/", "/e/", "/ʌ/"], explanation: "fin の i は短い イ の音だよ。" },
    { level: 2, prompt: "bag の母音 a の音はどれ？", word: "bag", display: "ブ・？・グ", answer: "/æ/", choices: ["/æ/", "/e/", "/ɑː/", "/ɒ/"], explanation: "bag の a は短い ア の音だよ。" },
  ],
  "consonant-teams": [
    { level: 0, prompt: "ship の sh が表すはじめの音は？", word: "ship", display: "？・イ・プ", answer: "/ʃ/", choices: ["/ʃ/", "/s/", "/tʃ/", "/h/"], explanation: "sh は2文字で シュ の音を表すよ。" },
    { level: 0, prompt: "chin の ch が表すはじめの音は？", word: "chin", display: "？・イ・ン", answer: "/tʃ/", choices: ["/tʃ/", "/ʃ/", "/k/", "/dʒ/"], explanation: "ch は2文字で チ の音を表すよ。" },
    { level: 0, prompt: "thin の th が表すはじめの音は？", word: "thin", display: "？・イ・ン", answer: "/θ/", choices: ["/θ/", "/ð/", "/f/", "/t/"], explanation: "thin の th は ス（息の音） の音。したさきを歯のあいだに軽く出すよ。" },
    { level: 1, prompt: "this の th が表すはじめの音は？", word: "this", display: "？・イ・ス", answer: "/ð/", choices: ["/ð/", "/θ/", "/d/", "/z/"], explanation: "this の th は声を出す ズ（声の音） の音だよ。" },
    { level: 1, prompt: "phone の ph が表すはじめの音は？", word: "phone", display: "？・オ・ン", answer: "/f/", choices: ["/f/", "/p/", "/h/", "/v/"], explanation: "ph は フ の音を表すつづりだよ。" },
    { level: 1, prompt: "white の wh が表すはじめの音は？", word: "white", display: "？・ワ・イ・ト", answer: "ホ", choices: ["ホ", "ウ", "フ", "ハ"], explanation: "white の wh は「ホ」と読むよ。ホワイト（白）の音だね。" },
    { level: 2, prompt: "ring の ng が表すさいごの音は？", word: "ring", display: "リ・？", answer: "/ŋ/", choices: ["/ŋ/", "/n/", "/g/", "/k/"], explanation: "ng はおわりで ング の音を表すことがあるよ。" },
    { level: 2, prompt: "duck の ck が表すさいごの音は？", word: "duck", display: "ド・ア・？", answer: "/k/", choices: ["/k/", "/s/", "/tʃ/", "/g/"], explanation: "ck は2文字で ク の音を表すよ。" },
    { level: 3, prompt: "shop の sh が表すはじめの音は？", word: "shop", display: "？・オ・プ", answer: "/ʃ/", choices: ["/ʃ/", "/tʃ/", "/ʒ/", "/s/"], explanation: "shop の sh は シュ の音だよ。" },
    { level: 3, prompt: "chat の ch が表すはじめの音は？", word: "chat", display: "？・ア・ト", answer: "/tʃ/", choices: ["/tʃ/", "/ʃ/", "/k/", "/h/"], explanation: "chat の ch は チ の音だよ。" },
    { level: 1, prompt: "bath の th が表すさいごの音は？", word: "bath", display: "ブ・ア・？", answer: "/θ/", choices: ["/θ/", "/ð/", "/t/", "/f/"], explanation: "bath の th は声を出さない ス（息の音） の音だよ。" },
    { level: 2, prompt: "sing の ng が表すさいごの音は？", word: "sing", display: "ス・イ・？", answer: "/ŋ/", choices: ["/ŋ/", "/n/", "/g/", "/dʒ/"], explanation: "sing の ng は ング の音だよ。" },
  ],
  "silent-e": [
    { level: 0, prompt: "cap に e をつけた cape の a はどの音？", word: "cape", display: "ク・？・プ", answer: "/eɪ/", choices: ["/eɪ/", "/æ/", "/e/", "/ɑː/"], explanation: "おわりの e は発音しないけれど、a をアルファベットの名前に近い エイ にするよ。" },
    { level: 0, prompt: "kit に e をつけた kite の i はどの音？", word: "kite", display: "ク・？・ト", answer: "/aɪ/", choices: ["/aɪ/", "/ɪ/", "/iː/", "/eɪ/"], explanation: "おわりの e で i が アイ の音になるよ。" },
    { level: 0, prompt: "hop に e をつけた hope の o はどの音？", word: "hope", display: "ハ・？・プ", answer: "/oʊ/", choices: ["/oʊ/", "/ɒ/", "/ɔː/", "/ʌ/"], explanation: "おわりの e で o が オウ の音になるよ。" },
    { level: 1, prompt: "cub に e をつけた cube の u はどの音？", word: "cube", display: "ク・？・ブ", answer: "/juː/", choices: ["/juː/", "/ʌ/", "/ʊ/", "/uː/"], explanation: "おわりの e で u が ユー の音になることばがあるよ。" },
    { level: 1, prompt: "mad と made。おわりで発音しない文字は？", word: "made", display: "マ・ド・？", answer: "e", choices: ["e", "a", "d", "m"], explanation: "made のさいごの e は発音しないサイレントeだよ。" },
    { level: 1, prompt: "not と note。おわりで発音しない文字は？", word: "note", display: "ノ・ト・？", answer: "e", choices: ["e", "o", "t", "n"], explanation: "note のさいごの e は発音しないよ。o の音がかわる合図だね。" },
    { level: 2, prompt: "fin と fine。母音 i がかわる理由は？", word: "fine", display: "フ・イ・ン・？", answer: "さいごのe", choices: ["さいごのe", "はじめのf", "おわりのn", "母音がない"], explanation: "おわりの e が i の音を アイ にかえるよ。" },
    { level: 2, prompt: "pet と Pete。母音 e の音がかわる合図は？", word: "Pete", display: "ペ・ト・？", answer: "さいごのe", choices: ["さいごのe", "はじめのP", "おわりのt", "文字が2つ"], explanation: "おわりの e によって、母音がアルファベットの名前の音になるよ。" },
    { level: 3, prompt: "tap と tape。おわりの e の音は？", word: "tape", display: "ト・エイ・プ・？", answer: "発音しない", choices: ["発音しない", "/e/", "/iː/", "/ə/"], explanation: "サイレントeはおわりで発音せず、前の母音の音にえいきょうするよ。" },
    { level: 3, prompt: "cut と cute。cute の u はどの音？", word: "cute", display: "キュ・？・ト", answer: "/juː/", choices: ["/juː/", "/ʌ/", "/ʊ/", "/aɪ/"], explanation: "cute の u は ユー の音。さいごの e は発音しないよ。" },
    { level: 2, prompt: "hop と hope。hope の o はどの音？", word: "hope", display: "ハ・？・プ", answer: "/oʊ/", choices: ["/oʊ/", "/ɒ/", "/ʌ/", "/ɔɪ/"], explanation: "hope の o は オウ。おわりの e が合図だよ。" },
    { level: 3, prompt: "rid と ride。ride の i はどの音？", word: "ride", display: "ラ・？・ド", answer: "/aɪ/", choices: ["/aɪ/", "/ɪ/", "/iː/", "/eɪ/"], explanation: "ride の i は アイ の音だよ。" },
  ],
  "vowel-teams": [
    { level: 0, prompt: "rain の ai が表す母音の音は？", word: "rain", display: "レ・？・ン", answer: "/eɪ/", choices: ["/eɪ/", "/æ/", "/iː/", "/aɪ/"], explanation: "rain の ai は エイ の音を表すよ。" },
    { level: 0, prompt: "seed の ee が表す母音の音は？", word: "seed", display: "ス・？・ド", answer: "/iː/", choices: ["/iː/", "/ɪ/", "/eɪ/", "/uː/"], explanation: "seed の ee は イー の音を表すよ。" },
    { level: 0, prompt: "boat の oa が表す母音の音は？", word: "boat", display: "ブ・？・ト", answer: "/oʊ/", choices: ["/oʊ/", "/ɒ/", "/ɔɪ/", "/aʊ/"], explanation: "boat の oa は オウ の音を表すよ。" },
    { level: 1, prompt: "moon の oo が表す母音の音は？", word: "moon", display: "ム・？・ン", answer: "/uː/", choices: ["/uː/", "/ʊ/", "/ʌ/", "/ɔː/"], explanation: "moon の oo は ウー の音だよ。" },
    { level: 1, prompt: "book の oo が表す母音の音は？", word: "book", display: "ブ・？・ク", answer: "/ʊ/", choices: ["/ʊ/", "/uː/", "/oʊ/", "/ɒ/"], explanation: "book の oo は moon とちがって、短い ウ の音だよ。" },
    { level: 1, prompt: "seed のまんなかの音に合うつづりは？", word: "s__d", display: "ス・？・ド", answer: "ee", choices: ["ee", "ea", "ai", "oa"], explanation: "seed は ee が イー の音を表すよ。" },
    { level: 2, prompt: "play の ay が表す母音の音は？", word: "play", display: "プ・ル・？", answer: "/eɪ/", choices: ["/eɪ/", "/æ/", "/aɪ/", "/ɔɪ/"], explanation: "play の ay は エイ の音を表すよ。" },
    { level: 2, prompt: "coin の oi が表す母音の音は？", word: "coin", display: "ク・？・ン", answer: "/ɔɪ/", choices: ["/ɔɪ/", "/oʊ/", "/aɪ/", "/aʊ/"], explanation: "coin の oi は オイ の音だよ。" },
    { level: 3, prompt: "cloud の ou が表す母音の音は？", word: "cloud", display: "ク・ル・？・ド", answer: "/aʊ/", choices: ["/aʊ/", "/oʊ/", "/uː/", "/ɔɪ/"], explanation: "cloud の ou は アウ の音を表すよ。" },
    { level: 3, prompt: "train の ai が表す母音の音は？", word: "train", display: "ト・ラ・？・ン", answer: "/eɪ/", choices: ["/eɪ/", "/aɪ/", "/æ/", "/e/"], explanation: "train の ai は エイ の音だよ。" },
    { level: 2, prompt: "day の ay が表す母音の音は？", word: "day", display: "ド・？", answer: "/eɪ/", choices: ["/eɪ/", "/æ/", "/aɪ/", "/iː/"], explanation: "day の ay は エイ の音を表すよ。" },
    { level: 3, prompt: "book の oo が表す母音の音は？", word: "book", display: "ブ・？・ク", answer: "/ʊ/", choices: ["/ʊ/", "/uː/", "/əʊ/", "/ɪ/"], explanation: "book の oo は短い ウ の音だよ。" },
  ],
};

const wordInfo = {
  "sun": { split: "ス・ア・ン", joined: "サン", meaning: "太陽" },
  "map": { split: "ム・ア(ッ)・プ", joined: "マップ", meaning: "地図" },
  "fish": { split: "フ・ィ(ッ)・シュ", joined: "フィッシュ", meaning: "魚" },
  "dog": { split: "ドゥ・オ(ッ)・グ", joined: "ドッグ", meaning: "犬" },
  "bag": { split: "ブ・ア(ッ)・グ", joined: "バッグ", meaning: "かばん" },
  "kite": { split: "ク・ア・イ・トゥ・オ", joined: "カイト", meaning: "たこ" },
  "van": { split: "ヴ・ア・ン", joined: "ヴァン", meaning: "ちいさなバン" },
  "zip": { split: "ズ・イ(ッ)・プ", joined: "ジップ", meaning: "ファスナー" },
  "queen": { split: "ク・イー・ン", joined: "クイーン", meaning: "女王" },
  "box": { split: "ブ・オ(ッ)・ク・ス", joined: "ボックス", meaning: "箱" },
  "red": { split: "ル・エ(ッ)・ドゥ・オ", joined: "レッド", meaning: "赤" },
  "top": { split: "トゥ・オ(ッ)・プ", joined: "トップ", meaning: "てっぺん" },
  "jam": { split: "ジュ・ア・ム", joined: "ジャム", meaning: "ジャム" },
  "yes": { split: "イ・エ・ス", joined: "イエス", meaning: "はい" },
  "cat": { split: "ク・ア(ッ)・トゥ・オ", joined: "キャット", meaning: "ねこ" },
  "bed": { split: "ブ・エ(ッ)・ドゥ・オ", joined: "ベッド", meaning: "ベッド" },
  "pig": { split: "プ・イ(ッ)・グ", joined: "ピッグ", meaning: "ぶた" },
  "hot": { split: "ハ・オ(ッ)・トゥ・オ", joined: "ホット", meaning: "あつい" },
  "hen": { split: "ハ・エ・ン", joined: "ヘン", meaning: "めすのニワトリ" },
  "cup": { split: "ク・ア(ッ)・プ", joined: "カップ", meaning: "カップ" },
  "fox": { split: "フ・ォ(ッ)・ク・ス", joined: "フォックス", meaning: "キツネ" },
  "web": { split: "ウ・ェ・ブ", joined: "ウェブ", meaning: "クモのす" },
  "fin": { split: "フ・ィ・ン", joined: "フィン", meaning: "ひれ" },
  "ship": { split: "シュ・イ(ッ)・プ", joined: "シップ", meaning: "船" },
  "chin": { split: "チ・ン", joined: "チン", meaning: "あご" },
  "thin": { split: "ス・イ・ン", joined: "シン", meaning: "うすい、ほそい" },
  "this": { split: "ズ・イ・ス", joined: "ディス", meaning: "これ" },
  "phone": { split: "フ・ォ・ン", joined: "フォン", meaning: "電話" },
  "whale": { split: "ウ・ェ・イ・ル", joined: "ウェイル", meaning: "クジラ" },
  "ring": { split: "ル・イ・ン・グ", joined: "リング", meaning: "ゆびわ" },
  "duck": { split: "ドゥ・ア(ッ)・ク", joined: "ダック", meaning: "アヒル" },
  "shop": { split: "シュ・オ(ッ)・プ", joined: "ショップ", meaning: "店" },
  "chat": { split: "チ・ア(ッ)・トゥ・オ", joined: "チャット", meaning: "おしゃべり" },
  "bath": { split: "ブ・ア・ス", joined: "バス", meaning: "おふろ" },
  "sing": { split: "シュ・イ・ン・グ", joined: "シング", meaning: "歌う" },
  "cape": { split: "ク・エ・イ・プ", joined: "ケイプ", meaning: "マント" },
  "hope": { split: "ハ・オー・プ", joined: "ホープ", meaning: "きぼう" },
  "cube": { split: "ク・ユー・ブ", joined: "キューブ", meaning: "立方体" },
  "made": { split: "ム・エ・イ・ドゥ・オ", joined: "メイド", meaning: "作られた" },
  "note": { split: "ヌ・オー・トゥ・オ", joined: "ノート", meaning: "メモ" },
  "fine": { split: "フ・ァ・イ・ン", joined: "ファイン", meaning: "元気な、すばらしい" },
  "Pete": { split: "プ・イー・トゥ・オ", joined: "ピート", meaning: "人名" },
  "tape": { split: "トゥ・エー・プ", joined: "テープ", meaning: "テープ" },
  "cute": { split: "ク・ユー・トゥ・オ", joined: "キュート", meaning: "かわいい" },
  "ride": { split: "ル・ア・イ・ドゥ・オ", joined: "ライド", meaning: "乗る" },
  "rain": { split: "ル・エ・イ・ン", joined: "レイン", meaning: "雨" },
  "seed": { split: "ス・イー・ドゥ・オ", joined: "シード", meaning: "たね" },
  "boat": { split: "ブ・オー・トゥ・オ", joined: "ボート", meaning: "ボート" },
  "moon": { split: "ムー・ン", joined: "ムーン", meaning: "月" },
  "book": { split: "ブ(ッ)・ク", joined: "ブック", meaning: "本" },
  "play": { split: "プ・ル・エ・イ", joined: "プレイ", meaning: "遊ぶ" },
  "coin": { split: "ク・オ・イ・ン", joined: "コイン", meaning: "お金" },
  "cloud": { split: "ク・ル・ア・ウ・ドゥ・オ", joined: "クラウド", meaning: "雲" },
  "train": { split: "トゥ・オ・ル・エ・イ・ン", joined: "トレイン", meaning: "電車" },
  "day": { split: "ドゥ・エ・イ", joined: "デイ", meaning: "日" },
  "m_p": { split: "ム・ア(ッ)・プ", joined: "マップ", meaning: "地図" },
  "h_n": { split: "ハ・エ・ン", joined: "ヘン", meaning: "めすのニワトリ" },
  "f_x": { split: "フ・ォ(ッ)・ク・ス", joined: "フォックス", meaning: "キツネ" },
  "s__d": { split: "シュ・イー・ドゥ・オ", joined: "シード", meaning: "たね" },
};

for (const example of Object.values(letterExampleWords)) {
  if (!wordInfo[example.word]) {
    wordInfo[example.word] = { split: example.split, joined: example.joined, meaning: example.meaning };
  }
}

// 結果と説明では、弱い「ア」を「ア（弱い）」と書く（ボタンの選択肢は「ア」のまま）
const phonicsResultSounds = { "/ʌ/": "ア（弱い）", "/ə/": "ア（弱い）" };
const phonicsLetterResultSounds = { u: "ア（弱い）" };
const kanaOfAnswer = (answer) => answer === "/ʌ/"
  ? "ア（弱い）"
  : phonicsLetterSounds[answer] || phonicsSounds[answer] || answer;
function kanaOfLetter(letter) {
  return phonicsLetterResultSounds[letter] || phonicsLetterSounds[letter];
}
// 正解したときに出す「おなじ音のほかのことば」のための見出し
function soundLabelOf(answer) {
  return phonicsLetterResultSounds[answer] || phonicsResultSounds[answer]
    || phonicsSounds[answer] || phonicsLetterSounds[answer] || answer;
}

function pickDistinct(candidates, count, keyOf) {
  const picked = [];
  const keys = new Set();
  for (const candidate of candidates) {
    const key = keyOf(candidate);
    if (keys.has(key)) continue;
    keys.add(key);
    picked.push(candidate);
    if (picked.length === count) break;
  }
  return picked;
}

function buildLetterQuestions(course) {
  const questions = [];
  course.letters.forEach((letter) => {
    const example = letterExampleWords[letter];
    const kana = phonicsLetterSounds[letter];
    const display = ["？", ...example.split.split("・").slice(1)].join("・");
    const candidates = Object.keys(phonicsLetterSounds)
      .filter((other) => other !== letter && phonicsLetterSounds[other] !== kana)
      .sort((left, right) => Number(course.letters.includes(right)) - Number(course.letters.includes(left)));
    const distractors = pickDistinct(candidates, 3, (other) => phonicsLetterSounds[other]);
    // u の音は弱い「ア」。ボタンは「ア」のまま、結果では「ア（弱い）」と出すため記号で持つ
    const soundAnswer = letter === "u" ? "/ʌ/" : kana;
    questions.push({
      level: 0,
      prompt: `${example.word} のはじめの音を表す文字は？`,
      word: example.word,
      display,
      answer: letter,
      choices: [letter, ...distractors],
      explanation: `${example.word} は ${letter} の音で始まることばだよ。`,
      hint: `${example.word}（${example.joined}）のはじめの音を、ローマ字で考えてみよう。`,
      letterSound: true,
    });
    questions.push({
      level: 1,
      prompt: `文字 ${letter} の音はどれ？`,
      word: example.word,
      answer: soundAnswer,
      choices: [soundAnswer, ...distractors.map((other) => phonicsLetterSounds[other])],
      explanation: `${letter} の音は ${kanaOfLetter(letter)} だよ。れい：${example.word}（${example.joined}）。`,
      hint: `${example.word}（${example.joined}）のはじめの音だよ。`,
    });
  });
  return questions;
}

for (const course of alphabetLetterCourses) {
  questionBank[course.id] = [
    ...questionBank.alphabet.filter((question) => legacyAlphabetCourse[question.word] === course.id),
    ...buildLetterQuestions(course),
  ];
}
delete questionBank.alphabet;

// ヒント：よみごとに、日本で身近なカタカナえいごのれいと音のくぎりを示す
const soundExampleWords = {
  "ア": "アップル", "エ": "エッグタルト", "イ": "インターネット", "オ": "オレンジ",
  "ウ": "ウィンナー", "アイ": "アイス", "エイ": "ケーキ", "オウ": "ホーム",
  "オイ": "コイン", "アウ": "カウンター", "イー": "ティー", "ウー": "スープ",
  "ユー": "ユーモア", "ア（弱く）": "アバウト", "ア（弱い）": "カップ",
  "ブ": "ブログ", "ク": "クッキー", "グ": "グッズ", "ドゥ": "ドリンク",
  "ヌ": "ヌードル", "プ": "プレゼント", "ス": "スマホ", "ズ": "ズーム",
  "フ": "フィレオフィッシュ", "ハ": "ハンバーガー", "ム": "ムービー", "ル": "ルール",
  "ヴ": "ヴァイオリン", "ジュ": "ジュース", "シュ": "シュークリーム", "チ": "チキン",
  "ユ": "ユニフォーム", "トゥ": "トゥモロー", "ング": "リング", "クゥ": "クイズ",
  "クス": "ボックス", "ス（したさきを歯のあいだに）": "サンクス", "ズ（したさきを歯のあいだに）": "ブラザー",
};
const exampleSyllables = {
  "アップル": "ア(ッ)・プ・ル", "エッグタルト": "エ(ッ)・グ・トゥ・ア・ル・トゥ・オ",
  "インターネット": "イ・ン・トゥ・アー・ヌ・エ(ッ)・トゥ・オ", "オレンジ": "オ・ル・エ・ン・ジュ・イ",
  "ウィンナー": "ウ・ィ・ン・ヌ・アー", "アイス": "ア・イ・ス", "ケーキ": "ク・エー・ク・イ",
  "ホーム": "ハ・オー・ム", "コイン": "ク・オ・イ・ン", "カウンター": "ク・ア・ウ・ン・トゥ・アー",
  "ティー": "トゥ・イー", "スープ": "スー・プ", "ユーモア": "ユー・ム・オ・ア",
  "ブログ": "ブ・ル・オ・グ", "クッキー": "ク(ッ)・ク・イー", "グッズ": "グ(ッ)・ズ",
  "ドリンク": "ドゥ・オ・ル・イ・ン・ク", "ヌードル": "ヌー・ドゥ・オ・ル", "プレゼント": "プ・ル・エ・ズ・エ・ン・トゥ・オ",
  "スマホ": "ス・ム・ア・ハ・オ", "ズーム": "ズー・ム", "フィレオフィッシュ": "フ・ィ・ル・エ・オ・フ・ィ(ッ)・シュ",
  "ハンバーガー": "ハ・ン・ブ・アー・グ・アー", "ムービー": "ムー・ブ・イー", "ルール": "ルー・ル",
  "ヴァイオリン": "ヴ・ア・イ・オ・ル・イ・ン", "ジュース": "ジュー・ス", "シュークリーム": "シュー・ク・ル・イー・ム",
  "チキン": "チ・ク・イ・ン", "ユニフォーム": "ユ・ヌ・イ・フ・ォー・ム", "トゥモロー": "トゥ・ム・オ・ル・オー",
  "リング": "ル・イ・ン・グ", "クイズ": "ク・イ・ズ", "カップ": "ク・ア(ッ)・プ", "アバウト": "ア・ブ・ア・ウ・トゥ・オ",
  "ボックス": "ブ・オ(ッ)・ク・ス", "サンクス": "ス・ア・ン・ク・ス", "ブラザー": "ブ・ル・ア・ズ・アー",
};
// まちがえたときのヒント（答えのカタカナそのものは書かない）
function buildHint(question) {
  if (question.hint) return question.hint;
  const example = soundExampleWords[kanaOfAnswer(question.answer)];
  if (example) return `「${example}」（${exampleSyllables[example]}）にも出てくる音だよ。`;
  return "つづりと意味をよく見て、もういちど考えてみよう。";
}

// かだいのことばは、音のくぎり・意味をよみじょうほう（wordInfo）にも登録する
for (const lesson of patternLessons) {
  for (const row of lesson.rows) {
    if (!wordInfo[row.word]) {
      wordInfo[row.word] = { split: row.split, joined: row.kana, meaning: row.meaning };
    }
  }
}

function soundChoicesExcept(sounds, answer) {
  return pickDistinct(sounds.filter((sound) => sound !== answer), 3, (sound) => sound);
}

function buildPatternQuestions(lesson) {
  const sounds = lesson.rows.map((row) => row.sound);
  return lesson.rows.map((row, index) => ({
    level: Math.min(3, Math.floor((index * 4) / lesson.rows.length)),
    prompt: `${row.word} の ${row.pattern} の音はどれ？`,
    word: row.word,
    display: row.display,
    answer: row.sound,
    choices: [row.sound, ...soundChoicesExcept(sounds, row.sound)],
    explanation: `${row.word}（${row.kana}）の ${row.pattern} は「${row.sound}」と読むよ。`,
  }));
}

function buildTrickyQuestions(lesson) {
  const readings = lesson.words.map(([, reading]) => reading);
  return lesson.words.map(([word, reading], index) => ({
    level: Math.min(3, Math.floor((index * 4) / lesson.words.length)),
    prompt: `${word} のよみ方はどれ？`,
    word,
    display: word,
    answer: reading,
    choices: [reading, ...soundChoicesExcept(readings, reading)],
    explanation: `${word} は「${reading}」と読むよ。ルールどおりには読めないことばだよ。`,
  }));
}

for (const lesson of patternLessons) {
  questionBank[lesson.id] = buildPatternQuestions(lesson);
}
for (const lesson of trickyWordLessons) {
  questionBank[lesson.id] = buildTrickyQuestions(lesson);
}

const wordsBySound = new Map();
for (const pool of Object.values(questionBank)) {
  for (const question of pool) {
    if (!wordInfo[question.word] || question.word.includes("_")) continue;
    // 「まんなかの文字」「発音しない文字」などの文字の問題は、音の例にふくめない
    if (phonicsLetterSounds[question.answer] && !question.letterSound) continue;
    const key = soundLabelOf(question.answer);
    if (!wordsBySound.has(key)) wordsBySound.set(key, new Set());
    wordsBySound.get(key).add(question.word);
  }
}

// 問題のことばの絵（images/ のPNG）。ここにないことばは、絵を出さずにことばだけを出す
const illustratedWords = new Set([
  "apple", "bag", "bed", "bike", "boat", "book",
  "box", "bus", "cake", "cat", "cloud", "coin",
  "cup", "dog", "duck", "egg", "fish", "fox",
  "gorilla", "hat", "hen", "home", "ink", "jam",
  "juice", "king", "kite", "lemon", "map", "milk",
  "moon", "nut", "orange", "pen", "pig", "queen",
  "rain", "red", "ring", "robot", "seed", "ship",
  "sun", "tomato", "top", "train", "umbrella", "van",
  "violin", "watch", "web", "yo-yo", "zip", "zoo",
]);

const defaultData = () => ({ stats: {}, wrong: [], history: [] });
const getElement = (id) => document.getElementById(id);
let learningData = loadLearningData();
let selectedCourse = courses[0].id;
let quiz = null;
let locked = false;
let advanceTimer = null;
let modeTimer = null;
let soundEnabled = localStorage.getItem(SOUND_KEY) !== "false";
let audioContext = null;

function loadLearningData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved || typeof saved !== "object") return defaultData();
    const courseIds = new Set(courses.map((course) => course.id));
    const stats = Object.fromEntries(
      Object.entries(saved.stats || {}).filter(([courseId]) => courseIds.has(courseId)),
    );
    const recentWrong = Array.isArray(saved.wrong) ? saved.wrong : [];
    const recentHistory = Array.isArray(saved.history) ? saved.history : [];
    return {
      stats,
      wrong: recentWrong.filter((entry) => entry && courseIds.has(entry.courseId)).slice(-MAX_WRONG_ENTRIES),
      history: recentHistory.slice(-MAX_HISTORY_ENTRIES),
    };
  } catch {
    return defaultData();
  }
}

function appendPhonicsText(element, text) {
  let lastIndex = 0;
  for (const match of text.matchAll(phonicsSoundPattern)) {
    const symbol = match[0];
    const index = match.index;
    if (index > lastIndex) element.append(text.slice(lastIndex, index));
    const pronunciation = document.createElement("span");
    pronunciation.className = "phonics-pronunciation";
    const kana = document.createElement("span");
    kana.className = "phonics-kana";
    kana.textContent = phonicsSounds[symbol];
    pronunciation.append(kana);
    element.append(pronunciation);
    lastIndex = index + symbol.length;
  }
  if (lastIndex < text.length) element.append(text.slice(lastIndex));
}

// 結果の画面では、子ども向けにカタカナだけを表示する（発音記号は子ども画面に出さない）
function appendAnswerText(element, value) {
  if (phonicsLetterSounds[value]) {
    appendLetterChoice(element, value);
  } else if (phonicsSounds[value] || phonicsResultSounds[value]) {
    const pronunciation = document.createElement("span");
    pronunciation.className = "phonics-pronunciation";
    const kana = document.createElement("span");
    kana.className = "phonics-kana";
    kana.textContent = phonicsResultSounds[value] || phonicsSounds[value];
    pronunciation.append(kana);
    element.append(pronunciation);
  } else {
    appendPhonicsText(element, value);
  }
}

function appendLetterChoice(element, letter) {
  const pronunciation = document.createElement("span");
  pronunciation.className = "phonics-pronunciation";
  const kana = document.createElement("span");
  kana.className = "phonics-kana";
  kana.textContent = kanaOfLetter(letter);
  const symbol = document.createElement("small");
  symbol.className = "phonics-letter";
  symbol.textContent = `（${letter}）`;
  pronunciation.append(kana, symbol);
  element.append(pronunciation);
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(learningData));
}

function getStats(courseId) {
  return learningData.stats[courseId] || {
    streak: 0, attempts: 0, best: null, timeBest: null, chainBest: 0,
  };
}

// ホームでは「つぎにやるコース」を大きく出し、ほかのコースはまとまりごとにたたむ
const openSections = new Set();
let sectionsInitialized = false;

function sectionOf(course) {
  if (course.section) return course.section;
  return course.id.startsWith("tricky") ? "トリッキーワーズ" : "つづりのルール";
}

function findNextCourse() {
  return courses.find((course) => getStats(course.id).streak < PASS_STREAK) || courses[0];
}

// 保護者向けに、いまの進み具合を1つの場所にまとめる
function renderParentSummary() {
  const summary = getElement("parentSummary");
  summary.replaceChildren();
  const passedCount = courses.filter((course) => getStats(course.id).streak >= PASS_STREAK).length;
  const attemptCount = courses.reduce((total, course) => total + getStats(course.id).attempts, 0);
  const unresolvedMistakeCount = learningData.wrong.filter((entry) => !entry.reviewed).length;
  const heading = document.createElement("p");
  heading.className = "eyebrow";
  heading.textContent = "ほごしゃの方へ：いまのようす";
  const list = document.createElement("ul");
  [
    `ごうかくしたコース：${passedCount} / ${courses.length}`,
    `ちょうせんした回数：${attemptCount}回`,
    `まだとき直していないまちがい：${unresolvedMistakeCount}問`,
  ].forEach((text) => {
    const item = document.createElement("li");
    item.textContent = text;
    list.append(item);
  });
  summary.append(heading, list);
}

function renderCourses() {
  const list = getElement("courses");
  list.replaceChildren();
  getElement("courseCount").textContent = `全${courses.length}コース`;
  renderParentSummary();
  const next = findNextCourse();
  if (!sectionsInitialized) {
    openSections.add(sectionOf(next));
    sectionsInitialized = true;
  }
  list.append(createNextCourseCard(next), createCourseMarker("begin"));
  const groups = new Map();
  courses.forEach((course) => {
    const section = sectionOf(course);
    if (!groups.has(section)) groups.set(section, []);
    groups.get(section).push(course);
  });
  groups.forEach((items, section) => list.append(createSectionGroup(section, items)));
  list.append(createCourseMarker("goal"));
}

function createSectionGroup(section, items) {
  const group = document.createElement("details");
  group.className = "course-section-group";
  group.open = openSections.has(section);
  group.addEventListener("toggle", () => {
    if (group.open) openSections.add(section);
    else openSections.delete(section);
  });
  const passed = items.filter((course) => getStats(course.id).streak >= PASS_STREAK).length;
  const summary = document.createElement("summary");
  const heading = createSectionHeading(section);
  const count = document.createElement("small");
  count.className = "course-section-count";
  count.textContent = `ごうかく ${passed} / ${items.length}`;
  summary.append(heading, count);
  const body = document.createElement("div");
  body.className = "course-section-items";
  items.forEach((course) => body.append(createCourseCard(course)));
  group.append(summary, body);
  return group;
}

function createNextCourseCard(course) {
  const stats = getStats(course.id);
  const card = document.createElement("section");
  card.className = "next-course";
  card.id = "nextCourse";
  const label = document.createElement("p");
  label.className = "eyebrow";
  label.textContent = "つぎはこのコース";
  const title = document.createElement("h3");
  title.append(createIcon("course-icon", course.icon), document.createTextNode(` ${course.title}`));
  const summary = document.createElement("p");
  summary.textContent = course.summary;
  const progress = document.createElement("p");
  progress.className = "next-course-progress";
  progress.textContent = `まちがえずにごうかく ${stats.streak} / ${PASS_STREAK}回`;
  const button = createCourseButton("はじめる", "start next-course-start", () => startQuiz(course.id));
  card.append(label, title, summary, progress, button);
  return card;
}

function createSectionHeading(text) {
  const heading = document.createElement("span");
  heading.className = "course-section";
  heading.textContent = text;
  return heading;
}

function createCourseCard(course) {
  const stats = getStats(course.id);
  const unlocked = stats.streak >= PASS_STREAK;
  const card = document.createElement("article");
  card.className = `course${unlocked ? " is-complete" : ""}`;
  card.dataset.course = course.id;

  const startButton = document.createElement("button");
  startButton.type = "button";
  startButton.className = "course-start";
  startButton.append(createCourseCopy(course, stats), createCourseProgress(stats));
  startButton.addEventListener("click", () => startQuiz(course.id));

  const side = document.createElement("div");
  side.className = "course-side";
  side.append(createChallengeGroup(course, unlocked));

  card.append(startButton, side, createCourseTools(course));
  return card;
}

function createCourseButton(label, className, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.addEventListener("click", action);
  return button;
}

function createIcon(className, symbol) {
  const icon = document.createElement("span");
  icon.className = className;
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = symbol;
  return icon;
}

function createCourseCopy(course, stats) {
  const copy = document.createElement("span");
  copy.className = "course-copy";
  const name = document.createElement("strong");
  name.append(createIcon("course-icon", course.icon), document.createTextNode(` ${course.title}`));
  const summary = document.createElement("small");
  summary.textContent = course.summary;
  const level = document.createElement("small");
  level.className = "course-level";
  level.textContent = createLevelText(course.id);
  const record = document.createElement("small");
  record.className = "course-meta";
  record.textContent = `ちょうせん ${stats.attempts}回・ベスト ${stats.best ? `${stats.best}秒` : "--"}`;
  copy.append(name, summary, level, record);
  return copy;
}

function createLevelText(courseId) {
  const difficulty = courseDifficulty[courseId];
  if (!difficulty) return "";
  return `むずかしさ ${"★".repeat(difficulty.stars)}${"☆".repeat(3 - difficulty.stars)}・${difficulty.grade}`;
}

function createCourseProgress(stats) {
  const details = document.createElement("span");
  details.className = "course-details";
  const progress = document.createElement("span");
  progress.className = "course-progress";
  const group = document.createElement("span");
  group.className = "course-group";
  const label = document.createElement("span");
  label.className = "course-group-label";
  label.append(createIcon("course-group-icon", "🌱"), document.createTextNode(" ごうかく"));
  const steps = document.createElement("span");
  steps.className = "course-steps";
  steps.setAttribute("aria-hidden", "true");
  const medals = ["🥇", "🥈", "🥉"];
  const start = document.createElement("span");
  start.className = "course-step start-dot";
  steps.append(start);
  medals.forEach((medal, index) => {
    const step = document.createElement("span");
    step.className = `course-step${index === medals.length - 1 ? " final" : ""}${index < stats.streak ? " complete" : ""}`;
    step.textContent = medal;
    steps.append(step);
  });
  group.append(label, steps);
  progress.append(group);
  details.append(progress);
  return details;
}

function createChallengeGroup(course, unlocked) {
  if (!unlocked) {
    const lock = document.createElement("p");
    lock.className = "course-lock";
    lock.textContent = `🔒 チャレンジ：まちがえずにごうかく あと${PASS_STREAK - getStats(course.id).streak}回でひらく`;
    return lock;
  }
  const group = document.createElement("div");
  group.className = "course-challenge-group";
  const label = document.createElement("span");
  label.className = "course-group-label";
  label.append(createIcon("course-group-icon", "🌳"), document.createTextNode(" チャレンジ"));
  const challenges = document.createElement("div");
  challenges.className = "course-challenges";
  challenges.setAttribute("aria-label", "合格後のチャレンジ");
  challenges.append(createChallengeButton(course, "time", "⏱", "タイムアタック", unlocked));
  challenges.append(createChallengeButton(course, "chain", "🔥", "れんぞくせいかい", unlocked));
  group.append(label, challenges);
  return group;
}

function createChallengeButton(course, mode, emoji, label, unlocked) {
  const control = document.createElement("span");
  control.className = "course-challenge-control";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "course-challenge";
  button.dataset.mode = mode;
  button.disabled = !unlocked;
  button.append(createIcon("course-challenge-icon", emoji), document.createTextNode(` ${label}`));
  button.addEventListener("click", () => startQuiz(course.id, mode));
  control.append(button);
  return control;
}

function createCourseTools(course) {
  const group = document.createElement("div");
  group.className = "course-tools-group";
  const logButton = document.createElement("button");
  logButton.type = "button";
  logButton.className = "course-log";
  logButton.dataset.reviewCourse = course.id;
  logButton.textContent = "📜 まちがいログ";
  logButton.addEventListener("click", () => showCourseLog(course));
  group.append(logButton);
  return group;
}

function createCourseMarker(type) {
  const isStart = type === "begin";
  const marker = document.createElement("div");
  marker.className = isStart ? "course-begin" : "course-goal";
  const copy = document.createElement("span");
  copy.className = "course-copy";
  const label = document.createElement("strong");
  label.append(createIcon("course-icon", isStart ? "🧭" : "🚩"), document.createTextNode(isStart ? " スタート" : " ゴール"));
  const message = document.createElement("small");
  message.textContent = isStart
    ? `${PASS_STREAK}回ごうかくすると、チャレンジがひらくよ♪`
    : "おめでとう！つぎのコースもすすもう♪";
  copy.append(label, message);
  marker.append(copy);
  return marker;
}

function showCourseLog(course) {
  hidePanels();
  getElement("courses").classList.add("hidden");
  const panel = getElement("reviewPanel");
  panel.classList.remove("hidden");
  getElement("reviewTitle").textContent = `まちがいノート：${course.title}`;
  const list = getElement("reviewList");
  list.replaceChildren();
  const entries = learningData.wrong.filter((entry) => entry.courseId === course.id);
  if (!entries.length) {
    list.append(createEmptyMessage("まだまちがいはありません。ちょうせんしてみよう！"));
    return;
  }
  // とき直しずみの問題は下にまとめ、まだ直していない問題を先に出す
  const recentEntries = entries.slice(-12).reverse();
  const unresolvedEntries = recentEntries.filter((entry) => !entry.reviewed);
  const resolvedEntries = recentEntries.filter((entry) => entry.reviewed);
  [...unresolvedEntries, ...resolvedEntries].forEach((entry) => list.append(createReviewItem(entry)));
}

function createEmptyMessage(text) {
  const message = document.createElement("p");
  message.textContent = text;
  return message;
}

function createReviewItem(entry) {
  const item = document.createElement("article");
  item.className = "review-item";
  const question = document.createElement("strong");
  appendPhonicsText(question, entry.prompt);
  const word = document.createElement("p");
  word.textContent = entry.word;
  const mistake = document.createElement("p");
  mistake.className = "mistake";
  mistake.append("せいかい：");
  appendAnswerText(mistake, entry.correct);
  mistake.append(" / あなたの答え：");
  appendAnswerText(mistake, entry.answer);
  const explanation = document.createElement("p");
  appendPhonicsText(explanation, entry.explanation);
  item.append(question, word, mistake, explanation);
  item.classList.toggle("is-reviewed", Boolean(entry.reviewed));
  if (entry.reviewed) {
    const reviewed = document.createElement("small");
    reviewed.textContent = "✅ とき直しずみ（もういちど、とけます）";
    item.append(reviewed);
  }
  const buttonLabel = entry.reviewed ? "もういちどとき直す" : "この問題をとき直す";
  item.append(createCourseButton(buttonLabel, "outline", () => startReview(entry)));
  return item;
}

function hidePanels() {
  getElement("reviewPanel").classList.add("hidden");
  getElement("courses").classList.remove("hidden");
}

function startQuiz(courseId, mode = "basic") {
  clearInterval(modeTimer);
  selectedCourse = courseId;
  const stats = getStats(courseId);
  if (mode !== "basic" && stats.streak < PASS_STREAK) return;
  stats.attempts += 1;
  learningData.stats[courseId] = stats;
  quiz = {
    mode, index: 0, correct: 0, missed: false, started: Date.now(),
    previousAnswer: "", chainRun: 0, bestChain: 0, questions: [], submitted: [],
    firstAnswers: [], outcomes: [],
  };
  if (mode === "time") modeTimer = setInterval(updateModeStatus, 1000);
  learningData.history.push({
    courseId, mode, startedAt: quiz.started, completed: false,
  });
  learningData.history = learningData.history.slice(-MAX_HISTORY_ENTRIES);
  saveData();
  showScreen("quiz");
  getElement("modeTitle").textContent = mode === "time"
    ? "⏱ タイムアタック" : mode === "chain" ? "🔥 れんぞくせいかい" : "";
  getElement("modeTitle").classList.toggle("hidden", mode === "basic");
  renderProblem();
}

function startReview(entry) {
  const bankQuestion = questionBank[entry.courseId]
    .find((question) => question.prompt === entry.prompt);
  const choices = Array.isArray(entry.choices) ? entry.choices : bankQuestion?.choices;
  if (!choices?.length) throw new Error("ふくしゅう問題のえらびをよみこめません");
  quiz = {
    mode: "review", index: 0, correct: 0, missed: false,
    started: Date.now(), previousAnswer: "",
    questions: [{ ...bankQuestion, ...entry, choices, answer: entry.correct }],
    reviewEntry: entry,
    submitted: [],
  };
  selectedCourse = entry.courseId;
  showScreen("quiz");
  getElement("modeTitle").textContent = "📖 まちがい直し";
  getElement("modeTitle").classList.remove("hidden");
  renderProblem();
}

function showScreen(screen) {
  ["home", "quiz", "result"].forEach((id) => getElement(id).classList.toggle("hidden", id !== screen));
}

// 同じことばの繰り返しを避けるため、まだ出ていないことばを優先する。
// 出せることばがなくなったら、出ていない問題文、そのほかの順に選ぶ。
function selectQuestion(index) {
  const pool = questionBank[selectedCourse];
  const level = Math.min(3, Math.floor(index / 3));
  const available = pool.filter((question) => question.level <= level);
  const priorPrompts = new Set(quiz.questions.map((question) => question.prompt));
  const priorWords = new Set(quiz.questions.map((question) => question.word));
  const freshWords = available.filter((question) => !priorWords.has(question.word));
  const freshPrompts = available.filter((question) => !priorPrompts.has(question.prompt));
  const choices = freshWords.length ? freshWords : freshPrompts.length ? freshPrompts : available;
  return choices[Math.floor(Math.random() * choices.length)];
}

function renderProblem() {
  clearTimeout(advanceTimer);
  locked = false;
  quiz.wrongCount = 0;
  const question = quiz.questions[quiz.index] || selectQuestion(quiz.index);
  quiz.questions[quiz.index] = question;
  getElement("questionNo").textContent = quiz.mode === "review"
    ? "とき直し" : `${quiz.index + 1} / ${QUIZ_LENGTH}`;
  getElement("progress").style.width = quiz.mode === "review"
    ? "100%" : `${quiz.index / QUIZ_LENGTH * 100}%`;
  getElement("questionCategory").textContent = `ステップ ${Math.min(4, Math.floor(quiz.index / 3) + 1)} · ${courses.find((course) => course.id === selectedCourse).title}`;
  const problem = getElement("problem");
  problem.replaceChildren();
  appendPhonicsText(problem, question.prompt);
  const wordCard = getElement("wordCard");
  wordCard.replaceChildren();
  if (illustratedWords.has(question.word)) {
    // 絵は飾りなので、読み上げ用の説明（alt）は空にして、ことばの文字で伝える
    const picture = document.createElement("img");
    picture.className = "word-picture";
    picture.src = `images/${question.word}.png`;
    picture.alt = "";
    picture.width = 96;
    picture.height = 96;
    wordCard.append(picture);
  }
  wordCard.append(document.createTextNode(question.display || question.word));
  wordCard.dataset.word = question.word;
  const meaningHint = getElement("meaningHint");
  const info = wordInfo[question.word];
  meaningHint.textContent = info ? `意味：${info.meaning}` : "";
  meaningHint.classList.toggle("hidden", !info);
  const previousAnswer = getElement("previousAnswer");
  previousAnswer.replaceChildren();
  if (quiz.previousAnswer) {
    previousAnswer.append("前回の答え：");
    appendAnswerText(previousAnswer, quiz.previousAnswer);
  }
  previousAnswer.classList.toggle("hidden", !quiz.previousAnswer);
  // 文字をえらぶ問題と、音（カタカナ）をえらぶ問題で案内を変える
  const letterChoices = question.choices.every((choice) => phonicsLetterSounds[choice]);
  document.querySelector(".answer-instruction").textContent = letterChoices
    ? "文字をえらぼう"
    : "カタカナをヒントに答えをえらぼう";
  renderChoices(question);
  updateModeStatus();
}

function shuffled(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

function renderChoices(question) {
  const answers = getElement("answers");
  answers.replaceChildren();
  shuffled(question.choices).forEach((choice) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-choice";
    button.dataset.choice = choice;
    if (phonicsLetterSounds[choice]) {
      button.textContent = choice;
      button.classList.add("letter-choice");
    } else if (phonicsSounds[choice]) {
      button.textContent = phonicsSounds[choice];
    } else {
      appendPhonicsText(button, choice);
    }
    button.addEventListener("click", () => judgeAnswer(choice));
    answers.append(button);
  });
}

function updateModeStatus() {
  if (!quiz) return;
  if (quiz.mode === "time") {
    const seconds = Math.floor((Date.now() - quiz.started) / 1000);
    getElement("modeStatus").textContent = `⏱ ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    return;
  }
  getElement("modeStatus").textContent = quiz.mode === "chain"
    ? `🔥 ${quiz.bestChain}問れんぞく` : "";
}

function judgeAnswer(answer) {
  if (locked || !quiz) return;
  locked = true;
  const question = quiz.questions[quiz.index];
  const isCorrect = answer === question.answer;
  quiz.previousAnswer = answer;
  quiz.submitted[quiz.index] = answer;
  if (quiz.firstAnswers && quiz.firstAnswers[quiz.index] === undefined) quiz.firstAnswers[quiz.index] = answer;
  // はじめから正解・直して正解を分けて記録する
  if (isCorrect && quiz.outcomes) quiz.outcomes[quiz.index] = quiz.wrongCount ? "fixed" : "first";
  if (!isCorrect) {
    quiz.wrongCount = (quiz.wrongCount || 0) + 1;
    if (quiz.wrongCount === 1) recordMistake(question, answer);
  }
  if (isCorrect) {
    if (quiz.mode === "review") quiz.reviewSolved = true;
    quiz.correct += 1;
    quiz.chainRun += 1;
    quiz.bestChain = Math.max(quiz.bestChain, quiz.chainRun);
  } else {
    quiz.missed = true;
    quiz.chainRun = 0;
  }
  playFeedbackTone(isCorrect);
  showFeedback(isCorrect, question);
}

function recordMistake(question, answer) {
  const entry = {
    courseId: selectedCourse,
    prompt: question.prompt,
    word: question.word,
    answer,
    correct: question.answer,
    choices: question.choices,
    explanation: question.explanation,
    createdAt: Date.now(),
  };
  learningData.wrong.push(entry);
  learningData.wrong = learningData.wrong.slice(-MAX_WRONG_ENTRIES);
  saveData();
}

// まちがえた1回目はヒントだけ、2回目か「答えを見る」で答えを出す
function showFeedback(isCorrect, question) {
  if (isCorrect) renderFeedback("correct", question);
  else renderFeedback(quiz.wrongCount >= 2 ? "reveal" : "hint", question);
}

function renderFeedback(state, question) {
  const dialog = getElement("feedback");
  const content = getElement("feedbackContent");
  const actions = getElement("feedbackActions");
  content.replaceChildren();
  actions.replaceChildren();
  dialog.className = `feedback-dialog ${state === "correct" ? "ok" : "no"}`;
  const title = document.createElement("h2");
  title.id = "feedbackTitle";
  const titles = { correct: "せいかい！ 🎉", hint: "おしい！もういちど考えてみよう", reveal: "答えをかくにんしよう" };
  title.textContent = titles[state];
  content.append(title);
  if (speechSupported) content.append(createSpeakButton(question));
  let primary;
  if (state === "hint") {
    const hint = document.createElement("p");
    hint.className = "feedback-hint";
    hint.append("ヒント：");
    appendPhonicsText(hint, buildHint(question));
    content.append(hint);
    primary = createFeedbackButton("もういちど答える", retryQuestion);
    actions.append(primary, createFeedbackButton("答えを見る", () => renderFeedback("reveal", question), "secondary"));
  } else {
    if (state === "reveal") {
      const answer = document.createElement("p");
      answer.className = "feedback-answer";
      answer.append("せいかい：「");
      appendAnswerText(answer, question.answer);
      answer.append("」");
      content.append(answer);
    }
    const explanation = document.createElement("p");
    explanation.className = "feedback-explanation";
    appendPhonicsText(explanation, question.explanation);
    content.append(createWordInfo(question.word), explanation);
    const examples = createSoundExamples(question);
    if (examples) content.append(examples);
    primary = createFeedbackButton("つぎへ", advanceQuiz);
    actions.append(primary);
  }
  if (!dialog.open) dialog.showModal();
  primary.focus();
}

function createSoundExamples(question) {
  const words = [...(wordsBySound.get(soundLabelOf(question.answer)) || [])]
    .filter((word) => word !== question.word)
    .slice(0, 3);
  if (!words.length) return null;
  const examples = document.createElement("p");
  examples.className = "sound-examples";
  examples.textContent = `おなじ音のほかのことば：${words.map((word) => `${word}（${wordInfo[word].joined}）`).join("・")}`;
  return examples;
}

function createWordInfo(word) {
  const info = wordInfo[word];
  const box = document.createElement("p");
  box.className = "word-info";
  if (!info) return box;
  box.append(`音のくぎり：${info.split}`, document.createElement("br"), `つなげると：${info.joined}`);
  return box;
}

function createFeedbackButton(label, action, className = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.addEventListener("click", action);
  return button;
}

function retryQuestion() {
  closeFeedback();
  locked = false;
  renderChoices(quiz.questions[quiz.index]);
  getElement("answers").querySelector("button")?.focus();
  getElement("previousAnswer").classList.remove("hidden");
}

function closeFeedback() {
  clearTimeout(advanceTimer);
  if (getElement("feedback").open) getElement("feedback").close();
}

function advanceQuiz() {
  closeFeedback();
  if (quiz.mode === "review") {
    finishReview();
    return;
  }
  if (quiz.outcomes && !quiz.outcomes[quiz.index]) quiz.outcomes[quiz.index] = "revealed";
  quiz.previousAnswer = "";
  quiz.index += 1;
  if (quiz.index >= QUIZ_LENGTH) {
    finishQuiz();
    return;
  }
  renderProblem();
}

function finishReview() {
  if (quiz.reviewSolved) quiz.reviewEntry.reviewed = true;
  saveData();
  showScreen("home");
  renderCourses();
}

function finishQuiz() {
  clearInterval(modeTimer);
  const elapsedSeconds = Math.max(1, Math.round((Date.now() - quiz.started) / 1000));
  const stats = getStats(selectedCourse);
  if (quiz.mode === "basic") {
    stats.streak = quiz.correct === QUIZ_LENGTH && !quiz.missed ? stats.streak + 1 : 0;
    if (quiz.correct === QUIZ_LENGTH && !quiz.missed) {
      stats.best = stats.best ? Math.min(stats.best, elapsedSeconds) : elapsedSeconds;
    }
  }
  if (quiz.mode === "time" && !quiz.missed) {
    stats.timeBest = stats.timeBest ? Math.min(stats.timeBest, elapsedSeconds) : elapsedSeconds;
  }
  if (quiz.mode === "chain") stats.chainBest = Math.max(stats.chainBest, quiz.bestChain);
  learningData.stats[selectedCourse] = stats;
  completeHistory();
  saveData();
  renderResult(stats, elapsedSeconds);
}

function completeHistory() {
  const attempt = learningData.history.at(-1);
  if (!attempt || attempt.completed) return;
  Object.assign(attempt, {
    completed: true,
    score: quiz.correct,
    missed: quiz.missed,
    finishedAt: Date.now(),
  });
}

function countOutcomes() {
  const counts = { first: 0, fixed: 0, revealed: 0 };
  quiz.outcomes.forEach((outcome) => { counts[outcome] += 1; });
  return counts;
}

function renderResult(stats, elapsedSeconds) {
  showScreen("result");
  const isPerfect = quiz.correct === QUIZ_LENGTH && !quiz.missed;
  const counts = countOutcomes();
  const titles = { basic: isPerfect ? "まちがえずに！" : "よくがんばったね！", time: "⏱ タイムアタック", chain: "🔥 れんぞくせいかいチャレンジ" };
  getElement("resultTitle").textContent = titles[quiz.mode];
  const score = getElement("score");
  score.replaceChildren();
  const main = document.createElement("span");
  main.className = "score-main";
  main.textContent = `はじめから正解 ${counts.first} / ${QUIZ_LENGTH} 問`;
  const detail = document.createElement("span");
  detail.className = "score-detail";
  detail.textContent = `直して正解 ${counts.fixed}問・答えを見た ${counts.revealed}問`;
  score.append(main, detail);
  getElement("resultMessage").textContent = quiz.mode === "basic"
    ? isPerfect
      ? `まちがえずにごうかく！（${stats.streak}/${PASS_STREAK}回）その調子ですすもう！`
      : `ぜんぶ はじめから正解すると ごうかくだよ（いま ${stats.streak}/${PASS_STREAK}回）。まちがいノートでふくしゅうしてみよう。`
    : quiz.mode === "time"
      ? `${elapsedSeconds}秒。ベストきろく：${stats.timeBest ?? "--"}秒`
      : `今回いちばん多くつづいたせいかい：${quiz.bestChain}問。ベストきろく：${stats.chainBest}問`;
  renderAnswerSummary();
  getElement("timeBest").textContent = stats.timeBest ? `${stats.timeBest}秒` : "--";
  getElement("chainBest").textContent = `${stats.chainBest}問`;
  const unlocked = stats.streak >= PASS_STREAK;
  getElement("timeAttack").disabled = !unlocked;
  getElement("chainAttack").disabled = !unlocked;
  // ロック中のチャレンジは1行の予告にたたむ（解放後に大きく出す）
  document.querySelectorAll(".challenge").forEach((card) => card.classList.toggle("is-locked", !unlocked));
  renderCourses();
}

// まちがえた問題を上に出し、はじめから正解した問題はたたんでおく
function renderAnswerSummary() {
  const summary = getElement("answerSummary");
  summary.replaceChildren();
  const labels = { first: "✅ はじめから正解", fixed: "🔁 直して正解", revealed: "👀 答えを見た" };
  const items = quiz.questions.map((question, index) => {
    const outcome = quiz.outcomes[index] || "revealed";
    const item = document.createElement("article");
    item.className = `summary-item ${outcome}`;
    const status = document.createElement("span");
    status.className = "summary-status";
    status.textContent = labels[outcome];
    const prompt = document.createElement("strong");
    appendPhonicsText(prompt, `${index + 1}. ${question.prompt}`);
    const answer = document.createElement("p");
    answer.className = "summary-answer";
    answer.append("せいかい：");
    appendAnswerText(answer, question.answer);
    if (outcome !== "first") {
      answer.append(" / はじめの答え：");
      appendAnswerText(answer, quiz.firstAnswers[index] || "こたえなし");
    }
    const explanation = document.createElement("p");
    explanation.className = "summary-explanation";
    appendPhonicsText(explanation, question.explanation);
    item.append(status, prompt, answer, explanation);
    return { outcome, item };
  });
  const missed = items.filter(({ outcome }) => outcome !== "first");
  const firstTry = items.filter(({ outcome }) => outcome === "first");
  missed.forEach(({ item }) => summary.append(item));
  if (firstTry.length) {
    const details = document.createElement("details");
    details.className = "summary-first";
    details.open = !missed.length;
    const toggle = document.createElement("summary");
    toggle.textContent = `はじめから正解した問題（${firstTry.length}問）`;
    details.append(toggle);
    firstTry.forEach(({ item }) => details.append(item));
    summary.append(details);
  }
}

function returnToCourses() {
  clearInterval(modeTimer);
  if (quiz && quiz.mode !== "review" && quiz.index < QUIZ_LENGTH) {
    const attempt = learningData.history.at(-1);
    if (attempt && !attempt.completed) {
      attempt.abandonedAt = Date.now();
      attempt.progress = quiz.index;
      saveData();
    }
  }
  clearTimeout(advanceTimer);
  closeFeedback();
  quiz = null;
  showScreen("home");
  hidePanels();
  renderCourses();
}

// ブラウザーの読み上げで、英語のことばを聞けるようにする
const speechSupported = typeof window !== "undefined" && "speechSynthesis" in window
  && typeof window.SpeechSynthesisUtterance === "function";

function spokenWordOf(question) {
  return question.word.includes("_") ? question.prompt.split(" ")[0] : question.word;
}

function speakEnglish(text) {
  if (!speechSupported || !text) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.8;
    const voice = window.speechSynthesis.getVoices().find((item) => item.lang?.startsWith("en"));
    if (voice) utterance.voice = voice;
    utterance.onerror = () => showSpeechNotice("おとをさいせいできませんでした。もういちどおしてね。");
    window.speechSynthesis.speak(utterance);
  } catch {
    showSpeechNotice("おとをさいせいできませんでした。もういちどおしてね。");
  }
}

// 音が出ないときに、その理由を子どもと保護者に見えるように伝える
function showSpeechNotice(message) {
  const notice = getElement("speechNotice");
  notice.textContent = message;
  notice.classList.toggle("hidden", !message);
}

function speakWithNotice(text) {
  if (!speechSupported) {
    showSpeechNotice("このたんまつでは、おとをきくことができません。");
    return;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) {
    showSpeechNotice("おとをじゅんびちゅうです。すこしまってから、もういちどおしてね。");
  } else if (!voices.some((voice) => voice.lang?.startsWith("en"))) {
    showSpeechNotice("えいごの声がないため、ふつうの声でよみあげるよ。");
  } else {
    showSpeechNotice("");
  }
  speakEnglish(text);
}

function createSpeakButton(question) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "speak speak-small";
  button.textContent = `🔈 ${spokenWordOf(question)} をきく`;
  button.addEventListener("click", () => speakEnglish(spokenWordOf(question)));
  return button;
}

function playFeedbackTone(isCorrect) {
  if (!soundEnabled) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext ||= new AudioContextClass();
    if (audioContext.state === "suspended") void audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(isCorrect ? 660 : 330, now);
    volume.gain.setValueAtTime(0.0001, now);
    volume.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    oscillator.connect(volume);
    volume.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.22);
  } catch {
    return;
  }
}

function registerEvents() {
  getElement("quit").addEventListener("click", () => {
    if (window.confirm("このちょうせんをやめてコースにもどりますか？")) returnToCourses();
  });
  getElement("reviewBack").addEventListener("click", () => {
    getElement("reviewPanel").classList.add("hidden");
    getElement("courses").classList.remove("hidden");
  });
  getElement("resetData").addEventListener("click", resetLearningData);
  getElement("sound").addEventListener("click", toggleSound);
  getElement("speakWord").addEventListener("click", () => {
    if (quiz) speakWithNotice(spokenWordOf(quiz.questions[quiz.index]));
  });
  getElement("again").addEventListener("click", () => startQuiz(selectedCourse));
  getElement("homeButton").addEventListener("click", returnToCourses);
  getElement("timeAttack").addEventListener("click", () => startQuiz(selectedCourse, "time"));
  getElement("chainAttack").addEventListener("click", () => startQuiz(selectedCourse, "chain"));
  document.addEventListener("keydown", handleFeedbackKey);
}

function handleFeedbackKey(event) {
  if (event.key !== "Enter" || !getElement("feedback").open) return;
  event.preventDefault();
  getElement("feedbackActions").querySelector("button")?.click();
}

// 子どもが誤タップしないよう、確認を2回にして、保護者が「けす」と入力したときだけ消す
function resetLearningData() {
  if (!window.confirm("がくしゅうきろくをすべてけしますか？")) return;
  const typedWord = window.prompt("ほごしゃの方へ。けすには「けす」と入力してください");
  if (typedWord !== "けす") return;
  localStorage.removeItem(STORAGE_KEY);
  learningData = defaultData();
  quiz = null;
  returnToCourses();
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  localStorage.setItem(SOUND_KEY, String(soundEnabled));
  getElement("sound").setAttribute("aria-pressed", String(soundEnabled));
  getElement("sound").setAttribute("aria-label", soundEnabled ? "音あり" : "音なし");
  getElement("sound").textContent = soundEnabled ? "🔊" : "🔇";
}

function initializeApplication() {
  registerEvents();
  getElement("speakWord").classList.toggle("hidden", !speechSupported);
  toggleSoundState();
  renderCourses();
}

function toggleSoundState() {
  getElement("sound").setAttribute("aria-pressed", String(soundEnabled));
  getElement("sound").setAttribute("aria-label", soundEnabled ? "音あり" : "音なし");
  getElement("sound").textContent = soundEnabled ? "🔊" : "🔇";
}

initializeApplication();
