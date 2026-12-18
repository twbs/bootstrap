import { userEvent } from 'vitest/browser'
import { vi } from 'vitest'
import css from '../../../scss/bootstrap.scss?inline'
import Accordion from '../../src/accordion.js'

describe('Accordion disabled state', () => {
  let host
  let style

  beforeEach(() => {
    style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
    host = document.createElement('div')
    host.innerHTML = `
      <button type="button" id="before">Before</button>
      <div class="accordion">
        <details class="accordion-item" id="item">
          <summary class="accordion-header">Account <span>icon</span></summary>
          <div class="accordion-body">Account settings</div>
        </details>
      </div>
      <button type="button" id="after">After</button>`
    document.body.append(host)
  })

  afterEach(() => {
    for (const element of host.querySelectorAll('.accordion-item')) {
      Accordion.getInstance(element)?.dispose()
    }

    host.remove()
    style.remove()
  })

  it('keeps a disabled header in the tab order and blocks keyboard activation', async () => {
    const item = host.querySelector('#item')
    const header = item.querySelector('summary')
    const click = vi.fn()
    header.addEventListener('click', click)
    Accordion.getOrCreateInstance(item, { disabled: true })

    host.querySelector('#before').focus()
    await userEvent.tab()
    expect(document.activeElement).toBe(header)
    expect(header.getAttribute('aria-disabled')).toBe('true')
    expect(getComputedStyle(header).outlineStyle).not.toBe('none')

    await userEvent.keyboard('{Enter}')
    expect(item.open).toBe(false)
    await userEvent.keyboard('{Space}')
    expect(item.open).toBe(false)
    expect(click).not.toHaveBeenCalled()

    await userEvent.tab()
    expect(document.activeElement).toBe(host.querySelector('#after'))
  })

  it('blocks pointer activation on the header and its descendants', async () => {
    const item = host.querySelector('#item')
    const header = item.querySelector('summary')
    const click = vi.fn()
    header.addEventListener('click', click)
    Accordion.getOrCreateInstance(item, { disabled: true })

    await userEvent.click(header, { force: true })
    await userEvent.click(header.querySelector('span'), { force: true })
    expect(item.open).toBe(false)
    expect(click).not.toHaveBeenCalled()
    expect(getComputedStyle(header).cursor).toBe('not-allowed')
  })

  it('preserves native activation when enabled and supports changing the state', async () => {
    const item = host.querySelector('#item')
    const header = item.querySelector('summary')
    const accordion = new Accordion(item)

    await userEvent.click(header)
    expect(item.open).toBe(true)
    accordion.disable()
    await userEvent.click(header, { force: true })
    expect(item.open).toBe(true)

    accordion.enable()
    expect(header.hasAttribute('aria-disabled')).toBe(false)
    header.focus()
    await userEvent.keyboard('{Space}')
    expect(item.open).toBe(false)
    await userEvent.keyboard('{Enter}')
    expect(item.open).toBe(true)
  })

  it('only blocks the disabled item in a nested accordion', async () => {
    const outer = host.querySelector('#item')
    outer.open = true
    outer.querySelector('.accordion-body').innerHTML = `
      <div class="accordion">
        <details class="accordion-item" id="nested">
          <summary class="accordion-header">Nested</summary>
          <div class="accordion-body">Nested content</div>
        </details>
      </div>`
    const nested = outer.querySelector('#nested')
    Accordion.getOrCreateInstance(outer, { disabled: true })
    Accordion.getOrCreateInstance(nested)

    await userEvent.click(nested.querySelector('summary'))
    expect(nested.open).toBe(true)
    expect(outer.open).toBe(true)
  })

  it('preserves native programmatic and grouped state changes', async () => {
    const item = host.querySelector('#item')
    item.name = 'settings'
    item.insertAdjacentHTML('afterend', `
      <details class="accordion-item" name="settings" id="other">
        <summary class="accordion-header">Other settings</summary>
        <div class="accordion-body">Other content</div>
      </details>`)
    const other = host.querySelector('#other')
    Accordion.getOrCreateInstance(item, { disabled: true })

    item.open = true
    expect(item.open).toBe(true)
    await userEvent.click(other.querySelector('summary'))
    expect(other.open).toBe(true)
    expect(item.open).toBe(false)
  })

  it('initializes marked items once and lets the API change the disabled state', () => {
    const item = host.querySelector('#item')
    const header = item.querySelector('summary')
    item.dataset.bsToggle = 'accordion'
    item.dataset.bsDisabled = 'true'
    document.dispatchEvent(new Event('DOMContentLoaded'))

    const accordion = Accordion.getInstance(item)
    expect(accordion).not.toBeNull()
    expect(header.getAttribute('aria-disabled')).toBe('true')
    accordion.enable()
    document.dispatchEvent(new Event('DOMContentLoaded'))
    expect(Accordion.getInstance(item)).toBe(accordion)
    expect(header.hasAttribute('aria-disabled')).toBe(false)
  })

  it('restores native behavior on disposal', async () => {
    const item = host.querySelector('#item')
    const header = item.querySelector('summary')
    const accordion = new Accordion(item, { disabled: true })
    accordion.dispose()

    expect(Accordion.getInstance(item)).toBeNull()
    expect(header.hasAttribute('aria-disabled')).toBe(false)
    await userEvent.click(header)
    expect(item.open).toBe(true)
  })

  it('rejects elements without a native accordion header', () => {
    const item = host.querySelector('#item')
    item.querySelector('summary').remove()
    expect(() => new Accordion(item)).toThrow(TypeError)
    expect(Accordion.getInstance(item)).toBeNull()
  })
})
