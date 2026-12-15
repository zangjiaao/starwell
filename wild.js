// The survey is persistent. Everything else belongs to one expedition.
const span = 6000,
  floorY = 15000,
  zoom = 0.54,
  cell = 120;
const horizons = [5000, 10000];
const districts = ["苔海古林", "雾脊峡", "沉星岩窟"];
const heirlooms = [
  ["稀有", "夜露镜", "扩大探照与测绘半径"],
  ["史诗", "逆风铃", "攀索 +2，横风减半"],
  ["传说", "第二颗心", "每次远征抵消一次致命伤"],
];
const wildLayer = (y) => (y < 5000 ? 0 : y < 10000 ? 1 : 2);
// Each rock shelf has natural breaks. No drop-through on bedrock.
const strata = [
  [550, 2210, 3820],
  [1230, 1090, 4740],
  [2040, 1730, 3890],
  [2850, 1300, 5100],
  [3690, 1800, 4060],
  [4650, 1260, 4880],
  [5480, 2680, 3650],
  [6260, 1470, 4610],
  [7130, 1940, 4000],
  [7960, 1510, 5200],
  [8880, 2010, 3960],
  [9650, 1150, 4900],
  [10500, 2380, 3610],
  [11350, 1260, 4630],
  [12200, 2110, 4040],
  [13050, 910, 4510],
  [13900, 1990, 3970],
  [floorY],
];
const stone = [],
  shelves = [];
for (const [y, ...gaps] of strata) {
  let left = 0;
  for (const mid of gaps) {
    stone.push([left, y, mid - 205 - left, true]);
    left = mid + 205;
  }
  stone.push([left, y, span - left, true]);
}
for (let i = 1; i < strata.length; i++) {
  const [y, a, b] = strata[i - 1];
  const h = Math.round((y + strata[i][0]) / 2);
  for (const x of [a, b]) shelves.push([x - 175, h, 350, false]);
  if (i % 2 === 0) shelves.push([2620, h - 75, 760, false]);
}
const ground = [...stone, ...shelves].sort((a, b) => a[1] - b[1]);
const shelters = [
  [3000, 550],
  [3000, 3690],
  [3000, 8880],
  [3000, 13900],
];
const tunnels = [
  { y: 2850, side: -1, name: "孢灯巢", color: "#9efd92" },
  { y: 7960, side: -1, name: "风葬穴", color: "#ffca7b" },
  { y: 13050, side: 1, name: "星髓洞", color: "#81e3ff" },
];
const tunnelLength = 1920;
const tunnelX = (c, d) => (c.side < 0 ? -d : span + d);
const tunnelY = (c, d) =>
  c.y + 58 * Math.sin(d * 0.005) + 32 * Math.sin(d * 0.011) + d * 0.045;
const tunnelAt = () =>
  tunnels.find(
    (c) => abs(c.y - p.y) < 395 && (c.side < 0 ? p.x < 190 : p.x > span - 190),
  );
