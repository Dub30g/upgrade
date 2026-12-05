// =====================================================================
//  GEFELICITEERD PAPA!!  -  versie 2 (golven, builds, baasgevechten)
//
//  Je staat stil in het midden en tikt (of houdt ingedrukt) om te schieten.
//  1. Instellingen & vijanden     5. Upgrades
//  2. Spelstatus                  6. Menu's
//  3. Golven (de "director")      7. Spelen, HUD & eindschermen
//  4. Vijanden & kogels           8. Invoer (tikken / toetsen)
// =====================================================================

// ---------------------------------------------------------------------
// 1. INSTELLINGEN & VIJANDEN
// ---------------------------------------------------------------------
const START_CRYSTALS = 0;
const WAVES_TO_WIN = 15;     // na deze golf (met baas) heb je gewonnen
const MAX_BULLETS = 7;       // meer kogels = bredere waaier, nooit een volle ring
const FAN = 0.13;            // hoek tussen kogels in de waaier (radialen)
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const RED = [255, 0, 0], YELLOW = [255, 255, 0], GREEN = [0, 255, 0];

// d = doorsnede, speed = schermbreedtes per seconde, cost = "punten" voor de golf-director,
// drop = [1-op-N kans, max kristallen], from = vanaf welke golf hij meedoet
const TYPES = {
  orange: { name: "Enemy 1 (orange)",    color: [255, 165, 0],  d: 50,  hp: 100, dmg: 60, speed: 0.0750, cost: 2, points: 300,   drop: [3, 3],  from: 1 },
  pink:   { name: "Enemy 2 (pink)",      color: [255, 0, 165],  d: 30,  hp: 20,  dmg: 30, speed: 0.1875, cost: 1, points: 100,   drop: [3, 2],  from: 1 },
  purple: { name: "Enemy 4 (spitter)",   color: [153, 50, 204], d: 40,  hp: 60,  dmg: 30, speed: 0.1125, cost: 3, points: 200,   drop: [2, 2],  from: 3,
            kind: "spitter", stop: 0.30, fireEvery: 2.4 },
  blue:   { name: "Enemy 5 (blue)",      color: [0, 255, 255],  d: 60,  hp: 140, dmg: 70, speed: 0.0638, cost: 3, points: 400,   drop: [2, 3],  from: 4 },
  dkblue: { name: "Enemy 6 (splitter)",  color: [51, 51, 255],  d: 70,  hp: 180, dmg: 80, speed: 0.0713, cost: 4, points: 500,   drop: [2, 4],  from: 6,
            kind: "splitter" },
  red:    { name: "Enemy 3 (tank)",      color: [255, 0, 0],    d: 80,  hp: 200, dmg: 90, speed: 0.0600, cost: 6, points: 600,   drop: [2, 4],  from: 8 },
  boss:   { name: "Enemy 7 (boss)",      color: [102, 0, 0],    d: 160, hp: 1500, dmg: 35, speed: 0.0375, cost: 0, points: 10000, drop: [2, 10], from: 99,
            kind: "boss", stop: 0.30, fireEvery: 2.2 },
};
const REGULAR = [TYPES.orange, TYPES.pink, TYPES.purple, TYPES.blue, TYPES.dkblue, TYPES.red];

// De nep-"Coolboard": grootte, naam, scoretekst
const COOLBOARD = [
  [30, "hobbol:", "100000 points"],
  [30, "remi:", "950000 points"],
  [22, "epic reggea dj:", "880000 points"],
  [30, "Rambo", "850000 points"],
  [18, "humble daddy hobbol", "820000 points"],
  [18, "klusjesman skank", "780000 points"],
  [22, "back-a-wall", "760000 points"],
  [30, "marijn:", "600000 points"],
  [22, "papa hobbol:", "570000 points"],
  [22, "pro opschepper:", "500000 points"],
];

// ---------------------------------------------------------------------
// 2. SPELSTATUS
// ---------------------------------------------------------------------
let S = 1;                 // schaal: alles is ontworpen voor een scherm van 800 breed
let scene = "home";        // "home" | "controls" | "score" | "game"
let phase = "banner";      // "banner" | "fight" | "cards" | "over" | "won"
let player, center;
let enemies, bullets, orbs, fx;
let wave, queue, waveClock, bannerT, cardsAfterWave, bonusText;
let bulletAmount, bulletDamage, reload, cooldown;
let critChance, rarity, shield, speedMult, dmgMult, hpMult, pierce, explodeR, crystalBonus;
let crystal, points, killedTotal, bulletsFired, playMs, upgradesBought, shake, holding;
let offers, playerName, killedBy;
let scores = [];
let shieldImg, playerImg, clickSound, gameStartSound, playerDamagedSound, playerShootSound, playerUpgradeSound;

