/**
 * --------------------------------------------------------------------------
 * Bootstrap range.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './base-component.js'
import EventHandler from './dom/event-handler.js'
import SelectorEngine from './dom/selector-engine.js'
import { onDocumentReady } from './util/component-functions.js'
import type { ComponentConfig } from './util/config.js'

// Future consideration: opt-in clickable labels for sparse tick presets.
// Use real buttons with keyboard activation, visible focus, and usable targets.
// Keep decorative ticks as the default; do not add a tab stop for every tick.

/**
 * Constants
 */

const NAME = 'range'
const DATA_KEY = 'bs.range'
const EVENT_KEY = `.${DATA_KEY}`
const DATA_API_KEY = '.data-api'

const EVENT_CHANGED = `changed${EVENT_KEY}`
const EVENT_DOM_CONTENT_LOADED = `DOMContentLoaded${EVENT_KEY}${DATA_API_KEY}`

const EVENT_INPUT = 'input'
const EVENT_CHANGE = 'change'
const EVENT_RESET = 'reset'

const SELECTOR_RANGE = '.form-range'
const SELECTOR_INPUT = '.form-range-input'

const CLASS_NAME_BUBBLE = 'form-range-bubble'
const CLASS_NAME_TICKS = 'form-range-ticks'
const CLASS_NAME_TICK = 'form-range-tick'
const CLASS_NAME_TICK_LABEL = 'form-range-tick-label'

// Shipped (`--bs-`-prefixed) custom properties; the build prefixes the SCSS tokens, so the
// plugin must write the prefixed names to interoperate with the rendered CSS.
const PROPERTY_FILL = '--bs-range-fill'

// A range bound must be a complete HTML floating-point number.
const parseBound = (value: string, fallback: number): number => {
  const bound = /^-?(?:\d+|\d*\.\d+)(?:e[+-]?\d+)?$/i.test(value) ? Number(value) : Number.NaN
  return Number.isFinite(bound) ? bound : fallback
}

type RangeConfig = {
  bubble: boolean | null
  formatter: ((value: number) => string) | null
}

const Default: RangeConfig = {
  bubble: false, // Show a value bubble above the thumb
  formatter: null // (value) => string, for the bubble
}

const DefaultType = {
  bubble: '(boolean|null)',
  formatter: '(function|null)'
}

/**
 * Class definition
 */

class Range extends BaseComponent {
  protected declare _config: RangeConfig
  protected declare _input: HTMLInputElement | null
  protected declare _bubble: HTMLElement | null
  protected declare _bubbleText: HTMLElement | null
  protected declare _ticks: HTMLElement | null
  protected declare _updateHandler: () => void
  protected declare _initialConfig: Partial<RangeConfig>
  protected declare _form: HTMLFormElement | null
  protected declare _resetHandler: (event: Event) => void
  protected declare _resetTimeouts: Set<number>

  constructor(element?: string | Element | null, config?: Partial<RangeConfig> | null) {
    super(element, config)

    // BaseComponent bails (no `_element`) when the element can't be resolved
    if (!this._element) {
      return
    }

    this._input = SelectorEngine.findOne<HTMLInputElement>(SELECTOR_INPUT, this._element)

    if (!this._input) {
      return
    }

    this._bubble = null
    this._bubbleText = null
    this._ticks = null
    this._updateHandler = () => this._update()
    this._initialConfig = { ...config }
    this._form = null
    this._resetTimeouts = new Set()
    this._resetHandler = event => {
      // Native reset restores values after dispatching the reset event.
      const timeout = window.setTimeout(() => {
        this._resetTimeouts.delete(timeout)
        if (!event.defaultPrevented) {
          this._update()
        }
      }, 0)
      this._resetTimeouts.add(timeout)
    }

    this._syncBubble()
    this._syncForm()

    this._createTicks()
    this._addEventListeners()
    this._update()
  }

  // Getters
  static override get Default(): RangeConfig {
    return Default
  }

  static override get DefaultType(): Record<string, string> {
    return DefaultType
  }

  static override get NAME(): string {
    return NAME
  }

  // Public
  update(): void {
    if (!this._input) {
      return
    }

    this._config = this._getConfig(this._initialConfig) as RangeConfig
    this._syncBubble()
    this._ticks?.remove()
    this._ticks = null
    this._createTicks()
    this._syncForm()
    this._update()
  }

  override dispose(): void {
    EventHandler.off(this._input, EVENT_INPUT, this._updateHandler)
    EventHandler.off(this._input, EVENT_CHANGE, this._updateHandler)

    EventHandler.off(this._form, EVENT_RESET, this._resetHandler)
    this._resetTimeouts?.forEach(timeout => clearTimeout(timeout))

    this._bubble?.remove()
    this._ticks?.remove()

    super.dispose()
  }