const treasures = [
  [4110, 1230, 0],
  [5550, 6260, 1],
  [4750, 10500, 2],
  [415, 13900, 3],
  ...tunnels.map((c, i) => [tunnelX(c, 1690), tunnelY(c, 1690), i + 4]),
];
const skulls = [
  [1480, 3690],
  [4400, 8880],
  [1520, 13900],
];
function wildCamp() {
  return p.ground && shelters.some(([x, y]) => p.y === y && abs(p.x - x) < 95);
}
function startWild() {
  descend();
  const gifts = book.gifts || [];
  dive = {
    wild: true,
    shots: [],
    slow: false,
    anchor: null,
    ropes: gifts[1] ? 5 : 3,
    ink: new Set(book.survey || []),
    seen: new Set(),
    cargo: [],
    lit: new Set([550]),
    revive: !!gifts[2],
    left: 2000,
    scroll: 55,
    wind: 0,
    skip: null,
  };
  p.x = 3000;
  p.y = 550;
  foes = [];
  for (const [i, [y, a, b]] of strata.entries()) {
    if (!i || !a) continue;
    for (const x of [a - 370, b + 370, i % 2 ? 2410 : 3520]) {
      const kind = ["bulb", "kite", "moth"][wildLayer(y)];
      const cy = y - (kind === "bulb" ? 0 : 180);
      const xx =
        kind === "bulb" && [a, b].some((mid) => abs(mid - x) < 235) ? 3000 : x;
      foes.push({
        kind,
        x: xx,
        y: cy,
        ox: xx,
        oy: cy,
        hp: kind === "bulb" ? 3 : 5,
        flash: 0,
        clock: 0,
      });
    }
  }
  for (const c of tunnels) {
    for (const d of [870, 1440]) {
      const x = tunnelX(c, d),
        y = tunnelY(c, d) - 85;
      foes.push({
        kind: "moth",
        x,
        y,
        ox: x,
        oy: y,
        hp: 4,
        flash: 0,
        clock: 0,
      });
    }
  }
  dive.beasts = skulls.map(([x, y], i) => ({
    x,
    y: y - 120,
    home: y - 120,
    dir: i === 1 ? -1 : 1,
    phase: 0,
    cool: 0,
    flock: Array.from({ length: 8 }, (_, n) => ({
      x: 550 + n * 670,
      y: y - 110,
      seed: n,
      hidden: 0,
    })),
  }));
  survey();
  say("向两侧寻找断口 · 按住跳跃滑翔 · M 查看手绘地图");
}
function wildBank(win) {
  const lost = win ? 0 : Math.ceil((p.ore * wildLayer(p.y)) / 3);
  p.ore -= lost;
  book.gifts = book.gifts || [];
  for (const id of dive.cargo) book.gifts[id] = true;
  const names = dive.cargo.map((id) => heirlooms[id][1]);
  bank(win);
  if (names.length) say("永久遗物入藏 · " + names.join("、"));
}
function wildDeath() {
  if (dive.revive) {
    dive.revive = false;
    p.hp = p.hmax;
    p.hit = 155;
    say("第二颗心碎裂 · 生命恢复");
    return;
  }
  mode = "dead";
}
function wildUse(k) {
  if (k === "map") {
    mode = "chart";
    keys = {};
    return true;
  }
  if (k === "use" || k === "start") {
    if (wildCamp()) openPanel(5);
    else if (p.y === floorY && abs(p.x - 3000) < 120) wildBank(true);
    else say("靠近营火撤离 · 地层尽头有归航井");
    return true;
  }
  if (dive.anchor) return true;
  if (k === "down" && p.ground) {
    if (
      p.x < 0 ||
      p.x > span ||
      stone.some(([x, y, w]) => y === p.y && p.x >= x - 7 && p.x <= x + w + 7)
    )
      say("岩层无法穿透 · 沿边缘寻找断口");
    else {
      dive.skip = p.y;
      p.ground = false;
      p.v = 1;
    }
    return true;
  }
  if (k !== "hook") return false;
  if (p.x < 0 || p.x > span) {
    say("岩顶松脆 · 此处无法固定攀索");
    return true;
  }
  if (!dive.ropes) {
    say("绳索已耗尽");
    return true;
  }
  let target = null,
    score = Infinity;
  for (const [x, y, w] of ground) {
    const dy = p.y - y,
      tx = max(x + 28, min(x + w - 28, p.x)),
      d = Math.hypot(tx - p.x, dy);
    if (dy < 50 || d > 930 || d >= score || wildLayer(y) !== wildLayer(p.y))
      continue;
    score = d;
    target = [tx, y];
  }
  if (!target) say("附近无锚点 · 攀索不能跨层");
  else {
    dive.ropes--;
    dive.anchor = target;
    p.ground = false;
    p.dash = p.v = 0;
    dive.slow = false;
    tone(630);
  }
  return true;
}
function survey() {
  const a = Math.floor(p.x / cell) + 16,
    b = Math.floor(p.y / cell),
    key = b * 82 + a;
  if (dive.last === key) return;
  dive.last = key;
  const r = book.gifts?.[0] ? 8 : 6;
  let dirty = false;
  for (let i = -r; i <= r; i++)
    for (let j = -r; j <= r; j++) {
      if (
        i * i + j * j > r * r ||
        a + i < 0 ||
        a + i >= 82 ||
        b + j < 0 ||
        b + j > 125
      )
        continue;
      const n = (b + j) * 82 + a + i;
      if (!dive.ink.has(n)) {
        dive.ink.add(n);
        dirty = true;
      }
    }
  if (dirty) {
    book.survey = [...dive.ink];
    save();
  }
}
function wildMove() {
  const before = wildLayer(p.y);
  if (dive.anchor) {
    moveDive();
    return;
  }
  const shaft = tunnelAt(),
    entered = p.x < 0 || p.x > span;
  const minX = shaft?.side === -1 ? -tunnelLength : 25,
    maxX = shaft?.side === 1 ? span + tunnelLength : span - 25;
  walk(maxX, minX);
  dive.slow = held("jump") && p.v > 0;
  if (dive.slow) p.v = min(4, p.v);
  dive.wind =
    before === 1 && p.x > 990 && p.x < span - 990
      ? sin(0.022 * t) * 3.5 * (book.gifts?.[1] ? 0.5 : 1)
      : 0;
  if (!p.ground) p.x = max(minX, min(maxX, p.x + dive.wind));
  const speed = p.v;
  if (shaft && (p.x < 0 || p.x > span || entered)) {
    const d = max(0, -p.x, p.x - span),
      y = tunnelY(shaft, d);
    if (!entered && p.y > y + 9) {
      p.x = shaft.side < 0 ? 25 : span - 25;
      fallOn(ground);
    } else {
      p.y += p.v += 0.65;
      p.y = max(shaft.y - 320, p.y);
      p.ground = p.y >= y - 6 && p.v >= 0;
      if (p.ground) {
        p.y = y;
        p.air = p.v = 0;
      }
    }
  } else fallOn(ground.filter((l) => l[1] !== dive.skip));
  dive.skip = null;
  // A downdraft prevents a double jump or mid-air hook from reversing a crossing.
  if (before > 0 && p.y < horizons[before - 1]) {
    p.y = horizons[before - 1];
    p.v = 0;
  }
  if (p.ground) {
    dive.slow = false;
    if (speed > 26) {
      hurt();
      say("重落受伤 · 下坠时按住跳跃");
    }
  }
  if (before !== wildLayer(p.y)) {
    say("进入" + districts[wildLayer(p.y)] + " · 上层已无法返回");
    tone(112, 0.7);
  }
}
function shadeAt(x, y) {
  return (
    x < 780 ||
    x > span - 780 ||
    (abs(x - 3000) < 180 && shelters.some((a) => abs(a[1] - y) < 120))
  );
}
function wildlife() {
  dive.warning = "";
  for (const b of dive.beasts) {
    if (abs(p.y - b.home) > 1350) continue;
    const near = Math.hypot(p.x - b.x, p.y - 50 - b.y);
    for (const f of b.flock) {
      if (f.hidden > 0) {
        f.hidden--;
        continue;
      }
      const d = abs(b.x - f.x);
      f.x +=
        d < 470 ? Math.sign(f.x - b.x) * 2.7 : sin(t * 0.022 + f.seed) * 1.2;
      f.x = max(170, min(span - 170, f.x));
      f.y = b.home + 47 * sin(t * 0.054 + f.seed * 2) + (d < 470 ? -75 : 0);
    }
    if (b.cool) b.cool--;
    if (b.phase === 0) {
      b.x += b.dir * 3.65;
      if (b.x > span - 850) b.dir = -1;
      else if (b.x < 850) b.dir = 1;
      b.y += (b.home + 47 * sin(t * 0.04) - b.y) * 0.08;
      const prey = b.flock.find(
        (f) => !f.hidden && abs(f.x - b.x) < 365 && f.x > 800 && f.x < 5200,
      );
      const hunt = near < 620 && !shadeAt(p.x, p.y) && abs(p.y - b.home) < 350;
      if (!b.cool && (hunt || prey)) {
        b.phase = 1;
        b.target = hunt ? { x: p.x, y: p.y - 45 } : prey;
        b.dir = Math.sign(b.target.x - b.x) || 1;
        if (hunt) tone(71, 0.75);
      }
    } else {
      b.phase++;
      if (b.phase > 53 && b.phase < 86) {
        b.x += (b.target.x - b.x) * 0.18;
        b.y += (b.target.y - b.y) * 0.18;
        if (b.phase === 85 && b.target.seed !== undefined)
          b.target.hidden = 680;
      }
      if (b.phase >= 110) {
        b.phase = 0;
        b.cool = 170;
        b.dir = b.x < 3000 ? 1 : -1;
      }
    }
    if (near < 1120)
      dive.warning = shadeAt(p.x, p.y)
        ? "藏身处 · 等它离开"
        : "白冠吞兽无法击败 · 躲进边洞或营火光圈";
    if (
      b.phase > 53 &&
      b.phase < 96 &&
      near < 146 &&
      !shadeAt(p.x, p.y) &&
      !p.hit &&
      !p.dash
    ) {
      p.hp = max(0, p.hp - 5);
      p.hit = 115;
      tone(54, 0.8);
      burst(p.x, p.y, gold);
      if (!p.hp) wildDeath();
    }
  }
}
function wildStep() {
  wildMove();
  if (mode === "dead") return;
  survey();
  if (wildCamp() && !dive.lit.has(p.y)) {
    dive.lit.add(p.y);
    p.hp = p.hmax;
    say("营火回满生命 · 可交付星矿撤离");
  }
  for (const [x, y, id] of treasures) {
    if (abs(x - p.x) > 53 || abs(y - p.y) > 62 || dive.seen.has(id)) continue;
    dive.seen.add(id);
    tone(927, 0.6);
    burst(x, y - 40, gold);
    if (id < 4) {
      p.items[id] = true;
      if (id === 2) p.hp = p.hmax = 8;
      say(relics[id]);
    } else {
      const gift = heirlooms[id - 4];
      dive.cargo.push(id - 4);
      p.ore += id - 1;
      say(gift[0] + " · " + gift[1] + " · 带回风铃镇后永久生效");
    }
  }
  attack();
  updateFoes();
  if (mode === "dead") return;
  wildlife();
  advanceParticles();
  dive.left +=
    (max(-tunnelLength, min(span + tunnelLength - 2000, p.x - 1000)) -
      dive.left) *
    0.15;
  dive.scroll += (max(0, min(floorY - 735, p.y - 460)) - dive.scroll) * 0.18;
}
function wildTerrain([x, y, w, hard]) {
  const z = wildLayer(y),
    a = x + max(0, Math.floor((dive.left - x) / 50) * 50),
    end = min(x + w, dive.left + 2050);
  if (end <= a) return;
  const stoneColors = [
    ["#122e30", "#335246", "#426841", "#b7cd56"],
    ["#253349", "#45546a", "#717f8c", "#ffe5b0"],
    ["#0c1b37", "#163659", "#1c6380", "#72eee0"],
  ][z];
  const [dark, under, rim, tip] = stoneColors;
  if (!hard) {
    line(a, y + 12, end, y + 12, dark, 21);
    for (let j = a; j < end; j += 25) line(j, y + 2, j + 3, y + 20, under, 18);
    line(a, y, end, y, gold, 4);
    return;
  }
  box(a, y, end - a, 53, dark);
  for (let j = a; j < end; j += 50) {
    const h = 65 + abs(sin(j * 0.786 + y)) * 83;
    const e = min(j + 50, end);
    shape(
      [
        [j, y + 20],
        [e, y + 20],
        [e - 14, y + h * 0.68],
        [j + 9, y + h],
      ],
      dark,
    );
    shape(
      [
        [j, y + 8],
        [e, y + 8],
        [e - 7, y + h * 0.43],
        [j + 8, y + h * 0.66],
      ],
      under,
    );
    shape(
      [
        [j, y + 2],
        [e, y + 2],
        [e, y + 18],
        [j + 3, y + 32],
      ],
      rim,
    );
    if (!z) {
      line(j, y + 43, j + sin(t * 0.03 + j) * 9, y + h + 70, under, 4);
      for (let k = 0; k < 10; k++) {
        const tx = j + 5 * k;
        oval(tx, y + 3 + sin(k * 12 + j) * 6, 12, 9, k % 2 ? under : rim);
        oval(j + sin(k * 8) * 7, y + 45 + k * 13, 6, 11, rim, sin(k));
        if (k % 3 === 0)
          line(
            tx,
            y,
            tx + sin(t * 0.04 + j) * 7,
            y - 13 - 9 * sin(k * 47 + j),
            tip,
            3,
          );
      }
    } else if (z === 2 && sin(j + y) > 0.45) {
      shape(
        [
          [j, y],
          [j + 10, y - 23 - h / 5],
          [j + 28, y],
        ],
        rim,
      );
      glow(j + 11, y - 17, 30, "#6ffadd85");
    }
  }
  line(a, y, end, y, tip, 4);
}
function elder(b) {
  for (const f of b.flock)
    if (!f.hidden) {
      glow(f.x, f.y, 42, "#c5ffd66e");
      oval(f.x, f.y, 18, 9, mint);
      oval(f.x - 5, f.y - 10, 12, 5, cream, sin(t * 0.25));
      oval(f.x + 10, f.y - 1, 3, 3, ink);
    }
  if (b.phase && b.phase < 54) {
    const a = b.target;
    oval(a.x, a.y, 117, 85, "#f9392844");
    line(b.x, b.y, a.x, a.y, "#ff8165", 5);
  }
  g.save();
  g.translate(b.x, b.y);
  g.scale(b.dir, 1);
  for (let i = 15; i >= 0; i--) {
    const v = i / 15,
      x = -i * 39,
      y = sin(t * 0.06 - i * 0.43) * i * 6;
    const r = 108 * (1 - v * 0.87);
    shape(
      [
        [x - r, y],
        [x - r * 1.4, y - r * 1.56],
        [x + r * 0.5, y - r * 0.66],
      ],
      "#c3d4c2",
    );
    oval(x, y, r * 1.25, r, "#062437");
    oval(x, y + 15, r * 1.06, r * 0.72, "#194960");
    oval(x + 12, y - r * 0.49, r * 0.96, r * 0.38, "#356372", -0.25);
  }
  shape(
    [
      [-110, 40],
      [-370, 211],
      [-225, 43],
    ],
    "#0d3448",
  );
  shape(
    [
      [-125, -72],
      [-232, -209],
      [-34, -112],
      [14, -159],
      [96, -58],
      [142, -12],
      [40, 9],
    ],
    "#f3e7bc",
  );
  shape(
    [
      [-140, -97],
      [-62, -74],
      [112, -29],
      [65, -68],
    ],
    "#b69568",
  );
  const jaw = b.phase ? 37 : 5;
  shape(
    [
      [0, 27],
      [130, -jaw],
      [124, 48 + jaw],
      [25, 62],
    ],
    "#071320",
  );
  for (let j = 0; j < 6; j++) {
    const x = 16 + j * 18,
      a = 25 - x * 0.2 - jaw * 0.54;
    shape(
      [
        [x, a],
        [x + 15, a - 5],
        [x + 9, a + 23],
      ],
      cream,
    );
  }
  glow(26, -28, 56, "#ff7439");
  oval(26, -28, 15, 10, gold);
  oval(29, -28, 3, 10, ink);
  g.restore();
}
function known(x, y) {
  return dive.ink.has(Math.floor(y / cell) * 82 + Math.floor(x / cell) + 16);
}
function drawWild() {
  const { left, scroll } = dive;
  box(0, 0, 1080, 600, ink);
  if (depthsArt.naturalWidth)
    g.drawImage(
      depthsArt,
      -max(0, min(4000, left)) * 0.09,
      -scroll * 0.159,
      1500,
      3000,
    );
  g.save();
  g.scale(zoom, zoom);
  g.translate(-left, -scroll);
  // Cavern mouths make safe, dark side passages under the rock shelves.
  for (const dir of [-1, 1]) {
    g.save();
    g.translate(dir === 1 ? 0 : span, 0);
    g.scale(dir, 1);
    const grad = g.createLinearGradient(0, 0, 1000, 0);
    grad.addColorStop(0, "#020d1c");
    grad.addColorStop(0.62, "#091e30ec");
    grad.addColorStop(1, "transparent");
    box(0, scroll, 1000, 1120, grad);
    for (const [y] of strata)
      if (y > scroll - 500 && y < scroll + 1200) {
        for (let i = 0; i < 18; i++) {
          const x = i * 44;
          shape(
            [
              [x, y + 25],
              [x + 72, y + 36],
              [x + 14, y + 110 + (18 - i) * 19 * abs(sin(i * y))],
            ],
            "#112b3b",
          );
          glow(x, y - 45, 38, "#8bffd85e");
        }
      }
    g.restore();
  }
  for (const side of [-1, 1])
    box(side < 0 ? -2000 : span, scroll, 2000, 1150, "#04101b");
  for (const c of tunnels) if (abs(c.y - scroll - 500) < 1050) drawTunnel(c);
  for (const l of ground)
    if (l[1] >= scroll - 260 && l[1] < scroll + 1150) wildTerrain(l);
  for (const [y, ...holes] of strata) {
    if (y < scroll - 500 || y > scroll + 1250) continue;
    for (const x of holes) {
      for (let i = 0; i < 11; i++) {
        const j = x + sin(i * 89) * 145,
          v = y + ((t * (1 + (i % 3)) + i * 51) % 340);
        line(j, v, j + sin(t * 0.05) * 7, v + 23, "#fffdcaad", 3);
      }
      if (y === 4650 || y === 9650) tag("↓  单向深井", x, y - 60, 180);
    }
  }
  for (const [x, y] of shelters) {
    if (abs(y - scroll - 550) > 715) continue;
    oval(x, y - 3, 174, 19, "#f3c26245");
    glow(x, y - 54, 185, "#ffb03a");
    for (let i = -2; i < 3; i++)
      oval(
        x + 9 * i,
        y - 22,
        14,
        29 + sin(t * 0.14 + i) * 16,
        i % 2 ? gold : "#ff702e",
      );
    line(x - 70, y, x - 70, y - 139, ink, 8);
    shape(
      [
        [x - 70, y - 135],
        [x - 6, y - 114],
        [x - 70, y - 83],
      ],
      "#ee7434",
    );
  }
  if (scroll > 13700) {
    oval(3000, floorY - 88, 71, 109, ink);
    oval(3000, floorY - 88, 56, 95, mint);
    tag("归航井", 3000, floorY - 225, 144);
  }
  for (const [x, y, id] of treasures) {
    if (dive.seen.has(id) || Math.hypot(x - p.x, y - p.y) > 650) continue;
    const col = id < 4 ? mint : gold;
    glow(x, y - 50, 110, col);
    shape(
      [
        [x - 25, y - 45],
        [x, y - 85],
        [x + 25, y - 45],
        [x, y - 9],
      ],
      cream,
    );
    oval(x, y - 45, 11, 18, ink);
  }
  for (const m of foes)
    if (abs(m.x - left - 1000) < 1150 && abs(m.y - scroll - 550) < 730)
      drawPredator(m);
  for (const b of dive.beasts) if (abs(b.y - scroll - 540) < 950) elder(b);
  for (const s of dive.shots) {
    glow(s.x, s.y, 48, "#ff542d");
    oval(s.x, s.y, 14, 14, gold);
  }
  if (dive.anchor) line(p.x, p.y - 40, ...dive.anchor, gold, 5);
  if (dive.slow) {
    for (const dir of [-1, 1])
      line(p.x, p.y - 30, p.x + 75 * dir, p.y - 94, cream, 3);
    shape(
      [
        [p.x - 90, p.y - 91],
        [p.x, p.y - 133],
        [p.x + 90, p.y - 91],
        [p.x, p.y - 105],
      ],
      "#ff9e40",
    );
  }
  glow(p.x, p.y - 40, 105, "#ffe8ae6e");
  hero();
  for (const b of bits) oval(b.x, b.y, b.life / 7, b.life / 7, b.col);
  g.restore();
  const x = (p.x - left) * zoom,
    y = (p.y - scroll) * zoom;
  const r =
    (book.gifts?.[0] ? 510 : 398) * (p.x < 780 || p.x > 5220 ? 0.72 : 1);
  const fog = g.createRadialGradient(x, y, r * 0.39, x, y, r * 1.4);
  fog.addColorStop(0, "transparent");
  fog.addColorStop(0.64, "#05142650");
  fog.addColorStop(1, "#02101bf7");
  box(0, 0, 1080, 600, fog);
}
function wildInfo() {
  const z = wildLayer(p.y);
  tag(
    max(0, Math.round((p.y - 550) / 4)) +
      " m    ·    攀索 " +
      dive.ropes +
      "    ·    M 地图",
    540,
    51,
    345,
  );
  const s =
    p.y === floorY
      ? "前往中央归航井 · 按 E 带回所有收获"
      : dive.warning ||
        (ttl > 0
          ? notice
          : tunnelAt()
            ? tunnelAt().name + " · 小心惊动岩蛾"
            : wildCamp()
              ? "营火 · 按 E 撤离，继续下潜有失去本次收获的风险"
              : p.y === 4650 || p.y === 9650
                ? "单向深井 · 跨层后不可回头"
                : z === 1
                  ? "峡谷横风 " +
                    (dive.wind > 0 ? "→" : "←") +
                    " · 两侧岩洞可以避风"
                  : shadeAt(p.x, p.y)
                    ? "暗处 · 白冠吞兽不会追进这里"
                    : "");
  if (s) tag(s, 540, 100, 502);
}
function drawChart() {
  box(0, 0, 1080, 600, "#04131df8");
  label("探 险 手 记", 246, 133, 29, gold);
  label("走过的路会留在手记里", 246, 190, 17);
  label("金点  营火      绿点  当前位置", 246, 231, 16, mint);
  label("暗区尚未探明", 246, 269, 16);
  label("M 或点击返回", 246, 461, 17, gold);
  const scale = 0.036;
  g.save();
  g.translate(432, 30);
  g.scale(scale, scale);
  box(-1920, 0, span + 3840, floorY + 120, "#0a2431");
  for (const n of dive.ink)
    box(
      ((n % 82) - 16) * cell,
      Math.floor(n / 82) * cell,
      cell + 2,
      cell + 2,
      "#336064",
    );
  for (const [x, y, w, hard] of ground)
    for (let j = x; j < x + w; j += 50)
      if (known(j, y)) box(j, y, 55, hard ? 60 : 26, cream);
  for (const c of tunnels)
    for (let d = 0; d < tunnelLength; d += 40) {
      const x = tunnelX(c, d),
        y = tunnelY(c, d);
      if (known(x, y)) box(x, y, 50, 65, c.color);
    }
  for (const [x, y] of shelters) if (known(x, y)) oval(x, y, 120, 120, gold);
  oval(p.x, p.y, 135, 135, mint);
  g.restore();
  label("本次携带", 857, 135, 24, gold);
  const list = [...dive.seen].map((i) =>
    i < 4 ? relics[i].split(" ")[0] : heirlooms[i - 4][1],
  );
  if (!list.length) list.push("暂无遗物");
  list.forEach((s, i) => label(s, 857, 182 + i * 33, 17));
  label("阵亡会失去本次全部收获", 857, 473, 16, "#ffb393");
}
function drawTunnel(c) {
  g.save();
  g.translate(tunnelX(c, 0), c.y);
  g.scale(c.side, 1);
  const rock = "#142a36";
  box(0, -435, tunnelLength + 25, 705, rock, 110);
  if (depthsArt.naturalWidth) {
    g.save();
    g.globalAlpha = 0.51;
    g.drawImage(
      depthsArt,
      0,
      depthsArt.naturalHeight * 0.71,
      depthsArt.naturalWidth,
      depthsArt.naturalHeight * 0.29,
      0,
      -430,
      1960,
      760,
    );
    g.restore();
  }
  for (let k = 0; k < 100; k++) {
    const x = k * 19;
    oval(x, -120 + sin(k * 8 + t * 0.018) * 184, 2 + sin(k), 2, c.color);
  }
  for (let j = 0; j < tunnelLength; j += 32) {
    const h = tunnelY(c, j) - c.y;
    const next = tunnelY(c, j + 32) - c.y;
    const height = 300 + abs(sin(j * 16)) * 115;
    shape(
      [
        [j, -436],
        [j + 67, -426],
        [j + 20, -height + 75],
      ],
      "#081924",
    );
    shape(
      [
        [j, h],
        [j + 32, next],
        [j + 32, 570],
        [j, 570],
      ],
      "#07141e",
    );
    shape(
      [
        [j, h],
        [j + 32, next],
        [j + 28, next + 70 + abs(sin(j)) * 125],
        [j - 9, h + 90],
      ],
      "#19354a",
    );
    shape(
      [
        [j, h],
        [j + 32, next],
        [j + 19, next + 40],
        [j - 6, h + 34],
      ],
      "#305260",
    );
    line(j, h, j + 32, next, c.color, 3);
    if (c.side > 0 && sin(j) > 0.24) {
      shape(
        [
          [j, h],
          [j + 14, h - 80 + 42 * sin(j * 5)],
          [j + 26, h],
        ],
        "#3aa5bb",
      );
      line(j, h, j + 14, h - 80 + 42 * sin(j * 5), mint, 3);
      glow(j, h - 40, 70, "#34cfff60");
    } else if (sin(j) > 0.5) {
      const y = h - 16 - 55 * abs(sin(j * 0.17));
      line(j, h, j + 8, y, "#44838b", 6);
      glow(j + 8, y, 65, c.color + "4d");
      oval(j + 8, y, 17, 8, c.color);
    }
    if (j % 128 === 0) glow(j, -245, 130, c.color + "21");
  }
  g.restore();
  tag(c.name, tunnelX(c, -95), c.y - 115, 156);
}
