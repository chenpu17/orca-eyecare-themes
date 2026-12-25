import type {
  CycleScope,
  EyeCareThemeMeta,
  StatusBarLanguage,
  ThemeMode
} from './themes-catalog.ts'

export interface PanelAppearance {
  mode: ThemeMode
  background: string
  foreground: string
}

export interface EyeCareStateSnapshot {
  themes: readonly EyeCareThemeMeta[]
  activeThemeId: string | null
  previousThemeId: string | null
  lastLightId: string
  lastDarkId: string
  cycleScope: CycleScope
  statusBarLanguage: StatusBarLanguage
  canApplyAppearance: boolean
  switchingEnabled: boolean
  lastError: string | null
}

declare module 'orca' {
  interface PluginRequests {
    'eyecare.getState': {
      input: PanelAppearance | undefined
      output: EyeCareStateSnapshot
    }
    'eyecare.applyTheme': {
      input: { themeId: string }
      output: EyeCareStateSnapshot
    }
    'eyecare.cycleTheme': {
      input: { scope?: CycleScope } | undefined
      output: EyeCareStateSnapshot
    }
    'eyecare.toggleDayNight': {
      input: PanelAppearance | undefined
      output: EyeCareStateSnapshot
    }
    'eyecare.setCycleScope': {
      input: { scope: CycleScope }
      output: EyeCareStateSnapshot
    }
    'eyecare.enableSwitching': {
      input?: undefined
      output: EyeCareStateSnapshot
    }
  }

  interface PluginPanelEvents {
    'eyecare.state': EyeCareStateSnapshot
  }
}

export {}
