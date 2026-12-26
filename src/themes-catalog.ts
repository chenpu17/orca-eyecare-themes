export type ThemeMode = 'light' | 'dark'
export type CycleScope = 'all' | 'light' | 'dark'
export type StatusBarLanguage = 'auto' | 'zh' | 'en'

export interface ThemeSwatches {
  background: string
  sidebar: string
  editor: string
  foreground: string
  muted: string
  primary: string
  keyword: string
  string: string
  func: string
  terminal: readonly [string, string, string, string, string, string]
}

export interface EyeCareThemeMeta {
  id: string
  mode: ThemeMode
  nameEn: string
  nameZh: string
  shortEn: string
  shortZh: string
  taglineEn: string
  taglineZh: string
  careBadgeEn: string
  careBadgeZh: string
  appPath: string
  terminalPath: string
  swatches: ThemeSwatches
}

export const EYECARE_THEMES: readonly EyeCareThemeMeta[] = [
  {
    id: 'matcha-paper',
    mode: 'light',
    nameEn: 'Matcha Paper',
    nameZh: '豆沙绿',
    shortEn: 'Matcha',
    shortZh: '豆沙绿',
    taglineEn: 'Muted sage-green canvas with lower surface luminance than pure white and crisp forest ink.',
    taglineZh: '低饱和豆沙青绿底色，降低纯白背景亮度，搭配深墨绿正文层次清晰。',
    careBadgeEn: 'Soft Sage',
    careBadgeZh: '柔光豆沙绿',
    appPath: 'themes/matcha-paper.json',
    terminalPath: 'terminal/matcha-paper.json',
    swatches: {
      background: '#e6efe4',
      sidebar: '#dce8d9',
      editor: '#ecf3ea',
      foreground: '#1e3024',
      muted: '#3f5747',
      primary: '#2f6f4e',
      keyword: '#823e34',
      string: '#255d3c',
      func: '#215969',
      terminal: ['#9e433c', '#2b6f47', '#8d6122', '#276274', '#694e8c', '#256e67']
    }
  },
  {
    id: 'warm-parchment',
    mode: 'light',
    nameEn: 'Warm Parchment',
    nameZh: '暖羊皮',
    shortEn: 'Parchment',
    shortZh: '暖羊皮',
    taglineEn: 'Warm paper-toned sepia canvas with gentle low-saturation syntax accents for daytime reading.',
    taglineZh: '暖米黄纸感底色与柔和暖色温对比，适合白天长时间阅读文档与代码。',
    careBadgeEn: 'Warm Paper',
    careBadgeZh: '暖调纸感',
    appPath: 'themes/warm-parchment.json',
    terminalPath: 'terminal/warm-parchment.json',
    swatches: {
      background: '#f3ece0',
      sidebar: '#eae0d0',
      editor: '#f7f1e7',
      foreground: '#2e261e',
      muted: '#594b3c',
      primary: '#8c5327',
      keyword: '#8b3d30',
      string: '#2f5e40',
      func: '#2c5a70',
      terminal: ['#9c4338', '#366d48', '#8e581e', '#2f6077', '#6f4e80', '#2e6d68']
    }
  },
  {
    id: 'mist-linen',
    mode: 'light',
    nameEn: 'Mist Linen',
    nameZh: '晨雾灰',
    shortEn: 'Mist',
    shortZh: '晨雾灰',
    taglineEn: 'Matte neutral stone-gray surface toning down pure-white brightness in well-lit spaces.',
    taglineZh: '哑光中性浅灰底色，适当降低纯白背景亮度，适合明亮室内环境。',
    careBadgeEn: 'Matte Neutral',
    careBadgeZh: '哑光中性灰',
    appPath: 'themes/mist-linen.json',
    terminalPath: 'terminal/mist-linen.json',
    swatches: {
      background: '#eaece9',
      sidebar: '#e0e3df',
      editor: '#f0f2ef',
      foreground: '#242a2e',
      muted: '#4d565c',
      primary: '#3a627a',
      keyword: '#833e42',
      string: '#285d46',
      func: '#2f5873',
      terminal: ['#9a4547', '#2e6c4e', '#8a5e25', '#2f5a75', '#665187', '#2c6d75']
    }
  },
  {
    id: 'tide-porcelain',
    mode: 'light',
    nameEn: 'Tide Porcelain',
    nameZh: '汀兰瓷',
    shortEn: 'Porcelain',
    shortZh: '汀兰瓷',
    taglineEn: 'Pale blue porcelain, indigo ink and a touch of seal red for keywords.',
    taglineZh: '青瓷底配靛蓝墨色，用印章朱红标出关键字，松石绿区分字符串。',
    careBadgeEn: 'Sea glass',
    careBadgeZh: '青瓷朱印',
    appPath: 'themes/tide-porcelain.json',
    terminalPath: 'terminal/tide-porcelain.json',
    swatches: {
      background: '#e1edef',
      sidebar: '#d4e5e9',
      editor: '#e8f2f3',
      foreground: '#203742',
      muted: '#3d5865',
      primary: '#225972',
      keyword: '#8a372d',
      string: '#135c50',
      func: '#244f89',
      terminal: ['#983d31', '#186353', '#80501b', '#294f83', '#694980', '#16636b']
    }
  },
  {
    id: 'ink-folio',
    mode: 'light',
    nameEn: 'E-Ink Folio',
    nameZh: '墨阅',
    shortEn: 'Folio',
    shortZh: '墨阅',
    taglineEn: 'Warm paper, charcoal text and sixteen shades of ink. Bold keywords and italic comments separate code from notes.',
    taglineZh: '纸灰底配炭墨字。用十六级灰阶、粗体关键字和斜体注释，排出电子书般的阅读层次。',
    careBadgeEn: '16 tones',
    careBadgeZh: '墨水屏',
    appPath: 'themes/ink-folio.json',
    terminalPath: 'terminal/ink-folio.json',
    swatches: {
      background: '#ddddd7',
      sidebar: '#d4d4ce',
      editor: '#e4e4de',
      foreground: '#242423',
      muted: '#4d4d4b',
      primary: '#323231',
      keyword: '#171716',
      string: '#40403e',
      func: '#323231',
      terminal: ['#242423', '#4d4d4b', '#60605e', '#323231', '#40403e', '#595957']
    }
  },
  {
    id: 'flamingo-cay',
    mode: 'light',
    nameEn: 'Flamingo Cay',
    nameZh: '绯羽滩',
    shortEn: 'Flamingo',
    shortZh: '绯羽滩',
    taglineEn: 'Pink salt flats and shell paper with raspberry keywords, cobalt functions and teal strings.',
    taglineZh: '贝壳色纸面衬着粉盐湖侧栏，莓红关键字、钴蓝函数与孔雀绿字符串彼此呼应。',
    careBadgeEn: 'Salt flats',
    careBadgeZh: '粉盐湖',
    appPath: 'themes/flamingo-cay.json',
    terminalPath: 'terminal/flamingo-cay.json',
    swatches: {
      background: '#f5e3dc',
      sidebar: '#f1d5d3',
      editor: '#f9ece3',
      foreground: '#35293c',
      muted: '#685060',
      primary: '#ae174b',
      keyword: '#a30c45',
      string: '#005954',
      func: '#2045a0',
      terminal: ['#b1173e', '#006447', '#894400', '#2147a1', '#862b85', '#006474']
    }
  },
  {
    id: 'aurora-dawn',
    mode: 'light',
    nameEn: 'Aurora Dawn',
    nameZh: '极光晨',
    shortEn: 'Aurora',
    shortZh: '极光晨',
    taglineEn: 'Violet keywords, emerald strings and sapphire functions stand out against a pale lilac mist.',
    taglineZh: '淡丁香色铺开一层晨雾，紫罗兰关键字、祖母绿字符串和宝石蓝函数映在雾中。',
    careBadgeEn: 'Polar mist',
    careBadgeZh: '极光晨雾',
    appPath: 'themes/aurora-dawn.json',
    terminalPath: 'terminal/aurora-dawn.json',
    swatches: {
      background: '#eae7f3',
      sidebar: '#e1dcf0',
      editor: '#f1eef8',
      foreground: '#272238',
      muted: '#57506e',
      primary: '#5b3ea8',
      keyword: '#6a2a9c',
      string: '#0b6657',
      func: '#1f4f9e',
      terminal: ['#a32a52', '#0b6150', '#8a4a00', '#1f4f9e', '#7a2f8f', '#0f5f78']
    }
  },
  {
    id: 'forest-dusk',
    mode: 'dark',
    nameEn: 'Forest Dusk',
    nameZh: '松林夜',
    shortEn: 'Forest',
    shortZh: '松林夜',
    taglineEn: 'Deep moss-charcoal canvas paired with warm cream ink to soften dark-mode contrast.',
    taglineZh: '深苔藓灰绿暗底搭配暖米白文字，避开纯黑高反差，夜间视觉更柔和。',
    careBadgeEn: 'Soft Moss',
    careBadgeZh: '森系柔对比',
    appPath: 'themes/forest-dusk.json',
    terminalPath: 'terminal/forest-dusk.json',
    swatches: {
      background: '#232a27',
      sidebar: '#1d2421',
      editor: '#272f2b',
      foreground: '#d9d6c5',
      muted: '#a5afa3',
      primary: '#8fb88a',
      keyword: '#e4aca7',
      string: '#a2c48c',
      func: '#92c3bd',
      terminal: ['#d4857e', '#97be87', '#d2b073', '#7fb3b5', '#bc99bc', '#7db8a4']
    }
  },
  {
    id: 'espresso-warm',
    mode: 'dark',
    nameEn: 'Espresso Warm',
    nameZh: '暖咖暗',
    shortEn: 'Espresso',
    shortZh: '暖咖暗',
    taglineEn: 'Warm roasted-cocoa dark surface with muted amber accents for low-light evening sessions.',
    taglineZh: '暖炭棕暗底搭配低饱和琥珀与草绿高亮，整体偏暖色温，适合晚间编码。',
    careBadgeEn: 'Warm Dark',
    careBadgeZh: '暖调深咖',
    appPath: 'themes/espresso-warm.json',
    terminalPath: 'terminal/espresso-warm.json',
    swatches: {
      background: '#241f1d',
      sidebar: '#1e1a18',
      editor: '#292320',
      foreground: '#e2d5c5',
      muted: '#b3a393',
      primary: '#d49a62',
      keyword: '#e2a499',
      string: '#a8c18c',
      func: '#8dbcb8',
      terminal: ['#d48073', '#a1bc87', '#d7a569', '#80b1b0', '#c39ab3', '#84b6a3']
    }
  },
  {
    id: 'slate-calm',
    mode: 'dark',
    nameEn: 'Slate Calm',
    nameZh: '月岩蓝',
    shortEn: 'Slate',
    shortZh: '月岩蓝',
    taglineEn: 'Low-saturation muted night slate balancing clear syntax separation with gentle contrast.',
    taglineZh: '低饱和深石板蓝暗底，保持温和明暗对比与清晰语法层次，适合长会话开发。',
    careBadgeEn: 'Muted Slate',
    careBadgeZh: '低饱和石板',
    appPath: 'themes/slate-calm.json',
    terminalPath: 'terminal/slate-calm.json',
    swatches: {
      background: '#1e242b',
      sidebar: '#191e24',
      editor: '#222931',
      foreground: '#d5dce4',
      muted: '#9eabba',
      primary: '#7eaac9',
      keyword: '#dda6ae',
      string: '#8ec0a4',
      func: '#8cbad9',
      terminal: ['#d28791', '#89bc9f', '#d1b27d', '#80b0d1', '#b49dcb', '#7fb6bd']
    }
  },
  {
    id: 'rosewood-nocturne',
    mode: 'dark',
    nameEn: 'Rosewood Nocturne',
    nameZh: '紫檀夜',
    shortEn: 'Rosewood',
    shortZh: '紫檀夜',
    taglineEn: 'Smoky plum with apricot functions, lavender keywords and cool jade strings.',
    taglineZh: '烟紫底与柔暖米白字，杏金、藤紫和浅玉绿分别标出函数、关键字和字符串。',
    careBadgeEn: 'Plum & gold',
    careBadgeZh: '檀紫杏金',
    appPath: 'themes/rosewood-nocturne.json',
    terminalPath: 'terminal/rosewood-nocturne.json',
    swatches: {
      background: '#2a222f',
      sidebar: '#241d29',
      editor: '#302835',
      foreground: '#e5d7ce',
      muted: '#b8a7b9',
      primary: '#e6b47f',
      keyword: '#c9abe8',
      string: '#9dceb6',
      func: '#e9b985',
      terminal: ['#e39294', '#98c4aa', '#e0b379', '#93b7d9', '#c4a1dc', '#84c1c1']
    }
  },
  {
    id: 'ink-night',
    mode: 'dark',
    nameEn: 'E-Ink Night',
    nameZh: '墨阅·夜',
    shortEn: 'Ink Night',
    shortZh: '墨阅·夜',
    taglineEn: 'Charcoal paper and warm gray text. Bold keywords and softer italic comments mark the rhythm of the page.',
    taglineZh: '炭灰纸面配暖灰字，关键字提亮加粗，注释用柔和的灰色斜体。',
    careBadgeEn: '16 tones',
    careBadgeZh: '墨水屏',
    appPath: 'themes/ink-night.json',
    terminalPath: 'terminal/ink-night.json',
    swatches: {
      background: '#242422',
      sidebar: '#1c1c1a',
      editor: '#292927',
      foreground: '#cfcfc6',
      muted: '#adada5',
      primary: '#c4c4ba',
      keyword: '#e5e5dc',
      string: '#b8b8af',
      func: '#d9d9d0',
      terminal: ['#d9d9d0', '#adada5', '#c4c4ba', '#cfcfc6', '#b8b8af', '#a2a29a']
    }
  },
  {
    id: 'luminous-bay',
    mode: 'dark',
    nameEn: 'Luminous Bay',
    nameZh: '夜光湾',
    shortEn: 'Luminous',
    shortZh: '夜光湾',
    taglineEn: 'Indigo water lit by coral keywords, electric blue functions and seafoam strings.',
    taglineZh: '靛蓝海面点亮珊瑚橙关键字，电蓝函数和薄荷青字符串像夜潮中的微光。',
    careBadgeEn: 'Sea sparkle',
    careBadgeZh: '夜光藻',
    appPath: 'themes/luminous-bay.json',
    terminalPath: 'terminal/luminous-bay.json',
    swatches: {
      background: '#151e38',
      sidebar: '#141b35',
      editor: '#19243f',
      foreground: '#d7dfef',
      muted: '#a4b3d3',
      primary: '#54e6c4',
      keyword: '#ff997e',
      string: '#62e6bc',
      func: '#77d4ff',
      terminal: ['#ff8295', '#53dcaa', '#ffb962', '#75baff', '#c098ff', '#4cdeed']
    }
  },
  {
    id: 'aurora-night',
    mode: 'dark',
    nameEn: 'Aurora Night',
    nameZh: '极光夜',
    shortEn: 'Aurora Night',
    shortZh: '极光夜',
    taglineEn: 'Violet keywords, mint strings and ice-blue functions glow against deep teal, with gold numbers like stars.',
    taglineZh: '青黑色夜空下，极光紫关键字、薄荷绿字符串和冰蓝函数间点缀着星光金数字。',
    careBadgeEn: 'Aurora glow',
    careBadgeZh: '极光夜幕',
    appPath: 'themes/aurora-night.json',
    terminalPath: 'terminal/aurora-night.json',
    swatches: {
      background: '#0f1f24',
      sidebar: '#0c191e',
      editor: '#12262c',
      foreground: '#d8e8e6',
      muted: '#9bb7b5',
      primary: '#4fe0b0',
      keyword: '#c9a4ff',
      string: '#6fe8c0',
      func: '#7cc8ff',
      terminal: ['#ff8fa3', '#57e0b0', '#f6c177', '#7cc8ff', '#c9a4ff', '#5fe0e8']
    }
  }
] as const

export function findThemeById(id: string | null | undefined): EyeCareThemeMeta | undefined {
  if (!id) return undefined
  return EYECARE_THEMES.find((theme) => theme.id === id)
}

export function themesForScope(scope: CycleScope): readonly EyeCareThemeMeta[] {
  if (scope === 'all') return EYECARE_THEMES
  return EYECARE_THEMES.filter((theme) => theme.mode === scope)
}

export function pickNextTheme(
  currentId: string | null | undefined,
  scope: CycleScope
): EyeCareThemeMeta {
  const pool = themesForScope(scope)
  const list = pool.length > 0 ? pool : EYECARE_THEMES
  const index = list.findIndex((theme) => theme.id === currentId)
  return list[(index + 1) % list.length]!
}
