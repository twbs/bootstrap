import css from '../../../scss/bootstrap.scss?inline'

describe('Prose layout', () => {
  let style
  let host

  beforeEach(() => {
    style = document.createElement('style')
    style.textContent = css
    document.head.append(style)

    host = document.createElement('div')
    host.style.width = '800px'
    document.body.append(host)
  })

  afterEach(() => {
    host.remove()
    style.remove()
  })

  it('uses display: flow-root so floated children float beside adjacent prose content', () => {
    host.innerHTML = `
      <div class="prose p-3">
        <div id="floated" class="float-end ms-3 mb-2 p-2" style="width: 180px;">Floated box</div>
        <p id="first-p">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
        <p id="second-p">Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.</p>
      </div>
    `

    const prose = host.querySelector('.prose')
    const floated = host.querySelector('#floated')
    const firstP = host.querySelector('#first-p')
    const secondP = host.querySelector('#second-p')
    const contentGap = Number.parseFloat(getComputedStyle(prose).lineHeight)

    expect(getComputedStyle(prose).display).toBe('flow-root')
    expect(getComputedStyle(floated).float).toBe('inline-end')

    const floatedRect = floated.getBoundingClientRect()
    const firstPRect = firstP.getBoundingClientRect()
    expect(floatedRect.left).toBeGreaterThan(firstPRect.left)
    expect(firstPRect.top).toBeCloseTo(floatedRect.top, 1)

    expect(Number.parseFloat(getComputedStyle(firstP).marginTop)).toBe(0)
    expect(Number.parseFloat(getComputedStyle(secondP).marginTop)).toBeCloseTo(contentGap, 1)
  })

  it('keeps vertical spacing overridable by utilities and preserves table width', () => {
    host.innerHTML = `
      <div class="prose">
        <p id="p1">First paragraph</p>
        <p id="p2" class="mt-0">Utility override</p>
        <blockquote id="bq"><p>Quote</p></blockquote>
        <table id="tbl"><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>
      </div>
    `

    const prose = host.querySelector('.prose')
    const p1 = host.querySelector('#p1')
    const p2 = host.querySelector('#p2')
    const bq = host.querySelector('#bq')
    const tbl = host.querySelector('#tbl')
    const contentGap = Number.parseFloat(getComputedStyle(prose).lineHeight)

    expect(getComputedStyle(p1).marginTop).toBe('0px')
    expect(getComputedStyle(p1).marginBottom).toBe('0px')
    expect(getComputedStyle(p2).marginTop).toBe('0px')
    expect(Number.parseFloat(getComputedStyle(bq).marginTop)).toBeCloseTo(contentGap, 1)
    expect(tbl.getBoundingClientRect().width).toBeCloseTo(prose.getBoundingClientRect().width, 1)
  })
})