function preload() {
  shieldImg = loadImage("shield.png");
  playerImg = loadImage("Basepicture.png");
  clickSound = loadSound("mouse-click.mp3");
  gameStartSound = loadSound("game-start.mp3");
  playerDamagedSound = loadSound("player-damaged.mp3");
  playerShootSound = loadSound("player-shoot.mp3");
  playerUpgradeSound = loadSound("player-upgrade.mp3");
}

function setup() {
  createCanvas(min(window.innerWidth, window.innerHeight), window.innerHeight);
  textFont("Calibri");
  S = width / 800;
  center = createVector(width / 2, height / 2);
  loadScores();
  newGame();
}

function draw() {
  if (scene === "home") homeScreen();
  if (scene === "controls") controlsScreen();
  if (scene === "score") scoreScreen();
  if (scene === "game") gameScreen();
}

function newGame() {
  player = { x: width / 2, y: height / 2, d: 100 * S, hp: 300, maxHp: 300 };
  enemies = []; bullets = []; orbs = []; fx = [];
  bulletAmount = 1; bulletDamage = 40; reload = 300; cooldown = 0;
  critChance = 0; rarity = 0; shield = 0; speedMult = 1; dmgMult = 1; hpMult = 1;
  pierce = 0; explodeR = 0; crystalBonus = 0;
  crystal = START_CRYSTALS; points = 0; killedTotal = 0; bulletsFired = 0; playMs = 0;
  upgradesBought = 0; shake = 0; holding = false;
  offers = null; cardsAfterWave = false; bonusText = "";
  playerName = ""; killedBy = "";
  startWave(1);
}

function loadScores() {
  try { scores = JSON.parse(localStorage.getItem("papaScores") || "[]"); } catch (e) { scores = []; }
}

// ---------------------------------------------------------------------
// 3. GOLVEN (de "director")
// Elke golf krijgt een budget. Daarmee kiest de director een hoofdvijand die als
// groep uit één richting komt, aangevuld met losse vijanden uit alle kanten.
// Elke 5e golf is een baasgevecht. Na elke golf krijg je een gratis upgrade.
// ---------------------------------------------------------------------
function startWave(n) {
  wave = n;
  queue = buildWave(n);
  waveClock = 0;
  bannerT = 2.2;
  phase = "banner";
}

function buildWave(n) {
  const q = [];
  const isBoss = n % 5 === 0;
  const dur = 10 + n * 0.6;
  if (isBoss) q.push({ t: 1, type: TYPES.boss, side: int(random(4)), along: 0.5, hp: 1000 + (n / 5 - 1) * 600 });

  let budget = (6 + 3.5 * n) * (isBoss ? 0.5 : 1);
  const pool = REGULAR.filter((t) => t.from <= n);
  const main = random(pool), mainSide = int(random(4)), mainAlong = random(0.2, 0.8);
  const clusterT = random(0.5, dur * 0.6);
  while (budget >= 1) {
    let type = random() < 0.6 ? main : random(pool);
    if (type.cost > budget) type = TYPES.pink;
    const isMain = type === main;
    q.push({
      t: isMain ? clusterT + random(0, 4) : random(0.5, dur),
      type,
      side: isMain ? mainSide : int(random(4)),
      along: isMain ? constrain(mainAlong + random(-0.12, 0.12), 0, 1) : undefined,
    });
    budget -= type.cost;
  }
  q.sort((a, b) => a.t - b.t);
  return q;
}

function waveCleared() {
  const bonus = 3 + floor(wave / 2);
  crystal += bonus;
  points += wave * 100;
  bullets = []; fx = [];
  if (wave >= WAVES_TO_WIN) { phase = "won"; return; }
  player.hp = min(player.maxHp, player.hp + player.maxHp * 0.15);
  bonusText = "+" + bonus + " crystals";
  phase = "cards";
  cardsAfterWave = true;
  offers = rollUpgrades();
}

// ---------------------------------------------------------------------
// 4. VIJANDEN & KOGELS
// ---------------------------------------------------------------------
class Enemy {
  constructor(type, side, along, opts = {}) {
    this.t = type;
    this.d = type.d * S;
    this.maxHp = opts.hp || type.hp * (1 + 0.07 * (wave - 1)) * hpMult;
    this.hp = this.maxHp;
    this.flash = 0;
    this.bonus = !!opts.bonus;
    this.timer = random(1, type.fireEvery || 2);
    this.summon = 5;
    if (opts.pos) { this.pos = opts.pos; return; }
    const r = this.d / 2;
    const a = along === undefined ? random() : along;
    this.pos = side === 0 ? createVector(-r, a * height)
             : side === 2 ? createVector(width + r, a * height)
             : side === 1 ? createVector(a * width, -r)
             :              createVector(a * width, height + r);
  }

