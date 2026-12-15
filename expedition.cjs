const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1080, height: 600 },
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto(
      pathToFileURL(resolve(__dirname, process.argv[2] || "index.html")).href,
    );
    await page.keyboard.press("Enter");
    await page.touchscreen.tap(965, 310);
    await page.touchscreen.tap(540, 280);
    assert(await page.evaluate(() => !!dive && depthsArt.naturalWidth > 0));
    // Probe the locked arena, then traverse back up with only the grapple.
    assert(
      await page.evaluate(() => {
        startDive();
        p.x = 720;
        p.y = 3910;
        keys.heavy = true;
        for (let i = 0; i < 90; i++) step();
        if (foes.at(-1).hp !== 32 || mode !== "run") return false;
        keys = {};
        for (let i = 0; i < 30 && p.y > 260; i++) {
          const y = p.y;
          press("hook");
          keys.hook = false;
          for (let k = 0; k < 100 && dive.anchor; k++) step();
          if (p.y >= y || !p.ground) return false;
        }
        return p.y === 260;
      }),
    );
    for (const side of ["left", "right"]) {
      const report = await page.evaluate((side) => {
        startDive();
        const check = (v, n) => {
          if (!v)
            throw Error(
              n + " " + [p.x, p.y, p.hp, mode, dive.bells.size, foes.at(-1).hp],
            );
        };
        function tap(k) {
          keys[k] = false;
          press(k);
          keys[k] = false;
        }
        function tick(x) {
          keys.left = x < p.x - 3;
          keys.right = x > p.x + 3;
          step();
        }
        function reach(x, y) {
          for (let i = 0; i < 650; i++) {
            if (p.ground && p.y === y && abs(p.x - x) < 8) break;
            if (p.ground && p.y < y) tap("down");
            keys.jump = true;
            tick(x);
          }
          check(
            p.y === y && abs(p.x - x) < 9 && mode === "run",
            "miss " + x + "," + y,
          );
          draw(0);
        }
        reach(110, 845);
        check(dive.bells.size === 1, "first");
        reach(540, 1080);
        check(diveCamp(), "camp");
        if (side === "left") {
          reach(340, 1890);
          check(p.items[3], "moon");
          reach(100, 2080);
        } else {
          reach(955, 1690);
          check(p.items[1], "amber");
          reach(965, 2130);
        }
        check(dive.bells.size === 2, "split");
        reach(540, 2660);
        reach(295, 2660);
        reach(125, 2850);
        check(p.items[2], "spring");
        reach(140, 3210);
        reach(540, 3430);
        check(diveCamp(), "last fire");
        reach(540, 3910);
        tap("hook");
        for (let i = 0; i < 65 && dive.anchor; i++) step();
        check(p.y < 3910 && p.ground, "hook");
        reach(540, 3910);
        keys.heavy = true;
        for (let i = 0; i < 680 && foes.at(-1).hp > 0; i++)
          tick(foes.at(-1).x - 62);
        check(foes.at(-1).hp <= 0, "queen");
        for (let i = 0; i < 140 && mode === "run"; i++) tick(1000);
        check(mode === "win", "win");
        const result = [side, p.hp, dive.bells.size, p.ore];
        tap("start");
        check(town && !dive, "town");
        return result;
      }, side);
      console.log(report);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
