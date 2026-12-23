import css from '../../../scss/bootstrap.scss?inline'
import Combobox from '../../src/combobox.js'
import { clearFixture, getFixture } from '../helpers/fixture.js'

describe('Combobox control sizing', () => {
  let fixture
  let style

  beforeEach(() => {
    fixture = getFixture()
    style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
  })

  afterEach(() => {
    style.remove()
    clearFixture()
  })

  for (const direction of ['ltr', 'rtl']) {
    it(`should ignore generated fields before an input group toggle in ${direction}`, () => {
      fixture.innerHTML = `
        <div class="input-group" dir="${direction}">
          <button type="button" class="combobox-toggle form-control" data-bs-toggle="combobox">
            <span class="combobox-value"></span>
          </button>
          <div class="menu">
            <button type="button" class="menu-item selected" data-bs-value="a">A</button>
            <button type="button" class="menu-item" data-bs-value="b">B</button>
          </div>
        </div>
      `
      const toggle = fixture.querySelector('.combobox-toggle')
      const styles = getComputedStyle(toggle)
      const radius = styles.borderStartStartRadius
      expect(radius).not.toEqual('0px')
      const combobox = new Combobox(toggle, { name: 'roles', multiple: true })

      try {
        expect(styles.borderStartStartRadius).toEqual(radius)
        expect(styles.marginInlineStart).toEqual('0px')
        combobox.add('b')
        expect(fixture.querySelectorAll('input[type="hidden"]')).toHaveSize(2)
        expect(styles.borderStartStartRadius).toEqual(radius)
        expect(styles.marginInlineStart).toEqual('0px')

        const addon = document.createElement('span')
        addon.className = 'input-group-text'
        toggle.parentElement.prepend(addon)
        expect(styles.borderStartStartRadius).toEqual('0px')
        expect(Number.parseFloat(styles.marginInlineStart)).toBeLessThan(0)
      } finally {
        combobox.dispose()
      }
    })
  }

  for (const [name, height, padding, fontSize, lineHeight] of [
    ['compact', 30, 4, 14, 20],
    ['default', 38, 6, 16, 24],
    ['spacious', 48, 10, 18, 26]
  ]) {
    it(`should match other controls with ${name} sizing tokens`, () => {
      fixture.style.setProperty('--btn-input-min-height', `${height}px`)
      fixture.style.setProperty('--btn-input-padding-y', `${padding}px`)
      fixture.style.setProperty('--btn-input-font-size', `${fontSize}px`)
      fixture.style.setProperty('--btn-input-line-height', `${lineHeight}px`)
      fixture.innerHTML = `
        <input class="form-control" aria-label="Reference">
        <div class="combobox-control">
          <span class="chip">Design<button class="chip-dismiss" type="button" aria-label="Remove Design">×</button></span>
          <input class="form-ghost" aria-label="Editor">
        </div>
      `
      const input = fixture.querySelector('.form-control')
      const control = fixture.querySelector('.combobox-control')
      expect(input.getBoundingClientRect().height).toBeCloseTo(height, 1)
      expect(control.getBoundingClientRect().height).toBeCloseTo(height, 1)
      const chip = control.querySelector('.chip').getBoundingClientRect()
      const dismiss = control.querySelector('.chip-dismiss').getBoundingClientRect()
      expect(dismiss.height).toBeLessThanOrEqual(chip.height)
    })
  }
})
