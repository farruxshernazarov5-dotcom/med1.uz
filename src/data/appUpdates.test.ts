import { describe, expect, it } from "vitest";
import { APP_RELEASE, isUnseenRelease } from "./appUpdates";
import { newsItems } from "./news";
import { APP_ARTICLES, appArticleNewsId } from "./appUpdateArticles";

describe("Mobile NEW releases", () => {
  it("marks a new release until that version is read", () => {
    expect(isUnseenRelease(null)).toBe(true);
    expect(isUnseenRelease(APP_RELEASE.version)).toBe(false);
    expect(isUnseenRelease("older")).toBe(true);
  });
});

describe("MED ALL product news", () => {
  it("publishes the current mobile release in the website news feed", () => {
    const item = newsItems.find(news => news.id === APP_RELEASE.newsId);
    expect(item?.date).toBe(APP_RELEASE.releasedAt);
    expect(item?.categoryId).toBe("platform");
    expect(item?.features).toHaveLength(APP_RELEASE.items.length);
  });

  it("links the wallet voice and radiology marker updates to their real features", () => {
    expect(APP_RELEASE.items.find(item => item.title === "Avans kartaning gapiradigan xabari")?.path).toBe("/mobile-profile?section=cash_wallet");
    expect(APP_RELEASE.items.find(item => item.title === "AI patologiya o‘choqlari")?.path).toBe("/ai-radiology");
  });

  it("gives every release item its own detailed article with steps and answers", () => {
    const ids = new Set<string>();
    for (const item of APP_RELEASE.items) {
      const article = APP_ARTICLES[item.title];
      expect(article, item.title).toBeDefined();
      const news = newsItems.find(n => n.id === appArticleNewsId(article.slug));
      expect(news, item.title).toBeDefined();
      expect(news!.content.length, item.title).toBeGreaterThanOrEqual(4);
      expect(news!.steps?.length ?? 0, item.title).toBeGreaterThanOrEqual(2);
      expect(news!.faq?.length ?? 0, item.title).toBeGreaterThanOrEqual(2);
      ids.add(news!.id);
    }
    expect(ids.size).toBe(APP_RELEASE.items.length);
    expect(new Set(Object.values(APP_ARTICLES).map(a => a.image)).size).toBe(Object.keys(APP_ARTICLES).length);
    expect(new Set(newsItems.map(n => n.id)).size).toBe(newsItems.length);
  });
});
