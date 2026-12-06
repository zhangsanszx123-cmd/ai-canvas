import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";

// Read-only browser check against an existing public example; no test records.
async function main() {
  const id = process.argv[2];
  assert(id, "Pass an existing public project ID");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    const base = process.env.TEST_BASE_URL || "http://localhost:3000";
    const api = `${base}/api/public/projects/${id}`;
    const before = await (await page.request.get(api)).json();
    assert(before.images.length, "Project must contain an image");
    const writes: string[] = [];
    page.on("request", (request) => {
      if (
        new URL(request.url()).pathname.startsWith("/api/") &&
        !["GET", "HEAD", "OPTIONS"].includes(request.method())
      )
        writes.push(request.method() + " " + new URL(request.url()).pathname);
    });
    await page.goto(`${base}/canvas?projectId=${id}`);
    await expect(
      page.getByText("体验模式 · 修改不保存", { exact: true }),
    ).toBeVisible();
    const prompted = before.images.find(
      (image: { prompt: string | null }) => image.prompt,
    );
    if (prompted) {
      const prompt = page
        .getByRole("region", { name: "创作提示词" })
        .filter({ has: page.getByText(prompted.prompt, { exact: true }) })
        .first();
      await expect(prompt).toBeVisible();
      await prompt.getByRole("button", { name: "展开完整提示词" }).click();
      await expect(prompt.locator(".guest-prompt-text")).not.toHaveClass(
        /collapsed/,
      );
      await prompt
        .getByRole("button", { name: "复制提示词", exact: true })
        .click();
      await expect(prompt.getByRole("status")).toHaveText("已复制");
      await prompt.getByRole("button", { name: "收起提示词" }).click();
      await expect(prompt.locator(".guest-prompt-text")).toHaveClass(
        /collapsed/,
      );
    }
    for (const image of before.images) {
      for (const reference of image.references) {
        const response = await page.request.get(
          base + reference.url + "?preview=1",
        );
        assert.equal(
          response.status(),
          200,
          "Public reference image is readable",
        );
        assert.match(response.headers()["content-type"], /^image\//);
      }
    }
    const node = page.locator(
      `.react-flow__node[data-id="${before.images[0].id}"]`,
    );
    await expect(node).toBeVisible();
    const initial = await node.getAttribute("style");
    const box = (await node.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.65);
    await page.mouse.down();
    await page.mouse.move(
      box.x + box.width / 2 + 60,
      box.y + box.height * 0.65 + 40,
      { steps: 10 },
    );
    await page.mouse.up();
    await expect.poll(() => node.getAttribute("style")).not.toBe(initial);
    const moved = (await node.boundingBox())!;
    const handle = node.locator(".image-resize-handle").last();
    const corner = (await handle.boundingBox())!;
    await page.mouse.move(
      corner.x + corner.width / 2,
      corner.y + corner.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
      corner.x + corner.width / 2 + 50,
      corner.y + corner.height / 2 + 50,
      { steps: 10 },
    );
    await page.mouse.up();
    await expect
      .poll(async () => (await node.boundingBox())!.width)
      .toBeGreaterThan(moved.width + 10);
    const resized = (await node.boundingBox())!;
    assert(
      Math.abs(resized.width / resized.height - box.width / box.height) < 0.03,
      "Resize keeps aspect ratio",
    );
    const divider = page.getByRole("separator", { name: "调整对话面板宽度" });
    const separator = (await divider.boundingBox())!;
    await page.mouse.move(separator.x + separator.width / 2, separator.y + 300);
    await page.mouse.down();
    await page.mouse.move(separator.x - 80, separator.y + 300, { steps: 10 });
    await page.mouse.up();
    await expect
      .poll(async () => Number(await divider.getAttribute("aria-valuenow")))
      .toBeGreaterThan(400);
    await divider.focus();
    await page.keyboard.press("ArrowLeft");
    await expect
      .poll(async () => Number(await divider.getAttribute("aria-valuenow")))
      .toBeGreaterThan(440);
    await page.getByRole("button", { name: "重置布局", exact: true }).click();
    await expect(divider).toHaveAttribute("aria-valuenow", "360");
    await expect(node).toHaveAttribute("style", initial!);
    const after = await (await page.request.get(api)).json();
    assert.deepEqual(
      after,
      before,
      "Public project layout is unchanged on server",
    );
    assert.deepEqual(writes, [], "Experience sends no API writes");
    await page.reload();
    await expect(node).toHaveAttribute("style", initial!);
    await mkdir("test-results/public-experience", { recursive: true });
    await page.screenshot({
      path: "test-results/public-experience/desktop.png",
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(
      page.getByText("体验模式 · 修改不保存", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "重置布局", exact: true }),
    ).toBeVisible();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      "No mobile horizontal overflow",
    );
    await page.screenshot({
      path: "test-results/public-experience/mobile.png",
    });
    await page.getByRole("button", { name: "对话", exact: true }).click();
    if (prompted) {
      await expect(
        page.getByRole("region", { name: "创作提示词" }).first(),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "展开完整提示词" })
        .first()
        .click();
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        "Expanded mobile prompt does not overflow",
      );
    }
    await page.screenshot({
      path: "test-results/public-experience/mobile-process.png",
    });
    console.log(
      "PASS guest drag, proportional resize, panel drag/keyboard, reset/reload, no writes and mobile layout",
    );
  } finally {
    await browser.close();
  }
}
void main();