  update(dt) {
    const t = this.t;
    this.flash = max(0, this.flash - dt);
    const toC = p5.Vector.sub(center, this.pos);
    const dist = toC.mag();
    const holdsBack = t.stop && dist <= t.stop * width;
    if (!holdsBack) this.pos.add(toC.setMag(t.speed * width * speedMult * (1 + 0.01 * wave) * dt));

    if (holdsBack) { // schutters en de baas blijven staan en schieten
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = t.fireEvery;
        const aim = atan2(player.y - this.pos.y, player.x - this.pos.x);
        if (t.kind === "boss") [-0.25, 0, 0.25].forEach((o) => shootOrb(this.pos, aim + o, t.dmg, 18));
        else shootOrb(this.pos, aim, t.dmg, 14);
      }
      if (t.kind === "boss") {
        this.summon -= dt;
        if (this.summon <= 0) {
          this.summon = 6;
          for (let i = 0; i < 3; i++) {
            const p = this.pos.copy().add(random(-60, 60) * S, random(-60, 60) * S);
            enemies.push(new Enemy(TYPES.pink, 0, 0, { pos: p }));
          }
        }
      }
    }
  }

  show() {
    const t = this.t;
    noStroke();
    fill(this.flash > 0 ? [255, 255, 255] : t.color);
    ellipse(this.pos.x, this.pos.y, this.d);
    if (t.kind === "spitter" || t.kind === "boss") { // ring = "ik schiet"
      noFill(); stroke(255, 120); strokeWeight(2);
      ellipse(this.pos.x, this.pos.y, this.d * 0.6);
    }
    const w = max(this.d, 40 * S), h = (t.kind === "boss" ? 14 : 8) * S, y = this.pos.y - this.d / 2 - 14 * S;
    stroke(255); strokeWeight(2); noFill();
    rect(this.pos.x - w / 2, y, w, h);
    noStroke(); fill(255, 0, 0);
    rect(this.pos.x - w / 2, y, map(max(this.hp, 0), 0, this.maxHp, 0, w), h);
  }
}

function shootOrb(from, angle, dmg, size) {
  const v = 0.22 * width;
  orbs.push({ x: from.x, y: from.y, vx: cos(angle) * v, vy: sin(angle) * v, dmg, d: size * S });
}

function spawnEntry(q) {
  const opts = q.hp ? { hp: q.hp } : {};
  enemies.push(new Enemy(q.type, q.side, q.along, opts));
}

function hurtPlayer(amount, source) {
  let a = amount * dmgMult;
  if (shield > 0) { a /= 2; shield--; }
  player.hp -= a;
  playerDamagedSound.play();
  shake = 0.25;
  if (player.hp <= 0 && phase !== "over") {
    player.hp = 0;
    killedBy = source;
    phase = "over";
    offers = null;
  }
}

function addFx(x, y, r, col) { fx.push({ x, y, r: r * S, t: 0, col }); }

function killEnemy(e) {
  const t = e.t;
  killedTotal++;
  points += t.points;
  if (int(random(0, t.drop[0])) === 0) crystal += int(random(1, t.drop[1]));
  if (random(100) < crystalBonus) crystal++;
  addFx(e.pos.x, e.pos.y, e.d / S * 0.9, t.color);
  if (t.kind === "splitter") {
    for (let i = 0; i < 2; i++) {
      const p = e.pos.copy().add(random(-20, 20) * S, random(-20, 20) * S);
      enemies.push(new Enemy(TYPES.pink, 0, 0, { pos: p }));
    }
  }
}

function hitEnemy(e) {
  e.hp -= bulletDamage * (random(100) < critChance ? 2 : 1);
  e.flash = 0.08;
  if (explodeR > 0) { // explosie raakt ook vijanden in de buurt
    addFx(e.pos.x, e.pos.y, explodeR, [255, 160, 0]);
    enemies.forEach((o) => {
      if (o !== e && dist(e.pos.x, e.pos.y, o.pos.x, o.pos.y) < explodeR * S + o.d / 2) { o.hp -= bulletDamage * 0.5; o.flash = 0.08; }
    });
  }
}

