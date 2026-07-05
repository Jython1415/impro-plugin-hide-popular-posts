# Hide Popular Posts — an Impro plugin

Hides posts at or above a configurable like count from your feeds in the
[Impro](https://impro.social) Bluesky client. The default threshold is **1000**,
so out of the box it removes any post with 1k+ likes.

Inspired by [@gracekind.net](https://bsky.app/profile/gracekind.net)'s note that
there's "an entire layer of my prefrontal cortex dedicated to filtering out posts
with >1k likes" — this moves that layer from your prefrontal cortex into a
feed filter.

## What it does

- Any feed item whose main post has **≥ X likes** is removed from the feed.
- **X is configurable** in the plugin's settings tab (default 1000). Clearing the
  box resets it to the default.
- An on/off toggle disables the filter without uninstalling.

The plugin requests **no permissions** — it makes no network calls of its own.
It only reads the like count Impro already loaded for each post.

## Scope and limitations

Impro runs plugin feed filters on the **Following feed** and on
**custom / algorithmic feeds**. It does **not** run them on author profile
feeds or on bookmarks, so posts there are shown unfiltered — this is a client
constraint, not a plugin choice.

Filtering acts on the **like count the feed already loaded**. A post can appear
briefly and then disappear once its count is refreshed above the threshold, and
a repost of a popular post is hidden along with the original (they share a URI).

## Install

In Impro: **Settings → Advanced → Install plugin from URL**, and paste:

```
https://github.com/Jython1415/impro-plugin-hide-popular-posts
```

Impro reads `manifest.json` from `main`, then loads `main.js` from the git tag
matching the manifest version (`0.1.0`). There are no permissions to approve.

## How it works

A built `main.js` runs in a sandboxed worker and talks to the host over RPC. The
plugin registers a single feed filter via `addFeedFilter`. The host calls it with
`(feedURI, feedItems)` and expects back a map of `{ postUri: keep }`; any post
mapped to `false` is dropped. This plugin returns `false` for posts whose
`likeCount` is at or above the threshold and `true` for the rest. It persists the
threshold and enabled flag with `loadData` / `saveData`, and calls
`refreshFeedFilters()` on every settings change so the feeds update immediately.

## Build

```
npm install      # pulls the SDK from the atpkgs registry (.npmrc)
npm run build    # esbuild src/main.js -> main.js
```

## Publishing a new version

`main.js` is loaded from the tag named after `manifest.version`, so each release
needs both the updated files on `main` and a matching tag:

```
# bump "version" in manifest.json + package.json, then:
npm run build
git add -A && git commit -m "v0.1.1"
git tag 0.1.1 && git push origin main --tags
```

The included GitHub Action (`.github/workflows/release.yml`) also builds and
attaches `manifest.json` + `main.js` to a GitHub Release on tag push.