  // Private
  protected override _configAfterMerge(config: ComponentConfig): ComponentConfig {
    // A bare `data-bs-bubble` attribute normalizes to `null`; treat it as enabled
    if (config.bubble === null) {
      config.bubble = true
    }

    return config
  }

  protected _syncBubble(): void {
    if (this._config.bubble) {
      if (!this._bubble) {
        this._createBubble()
      }
    } else {
      this._bubble?.remove()
      this._bubble = null
      this._bubbleText = null
    }
  }

  protected _syncForm(): void {
    const { form } = this._input!
    if (form === this._form) {
      return
    }

    EventHandler.off(this._form, EVENT_RESET, this._resetHandler)
    this._resetTimeouts.forEach(timeout => clearTimeout(timeout))
    this._resetTimeouts.clear()
    this._form = form
    EventHandler.on(this._form, EVENT_RESET, this._resetHandler)
  }

  protected _addEventListeners(): void {
    EventHandler.on(this._input, EVENT_INPUT, this._updateHandler)
    EventHandler.on(this._input, EVENT_CHANGE, this._updateHandler)
  }

  protected _min(): number {
    return parseBound(this._input!.min, 0)
  }

  protected _max(): number {
    return parseBound(this._input!.max, 100)
  }

  protected _value(): number {
    return Number.parseFloat(this._input!.value)
  }

  protected _ratio(): number {
    const span = this._max() - this._min()
    return span > 0 ? (this._value() - this._min()) / span : 0
  }

  protected _update(): void {
    // The fill ratio drives the track gradient and the bubble/tick positions, all in CSS
    this._element.style.setProperty(PROPERTY_FILL, `${this._ratio()}`)

    if (this._bubbleText) {
      this._bubbleText.textContent = this._format(this._value())
    }

    EventHandler.trigger(this._input, EVENT_CHANGED, { value: this._value() })
  }

  protected _format(value: number): string {
    return typeof this._config.formatter === 'function' ? this._config.formatter(value) : String(value)
  }

  protected _createBubble(): void {
    // Reuse the tooltip markup so we don't duplicate the pill and arrow styles
    this._bubble = document.createElement('div')
    this._bubble.className = `${CLASS_NAME_BUBBLE} tooltip bs-tooltip-top show`
    this._bubble.setAttribute('aria-hidden', 'true')

    // Match the Tooltip template's block-level markup: `.tooltip-inner` has no `display` rule,
    // so an inline `<span>` would let its padding bleed outside the bubble and clip the arrow.
    const arrow = document.createElement('div')
    arrow.className = 'tooltip-arrow'
    this._bubbleText = document.createElement('div')
    this._bubbleText.className = 'tooltip-inner'
    this._bubble.append(arrow, this._bubbleText)

    this._input!.insertAdjacentElement('afterend', this._bubble)
  }

  protected _createTicks(): void {
    const listId = this._input!.getAttribute('list')
    const datalist = listId ? document.getElementById(listId) : null

    if (!datalist) {
      return
    }

    const min = this._min()
    const span = this._max() - min || 1

    const points = []
    for (const option of SelectorEngine.find<HTMLOptionElement>('option', datalist)) {
      const value = Number.parseFloat(option.value)

      if (!Number.isNaN(value)) {
        // Clamp to [0, 1] so out-of-range options can't produce negative `fr` tracks
        const ratio = Math.min(Math.max((value - min) / span, 0), 1)
        points.push({ ratio, label: option.label })
      }
    }

    if (points.length === 0) {
      return
    }

    points.sort((a, b) => a.ratio - b.ratio)

    this._ticks = document.createElement('div')
    this._ticks.className = CLASS_NAME_TICKS
    this._ticks.setAttribute('aria-hidden', 'true')

    // Columns are the gaps between 0, each tick, and 1, so every tick lands on a grid line
    const stops = [0, ...points.map(point => point.ratio), 1]
    this._ticks.style.gridTemplateColumns = stops.slice(1).map((stop, index) => `${stop - stops[index]}fr`).join(' ')

    for (const [index, point] of points.entries()) {
      const tick = document.createElement('span')
      tick.className = CLASS_NAME_TICK
      tick.style.gridColumnStart = `${index + 2}`

      if (point.label) {
        const label = document.createElement('span')
        label.className = CLASS_NAME_TICK_LABEL
        label.textContent = point.label
        tick.append(label)
      }

      this._ticks.append(tick)
    }

    this._element.append(this._ticks)
  }
}

/**
 * Data API implementation
 */

onDocumentReady(EVENT_DOM_CONTENT_LOADED, () => {
  for (const element of SelectorEngine.find(SELECTOR_RANGE)) {
    Range.getOrCreateInstance(element)
  }
})

export default Range
export type { RangeConfig }
