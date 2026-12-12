<p align="center">
  <img src=".github/assets/banner.png" alt="Waku : Discord Co-op Webcam Isolator Overlay" width="100%">
</p>

<h1 align="center">Waku : Discord Co-op Webcam Isolator Overlay</h1>

<p align="center">
  <a href="https://kurohiko.id">kurohiko.id</a> ·
  <a href="https://ko-fi.com/kurohikoid">Donate via Ko-fi</a> ·
  <a href="https://saweria.co/Kurohiko">Donate via Saweria</a> ·
  <a href="https://kurohikotopup.com">Game top-ups at KurohikoTopUp</a>
</p>

<p align="center">
  <b>English</b> · <a href="README.id.md">Bahasa Indonesia</a>
</p>

---

Waku crops your co-op friends' cameras out of the Discord window, arranges them into one layout, and sends it to OBS as a Browser Source. A frame lights up when that person speaks.

## Features

- Capture the Discord window, crop each person's camera into its own frame, and position and size it on a 1920x1080 canvas.
- Speaking detection per frame:
  - **Official**: speaking status straight from the Discord app through Discord's official API. Most accurate.
  - **Manual**: reads Discord's green outline on screen.
  - **Off**: the frame never lights up.
- Tile styling: corners, border, shadow, name label, speaking effects (rise, shake, glow, bubbles), plus ready-made templates.
- Virtual frames from images (PNG, JPG, animated GIF, WebP).
- **Party Voice**: frames follow the Discord voice call. When someone joins or leaves, Waku adds or removes their frame and crops it for you.
- **Scenes**: several arrangements, each with its own OBS link, so every OBS scene can show a different layout.
- **Zones**: mark where frames may or may not go (game HUD, your own camera), and automatic arrangements stay out of the way.
- Layout presets you can favorite and search, automatic arrangements, multi-select with align and spacing, bulk actions, and snapping.
- Global shortcuts and a Stream Deck plugin for presets, templates, auto layouts, scenes, zones, name labels, Party Voice, speaking detection, and undo.
- Update popup that shows what's new before you install.
- Keeps running in the tray when the window is closed.
- English and Indonesian.

## Requirements

- Windows 10 or 11 (64-bit)
- Discord desktop app (or another app, see below)
- OBS Studio

## Other apps

Waku is made for Discord, but capture and cropping work on any window that shows webcams, including a browser tab.

| App | Capture and crop | Speaking detection |
|---|---|---|
| Discord | Yes | Official and Manual |
| Fluxer | Yes | Manual should work (Fluxer also draws a green outline), not tested in a real call yet |
| Other apps (Zoom, Teams, Google Meet, ...) | Yes | Manual only if the app draws a **green** outline around whoever is talking |

Official detection uses Discord's API, so it's Discord only. If an app marks speakers with another color, set that frame's detection to **Off**.

## Install