function tryShoot() {
  if (cooldown > 0 || phase === "over" || phase === "won" || phase === "cards") return;
  playerShootSound.play();
  const aim = atan2(mouseY - player.y, mouseX - player.x);
  for (let i = 0; i < bulletAmount; i++) {
    bullets.push({ x: player.x, y: player.y, angle: aim + (i - (bulletAmount - 1) / 2) * FAN, pierce, hit: [] });
    bulletsFired++;
  }
  cooldown = reload / 1000;
}

// ---------------------------------------------------------------------
// 5. UPGRADES
// ---------------------------------------------------------------------
const TIERS = [
  { name: "COMMON",    color: [192, 192, 192], pct: 10, hp: 60,  dmg: 15, rarity: 50,  shields: 1, pierce: 1, blast: 40,  heal: 100 },
  { name: "UNCOMMON",  color: [127, 255, 0],   pct: 15, hp: 100, dmg: 20, rarity: 100, shields: 2, pierce: 1, blast: 55,  heal: 150 },
  { name: "RARE",      color: [0, 112, 221],   pct: 20, hp: 150, dmg: 30, rarity: 150, shields: 3, pierce: 2, blast: 70,  heal: 200 },
  { name: "EPIC",      color: [163, 53, 238],  pct: 25, hp: 200, dmg: 40, rarity: 200, shields: 4, pierce: 2, blast: 85,  heal: 250 },
  { name: "LEGENDARY", color: [255, 128, 0],   pct: 30, hp: 300, dmg: 50, rarity: 250, shields: 5, pierce: 3, blast: 100, heal: 300 },
];

const UPGRADES = [
  (t) => ({ text: `Your cannon reloads ${t.pct}% faster`,
            apply: () => (reload = max(80, reload * (1 - t.pct / 100))) }),
  (t) => ({ text: `You have ${t.hp} more health`,
            apply: () => { player.maxHp += t.hp; player.hp += t.hp; } }),
  (t) => ({ text: `You do ${t.dmg}% more damage`,
            apply: () => (bulletDamage *= 1 + t.dmg / 100) }),
  (t) => ({ text: `You have a +${t.pct}% more chance to critical hit (critical hit does +100% damage)`,
            apply: () => (critChance = min(100, critChance + t.pct)) }),
  (t) => ({ text: `Enemies do ${t.pct}% less damage`,
            apply: () => (dmgMult = max(0.3, dmgMult * (1 - t.pct / 100))) }),
  (t) => ({ text: "You are more likely to find rarer upgrades",
            apply: () => (rarity = min(975, rarity + t.rarity)) }),
  (t) => ({ text: `Enemies move ${t.pct}% slower`,
            apply: () => (speedMult = max(0.4, speedMult * (1 - t.pct / 100))) }),
  (t) => ({ text: `Enemies spawn in with ${t.pct}% less health`,
            apply: () => (hpMult = max(0.4, hpMult * (1 - t.pct / 100))) }),
  (t) => ({ text: t.shields === 1
              ? "You get a shield that blocks 50% damage the next time you get hit"
              : `You get ${t.shields} shields that block 50% damage the next time you get hit`,
            apply: () => (shield += t.shields) }),
  (t) => ({ text: `Your bullets pierce ${t.pierce} more enem${t.pierce === 1 ? "y" : "ies"}`,
            apply: () => (pierce = min(8, pierce + t.pierce)) }),
  (t) => ({ text: `Your bullets explode and hurt enemies nearby (+${t.blast / 2} radius)`,
            apply: () => (explodeR = min(200, explodeR + t.blast / 2)) }),
  (t) => ({ text: `You heal ${t.heal} health right now`,
            apply: () => (player.hp = min(player.maxHp, player.hp + t.heal)) }),
  (t) => ({ text: `${t.pct}% chance to get an extra crystal from every kill`,
            apply: () => (crystalBonus = min(90, crystalBonus + t.pct)) }),
];

function rollUpgrades() {
  const picked = [];
  return [0, 1, 2].map(() => {
    const roll = int(random(rarity, 1000));
    const tier = TIERS[[600, 800, 900, 975].filter((limit) => roll > limit).length];
    let u;
    do { u = random(UPGRADES); } while (picked.includes(u) && picked.length < UPGRADES.length);
    picked.push(u);
    return { tier, ...u(tier) };
  });
}

