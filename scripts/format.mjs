#!/usr/bin/env node
/**
 * Issue #1151 — consistent formatting command.
 *
 * Usage:
 *   node scripts/format.mjs                 # format changed/untracked files
 *   node scripts/format.mjs --all           # format the whole repository
 *   node scripts/format.mjs --check [--all] # verify without writing
 *   node scripts/format.mjs <paths...>      # explicit files or directories
 *
 * Prettier is used when it is installed locally (matching .prettierrc.json).
 * The repository still has to work without installing new dependencies, so a
 * zero-dependency fallback enforces the documented baseline: UTF-8, LF line
 * endings, two-space indentation (no leading tabs), no trailing whitespace
 * outside Markdown, and a single final newline.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import process from "node:process";

const TEXT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".css",
  ".md",
  ".yml",
  ".yaml",
  ".html",
]);

const IGNORED_DIRS = new Set([
  ".git",
  ".next",
  "node_modules",
  "out",
  "build",
  "coverage",
  "test-results",
  "playwright-report",
  ".vercel",
  "public",
]);

const IGNORED_FILES = new Set(["package-lock.json", "src/types/api.generated.ts"]);

const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
const allFiles = args.includes("--all");
const explicit = args.filter((arg) => !arg.startsWith("--"));

function toPosix(filePath) {
  return filePath.split(path.sep).join("/");
}

function isIgnored(relativePath) {
  const posix = toPosix(relativePath);
  return IGNORED_FILES.has(posix) || posix.split("/").some((part) => IGNORED_DIRS.has(part));
}

function isTextFile(filePath) {
  return TEXT_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

function runGit(gitArgs) {
  const result = spawnSync("git", gitArgs, { encoding: "utf8" });
  if (result.status !== 0) return [];
  return result.stdout.split(/\r?\n/).filter(Boolean);
}

function changedFiles() {
  const names = new Set([
    ...runGit(["diff", "--name-only"]),
    ...runGit(["diff", "--cached", "--name-only"]),
    ...runGit(["ls-files", "--others", "--exclude-standard"]),
  ]);
  return [...names];
}

function walk(dir, results) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name), results);
    } else if (entry.isFile()) {
      results.push(path.join(dir, entry.name));
    }
  }
}

function collectFiles() {
  const candidates = [];
  if (explicit.length > 0) {
    for (const target of explicit) {
      const resolved = path.resolve(target);
      if (!existsSync(resolved)) continue;
      if (statSync(resolved).isDirectory()) walk(resolved, candidates);
      else candidates.push(resolved);
    }
  } else if (allFiles) {
    walk(process.cwd(), candidates);
  } else {
    candidates.push(...changedFiles().map((file) => path.resolve(file)));
  }

  const unique = new Set();
  for (const file of candidates) {
    const relative = path.relative(process.cwd(), file);
    if (!relative || relative.startsWith("..") || isIgnored(relative) || !isTextFile(file)) {
      continue;
    }
    if (!existsSync(file) || !statSync(file).isFile()) continue;
    unique.add(file);
  }
  return [...unique].sort();
}

function localPrettier() {
  const bin = process.platform === "win32"
    ? path.join("node_modules", ".bin", "prettier.cmd")
    : path.join("node_modules", ".bin", "prettier");
  return existsSync(bin) ? bin : null;
}

const files = collectFiles();

if (files.length === 0) {
  console.log("No matching files to format.");
  process.exit(0);
}

const prettier = localPrettier();
if (prettier) {
  const prettierArgs = checkOnly ? ["--check"] : ["--write"];
  const result = spawnSync(prettier, [...prettierArgs, ...files], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  process.exit(result.status ?? 1);
}

function isMarkdown(file) {
  return path.extname(file).toLowerCase() === ".md";
}

function normalize(file, original) {
  const eolNormalized = original.replace(/\r\n?/g, "\n");
  let next = eolNormalized;

  if (!isMarkdown(file)) {
    next = next
      .split("\n")
      .map((line) => line.replace(/[ \t]+$/, ""))
      .join("\n");
  }

  // Enforce two-space indentation for leading tabs (no-op for current files).
  next = next
    .split("\n")
    .map((line) => line.replace(/^\t+/, (tabs) => "  ".repeat(tabs.length)))
    .join("\n");

  if (next.length > 0) {
    next = `${next.replace(/\n+$/, "")}\n`;
  }
  return next;
}

let changedCount = 0;
let violationCount = 0;

for (const file of files) {
  const original = readFileSync(file, "utf8");
  const next = normalize(file, original);
  const changed = next !== original;
  // On Windows git may check files out with CRLF; only content-level changes
  // (trailing whitespace, tabs, final newline) count as fallback violations.
  const semanticChange = changed && normalize(file, original.replace(/\r\n?/g, "\n")) !== original.replace(/\r\n?/g, "\n");

  if (!changed) continue;

  if (checkOnly) {
    if (semanticChange || !original.includes("\r\n")) {
      violationCount += 1;
      console.error(`needs formatting: ${toPosix(path.relative(process.cwd(), file))}`);
    }
    continue;
  }

  writeFileSync(file, next, "utf8");
  changedCount += 1;
}

if (checkOnly) {
  if (violationCount > 0) {
    console.error(`\n${violationCount} file(s) need formatting. Run: npm run format`);
    process.exit(1);
  }
  console.log(`Formatting check passed (${files.length} file(s) checked).`);
} else {
  console.log(
    changedCount > 0
      ? `Formatted ${changedCount} file(s).`
      : `All ${files.length} file(s) already follow the formatting standard.`,
  );
}
