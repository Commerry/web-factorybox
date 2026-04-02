import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { ThemeMode, AccentColor } from '@/types'

export const useThemeStore = defineStore('theme', () => {
  const mode = ref<ThemeMode>('system')
  const accent = ref<AccentColor>('sky')
  const isDark = ref(false)

  function init(): void {
    const savedMode = (localStorage.getItem('theme-mode') as ThemeMode) ?? 'system'
    const savedAccent = (localStorage.getItem('theme-accent') as AccentColor) ?? 'sky'
    mode.value = savedMode
    accent.value = savedAccent
    applyTheme()

    // Watch system preference
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (mode.value === 'system') applyTheme()
    })
  }

  function applyTheme(): void {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const dark = mode.value === 'dark' || (mode.value === 'system' && prefersDark)

    isDark.value = dark
    document.documentElement.classList.toggle('dark', dark)

    // Remove all accent classes
    const accents: AccentColor[] = ['sky', 'blue', 'violet', 'emerald', 'rose']
    accents.forEach((a) => document.documentElement.classList.remove(`accent-${a}`))
    document.documentElement.classList.add(`accent-${accent.value}`)
  }

  function setMode(newMode: ThemeMode): void {
    mode.value = newMode
    localStorage.setItem('theme-mode', newMode)
    applyTheme()
  }

  function setAccent(newAccent: AccentColor): void {
    accent.value = newAccent
    localStorage.setItem('theme-accent', newAccent)
    applyTheme()
  }

  function toggle(): void {
    setMode(isDark.value ? 'light' : 'dark')
  }

  return { mode, accent, isDark, init, setMode, setAccent, toggle }
})
