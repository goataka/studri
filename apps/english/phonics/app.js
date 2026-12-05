"use strict";

const STORAGE_KEY = "studri-phonics-v1";
const SOUND_KEY = `${STORAGE_KEY}-sound`;
const QUIZ_LENGTH = 10;
const PASS_STREAK = 3;
// 10問のうち、はじめからせいかいがこの数以上なら「ごうかく」（3年生がつまずきすぎないよう、1問までのまちがいはゆるす）
const PASS_SCORE = 9;
const MAX_WRONG_ENTRIES = 50;
const MAX_HISTORY_ENTRIES = 50;

const phonicsSounds = {
  "/s/": "ス",
  "/l/": "ル",
  "/r/": "ル",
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
// 文字の音を、記号つきの答えにする（みじかい母音は口の形で区別できる記号にする）
const shortVowelSounds = { a: "/æ/", e: "/e/", i: "/ɪ/", o: "/ɒ/", u: "/ʌ/" };
function letterSound(letter) {
  if (shortVowelSounds[letter]) return shortVowelSounds[letter];
  if (letter === "r") return "/r/";
  if (letter === "l") return "/l/";
  const kana = phonicsLetterSounds[letter];
  return Object.keys(phonicsSounds).find((symbol) => phonicsSounds[symbol] === kana) || kana;
}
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

// 文字ごとのれいのことば（音のくぎり・意味は words.js の phonicsWords）
const letterExampleWords = {
  a: "apple", b: "bus", c: "cat", d: "dog", e: "egg", f: "fish", g: "gorilla", h: "hat",
  i: "ink", j: "juice", k: "king", l: "lemon", m: "milk", n: "nut", o: "orange", p: "pen",
  r: "robot", s: "sun", t: "tomato", u: "umbrella", v: "violin", w: "watch", y: "yo-yo", z: "zoo",
};

// アルファベットの母音コースは、れいのことばが5つしかないので、はじめの音の問題を足す
const extraVowelWords = { a: "ant", e: "elephant", i: "igloo", o: "octopus", u: "up" };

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
    { level: 0, prompt: "sun のはじめの音はどれ？", word: "sun", focus: [0, 0], answer: "/s/", choices: ["/s/", "/m/", "/t/", "/f/"], explanation: "sun の s は「ス」の音だよ。" },
    { level: 0, prompt: "map のはじめの音はどれ？", word: "map", focus: [0, 0], answer: "/m/", choices: ["/m/", "/n/", "/b/", "/p/"], explanation: "map の m は「ム」の音だよ。くちびるをとじて出す音だよ。" },
    { level: 0, prompt: "fish のはじめの音はどれ？", word: "fish", focus: [0, 0], answer: "/f/", choices: ["/f/", "/v/", "/s/", "/h/"], explanation: "fish の f は「フ」の音だよ。上の歯を下のくちびるに軽くあてるよ。" },
    { level: 0, prompt: "dog のはじめの音はどれ？", word: "dog", focus: [0, 0], answer: "/d/", choices: ["/d/", "/b/", "/g/", "/t/"], explanation: "dog の d は「ドゥ」の音だよ。" },
    { level: 1, prompt: "bag のはじめの音はどれ？", word: "bag", focus: [0, 0], answer: "/b/", choices: ["/b/", "/d/", "/p/", "/g/"], explanation: "bag のはじめの「ブ」の音は、文字 b で表すよ。" },
    { level: 1, prompt: "kite のはじめの音はどれ？", word: "kite", focus: [0, 0], answer: "/k/", choices: ["/k/", "/h/", "/t/", "/g/"], explanation: "kite のはじめの「ク」の音は、文字 k で表すよ。" },
    { level: 2, prompt: "van のはじめの音はどれ？", word: "van", focus: [0, 0], answer: "/v/", choices: ["/v/", "/f/", "/w/", "/b/"], explanation: "van の v は「ヴ」の音だよ。f の「フ」に声をつけた音だよ。" },
    { level: 2, prompt: "zip のはじめの音はどれ？", word: "zip", focus: [0, 0], answer: "/z/", choices: ["/z/", "/s/", "/dʒ/", "/ks/"], explanation: "zip のはじめの「ズ」の音は、文字 z で表すよ。" },
    { level: 3, prompt: "queen の qu の音はどれ？", word: "queen", focus: [0, 1], answer: "/kw/", choices: ["/kw/", "/k/", "/w/", "/tʃ/"], explanation: "queen のはじめの「ク・ウ」の音は、qu の2文字で表すよ。" },
    { level: 3, prompt: "box のさいごの音はどれ？", word: "box", focus: [2, 3], answer: "/ks/", choices: ["/ks/", "/s/", "/z/", "/k/"], explanation: "box の x は「クス」の音だよ。" },
    { level: 0, prompt: "red のはじめの音はどれ？", word: "red", focus: [0, 0], answer: "/r/", choices: ["/r/", "/h/", "/w/", "/d/"], explanation: "red のはじめの「ル」の音は、文字 r で表すよ。" },
    { level: 1, prompt: "top のはじめの音はどれ？", word: "top", focus: [0, 0], answer: "/t/", choices: ["/t/", "/d/", "/p/", "/k/"], explanation: "top の t は「トゥ」の音だよ。" },
    { level: 2, prompt: "jam のはじめの音はどれ？", word: "jam", focus: [0, 0], answer: "/dʒ/", choices: ["/dʒ/", "/g/", "/j/", "/k/"], explanation: "jam のはじめの「ジュ」の音は、文字 j で表すよ。" },
    { level: 3, prompt: "yes のはじめの音はどれ？", word: "yes", focus: [0, 0], answer: "/j/", choices: ["/j/", "/dʒ/", "/i/", "/w/"], explanation: "yes の y は「ユ」の音だよ。" },
  ],
  "short-vowels": [
    { level: 0, prompt: "cat の母音 a の音はどれ？", word: "cat", focus: [1, 1], answer: "/æ/", choices: ["/æ/", "/e/", "/ɪ/", "/ʊ/"], explanation: "cat の a は、口を大きくあけて言う ア の音だよ。" },
    { level: 0, prompt: "bed の母音 e の音はどれ？", word: "bed", focus: [1, 1], answer: "/e/", choices: ["/e/", "/æ/", "/iː/", "/ɒ/"], explanation: "bed の e は短い エ の音だよ。" },
    { level: 0, prompt: "pig の母音 i の音はどれ？", word: "pig", focus: [1, 1], answer: "/ɪ/", choices: ["/ɪ/", "/aɪ/", "/e/", "/uː/"], explanation: "pig の i は短い イ の音だよ。" },
    { level: 1, prompt: "hot の母音 o の音はどれ？", word: "hot", focus: [1, 1], answer: "/ɒ/", choices: ["/ɒ/", "/oʊ/", "/ʌ/", "/ɔɪ/"], explanation: "hot の o は短い オ の音だよ。" },
    { level: 1, prompt: "sun の母音 u の音はどれ？", word: "sun", focus: [1, 1], answer: "/ʌ/", choices: ["/ʌ/", "/uː/", "/ʊ/", "/ɒ/"], explanation: "sun の u は、口を小さくして短く言う ア（弱い）の音だよ。" },
    { level: 1, prompt: "map のまんなかの音はどれ？", word: "map", focus: [1, 1], answer: "/æ/", choices: ["/æ/", "/e/", "/ɪ/", "/ɒ/"], explanation: "map は m-a-p。まんなかの a が、口を大きくあけて言う ア の音を表すよ。" },
    { level: 2, prompt: "hen のまんなかの音はどれ？", word: "hen", focus: [1, 1], answer: "/e/", choices: ["/e/", "/æ/", "/ɒ/", "/ɪ/"], explanation: "hen は h-e-n。e が短い エ の音を表すよ。" },
    { level: 2, prompt: "cup のまんなかの音はどれ？", word: "cup", focus: [1, 1], answer: "/ʌ/", choices: ["/ʌ/", "/ɪ/", "/e/", "/iː/"], explanation: "cup の u は、口を小さくして短く言う ア（弱い）の音だよ。" },
    { level: 3, prompt: "fox のまんなかの音はどれ？", word: "fox", focus: [1, 1], answer: "/ɒ/", choices: ["/ɒ/", "/æ/", "/ɪ/", "/e/"], explanation: "fox は f-o-x。o が短い オ の音を表すよ。" },
    { level: 3, prompt: "web のまんなかの音はどれ？", word: "web", focus: [1, 1], answer: "/e/", choices: ["/e/", "/æ/", "/ɒ/", "/ʊ/"], explanation: "web の e は短い エ の音だよ。" },
    { level: 0, prompt: "fin の母音 i の音はどれ？", word: "fin", focus: [1, 1], answer: "/ɪ/", choices: ["/ɪ/", "/iː/", "/e/", "/ʌ/"], explanation: "fin の i は短い イ の音だよ。" },
    { level: 2, prompt: "bag の母音 a の音はどれ？", word: "bag", focus: [1, 1], answer: "/æ/", choices: ["/æ/", "/e/", "/ɑː/", "/ɒ/"], explanation: "bag の a は、口を大きくあけて言う ア の音だよ。" },
  ],
  "consonant-teams": [
    { level: 0, prompt: "ship の sh が表すはじめの音は？", word: "ship", focus: [0, 0], answer: "/ʃ/", choices: ["/ʃ/", "/s/", "/tʃ/", "/h/"], explanation: "sh は2文字で シュ の音を表すよ。" },
    { level: 0, prompt: "chin の ch が表すはじめの音は？", word: "chin", focus: [0, 0], answer: "/tʃ/", choices: ["/tʃ/", "/ʃ/", "/k/", "/dʒ/"], explanation: "ch は2文字で チ の音を表すよ。" },
    { level: 0, prompt: "thin の th が表すはじめの音は？", word: "thin", focus: [0, 0], answer: "/θ/", choices: ["/θ/", "/ð/", "/f/", "/t/"], explanation: "thin の th は ス（息の音） の音。したさきを歯のあいだに軽く出すよ。" },
    { level: 1, prompt: "this の th が表すはじめの音は？", word: "this", focus: [0, 0], answer: "/ð/", choices: ["/ð/", "/θ/", "/d/", "/v/"], explanation: "this の th は声を出す ズ（声の音） の音だよ。" },
    { level: 1, prompt: "phone の ph が表すはじめの音は？", word: "phone", focus: [0, 0], answer: "/f/", choices: ["/f/", "/p/", "/h/", "/v/"], explanation: "ph は フ の音を表すつづりだよ。" },
    { level: 1, prompt: "white の wh が表すはじめの音は？", word: "white", focus: [0, 0], answer: "/w/", choices: ["/w/", "/h/", "/f/", "/v/"], explanation: "white の wh は ウ の音だよ。カタカナでは「ホワイト」と書くけれど、英語では ウ に近い音だよ。" },
    { level: 2, prompt: "ring の ng が表すさいごの音は？", word: "ring", focus: [2, 3], answer: "/ŋ/", choices: ["/ŋ/", "/n/", "/g/", "/k/"], explanation: "ring の ng は「ング」の音だよ。" },
    { level: 2, prompt: "duck の ck が表すさいごの音は？", word: "duck", focus: [2, 2], answer: "/k/", choices: ["/k/", "/s/", "/tʃ/", "/g/"], explanation: "duck の ck は「ク」の音だよ。2文字で1つの音だよ。" },
    { level: 3, prompt: "shop の sh が表すはじめの音は？", word: "shop", focus: [0, 0], answer: "/ʃ/", choices: ["/ʃ/", "/tʃ/", "/ʒ/", "/s/"], explanation: "shop の sh は シュ の音だよ。" },
    { level: 3, prompt: "chat の ch が表すはじめの音は？", word: "chat", focus: [0, 0], answer: "/tʃ/", choices: ["/tʃ/", "/ʃ/", "/k/", "/h/"], explanation: "chat の ch は チ の音だよ。" },
    { level: 1, prompt: "bath の th が表すさいごの音は？", word: "bath", focus: [2, 2], answer: "/θ/", choices: ["/θ/", "/ð/", "/t/", "/f/"], explanation: "bath の th は「ス（息の音）」の音だよ。声を出さずに言うよ。" },
    { level: 2, prompt: "sing の ng が表すさいごの音は？", word: "sing", focus: [2, 3], answer: "/ŋ/", choices: ["/ŋ/", "/n/", "/g/", "/dʒ/"], explanation: "sing の ng は「ング」の音だよ。" },
  ],
  "silent-e": [
    { level: 0, prompt: "cap に e をつけた cape の a はどの音？", word: "cape", focus: [1, 2], answer: "/eɪ/", choices: ["/eɪ/", "/æ/", "/e/", "/ɑː/"], explanation: "おわりの e は発音しないけれど、a をアルファベットの名前に近い エイ にするよ。" },
    { level: 0, prompt: "kit に e をつけた kite の i はどの音？", word: "kite", focus: [1, 2], answer: "/aɪ/", choices: ["/aɪ/", "/ɪ/", "/iː/", "/eɪ/"], explanation: "おわりの e で i が アイ の音になるよ。" },
    { level: 0, prompt: "hop に e をつけた hope の o はどの音？", word: "hope", focus: [1, 2], answer: "/oʊ/", choices: ["/oʊ/", "/ɒ/", "/ɔː/", "/ʌ/"], explanation: "おわりの e で o が オウ の音になるよ。" },
    { level: 1, prompt: "cub に e をつけた cube の u はどの音？", word: "cube", focus: [1, 1], answer: "/juː/", choices: ["/juː/", "/ʌ/", "/ʊ/", "/uː/"], explanation: "おわりの e で u が ユー の音になることばがあるよ。" },
    { level: 1, prompt: "made の中で、音を出さない文字は？", word: "made", card: "made", answer: "e", choices: ["e", "a", "d", "m"], hint: "音のくぎり（ム・エ・イ・ドゥ・オ）を見て、音に出てこない文字をさがそう。", explanation: "made のさいごの e は音を出さないよ。そのかわり、a が「エイ」の音になるよ。" },
    { level: 1, prompt: "note の中で、音を出さない文字は？", word: "note", card: "note", answer: "e", choices: ["e", "o", "t", "n"], hint: "音のくぎり（ヌ・オ・ウ・トゥ・オ）を見て、音に出てこない文字をさがそう。", explanation: "note のさいごの e は音を出さないよ。そのかわり、o が「オウ」の音になるよ。" },
    { level: 2, prompt: "fin と fine。fine の i はどの音？", word: "fine", focus: [1, 2], answer: "/aɪ/", choices: ["/aɪ/", "/ɪ/", "/iː/", "/eɪ/"], explanation: "おわりの e で、i が アイ の音になるよ。" },
    { level: 2, prompt: "hug と huge。huge の u はどの音？", word: "huge", focus: [1, 1], answer: "/juː/", choices: ["/juː/", "/ʌ/", "/uː/", "/ʊ/"], explanation: "おわりの e で、u が「ユー」の音になるよ。" },
    { level: 3, prompt: "tap と tape。tape の a はどの音？", word: "tape", focus: [1, 2], answer: "/eɪ/", choices: ["/eɪ/", "/æ/", "/e/", "/aɪ/"], explanation: "おわりの e で、a が エイ の音になるよ。" },
    { level: 3, prompt: "cut と cute。cute の u はどの音？", word: "cute", focus: [1, 1], answer: "/juː/", choices: ["/juː/", "/ʌ/", "/ʊ/", "/aɪ/"], explanation: "cute の u は ユー の音。さいごの e は発音しないよ。" },
    { level: 2, prompt: "pin と pine。pine の i はどの音？", word: "pine", focus: [1, 2], answer: "/aɪ/", choices: ["/aɪ/", "/ɪ/", "/iː/", "/eɪ/"], explanation: "おわりの e で、i が「アイ」の音になるよ。" },
    { level: 3, prompt: "rid と ride。ride の i はどの音？", word: "ride", focus: [1, 2], answer: "/aɪ/", choices: ["/aɪ/", "/ɪ/", "/iː/", "/eɪ/"], explanation: "ride の i は アイ の音だよ。" },
  ],
  "vowel-teams": [
    { level: 0, prompt: "rain の ai が表す母音の音は？", word: "rain", focus: [1, 2], answer: "/eɪ/", choices: ["/eɪ/", "/æ/", "/iː/", "/aɪ/"], explanation: "rain の ai は エイ の音を表すよ。" },
    { level: 0, prompt: "seed の ee が表す母音の音は？", word: "seed", focus: [1, 1], answer: "/iː/", choices: ["/iː/", "/ɪ/", "/eɪ/", "/uː/"], explanation: "seed の ee は イー の音を表すよ。" },
    { level: 0, prompt: "boat の oa が表す母音の音は？", word: "boat", focus: [1, 2], answer: "/oʊ/", choices: ["/oʊ/", "/ɒ/", "/ɔɪ/", "/aʊ/"], explanation: "boat の oa は オウ の音を表すよ。" },
    { level: 1, prompt: "moon の oo が表す母音の音は？", word: "moon", focus: [1, 1], answer: "/uː/", choices: ["/uː/", "/ʊ/", "/ʌ/", "/ɔː/"], explanation: "moon の oo は ウー の音だよ。" },
    { level: 1, prompt: "book の oo が表す母音の音は？", word: "book", focus: [1, 1], answer: "/ʊ/", choices: ["/ʊ/", "/uː/", "/oʊ/", "/ɒ/"], explanation: "book の oo は moon とちがって、短い ウ の音だよ。" },
    { level: 1, prompt: "food の oo が表す母音の音は？", word: "food", focus: [1, 1], answer: "/uː/", choices: ["/uː/", "/ʊ/", "/oʊ/", "/ɒ/"], explanation: "food の oo は moon と同じ、のばす ウー の音だよ。" },
    { level: 2, prompt: "play の ay が表す母音の音は？", word: "play", focus: [2, 3], answer: "/eɪ/", choices: ["/eɪ/", "/æ/", "/aɪ/", "/ɔɪ/"], explanation: "play の ay は エイ の音を表すよ。" },
    { level: 2, prompt: "coin の oi が表す母音の音は？", word: "coin", focus: [1, 2], answer: "/ɔɪ/", choices: ["/ɔɪ/", "/oʊ/", "/aɪ/", "/aʊ/"], explanation: "coin の oi は オイ の音だよ。" },
    { level: 3, prompt: "cloud の ou が表す母音の音は？", word: "cloud", focus: [2, 3], answer: "/aʊ/", choices: ["/aʊ/", "/oʊ/", "/uː/", "/ɔɪ/"], explanation: "cloud の ou は アウ の音を表すよ。" },
    { level: 3, prompt: "train の ai が表す母音の音は？", word: "train", focus: [2, 3], answer: "/eɪ/", choices: ["/eɪ/", "/aɪ/", "/æ/", "/e/"], explanation: "train の ai は エイ の音だよ。" },
    { level: 2, prompt: "day の ay が表す母音の音は？", word: "day", focus: [1, 2], answer: "/eɪ/", choices: ["/eɪ/", "/æ/", "/aɪ/", "/iː/"], explanation: "day の ay は エイ の音を表すよ。" },
    { level: 3, prompt: "foot の oo が表す母音の音は？", word: "foot", focus: [1, 1], answer: "/ʊ/", choices: ["/ʊ/", "/uː/", "/oʊ/", "/ɪ/"], explanation: "foot の oo は book と同じ、短い「ウ」の音だよ。" },
  ],
};

