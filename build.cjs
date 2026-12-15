// Build a portable, offline HTML file without an asset server.
const fs = require("node:fs");
const path = require("node:path");
const read = (name) => fs.readFileSync(path.join(__dirname, name));
let html = read("index.html")
  .toString()
  .replace(
    /<script src="town.js"><\/script>/,
    () => "<script>" + read("town.js") + "</script>",
  );
html = html.replace(
  '<script src="depths.js"></script>',
  () => "<script>" + read("depths.js") + "</script>",
);
html = html.replace(
  '<script src="wild.js"></script>',
  () => "<script>" + read("wild.js") + "</script>",
);
for (const asset of ["town.png", "forest.png", "depths.png"]) {
  if (!html.includes(asset)) throw Error("Missing reference to " + asset);
  html = html.replace(
    asset,
    "data:image/png;base64," + read(asset).toString("base64"),
  );
}
fs.writeFileSync(path.join(__dirname, "Starwell.html"), html);
