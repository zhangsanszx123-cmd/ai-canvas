import { strict as assert } from "node:assert";
import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

async function main() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({
    baseURL: "http://localhost:3000",
    viewport: { width: 1440, height: 1000 },
  });
  const page = await context.newPage();
  const id = "f576ba25-96f5-469f-a955-18f877248cd0";
  const errors: string[] = [];
  const writes: string[] = [];
  page.on("request", (r) => {
    if (
      new URL(r.url()).pathname.startsWith("/api/") &&
      !["GET", "HEAD"].includes(r.method())
    )
      writes.push(r.url());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto("/");
    const gallery = page.locator(".showcase");
    await expect(gallery.locator(".showcase-card")).toHaveCount(5);
    await expect(gallery.locator(".showcase-card").first()).toHaveAttribute(
      "href",
      `/canvas?projectId=${id}`,
    );
    await expect(
      gallery.getByRole("link", { name: /体验案例：山隙 SHANXI/ }),
    ).toHaveAttribute("href", `/canvas?projectId=${id}`);
    await expect(gallery.getByText("山间来信", { exact: true })).toHaveCount(0);
    await expect(
      gallery.locator(`a[href="/canvas?projectId=${id}"] img`),
    ).toHaveAttribute("src", /9125067b-f4a2-422f-ba66-2ee952795562/);
    await page.getByRole("button", { name: "Agent 创作", exact: true }).click();
    await expect(gallery.locator(".showcase-card")).toHaveCount(3);
    await page.getByRole("button", { name: "生图探索", exact: true }).click();
    await expect(gallery.locator(".showcase-card")).toHaveCount(2);
    const response = await context.request.get(`/api/public/projects/${id}`);
    assert.equal(response.status(), 200);
    const project = await response.json();
    assert.equal(project.images.length, 3);
    const baseId = project.images[0].asset.id;
    for (const image of project.images.slice(1))
      assert(image.references.some((ref: { id: string }) => ref.id === baseId));
    await page.goto("/skills?skill=brand-identity-suite");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const link = dialog.getByRole("link", { name: /真实 Skill 案例/ });
    await expect(link).toHaveAttribute("href", `/canvas?projectId=${id}`);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`projectId=${id}`));
    await expect(page.locator(".react-flow__node")).toHaveCount(3);
    const note = page.locator(".case-creation-note");
    await expect(note).toHaveAttribute("open", "");
    await expect(note.locator(".case-creation-steps li")).toHaveCount(4);
    await expect(note).toContainText("隙光");
    await expect(
      note.getByRole("link", { name: "品牌视觉全案" }),
    ).toHaveAttribute("href", "/skills?skill=brand-identity-suite");
    await expect(note.locator(".case-creation-outputs button")).toHaveCount(3);
    await note
      .getByRole("button", { name: "查看案例作品：户外生活场景" })
      .click();
    await expect(page.getByRole("dialog", { name: "图片预览" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.locator(".case-creation-note > summary").click();
    await expect(note).not.toHaveAttribute("open", "");
    await page.getByRole("button", { name: "创作说明", exact: true }).click();
    await expect(note).toHaveAttribute("open", "");
    await mkdir("test-results/case-creation", { recursive: true });
    await expect(
      note.getByRole("heading", { name: "需求", exact: true }),
    ).toBeInViewport();
    await page.screenshot({ path: "test-results/case-creation/desktop.png" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "画布", exact: true }).click();
    await page.getByRole("button", { name: "创作说明", exact: true }).click();
    await expect(note).toBeVisible();
    await expect(
      page.getByRole("complementary", { name: "生成对话" }),
    ).toHaveClass(/mobile-active/);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    );
    await page.screenshot({ path: "test-results/case-creation/mobile.png" });
    await page.goto("/canvas?projectId=73948a76-fb44-4604-9dbd-bb06abd70a21");
    await expect(page.locator(".guest-workspace")).toBeVisible();
    await expect(page.locator(".case-creation-note")).toHaveCount(0);
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
    console.log(
      "PASS five curated cases with SHANXI first, real reference links, creation note/preview/collapse, mobile entry, no writes, no note on unrelated project",
    );
  } finally {
    await context.close();
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
