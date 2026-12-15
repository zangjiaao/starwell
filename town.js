const townArt = new Image();
townArt.src = "town.png";
const saveKey = "starwell.windbell.1";
let book = {
  coins: 0,
  ore: 0,
  found: [],
  known: [],
  quest: 0,
  clears: 0,
  weapon: 0,
  forged: false,
  skill: 0,
  potion: 0,
};
let persistent = true;
try {
  const saved = JSON.parse(localStorage.getItem(saveKey));
  if (saved && Array.isArray(saved.found) && Array.isArray(saved.known))
    Object.assign(book, saved);
} catch {
  persistent = false;
}
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(book));
    persistent = true;
  } catch {
    persistent = false;
  }
}
const places = ["私人小屋", "探险家公会", "铃兰商铺", "装备工坊", "下潜升降机"];
const stops = [105, 320, 540, 750, 965];
const ranks = ["稀有", "史诗", "稀有", "传说"];
const relics = [
  "风羽 · 二段跳",
  "赤珀 · 攻击翻倍",
  "泉心 · 生命上限 +2",
  "月茧 · 每次下潜多一瓶药",
];
const names = ["旅人短剑", "钟鸣重锤"];
let panel = -1,
  choice = 0,
  rows = [],
  town = true,
  cave = false;
function arrive(x) {
  reset();
  town = true;
  cave = false;
  mode = "run";
  panel = -1;
  p.x = x;
  p.y = 425;
}
function descend() {
  reset();
  p.x = 152;
  p.y = 450;
  mode = "run";
  town = false;
  cave = false;
  panel = -1;
  p.potion = book.potion + (book.known[3] ? 1 : 0);
  book.potion = 0;
  save();
  say("地下一层 · 营火可返镇，阵亡损失一半矿石");
}
function bank(win) {
  const count = p.items.filter(Boolean).length,
    ore = p.ore;
  for (let i = 0; i < 4; i++) if (p.items[i]) book.found[i] = true;
  book.ore += ore;
  if (win) {
    book.clears++;
    book.coins += 6;
  }
  save();
  arrive(965);
  say(
    "带回 " +
      count +
      " 件遗物、" +
      ore +
      " 块星矿" +
      (win ? " · 星门奖励 6 铃币" : ""),
  );
}
function nearby() {
  return stops.findIndex((x) => abs(x - p.x) < 94);
}
function camp() {
  if (dive?.wild) return wildCamp();
  if (dive) return diveCamp();
  return (
    !cave &&
    p.ground &&
    [
      [152, 450],
      [1900, 355],
      [3230, 445],
    ].some(([x, y]) => abs(p.x - x) < 75 && p.y === y)
  );
}
function openPanel(i) {
  panel = i;
  choice = 0;
  keys = {};
  mode = "panel";
  ttl = 0;
  tone(587);
}
function closePanel() {
  mode = "run";
  keys = {};
  panel = -1;
  ttl = 0;
}
function options() {
  const actions = [];
  const add = (title, fn) => actions.push([title, fn]);
  const trade = (price, fn) => {
    if (book.coins < price) return say("铃币不足 · 可在商铺出售星矿");
    book.coins -= price;
    fn();
    save();
    tone(880);
  };
  if (panel === 0) {
    relics.forEach((s, i) =>
      add(
        !book.found[i]
          ? "◇   未收录   ·   " + (i === 3 ? "寻找高处的藤索" : "垂露森林")
          : book.known[i]
            ? ranks[i] + "   ◆   " + s
            : "鉴定第 " + (i + 1) + " 件遗物   ·   免费",
        () => {
          if (!book.found[i]) return say("先把遗物带回镇上");
          if (!book.known[i]) {
            book.known[i] = true;
            book.coins += 2;
            save();
            say("首次鉴定 · 获得 2 铃币");
            tone(924);
          } else say(i === 3 ? "月茧常驻生效" : "下潜后重新拾取，激活本次效果");
        },
      ),
    );
  }
  if (panel === 1) {
    add(
      ["接受委托 · 带回风羽", "交付风羽记录 · 领取 8 铃币", "风羽委托已完成"][
        book.quest
      ],
      () => {
        if (!book.quest) {
          book.quest = 1;
          say("从林冠入口向右下方寻找风羽");
        } else if (book.quest === 1) {
          if (!book.found[0]) return say("需要将风羽安全带回");
          book.coins += 8;
          book.quest = 2;
          say("委托完成 · 获得 8 铃币");
        }
        save();
      },
    );
    add(
      book.skill ? "已习得 · 疾风步" : "疾风步 · 闪避冷却缩短   4 铃币",
      () => {
        if (!book.skill) trade(4, () => (book.skill = 1));
      },
    );
    for (let i of [2, 3])
      add(
        (book.skill === i ? "已习得 · " : "") +
          (i === 2 ? "磐石 · 延长弹反窗口" : "流火 · 重击伤害 +2") +
          "   " +
          (!book.skill ? "需疾风步" : book.skill === i ? "" : "6 铃币"),
        () => {
          if (!book.skill) return say("需先学习疾风步");
          if (book.skill !== i) trade(6, () => (book.skill = i));
        },
      );
  }
  if (panel === 2) {
    add("出售全部星矿   ·   每块 2 铃币", () => {
      if (!book.ore) return say("击败林兽可以获得星矿");
      book.coins += book.ore * 2;
      book.ore = 0;
      save();
      tone(720);
    });
    add("购买药剂   ·   2 铃币   ·   已备 " + book.potion + " / 3", () => {
      if (book.potion < 3) trade(2, () => book.potion++);
    });
  }
  if (panel === 3) {
    add("装备旅人短剑   ·   攻速快", () => {
      book.weapon = 0;
      save();
    });
    add(
      book.forged
        ? "装备钟鸣重锤   ·   缓慢、高伤"
        : "打造钟鸣重锤   ·   3 星矿 + 4 铃币",
      () => {
        if (book.forged) {
          book.weapon = 1;
          save();
          return;
        }
        if (book.ore < 3) return say("还需要 " + (3 - book.ore) + " 块星矿");
        trade(4, () => {
          book.ore -= 3;
          book.forged = true;
          book.weapon = 1;
        });
      },
    );
  }
  if (panel === 6) {
    heirlooms.forEach(([rank, name, effect], i) =>
      add(
        book.gifts?.[i]
          ? rank + " · " + name + "   " + effect
          : "未带回   ·   " + districts[i],
        () => say(book.gifts?.[i] ? effect : "探索岩洞，带回遗物后永久生效"),
      ),
    );
  }
  if (panel === 4) {
    add("荒野下潜   ·   未知地图 / 单向深井", startWild);
    add("深渊远征   ·   林冠 → 断风岭 → 回声湖", startDive);
    add("练习路线   ·   垂露森林", descend);
  }
  if (panel === 5 && dive?.wild) {
    add("继续下潜", closePanel);
    add(
      "撤离 · 保留遗物，交出 " +
        Math.ceil((p.ore * wildLayer(p.y)) / 3) +
        " 块星矿",
      () => wildBank(false),
    );
  } else if (panel === 5) {
    add("继续探索", closePanel);
    add("携带战利品返回风铃镇", () => bank(false));
  }
  if (panel === 4) add("查看永久遗物", () => openPanel(6));
  add("离开", closePanel);
  return actions;
}
function selectRow(i) {
  const a = options();
  if (a[i]) {
    a[i][1]();
    if (mode === "panel") choice = min(i, options().length - 1);
  }
}
function menuInput(k) {
  if (k === "pause") return closePanel();
  if (["up", "left", "down", "right"].includes(k)) {
    const n = options().length;
    choice = (choice + n + (["left", "up"].includes(k) ? -1 : 1)) % n;
  } else if (k === "start" || k === "use" || k === "attack") selectRow(choice);
}
function drawPanel() {
  box(0, 0, 1080, 600, "#01131b99");
  box(234, 53, 612, 494, "#092831fa", 24);
  label(
    panel === 6
      ? "深层遗物 · 永久生效"
      : panel === 5
        ? "营火 · 返程"
        : places[panel],
    540,
    106,
    29,
    gold,
  );
  label(
    panel === 5
      ? "本次星矿 " +
          p.ore +
          "   ·   遗物 " +
          (dive?.wild ? dive.seen.size : p.items.filter(Boolean).length) +
          (dive?.wild ? " / 7" : " / 4")
      : "铃币 " +
          book.coins +
          "     星矿 " +
          book.ore +
          "     " +
          names[book.weapon],
    540,
    142,
    17,
    mint,
  );
  const notes = [
    "前 3 件效果限单次探索 · 月茧鉴定后常驻",
    "进阶技能二选一 · 重新学习会替换当前分支",
    "药剂仅供下次下潜 · 按 Q 恢复 3 点生命",
    "选择武器后，下次出发自动装备",
    "荒野阵亡失去本次全部收获 · 地图保留",
    dive?.wild
      ? "跨层不可折返 · 阵亡失去本次全部收获"
      : "阵亡损失一半星矿，遗物保留",
    "仅在荒野下潜中生效",
  ];
  label(ttl > 0 ? notice : notes[panel], 540, 179, 16, gold);
  rows = options();
  rows.forEach(([s], i) => {
    box(274, 199 + i * 56, 532, 46, i === choice ? "#d9ba74" : "#18414a", 10);
    label(s, 540, 229 + i * 56, 18, i === choice ? "#ffffff" : cream);
  });
  label(
    "点击选项   /   ↑ ↓ 选择   ·   Enter 确认   ·   Esc 离开",
    540,
    516,
    15,
  );
}
function drawTown(u) {
  if (townArt.complete && townArt.naturalWidth)
    g.drawImage(townArt, 0, 0, 1080, 600);
  else {
    box(0, 0, 1080, 600, "#538d94");
    terrain(0, 425, 1080);
  }
  for (let i = 0; i < 24; i++)
    oval(
      (i * 167 + u * 22) % 1080,
      190 + sin(u + i) * 45 + i * 12,
      3,
      1.5,
      "#fff9ad",
      u + i,
    );
  for (const x of stops) glow(x, 390, 67 + 5 * sin(u * 2 + x), "#ffcb6655");
  oval(p.x, p.y, 30, 6, "#45241388");
  hero();
  if (mode !== "run") return;
  box(22, 20, 250, 62, "#092831eb", 14);
  label("地表   ·   风铃镇", 147, 59, 24, gold);
  box(630, 20, 428, 62, "#092831eb", 14);
  label(
    "铃币 " +
      book.coins +
      "    星矿 " +
      book.ore +
      "    图鉴 " +
      book.known.filter(Boolean).length +
      "/4    " +
      names[book.weapon],
    822,
    58,
    17,
  );
  label("Ⅱ", 1031, 58);
  stops.forEach((x, i) => {
    const active = i === nearby();
    box(x - 81, 295, 162, 40, active ? "#a56028" : "#092831e8", 20);
    label((active ? "◆  " : "") + places[i], x, 321, 18, active ? cream : gold);
    line(x, 336, x, 353, gold);
  });
  box(259, 103, 562, 43, "#092831e6", 22);
  label(
    ttl > 0
      ? notice
      : !persistent
        ? "浏览器禁止存档 · 进度仅本次有效"
        : book.quest === 0
          ? "先向公会领取委托，或到最右侧乘升降机"
          : book.quest === 1 && book.found[0]
            ? "带回了风羽 · 去公会领赏吧"
            : "点击地点牌进入，或走到门前按 E",
    540,
    131,
    17,
  );
  if (!touch) {
    box(224, 542, 632, 44, "#092831dc", 22);
    label(
      "A D  移动     E  进入     ·     点击地点牌可直接前往     Esc  暂停",
      540,
      570,
      17,
    );
  }
}
function use() {
  if (town) {
    const i = nearby();
    if (i >= 0) openPanel(i);
    else say("向门前再走几步");
  } else if (camp()) openPanel(5);
  else if (dive) cast();
  else if (cave && p.x < 160) {
    cave = false;
    p.x = 1320;
    p.y = 215;
    cam = 965;
    p.v = 0;
    p.ground = true;
  } else if (!cave && abs(p.x - 1320) < 55 && p.y === 215) {
    p.climb = 55;
    p.x = 1320;
    keys = {};
  } else say(cave ? "回到左边的藤索离开" : "靠近营火或藤索再按 E");
}
function caveStep() {
  if (p.climb) {
    p.y -= 3;
    if (!--p.climb) {
      cave = true;
      p.x = 95;
      p.y = 460;
      p.v = 0;
      cam = 0;
      say("月茧洞 · 跟随萤群前往高处");
    }
    return;
  }
  walk(1030);
  fallOn([
    [0, 460, 390],
    [445, 365, 240],
    [712, 265, 368],
  ]);
  if (p.y > 650) {
    p.x = 95;
    p.y = 460;
    p.v = 0;
  }
  if (p.x > 885 && p.y === 265 && !p.items[3]) {
    p.items[3] = true;
    tone(990);
    say("月茧 · 返回小屋鉴定，获得永久效果");
  }
}
function drawCave(u) {
  box(0, 0, 1080, 600, "#081327");
  for (let i = 0; i < 22; i++) {
    let a = 26 + i * 50;
    oval(a, 0, 36, 65 + 55 * sin(i * 8), "#153047");
    line(a, 0, a, 120 + 70 * sin(i), "#225052");
  }
  glow(925, 200, 380, "#3f9bb5");
  terrain(0, 460, 390);
  terrain(445, 365, 240);
  terrain(712, 265, 368);
  line(90, 460, 90, 590, gold, 5);
  label(touch ? "用 · 离开" : "E 离开", 95, 340);
  for (let i = 0; i < 48; i++) {
    let x = 150 + ((i * 105 + u * 28) % 795),
      y = 385 - x * 0.24 + sin(i + u * 2) * 37;
    glow(x, y, 11, mint);
  }
  if (!p.items[3]) {
    glow(930, 210, 70, gold);
    oval(930, 210, 16, 26, cream);
    label("月茧", 930, 165);
  }
  hero();
}
function controls() {
  return town
    ? [...buttons.slice(0, 2), [1000, 536, "use", "进入"]]
    : [
        ...buttons,
        ...(dive
          ? [
              [310, 536, "down", "降"],
              [310, 445, "hook", "索"],
              ...(dive.wild ? [[210, 445, "map", "图"]] : []),
            ]
          : []),
        [710, 536, "heavy", "重"],
        [610, 536, "guard", "反"],
        [510, 536, "use", "用"],
        [410, 536, "heal", "药"],
      ];
}
function touchUI() {
  if (touch)
    for (let [x, y, k, s] of controls()) {
      oval(x, y, 39, 39, keys[k] ? "#519d8fce" : "#061c24ce");
      label(s, x, y + 8, 22);
    }
}
