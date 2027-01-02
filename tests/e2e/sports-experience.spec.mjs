import { test, expect } from "@playwright/test";

function fixturePayload() {
  const now = Date.now();
  return [
    {
      matchID: 9001,
      matchDateTimeUTC: new Date(now + 2 * 60 * 60 * 1000).toISOString(),
      matchIsFinished: false,
      leagueShortcut: "bl1",
      leagueName: "Bundesliga",
      team1: { teamName: "Accra United", teamIconUrl: "https://assets.example.test/home.png" },
      team2: { teamName: "Kumasi Stars", teamIconUrl: "https://assets.example.test/away.png" },
      matchResults: []
    },
    {
      matchID: 9002,
      matchDateTimeUTC: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      matchIsFinished: true,
      leagueShortcut: "bl1",
      leagueName: "Bundesliga",
      team1: { teamName: "Cape Coast FC" },
      team2: { teamName: "Tamale City" },
      matchResults: [{ resultOrderID: 1, pointsTeam1: 2, pointsTeam2: 1 }]
    }
  ];
}

test.describe("PRYNCE SPORT homepage", () => {
  test("searches real discovery cards across sports, competitions and broadcasters", async ({ page }) => {
    await page.route("https://api.openligadb.de/**", route => route.fulfill({ json: [] }));
    await page.goto("/");
    const search = page.getByRole("searchbox", { name: "FIND YOUR NEXT GAME" });
    await expect(search).toBeVisible();
    await expect(page.locator("#fixture-spotlight")).toBeVisible();
    await expect(page.locator("#spotlight-state")).toHaveText("MATCHDAY SPOTLIGHT");
    await expect(page.locator(".fixture-watch-cta")).toHaveAttribute("href", "./live.html#channels");
    await search.fill("Tennis");
    await expect(page.locator(".sport-launch-card:visible")).toHaveCount(1);
    await expect(page.locator(".sport-launch-card:visible")).toContainText("Tennis");
    await expect(page.locator("#sport-discovery-status")).toContainText("matching cards");
    await search.fill("SportyTV");
    await expect(page.locator(".broadcast-card:visible")).toHaveCount(2);
    await search.fill("");
    await expect(page.locator(".sport-launch-card:visible")).toHaveCount(5);
    await expect(page.locator(".global-sport-card:visible")).toHaveCount(4);
  });

  test("renders source-backed fixtures, summary counts and scheduled/full-time filters without false live labels", async ({ page }) => {
    await page.route("https://api.openligadb.de/**", async route => {
      const url = new URL(route.request().url());
      if (url.pathname.includes("getavailableleagues")) {
        return route.fulfill({ json: [{ leagueShortcut: "bl1", leagueName: "Bundesliga", leagueSeason: new Date().getMonth() < 6 ? new Date().getFullYear()-1 : new Date().getFullYear(), sport: { sportId: 1 } }] });
      }
      return route.fulfill({ json: fixturePayload() });
    });
    await page.goto("/");
    await expect(page.locator(".match-card")).toHaveCount(2);
    await expect(page.locator("#match-count")).toHaveText("2");
    await expect(page.locator("#scheduled-count")).toHaveText("1");
    await expect(page.locator("#finished-count")).toHaveText("1");
    await expect(page.locator(".match-state").filter({ hasText: "LIVE" })).toHaveCount(0);
    await page.getByRole("button", { name: "Scheduled" }).click();
    await expect(page.locator(".match-card")).toHaveCount(1);
    await expect(page.locator(".match-card")).toContainText("Accra United");
    await page.getByRole("button", { name: "Full time" }).click();
    await expect(page.locator(".match-card")).toHaveCount(1);
    await expect(page.locator(".match-card")).toContainText("Cape Coast FC");
    await expect(page.locator(".match-card")).toContainText("2 – 1");
    await page.getByRole("button", { name: "All matches" }).click();
    await expect(page.locator(".match-card")).toHaveCount(2);
    await expect(page.locator(".match-watch-link")).toHaveCount(2);
  });

  test("automatically adds completed matches to the recap shelf and links to match-specific official searches", async ({ page }) => {
    await page.route("https://api.openligadb.de/**", async route => {
      const url = new URL(route.request().url());
      if (url.pathname.includes("getavailableleagues")) {
        return route.fulfill({ json: [{ leagueShortcut: "bl1", leagueName: "Bundesliga", leagueSeason: new Date().getMonth() < 6 ? new Date().getFullYear()-1 : new Date().getFullYear(), sport: { sportId: 1 } }] });
      }
      return route.fulfill({ json: fixturePayload() });
    });
    await page.goto("/");
    const shelf = page.locator("#match-recaps");
    await expect(shelf).toBeVisible();
    await expect(shelf.locator(".recap-card")).toHaveCount(1);
    await expect(shelf).toContainText("Cape Coast FC");
    await expect(shelf).toContainText("Tamale City");
    await expect(shelf.locator(".recap-matchup strong")).toHaveText("2 – 1");
    await expect(shelf.getByRole("link", { name: /Find official highlights or replay for Cape Coast FC versus Tamale City/ })).toHaveAttribute("href", /youtube.com\/results\?search_query=.*Cape/);
    await expect(shelf.locator(".recap-status")).toHaveText("FULL TIME");
    await page.getByRole("button", { name: "Full time" }).click();
    await expect(page.locator(".match-card")).toContainText("Find official highlights");
  });

  test("recap shelf retains recent completed matches but excludes matches older than 30 days", async ({ page }) => {
    await page.route("https://api.openligadb.de/**", async route => {
      const url = new URL(route.request().url());
      if (url.pathname.includes("getavailableleagues")) {
        return route.fulfill({ json: [{ leagueShortcut: "bl1", leagueName: "Bundesliga", leagueSeason: new Date().getMonth() < 6 ? new Date().getFullYear()-1 : new Date().getFullYear(), sport: { sportId: 1 } }] });
      }
      const now = Date.now();
      return route.fulfill({ json: [
        { matchID: 9101, matchDateTimeUTC: new Date(now - 20*86400000).toISOString(), matchIsFinished: true, leagueShortcut:"bl1", leagueName:"Bundesliga", team1:{teamName:"Recent United"}, team2:{teamName:"Recent City"}, matchResults:[{resultOrderID:1,pointsTeam1:1,pointsTeam2:0}] },
        { matchID: 9102, matchDateTimeUTC: new Date(now - 35*86400000).toISOString(), matchIsFinished: true, leagueShortcut:"bl1", leagueName:"Bundesliga", team1:{teamName:"Archive Town"}, team2:{teamName:"Archive Rovers"}, matchResults:[{resultOrderID:1,pointsTeam1:3,pointsTeam2:2}] }
      ]});
    });
    await page.goto("/");
    const shelf = page.locator("#match-recaps");
    await expect(shelf.locator(".recap-card")).toHaveCount(1);
    await expect(shelf).toContainText("Recent United");
    await expect(shelf).not.toContainText("Archive Town");
  });

  test("TikTok creator LIVE opens the creator's official LIVE destination without pretending to embed the stream", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("TikTok username").fill("matchday.ghana");
    await page.getByRole("button", { name: "Open LIVE" }).click();
    await expect(page.locator("#tiktok-live-status")).toContainText("Opening @matchday.ghana on TikTok");
    await expect(page.getByRole("link", { name: "Explore TikTok LIVE" })).toHaveAttribute("href", "https://www.tiktok.com/live");
  });

  test("official TikTok video posts can be embedded and saved for optional muted autoplay", async ({ page }) => {
    await page.addInitScript(() => {
      const store = {};
      window.localStorage.setItem = (key, value) => { store[key] = String(value); };
      window.localStorage.getItem = (key) => store[key] ?? null;
    });
    await page.goto("/");
    await page.getByLabel("TikTok highlight URL").fill("https://www.tiktok.com/@officialclub/video/7420000000000000000");
    await page.getByLabel("Autoplay my saved highlight muted").check();
    await page.getByRole("button", { name: "Save highlight and play" }).click();
    const frame = page.frameLocator("#tiktok-highlight-player iframe");
    await expect(page.locator("#tiktok-highlight-player")).toBeVisible();
    await expect(page.locator("#tiktok-highlight-player iframe")).toHaveAttribute("src", /tiktok.com\/player\/v1\/7420000000000000000\?controls=1&description=1&autoplay=1&muted=1/);
    await expect(page.locator("#tiktok-highlight-status")).toContainText("Muted autoplay is enabled");
  });

  test("TikTok highlight URL validation rejects non-TikTok and short-link destinations", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("TikTok highlight URL").fill("https://example.com/video/123456789");
    await page.getByRole("button", { name: "Save highlight and play" }).click();
    await expect(page.locator("#tiktok-highlight-status")).toContainText("not a supported public TikTok video post");
    await expect(page.locator("#tiktok-highlight-player")).toBeHidden();
  });

  test("refresh clears fixture cache and requests the source again", async ({ page }) => {
    let fixtureRequests = 0;
    await page.route("https://api.openligadb.de/**", async route => {
      const url = new URL(route.request().url());
      if (url.pathname.includes("getavailableleagues")) {
        return route.fulfill({ json: [{ leagueShortcut: "bl1", leagueName: "Bundesliga", leagueSeason: new Date().getMonth() < 6 ? new Date().getFullYear()-1 : new Date().getFullYear(), sport: { sportId: 1 } }] });
      }
      fixtureRequests += 1;
      return route.fulfill({ json: fixturePayload() });
    });
    await page.goto("/");
    await expect(page.locator(".match-card")).toHaveCount(2);
    expect(fixtureRequests).toBe(1);
    await page.getByRole("button", { name: /Refresh fixtures/ }).click();
    await expect.poll(() => fixtureRequests).toBe(2);
    await expect(page.locator(".match-card")).toHaveCount(2);
  });


  test("shows four simple, large routes to play, find fixtures, watch again and open the big screen", async ({ page }) => {
    await page.route("https://api.openligadb.de/**", route => route.fulfill({ json: [] }));
    await page.goto("/");
    const quick = page.locator("#quick-start");
    await expect(quick.getByRole("heading", { name: "What do you want to watch?" })).toBeVisible();
    await expect(quick.getByRole("link", { name: /Watch sports/ })).toHaveAttribute("href", "./live.html?play=sportytv#watch-title");
    await expect(quick.getByRole("link", { name: /Find a match/ })).toHaveAttribute("href", "#matches");
    await expect(quick.getByRole("link", { name: /Big screen/ })).toHaveAttribute("href", "./player.html");
    await expect(quick.locator(".fan-quick-card")).toHaveCount(4);
  });

  test("homepage automatically loads the official SportyTV live player without navigation", async ({ page }) => {
    await page.route("https://api.openligadb.de/**", route => route.fulfill({ json: [] }));
    await page.route("https://www.youtube-nocookie.com/**", route => route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<!doctype html><title>Official SportyTV preview test</title>"
    }));
    const videoRequests = [];
    page.on("request", request => {
      if (request.url().includes("youtube-nocookie.com")) videoRequests.push(request.url());
    });
    await page.goto("/");
    const frame = page.locator("#home-sportytv-frame");
    await expect(frame).toBeVisible();
    await expect(frame).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/live_stream.*channel=UCwu87p766uwEyzG1p8dEMlg.*autoplay=1.*mute=1/);
    await expect(page.locator("#home-watch-poster")).toBeHidden();
    await expect(page.locator("#home-watch-state")).toContainText("AUTO-PLAY REQUESTED");
    await expect.poll(() => videoRequests.length).toBeGreaterThan(0);
    await page.getByRole("button", { name: /LATEST VIDEOS & HIGHLIGHTS/ }).click();
    await expect(frame).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/videoseries\?list=UUwu87p766uwEyzG1p8dEMlg/);
    await expect(page.locator("#home-watch-now")).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });


  test("one homepage PLAY tap loads the official SportyTV channel and keeps Watch navigation visible", async ({ page }) => {
    await page.route("https://api.openligadb.de/**", route => route.fulfill({ json: [] }));
    await page.route("https://www.youtube.com/**", route => route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<!doctype html><title>Official SportyTV preview test</title>"
    }));
    await page.goto("/");
    const playCard = page.locator("#quick-start").getByRole("link", { name: /Watch sports/ });
    await playCard.click();
    await expect(page).toHaveURL(/live\.html\?play=sportytv#watch-title$/);
    const frame = page.locator("#sportytv-frame");
    await expect(frame).toBeVisible();
    await expect(frame).toHaveAttribute("src", /youtube\.com\/embed\/live_stream.*channel=UCwu87p766uwEyzG1p8dEMlg/);
    await expect(page.locator("#video-placeholder")).toBeHidden();
    await expect(page.locator(".fan-access-dock a[aria-current='page']")).toContainText("Watch");
  });

  test("shows a rich fixture spotlight with verified teams, crests, competition and kickoff", async ({ page }) => {
    await page.route("https://assets.example.test/**", route => route.fulfill({ status: 200, contentType: "image/svg+xml", body: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"42\" height=\"42\"><circle cx=\"21\" cy=\"21\" r=\"20\" fill=\"#7040b5\"/></svg>" }));
    await page.route("https://api.openligadb.de/**", async route => {
      const url = new URL(route.request().url());
      if (url.pathname.includes("getavailableleagues")) {
        return route.fulfill({ json: [{ leagueShortcut: "bl1", leagueName: "Bundesliga", leagueSeason: new Date().getMonth() < 6 ? new Date().getFullYear()-1 : new Date().getFullYear(), sport: { sportId: 1 } }] });
      }
      return route.fulfill({ json: [{
        matchID: 9911,
        matchDateTimeUTC: new Date(Date.now() + 90 * 60 * 1000).toISOString(),
        matchIsFinished: false,
        leagueShortcut: "bl1",
        leagueName: "Bundesliga",
        team1: { teamName: "Borussia Dortmund", teamIconUrl: "https://assets.example.test/dortmund.png" },
        team2: { teamName: "Mainz", teamIconUrl: "https://assets.example.test/mainz.png" },
        matchResults: []
      }] });
    });
    await page.goto("/");
    const spotlight = page.locator("#fixture-spotlight");
    await expect(spotlight).toBeVisible();
    await expect(spotlight.locator("#spotlight-competition")).toHaveText("Bundesliga");
    await expect(spotlight.locator("#fixture-spotlight-title")).toHaveText("Borussia Dortmund vs Mainz");
    await expect(spotlight.locator(".fixture-team")).toHaveCount(2);
    await expect(spotlight.locator(".fixture-team img")).toHaveCount(2);
    await expect(spotlight.locator("#spotlight-state")).toHaveText("UPCOMING FIXTURE");
    await expect(spotlight.getByRole("link", { name: /Find official watch options/ })).toHaveAttribute("href", "./live.html#channels");
  });

});

