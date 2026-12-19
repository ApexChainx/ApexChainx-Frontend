import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const APP_DIR = path.resolve(process.cwd(), "src", "app");

function findRouteDirectories(directory: string): string[] {
  const entries = readdirSync(directory, { withFileTypes: true });
  const directories: string[] = [];

  if (entries.some((entry) => entry.isFile() && entry.name === "page.tsx")) {
    directories.push(directory);
  }

  for (const entry of entries) {
    if (entry.isDirectory()) {
      directories.push(...findRouteDirectories(path.join(directory, entry.name)));
    }
  }

  return directories;
}

const routeDirectories = findRouteDirectories(APP_DIR);

describe("route segment state coverage (#1152, #1153)", () => {
  it("has an error boundary alongside every route segment", () => {
    const missing = routeDirectories.filter(
      (directory) => !existsSync(path.join(directory, "error.tsx")),
    );

    expect(missing).toEqual([]);
  });

  it("has a loading boundary alongside every route segment", () => {
    const missing = routeDirectories.filter(
      (directory) => !existsSync(path.join(directory, "loading.tsx")),
    );

    expect(missing).toEqual([]);
  });
});
