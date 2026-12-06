import css from '../../../scss/bootstrap.scss?inline'
import { clearFixture, getFixture } from '../helpers/fixture.js'

describe('Accordion layout', () => {
  let fixture
  let style

  beforeEach(() => {
    fixture = getFixture()
    // Hit testing needs the fixture on screen
    fixture.style.top = '0'
    fixture.style.left = '0'
    style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
  })

  afterEach(() => {
    style.remove()
    clearFixture()
    fixture.style.top = '-10000px'
    fixture.style.left = '-10000px'
  })

  const item = () => `
    <details class="accordion-item" open>
      <summary class="accordion-header">Section</summary>
      <div class="accordion-body p-0"><div class="wide" style="width: 450px; height: 20px"></div></div>
    </details>
  `

  // A point just past the inline end of the accordion, level with the wide content
  const overflowsAccordion = (accordion, wide) => {
    const box = accordion.getBoundingClientRect()
    const rect = wide.getBoundingClientRect()
    const x = getComputedStyle(accordion).direction === 'rtl' ? box.left - 10 : box.right + 10
    return document.elementFromPoint(x, rect.top + (rect.height / 2)) === wide
  }

  for (const dir of ['ltr', 'rtl']) {
    it(`should let wide content overflow every flush panel the same way (${dir})`, () => {
      fixture.innerHTML = `
        <div dir="${dir}" style="width: 300px; margin-inline: 100px">
          <div class="accordion accordion-flush">${item()}${item()}</div>
        </div>
      `
      const accordion = fixture.querySelector('.accordion')
      const [first, last] = fixture.querySelectorAll('.wide')

      expect(overflowsAccordion(accordion, first)).toBeTrue()
      expect(overflowsAccordion(accordion, last)).toBeTrue()
    })
  }

  it('should still hide the content of a closed flush panel', () => {
    fixture.innerHTML = `
      <div style="width: 300px">
        <div class="accordion accordion-flush">${item()}${item()}</div>
      </div>
    `
    const items = fixture.querySelectorAll('.accordion-item')
    const last = items[1]
    last.style.setProperty('transition', 'none')
    last.removeAttribute('open')

    const wide = last.querySelector('.wide')
    const rect = wide.getBoundingClientRect()
    expect(document.elementFromPoint(rect.left + 5, rect.top + 5)).not.toBe(wide)
  })
})
