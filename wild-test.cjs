const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1080, height: 600 },
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      pathToFileURL(resolve(__dirname, process.argv[2] || "index.html")).href,
    );
    await page.keyboard.press("Enter");
    await page.touchscreen.tap(965, 310);
    await page.touchscreen.tap(540, 224);
    await page.keyboard.press("m");
    assert(
      await page.evaluate(
        () => mode === "chart" && dive.wild && !known(0, 15000),
      ),
    );
    await page.touchscreen.tap(400, 400);
    console.log(
      await page.evaluate(() => {
        function check(v, n) {
          if (!v) throw Error(n + " " + [p.x, p.y, p.hp, mode]);
        }
        function tap(k) {
          keys[k] = false;
          press(k);
          keys[k] = false;
        }
        function go(x, y, limit = 1800) {
          for (let i = 0; i < limit && mode === "run"; i++) {
            if (Math.abs(p.x - x) < 7 && p.ground && Math.abs(p.y - y) < 9)
              break;
            keys.left = p.x > x + 3;
            keys.right = p.x < x - 3;
            keys.heavy = true;
            keys.jump = true;
            if (p.ground && p.y < y - 100 && shelves.some((a) => a[1] === p.y))
              tap("down");
            step();
          }
          keys = {};
          draw(0);
          check(
            Math.abs(p.x - x) < 10 && Math.abs(p.y - y) < 10,
            "go " + x + "," + y,
          );
        }
        const log = [];
        startWild();
        for (let i = 0; i < strata.length - 1; i++) {
          const x = strata[i][2];
          go(x, strata[i + 1][0]);
        }
        go(3000, floorY);
        tap("use");
        check(town && book.clears === 1, "full route");
        log.push("descent");

        for (const c of tunnels) {
          startWild();
          const row = strata.findIndex((a) => a[0] === c.y) - 1;
          const [y, l, r] = strata[row],
            exit = c.side < 0 ? l : r;
          if (row === 2) {
            go(2210, 1230);
            go(1090, 2040);
          } else {
            p.x = exit + 260 * c.side;
            p.y = y;
          }
          go(exit + 205 * c.side, y);
          for (let i = 0; i < 6 && p.ground; i++) {
            keys.left = c.side > 0;
            keys.right = c.side < 0;
            step();
          }
          keys = {};
          go(tunnelX(c, -160), c.y);
          go(tunnelX(c, 1690), tunnelY(c, 1690));
          check(dive.cargo.length === 1, "cargo");
          go(tunnelX(c, -150), c.y);
          log.push(c.name);
        }
        const banked = book.ore;
        startWild();
        p.x = 3000;
        p.y = 5480;
        tap("hook");
        check(!dive.anchor && dive.ropes === 3, "cross layer");
        p.x = 3200;
        p.y = 1230;
        tap("hook");
        check(dive.anchor && dive.ropes === 2, "rope");
        for (let i = 0; i < 130; i++) step();
        check(p.y === 890, "return");
        p.items[0] = true;
        p.ore = 7;
        dive.cargo.push(2);
        p.hp = 1;
        p.hit = 0;
        hurt();
        check(mode === "dead", "death");
        tap("start");
        check(town && !book.gifts?.[2] && book.ore === banked, "loss");
        startWild();
        p.x = 3000;
        p.y = 8880;
        p.ore = 7;
        dive.cargo.push(0);
        tap("use");
        selectRow(1);
        check(book.gifts[0] && book.ore === banked + 4 && town, "bank");
        startWild();
        p.x = 3000;
        p.y = floorY;
        step();
        tap("use");
        check(town && book.clears === 2, "finish");
        // Reproduce a telegraphed strike and check that the next one can kill.
        book.gifts = [true, true, true];
        startWild();
        check(dive.ropes === 5, "wind bell");
        p.x = 4360;
        p.y = 8880;
        const predator = dive.beasts[1];
        wildlife();
        check(predator.phase === 1 && p.hp === 6, "warning");
        for (let i = 0; i < 65; i++) wildlife();
        check(p.hp === 1, "strike");
        p.hit = 0;
        hurt();
        check(!dive.revive && p.hp === 6 && mode === "run", "revival");
        p.hit = 0;
        p.hp = 1;
        hurt();
        check(mode === "dead", "single revival");
        return log;
      }),
    );
    await page.reload();
    assert(
      await page.evaluate(() => book.survey?.length > 100 && book.gifts[0]),
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