function upgradeScreen() {
  push();
  rectMode(CENTER);
  textAlign(CENTER, CENTER);
  noStroke();
  fill(255, 255, 0);
  textSize(width / 24);
  text(cardsAfterWave ? "WAVE " + wave + " CLEARED!  " + bonusText : "UPGRADE", width / 2, height * 0.045);
  textSize(width / 40);
  fill(255);
  text(cardsAfterWave ? "choose a free upgrade" : "choose an upgrade", width / 2, height * 0.08);
  offers.forEach((o, i) => {
    const cy = [height / 4.4, height / 2, height / 1.297][i];
    stroke(255);
    strokeWeight(2);
    fill(o.tier.color);
    rect(width / 2, cy, width * 0.8, height / 3.9);
    noStroke();
    fill(0, 150);
    textSize(width / 50);
    text(o.tier.name, width / 2, cy - height / 3.9 / 2 + 16 * S);
    fill(0);
    textSize(width / 30);
    text(o.text, width / 2, cy + 8 * S, width * 0.7);
  });
  pop();
}

function pickUpgrade() {
  const card = [
    [height / 10, height / 2.86],
    [height / 2.8, height / 1.559],
    [height / 1.55, height * 0.9],
  ].findIndex(([top, bottom]) => mouseY >= top && mouseY <= bottom);
  if (card < 0 || mouseX < width / 10 || mouseX > width * 0.9) return;
  offers[card].apply();
  playerUpgradeSound.play();
  offers = null;
  if (cardsAfterWave) { cardsAfterWave = false; startWave(wave + 1); }
}

// ---------------------------------------------------------------------
// 6. MENU'S
// ---------------------------------------------------------------------
function button(label, cx, cy, w, h, col) {
  cx *= width; cy *= height; w *= width; h *= height;
  fill(col);
  noStroke();
  textSize(width / 30);
  textAlign(CENTER);
  text(label, cx, cy);
  noFill();
  stroke(col);
  strokeWeight(2);
  ellipse(cx, cy, w, h);
  return mouseIsPressed && abs(mouseX - cx) < w / 2 && abs(mouseY - cy) < h / 2;
}

function go(next) { clickSound.play(); scene = next; }

function startGame() {
  newGame();
  gameStartSound.play();
  scene = "game";
}

function homeScreen() {
  background(0);
  strokeWeight(1);
  stroke(255, 255, 0);
  line(0, height * 0.1, width, height * 0.1);
  stroke(0, 255, 0);
  line(0, height * 0.7375, width, height * 0.7375);

  fill(RED);
  noStroke();
  textSize(width / 20);
  textAlign(CENTER);
  text("GEFELICITEERD PAPA!!", width * 0.5, height * 0.06);

  if (button("START GAME", 0.5, 0.2083375, 0.5, 0.15, RED)) startGame();
  if (button("TUTORIAL", 0.5, 0.416675, 0.5, 0.15, YELLOW)) go("controls");
  if (button("SCOREBOARD", 0.5, 0.625, 0.5, 0.15, GREEN)) go("score");
}

function controlsScreen() {
  background(0);
  rectMode(CORNER);
  fill(GREEN);
  stroke(255, 255, 0);
  strokeWeight(1);
  textAlign(LEFT);
  textSize(width / 30);
  [
    ["HEY PAP GEFELICITEERD MET JE VERJAARDAG", 0.1],
    ["IK BEN HEEL BLIJ DAT JE MIJN GAME ZO LEUK VIND", 0.175],
    ["DUS HEB IK EEN SPECIALE VERSIE VOOR JOUW GEMAAKT", 0.225],
    ["IK HOOP DAT JE EEN GOEDE VERJAARDAG HEBT", 0.35],
    ["EN SUCCES OM HOGE SCORES TE HALEN", 0.425],
  ].forEach(([msg, y]) => text(msg, 0.075 * width, y * height));

  noStroke();
  fill(255);
  textSize(width / 38);
  [
    ["TIK OP HET SCHERM OM TE SCHIETEN (INGEDRUKT HOUDEN MAG OOK)", 0.51],
    ["KRISTALLEN KOOP JE ONDERIN UPGRADES, EXTRA KOGELS OF EEN BAAS", 0.565],
    ["OVERLEEF 15 GOLVEN EN VERSLA DE LAATSTE BAAS!", 0.62],
  ].forEach(([msg, y]) => text(msg, 0.075 * width, y * height));

  noFill();
  stroke(RED);
  strokeWeight(4);
  rect(0.05 * width, 0.05 * height, 0.9 * width, 0.671 * height);

  if (button("START", 0.3, 0.81, 0.3, 0.1, RED)) startGame();
  if (button("SCOREBOARD", 0.7, 0.81, 0.3, 0.1, YELLOW)) go("score");
  if (button("HOME", 0.3, 0.94, 0.3, 0.1, GREEN)) go("home");
}

