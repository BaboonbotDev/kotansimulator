// Build ขอทาน Simulator v14.0 from the v13.9.3 source: keep data and art verbatim,
// drop the patch stack, and assemble one clean single-file HTML.
const fs = require('fs');
const path = require('path');
const SRC = fs.readFileSync(process.argv[2] || path.join(__dirname, 'orig-v13.9.3.html'), 'utf8');
const OUT = process.argv[3] || path.join(__dirname, 'beggar-v14.4.html');
const lines = SRC.split('\n');
const lineStart = []; { let p = 0; for (const l of lines) { lineStart.push(p); p += l.length + 1; } }
const MAIN_END = lineStart[4116];                 // end of the main script (before patch scripts)
const V10_START = SRC.indexOf('<script id="v10PixelRenderer">');
const V10_END = SRC.indexOf('</script>', V10_START);

// Find the end of a balanced block starting at the first { or [ at/after i.
function matchBlock(src, i, allowParen) {
  let open = -1;
  for (let k = i; k < src.length; k++) { if (src[k] === '{' || src[k] === '[' || (allowParen && src[k] === '(')) { open = k; break; } }
  if (open < 0) throw new Error('no block at ' + i);
  let depth = 0, k = open;
  const tmpl = [];
  while (k < src.length) {
    const c = src[k], n = src[k + 1];
    if (c === '/' && n === '/') { k = src.indexOf('\n', k); continue; }
    if (c === '/' && n === '*') { k = src.indexOf('*/', k + 2) + 2; continue; }
    if (c === '"' || c === "'") { k++; while (src[k] !== c) { if (src[k] === '\\') k++; k++; } k++; continue; }
    if (c === '`') { // template literal with ${} nesting
      k++;
      while (src[k] !== '`') {
        if (src[k] === '\\') { k += 2; continue; }
        if (src[k] === '$' && src[k + 1] === '{') { const e = matchBlock(src, k + 1); k = e; continue; }
        k++;
      }
      k++; continue;
    }
    if (c === '{' || c === '[' || c === '(') depth++;
    if (c === '}' || c === ']' || c === ')') { depth--; if (depth === 0) return k + 1; }
    k++;
  }
  throw new Error('unbalanced from ' + i);
}
function findDecl(re, from, to) {
  re.lastIndex = from;
  const m = re.exec(SRC);
  if (!m || m.index >= to) return -1;
  return m.index;
}
function fn(name, scope = 'main') {
  const [a, b] = scope === 'v10' ? [V10_START, V10_END] : [0, MAIN_END];
  const re = new RegExp('(^|\\n)\\s*function ' + name + '\\s*\\(', 'g');
  const i = findDecl(re, a, b);
  if (i < 0) throw new Error('function not found: ' + name);
  const start = SRC.indexOf('function ' + name, i);
  const paren = SRC.indexOf('(', start);
  const close = matchBlock(SRC, paren, true); // params (...)
  const end = matchBlock(SRC, close);
  return SRC.slice(start, end);
}
function cst(name, scope = 'main', fromLine) {
  let [a, b] = scope === 'v10' ? [V10_START, V10_END] : [0, MAIN_END];
  if (fromLine) { a = lineStart[fromLine - 1]; b = SRC.length; }
  const re = new RegExp('(^|\\n)\\s*const ' + name + '\\s*=', 'g');
  const i = findDecl(re, a, b);
  if (i < 0) throw new Error('const not found: ' + name);
  const start = SRC.indexOf('const ' + name, i);
  const eq = SRC.indexOf('=', start);
  // simple one-line constants (strings / numbers)
  const firstTok = SRC.slice(eq + 1).trimStart()[0];
  if (firstTok === "'" || firstTok === '"' || firstTok === '`') {
    let k = SRC.indexOf(firstTok, eq); k++;
    while (SRC[k] !== firstTok) { if (SRC[k] === '\\') k++; k++; }
    return SRC.slice(start, k + 1) + ';';
  }
  if (firstTok !== '{' && firstTok !== '[') {
    const end = SRC.indexOf(';', eq);
    return SRC.slice(start, end + 1);
  }
  const end = matchBlock(SRC, eq);
  return SRC.slice(start, end) + ';';
}

