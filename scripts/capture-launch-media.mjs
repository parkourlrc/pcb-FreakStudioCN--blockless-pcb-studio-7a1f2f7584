import { spawnSync } from "node:child_process";
import { copyFile, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const root = path.resolve(import.meta.dirname, "..");
const mediaDir = path.join(root, "docs", "media");
const comparisonDir = path.join(mediaDir, "comparison");
const videoTempDir = path.join(mediaDir, ".launch-video-tmp");
const baseUrl = process.env.BLOCKLESS_BASE_URL ?? "http://127.0.0.1:5173";
const screenshotsOnly = process.argv.includes("--screenshots-only");

async function openEnglishWorkspace(context) {
  await context.addInitScript(() => window.localStorage.setItem("blockless-pcb-locale", "en"));
  const page = await context.newPage();
  await page.goto(baseUrl);
  await page.getByRole("heading", { name: "Modular PCB design workstation" }).waitFor();
  return page;
}

async function generateDefaultProject(page) {
  await page.getByRole("button", { name: "Generate board", exact: true }).click();
  await page.getByRole("heading", { name: "Generate", exact: true }).waitFor({ timeout: 12_000 });
  await page.waitForTimeout(700);
}

async function captureScreenshots(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 920 }, deviceScaleFactor: 1 });
  const page = await openEnglishWorkspace(context);
  await generateDefaultProject(page);
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(comparisonDir, "after-workbench.png") });

  await page.getByRole("button", { name: "Interactive sketch", exact: true }).click();
  await page.getByRole("button", { name: "3D drag", exact: true }).click();
  await page.locator(".three-host canvas").waitFor();
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(mediaDir, "workbench-3d.png") });

  await page.getByRole("button", { name: "KiCad output", exact: true }).click();
  await page.getByRole("button", { name: "3D appearance", exact: true }).click();
  await page.locator(".kicad-appearance-view").waitFor();
  await page.waitForTimeout(500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(mediaDir, "kicad-render.png") });

  await context.close();
}

async function captureVideo(browser) {
  await rm(videoTempDir, { recursive: true, force: true });
  await mkdir(videoTempDir, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    recordVideo: { dir: videoTempDir, size: { width: 1280, height: 720 } },
  });
  const page = await openEnglishWorkspace(context);
  const video = page.video();

  await page.waitForTimeout(900);
  await page.getByRole("button", { name: "Public library", exact: true }).click();
  await page.getByRole("heading", { name: "12 ready-to-open product projects" }).waitFor();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: /Long-range environmental node Field sensing/ }).click();
  await page.waitForTimeout(900);
  await generateDefaultProject(page);
  await page.waitForTimeout(1000);

  await page.getByRole("button", { name: "Interactive sketch", exact: true }).click();
  await page.getByRole("button", { name: "Top sketch routes", exact: true }).click();
  await page.waitForTimeout(1000);
  await page.getByRole("button", { name: "3D drag", exact: true }).click();
  const canvas = page.locator(".three-host canvas");
  await canvas.waitFor();
  await page.waitForTimeout(1200);
  const box = await canvas.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width * 0.68, box.y + box.height * 0.48);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.46, box.y + box.height * 0.34, { steps: 18 });
    await page.mouse.up();
  }
  await page.waitForTimeout(1400);

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const checks = page.getByRole("heading", { name: "BOM / checks / export" });
  await checks.scrollIntoViewIfNeeded();
  await page.waitForTimeout(2200);
  await page.getByRole("heading", { name: "PCB to CNC toolpaths" }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(1800);

  await context.close();
  const recordedPath = await video.path();
  const webmPath = path.join(videoTempDir, "launch-demo.webm");
  const mp4Path = path.join(mediaDir, "launch-demo.mp4");
  await copyFile(recordedPath, webmPath);

  const conversion = spawnSync(
    "ffmpeg",
    ["-y", "-ss", "0.8", "-i", webmPath, "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4Path],
    { cwd: root, stdio: "inherit" },
  );
  if (conversion.status !== 0) {
    throw new Error(`ffmpeg conversion failed with exit code ${conversion.status}`);
  }
  await rm(videoTempDir, { recursive: true, force: true });
}

await mkdir(comparisonDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  await captureScreenshots(browser);
  if (!screenshotsOnly) await captureVideo(browser);
} finally {
  await browser.close();
}

console.log(screenshotsOnly
  ? "Captured visual QA screenshots"
  : "Captured screenshots and docs/media/launch-demo.mp4");
