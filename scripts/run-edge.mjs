import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(rootDir, "dist");

function findEdgeBinary() {
    if (process.env.EDGE_BINARY) {
        return process.env.EDGE_BINARY;
    }

    const candidates =
        process.platform === "win32"
            ? [
                  path.join(process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)", "Microsoft", "Edge", "Application", "msedge.exe"),
                  path.join(process.env.PROGRAMFILES || "C:\\Program Files", "Microsoft", "Edge", "Application", "msedge.exe"),
                  process.env.LOCALAPPDATA
                      ? path.join(process.env.LOCALAPPDATA, "Microsoft", "Edge", "Application", "msedge.exe")
                      : null,
              ]
            : process.platform === "darwin"
              ? [
                    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
                    path.join(process.env.HOME || "", "Applications", "Microsoft Edge.app", "Contents", "MacOS", "Microsoft Edge"),
                ]
              : [
                    "/usr/bin/microsoft-edge",
                    "/usr/bin/microsoft-edge-stable",
                    "/usr/bin/microsoft-edge-beta",
                ];

    for (const candidate of candidates) {
        if (candidate && fs.existsSync(candidate)) {
            return candidate;
        }
    }

    return null;
}

if (!fs.existsSync(path.join(distDir, "manifest.json"))) {
    console.error("Extension build not found in dist/. Run `npm run build:dev:edge` or `npm run build:edge` first.");
    process.exit(1);
}

const edgeBinary = findEdgeBinary();
if (!edgeBinary) {
    console.error("Could not find Microsoft Edge executable. Set EDGE_BINARY to the path of msedge.");
    process.exit(1);
}

const isDebug = process.argv.includes("--debug");
const webExtBin = path.join(rootDir, "node_modules", ".bin", process.platform === "win32" ? "web-ext.cmd" : "web-ext");
const args = [
    "run",
    "--start-url",
    "https://www.bilibili.com",
    "-t",
    "chromium",
    "--chromium-binary",
    edgeBinary,
];

if (isDebug) {
    args.push("--args=--remote-debugging-port=9230");
}

const child = spawn(webExtBin, args, {
    cwd: distDir,
    stdio: "inherit",
    shell: process.platform === "win32",
});

child.on("exit", (code, signal) => {
    if (signal) {
        process.kill(process.pid, signal);
        return;
    }
    process.exit(code ?? 0);
});
