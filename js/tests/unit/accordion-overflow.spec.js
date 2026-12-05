import css from '../../../scss/bootstrap.scss?inline'

describe('Accordion content overflow', () => {
  let stylesheet
  let accordion

  beforeAll(() => {
    stylesheet = document.createElement('style')
    stylesheet.textContent = css
    document.head.append(stylesheet)
  })

  afterAll(() => {
    stylesheet.remove()
  })

  afterEach(() => {
    accordion.remove()
  })

  const render = (variant, direction = 'ltr') => {
    accordion = document.createElement('div')
    accordion.className = `accordion ${variant}`
    accordion.dir = direction
    accordion.style.cssText = 'position: fixed; top: 40px; left: 80px; width: 300px;'
    accordion.innerHTML = Array.from({ length: 2 }, () => [
      '<details class="accordion-item" open>',
      '  <summary class="accordion-header">Section</summary>',
      '  <div class="accordion-body p-0">',
      '    <table class="table table-bordered" style="min-width: 400px;">',
      '      <tbody><tr><td>Wide table</td></tr></tbody>',
      '    </table>',
      '  </div>',
      '</details>'
    ].join('')).join('')
    document.body.append(accordion)

    return accordion.querySelectorAll('details')
  }

  const pointBeyondPanel = panel => {
    const rtl = accordion.dir === 'rtl'
    const table = panel.querySelector('table')
    const panelBox = panel.getBoundingClientRect()
    const tableBox = table.getBoundingClientRect()
    const x = rtl ? panelBox.left - 20 : panelBox.right + 20
    const y = (tableBox.top + tableBox.bottom) / 2

    expect(x).toBeGreaterThan(tableBox.left)
    expect(x).toBeLessThan(tableBox.right)

    return () => document.elementFromPoint(x, y)?.closest('table') === table
  }

  for (const direction of ['ltr', 'rtl']) {
    it(`should expose overflowing content in both flush panels in ${direction.toUpperCase()}`, async () => {
      const [first, last] = render('accordion-flush', direction)
      const firstVisible = pointBeyondPanel(first)
      const lastVisible = pointBeyondPanel(last)

      expect(firstVisible()).toBe(true)
      expect(lastVisible()).toBe(true)

      last.open = false
      await expect.poll(lastVisible).toBe(false)
      expect(firstVisible()).toBe(true)
    })
  }

  for (const variant of ['', 'accordion-gap']) {
    it(`should keep overflowing content clipped in the last ${variant || 'default accordion'} panel`, () => {
      const [, last] = render(variant)

      expect(pointBeyondPanel(last)()).toBe(false)
    })
  }
})
