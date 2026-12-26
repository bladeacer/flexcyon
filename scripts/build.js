const sass = require("sass");
const fs = require("node:fs");

// scss/theme.scss is the build index. Its leading loud comment becomes the
// theme.css header, and every top-level @use target in it is compiled
// separately and concatenated in file order. The trailing comment of each
// @use line declares the compile style for that entry:
//   // expanded   - whitespace-sensitive output (Style Settings @settings
//   //             metadata and the new tab ASCII art keep their formatting;
//   //             compressed output collapses `\a\` continuations and reflows
//   //             the metadata)
//   // compressed - minified
const themeScss = fs.readFileSync("scss/theme.scss", "utf8");

const useRegex = /^@use "([^"]+)";\s*\/\/\s*(.+)$/gm;

function die(message) {
  console.error(message);
  process.exit(1);
}

const headerMatch = themeScss.match(/\/\*![\s\S]*?\*\//);
if (!headerMatch) {
  die("scss/theme.scss is missing its loud /*! header comment");
}

const useLines = [...themeScss.matchAll(useRegex)];
if (useLines.length === 0) {
  die("scss/theme.scss has no commented @use lines to build from");
}

// Every @use line must carry a compile-style comment; an uncommented line
// would be silently skipped by the build otherwise.
for (const [, usePath, trailing] of [
  ...themeScss.matchAll(/^@use "([^"]+)";(.*)$/gm),
]) {
  if (!trailing.trim()) {
    die(
      `theme.scss @use "${usePath}" needs a trailing "// expanded" or "// compressed" comment`,
    );
  }
}

// Resolves an @use target to the scss file it names (sass shorthand
// "./flexcyon" resolves to _flexcyon.scss) and parses its compile style.
function resolveEntry(usePath, comment) {
  if (!/\b(expanded|compressed)\b/.test(comment)) {
    die(
      `theme.scss @use "${usePath}" must end with a "// expanded" or "// compressed" comment`,
    );
  }
  const rel = usePath.replace(/^\.\//, "");
  const dir = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/")) : "";
  const base = rel.split("/").pop();
  const candidates = [
    `scss/${rel}.scss`,
    `scss/${dir ? `${dir}/` : ""}_${base}.scss`,
  ];
  const file = candidates.find((candidate) => fs.existsSync(candidate));
  if (!file) {
    die(`theme.scss @use "${usePath}" does not resolve to a scss file`);
  }
  return {
    name: base.replace(/-/g, "_"),
    file: file.replace(/^scss\//, ""),
    style: comment.includes("expanded") ? "expanded" : "compressed",
  };
}

const styles = Object.fromEntries(
  useLines.map(([, usePath, comment]) => {
    const { name, ...entry } = resolveEntry(usePath, comment);
    return [name, entry];
  }),
);

const header = `${headerMatch[0]}\n\n`;

function build() {
  // Compile every entry in memory and assemble theme.css in a single write.
  // No temp files: concurrent builds (rapid watch events, overlapping `pnpm dev`
  // invocations) used to race on shared `.tmp-*.css` files — one build could
  // unlink a temp file another build was about to read (ENOENT).
  const parts = [];
  for (const [name, { file, style }] of Object.entries(styles)) {
    const result = sass.compile(`scss/${file}`, {
      style,
      sourceMap: false,
      loadPaths: ["scss"],
    });
    // Push any rule that got glued to the tail of a loud comment (`*/body{...}`)
    // onto its own line, without eating the `/` that opens a following comment.
    // Sass compressed output concatenates adjacent loud comments as `*//*!...`,
    // so the naive `*/X` -> `*/\nX` rewrite corrupted every `@settings` block
    // that followed another comment.
    //
    // The obsi-snip-coll snippet markers and their @description comments are
    // kept loud in the scss sources so they survive compression, then stripped
    // of `!` here — the extractor and the CSS Snippet Descriptions plugin
    // expect the canonical `/* obsi-snip-coll ... */` and
    // `/* @description: ... */` forms.
    parts.push(
      result.css
        .replace(/@charset "UTF-8";\n/g, "")
        .replace(/^\uFEFF/, "")
        .replace(/\/\*! (obsi-snip-coll |@description:)/g, "/* $1")
        .replace(/\*\/(?![\/*\n])/g, "*/\n"),
    );
  }

  const css = header + parts.join("\n") + "\n";
  fs.writeFileSync("theme.css", css);

  // Per-entry size report so output growth is visible per rebuild.
  const fmt = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
  console.log(`theme.css written: ${fmt(Buffer.byteLength(css))} total`);
  let i = 0;
  for (const [name, { file }] of Object.entries(styles)) {
    const size = Buffer.byteLength(parts[i]);
    console.log(
      `  ${name.padEnd(22)} ${fmt(size).padStart(9)}  (scss/${file})`,
    );
    i++;
  }
}

if (require.main === module) {
  if (process.argv.includes("--watch")) {
    // onchange v7 API: onchange({ matches, command, ... }) — the module
    // exports the function as a named property, not as module.exports.
    const { onchange } = require("onchange");
    onchange({
      matches: "scss/**/*.scss",
      command: ["node", "scripts/build.js"],
      // Build theme.css once on startup so a fresh `pnpm dev` is never stale.
      initial: true,
    });
  } else {
    build();
  }
}

module.exports = { styles };
