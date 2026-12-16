# Channel Control Room (Windows desktop app)

Professional multi-platform channel management for creators. Simple Mode by
default (plain English first, Roman Urdu optional toggle), dark theme, local-first: everything runs on your own computer and your
data never leaves it.

**Install once, update by version** — like normal software. The exe is NOT
rebuilt-and-resent for every change: you install once, and new versions arrive
through the built-in auto-updater.

## Install (once)

1. Double-click `ChannelControlRoom-Setup-1.2.0.exe`.
2. Windows SmartScreen may warn because the installer is not code-signed:
   click **More info → Run anyway** (only for an installer you downloaded
   from the official GitHub Release).
3. Choose the install folder (or keep the default), finish the wizard.
   Desktop + Start Menu shortcuts are created; uninstall from Windows Settings
   like any app. Uninstalling does **not** delete your data or keys.

## How updates work

- On launch, and any time via **Settings → Updates → Check for updates**
  (also on the About screen), the app checks the update feed.
- If a newer version exists, it downloads in the background — progress shows
  in the Process Log and the status bar — then asks before restarting to
  install. Nothing installs by surprise.
- Your channels, queue, niches, verdicts and encrypted API keys live in the
  Windows app-data folder and are **never touched by updates**.
- Update server: **GitHub Releases** on the public repo
  `tabraizahmad52-cloud/Channel-Control-Room`
  (https://github.com/tabraizahmad52-cloud/Channel-Control-Room).
  The app checks it on launch and from Settings/About. Public repo, so **no
  token is stored in the app**. If GitHub is unreachable, the log says so
  plainly and the app keeps working. There is no fake update, ever.

### Publishing a new version (maintainer steps)

1. Bump `version` in `package.json` **and** `APP_VERSION` in `lib/meta.js`
   (semver: feature = minor, fix = patch), add the changelog entry in
   `lib/meta.js` + `renderer/app.js`, update this README.
2. `npm test` — all tests must pass.
3. `npm run dist:win` — produces in `dist/`:
   - `ChannelControlRoom-Setup-<version>.exe` (NSIS installer)
   - `latest.yml` (update metadata electron-updater reads)
   - `ChannelControlRoom-Setup-<version>.exe.blockmap`
4. Create a GitHub Release on `tabraizahmad52-cloud/Channel-Control-Room`
   tagged `v<version>` (e.g. `v1.2.0`) and attach **all three assets** with
   exactly those names: installer exe, `latest.yml`, `.exe.blockmap`.
   Publish the release (not draft). Installed apps see the new version on
   next launch/check, download it, and prompt to restart. Never change
   `appId` (`com.tabraiz.channelcontrolroom`), the repo name, or the artifact
   name pattern — that is how updates find the installed app. App name stays
   **Channel Control Room** everywhere.

## First steps after installing (in order)

1. **Settings → Choose folder** — pick a hard-drive folder (e.g.
   `D:\ChannelControlRoom`) for automation outputs, downloads and upload staging.
2. **Accounts** — for each service you use, open the official key page linked in
   the app, create a key on your OWN account, paste it, Save, then
   **Test connection**. Green = working. Start with one LLM (Gemini free tier
   or DeepSeek cheap) — you do not need all of them on day one.
3. **Dashboard** — attach your own real accounts (clean starter, nothing
   pre-filled); update numbers from each platform's own analytics.
4. **Automation** — pick a queue item + task + provider, press Run, watch the
   Process Log. The output file lands in your work folder.
5. **Niche Research** — ships with example scored niches:
   Map documentary 19/25 TEST, Senior money 18/25 HOLD, Appliance error
   codes 15/25 HOLD, Boring history for sleep 13/25 REJECT — each with
   evidence notes + sources. Score new ideas before creating any channel.

Shortcuts: **Ctrl+1…Ctrl+9** switch screens, **Ctrl+L** shows/hides the
Process Log. The status bar always shows work folder, connected accounts and
the last automation/update state.

## What's new in 1.2.0 — Simple Mode (December 2026)

The tool was too complicated, so it is now simple by default:

- **First-run wizard** in simple plain English (Roman Urdu toggle optional): Welcome → add your
  first channel (big platform buttons: YouTube / Facebook / Instagram /
  TikTok / X, name, handle) → choose your work folder → done. Skippable,
  and Home offers "Finish setup" to resume where you left off.
- **Simple Home** with only 3 big actions: **Today** (today board),
  **Add a channel**, **Explore niches** — big text, big buttons, one
  plain line under each.
- **Language toggle** English (default) / Roman Urdu in the sidebar and Settings,
  across Home, Channels, Queue basics, Niches and Settings basics.
- **Advanced / Zyada options** hides Automation, Accounts/API keys, Quality
  Gate, Verdicts, Learn and About behind one sidebar item. Simple sidebar:
  Home, My Channels, Video Queue, New Niches, Advanced, Settings.
  Simple Mode can be switched off in Settings to show everything.
- Every screen starts with a one-line simple-English help line
  ("What this screen is for: …") with a ? button.
- All existing features, data and safety rules are unchanged; existing
  installs keep their channels/queue/verdicts/keys and are not forced
  through the wizard.

## What's new in 1.1.0 (December 2026)

- Professional polish: app icon, splash screen, header with version, status
  bar, sidebar shortcut hints, toasts, confirmation dialogs, empty states,
  tooltips.
- Install-once NSIS installer + electron-updater auto-update (above).
- Example scored niche board (above); About screen with changelog.
- Existing data upgrades in place: example niches are added once;
  channels, queue, verdicts and keys are untouched.

## Platforms

YouTube, Facebook Page, Instagram, X/Twitter and TikTok accounts live in one
registry (Dashboard → Add channel/account → pick platform; other platforms
start empty — no invented accounts). Queue items and verdicts carry a
platform; the Queue screen has a cross-post planner (one idea → planned posts
per platform). **Shorts can be banned per account** — tick "Shorts banned
on this account" on its Dashboard card and the planner blocks that
combination; TikTok/Reels clips belong on separate clip accounts. Niche cards show platform fit. Meta/X/TikTok tokens go in Accounts
(official APIs only, encrypted locally, passwords never stored).

## Quality Gate

Locked standards (Quality Gate screen, Ctrl+9): master 1920×1080/30fps,
upload resolution always shown plainly (720p only when a limit forces it,
never hidden), −16 LUFS, burned-in subtitles, background music, A/V sync
check, thumbnail checked at small size, hook in the first 30 seconds. Each
queue item shows master resolution + upload resolution + file size and a QA
checklist; it cannot move into Upload until the checklist is complete —
override requires a typed reason and is logged.

## Account separation

Every page/channel attaches separately. Every attached account is its own
workspace: own queue, numbers, verdicts, notes, posting schedule and token —
data never mixes. Use the sidebar **Account workspace** switcher (or
*All accounts* overview). Archive detaches an account without deleting its
history. Each account card has its own **Backup** (only that account) and its
own token slot. The cross-post planner copies an idea into selected accounts
as separate, independent queue items.

## Accounts and safety (read once)

- One slot per provider: OpenAI/ChatGPT, Anthropic Claude, Google Gemini,
  DeepSeek, ElevenLabs, Pexels, Serper, YouTube Data API.
- Keys are encrypted with your Windows account (Electron safeStorage) and
  stored only on this computer. A key is sent only to that provider's official
  endpoint, only when you press Test or Run. Backups never contain keys.
- Some AI assistants have no paste-able API key — they work inside their
  own app. The Accounts screen explains this instead of faking a key field.
- This tool deliberately has NO multi-account farming, NO proxy rotation, NO
  cookie extraction and NO rate-limit bypass. Those get accounts and channels
  banned. This tool exists to build, not to gamble.
- Never share an API key or password with anyone.

## Data

- Channels/queue/niches/verdicts/encrypted keys: Windows app-data folder for
  "Channel Control Room" (`%APPDATA%\Channel Control Room`). Updates and
  uninstalls leave this alone.
- Output files: your chosen work folder.
- Settings → Export backup weekly; keep it with your masters.

## Build from source (for future changes)

```
npm install
npm test            # logic smoke tests
npm start           # run in dev (auto-update disabled in dev, by design)
npm run dist:win    # NSIS installer + latest.yml -> dist/
```

Note: the installer is built on Linux without code signing
(`signAndEditExecutable: false`, no wine), so SmartScreen warns on first run
and the setup file's Explorer icon may show the default. The installed app's
window/taskbar icon is the proper Channel Control Room icon.
