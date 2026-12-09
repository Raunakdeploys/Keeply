import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import * as esbuild from "esbuild";
import { compile, optimize } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const frontendDir = path.join(__dirname, "frontend");
const srcDir = path.join(frontendDir, "src");
const distDir = path.join(frontendDir, "dist");
const assetsDir = path.join(distDir, "assets");

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

export async function buildFrontend({ checkOnly = false, dev = false } = {}) {
  const start = Date.now();

  if (!checkOnly) {
    fs.mkdirSync(assetsDir, { recursive: true });
  }

  // 1. Bundle React JSX + Three.js + Fontsource CSS via esbuild
  const jsResult = await esbuild.build({
    entryPoints: [path.join(srcDir, "main.jsx")],
    bundle: true,
    write: !checkOnly,
    outdir: assetsDir,
    format: "esm",
    target: ["es2022"],
    jsx: "automatic",
    minify: !dev && !checkOnly,
    sourcemap: dev ? "inline" : false,
    publicPath: "/assets/",
    alias: {
      "@": srcDir,
    },
    loader: {
      ".js": "jsx",
      ".jsx": "jsx",
      ".woff2": "file",
      ".woff": "file",
      ".ttf": "file",
      ".svg": "file",
      ".png": "file",
      ".jpg": "file",
    },
    define: {
      "process.env.NODE_ENV": JSON.stringify(dev ? "development" : "production"),
    },
  });

  if (jsResult.errors.length > 0) {
    throw new Error(jsResult.errors.map((e) => e.text).join("\n"));
  }

  // Ensure main.css exists even if JS entry had no CSS imports
  const mainCssPath = path.join(assetsDir, "main.css");
  if (!checkOnly && !fs.existsSync(mainCssPath)) {
    fs.writeFileSync(mainCssPath, "", "utf8");
  }

  // 2. Compile Tailwind CSS v4 via @tailwindcss/node + @tailwindcss/oxide
  const cssSourcePath = path.join(srcDir, "index.css");
  const cssInput = fs.readFileSync(cssSourcePath, "utf8");

  const scanner = new Scanner({
    sources: [
      { base: frontendDir, pattern: "index.html", negated: false },
      { base: srcDir, pattern: "**/*.{js,jsx}", negated: false },
    ],
  });
  const candidates = scanner.scan();

  const compiler = await compile(cssInput, {
    base: srcDir,
    onDependency() {},
  });
  const builtCss = compiler.build(candidates);
  const finalCss = dev ? builtCss : optimize(builtCss, { minify: true }).code;

  if (!checkOnly) {
    fs.writeFileSync(path.join(assetsDir, "app.css"), finalCss, "utf8");

    // 3. Copy HTML, public assets, and generated images into dist/
    fs.copyFileSync(path.join(frontendDir, "index.html"), path.join(distDir, "index.html"));
    copyRecursive(path.join(frontendDir, "public"), distDir);
    copyRecursive(path.join(__dirname, "src", "assets"), path.join(distDir, "src", "assets"));
  }

  return Date.now() - start;
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  const checkOnly = process.argv.includes("--check");
  buildFrontend({ checkOnly, dev: false })
    .then((ms) => {
      console.log(checkOnly ? `JS/CSS check passed in ${ms}ms` : `Frontend built to frontend/dist in ${ms}ms`);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
