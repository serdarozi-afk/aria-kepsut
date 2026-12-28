import { test, expect } from "@playwright/test";

// Giriş (Firebase) ve Google E-Tablosu OAuth kapıları nedeniyle E2E testleri geçici olarak devre dışı.
test.skip(true, "Giriş ve Google E-Tablosu bağlantısı gerektiriyor");

test("sends and persists a team chat message", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sohbet" }).click();
  await page.getByLabel("Mesajınız").fill("Toplantı saat 14:00'te.");
  await page.getByRole("button", { name: "Mesajı gönder" }).click();

  await expect(page.getByText("Toplantı saat 14:00'te.")).toBeVisible();
  await expect(page.getByRole("article").getByText("Ece Aydın", { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Sohbet" }).click();
  await expect(page.getByText("Toplantı saat 14:00'te.")).toBeVisible();
});