1. Download `Waku-Setup-<version>.exe` from [Releases](https://github.com/Kurohiko-id/Waku-Discord-Co-op-Webcam-Isolator-Overlay/releases).
2. Run the installer. If Windows SmartScreen shows a warning, click **More info**, then **Run anyway** (the installer isn't signed yet).
3. Choose a language, finish the install, and open Waku.

## Discord setup

- With **Party Voice** on Auto: turn on **Show Non-Video Participants** and **Show My Own Camera**. Waku counts a tile for everyone in the call, including you.
- Placing frames by hand instead: turn off **Show Non-Video Participants** so the grid only contains cameras, and uncheck **Show My Own Camera** if you don't want to appear.
- Don't change Discord's theme or window size while live, or crops can drift.
- Watch out for Streamer Mode, as it can move Discord's overlay.

## Usage

1. **Connect OBS.** In OBS, add a 1920x1080 **Browser Source**. Click **Copy OBS link** at the end of the scene tabs above the canvas and paste it as the URL. The link belongs to the scene that is open.
2. **Capture Discord.** Click **Capture** and choose the Discord window (marked *Discord*). Don't minimize Discord while live. Other windows may cover it.
3. **Add frames.** Click **Add frame**, fit the crop box to the person's camera, give it a name, then **Save**. Use the pencil icon on the tile to edit it again.
4. **Arrange.** Drag and resize tiles on the canvas. Hold **Alt** while dragging a corner or edge to crop without changing the scale. Select several tiles with Ctrl+click to align or space them. Pick a template in the **Look** tab.
5. **Choose speaking detection.** In the edit frame popup, choose **Off**, **Manual**, or **Official**.
6. **Save presets.** In the **Preset** tab, save the current arrangement. The preset buttons below the canvas apply it in one click.

A short guide is also available from the **?** button inside the app.

## Party Voice, scenes, and zones

- **Party Voice** (under the canvas) crops frames to Discord's call grid, so you don't crop each person by hand.
  - **Auto** follows the voice call: frame count, names, and speaking status come from Discord. It needs Discord voice detection connected (see below).
  - **Manual**: pick how many people are in the call yourself. **My camera** tells Waku which tile is yours.
  - Someone sharing their screen? Right-click their avatar in the Party Voice strip and mark them as sharing, so the frame order stays right.
  - **Calibrate** marks the call area when Discord isn't maximized or crops are off.
- **Auto** layouts under the canvas choose how frames are arranged. **Free** leaves frames where you put them; people joining or leaving only add or remove a frame.
- **Scenes** are the tabs above the canvas. Each scene has its own arrangement, zones, and OBS link.
- **Zones**: click **Edit zones** and draw green areas (frames go inside) or red areas (frames keep away).

## Official speaking detection (optional)

This mode uses Discord's official API, so clothing and background colors don't interfere. You need to create your own Discord application once:

1. Open the [Discord Developer Portal](https://discord.com/developers/applications), click **New Application**, and name it. The name can't contain the word "discord".
2. Open **OAuth2** and copy the **Client ID**.
3. Click **Reset Secret** and copy the **Client Secret**.
4. Under **Redirects**, click **Add Redirect**, enter `http://localhost`, then **Save Changes**.
5. In Waku, open the **Settings** tab, click **Discord Voice Detection**, enter the Client ID and Client Secret, then **Save & connect**.
6. Click **Authorize** in the popup that appears in Discord.

Once the Discord pill in the top bar is connected, open the edit frame popup, choose **Official**, and pick the person's account. The Client Secret is stored only on your PC, encrypted.

## Shortcuts and Stream Deck

In **Settings → Shortcuts and Stream Deck** you can create global shortcuts to switch presets, templates, auto layouts, and scenes, toggle zones, name labels, Party Voice mode, and speaking detection, or undo the last change. Shortcuts work even while Waku is hidden in the tray.

Click **Install Stream Deck plugin** to install the plugin, or use a Stream Deck **Hotkey** action with the same key combination.

## Troubleshooting

| Problem | Fix |
|---|---|
| Tiles in OBS are black or frozen | Discord is probably minimized. Restore the window, or click **Capture** again. |
| Port already in use when opening Waku | Choose **Use another free port**, then update the Browser Source URL in OBS. You can change the port again in **Settings**. |
| Crop is off | Discord's window size or Streamer Mode changed. Edit the frame and adjust the crop. |
| Manual detection stays lit | Green clothing, background, or green screen. Move the detection box, raise the threshold in the **Look** tab, or use **Official** mode. |
| Discord won't connect | Make sure the Discord desktop app is open, then click the Discord pill in the top bar to retry. |

To report a bug, open **Settings → Bug report**, click **Copy info**, and paste it into [Issues](https://github.com/Kurohiko-id/Waku-Discord-Co-op-Webcam-Isolator-Overlay/issues). The report contains no Discord token or secret.

## Privacy

Hi, I'm Kurohiko, a VTuber and the developer of Waku. I care a lot about your privacy.

To keep Waku moving in the right direction, I need a few basic numbers: how many people install Waku, which features get used, and which operating system you're on. That tells me which features are popular and worth improving, and which ones hardly anyone uses.

All of this is **fully anonymous**. I don't know who installed Waku, and I don't know who uses which feature.

**What is sent:**

- A random ID created the first time Waku opens. It isn't linked to your accounts, your name, or your device.
- Waku version, Windows version, and system language.
- Country, estimated from the connection. IP addresses are not stored.
- Names of the features in use, such as Official/Manual speaking mode, image frames, frame count, effects, and Stream Deck. Each feature is counted at most once a day, so there is no per-click record.
- Error messages when something goes wrong. All folder names are removed; only the file name and line number remain.

**Never sent:** Discord accounts or tokens, your friends' names, frame names, layout and preset contents, uploaded images, screenshots, or video.

The data goes to my own server (`dash.kurohiko.id`). It is not sold or shared with anyone. The code that sends it is open in [`electron/stats.js`](electron/stats.js) and [`electron/kuro-stats.cjs`](electron/kuro-stats.cjs). If you'd rather send nothing, block `dash.kurohiko.id` in your firewall or hosts file. Waku keeps working normally.

## Data and uninstall

Settings, layouts, presets, and uploaded images are stored in `%APPDATA%\Waku`. Uninstall from Windows **Settings → Apps**. The data folder is kept, so delete it manually for a clean removal.

## Build from source

Requires Node.js 20 or newer.

```
npm install
npm run app      # run the app (dev mode)
npm test         # run tests
npm run dist     # build the installer in dist/
```

## License

[MIT](LICENSE) © 2026 Kurohiko

---

Fonts in `public/fonts` (Baloo 2, Barlow, Barlow Semi Condensed) are licensed under the SIL Open Font License 1.1.
