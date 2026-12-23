import { page } from 'vitest/browser'
import bootstrapCss from '../../../scss/bootstrap.scss?inline'
import NavOverflow from '../../src/nav-overflow.js'
import { clearFixture, getFixture } from '../helpers/fixture.js'

describe('Nav overflow alignment', () => {
  let fixture
  let stylesheet
  let viewport

  beforeAll(() => {
    fixture = getFixture()
    stylesheet = document.createElement('style')
    stylesheet.textContent = bootstrapCss
    document.head.append(stylesheet)
    viewport = { width: window.innerWidth, height: window.innerHeight }
  })

  afterEach(() => {
    clearFixture()
  })

  afterAll(async () => {
    stylesheet.remove()
    await page.viewport(viewport.width, viewport.height)
  })

  for (const [classes, width, direction, alignment] of [
    ['', 900, 'ltr', 'default'],
    ['justify-content-center', 900, 'ltr', 'center'],
    ['justify-content-end', 900, 'rtl', 'end'],
    ['md:justify-content-center', 700, 'ltr', 'default'],
    ['md:justify-content-center', 900, 'ltr', 'center'],
    ['md:justify-content-end', 900, 'ltr', 'end'],
    ['justify-content-center md:justify-content-start', 700, 'ltr', 'center'],
    ['justify-content-center md:justify-content-start', 900, 'ltr', 'start'],
    ['md:justify-content-start', 900, 'ltr', 'start'],
    ['justify-content-between', 900, 'ltr', 'between'],
    ['justify-content-around', 900, 'ltr', 'around'],
    ['justify-content-evenly', 900, 'ltr', 'evenly']
  ]) {
    it(`should use ${alignment} alignment for ${classes || 'the default nav'} at ${width}px in ${direction}`, async () => {
      await page.viewport(width, 700)
      const items = ['One', 'Two', 'Three', 'Four', 'Five'].map(label => `
        <li class="nav-item" style="inline-size: 80px">
          <a class="nav-link" href="#">${label}</a>
        </li>
      `).join('')
      fixture.innerHTML = `
        <div class="justify-content-center">
          <div class="nav-overflow" dir="${direction}" style="inline-size: 240px">
            <ul class="nav ${classes}" style="--nav-gap: 8px">${items}</ul>
          </div>
        </div>`

      const wrapper = fixture.querySelector('.nav-overflow')
      const nav = wrapper.firstElementChild
      const overflow = new NavOverflow(wrapper, { moreText: false })

      try {
        const bounds = nav.getBoundingClientRect()
        const first = nav.firstElementChild.getBoundingClientRect()
        const toggle = nav.querySelector('.nav-overflow-item').getBoundingClientRect()
        const startSpace = direction === 'ltr' ? first.left - bounds.left : bounds.right - first.right
        const endSpace = direction === 'ltr' ? bounds.right - toggle.right : toggle.left - bounds.left

        expect(first.width).toBeGreaterThan(0)
        expect(toggle.width).toBeGreaterThan(0)
        expect(nav.querySelector('.nav-overflow-menu').childElementCount).toBeGreaterThan(0)

        if (['center', 'end', 'around', 'evenly'].includes(alignment)) {
          expect(startSpace).toBeGreaterThan(0)
        } else {
          expect(startSpace).toBeCloseTo(0, 1)
        }

        if (['center', 'around', 'evenly'].includes(alignment)) {
          expect(endSpace).toBeCloseTo(startSpace, 1)
        } else if (alignment === 'start') {
          expect(endSpace).toBeGreaterThan(0)
        } else {
          expect(endSpace).toBeCloseTo(0, 1)
        }

        const extraGap = nav.children[1].getBoundingClientRect().left - first.right - 8
        if (alignment === 'between') {
          expect(extraGap).toBeGreaterThan(0)
        } else if (['around', 'evenly'].includes(alignment)) {
          expect(extraGap).toBeCloseTo(alignment === 'around' ? startSpace * 2 : startSpace, 1)
        }
      } finally {
        overflow.dispose()
      }
    })
  }

  it('should keep a custom toggle at the end when only the toggle has an alignment utility', () => {
    fixture.innerHTML = `
      <div class="nav-overflow" style="inline-size: 240px">
        <ul class="nav">
          <li class="nav-item nav-overflow-keep"><a class="nav-link" href="#">One</a></li>
          <li class="nav-item"><a class="nav-link" href="#">Two</a></li>
          <li class="nav-item nav-overflow-item justify-content-center">
            <button class="nav-link nav-overflow-toggle" type="button" data-bs-toggle="menu">More</button>
            <div class="nav-overflow-menu menu"></div>
          </li>
        </ul>
      </div>`

    const wrapper = fixture.firstElementChild
    const nav = wrapper.firstElementChild
    const overflow = new NavOverflow(wrapper, { collapseBelow: 300 })

    try {
      const navBounds = nav.getBoundingClientRect()
      const itemBounds = nav.firstElementChild.getBoundingClientRect()
      const toggleBounds = nav.lastElementChild.getBoundingClientRect()
      expect(toggleBounds.width).toBeGreaterThan(0)
      expect(toggleBounds.left - itemBounds.right).toBeGreaterThan(0)
      expect(toggleBounds.right).toBeCloseTo(navBounds.right, 1)
    } finally {
      overflow.dispose()
    }
  })
})
