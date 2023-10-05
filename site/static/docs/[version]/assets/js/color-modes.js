/*!
 * Color mode toggler for Bootstrap's docs (https://getbootstrap.com/)
 * Copyright 2011-2026 The Bootstrap Authors
 * Licensed under the Creative Commons Attribution 3.0 Unported License.
 */

(() => {
  'use strict'

  const getStoredTheme = () => localStorage.getItem('theme')
  const setStoredTheme = theme => localStorage.setItem('theme', theme)

  const getPreferredTheme = () => {
    const storedTheme = getStoredTheme()
    if (storedTheme) {
      return storedTheme
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }

  const setTheme = theme => {
    if (theme === 'auto') {
      document.documentElement.setAttribute('data-bs-theme', (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
    } else {
      document.documentElement.setAttribute('data-bs-theme', theme)
    }
  }

  setTheme(getPreferredTheme())

  const showActiveTheme = (theme, focus = false, themeSwitcher = document.querySelector('#bd-theme')) => {
    const dropdown = themeSwitcher && themeSwitcher.closest('.dropdown')
    const btnToActive = dropdown && dropdown.querySelector(`[data-bs-theme-value="${theme}"]`)
    if (!btnToActive) {
      return
    }

    const label = themeSwitcher.id === 'bd-theme' ?
      document.querySelector('#bd-theme-text').textContent :
      'Toggle example theme'
    const activeThemeIcon = themeSwitcher.querySelector('.theme-icon-active use')
    const svgOfActiveBtn = btnToActive.querySelector('svg use').getAttribute('href')

    dropdown.querySelectorAll('[data-bs-theme-value]').forEach(element => {
      element.classList.remove('active')
      element.setAttribute('aria-pressed', 'false')
    })

    btnToActive.classList.add('active')
    btnToActive.setAttribute('aria-pressed', 'true')
    activeThemeIcon.setAttribute('href', svgOfActiveBtn)
    themeSwitcher.setAttribute('aria-label', `${label} (${theme})`)

    if (focus) {
      themeSwitcher.focus()
    }
  }

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    const storedTheme = getStoredTheme()
    if (storedTheme !== 'light' && storedTheme !== 'dark') {
      setTheme(getPreferredTheme())
    }
  })

  window.addEventListener('DOMContentLoaded', () => {
    showActiveTheme(getPreferredTheme())

    document.querySelectorAll('[data-bs-theme-value]')
      .forEach(toggle => {
        toggle.addEventListener('click', () => {
          const theme = toggle.getAttribute('data-bs-theme-value')

          const localDropdown = toggle.closest('.btn-theme')

          if (localDropdown) {
            const example = localDropdown.closest('.bd-code-snippet').querySelector(':scope > .bd-example')

            if (theme === 'body') {
              example.removeAttribute('data-bs-theme')
            } else {
              example.setAttribute('data-bs-theme', theme)
            }

            showActiveTheme(theme, true, localDropdown.querySelector('.dropdown-toggle'))
            return
          }

          setStoredTheme(theme)
          setTheme(theme)
          showActiveTheme(theme, true)
        })
      })
  })
})()