function scoreScreen() {
  background(0);
  if (button("START", 0.3, 0.81, 0.3, 0.1, RED)) startGame();
  if (button("HOME", 0.3, 0.94, 0.3, 0.1, YELLOW)) go("home");
  if (button("CONTROLS", 0.7, 0.94, 0.285, 0.1, GREEN)) go("controls");

  noStroke();
  textAlign(CENTER);
  fill(255);
  textSize(50 * S);
  text("Scoreboard", width * 0.25, height * 0.08);
  if (scores.length === 0) {
    fill(120);
    textSize(24 * S);
    text("no scores yet - go play!", width * 0.25, height * 0.2);
  }
  scores.slice(0, 10).forEach((s, i) => {
    const y = height * 0.15 + height * 0.055 * i;
    fill(255);
    textSize(26 * S);
    textAlign(LEFT);
    text(i + 1 + ".", width * 0.03, y);
    text(s.name + ":", width * 0.08, y);
    text(s.score + " points", width * 0.28, y);
  });

  textAlign(CENTER);
  fill(GREEN);
  textSize(50 * S);
  text("Coolboard", width * 0.75, height * 0.08);
  COOLBOARD.forEach(([size, name, pts], i) => {
    const y = height * 0.15 + height * 0.055 * i;
    fill([RED, YELLOW, GREEN][i % 3]);
    textAlign(LEFT);
    textSize(26 * S);
    text(i + 1 + ".", width * 0.52, y);
    textSize(size * S * 0.85);
    text(name, width * 0.57, y);
    textSize(20 * S);
    text(pts, width * 0.8, y);
  });
}

// ---------------------------------------------------------------------
// 7. SPELEN, HUD & EINDSCHERMEN
// ---------------------------------------------------------------------
function gameScreen() {
  background(0);
  if (offers) return upgradeScreen();
  if (phase === "over") return entryScreen(["GAME OVER", "Wave " + wave + " - killed by " + killedBy]);
  if (phase === "won") return entryScreen(["GEFELICITEERD PAPA!!", "JE HEBT ALLE " + WAVES_TO_WIN + " GOLVEN OVERLEEFD!", "Nog een hele fijne verjaardag!"]);
  play(min(deltaTime, 50) / 1000);
}

function play(dt) {
  playMs += dt * 1000;
  cooldown -= dt;
  if (holding && mouseY < height / 1.2) tryShoot();

  // golf-director
  if (phase === "banner") {
    bannerT -= dt;
    if (bannerT <= 0) phase = "fight";
  } else if (phase === "fight") {
    waveClock += dt;
    while (queue.length && queue[0].t <= waveClock) spawnEntry(queue.shift());
    if (!queue.length && enemies.length === 0 && orbs.length === 0) waveCleared();
  }
  if (phase === "cards" || phase === "won") return;

  // vijanden bewegen en raken de speler
  enemies.forEach((e) => e.update(dt));
  enemies = enemies.filter((e) => {
    if (e.t.stop) return true;
    if (dist(player.x, player.y, e.pos.x, e.pos.y) >= (player.d + e.d) / 2) return true;
    hurtPlayer(e.t.dmg, e.t.name);
    addFx(e.pos.x, e.pos.y, e.d / S, e.t.color);
    return false;
  });

  // vijandelijke kogels
  orbs = orbs.filter((o) => {
    o.x += o.vx * dt; o.y += o.vy * dt;
    if (dist(player.x, player.y, o.x, o.y) < (player.d + o.d) / 2) { hurtPlayer(o.dmg, "an enemy shot"); return false; }
    return o.x > -50 && o.x < width + 50 && o.y > -50 && o.y < height + 50;
  });

  // jouw kogels
  const BD = 15 * S;
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += 0.8 * width * dt * cos(b.angle);
    b.y += 0.8 * width * dt * sin(b.angle);
    let remove = b.x < -BD || b.x > width + BD || b.y < -BD || b.y > height + BD;
    if (!remove) {
      const oi = orbs.findIndex((o) => dist(b.x, b.y, o.x, o.y) < (BD + o.d) / 2);
      if (oi >= 0) { addFx(orbs[oi].x, orbs[oi].y, 20, [255, 60, 120]); orbs.splice(oi, 1); remove = true; }
      else {
        const e = enemies.find((e) => !b.hit.includes(e) && dist(b.x, b.y, e.pos.x, e.pos.y) < (BD + e.d) / 2);
        if (e) { hitEnemy(e); b.hit.push(e); if (b.pierce > 0) b.pierce--; else remove = true; }
      }
    }
    if (remove) bullets.splice(i, 1);
  }
  const dead = enemies.filter((e) => e.hp <= 0);
  enemies = enemies.filter((e) => e.hp > 0);
  dead.forEach(killEnemy);

  fx.forEach((f) => (f.t += dt));
  fx = fx.filter((f) => f.t < 0.35);

  drawWorld(dt);
  drawHUD();
  drawBanner();
}