// ことばの音のくぎり・カタカナ・意味は words.js にまとめている
const wordInfo = phonicsWords;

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

// 問題カード：音のくぎりのうち、答えの位置（focus）を1つの「？」にする
// 「ッ」は前の音に付く決まりなので、答えの音に付いていれば「？(ッ)」とする
function buildCard(question) {
  if (question.card) return question.card;
  const syllables = wordInfo[question.word].split.split("・");
  const [start, end] = question.focus;
  const tail = syllables[end].endsWith("(ッ)") ? "(ッ)" : "";
  return [...syllables.slice(0, start), `？${tail}`, ...syllables.slice(end + 1)].join("・");
}

// 問題カードの「？」をわくで囲んで、答えるところをはっきりさせる
function appendCardText(element, text) {
  text.split(/(？)/).forEach((part) => {
    if (part === "？") {
      const blank = document.createElement("span");
      blank.className = "card-blank";
      blank.textContent = "？";
      blank.setAttribute("aria-label", "ここを答える");
      element.append(blank);
    } else if (part) {
      element.append(part);
    }
  });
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
    const word = letterExampleWords[letter];
    const example = { word, ...wordInfo[word] };
    const kana = phonicsLetterSounds[letter];
    const candidates = Object.keys(phonicsLetterSounds)
      .filter((other) => other !== letter && phonicsLetterSounds[other] !== kana)
      .sort((left, right) => Number(course.letters.includes(right)) - Number(course.letters.includes(left)));
    const distractors = pickDistinct(candidates, 3, (other) => phonicsLetterSounds[other]);
    // 同じカタカナの文字（a と u など）は candidates から外してあるので、4つの音はかならず別になる
    const soundAnswer = letterSound(letter);
    const soundOptions = [letter, ...distractors].map(letterSound);
    questions.push({
      level: 0,
      prompt: `${example.word} のはじめの音はどれ？`,
      word: example.word,
      focus: [0, 0],
      answer: soundAnswer,
      choices: soundOptions,
      explanation: `${example.word} のはじめの「${kanaOfLetter(letter)}」の音は、文字 ${letter} で表すよ。`,
      hint: `${example.word} のはじめの文字は ${letter} だよ。🔈できいて、はじめの音だけをまねして言ってみよう。`,
    });
    questions.push({
      level: 1,
      prompt: `文字 ${letter} の音はどれ？`,
      word: example.word,
      card: example.word,
      answer: soundAnswer,
      choices: soundOptions,
      explanation: `文字 ${letter} は「${kanaOfLetter(letter)}」の音だよ。れい：${example.word}（${example.kana}）。`,
      hint: `🔈で ${example.word} をきいて、はじめの音だけをまねして言ってみよう。`,
    });
  });
  return questions;
}

