import { test, expect } from "@playwright/test";

const LIVE = {
  matchID: 701,
  matchDateTimeUTC: new Date().toISOString(),
  matchIsFinished: false,
  matchIsRunning: true,
  leagueShortcut: "pl",
  leagueName: "Premier League",
  team1: { teamName: "Accra United", teamIconUrl: "https://assets.example.test/accra.svg" },
  team2: { teamName: "Kumasi Stars", teamIconUrl: "https://assets.example.test/kumasi.svg" },
  matchResults: [{ resultOrderID: 1, pointsTeam1: 2, pointsTeam2: 1 }]
};

async function mockFeeds(page, includeLive = false) {
  await page.route("https://api.openligadb.de/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.includes("getavailableleagues")) {
      return route.fulfill({ json: [
        { leagueShortcut: "pl", leagueName: "Premier League", leagueSeason: 2026, sport: { sportId: 1 } },
        { leagueShortcut: "ucl", leagueName: "UEFA Champions League", leagueSeason: 2026, sport: { sportId: 1 } }
      ] });
    }
    const UPCOMING = { ...LIVE, matchID: 702, matchDateTimeUTC: new Date(Date.now() + 60 * 60 * 1000).toISOString(), matchIsRunning: false, matchResults: [] };
    return route.fulfill({ json: includeLive && url.pathname.includes("/pl/") ? [LIVE, UPCOMING] : [] });
  });
  await page.route("https://www.youtube-nocookie.com/**", route => route.fulfill({
    status: 200, contentType: "text/html", body: "<!doctype html><title>Official live player test</title>"
  }));
}

test.describe("PRYNCE SPORT one-screen live experience", () => {
  test("opens directly on the live player with no navigation or promotional directories", async ({ page }) => {
    await mockFeeds(page);
    await page.goto("/");
    await expect(page.locator("#home-sportytv-frame")).toBeVisible();
    await expect(page.locator("#home-match-cards")).toBeVisible();
    await expect(page.locator(".home-tv-switch")).toBeVisible();
    await expect(page.locator(".fan-access-dock")).toHaveCount(0);
    await expect(page.locator(".home-premium-sports")).toHaveCount(1);
    const liveBeforePremium = await page.locator(".home-live-matches").evaluate((node) =>
      Boolean(node.compareDocumentPosition(document.querySelector(".home-premium-sports")) & Node.DOCUMENT_POSITION_FOLLOWING));
    expect(liveBeforePremium).toBe(true);
    await expect(page.locator(".home-watch-actions")).toHaveCount(0);
    await expect(page.locator("main > section")).toHaveCount(1);
  });

  test("shows only provider-confirmed live games with real team artwork", async ({ page }) => {
    await mockFeeds(page, true);
    await page.route("https://assets.example.test/**", route => route.fulfill({
      status: 200, contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><circle cx="24" cy="24" r="22"/></svg>'
    }));
    await page.goto("/");
    const card = page.locator("#home-match-cards .home-match-card");
    await expect(card).toHaveCount(1);
    await expect(card).toContainText("LIVE NOW");
    await expect(card).toContainText("Accra United");
    await expect(card).toContainText("Kumasi Stars");
    await expect(card.locator("img.home-team-art")).toHaveCount(2);
    await expect(page.locator("#home-match-status")).toHaveText("1 LIVE NOW");
    await expect(card.getByRole("button", { name: /OPEN LIVE TV PLAYER/ })).toBeVisible();
  });

  test("switches official Ghana TV channels inside the same homepage player", async ({ page }) => {
    await mockFeeds(page);
    await page.goto("/");
    const frame = page.locator("#home-sportytv-frame");
    const homeUrl = page.url();
    await page.getByRole("button", { name: /MAX TV GHANA LIVE/ }).click();
    await expect(frame).toHaveAttribute("src", /embed\/live_stream\?channel=UCj46FV4TFrJncXCshjBbg3w/);
    await expect(page).toHaveURL(homeUrl);
    await page.getByRole("button", { name: /TV3 GHANA LIVE/ }).click();
    await expect(frame).toHaveAttribute("src", "https://3news.com/live/tv3");
    await expect(page).toHaveURL(homeUrl);
  });

  test("offers full-screen viewing and one-tap live refresh", async ({ page }) => {
    await mockFeeds(page);
    await page.goto("/");
    await expect(page.locator("#home-fullscreen")).toBeVisible();
    await expect(page.locator("#home-refresh-matches")).toBeVisible();
    await page.locator("#home-refresh-matches").click();
    await expect(page.locator("#home-match-status")).toBeVisible();
  });
});

test.describe("PRYNCE SPORT big-screen player preservation", () => {
  test("keeps ten broadcaster cards, artwork and keyboard remote navigation", async ({ page }) => {
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin === "http://127.0.0.1:4173") return route.continue();
      return route.abort();
    });
    await page.goto("/player.html");
    const choices = page.locator(".channel-choice");
    await expect(choices).toHaveCount(10);
    await expect(page.locator(".channel-card-art")).toHaveCount(10);
    await choices.nth(0).focus();
    await page.keyboard.press("ArrowRight");
    await expect(choices.nth(1)).toBeFocused();
  });
});