function drawWorld(dt) {
  rectMode(CORNER);
  push();
  if (shake > 0) { translate(random(-1, 1) * shake * 30 * S, random(-1, 1) * shake * 30 * S); shake = max(0, shake - dt); }

  fx.forEach((f) => {
    const k = f.t / 0.35;
    noFill();
    stroke(f.col[0], f.col[1], f.col[2], 255 * (1 - k));
    strokeWeight(3);
    ellipse(f.x, f.y, f.r * (0.4 + k * 1.2));
  });
  enemies.forEach((e) => e.show());
  orbs.forEach((o) => { noStroke(); fill(255, 60, 120); ellipse(o.x, o.y, o.d); fill(255, 200, 220); ellipse(o.x, o.y, o.d * 0.4); });

  bullets.forEach((b) => { fill(255, 0, 0); stroke(128, 128, 0); strokeWeight(2); ellipse(b.x, b.y, 15 * S); });

  // de speler: bruine ring met de foto, plus een herlaadring
  noFill();
  strokeWeight(2);
  stroke(138, 102, 66);
  ellipse(player.x, player.y, player.d);
  if (cooldown > 0) {
    stroke(255, 255, 255, 110);
    strokeWeight(3);
    arc(player.x, player.y, player.d + 14 * S, player.d + 14 * S, -HALF_PI, -HALF_PI + TWO_PI * (1 - cooldown / (reload / 1000)));
  }
  noStroke();
  imageMode(CENTER);
  image(playerImg, player.x, player.y, player.d * 0.65, player.d * 0.65);
  pop();
}

function shopBox(cost, boxX, size, lines) {
  const c = cost !== null && crystal >= cost ? [255, 20, 0] : [90, 90, 90];
  noFill();
  stroke(c);
  strokeWeight(3);
  rect(boxX, height / 1.2, width / 3, height / 3);
  noStroke();
  fill(c);
  textSize(size);
  lines.forEach(([s, x, y]) => text(s, x, y));
}

function bulletCost() { return bulletAmount >= MAX_BULLETS ? null : 20 + 15 * (bulletAmount - 1); }
function upgradeCost() { return 10 + 5 * upgradesBought; }

function drawHUD() {
  noStroke();
  textSize(width / 25);
  textAlign(CENTER, BASELINE);
  fill(255, 255, 0);
  text("points: " + int(points), width / 2, 40 * S);
  textSize(width / 40);
  fill(255);
  text("wave " + wave + " / " + WAVES_TO_WIN, width / 2, 68 * S);

  textSize(width / 25);
  textAlign(LEFT);
  fill(255, 0, 0);
  text("crystals: " + int(crystal), 10, 40 * S);
  fill(0, 255, 0);
  text("health: " + int(player.hp), width / 1.2698, 40 * S);
  const bw = width * 0.22, bx = width / 1.2698, by = 50 * S;
  noFill(); stroke(255); strokeWeight(2);
  rect(bx, by, bw, 10 * S);
  noStroke(); fill(0, 255, 0);
  rect(bx, by, map(player.hp, 0, player.maxHp, 0, bw), 10 * S);

  if (shield >= 1) {
    imageMode(CENTER);
    image(shieldImg, width - 150 * S, 110 * S, 50 * S, 50 * S);
    fill(0, 255, 0);
    textSize(width / 25);
    text("x " + shield, width - 90 * S, 125 * S);
  }

  const bc = bulletCost();
  shopBox(upgradeCost(), -3, width / 25, [
    ["Upgrade", width / 12, height / 1.1],
    ["(" + upgradeCost() + " crystals)", width / 24, height / 1.03],
  ]);
  shopBox(30, width / 3, width / 30, [
    ["boss enemie", width / 2.4, height / 1.13],
    ["Contains 10000 points\n         (30 crystals)", width / 2.9, height / 1.08],
  ]);
  shopBox(bc, width - width / 3 + 3, width / 25, [
    ["extra bullet", width / 1.35, height / 1.1],
    [bc === null ? "(MAX)" : "(" + bc + " crystals)", width / 1.37, height / 1.03],
  ]);
}

function drawBanner() {
  if (phase !== "banner") return;
  const a = constrain(bannerT / 0.6, 0, 1) * 255;
  textAlign(CENTER, CENTER);
  noStroke();
  fill(255, 255, 0, a);
  textSize(width / 8);
  text("WAVE " + wave, width / 2, height * 0.3);
  if (wave % 5 === 0) {
    fill(255, 0, 0, a);
    textSize(width / 14);
    text(wave === WAVES_TO_WIN ? "FINAL BOSS!" : "BOSS WAVE!", width / 2, height * 0.3 + width / 8);
  }
  textAlign(LEFT, BASELINE);
}

