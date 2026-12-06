import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import {
  publicSkills,
  findPublicSkill,
  publicSkillOptions,
} from "../lib/public-skills";
import { parseSkill, skillFor } from "../lib/skills";

async function main() {
  const skills = publicSkills();
  assert.equal(skills.length, 3);
  assert.equal(findPublicSkill("../wechat-cover"), null);
  for (const skill of skills) {
    assert.equal(parseSkill(skill.source).name, skill.slug);
    assert.equal(
      (await skillFor("unused", "unused", skill.id)).body,
      skill.body,
    );
    assert(!("source" in publicSkillOptions().find((s) => s.id === skill.id)!));
  }
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({
    baseURL: "http://localhost:3000",
    viewport: { width: 1440, height: 1000 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  const errors: string[] = [];
  const mutations: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      new URL(r.url()).pathname.startsWith("/api/") &&
      !["GET", "HEAD"].includes(r.method())
    )
      mutations.push(r.url());
  });
  try {
    await mkdir("test-results/public-skills", { recursive: true });
    const response = await page.goto("/skills");
    assert.equal(response?.status(), 200);
    await expect(page.locator(".public-skill-card")).toHaveCount(3);
    await expect(page.locator("#public-skill-detail")).toHaveCount(0);
    const tops = await page
      .locator(".public-skill-card")
      .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().top));
    assert(
      tops.every((y) => Math.abs(y - tops[0]) < 1),
      "desktop skills must share one row",
    );
    for (const skill of skills) {
      const cover = await context.request.get(skill.cover);
      assert.equal(cover.status(), 200);
      assert.match(cover.headers()["content-type"], /image\/webp/);
    }
    for (const skill of skills) {
      await page
        .getByRole("button", {
          name: `查看${skill.displayName}详情`,
          exact: true,
        })
        .click();
      await expect(page.locator("#public-skill-name")).toContainText(
        skill.displayName,
      );
      await expect(page.getByRole("dialog")).toBeVisible();
      if (skill === skills[0])
        await page.screenshot({
          path: "test-results/public-skills/modal-desktop.png",
        });
      await expect(page).toHaveURL(new RegExp(`skill=${skill.name}`));
      assert.equal(
        await page.evaluate(() => document.body.style.overflow),
        "hidden",
      );
      await page.getByRole("tab", { name: "规则正文" }).click();
      await expect(page.locator(".public-skill-rules")).toContainText(
        "view_image",
      );
      await page.getByRole("tab", { name: "示例指令" }).click();
      await page.getByRole("button", { name: "复制示例指令" }).click();
      assert.equal(
        await page.evaluate(() => navigator.clipboard.readText()),
        skill.example,
      );
      const downloaded = await context.request.get(
        `/api/public/skills/${skill.name}/download`,
      );
      assert.equal(downloaded.status(), 200);
      assert.equal(await downloaded.text(), skill.source);
      assert.match(downloaded.headers()["content-disposition"], /attachment/);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(
        page.getByRole("button", {
          name: `查看${skill.displayName}详情`,
          exact: true,
        }),
      ).toBeFocused();
    }
    await page.goto("/skills?skill=brand-identity-suite");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "关闭技能详情" }).click();
    await expect(page).toHaveURL(/\/skills$/);
    await page.getByLabel("搜索公开技能").fill("电商");
    await page
      .getByRole("button", { name: "查看电商产品套图详情", exact: true })
      .click();
    await page.goBack();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByLabel("搜索公开技能")).toHaveValue("电商");
    await page.goForward();
    await expect(page.getByRole("dialog")).toBeVisible();
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press("Tab");
      assert(
        await page.evaluate(() =>
          Boolean(document.activeElement?.closest("dialog")),
        ),
        "focus must stay inside the modal",
      );
    }
    await page.mouse.click(5, 5);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.getByLabel("搜索公开技能").fill("不匹配的关键词");
    await expect(
      page.getByText("没有找到匹配的技能，试试其他关键词。"),
    ).toBeVisible();
    await page.getByLabel("搜索公开技能").fill("");
    await page.getByRole("link", { name: "使用此技能" }).last().click();
    await expect(page.locator(".selected-skill")).toContainText("创意海报设计");
    await page.getByRole("button", { name: "选择 Skill", exact: true }).click();
    await expect(page.locator(".skill-select")).toHaveCount(3);
    await expect(
      page.locator(".skill-upload").filter({ hasText: "上传" }),
    ).toHaveCount(0);
    await page
      .locator(".skill-select")
      .filter({ hasText: "品牌视觉全案" })
      .click();
    await expect(page.locator(".selected-skill")).toContainText("品牌视觉全案");
    await page
      .getByRole("textbox", { name: "生图提示词", exact: true })
      .fill("/");
    await expect(page.getByRole("option")).toHaveCount(3);
    await expect(
      page.getByRole("option").filter({ hasText: "创意海报设计" }),
    ).toContainText("公开技能");
    assert(!page.url().includes("/auth/"));
    await page.goto("/skills");
    await expect(page.getByLabel("搜索公开技能")).toBeEditable();
    await page.getByLabel("搜索公开技能").fill("电商");
    await expect(page.locator(".public-skill-card")).toHaveCount(1);
    await page.getByLabel("搜索公开技能").fill("");
    await expect(page.locator(".public-skill-card")).toHaveCount(3);
    await page
      .locator(".public-skill-preview img")
      .evaluateAll((images) =>
        Promise.all(
          images.map((image) => (image as HTMLImageElement).decode()),
        ),
      );
    await mkdir("test-results/public-skills", { recursive: true });
    await page.screenshot({
      path: "test-results/public-skills/desktop.png",
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    const grid = page.locator(".public-skills-grid");
    assert(await grid.evaluate((n) => n.scrollWidth > n.clientWidth));
    await grid.evaluate((n) => (n.scrollLeft = n.scrollWidth));
    await page
      .getByRole("button", { name: "查看创意海报设计详情", exact: true })
      .click();
    await expect(page.locator("#public-skill-name")).toContainText(
      "创意海报设计",
    );
    await page.screenshot({
      path: "test-results/public-skills/modal-mobile.png",
    });
    await expect(
      page.getByRole("dialog").getByRole("link", { name: "使用此技能" }),
    ).toBeInViewport();
    assert(
      await page
        .getByRole("dialog")
        .evaluate((n) => n.scrollWidth <= n.clientWidth),
    );
    await page.getByRole("button", { name: "关闭技能详情" }).click();
    await grid.evaluate((n) => (n.scrollLeft = 0));
    await page.screenshot({
      path: "test-results/public-skills/mobile.png",
      fullPage: true,
    });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    );
    assert.equal((await context.request.get("/api/skills")).status(), 401);
    assert.equal(
      (await context.request.get("/api/public/skills/unknown")).status(),
      404,
    );
    assert.deepEqual(errors, []);
    assert.deepEqual(mutations, []);
    console.log(
      "PASS public catalog/parser/resolution, anonymous browse/copy/download/select, private API isolation, responsive layout, no writes",
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