for (const course of alphabetLetterCourses) {
  questionBank[course.id] = [
    ...questionBank.alphabet.filter((question) => legacyAlphabetCourse[question.word] === course.id),
    ...buildLetterQuestions(course),
  ];
  if (course.id === "alphabet-4") {
    Object.entries(extraVowelWords).forEach(([letter, word]) => {
      const others = course.letters
        .filter((other) => other !== letter && !(letter === "a" && other === "u") && !(letter === "u" && other === "a"))
        .slice(0, 3);
      questionBank[course.id].push({
        level: 2,
        prompt: `${word} のはじめの音はどれ？`,
        word,
        focus: [0, 0],
        answer: letterSound(letter),
        choices: [letter, ...others].map(letterSound),
        explanation: `${word} のはじめの「${kanaOfLetter(letter)}」の音は、文字 ${letter} で表すよ。`,
        hint: `${word} のはじめの文字は ${letter} だよ。口の形を思い出して、音を言ってみよう。`,
      });
    });
  }
}
delete questionBank.alphabet;

// まちがえたときのヒント：コースのコツと、その問題で何を見るか（答えのカタカナは書かない）
const courseTips = {
  "alphabet-4": "母音は口の形で音がかわるよ。口を大きくあけるか、小さくするかを考えよう。",
  "alphabet-1": "はじめの音だけを、みじかく言ってみよう。",
  "alphabet-2": "はじめの音だけを、みじかく言ってみよう。",
  "alphabet-3": "はじめの音だけを、みじかく言ってみよう。",
  "short-vowels": "みじかい母音は口の形で聞き分けよう。a は口を大きく、u は小さくして短く言うよ。",
  "consonant-teams": "sh・ch・th・ph・ng・ck は、2つの文字で1つの音になるよ。",
  "silent-e": "おわりの e は読まないよ。前の母音を、アルファベットの名前の音で読もう（a→エイ、i→アイ、o→オウ、u→ユー）。",
  "vowel-teams": "母音が2つならぶと、1つの音になるよ。はじめの母音の名前の音になることが多いよ。",
  "consonant-blends": "2つの子音を、間に母音を入れずにつなげて言おう。",
  "consonant-exceptions": "読まない文字（k・w・b）や、よみかたがかわる文字（c・g・s・y）に気をつけよう。",
  "vowel-teams-2": "母音のペアは、つづりごとに音がきまっているよ。",
  "r-vowels": "母音のあとに r がつくと、音がのびるよ（ar・er・ir・ur→アー、or→オー、air・are→エア）。",
  "silent-e-2": "おわりの e は読まないよ。前の母音を、アルファベットの名前の音で読もう。",
  "tricky-1": "ルールどおりに読めないことばだよ。🔈できいて、音でおぼえよう。",
  "tricky-2": "ルールどおりに読めないことばだよ。🔈できいて、音でおぼえよう。",
  "tricky-3": "ルールどおりに読めないことばだよ。🔈できいて、音でおぼえよう。",
};

