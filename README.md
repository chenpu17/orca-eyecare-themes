# EyeCare Themes (`eyecare-themes`)

[☆ Star on GitHub · 给项目点星](https://github.com/chenpu17/orca-eyecare-themes)

Ten soft-contrast presets for Orca 1.4.284 or newer. Each includes app, editor and terminal colors. The matching icon theme is optional.

需要 Orca 1.4.284 或更高版本。十套主题可同步切换界面、代码高亮和终端配色。文件图标需在「设置 → 外观」中单独选择。

![汀兰瓷与紫檀夜的编辑器和终端配色示意图](preview/porcelain-rosewood.png)

## Install and update / 安装与更新

With Orca running, install the latest tagged version from GitHub. On Linux, use `orca-ide` in place of `orca`.

启动 Orca 后，在终端执行安装命令。Linux 用户请将命令开头的 `orca` 换成 `orca-ide`。

```bash
orca plugin install https://github.com/chenpu17/orca-eyecare-themes
```

If Orca returns `approval_required`, review the repository, commit and [permissions](#permissions). Only proceed if you trust the code. Rerun the command with `--approve` and the exact fingerprint Orca returned. To update a GitHub install, run `orca plugin update chenpu17.eyecare-themes`.

如提示 `approval_required`，请先核对仓库、提交与下方四项权限。确认信任后，在原命令后追加 `--approve` 和本次返回的授权指纹。通过 GitHub 安装的用户可运行 `orca plugin update chenpu17.eyecare-themes` 更新。**首次切换前请备份终端自定义颜色。**

## Included Presets (10 Themes)

### Daytime / Light (低饱和浅色)
- **Matcha Paper (豆沙绿)** — Muted sage-green canvas (`#E6EFE4`) with deep forest ink (`#1E3024`)
- **Warm Parchment (暖羊皮)** — Warm paper-toned sepia (`#F3ECE0`) with soft daytime contrast
- **Mist Linen (晨雾灰)** — Matte neutral stone gray (`#EAECE9`) toning down pure-white brightness
- **Tide Porcelain (汀兰瓷)** — Celadon blue (`#E1EDEF`), indigo functions and seal-red keywords
- **E-Ink Folio (墨阅)** — Sixteen warm grays, bold keywords and italic comments on paper gray (`#DDDDD7`). Git changes and ANSI colors use shades of ink. Look for the +/− marks in diffs.

![墨阅的代码、差异行与终端灰阶预览](preview/ink-folio.png)

墨阅用 16 级暖灰模拟电子纸，代码与终端都采用灰阶。查看差异时可结合明暗与加减号区分增删。依赖红绿提示的终端工具建议使用彩色主题。文件图标仍由独立的图标主题控制。

### Night / Dark (柔和暗色)
- **Forest Dusk (松林夜)** — Deep moss charcoal (`#232A27`) with warm cream text (`#D9D6C5`)
- **Espresso Warm (暖咖暗)** — Warm cocoa dark (`#241F1D`) with muted amber accents
- **Slate Calm (月岩蓝)** — Low-saturation muted slate (`#1E242B`) with gentle dark-mode contrast
- **Rosewood Nocturne (紫檀夜)** — Smoked plum (`#2A222F`), apricot functions and lavender keywords
- **E-Ink Night (墨阅·夜)** — Charcoal paper (`#242422`) and warm gray type in 16 tones. Brighter bold keywords, softer italic comments and underlined Markdown links preserve the daytime edition’s hierarchy.

![墨阅与墨阅·夜的明暗对照](preview/ink-pair.png)

在画廊中依次应用「墨阅」和「墨阅·夜」后，日夜按钮会在两款之间切换，直到选用其他主题。两款均使用灰阶终端与差异配色，查看增删时可结合加减号判断。

### Soft Icon Theme
- **EyeCare Soft Icons (护眼柔光图标)** — Low-glare geometric SVG file & folder icons harmonious on both light and dark presets (select once in **Settings → Appearance → Icon Theme**).

## Status Bar Quick Controls

[Preview the sidebar in English and Chinese · 查看中英文画廊](preview/gallery.png)

**Quick switching is on by default** when no preference is saved, including after an upgrade. Installing, updating and changing the switch leave your colors untouched. Before applying a preset, back up custom terminal colors. Orca clears overrides for the selected mode.

Open **EyeCare** with the layers button. Turn off **Quick switching** for preview only. The cycle button disappears from the status bar and palette commands open the gallery. Turn it back on there at any time. Your choice survives restarts. A warning icon points to error details in the gallery.

**未保存开关设置时，一键切换默认开启，升级后也适用。** 安装、升级和拨动开关都不会改变配色。首次切换前请备份终端自定义颜色，应用主题会清除对应模式的自定义值。

点击状态栏的图层按钮打开 EyeCare，关闭「一键切换」即可仅预览。状态栏会隐藏双箭头按钮，主题命令只打开画廊。随时可以在画廊重新开启，重启后会保留选择。若轮换按钮显示警告图标，请打开画廊查看错误详情。画廊的明暗筛选与状态栏轮换范围相互独立。

- The refresh button cycles through all, light or dark presets. The layers button opens the desktop gallery. Click again to hide that same gallery. Opening it manually leaves it under your control.
- Day/Night recalls the last light and dark presets you used, including palettes identified when the gallery opens. The gallery also supports keyboard navigation with Tab and Enter.

点击状态栏的图层按钮打开画廊，再点一次可收起这次打开的画廊。切到文件树后再点会重新打开画廊。从右侧栏手动打开的画廊请用侧栏的折叠按钮收起。

Orca can finish its open command before the gallery starts loading. EyeCare accepts the first page that starts during the command or within 750 ms of its success. The page can finish loading later. To hide it, EyeCare checks that the same page is still visible. If the check fails, use the sidebar’s collapse button.

Orca 可能先确认打开侧栏，稍后才加载画廊。EyeCare 只识别从发出打开命令到成功返回后 750 毫秒内开始加载的首个页面，页面可以稍后加载完成。再次点击时，插件会确认同一页面仍然可见。收起失败可再次点击重试，无法确认时请用侧栏折叠按钮。

画廊底部的「在 GitHub 上点星」会打开项目主页。登录 GitHub 后，点击仓库右上角的 **Star** 即可。无法打开浏览器时，可复制画廊显示的仓库地址。

## What changes

Orca sets a fixed light or dark mode, selects the app, editor and terminal palette, enables separate light terminal colors and clears custom terminal colors for that mode. Save custom values before switching. You can select your old themes in Settings → Appearance, but you must re-enter cleared overrides manually.

切换会停止跟随系统，启用独立浅色终端并清除对应模式的终端自定义颜色。请先记录自定义值。重新选择原主题不会还原这些值。

A conflicting appearance edit cancels the switch. Review any new terminal colors before choosing a preset again. With the gallery open, changes in system light/dark mode refresh the detected palette.

切换过程中如有其他外观设置更新，本次操作会取消。请核对并备份新设置后再选择主题。跟随系统切换明暗时，已打开的画廊会根据新画面重新识别配色。

The worker checks the appearance revision every five seconds while tracking a selection. After an Orca restart, a new revision cannot identify the active theme. “Last” labels the last known preset and guides cycling and Day/Night until the gallery reads the displayed mode and app colors. Color matching identifies the app palette only. If the mode is unknown after an external change, open the gallery before toggling.

重启后若状态栏或画廊显示「上次」，表示轮换和日夜切换暂以上次识别的主题为起点。打开画廊会根据当前明暗模式、背景和文字颜色重新识别界面主题，记住该模式下的最近选择。识别到其他配色后会停止定时读取外观。编辑器与终端单独修改的颜色无法通过该方式确认。

## Permissions

This is a trusted Node worker. Opening the gallery from a command uses the local Orca CLI. The sidebar entry also works without the CLI.

- `workspace:write` — Run Orca’s built-in right sidebar toggle only after the gallery opened by EyeCare answers a visibility check. Orca groups this command with broader workspace permissions.
- `appearance:write` — Publish and select synchronized app, editor, and terminal themes
- `settings:own` — Read and update EyeCare's own settings (`cycleScope`, `statusBarLanguage`)
- `storage:own` — Persist the recognized palette, appearance revision, day/night history and UI preferences

插件以当前用户身份运行 Node 代码。四项权限分别用于执行内置的右侧栏折叠命令（`workspace:write` 也允许其他工作区操作）、同步外观、管理插件设置和保存主题历史。安装授权与画廊中的「一键切换」开关相互独立。

## Development

With Node.js 24, pnpm and the Orca CLI, run `pnpm check:changed` on a clean release commit to validate, test, check and print the release entry. Individual commands are available during development.

```bash
orca plugin validate . --json
orca plugin test . --json
orca plugin check . --json
orca plugin dev watch . --json
```
