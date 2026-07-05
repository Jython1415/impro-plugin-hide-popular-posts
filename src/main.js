import { Plugin, PluginSettingTab, Setting } from "@impro.social/impro-plugin";

// The joke this plugin makes real: "an entire layer of my prefrontal cortex
// dedicated to filtering out posts with >1k likes" — @gracekind.net.
const DEFAULT_THRESHOLD = 1000;

// Coerce whatever the settings input gives us into a usable integer threshold.
// Empty / non-numeric / <1 falls back to the default rather than producing a
// degenerate filter (a threshold of 0 would hide every post).
function normalizeThreshold(value) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n < 1) return DEFAULT_THRESHOLD;
  return n;
}

class HidePopularPostsPlugin extends Plugin {
  async onload() {
    const saved = (await this.loadData()) || {};
    this.settings = {
      threshold: normalizeThreshold(saved.threshold ?? DEFAULT_THRESHOLD),
      // Default enabled; only an explicit stored `false` turns it off.
      enabled: saved.enabled !== false,
    };

    // The host calls this with (feedURI, feedItems) and merges the returned
    // { [postUri]: keep } map into its plugin-filter state. A post is hidden
    // only when its uri maps to `false` (FilterPluginFilteredPosts). We emit an
    // explicit boolean for EVERY item we see, not just the ones we hide, so
    // that raising the threshold (or disabling) re-shows posts a stricter
    // setting previously hid — the host merges by uri, so an absent key would
    // leave a stale `false` in place.
    this.addFeedFilter((feedURI, feedItems) => {
      const decisions = {};
      const { enabled, threshold } = this.settings;
      for (const item of feedItems || []) {
        const uri = item?.post?.uri;
        if (!uri) continue;
        if (!enabled) {
          decisions[uri] = true;
          continue;
        }
        const likes = Number(item?.post?.likeCount) || 0;
        decisions[uri] = likes < threshold; // keep when strictly below X
      }
      return decisions;
    });

    this.addSettingTab(new HidePopularPostsSettingTab(this));
  }

  async updateSettings(patch) {
    this.settings = { ...this.settings, ...patch };
    await this.saveData(this.settings);
    // Re-run filters over already-loaded feeds so the change takes effect
    // without a reload. Passing no feedURI refreshes all of them.
    await this.app.refreshFeedFilters();
  }
}

class HidePopularPostsSettingTab extends PluginSettingTab {
  constructor(plugin) {
    super();
    this.plugin = plugin;
    this.setName("Hide Popular Posts");
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Enabled")
      .setDesc("Hide posts at or above the like threshold from your feeds.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enabled)
          .onChange((value) =>
            this.plugin.updateSettings({ enabled: !!value }),
          ),
      );

    new Setting(containerEl)
      .setName("Like threshold")
      .setDesc(
        "Posts with this many likes or more are hidden. Clearing the box " +
          "resets it to the default of 1000.",
      )
      .addText((text) =>
        text
          .setPlaceholder(String(DEFAULT_THRESHOLD))
          .setValue(this.plugin.settings.threshold)
          .onChange((value) =>
            this.plugin.updateSettings({
              threshold: normalizeThreshold(value),
            }),
          ),
      );

    containerEl
      .createEl("p", { cls: "hide-popular-posts-note" })
      .setText(
        "Only the Following feed and custom/algorithmic feeds are filtered. " +
          "Author profiles and bookmarks are shown unfiltered by the client. " +
          "Like counts come from whatever the feed already loaded, so a post " +
          "may appear briefly before its count crosses the threshold on the " +
          "next refresh.",
      );
  }
}

HidePopularPostsPlugin.register();