// --- eindschermen (game over / gewonnen): naam invullen en bewaren ---
function keyRect(i) {
  const cols = 13, cw = (width * 0.9) / cols;
  return { x: width * 0.05 + (i % cols) * cw, y: height * 0.2 + floor(i / cols) * cw * 1.2, w: cw, h: cw * 1.1 };
}

function finalScore() { return points + crystal * 40; }

function entryScreen(lines) {
  rectMode(CORNER);
  background(0);
  noStroke();
  fill(255);
  textAlign(CENTER, BASELINE);
  textSize(width / 20);
  text("Name: " + playerName + (frameCount % 60 < 30 ? "_" : ""), width / 2, height * 0.1);

  // toetsenbord op het scherm (typen met je toetsenbord kan ook)
  textSize(width / 28);
  for (let i = 0; i <= ALPHABET.length; i++) {
    const k = keyRect(i);
    stroke(0, 255, 255); strokeWeight(1); noFill();
    rect(k.x, k.y, k.w, k.h);
    noStroke(); fill(255);
    text(i < ALPHABET.length ? ALPHABET[i] : "<", k.x + k.w / 2, k.y + k.h * 0.72);
  }

  textSize(width / 16);
  fill(lines.length === 3 ? [0, 255, 0] : [255, 0, 0]);
  text(lines[0], width / 2, height * 0.5);
  fill(255);
  textSize(width / 30);
  lines.slice(1).forEach((l, i) => text(l, width / 2, height * 0.5 + (i + 1) * width / 22));
  const y0 = height * 0.5 + (lines.length) * width / 22;
  text("Score: " + points, width / 2, y0);
  text("Crystals: " + crystal + "  (x40 = " + crystal * 40 + ")", width / 2, y0 + width / 22);
  fill(255, 255, 0);
  textSize(width / 20);
  text("TOTAL: " + finalScore(), width / 2, y0 + width / 11);

  button("ENTER", 0.5, 0.9, 0.4, 0.1, GREEN);
}

function submitScore() {
  scores.push({ name: playerName || "John Doe", score: finalScore(), wave });
  scores.sort((a, b) => b.score - a.score);
  scores = scores.slice(0, 10);
  try { localStorage.setItem("papaScores", JSON.stringify(scores)); } catch (e) {}
  go("score");
}

// ---------------------------------------------------------------------
// 8. INVOER  (p5 roept touchStarted aan bij elke tik / muisklik)
// ---------------------------------------------------------------------
function touchStarted() {
  userStartAudio(); // zodat de browser geluid toestaat na de eerste klik
  if (scene !== "game") return;
  if (offers) return pickUpgrade();

  if (phase === "over" || phase === "won") {
    if (abs(mouseX - width / 2) < width * 0.2 && abs(mouseY - height * 0.9) < height * 0.05) return submitScore();
    for (let i = 0; i <= ALPHABET.length; i++) {
      const k = keyRect(i);
      if (mouseX >= k.x && mouseX <= k.x + k.w && mouseY >= k.y && mouseY <= k.y + k.h) {
        if (i === ALPHABET.length) playerName = playerName.slice(0, -1);
        else if (playerName.length < 10) playerName += ALPHABET[i];
        return;
      }
    }
    return;
  }

  // de drie winkelvakken onderin
  if (mouseY >= height / 1.2) {
    if (mouseX < width / 3) {
      if (crystal >= upgradeCost()) { crystal -= upgradeCost(); upgradesBought++; cardsAfterWave = false; offers = rollUpgrades(); }
    } else if (mouseX < (width * 2) / 3) {
      if (crystal >= 30 && phase !== "cards") {
        crystal -= 30;
        enemies.push(new Enemy(TYPES.boss, int(random(4)), 0.5, { hp: 800, bonus: true }));
      }
    } else if (bulletCost() !== null && crystal >= bulletCost()) {
      crystal -= bulletCost();
      bulletAmount++;
    }
    return;
  }

  holding = true;
  tryShoot();
}

function touchEnded() { holding = false; }

function keyPressed() {
  if (scene !== "game" || offers || (phase !== "over" && phase !== "won")) return;
  if (keyCode === ENTER) return submitScore();
  if (keyCode === BACKSPACE) { playerName = playerName.slice(0, -1); return false; }
  if (/^[a-zA-Z]$/.test(key) && playerName.length < 10) playerName += key.toUpperCase();
}
