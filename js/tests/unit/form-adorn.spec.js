import bootstrapCss from '../../../scss/bootstrap.scss?inline'

describe('Form adorn layout', () => {
  let fixture
  let style

  beforeEach(() => {
    style = document.createElement('style')
    style.textContent = bootstrapCss
    document.head.append(style)
    fixture = document.createElement('div')
    document.body.append(fixture)
  })

  afterEach(() => {
    fixture.remove()
    style.remove()
  })

  it('should show a trailing .form-adorn-end after the input when it comes first in the DOM', () => {
    fixture.innerHTML = `
      <label class="form-control form-adorn">
        <span class="form-adorn-text" id="start">https://</span>
        <span class="form-adorn-end form-adorn-text" id="end">.wordpress.com</span>
        <input type="text" class="form-ghost" id="input" placeholder="username">
      </label>`

    const start = fixture.querySelector('#start').getBoundingClientRect()
    const input = fixture.querySelector('#input').getBoundingClientRect()
    const end = fixture.querySelector('#end').getBoundingClientRect()
    expect(start.right).toBeLessThanOrEqual(input.left + 1)
    expect(input.right).toBeLessThanOrEqual(end.left + 1)
  })

  it('should keep supporting .form-adorn-end on the wrapper', () => {
    fixture.innerHTML = `
      <label class="form-control form-adorn form-adorn-end">
        <input type="text" class="form-ghost" id="input" placeholder="username">
        <span class="form-adorn-text" id="end">.wordpress.com</span>
      </label>`

    const input = fixture.querySelector('#input').getBoundingClientRect()
    const end = fixture.querySelector('#end').getBoundingClientRect()
    expect(input.right).toBeLessThanOrEqual(end.left + 1)
  })
})
