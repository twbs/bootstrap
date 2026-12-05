/**
 * --------------------------------------------------------------------------
 * Bootstrap accordion.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './base-component.js'
import EventHandler from './dom/event-handler.js'
import SelectorEngine from './dom/selector-engine.js'
import { onDocumentReady } from './util/component-functions.js'

type AccordionConfig = {
  disabled: boolean
}

const NAME = 'accordion'
const EVENT_KEY = '.bs.accordion'
const EVENT_CLICK = `click${EVENT_KEY}`
const EVENT_DOM_CONTENT_LOADED = `DOMContentLoaded${EVENT_KEY}.data-api`
const SELECTOR_HEADER = ':scope > summary.accordion-header'
const SELECTOR_DATA_TOGGLE = 'details.accordion-item[data-bs-toggle="accordion"]'

const Default: AccordionConfig = {
  disabled: false
}

const DefaultType = {
  disabled: 'boolean'
}

class Accordion extends BaseComponent {
  protected declare _config: AccordionConfig
  protected declare _header: HTMLElement

  constructor(element?: string | Element | null, config?: Partial<AccordionConfig> | null) {
    super(element, config)

    if (!this._element) {
      return
    }

    const header = this._element.querySelector<HTMLElement>(SELECTOR_HEADER)

    if (this._element.tagName !== 'DETAILS' || !header) {
      super.dispose()
      throw new TypeError('ACCORDION: Expected a details element with an accordion header.')
    }

    this._header = header

    // Capture the click before it reaches the header. This also covers Enter and Space.
    EventHandler.on(this._element, EVENT_CLICK, SELECTOR_HEADER, event => {
      if (this._header.getAttribute('aria-disabled') === 'true') {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
    })

    if (this._config.disabled) {
      this.disable()
    }
  }

  static override get NAME(): string {
    return NAME
  }

  static override get Default(): AccordionConfig {
    return Default
  }

  static override get DefaultType(): Record<string, string> {
    return DefaultType
  }

  // Disable activation without removing the header from the tab order.
  disable(): void {
    this._header.setAttribute('aria-disabled', 'true')
  }

  enable(): void {
    this._header.removeAttribute('aria-disabled')
  }

  override dispose(): void {
    this.enable()
    super.dispose()
  }
}

onDocumentReady(EVENT_DOM_CONTENT_LOADED, () => {
  for (const element of SelectorEngine.find(SELECTOR_DATA_TOGGLE)) {
    Accordion.getOrCreateInstance(element)
  }
})

export default Accordion
export type { AccordionConfig }
