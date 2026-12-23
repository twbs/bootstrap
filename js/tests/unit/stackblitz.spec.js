import sdk from '@stackblitz/sdk'
import { vi } from 'vitest'
import bindStackBlitzButtons, { openExample } from '../../../site/src/assets/stackblitz.js'
import { clearFixture, getFixture } from '../helpers/fixture.js'

describe('StackBlitz', () => {
  const example = `
    <div class="form-range">
      <input type="range" class="form-range-input">
    </div>
    <div data-bs-spy="scroll"></div>
    <div data-bs-autoplay="true"></div>
  `

  afterEach(() => {
    vi.restoreAllMocks()
    clearFixture()
  })

  it('starts only ScrollSpy manually in a docs snippet and keeps the source markup', () => {
    getFixture().innerHTML = `
      <div class="bd-code-snippet">
        <div class="bd-example">${example.replace('class="form-range"', 'class="form-range" style="--bs-range-fill: 0.5"')}</div>
        <template class="bd-example-source">${example}</template>
        <button type="button" class="btn-edit"></button>
      </div>
    `
    const openProject = vi.spyOn(sdk, 'openProject').mockImplementation(() => {})

    bindStackBlitzButtons()
    getFixture().querySelector('.btn-edit').click()

    const { files } = openProject.mock.calls[0][0]
    expect(files['index.html']).toContain('class="form-range"')
    expect(files['index.html']).not.toContain('--bs-range-fill')
    expect(files['index.js']).toContain('ScrollSpy.getOrCreateInstance')
    expect(files['index.js']).not.toContain('Carousel.getOrCreateInstance')
    expect(files['index.js']).not.toContain('Range.getOrCreateInstance')
  })

  it('starts the window load plugins manually in a full-page example', async () => {
    const openProject = vi.spyOn(sdk, 'openProject').mockImplementation(() => {})
    vi.spyOn(window, 'fetch').mockResolvedValue(new Response(`<!doctype html><title>Example</title>${example}`))

    const button = document.createElement('button')
    button.dataset.sbExample = '/docs/examples/stackblitz/'
    await openExample(button)

    const { files } = openProject.mock.calls[0][0]
    expect(files['index.js']).toContain('ScrollSpy.getOrCreateInstance')
    expect(files['index.js']).toContain('Carousel.getOrCreateInstance')
    expect(files['index.js']).not.toContain('Range.getOrCreateInstance')
  })
})
