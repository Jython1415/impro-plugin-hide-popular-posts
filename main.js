// src/main.js
var import_impro_plugin = require("@impro.social/impro-plugin");
var DEFAULT_THRESHOLD = 1e3;
function normalizeThreshold(value) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n < 1) return DEFAULT_THRESHOLD;
  return n;
}
var HidePopularPostsPlugin = class extends import_impro_plugin.Plugin {
  async onload() {
    const saved = await this.loadData() || {};
    this.settings = {
      threshold: normalizeThreshold(saved.threshold ?? DEFAULT_THRESHOLD),
      // Default enabled; only an explicit stored `false` turns it off.
      enabled: saved.enabled !== false
    };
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
        decisions[uri] = likes < threshold;
      }
      return decisions;
    });
    this.addSettingTab(new HidePopularPostsSettingTab(this));
  }
  async updateSettings(patch) {
    this.settings = { ...this.settings, ...patch };
    await this.saveData(this.settings);
    await this.app.refreshFeedFilters();
  }
};
var HidePopularPostsSettingTab = class extends import_impro_plugin.PluginSettingTab {
  constructor(plugin) {
    super();
    this.plugin = plugin;
    this.setName("Hide Popular Posts");
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    new import_impro_plugin.Setting(containerEl).setName("Enabled").setDesc("Hide posts at or above the like threshold from your feeds.").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.enabled).onChange(
        (value) => this.plugin.updateSettings({ enabled: !!value })
      )
    );
    new import_impro_plugin.Setting(containerEl).setName("Like threshold").setDesc(
      "Posts with this many likes or more are hidden. Clearing the box resets it to the default of 1000."
    ).addText(
      (text) => text.setPlaceholder(String(DEFAULT_THRESHOLD)).setValue(this.plugin.settings.threshold).onChange(
        (value) => this.plugin.updateSettings({
          threshold: normalizeThreshold(value)
        })
      )
    );
    containerEl.createEl("p", { cls: "hide-popular-posts-note" }).setText(
      "Only the Following feed and custom/algorithmic feeds are filtered. Author profiles and bookmarks are shown unfiltered by the client. Like counts come from whatever the feed already loaded, so a post may appear briefly before its count crosses the threshold on the next refresh."
    );
  }
};
HidePopularPostsPlugin.register();