// コースのはじめに出す「おぼえよう」カード：ルールとれいのことば
const courseRules = {
  "alphabet-4": { text: "a・e・i・o・u は母音だよ。ことばのはじめでは、みじかい音で読むよ。", words: ["apple", "egg", "umbrella"] },
  "alphabet-1": { text: "子音は、はじめの音だけをみじかく言うよ。b は ブ、c は ク、d は ドゥ。", words: ["bus", "cat", "dog"] },
  "alphabet-2": { text: "j は ジュ、k は ク、l は ル。口の形をまねして言ってみよう。", words: ["juice", "king", "lemon"] },
  "alphabet-3": { text: "r は ル、v は ヴ、z は ズ。にている音に気をつけよう。", words: ["robot", "violin", "zoo"] },
  "short-vowels": { text: "子音・母音・子音の3文字のことばは、まんなかの母音をみじかく読むよ。a は口を大きくあけて ア、u は小さくして ア（弱い）。", words: ["cat", "sun", "pig"] },
  "consonant-teams": { text: "2つの文字で1つの音になるつづりがあるよ。sh→シュ、ch→チ、th→ス（息の音）・ズ（声の音）、ph→フ。", words: ["ship", "chin", "thin"] },
  "silent-e": { text: "おわりに e がつくと、e は読まずに、前の母音をアルファベットの名前の音で読むよ。cap→cape（エイ）、kit→kite（アイ）。", words: ["cape", "kite", "hope"] },
  "vowel-teams": { text: "母音が2つならぶと、1つの音になるよ。ai→エイ、ee→イー、oa→オウ、oo→ウー。", words: ["rain", "seed", "boat"] },
  "consonant-blends": { text: "子音が2つつづくときは、間に母音を入れずにつなげて言うよ。bl→ブル、st→ストゥ。", words: ["blue", "star", "frog"] },
  "consonant-exceptions": { text: "c や g は読み方がかわることがあるよ（city の c は ス）。kn の k、wr の w、mb の b は読まないよ。", words: ["city", "knife", "write"] },
  "vowel-teams-2": { text: "ea・ou・ow・oy・aw なども、2つで1つの音になるよ。ow には アウ と オウ の2つの読み方があるよ。", words: ["tea", "cow", "snow"] },
  "r-vowels": { text: "母音のあとに r がつくと、音がのびるよ。ar・er・ir・ur→アー、or→オー、air・are→エア。", words: ["car", "bird", "door"] },
  "silent-e-2": { text: "a_e・i_e・o_e・u_e・e_e は、おわりの e を読まずに、母音をアルファベットの名前の音で読むよ。", words: ["cake", "bike", "home"] },
};
const trickyRule = "ルールどおりに読めないことばだよ。よく出るので、🔈できいて、そのままおぼえよう。";

