const depthsArt = new Image();
depthsArt.src = "depths.png";
let dive = null;
// Coordinates are in world space. The two shafts meet above and below the ridge.
const ledges = [
  [315, 260, 450],
  [0, 435, 368],
  [750, 475, 330],
  [287, 630, 444],
  [0, 845, 385],
  [696, 885, 384],
  [263, 1080, 575],
  [0, 1220, 325],
  [770, 1220, 310],
  [192, 1450, 288],
  [625, 1460, 205],
  [0, 1670, 265],
  [835, 1690, 245],
  [172, 1890, 304],
  [591, 1910, 247],
  [0, 2080, 242],
  [846, 2130, 234],
  [206, 2290, 274],
  [600, 2310, 264],
  [0, 2480, 292],
  [820, 2480, 260],
  [268, 2660, 560],
  [0, 2850, 298],
  [775, 2850, 305],
  [362, 3020, 318],
  [0, 3210, 375],
  [700, 3240, 380],
  [286, 3430, 505],
  [0, 3610, 300],
  [786, 3610, 294],
  [0, 3910, 1080],
];
const fires = [
  [540, 260],
  [540, 1080],
  [540, 2660],
  [540, 3430],
];
const bellSites = [
  [104, 845],
  [98, 2080],
  [969, 2130],
  [140, 3210],
];
const caches = [
  [874, 475, 0],
  [952, 1690, 1],
  [125, 2850, 2],
  [340, 1890, 3],
];
const layers = ["Ⅰ  垂露林冠", "Ⅱ  断风岭", "Ⅲ  回声湖"];
function startDive() {
  descend();
  dive = {
    scroll: 0,
    bells: new Set(),
    lit: new Set([260]),
    shots: [],
    anchor: null,
    wind: 0,
    slow: false,
  };
  p.x = 540;
  p.y = 260;
  p.home = [540, 260];
  foes = [
    ["bulb", 245, 435],
    ["bulb", 365, 630],
    ["bulb", 786, 885],
    ["moth", 250, 1570],
    ["moth", 156, 2020],
    ["kite", 830, 1430],
    ["kite", 700, 2070],
    ["moth", 912, 2840],
    ["moth", 372, 3110],
    ["moth", 791, 3360],
    ["queen", 780, 3910],
  ].map(([kind, x, y]) => ({
    kind,
    x,
    y,
    ox: x,
    oy: y,
    hp: kind === "queen" ? 32 : kind === "bulb" ? 3 : 4,
    clock: 0,
    flash: 0,
    b: kind === "queen",
  }));
  say("下探寻钟 · 集齐任意两枚，唤醒湖底守卫");
}
function layer(y) {
  return y < 1240 ? 0 : y < 2530 ? 1 : 2;
}
function ridge(y) {
  return y > 1280 && y < 2450;
}
function sheltered(x, y) {
  return ridge(y) && x < 540;
}
function diveCamp() {
  return p.ground && fires.some(([x, y]) => abs(x - p.x) < 65 && y === p.y);
}
function hook() {
  let reach = null,
    cost = Infinity;
  for (const [x, y, w] of ledges) {
    const height = p.y - y;
    if (height < 35 || height > 455) continue;
    let dest = max(x + 32, min(p.x, x + w - 32));
    if (ridge((y + p.y) / 2) && dest < 540 !== p.x < 540) continue;
    const d = Math.hypot(dest - p.x, height);
    if (d < cost) {
      reach = [dest, y];
      cost = d;
    }
  }
  return reach;
}
function cast() {
  if (dive.anchor) return;
  const dest = hook();
  if (!dest) return say("没有更高的锚点");
  dive.anchor = dest;
  p.v = p.dash = 0;
  p.ground = false;
  dive.slow = false;
  dive.skip = null;
  tone(686);
}
function moveDive() {
  const a = dive.anchor;
  if (a) {
    let dx = a[0] - p.x,
      dy = a[1] - p.y,
      dist = Math.hypot(dx, dy);
    if (dist <= 10) {
      [p.x, p.y] = a;
      if (ridge(p.y)) dive.side = p.x < 540 ? -1 : 1;
      dive.anchor = null;
      p.ground = true;
      p.air = p.v = 0;
    } else {
      p.x += (dx * 10) / dist;
      p.y += (dy * 10) / dist;
    }
    return;
  }
  const old = p.y;
  walk(1055);
  dive.slow = held("jump") && p.v > 0;
  if (dive.slow) p.v = min(3, p.v);
  dive.wind = ridge(old) && p.x >= 540 ? sin(t * 0.024) * 3.8 : 0;
  if (!p.ground) p.x += dive.wind;
  if (ridge(old) || ridge(old + p.v + 1)) {
    if (!dive.side || !ridge(old)) dive.side = p.x < 540 ? -1 : 1;
    p.x = dive.side < 0 ? min(475, p.x) : max(605, p.x);
  }
  p.x = max(25, min(1055, p.x));
  let impact = p.v;
  fallOn(ledges.filter((l) => l[1] !== dive.skip));
  dive.skip = null;
  if (p.ground && impact > 24) {
    hurt();
    say("重落受伤 · 按住跳跃展开滑翔翼");
  }
  if (p.ground) dive.slow = false;
}
function pulsePeriod(m) {
  return (m.hp > 16 ? 145 : 104) + (dive.bells.size === 4 ? 55 : 0);
}
function updateFoes() {
  const shots = dive.shots;
  function shoot(m, x, y, speed) {
    const n = Math.hypot(x, y) || 1;
    shots.push({
      x: m.x,
      y: m.y - (m.b ? 55 : 33),
      u: (x / n) * speed,
      v: (y / n) * speed,
      m,
      life: 145,
    });
  }
  for (const m of foes) {
    if (m.hp <= 0 || mode === "dead") continue;
    if (m.flash) m.flash--;
    if (
      abs(p.y - m.oy) > 440 ||
      (!dive.wild && ridge(m.oy) && m.ox < 540 !== p.x < 540) ||
      (dive.wild && abs(m.ox - p.x) > 950)
    )
      continue;
    let dx = p.x - m.x,
      dy = p.y - m.y,
      dist = Math.hypot(dx, dy);
    if (m.kind === "bulb") {
      if (dist < 365 && ++m.clock >= 126) {
        shoot(m, dx, dy, 3.5);
        m.clock = 0;
      }
    } else if (m.kind === "kite") {
      m.clock = (m.clock + 1) % 180;
      if (m.clock < 85) {
        m.x = m.ox + 100 * sin(t * 0.043);
        m.y = m.oy + 30 * sin(t * 0.06);
        m.target = [p.x, p.y];
      } else if (m.clock < 120 && m.target) {
        m.x += (m.target[0] - m.x) * 0.12;
        m.y += (m.target[1] - m.y) * 0.12;
      } else if (m.clock > 142) {
        m.x += (m.ox - m.x) * 0.08;
        m.y += (m.oy - m.y) * 0.08;
      }
    } else if (m.kind === "moth") {
      if (
        dist < 330 &&
        (p.dash || p.slash || (p.ground && (keys.left || keys.right)))
      )
        m.clock = 110;
      if (m.clock > 0) {
        m.clock--;
        m.x += dx * 0.032;
        m.y += dy * 0.032;
      } else {
        m.x += (m.ox - m.x) * 0.03;
        m.y += (m.oy - m.y + 12 * sin(t * 0.06)) * 0.03;
      }
    } else {
      if (p.y < 3670 || dive.bells.size < 2) continue;
      const period = pulsePeriod(m);
      m.clock++;
      if (m.clock >= period) {
        m.clock = 0;
        for (let i = 0; i < 9; i++)
          shoot(m, cos((i * PI) / 8), -sin((i * PI) / 8), 4);
        tone(85, 0.5);
      } else if (m.clock < period - 40 && abs(dx) > 80)
        m.x += Math.sign(dx) * 1.6;
    }
    if (abs(dx) < (m.b ? 55 : 31) && abs(dy) < (m.b ? 82 : 40)) {
      if (p.guard) parry(m);
      else hurt();
    }
  }
  dive.shots = shots.filter((s) => {
    if (mode === "dead") return false;
    s.x += s.u;
    s.y += s.v;
    if (
      --s.life <= 0 ||
      s.m.hp <= 0 ||
      s.x < 0 ||
      s.x > (dive.wild ? span : 1080)
    )
      return false;
    if (Math.hypot(p.x - s.x, p.y - 35 - s.y) < 29) {
      if (p.guard) parry(s.m);
      else hurt();
      return false;
    }
    return true;
  });
}
function diveStep() {
  moveDive();
  if (mode === "dead") return;
  if (diveCamp() && !dive.lit.has(p.y)) {
    dive.lit.add(p.y);
    p.home = [540, p.y];
    p.hp = p.hmax;
    say("营火点亮 · 生命回满，可带回战利品");
  }
  bellSites.forEach(([x, y], i) => {
    if (!dive.bells.has(i) && abs(p.x - x) < 46 && abs(p.y - y) < 48) {
      dive.bells.add(i);
      p.ore += 2;
      tone(932, 0.8);
      burst(x, y - 40, gold);
      if (dive.bells.size === 3) {
        p.potion++;
        say("第三枚缄钟 · 回响凝成一瓶药剂");
      } else if (dive.bells.size === 4) {
        p.hp = p.hmax;
        say("四钟齐鸣 · 生命回满，蛾后攻势减缓");
      } else
        say(
          dive.bells.size === 2
            ? "缄钟共鸣 · 湖底守卫苏醒"
            : "第一枚缄钟 · 再找一枚",
        );
    }
  });
  caches.forEach(([x, y, i]) => {
    if (!p.items[i] && abs(p.x - x) < 42 && abs(p.y - y) < 54) {
      p.items[i] = true;
      if (i === 2) p.hp = p.hmax = 8;
      tone(820, 0.6);
      say(relics[i]);
      burst(x, y - 30, mint);
    }
  });
  attack();
  updateFoes();
  advanceParticles();
  dive.scroll += (max(0, min(3520, p.y - 237)) - dive.scroll) * 0.16;
  if (p.hp && p.x > 966 && p.y === 3910 && foes.at(-1).hp <= 0) mode = "win";
}
function shape(points, col) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = col;
  g.fill();
}
function outcrop(x, y, w) {
  const zone = layer(y),
    dark = sheltered(x, y) || zone === 2;
  const edge = dark ? "#7cfce5" : zone ? "#ffe5a5" : "#daf58d";
  const body = dark ? "#10223b" : zone ? "#354454" : "#233530";
  let points = [
    [x, y],
    [x + w, y],
  ];
  for (let i = w; i >= 0; i -= 14)
    points.push([
      x + i,
      y + 25 + abs(sin(i * 7 + y)) * 20 + 38 * sin((i * PI) / w),
    ]);
  shape(points, body);
  for (let i = 0; i < w - 14; i += 14) {
    const a = x + i,
      h = 17 + abs(sin(i * y)) * 29;
    shape(
      [
        [a, y],
        [a + 19, y],
        [a - 7, y + h],
      ],
      dark ? "#28415b" : zone ? "#687680" : "#476338",
    );
    if (!zone) {
      line(a, y + 12, a + sin(i + t * 0.02) * 5, y + h * 2, "#3c5843", 2);
      for (let j = 0; j < 4; j++)
        oval(
          a + j * 4,
          y + sin(i + j) * 4,
          8,
          6,
          j % 2 ? "#74a13e" : "#517832",
        );
    } else if (dark && sin(i + y) > 0.76) {
      shape(
        [
          [a, y],
          [a + 4, y - h * 0.65],
          [a + 10, y],
        ],
        "#42bdd1",
      );
      line(a + 1, y, a + 4, y - h * 0.65, mint);
      glow(a, y - 8, 24, "#33ffe570");
    }
  }
  line(x, y, x + w, y, edge, 4);
}
function drawPredator(m) {
  if (m.hp <= 0) return;
  const danger = "#ff704d";
  if (m.kind === "kite" && m.clock >= 54 && m.clock < 85 && m.target) {
    let [x, y] = m.target;
    line(m.x, m.y - 36, x, y - 30, danger, 3);
    oval(x, y - 30, 25, 25, "#ff5a3a77");
  }
  g.save();
  g.translate(m.x, m.y - 34);
  if (m.kind === "bulb") {
    line(0, 33, 0, 0, "#183a29", 12);
    for (let i = 0; i < 7; i++) {
      const a = (i * 2 * PI) / 7 + t * 0.007;
      oval(
        17 * cos(a),
        17 * sin(a),
        17,
        9,
        m.clock > 90 ? danger : "#c53a54",
        a,
      );
    }
    oval(0, 0, 17, 17, ink);
    glow(0, 0, m.clock * 0.34, gold);
    oval(0, 0, 6, 9, gold);
  } else {
    if (m.b) g.scale(2, 2);
    let hawk = m.kind === "kite",
      flap = sin(t * (hawk ? 0.19 : 0.34)) * 18;
    if (m.b) {
      g.translate(0, -14);
      if (m.clock > pulsePeriod(m) - 40) glow(0, 0, 110, danger);
    }
    for (let i of [-1, 1]) {
      g.save();
      g.scale(i, 1);
      if (hawk) {
        shape(
          [
            [0, 5],
            [42, -20],
            [73, flap - 30],
            [46, flap + 5],
            [31, flap + 1],
            [20, flap + 13],
          ],
          "#342e49",
        );
        line(8, 0, 61, flap - 23, cream, 4);
      } else {
        oval(21, -9, 29, 14, m.b ? "#7065c7" : "#247495", flap * 0.025 - 0.56);
        oval(18, 12, 20, 11, "#305284", 0.5);
        oval(28, -14 + flap * 0.35, 6, 6, m.clock > 0 ? danger : mint);
        line(3, -10, 13, -32, gold, 2);
      }
      g.restore();
    }
    oval(0, 0, 17, 22, ink);
    if (hawk)
      shape(
        [
          [-7, 4],
          [7, 4],
          [0, 19],
        ],
        gold,
      );
    for (let i of [-1, 1])
      oval(i * 7, -4, 3, 6, m.clock > 0 ? danger : mint, i * 0.4);
  }
  if (m.flash) glow(0, 0, 55, cream);
  g.restore();
}
function tag(s, x, y, w) {
  box(x - w / 2, y - 23, w, 32, "#071f2be8", 14);
  label(s, x, y, 16, gold);
}
function drawDive() {
  const z = dive.scroll;
  box(0, 0, 1080, 600, "#164054");
  if (depthsArt.naturalWidth)
    g.drawImage(depthsArt, 0, (-z * 1560) / 3520, 1080, 2160);
  g.save();
  g.translate(0, -z);
  if (z < 2490 && z > 590) {
    box(-90, 1260, 640, 1195, "#061630eb", 85);
    for (let i = 0; i < 50; i++) {
      const x = (i * 183) % 500,
        y = 1325 + i * 22;
      glow(x, y, 80, "#248bad40");
      shape(
        [
          [485, y],
          [516 + 39 * sin(i), y + 100],
          [582, y + 35],
          [537, y - 46],
        ],
        i % 2 ? "#163244" : "#28495a",
      );
      if (i % 3 === 0)
        line(
          820 + 165 * sin(t * 0.032 + i),
          y,
          820 + 165 * sin(t * 0.032 + i) + sin(t * 0.024) * 84,
          y - 5,
          "#ffffffc9",
          3,
        );
    }
  }
  cliffFaces(z);
  for (const [x, y, w] of ledges)
    if (y - z < 680 && y - z > -130) outcrop(x, y, w);
  if (1300 - z > 150 && 1300 - z < 505) {
    tag("暗洞 · 停步避蛾", 196, 1300, 177);
    tag("断崖 · 当心横风", 887, 1300, 177);
  }
  for (const [x, y] of fires) {
    glow(x, y - 20, 65, "#ffbe4e");
    oval(x, y - 14, 12, 18 + sin(t * 0.17) * 5, "#ed6a32");
    oval(x, y - 12, 7, 11, cream);
  }
  for (const [i, [x, y]] of bellSites.entries()) {
    if (dive.bells.has(i)) continue;
    const b = y - 52 + sin(t * 0.06) * 5;
    glow(x, b, 75, gold);
    oval(x, b + 12, 6, 7, cream);
    oval(x, b - 3, 13, 16, "#ad632f");
    box(x - 18, b + 6, 36, 6, gold, 3);
    oval(x, b - 4, 9, 14, gold);
    tag("缄钟", x, b - 32, 68);
  }
  for (const [x, y, i] of caches)
    if (!p.items[i]) {
      glow(x, y - 38, 54, mint);
      shape(
        [
          [x, y - 60],
          [x + 16, y - 38],
          [x, y - 16],
          [x - 16, y - 38],
        ],
        cream,
      );
      oval(x, y - 38, 7, 10, "#24778a");
      tag(relics[i].split(" ")[0], x, y - 75, 70);
    }
  const boss = foes.at(-1);
  oval(1000, 3850, 45, 68, ink);
  oval(1000, 3850, 34, 59, boss.hp > 0 ? "#425671" : mint);
  for (const m of foes) if (abs(m.y - z - 300) < 410) drawPredator(m);
  for (const s of dive.shots) {
    glow(s.x, s.y, 31, "#ff583e");
    oval(s.x, s.y, 9, 9, "#ff9966");
    oval(s.x, s.y, 5, 5, cream);
  }
  if (dive.anchor) line(p.x, p.y - 40, ...dive.anchor, gold, 4);
  if (dive.slow) {
    for (let i of [-1, 1])
      line(p.x + i * 14, p.y - 29, p.x + i * 68, p.y - 96, cream);
    shape(
      [
        [p.x - 77, p.y - 92],
        [p.x, p.y - 124],
        [p.x + 77, p.y - 92],
        [p.x, p.y - 102],
      ],
      "#fc9a3c",
    );
    line(p.x - 74, p.y - 93, p.x, p.y - 123, gold, 4);
    line(p.x + 74, p.y - 93, p.x, p.y - 123, gold, 4);
  }
  hero();
  for (const b of bits) oval(b.x, b.y, b.life / 9, b.life / 9, b.col);
  if (sheltered(p.x, p.y)) {
    let shade = g.createRadialGradient(p.x, p.y - 40, 96, p.x, p.y - 40, 320);
    shade.addColorStop(0, "transparent");
    shade.addColorStop(1, "#020718bb");
    box(0, 1260, 500, 1190, shade);
  }
  g.restore();
}
function diveInfo() {
  const boss = foes.at(-1);
  tag(
    "深度 " +
      max(0, Math.round((p.y - 260) / 4)) +
      " m    ◆    缄钟 " +
      dive.bells.size +
      " / 4",
    540,
    51,
    260,
  );
  let hint;
  if (p.y > 3650)
    hint =
      dive.bells.size < 2
        ? "缺少缄钟 · 用攀索回到上层"
        : boss.hp > 0
          ? "回声蛾后   " + boss.hp + " / 32   ·   发红时准备躲避"
          : "星门已开启 · 前往右侧";
  else if (ttl > 0) hint = notice;
  else if (p.y < 370) hint = "左下有缄钟，右下有风羽 · 按住跳跃滑翔";
  else if (p.y < 970) hint = "花心发亮时躲开孢子 · 攀索可回到上方";
  else if (p.y < 1280) hint = "左边暗洞藏月茧，右边风崖有赤珀";
  else if (ridge(p.y))
    hint =
      p.x < 540
        ? "落地停步让蛾安静 · 滑翔穿过暗洞"
        : "横风 " + (dive.wind > 0 ? "→" : "←") + "    ·    红线锁定后闪避俯冲";
  else
    hint = dive.bells.has(3)
      ? "湖底就在下方 · 营火可提前返镇"
      : "左下有最后一枚缄钟 · 营火可提前返镇";
  tag(hint, 540, 103, 460);
  // Depth gauge with uncollected bells on their respective sides.
  box(1040, 116, 5, 332, "#092736cc", 2);
  bellSites.forEach(([x, y], i) => {
    if (!dive.bells.has(i))
      oval(x < 540 ? 1033 : 1052, 116 + y * 0.084, 5, 5, gold);
  });
  oval(1042, 116 + p.y * 0.084, 7, 7, mint);
}
// Outcrops are traversable at their bright rim. The faces below are scenery.
function cliffFaces(z) {
  for (const [x, y, w] of ledges) {
    if (y < z - 480 || y > z + 600) continue;
    const side = x === 0 || x + w === 1080,
      inner = ridge(y) && !side;
    const dir = x === 0 || x === 600 || x === 625 || x === 591 ? 1 : -1;
    const start = x === 0 ? 0 : x + w === 1080 ? 1080 : 540;
    const distance = Math.max(abs(x - start), abs(x + w - start));
    if (y < 1100) {
      const root = side ? start : x + 35;
      const tip = side ? start + dir * distance : x + w;
      for (let j = 0; j < 3; j++) {
        g.beginPath();
        g.moveTo(side ? root : 0, y + 285);
        g.bezierCurveTo(
          root - 60,
          y + 90,
          root + 35,
          y + 65,
          tip - dir * 18,
          y + 35,
        );
        g.lineWidth = [65, 41, 9][j];
        g.strokeStyle = ["#192e2a", "#453b2e", "#745736"][j];
        g.stroke();
      }
      for (let j = 0; j < 9; j++) {
        const a = root + ((tip - root) * j) / 10;
        line(a, y + 36, a + 8, y + 115 + 60 * sin(j * 8), "#315038", 3);
        for (let k = 0; k < 6; k++)
          oval(
            a + 4 + 5 * sin(k * 3),
            y + 36 + k * (12 + 8 * sin(j * 8)),
            5,
            12,
            "#557535",
            sin(k),
          );
      }
      continue;
    }
    if (!side && !inner) continue;
    const dark = layer(y) === 2 || sheltered(x, y);
    const wall = dark
      ? ["#0c2035", "#142e48", "#1e425d"]
      : ["#283a4a", "#455865", "#61747a"];
    const base = start - dir * 12;
    shape(
      [
        [base, y + 3],
        [base + dir * distance, y + 3],
        [base + dir * distance * 0.75, y + 95],
        [base + dir * distance * 0.37, y + 174],
        [base + dir * 42, y + 382],
        [base, y + 410],
      ],
      wall[0],
    );
    for (let i = 0; i < distance - 25; i += 28) {
      let a = start + dir * i,
        h = (distance - i) * (0.65 + 0.65 * abs(sin(i + y)));
      shape(
        [
          [a, y + 8],
          [a + dir * 32, y + 8],
          [a + dir * 25, y + h * 0.53],
          [a - dir * 13, y + h],
        ],
        wall[i % 3],
      );
      line(a, y + 18, a - dir * 8, y + h * 0.64, wall[2], 2);
    }
  }
}
