import css from '../../../scss/bootstrap.scss?inline'
import { clearFixture, getFixture } from '../helpers/fixture.js'

describe('Floating labels with form adornments', () => {
  let fixture
  let style

  beforeEach(() => {
    fixture = getFixture()
    style = document.createElement('style')
    style.textContent = `${css} label { transition: none !important; }`
    document.head.append(style)
  })

  afterEach(() => {
    style.remove()
    clearFixture()
  })

  it('should place and float the label like a field without adornments', () => {
    fixture.innerHTML = `
      <div class="form-floating">
        <label for="plain">Email</label>
        <input class="form-control" id="plain" placeholder="name@example.com">
      </div>
      <div class="form-control form-adorn">
        <span class="form-adorn-text" aria-hidden="true">https://</span>
        <div class="form-floating">
          <label for="adorned">Email</label>
          <input class="form-ghost" id="adorned" placeholder="name@example.com">
        </div>
        <button type="button" class="btn-icon" aria-label="Help">?</button>
      </div>`

    const [plain, adorned] = fixture.children
    const labelText = field => {
      const range = document.createRange()
      range.selectNodeContents(field.querySelector('label'))
      return range.getBoundingClientRect()
    }

    const labelTop = field => labelText(field).top - field.getBoundingClientRect().top

    expect(adorned.offsetHeight).toEqual(plain.offsetHeight)
    expect(labelText(adorned).left).toBeGreaterThan(adorned.firstElementChild.getBoundingClientRect().right)
    expect(labelTop(adorned)).toBeCloseTo(labelTop(plain), 0)

    const restTop = labelTop(adorned)
    for (const input of fixture.querySelectorAll('input')) {
      input.value = 'name@example.com'
    }

    expect(labelTop(adorned)).toBeLessThan(restTop - 5)
    expect(labelTop(adorned)).toBeCloseTo(labelTop(plain), 0)
  })
})
