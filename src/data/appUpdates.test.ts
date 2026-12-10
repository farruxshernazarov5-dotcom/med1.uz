import { describe, expect, it } from "vitest";
import { APP_RELEASE, isUnseenRelease } from "./appUpdates";
import { newsItems } from "./news";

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
    expect(item?.links).toHaveLength(APP_RELEASE.items.length);
  });

  it("links the wallet voice and radiology marker updates to their real features", () => {
    expect(APP_RELEASE.items.find(item => item.title === "Avans kartaning gapiradigan xabari")?.path).toBe("/mobile-profile?section=cash_wallet");
    expect(APP_RELEASE.items.find(item => item.title === "AI patologiya o‘choqlari")?.path).toBe("/ai-radiology");
  });
});
