# EyeCare 护眼主题 · Orca

[English](README.md) · [Orca 插件市场](https://orca.dev/plugins/chenpu17/orca-eyecare-themes) · [版本记录](https://github.com/chenpu17/orca-eyecare-themes/releases) · [☆ 在 GitHub 上点星](https://github.com/chenpu17/orca-eyecare-themes)

[![最新版本](https://img.shields.io/github/v/release/chenpu17/orca-eyecare-themes)](https://github.com/chenpu17/orca-eyecare-themes/releases/latest)
[![自动校验](https://github.com/chenpu17/orca-eyecare-themes/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/chenpu17/orca-eyecare-themes/actions/workflows/verify.yml)
[![MIT](https://img.shields.io/badge/license-MIT-41665a)](LICENSE)

适用于 Orca 1.4.284 及以上版本。七款浅色、七款深色，一次切换界面、编辑器和终端。喜欢纸张质感可以试试暖羊皮，偏爱鲜明配色可以看看海岸和极光系列，长时间阅读代码可以从墨阅系列开始。

![汀兰瓷与紫檀夜的编辑器和终端配色对比](preview/porcelain-rosewood.png)

## 安装与更新

在 Orca [社区插件市场](https://orca.dev/plugins/chenpu17/orca-eyecare-themes)搜索 **EyeCare Themes**。启用前请核对发布者、提交和[权限说明](#权限说明)。

> [!IMPORTANT]
> **首次切换前，请备份终端自定义颜色。** 应用预设会停止跟随系统，固定为浅色或深色，启用独立浅色终端配色，并清除对应模式的终端自定义值。重新选回原主题无法恢复这些值。安装、更新和拨动「一键切换」开关都不会改变颜色。

<details>
<summary>使用命令行安装或更新</summary>

先启动 Orca，在下面两种来源中任选一种。Linux 用户请将命令开头的 `orca` 换成 `orca-ide`。

```bash
# 从社区插件市场安装
orca plugin install chenpu17.eyecare-themes

# 或直接安装 GitHub 最新标签版
orca plugin install https://github.com/chenpu17/orca-eyecare-themes
```

如提示 `approval_required`，请先查看授权请求。确认信任后，在原安装命令末尾追加 `--approve` 和本次返回的完整授权指纹。

```bash
orca plugin update chenpu17.eyecare-themes
```

更新会沿用原安装来源。GitHub 发布新版本后，社区目录可能需要一些时间才能同步。

</details>

## 海岸昼夜 · 绯羽滩与夜光湾

![绯羽滩与夜光湾的代码和终端对照，分别配以火烈鸟和跃鲸插画](preview/coast.png)

**绯羽滩**把粉盐湖的暖色留给侧栏，让莓红关键字和钴蓝函数落在浅贝壳色的编辑区。**夜光湾**用靛蓝衬托珊瑚橙关键字，薄荷青字符串和电蓝函数在暗处也容易分辨。两款都用粗体标记关键字、斜体标记注释。插画只用于画廊和预览图，编辑器与终端保持纯色背景。

## 极光昼夜 · 极光晨与极光夜

![极光晨与极光夜的代码和终端配色，上方是日月、雪山与湖面上的极光](preview/aurora.png)

**极光晨**以淡丁香色的晨雾为底，衬出紫罗兰关键字、祖母绿字符串和宝石蓝函数。**极光夜**把背景换成青黑色的极地夜空，薄荷绿和冰蓝交织成光幕，金色数字像散落的星光。两款都用粗体标记关键字、斜体标记注释。插画只用于画廊和预览图，编辑器与终端保持纯色背景。

## 十四套主题总览

![用相同的 JavaScript、终端输出和六种 ANSI 色块对照七组明暗配色](preview/palettes.png)

| 浅色 | 深色 | 配色特点 |
|---|---|---|
| 豆沙绿 · Matcha Paper | 松林夜 · Forest Dusk | 青绿纸面与苔绿炭底 |
| 暖羊皮 · Warm Parchment | 暖咖暗 · Espresso Warm | 暖色纸张与琥珀色高亮 |
| 晨雾灰 · Mist Linen | 月岩蓝 · Slate Calm | 中性浅灰与低饱和蓝灰 |
| 汀兰瓷 · Tide Porcelain | 紫檀夜 · Rosewood Nocturne | 青瓷朱印与紫檀杏色 |
| 墨阅 · E-Ink Folio | 墨阅·夜 · E-Ink Night | 每款使用 16 级暖灰 |
| 绯羽滩 · Flamingo Cay | 夜光湾 · Luminous Bay | 粉盐湖与靛蓝夜潮 |
| 极光晨 · Aurora Dawn | 极光夜 · Aurora Night | 丁香晨雾与极光夜幕 |

上表是推荐搭配。你可以在画廊中任选一款浅色和一款深色，「日夜切换」会记住各自最近的选择。

![墨阅与墨阅·夜的代码、差异行与终端预览](preview/ink-pair.png)

**墨水屏系列**用灰阶呈现语法高亮、Git 变更和终端输出。查看差异时可结合加减号区分增删。若终端工具仅依靠红绿区分状态，建议使用彩色主题。[查看墨阅的 16 级灰阶](preview/ink-folio.png)。

**柔光图标**可在「设置 → 外观 → 图标主题」中单独选择 EyeCare Soft Icons。文件图标独立于配色，墨水屏模式下也可能保留颜色。

主题使用低饱和背景与层次清晰的文字。测试要求正文对比度至少达到 7:1，语法高亮在七种编辑器背景上至少达到 4.5:1。视觉舒适度因显示器、环境光线和个人偏好而异，主题不提供医疗功效。

## 快捷操作

[查看中英文画廊](preview/gallery.png)

| 控件 | 用法 |
|---|---|
| 图层按钮 | 点击打开画廊，再点可收起本次打开的画廊。手动打开的画廊请用侧栏按钮收起。 |
| 一键切换 | 未保存偏好时默认开启，升级后同样适用。关闭后仅预览，状态栏轮换按钮隐藏，主题命令会打开画廊。重启后保留选择。 |
| 轮换 | 可选全部、仅浅色、仅暗色。范围同时影响状态栏、画廊和下一主题命令。画廊筛选只改变显示的卡片。 |
| 日夜切换 | 调用另一种模式下最近使用的主题。当前模式不明确时，请在画廊中操作。 |
| 中 / EN | 切换画廊语言。状态栏语言可在插件设置里单独指定。 |

在命令面板中搜索 `EyeCare`，选择打开画廊的命令。用 Tab 移到任意一款主题，按 Enter 应用。

海岸和极光系列仅通过画廊、轮换或「设置 → 外观」选择，日夜切换也会记住你的选择。原有 10 套主题保留独立命令，已有快捷键绑定继续有效。

喜欢这个项目的话，可以点击画廊底部的「在 GitHub 上点星」，再到仓库页面点击 **Star**。

## 常见问题

**为什么状态栏显示「上次」？** Orca 重启或刷新配色时，外观版本号可能变化。插件会保留轮换位置。打开画廊后，插件会根据实际显示的明暗模式、背景色和文字颜色识别界面主题。单独修改的编辑器或终端颜色无法通过这种方式确认。

**为什么切换被取消了？** 如果切换与其他外观修改冲突，插件会一并取消之前排队的切换。请先核对并备份新的终端颜色，再重新选择。状态栏出现警告图标时，可在画廊查看详情。

**画廊打不开或无法收起怎么办？** 通过命令打开画廊需要本机 Orca CLI，缺少 CLI 时仍可点击右侧栏 EyeCare 图标。插件只会收起自己打开且仍然可见的页面。无法确认时，请使用侧栏折叠按钮。

## 权限说明

插件会以当前用户身份在 Orca 宿主上运行 Node.js 代码，请仅启用你信任的插件。安装授权和画廊中的「一键切换」开关分别管理。

| 权限 | 使用范围 |
|---|---|
| `appearance:write` | 读取外观版本号，同步应用界面、编辑器和终端配色。 |
| `workspace:write` | 确认画廊可见后执行内置右侧栏折叠命令。Orca 将此命令与其他工作区写入操作归在同一权限下。 |
| `settings:own` | 保存轮换范围、状态栏语言和切换偏好的备份。 |
| `storage:own` | 保存切换偏好、画廊语言、主题历史和外观版本号。 |

## 开发与反馈

使用 Node.js 24、pnpm 和 Orca CLI。开发时运行 `pnpm check:dev` 完成校验与测试。发布前在工作区干净的提交上运行 `pnpm check:changed`，额外核对发布条目与 HEAD。发布标签须为 `v` 加清单版本号。

欢迎[反馈问题或建议新配色](https://github.com/chenpu17/orca-eyecare-themes/issues)。请附上 Orca 版本、操作系统、所用主题和复现步骤。上传截图前请遮盖私密信息。

## 开源许可

[MIT License](LICENSE) · Copyright © 2026 chenpu17。欢迎使用、修改和分享。分发项目副本或实质性部分时，请保留版权声明及许可声明。
