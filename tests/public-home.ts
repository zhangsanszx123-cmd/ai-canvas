import { strict as assert } from "node:assert";
import { chromium, expect as baseExpect } from "@playwright/test";
const expect = baseExpect.configure({ timeout: 30000 });
async function main() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  try {
    await page.goto("http://localhost:3000/");
    await expect(page).toHaveURL("http://localhost:3000/");
    await expect(
      page.getByRole("link", { name: "登录", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "选择创作模式" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "选择 Skill", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "精选案例", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".showcase-card")).toHaveCount(5);
    await expect(page.getByText("最近项目", { exact: true })).toHaveCount(0);
    const composer = (await page
      .locator(".gallery-creation .composer")
      .boundingBox())!;
    const main = (await page.locator(".gallery-content").boundingBox())!;
    assert(
      Math.abs(composer.x + composer.width / 2 - (main.x + main.width / 2)) < 2,
      "Core creation input must be centered in the main area beside the sidebar",
    );
    assert(composer.width >= 800, "Desktop creation input remains prominent");
    const showcase = (await page.locator(".showcase").boundingBox())!;
    assert(
      composer.x > showcase.x + 20,
      "Centered creation input has space on either side within the gallery width",
    );
    assert(
      composer.width <= 1280 &&
        composer.width < showcase.width &&
        composer.height < 200,
      "Desktop creation input stays wide, compact and narrower than the gallery",
    );
    await expect(
      page.getByRole("complementary", { name: "创作导航" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "首页", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      page.getByRole("link", { name: "查看全部", exact: true }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: "Agent 创作", exact: true }).click();
    await expect(page.locator(".showcase-card")).toHaveCount(2);
    await page.getByRole("button", { name: "生图探索", exact: true }).click();
    await expect(page.locator(".showcase-card")).toHaveCount(3);
    await page.getByRole("button", { name: "全部作品", exact: true }).click();
    await expect(page.locator(".project-delete")).toHaveCount(0);
    assert.equal(
      (
        await page.request.get("http://localhost:3000/api/public/projects")
      ).status(),
      200,
    );
    assert.equal(
      (await page.request.get("http://localhost:3000/api/projects")).status(),
      401,
    );
    assert.equal(
      (
        await page.request.post("http://localhost:3000/api/projects", {
          headers: { Origin: "http://localhost:3000" },
          data: {},
        })
      ).status(),
      401,
    );
    await page.goto("http://localhost:3000/protected");
    await expect(
      page.getByRole("button", { name: "选择创作模式" }),
    ).toBeVisible();
    await expect(page).toHaveURL(/protected/);
    await page.goto("http://localhost:3000/projects");
    await expect(page).toHaveURL(/\/projects$/);
    await expect(
      page.getByRole("heading", { name: "全部项目", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("complementary", { name: "创作导航" }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "主导航" })
        .getByRole("link", { name: "全部项目", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      page.getByRole("link", { name: "首页", exact: true }),
    ).not.toHaveAttribute("aria-current", "page");
    await page.goto("http://localhost:3000/");
    await page.locator("textarea").fill("游客测试，不创建生成任务");
    await page.getByRole("button", { name: "发送并生成图片" }).click();
    await expect(page).toHaveURL(/auth\/login/);
    await page.goto("http://localhost:3000/");
    await page.getByRole("button", { name: "选择 Skill", exact: true }).click();
    await expect(page).toHaveURL(/auth\/login/);
    await page.goto("http://localhost:3000/");
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator(".gallery-creation .composer")).toBeVisible();
    const mobileComposer = (await page
      .locator(".gallery-creation .composer")
      .boundingBox())!;
    assert(
      Math.abs(mobileComposer.x + mobileComposer.width / 2 - 195) < 2,
      "Mobile input stays centered",
    );
    const mobileShowcase = (await page.locator(".showcase").boundingBox())!;
    assert(
      Math.abs(mobileComposer.width - mobileShowcase.width) < 2,
      "Mobile creation input and gallery have equal widths",
    );
    await page.getByRole("button", { name: "打开导航", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "收起导航", exact: true }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(
      page.getByRole("link", { name: "登录", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "登录", exact: true }).focus();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "打开导航", exact: true }),
    ).toBeFocused();
    await expect(
      page.getByRole("complementary", { name: "创作导航" }),
    ).toBeHidden();
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    console.log(
      "PASS Chrome anonymous home, legacy home and project list, visible Agent/Skill, read-only guest controls, private API protection, send/Skill login gate and mobile bounds",
    );
  } finally {
    await browser.close();
  }
}
void main().catch((e) => {
  console.error(e.name, e.message);
  process.exitCode = 1;
});