function buildHint(question, courseId) {
  if (question.hint) return question.hint;
  if (phonicsLetterSounds[question.answer] && question.card) return "おわりの文字は、音を出さないよ。";
  const listen = question.reading
    ? `🔈で ${question.word} をきいてみよう。`
    : `🔈で ${question.word} をきいて、「？」のところの音をさがそう。`;
  return `${courseTips[courseId] || ""}${listen}`;
}


function buildPatternQuestions(lesson) {
  return lesson.rows.map((row, index) => ({
    level: Math.min(3, Math.floor((index * 4) / lesson.rows.length)),
    prompt: `${row.word} の ${row.pattern} の音はどれ？`,
    pattern: row.pattern,
    word: row.word,
    focus: row.focus,
    answer: row.sound,
    choices: [row.sound, ...row.others],
    explanation: `${row.word} の ${row.pattern} は「${phonicsSounds[row.sound] || row.sound}」の音だよ。`,
  }));
}

function buildTrickyQuestions(lesson) {
  return lesson.words.map(([word, reading], index) => ({
    level: Math.min(3, Math.floor((index * 4) / lesson.words.length)),
    prompt: `${word} のよみ方はどれ？`,
    word,
    card: word,
    reading: true,
    answer: reading,
    choices: [reading, ...trickyWordMisreadings[word]],
    explanation: `${word} は「${reading}」と読むよ。ルールどおりには読めないことばだよ。`,
  }));
}

for (const lesson of patternLessons) {
  questionBank[lesson.id] = buildPatternQuestions(lesson);
}
for (const lesson of trickyWordLessons) {
  questionBank[lesson.id] = buildTrickyQuestions(lesson);
}