test.describe("PRYNCE SPORT big-screen arena", () => {
  test("filters ten real broadcaster cards and combines category with channel search", async ({ page }) => {
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin === "http://127.0.0.1:4173") return route.continue();
      return route.abort();
    });
    await page.goto("/player.html");
    await expect(page.locator(".channel-choice")).toHaveCount(10);
    await expect(page.locator(".channel-card-art")).toHaveCount(10);
    await page.getByRole("button", { name: "Football", exact: true }).click();
    await expect(page.locator(".channel-choice:visible")).toHaveCount(8);
    await page.getByRole("button", { name: "Multi-sport", exact: true }).click();
    await expect(page.locator(".channel-choice:visible")).toHaveCount(2);
    await page.getByLabel("FIND A BROADCASTER").fill("SportyTV");
    await expect(page.locator(".channel-choice:visible")).toHaveCount(1);
    await expect(page.locator(".channel-choice:visible").first()).toContainText("SPORTYTV");
    await page.getByLabel("FIND A BROADCASTER").fill("no such channel");
    await expect(page.locator(".channel-filter-empty")).toHaveClass(/is-visible/);
    await expect(page.locator("#channel-filter-status")).toContainText("0 of 10");
  });

  test("supports keyboard directional focus in the broadcaster grid", async ({ page }) => {
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin === "http://127.0.0.1:4173") return route.continue();
      return route.abort();
    });
    await page.goto("/player.html");
    const choices = page.locator(".channel-choice");
    await choices.nth(0).focus();
    await page.keyboard.press("ArrowRight");
    await expect(choices.nth(1)).toBeFocused();
    await page.keyboard.press("End");
    await expect(choices.nth(9)).toBeFocused();
  });

  test("big-screen SportyTV card exposes a clear PLAY action and opens its official preview", async ({ page }) => {
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin === "http://127.0.0.1:4173") return route.continue();
      if (url.origin === "https://www.youtube-nocookie.com") {
        return route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>Official SportyTV preview test</title>" });
      }
      return route.abort();
    });
    await page.goto("/player.html");
    const sporty = page.locator('.channel-choice[data-channel="sportytv"]');
    await expect(sporty).toHaveAttribute("aria-label", "PLAY SPORTYTV LIVE · OFFICIAL CHANNEL");
    await expect(sporty).toContainText("PLAY ▶");
    await sporty.click();
    const frame = page.locator("#official-live-frame");
    await expect(frame).toBeVisible();
    await expect(frame).toHaveAttribute("src", /youtube-nocookie.com\/embed\/live_stream.*channel=UCwu87p766uwEyzG1p8dEMlg/);
    await expect(page.locator("#video-placeholder")).toBeHidden();
  });
});