const consts = [
  'FLAG_TH', 'FLAG_EN', 'ZONES', 'TYPES', 'UPGRADES', 'FOODS', 'CAT_TIPS', 'PROLOGUE',
  'SFX', 'PENTA', 'MEL_DAY', 'MEL_NIGHT', 'BASS_DAY', 'BASS_NGT', 'MEL_TITLE', 'BASS_TTL',
  'V5_GUESTS', 'V5_TOPS', 'V5_BOTTOMS', 'V5_HAIRS', 'V5_ACCENTS', 'DQUESTS',
  'WD_TH', 'WD_TH_ABBR', 'WD_EN'
].map(n => cst(n));
const mainFns = [
  'tone', 'pluck', 'mfreq', 'sf', 'bgmSchedule', 'bgmStart', 'bgmStop',
  'rp', 'isNight', 'drawRain', 'drawFX',
  'distKm', 'fmtDist', 'fmtMin', 'fare', 'rideIcon', 'rideName', 'rideMin', 'walkMin',
  'trafficAt', 'spawnInspector', 'startChase', 'hungerRate', 'dayMoodMul', 'zoneTrafficDayMul',
  'weekday', 'isWeekend', 'isPayday',
  'v5Wardrobe', 'v5MaybeGuest', 'v5Guest',
  'riskLabel', 'fullLabel', 'eatOutcome', 'hospitalize', 'zoneHazard', 'openDealer',
  'openScammer', 'openCoyote', 'openTVShow', 'openFanRepair', 'openDog', 'openBoss', 'openBossMarry', 'findLottery',
  'questDef', 'questReward', 'checkQuest', 'checkQuestEndDay'
].map(n => fn(n));
const v10 = [cst('PB', 'v10')].concat([
  'p10r', 'p10o', 'p10Tile', 'p10Sky', 'p10Ground', 'p10Building', 'p10Landmark',
  'p10Face', 'p10NpcPalette', 'p10DrawNpc', 'p10PetCat', 'p10PetDog', 'drawTitleArt'
].map(n => fn(n, 'v10')));
// v13.5.2 weather + city events, v13.6 prime hours (data only)
const wx = [cst('WX', 'main', 6085), cst('EVENTS', 'main', 6110), cst('PRIME', 'main', 6485), cst('SHELTER', 'main', 6485)];

let data = consts.join('\n') + '\n' + wx.join('\n') + '\n';
// --- surgical data edits ---
data = data.replace(/\n\s*\{id:'stall'[^\n]*\n/, '\n');                       // comeback-fund "upgrade" is gone
if (/COMEBACK_GOAL/.test(data)) throw new Error('COMEBACK_GOAL still referenced');
// lottery-draw day was tied to the removed lottery shop
data = data.replace(/\n \{\n  id:'lottery'[\s\S]*?\n \},(?=\n \{\n  id:'protest')/, '');
if (/id:'lottery'/.test(data)) throw new Error('lottery event still present');

let fns = mainFns.join('\n') + '\n' + v10.join('\n') + '\n';
// Losses take a share of the cash you carry. Once you rent a room, savings stay there (see lossBase in game.js).
fns = fns.replace(/Math\.floor\(S\.money\*/g, 'Math.floor(lossBase()*');
// The chase taps follow the difficulty ramp; heat from the id card is handled in update().
// The scam ending is kept; endings route through endGame() in game.js.

const css = fs.readFileSync(path.join(__dirname, 'font', 'embed.css'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8');
const body = fs.readFileSync(path.join(__dirname, 'body.html'), 'utf8');
const game = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');
const cine = fs.readFileSync(path.join(__dirname, 'cine.js'), 'utf8');
let [gameHead, gameTail] = game.split('/*@@EXTRACTED@@*/');
if (!gameTail.includes('/*@@CINE@@*/')) throw new Error('cine marker missing');
const chars = fs.readFileSync(path.join(__dirname, 'chars.js'), 'utf8');
const tune = fs.readFileSync(path.join(__dirname, 'tune.js'), 'utf8');
gameTail = gameTail.replace('/*@@CINE@@*/', () => cine + '\n' + chars + '\n' + tune);
if (gameTail === undefined) throw new Error('marker missing in game.js');

const html = `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#000000">
<title>ขอทาน Simulator</title>
<meta name="claude:search" content="A pixel-art street survival game: you play a disgraced ex-official begging on a city pavement with a stray orange cat. Wait for several passers-by to enter a golden circle, then beg once for a multiplied gift, and climb small life steps from an ID card to a rented room to going home. Thai and English, satirical fiction, pixel art shot like a film: letterbox, film grain, street lamps, rain reflections, radio calls with the cat and end credits.">
<style>
${css}
</style>
</head>
<body>
${body}
<script>
/* ขอทาน Simulator v14.4 — one script, no patch layers.
   Data tables and pixel art are carried over from v13.9.3; game flow is rewritten. */
${gameHead}
/* ---------- data and art carried over from v13.9.3 ---------- */
${data}
${fns}
/* ---------- v14 game flow ---------- */
${gameTail}
</script>
</body>
</html>
`;
fs.writeFileSync(OUT, html);
console.log('wrote', OUT, html.length, 'bytes');
