const fs = require("node:fs");
const path = require("node:path");

const output = path.join(__dirname, "dist");
const files = ["index.html", "styles.css", "app.js", "sample.html", "sample-styles.css", "sample-app.js", "data.js", "logic.js"];
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
for (const file of files) fs.copyFileSync(path.join(__dirname, file), path.join(output, file));
console.log(`Copied ${files.length} static files to dist/`);