test.describe("Published Wix experience", () => {
  const liveHome = "https://headless-orvvdsitnbd-prynceonline-140c.wix-site-host.com/";

  test("live Wix homepage serves and runs the new unified discovery search", async ({ page }) => {
    await page.route("https://api.openligadb.de/**", route => route.fulfill({ json: [] }));
    await page.goto(liveHome, { waitUntil: "domcontentloaded" });
    const search = page.getByRole("searchbox", { name: "FIND YOUR NEXT GAME" });
    await expect(search).toBeVisible();
    await search.fill("Tennis");
    await expect(page.locator(".sport-launch-card:visible")).toHaveCount(1);
    await expect(page.locator(".sport-launch-card:visible")).toContainText("Tennis");
    await search.fill("SportyTV");
    await expect(page.locator(".broadcast-card:visible")).toHaveCount(2);
  });

  test("live Wix big-screen page retains all ten image-led broadcaster cards and filters", async ({ page }) => {
    await page.goto(liveHome + "player.html", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".channel-choice")).toHaveCount(10);
    await expect(page.locator(".channel-card-art")).toHaveCount(10);
    await page.getByRole("button", { name: "Football", exact: true }).click();
    await expect(page.locator(".channel-choice:visible")).toHaveCount(8);
    await page.getByRole("button", { name: "Multi-sport", exact: true }).click();
    await expect(page.locator(".channel-choice:visible")).toHaveCount(2);
  });

  test("published Wix homepage serves the five sports cards and four simple quick actions", async ({ page }) => {
    await page.goto(liveHome, { waitUntil: "domcontentloaded" });
    await expect(page.locator(".sport-launch-card")).toHaveCount(5);
    await expect(page.locator(".fan-quick-card")).toHaveCount(4);
    await expect(page.locator(".recap-library-actions a")).toHaveCount(2);
    await expect(page.locator(".fan-quick-recaps")).toHaveAttribute("href", "#match-recaps");
  });

  test("published Wix big-screen page serves all six free sports and replay destinations", async ({ page }) => {
    await page.goto(liveHome + "player.html", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".arena-shortcuts-grid > a")).toHaveCount(6);
    await expect(page.locator(".arena-shortcuts-grid a[href='https://1highlight.com/']")).toHaveCount(1);
    await expect(page.locator(".arena-shortcuts-grid a[href='https://eurovisionsport.com/en']")).toHaveCount(1);
    await expect(page.locator('img[src*="thumb.wikimedia.org"]')).toHaveCount(0);
  });
});


