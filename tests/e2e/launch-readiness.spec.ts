import { test, expect, type Page } from "@playwright/test";

const email = process.env.LUNEXA_E2E_EMAIL;
const password = process.env.LUNEXA_E2E_PASSWORD;
const targetUsername = process.env.LUNEXA_E2E_TARGET_USERNAME;
const privateUsername = process.env.LUNEXA_E2E_PRIVATE_USERNAME;

async function signIn(page: Page) {
  test.skip(!email || !password, "Set LUNEXA_E2E_EMAIL and LUNEXA_E2E_PASSWORD for authenticated E2E tests.");
  await page.goto("/");
  await page.getByPlaceholder("Adres e-mail").fill(email!);
  await page.getByPlaceholder("Hasło").fill(password!);
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(page).toHaveURL(/\/home/);
}

test("public entry, terms and privacy pages render", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Zaloguj się" })).toBeVisible();
  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "Regulamin Lunexy" })).toBeVisible();
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Polityka prywatności" })).toBeVisible();
});

test("registration form links to legal documents", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Zarejestruj się" }).click();
  await expect(page.getByRole("link", { name: "Regulamin" })).toHaveAttribute("href", "/terms");
  await expect(page.getByRole("link", { name: "Politykę prywatności" })).toHaveAttribute("href", "/privacy");
});

test("authenticated user can open feed, map and inbox", async ({ page }) => {
  await signIn(page);
  await expect(page.getByPlaceholder("Co słychać?")).toBeVisible();
  await expect(page.getByRole("link", { name: "Znajdź" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Mapa" })).toBeVisible();
  await page.goto("/map");
  await expect(page.locator("main")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Znajdź miejsce lub adres" })).toBeVisible();
  await page.goto("/messages");
  await expect(page.getByRole("heading", { name: "Wiadomości" })).toBeVisible();
});

test("authenticated user can publish a text post", async ({ page }) => {
  await signIn(page);
  const marker = "E2E Lunexa " + Date.now();
  await page.getByPlaceholder("Co słychać?").fill(marker);
  await page.getByRole("button", { name: /opublikuj/i }).click();
  await expect(page.getByText(marker)).toBeVisible();
});

test("authenticated user can open another profile and follow it", async ({ page }) => {
  test.skip(!targetUsername, "Set LUNEXA_E2E_TARGET_USERNAME to a seeded public test account.");
  await signIn(page);
  await page.goto("/u/" + encodeURIComponent(targetUsername!));
  await expect(page.locator("main")).toBeVisible();
  const follow = page.getByRole("button", { name: /^obserwuj$/i });
  if (await follow.isVisible()) {
    await follow.click();
    await expect(page.getByRole("button", { name: /obserwujesz|prośba wysłana/i })).toBeVisible();
  }
});

test("private profile route is reachable and renders privacy state", async ({ page }) => {
  test.skip(!privateUsername, "Set LUNEXA_E2E_PRIVATE_USERNAME to a seeded private test account.");
  await signIn(page);
  await page.goto("/u/" + encodeURIComponent(privateUsername!));
  await expect(page.locator("main")).toBeVisible();
  await expect(page.getByText(/konto jest prywatne|profil prywatny|obserwuj/i).first()).toBeVisible();
});

test("user can open inbox and search for a conversation recipient", async ({ page }) => {
  test.skip(!targetUsername, "Set LUNEXA_E2E_TARGET_USERNAME to a seeded test account.");
  await signIn(page);
  await page.goto("/messages");
  await page.getByPlaceholder("Znajdź osobę po nazwie...").fill(targetUsername!);
  await expect(page.getByText("@" + targetUsername!).first()).toBeVisible();
});