// 「おなじつづり・おなじ音のことば」：つづりと音の両方が同じことばだけをならべる
function spellingOf(question) {
  if (question.pattern) return question.pattern;
  const letter = question.prompt.match(/^文字 ([a-z]+) の音/);
  if (letter) return letter[1];
  const named = question.prompt.match(/の ?(?:母音 )?([a-z_]+) (?:が|の音|は)/);
  if (named) return named[1];
  if (/のはじめの音はどれ/.test(question.prompt)) return question.word[0];
  if (/のさいごの音はどれ/.test(question.prompt)) return question.word.at(-1);
  if (/まんなかの音はどれ/.test(question.prompt)) return question.word[1];
  return null;
}

function sameSoundKey(question) {
  if (question.reading || question.card && !question.card.includes("・") && question.card !== question.word) return null;
  const spelling = spellingOf(question);
  return spelling ? `${spelling}|${soundLabelOf(question.answer)}` : null;
}

const wordsBySound = new Map();
for (const pool of Object.values(questionBank)) {
  for (const question of pool) {
    const key = sameSoundKey(question);
    if (!key || !wordInfo[question.word]) continue;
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
  list.append(createNextCourseCard(next));
  const groups = new Map();
  courses.forEach((course) => {
    const section = sectionOf(course);
    if (!groups.has(section)) groups.set(section, []);
    groups.get(section).push(course);
  });
  groups.forEach((items, section) => list.append(createSectionGroup(section, items)));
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
  progress.textContent = `ごうかく ${Math.min(stats.streak, PASS_STREAK)} / ${PASS_STREAK}回`;
  const button = createCourseButton("はじめる", "start next-course-start", () => beginCourse(course.id));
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
  startButton.append(createCourseCopy(course), createCourseProgress(stats));
  startButton.addEventListener("click", () => beginCourse(course.id));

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

function createCourseCopy(course) {
  const copy = document.createElement("span");
  copy.className = "course-copy";
  const name = document.createElement("strong");
  name.append(createIcon("course-icon", course.icon), document.createTextNode(` ${course.title}`));
  const summary = document.createElement("small");
  summary.textContent = course.summary;
  const level = document.createElement("small");
  level.className = "course-level";
  level.textContent = createLevelText(course.id);
  copy.append(name, summary, level);
  return copy;
}

function createLevelText(courseId) {
  const difficulty = courseDifficulty[courseId];
  if (!difficulty) return "";
  return `むずかしさ ${"★".repeat(difficulty.stars)}${"☆".repeat(3 - difficulty.stars)}・${difficulty.grade}`;
}

// コースの記録は「ごうかく n/3」だけにする（3回ごうかくでチャレンジがひらく）
function createCourseProgress(stats) {
  const progress = document.createElement("span");
  progress.className = "course-progress";
  progress.textContent = stats.streak >= PASS_STREAK
    ? "✅ ごうかく！"
    : `ごうかく ${stats.streak} / ${PASS_STREAK}回`;
  return progress;
}

function createChallengeGroup(course, unlocked) {
  if (!unlocked) {
    const lock = document.createElement("p");
    lock.className = "course-lock";
    lock.textContent = `🔒 チャレンジ：あと${PASS_STREAK - getStats(course.id).streak}回ごうかくすると ひらく`;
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
  const ruleButton = document.createElement("button");
  ruleButton.type = "button";
  ruleButton.className = "course-rule";
  ruleButton.textContent = "📘 おぼえよう";
  ruleButton.addEventListener("click", () => showIntro(course.id));
  group.append(ruleButton, logButton);
  return group;
}

// まちがいノートを開いている間は、コース一覧と、その下の保護者向けのまとめ・説明をかくす
function setHomeListVisible(visible) {
  ["courses", "parentSummary", "about"].forEach((id) => getElement(id).classList.toggle("hidden", !visible));
}

function showCourseLog(course) {
  hidePanels();
  setHomeListVisible(false);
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
  setHomeListVisible(true);
}

// はじめてのコースでは、まず「おぼえよう」カードを出す
function beginCourse(courseId) {
  if (getStats(courseId).attempts === 0) showIntro(courseId);
  else startQuiz(courseId);
}

function showIntro(courseId) {
  selectedCourse = courseId;
  const course = courses.find((item) => item.id === courseId);
  getElement("introTitle").textContent = `${course.icon} ${course.title}`;
  const tricky = trickyWordLessons.find((lesson) => lesson.id === courseId);
  const rule = courseRules[courseId];
  getElement("introRule").textContent = tricky ? trickyRule : rule.text;
  const list = getElement("introWords");
  list.replaceChildren();
  const examples = tricky
    ? tricky.words.slice(0, 3).map(([word, reading]) => ({ word, detail: `読み方：${reading}` }))
    : rule.words.map((word) => ({ word, detail: `音のくぎり：${wordInfo[word].split}` }));
  examples.forEach(({ word, detail }) => {
    const item = document.createElement("li");
    const name = document.createElement("b");
    name.textContent = word;
    const note = document.createElement("span");
    note.textContent = detail;
    item.append(name, note);
    if (speechSupported) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "speak speak-small";
      button.textContent = "🔈";
      button.setAttribute("aria-label", `${word} をきく`);
      button.addEventListener("click", () => speakEnglish(word));
      item.append(button);
    }
    list.append(item);
  });
  showScreen("intro");
  getElement("introStart").focus();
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
  ["home", "intro", "quiz", "result"].forEach((id) => getElement(id).classList.toggle("hidden", id !== screen));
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
  quiz.questionStartedAt = Date.now();
  const question = quiz.questions[quiz.index] || selectQuestion(quiz.index);
  quiz.questions[quiz.index] = question;
  getElement("questionNo").textContent = quiz.mode === "review"
    ? "とき直し" : `${quiz.index + 1} / ${QUIZ_LENGTH}`;
  getElement("progress").style.width = quiz.mode === "review"
    ? "100%" : `${quiz.index / QUIZ_LENGTH * 100}%`;
  getElement("questionCategory").textContent = courses.find((course) => course.id === selectedCourse).title.replace(/（.*）$/, "");
  const problem = getElement("problem");
  problem.replaceChildren();
  appendPromptText(problem, question);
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
  wordCard.append(buildWordLine(question));
  const cardText = buildCard(question);
  // カードが英単語だけのとき（よみ方・音を出さない文字など）は、カタカナの行を出さない
  if (cardText !== question.word) {
    const kanaLine = document.createElement("span");
    kanaLine.className = "card-kana";
    appendCardText(kanaLine, cardText);
    wordCard.append(kanaLine);
  }
  wordCard.dataset.word = question.word;
  const meaningHint = getElement("meaningHint");
  const info = wordInfo[question.word];
  // トリッキーワーズは、意味が読み方の手がかりになるので、答えたあとに出す
  meaningHint.textContent = info && !question.reading ? `意味：${info.meaning}` : "";
  meaningHint.classList.toggle("hidden", !info);
  const previousAnswer = getElement("previousAnswer");
  previousAnswer.replaceChildren();
  if (quiz.previousAnswer) {
    previousAnswer.append("前回の答え：");
    appendAnswerText(previousAnswer, quiz.previousAnswer);
  }
  previousAnswer.classList.toggle("hidden", !quiz.previousAnswer);
  document.querySelector(".answer-instruction").textContent = answerInstruction(question);
  renderChoices(question);
  updateModeStatus();
}

// 問題文の英単語・英字を目立たせる（ことばは大きく、つづりは色をかえる）
function appendPromptText(element, question) {
  question.prompt.split(/([a-z][a-z_-]*)/).forEach((part, index) => {
    if (!part) return;
    if (index % 2 === 0) {
      element.append(part);
      return;
    }
    const english = document.createElement("span");
    english.className = part === question.word ? "prompt-word" : "prompt-letter";
    english.lang = "en";
    english.textContent = part;
    element.append(english);
  });
}

// カードの英単語。答えるところのつづりに色をつける（答えが文字のときは色をつけない）
function focusLetterRange(question) {
  if (!question.focus && !/^文字 /.test(question.prompt)) return null;
  const word = question.word;
  const spelling = spellingOf(question);
  if (!spelling) return null;
  if (spelling.includes("_")) {
    const [vowel] = spelling.split("_");
    const start = word.indexOf(vowel, 1);
    return start < 0 || !word.endsWith("e") ? null : [[start, start + vowel.length], [word.length - 1, word.length]];
  }
  let start;
  if (/はじめ/.test(question.prompt) || /^文字 /.test(question.prompt)) start = word.startsWith(spelling) ? 0 : -1;
  else if (/さいご/.test(question.prompt)) start = word.endsWith(spelling) ? word.length - spelling.length : -1;
  else if (/まんなか/.test(question.prompt)) start = word.indexOf(spelling, 1);
  else start = word.indexOf(spelling);
  return start < 0 ? null : [[start, start + spelling.length]];
}

function buildWordLine(question) {
  const line = document.createElement("span");
  line.className = "card-word";
  line.lang = "en";
  const word = question.word;
  const ranges = focusLetterRange(question) || [];
  let cursor = 0;
  ranges.forEach(([start, end]) => {
    if (start > cursor) line.append(word.slice(cursor, start));
    const mark = document.createElement("span");
    mark.className = "card-focus";
    mark.textContent = word.slice(start, end);
    line.append(mark);
    cursor = end;
  });
  if (cursor < word.length) line.append(word.slice(cursor));
  return line;
}

function shuffled(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

// 選択肢のボタンに出す文字（記号はカタカナにする）
function choiceLabel(choice) {
  return phonicsSounds[choice] || choice;
}

// 選択肢の種類に合わせた案内
function answerInstruction(question) {
  if (question.reading) return "読み方をえらぼう";
  if (question.choices.every((choice) => phonicsLetterSounds[choice])) return "文字をえらぼう";
  if (question.choices.every((choice) => /^[a-z_]+$/.test(choice))) return "つづりをえらぼう";
  if (question.choices.every((choice) => phonicsSounds[choice] || /^[ァ-ヶー（）ぁ-ん]+$/.test(choice))) {
    return "音をえらぼう";
  }
  return "正しいものをえらぼう";
}

function renderChoices(question) {
  const answers = getElement("answers");
  answers.replaceChildren();
  shuffled(question.choices).forEach((choice) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-choice";
    button.dataset.choice = choice;
    button.textContent = choiceLabel(choice);
    if (/^[a-z]+$/.test(choice)) button.classList.add("letter-choice");
    button.addEventListener("click", () => judgeAnswer(choice));
    answers.append(button);
  });
}

function updateModeStatus() {
  if (!quiz) return;
  if (quiz.mode === "time") {
    getElement("modeStatus").classList.remove("hidden");
    const seconds = Math.floor(answeringSeconds());
    getElement("modeStatus").textContent = `⏱ ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    return;
  }
  getElement("modeStatus").textContent = quiz.mode === "chain"
    ? `🔥 ${quiz.bestChain}問れんぞく` : "";
  getElement("modeStatus").classList.toggle("hidden", quiz.mode === "basic" || quiz.mode === "review");
}

// 答えを考えている時間だけをはかる（ヒントや答えの画面を見ている時間は数えない）
function stopAnswerClock() {
  if (!quiz.questionStartedAt) return;
  quiz.answerMs = (quiz.answerMs || 0) + Date.now() - quiz.questionStartedAt;
  quiz.questionStartedAt = null;
}

function answeringSeconds() {
  const running = quiz.questionStartedAt ? Date.now() - quiz.questionStartedAt : 0;
  return ((quiz.answerMs || 0) + running) / 1000;
}

function judgeAnswer(answer) {
  if (locked || !quiz) return;
  locked = true;
  stopAnswerClock();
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
  else if (quiz.mode === "time" || quiz.mode === "chain") renderFeedback("reveal", question);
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
    appendPhonicsText(hint, buildHint(question, selectedCourse));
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
    const more = createFeedbackMore(question);
    if (more) content.append(more);
    primary = createFeedbackButton("つぎへ", advanceQuiz);
    actions.append(primary);
  }
  if (!dialog.open) dialog.showModal();
  primary.focus();
}

// 正解画面のくわしい情報（カタカナの書き方・おなじつづりのことば）は「もっと見る」にたたむ
function createFeedbackMore(question) {
  const items = [];
  const info = wordInfo[question.word];
  if (info) {
    const kana = document.createElement("p");
    kana.textContent = `カタカナでは：${info.kana}`;
    items.push(kana);
  }
  const examples = createSoundExamples(question);
  if (examples) items.push(examples);
  if (!items.length) return null;
  const details = document.createElement("details");
  details.className = "feedback-more";
  const summary = document.createElement("summary");
  summary.textContent = "もっと見る";
  details.append(summary, ...items);
  return details;
}

function createSoundExamples(question) {
  const words = [...(wordsBySound.get(sameSoundKey(question)) || [])]
    .filter((word) => word !== question.word)
    .slice(0, 3);
  if (!words.length) return null;
  const examples = document.createElement("p");
  examples.className = "sound-examples";
  examples.textContent = `おなじつづり・おなじ音のことば：${words.map((word) => `${word}（${wordInfo[word].kana}）`).join("・")}`;
  return examples;
}

function createWordInfo(word) {
  const info = wordInfo[word];
  const box = document.createElement("p");
  box.className = "word-info";
  if (!info) {
    if (trickyWordMeanings[word]) box.textContent = `意味：${trickyWordMeanings[word]}`;
    return box;
  }
  box.textContent = `音のくぎり：${info.split}`;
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
  quiz.questionStartedAt = Date.now();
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
  const elapsedSeconds = Math.max(1, Math.round(answeringSeconds()));
  const stats = getStats(selectedCourse);
  if (quiz.mode === "basic" && isPassed()) {
    // ごうかくの回数（つづけてでなくてよい）。3回でチャレンジがひらく
    stats.streak += 1;
    stats.best = stats.best ? Math.min(stats.best, elapsedSeconds) : elapsedSeconds;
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

function isPassed() {
  return countOutcomes().first >= PASS_SCORE;
}

function countOutcomes() {
  const counts = { first: 0, fixed: 0, revealed: 0 };
  quiz.outcomes.forEach((outcome) => { counts[outcome] += 1; });
  return counts;
}

function renderResult(stats, elapsedSeconds) {
  showScreen("result");
  const counts = countOutcomes();
  const isPerfect = counts.first === QUIZ_LENGTH;
  const passed = counts.first >= PASS_SCORE;
  const titles = { basic: isPerfect ? "まちがえずに！" : passed ? "ごうかく！" : "よくがんばったね！", time: "⏱ タイムアタック", chain: "🔥 れんぞくせいかいチャレンジ" };
  getElement("resultTitle").textContent = titles[quiz.mode];
  const score = getElement("score");
  score.replaceChildren();
  const main = document.createElement("span");
  main.className = "score-main";
  main.textContent = `はじめからせいかい ${counts.first} / ${QUIZ_LENGTH} 問`;
  const detail = document.createElement("span");
  detail.className = "score-detail";
  detail.textContent = `直してせいかい ${counts.fixed}問・答えを見た ${counts.revealed}問`;
  score.append(main, detail);
  getElement("resultMessage").textContent = quiz.mode === "basic"
    ? passed
      ? `ごうかく！（${Math.min(stats.streak, PASS_STREAK)}/${PASS_STREAK}回）その調子ですすもう！`
      : `はじめからせいかいが ${PASS_SCORE}問いじょうで ごうかくだよ（いま ${stats.streak}/${PASS_STREAK}回）。まちがいノートでふくしゅうしてみよう。`
    : quiz.mode === "time"
      ? quiz.missed
        ? `${elapsedSeconds}秒。まちがいがあったので、ベストきろくにはならないよ。ぜんぶ はじめからせいかいすると きろくになるよ。`
        : `${elapsedSeconds}秒。ベストきろく：${stats.timeBest}秒`
      : `今回いちばん多くつづいたせいかい：${quiz.bestChain}問。ベストきろく：${stats.chainBest}問`;
  renderAnswerSummary();
  getElement("timeBest").textContent = stats.timeBest ? `${stats.timeBest}秒` : "--";
  getElement("chainBest").textContent = `${stats.chainBest}問`;
  const unlocked = stats.streak >= PASS_STREAK;
  getElement("timeAttack").disabled = !unlocked;
  getElement("chainAttack").disabled = !unlocked;
  // まだひらいていないチャレンジは、ボタンを出さずに1行の案内だけにする
  getElement("challengeGrid").classList.toggle("hidden", !unlocked);
  getElement("challengeLock").classList.toggle("hidden", unlocked);
  getElement("challengeLock").textContent = `🔒 チャレンジ：あと${PASS_STREAK - stats.streak}回ごうかくすると ひらく`;
  renderCourses();
}

// まちがえた問題を上に出し、はじめから正解した問題はたたんでおく
function renderAnswerSummary() {
  const summary = getElement("answerSummary");
  summary.replaceChildren();
  const labels = { first: "✅ はじめからせいかい", fixed: "🔁 直してせいかい", revealed: "👀 答えを見た" };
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
    const toggle = document.createElement("summary");
    toggle.textContent = `はじめからせいかいした問題（${firstTry.length}問）`;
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
  return question.word;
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
  getElement("reviewBack").addEventListener("click", hidePanels);
  getElement("resetData").addEventListener("click", resetLearningData);
  getElement("sound").addEventListener("click", toggleSound);
  getElement("speakWord").addEventListener("click", () => {
    if (quiz) speakWithNotice(spokenWordOf(quiz.questions[quiz.index]));
  });
  getElement("again").addEventListener("click", () => startQuiz(selectedCourse));
  getElement("introStart").addEventListener("click", () => startQuiz(selectedCourse));
  getElement("introBack").addEventListener("click", returnToCourses);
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