test.describe("PSS homepage artwork and free replay upgrade", () => {
  test("homepage shows five real-photo sports and four simple one-tap actions", async ({ page }) => {
    await page.route("https://api.openligadb.de/**", route => route.fulfill({ json: [] }));
    await page.goto("/");
    await expect(page.locator(".sport-launch-card")).toHaveCount(5);
    await expect(page.locator(".fan-quick-card")).toHaveCount(4);
    await expect(page.locator(".sport-launch-card").filter({ hasText: "Boxing" })).toHaveCount(1);
    await expect(page.locator(".fan-quick-recaps")).toHaveAttribute("href", "#match-recaps");
    await expect(page.locator(".fan-quick-screen")).toContainText("Big screen");
  });

  test("homepage exposes DStv Stream and SuperSport official access without internal navigation", async ({ page }) => {
    await page.route("https://api.openligadb.de/**", route => route.fulfill({ json: [] }));
    await page.goto("/");
    const premium = page.locator(".home-premium-sports");
    await expect(premium.getByRole("heading", { name: "DStv & SuperSport" })).toBeVisible();
    await expect(premium.locator('a[href="https://www.dstv.com/en-gh/watch/stream-with-dstv/"]')).toHaveCount(1);
    await expect(premium.locator('a[href="https://play.google.com/store/apps/details?id=com.supersport.android.phone"]')).toHaveCount(1);
    await expect(premium).toContainText("SUPERSPORT KICKOFF · CH 227");
    await expect(premium).toContainText("SUPERSPORT AFRICA · CH 228");
    await expect(premium).toContainText("SUPERSPORT BLITZ · CH 220");
    await expect(premium).toContainText("SUPERSPORT LALIGA · CH 224");
    await expect(premium).toContainText("SPORTYTV AFRICA · CH 237");
    await expect(premium.locator('a[href="https://www.dstv.com/en-gh/news/151987/new-dstv-packages-ghana-complete-guide/"]')).toHaveCount(1);
    await expect(premium).toContainText("GHS250/month");
    await expect(premium).toContainText("every Premier League and Champions League match");
    await expect(page.locator("#home-sportytv-frame")).toHaveAttribute("loading", "eager");
  });

  test("verified live fixture cards appear directly below the homepage player", async ({ page }) => {
    const kickoff = new Date().toISOString();
    await page.route("https://api.openligadb.de/**", route => {
      const url = route.request().url();
      if (url.includes("/getavailableleagues/")) {
        return route.fulfill({ json: [{ leagueName: "Premier League", leagueShortcut: "pl", leagueSeason: 2026, sport: { sportId: 1 } }] });
      }
      if (url.includes("/getmatchdata/pl/2026")) {
        return route.fulfill({ json: [{
          matchID: 70001,
          leagueName: "Premier League",
          leagueShortcut: "pl",
          leagueSeason: 2026,
          matchDateTimeUTC: kickoff,
          matchIsFinished: false,
          matchIsRunning: true,
          matchResults: [{ resultOrderID: 1, pointsTeam1: 1, pointsTeam2: 0 }],
          team1: { teamName: "Home City FC", teamIconUrl: "https://assets.example.test/home-city-crest.png" },
          team2: { teamName: "Away United", teamIconUrl: "https://assets.example.test/away-united-crest.png" }
        }] });
      }
      return route.fulfill({ json: [] });
    });
    await page.goto("/");
    const card = page.locator("#home-match-cards .home-match-card");
    await expect(card).toHaveCount(1);
    await expect(card).toContainText("LIVE NOW");
    await expect(card).toContainText("Home City FC");
    await expect(card).toContainText("Away United");
    await expect(card.locator("img.home-team-art")).toHaveCount(2);
    await expect(page.locator("#home-watch-now")).toBeVisible();
  });

  test("Max TV tab loads the official live page inside the homepage player", async ({ page }) => {
    await page.route("https://api.openligadb.de/**", route => route.fulfill({ json: [] }));
    await page.route("https://max.com.gh/**", route => route.fulfill({
      status: 200, contentType: "text/html", body: "<!doctype html><title>Max TV official live page test</title>"
    }));
    await page.goto("/");
    const frame = page.locator("#home-sportytv-frame");
    await page.getByRole("button", { name: /MAX TV GHANA/ }).click();
    await expect(frame).toHaveAttribute("src", "https://max.com.gh/tv/");
    await expect(page.locator("#home-watch-now")).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('a[href="https://max.com.gh/tv/"]').first()).toBeVisible();
    await expect(page.locator('a[href="https://www.youtube.com/playlist?list=PLyLZF1xlLyAGrWYMAJbDjUnGO26TGDOjN"]').first()).toBeVisible();
  });

  test("Max Sports highlights play in the same homepage player without navigation", async ({ page }) => {
    await page.route("https://api.openligadb.de/**", route => route.fulfill({ json: [] }));
    await page.route("https://www.youtube-nocookie.com/**", route => route.fulfill({
      status: 200, contentType: "text/html", body: "<!doctype html><title>Max Sports playlist embed test</title>"
    }));
    await page.goto("/");
    const frame = page.locator("#home-sportytv-frame");
    const homeUrl = page.url();
    await page.getByRole("button", { name: /MAX SPORTS HIGHLIGHTS/ }).click();
    await expect(frame).toHaveAttribute("src", /embed\/tAVzcXVQ-tA/);
    await expect(page.locator("#home-watch-now")).toBeVisible();
    await expect(page).toHaveURL(homeUrl);
    await expect(page.locator('a[href="https://www.youtube.com/playlist?list=PLyLZF1xlLyAGrWYMAJbDjUnGO26TGDOjN"]').first()).toBeVisible();
  });

  test("big-screen rail exposes boxing, free replays and working Wikimedia image URLs", async ({ page }) => {
    await page.goto("/player.html");
    await expect(page.locator(".arena-shortcuts-grid > a")).toHaveCount(6);
    await expect(page.locator(".arena-shortcuts-grid")).toContainText("Boxing & combat");
    await expect(page.locator(".arena-shortcuts-grid")).toContainText("Free live sports & replays");
    await expect(page.locator(".arena-shortcuts-grid")).toContainText("Match highlights & replays");
    await expect(page.locator('img[src*="thumb.wikimedia.org"]')).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Watch again ↗" })).toHaveAttribute("href", "./index.html#match-recaps");
  });
});
