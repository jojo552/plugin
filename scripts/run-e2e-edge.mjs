import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rawArgs = process.argv.slice(2);
const skipBuild = rawArgs.includes("--no-build");
const extraArgs = rawArgs.filter((arg) => arg !== "--no-build");
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
const playwrightBin = path.join(rootDir, "node_modules", ".bin", process.platform === "win32" ? "playwright.cmd" : "playwright");

if (!skipBuild) {
    const buildResult = spawnSync(npmCmd, ["run", "build:dev:edge"], {
        cwd: rootDir,
        stdio: "inherit",
        shell: process.platform === "win32",
    });
    if (buildResult.status !== 0) {
        process.exit(buildResult.status ?? 1);
    }
}

const playwrightArgs = ["test"];
if (extraArgs.length > 0) {
    playwrightArgs.push(...extraArgs);
} else {
    playwrightArgs.push("--grep-invert", "@real|@local-server");
}

const testResult = spawnSync(playwrightBin, playwrightArgs, {
    cwd: rootDir,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: {
        ...process.env,
        BSB_E2E_CHANNEL: process.env.BSB_E2E_CHANNEL || "msedge",
    },
});

process.exit(testResult.status ?? 1);
