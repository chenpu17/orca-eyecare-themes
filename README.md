# EyeCare Themes for Orca

[简体中文](README.zh-CN.md) · [Orca Marketplace](https://orca.dev/plugins/chenpu17/orca-eyecare-themes) · [Releases](https://github.com/chenpu17/orca-eyecare-themes/releases) · [☆ Star on GitHub](https://github.com/chenpu17/orca-eyecare-themes)

[![Latest release](https://img.shields.io/github/v/release/chenpu17/orca-eyecare-themes)](https://github.com/chenpu17/orca-eyecare-themes/releases/latest)
[![Verify EyeCare](https://github.com/chenpu17/orca-eyecare-themes/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/chenpu17/orca-eyecare-themes/actions/workflows/verify.yml)
[![MIT](https://img.shields.io/badge/license-MIT-41665a)](LICENSE)

Seven light and seven dark palettes for Orca 1.4.284 or later. Switch the app, editor and terminal together. Choose warm paper, muted greens, porcelain blue, a pair of grayscale E-Ink themes or an aurora-lit night.

![Tide Porcelain and Rosewood Nocturne with the same code and terminal output](preview/porcelain-rosewood.png)

## Install and update

Search **EyeCare Themes** in Orca’s [community marketplace](https://orca.dev/plugins/chenpu17/orca-eyecare-themes). Review the publisher, commit and [permissions](#permissions) before enabling this trusted Node worker.

> [!IMPORTANT]
> **Back up custom terminal colors before your first switch.** Applying a preset sets a fixed light or dark mode, stops following the system, enables separate light terminal colors and clears terminal overrides for the selected mode. Selecting your old theme again does not restore those values. Installing, updating or toggling Quick switching leaves your colors untouched.

<details>
<summary>Install or update from the command line</summary>

Start Orca first. On Linux, replace `orca` with `orca-ide`. Choose one installation source.

```bash
# Community marketplace
orca plugin install chenpu17.eyecare-themes

# Or install the latest tagged version directly from GitHub
orca plugin install https://github.com/chenpu17/orca-eyecare-themes
```

If Orca returns `approval_required`, review the access request. If you trust the code, repeat the same command with `--approve` and the exact fingerprint Orca returned.

```bash
orca plugin update chenpu17.eyecare-themes
```

Updates follow the original source. The community catalog may take time to pick up a GitHub release.

</details>

## Flamingo Cay and Luminous Bay

![Code and terminal colors in Flamingo Cay and Luminous Bay with a flamingo and a breaching whale](preview/coast.png)

**Flamingo Cay** pairs a pink salt-flat sidebar with shell paper, raspberry keywords and cobalt functions. **Luminous Bay** sets coral keywords, seafoam strings and electric blue functions against indigo. Both use bold keywords and italic comments. The illustrations appear in the gallery and previews only. The editor and terminal use solid backgrounds.

## Aurora Dawn and Aurora Night

![Code and terminal colors in Aurora Dawn and Aurora Night under the northern lights over a mountain lake](preview/aurora.png)

**Aurora Dawn** pairs a pale lilac background with violet keywords, emerald strings and sapphire functions. In **Aurora Night**, mint strings and ice-blue functions trace the northern lights across a deep teal sky. Gold numbers pick out the stars. Both presets use bold keywords and italic comments. The illustrations appear in the gallery and previews only. The editor and terminal use solid backgrounds.

## Compare the palettes

![Seven light and dark pairs with identical JavaScript, terminal output and six ANSI swatches](preview/palettes.png)

| Light | Dark | Palette |
|---|---|---|
| Matcha Paper · 豆沙绿 | Forest Dusk · 松林夜 | Sage paper and forest charcoal |
| Warm Parchment · 暖羊皮 | Espresso Warm · 暖咖暗 | Sepia and cocoa with amber accents |
| Mist Linen · 晨雾灰 | Slate Calm · 月岩蓝 | Neutral gray and muted slate |
| Tide Porcelain · 汀兰瓷 | Rosewood Nocturne · 紫檀夜 | Celadon with seal red, plum with apricot |
| E-Ink Folio · 墨阅 | E-Ink Night · 墨阅·夜 | Sixteen warm grays in each palette |
| Flamingo Cay · 绯羽滩 | Luminous Bay · 夜光湾 | Pink salt flats and glowing indigo surf |
| Aurora Dawn · 极光晨 | Aurora Night · 极光夜 | Lilac polar mist and aurora-lit night |

These are suggested pairs. Pick any light preset and any dark preset in the gallery, then use **Day/Night** to alternate between your most recent choices.

![E-Ink Folio and E-Ink Night compared with code, diffs and a terminal](preview/ink-pair.png)

**E-Ink** uses grayscale for syntax, Git changes and terminal output. Check the +/− marks in diffs. Choose a color preset if your tools rely on red and green alone. [Inspect the sixteen shades in Folio](preview/ink-folio.png).

**Soft Icons** is optional. Select **Settings → Appearance → Icon Theme → EyeCare Soft Icons** separately. Icons can retain color in E-Ink.

The palettes use muted surfaces and distinct text tones. The tests check body text at 7:1 or higher and syntax colors at 4.5:1 or higher across seven editor surfaces. Visual comfort varies with your display, lighting and preferences. These themes make no medical claims.

## Quick controls

[Preview the gallery in English and Chinese](preview/gallery.png)

| Control | What it does |
|---|---|
| Layers | Open the gallery. Click again to hide the same gallery opened by EyeCare. Collapse a manually opened gallery from the sidebar. |
| Quick switching | On by default when no preference is saved, including after upgrades. Switch it off for preview only. The cycle button disappears and theme commands open the gallery. Your choice persists across restarts. |
| Cycle | Advance through all, light or dark presets. The scope applies to the status bar, gallery and Next Theme command. Gallery filters only change the cards you see. |
| Day/Night | Recall the last preset in the opposite mode. When the current mode is unknown, use this control inside the gallery. |
| 中 / EN | Change the gallery language. Set the status bar language separately in plugin settings. |

Search for `EyeCare` in the command palette to open the gallery. Use Tab and Enter to select any of the 14 presets.

Choose a Coast or Aurora preset from the gallery, by cycling or in Settings → Appearance. Day/Night remembers these choices too. Only the original 10 presets have individual commands, so existing key bindings keep working.

To support the project, choose **Star on GitHub** in the gallery and click **Star** on the repository page.

## FAQ

**Why does the status bar say “Last”?** Orca can change its appearance revision on restart or after a palette refresh. EyeCare keeps your place in the cycle. Open the gallery to match the displayed app colors and mode. This cannot verify separate editor or terminal changes.

**Why was switching cancelled?** If an appearance edit conflicts with a switch, EyeCare cancels the pending switches too. Check your new settings and back up colors before choosing again. A warning icon points to details in the gallery.

**Why won’t the gallery open or collapse?** The command uses the local Orca CLI. The right sidebar entry also works without it. EyeCare only collapses a page it can identify as its own and still visible. If verification fails, use the sidebar collapse button.

## Permissions

The worker runs Node.js code with your user account’s access on the Orca host. Only enable code you trust. The in-gallery switch controls theme changes independently of plugin authorization.

| Capability | Use |
|---|---|
| `appearance:write` | Read the appearance revision and apply app, editor and terminal palettes. |
| `workspace:write` | Run the built-in right sidebar toggle after a visibility check. Orca groups this command with broader workspace access. |
| `settings:own` | Store the cycle scope, status bar language and a backup of your switching preference. |
| `storage:own` | Save switching preference, gallery language, theme history and revision. |

## Development and feedback

Use Node.js 24, pnpm and the Orca CLI. Run `pnpm check:dev` for validation, worker tests and plugin checks during development. On a clean release commit, `pnpm check:changed` also verifies the release entry against HEAD. Release tags must match `v<manifest version>`.

[Report a problem or suggest a palette](https://github.com/chenpu17/orca-eyecare-themes/issues). Please include your Orca version, OS, preset and steps to reproduce. Remove private information from screenshots. Contributions are welcome.

## License

[MIT License](LICENSE) · Copyright © 2026 chenpu17. Keep the copyright and permission notices when redistributing copies or substantial portions of the project.
