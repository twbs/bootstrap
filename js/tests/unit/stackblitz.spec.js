import { vi } from 'vitest'
import sdk from '@stackblitz/sdk'
import setupStackBlitz, { openExample } from '../../../site/src/assets/stackblitz.js'

vi.mock('@stackblitz/sdk', () => ({ default: { openProject: vi.fn() } }))

describe('StackBlitz theme', () => {
  const originalTheme = document.documentElement.getAttribute('data-bs-theme')
  let host

  beforeEach(() => {
    host = document.createElement('div')
    host.innerHTML = '<div class="bd-code-snippet"><div class="bd-example"><button>Example</button></div><button class="btn-edit"></button></div>'
    document.body.append(host)
    vi.mocked(sdk.openProject).mockClear()
  })

  afterEach(() => {
    host.remove()
    if (originalTheme === null) {
      document.documentElement.removeAttribute('data-bs-theme')
    } else {
      document.documentElement.setAttribute('data-bs-theme', originalTheme)
    }

    vi.unstubAllGlobals()
  })

  for (const theme of ['light', 'dark']) {
    it(`keeps ${theme} mode when opening a docs snippet`, () => {
      document.documentElement.setAttribute('data-bs-theme', theme)
      setupStackBlitz()
      host.querySelector('.btn-edit').click()
      const project = vi.mocked(sdk.openProject).mock.calls[0][0]
      const doc = new DOMParser().parseFromString(project.files['index.html'], 'text/html')
      expect(doc.documentElement.getAttribute('data-bs-theme')).toBe(theme)
    })

    it(`keeps ${theme} mode when opening an example template`, async () => {
      document.documentElement.setAttribute('data-bs-theme', theme)
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<!doctype html><html lang="en" data-bs-theme="auto"><head><title>Example</title></head><body>Example</body></html>')))
      const button = document.createElement('button')
      button.dataset.sbExample = '/examples/test/'
      await openExample(button)
      const project = vi.mocked(sdk.openProject).mock.calls[0][0]
      const doc = new DOMParser().parseFromString(project.files['index.html'], 'text/html')
      expect(doc.documentElement.getAttribute('data-bs-theme')).toBe(theme)
    })
  }
})
