const { chromium } = require("playwright"),
  assert = require("assert");
(async () => {
  let b = await chromium.launch({ args: ["--no-sandbox"] });
  try {
    let a = await b.newPage({
      viewport: { width: 1080, height: 600 },
      hasTouch: true,
    });
    const errors = [];
    a.on("pageerror", (e) => errors.push(e.message));
    await a.goto(
      require("node:url").pathToFileURL(
        require("node:path").resolve(
          __dirname,
          process.argv[2] || "index.html",
        ),
      ).href,
    );
    await a.keyboard.press("Enter");
    await a.waitForTimeout(150);
    assert(
      await a.evaluate(() => townArt.naturalWidth > 0 && bg.naturalWidth > 0),
    );
    await a.mouse.click(320, 310);
    await a.keyboard.press("Enter");
    await a.keyboard.press("Escape");
    await a.touchscreen.tap(965, 310);
    await a.touchscreen.tap(540, 224);
    assert(
      await a.evaluate(
        () => book.quest === 1 && mode === "run" && !town && p.x === 152,
      ),
    );
    console.log(
      await a.evaluate(() => {
        // Start the simulated route at a fixed tick after testing the lift UI.
        descend();
        function check(ok, n) {
          if (!ok) throw Error(n + JSON.stringify([mode, p, town, foes, book]));
        }
        function run(n) {
          while (n--) step();
          draw(1000);
        }
        function go(x) {
          keys.right = true;
          for (let i = 0; i < 155 && p.x < x; i++) step();
          keys.right = false;
        }
        function jump(d = false) {
          keys.jump = false;
          press("jump");
          if (d) {
            run(19);
            jump();
          }
        }
        keys.attack = true;
        go(570);
        jump();
        go(1070);
        keys.right = true;
        jump(true);
        go(1320);
        run(30);
        use();
        run(56);
        check(cave, "cave");
        go(338);
        jump();
        go(620);
        run(35);
        jump();
        go(940);
        run(35);
        check(p.items[3], "moon");
        keys.left = true;
        run(200);
        keys.left = false;
        use();
        check(!cave, "exit");
        keys.attack = true;
        go(1930);
        check(camp(), "camp");
        jump();
        go(2180);
        run(20);
        keys.right = true;
        jump(true);
        go(2360);
        run(35);
        go(2570);
        jump();
        go(3090);
        jump();
        go(3650);
        run(430);
        go(4060);
        check(mode === "win" && p.items.filter(Boolean).length === 4, "win");
        press("start");
        check(town && book.found[0], "bank");
        openPanel(1);
        selectRow(0);
        selectRow(0);
        check(book.coins === 14, "reward");
        selectRow(1);
        selectRow(2);
        openPanel(3);
        selectRow(1);
        check(book.weapon === 1, "hammer");
        openPanel(0);
        selectRow(3);
        selectRow(3);
        check(book.coins === 2, "identify");
        openPanel(2);
        selectRow(1);
        descend();
        check(p.potion === 2, "potion");
        p.x = 530;
        press("guard");
        step();
        check(foes[0].hp <= 0 && p.hp === 6, "parry");
        p.x = 805;
        p.y = 390;
        p.ground = true;
        p.guard = 0;
        keys.heavy = true;
        run(14);
        check(foes[1].hp <= 0, "heavy");
        p.ore = 5;
        p.hp = 1;
        hurt(true);
        check(mode === "dead" && p.ore === 2, "death");
        press("start");
        use();
        selectRow(1);
        check(town, "camp return");
        return book;
      }),
    );
    await a.reload();
    assert(
      await a.evaluate(
        () => book.weapon === 1 && book.clears === 1 && book.quest === 2,
      ),
    );
    assert.deepStrictEqual(errors, []);
    console.log("reload ok");
  } finally {
    await b.close();
  }
})();
