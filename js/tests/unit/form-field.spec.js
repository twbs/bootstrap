import bootstrapCss from '../../../scss/bootstrap.scss?inline'

describe('Form field layout', () => {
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

  const columnStart = id => getComputedStyle(fixture.querySelector(`#${id}`)).gridColumnStart

  it('should place content after a check in the second column and span the label', () => {
    fixture.innerHTML = `
      <div class="form-field">
        <div class="form-label" id="title">Title</div>
        <input type="checkbox" class="check" id="check">
        <div id="content">Description</div>
      </div>`

    expect(getComputedStyle(fixture.firstElementChild).gridTemplateColumns.split(' ')).toHaveSize(2)
    expect(columnStart('title')).toEqual('1')
    expect(getComputedStyle(fixture.querySelector('#title')).gridColumnEnd).toEqual('-1')
    expect(columnStart('check')).toEqual('1')
    expect(columnStart('content')).toEqual('2')
  })

  it('should place content before a switch in the second column', () => {
    fixture.innerHTML = `
      <div class="form-field">
        <div id="content">Description</div>
        <div class="switch" id="switch">
          <input type="checkbox" role="switch" switch aria-label="Enable">
        </div>
      </div>`

    expect(getComputedStyle(fixture.firstElementChild).gridTemplateColumns.split(' ')).toHaveSize(2)
    expect(columnStart('content')).toEqual('2')
    expect(columnStart('switch')).toEqual('1')
  })

  it('should keep the single column layout without a check, radio or switch', () => {
    fixture.innerHTML = `
      <div class="form-field">
        <label class="form-label" for="email">Email</label>
        <input class="form-control" id="email" type="email">
        <div class="form-text" id="help">Help</div>
      </div>`

    expect(getComputedStyle(fixture.firstElementChild).gridTemplateColumns.split(' ')).toHaveSize(1)
    expect(columnStart('email')).toEqual('auto')
    expect(columnStart('help')).toEqual('auto')
  })
})
