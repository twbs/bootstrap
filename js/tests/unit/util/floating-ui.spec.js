import {
  BREAKPOINTS,
  getDefaultPlacement,
  parseResponsivePlacement,
  getResponsivePlacement,
  createBreakpointListeners,
  disposeBreakpointListeners,
  getBarInsets
} from '../../../src/util/floating-ui.js'

describe('FloatingUI Util', () => {
  describe('BREAKPOINTS', () => {
    it('should export breakpoint values', () => {
      expect(BREAKPOINTS).toEqual(jasmine.any(Object))
      expect(BREAKPOINTS.sm).toBe(576)
      expect(BREAKPOINTS.md).toBe(768)
      expect(BREAKPOINTS.lg).toBe(1024)
      expect(BREAKPOINTS.xl).toBe(1280)
      expect(BREAKPOINTS['2xl']).toBe(1536)
    })
  })

  describe('getDefaultPlacement', () => {
    it('should return fallback placement when no alignment', () => {
      expect(getDefaultPlacement('bottom')).toBe('bottom')
      expect(getDefaultPlacement('top')).toBe('top')
      expect(getDefaultPlacement('left')).toBe('left')
      expect(getDefaultPlacement('right')).toBe('right')
    })

    it('should return default "bottom" when no argument provided', () => {
      expect(getDefaultPlacement()).toBe('bottom')
    })

    it('should return placement with alignment in LTR mode', () => {
      // In LTR mode (default), alignment should be preserved
      const htmlEl = document.documentElement
      const originalDir = htmlEl.getAttribute('dir')
      htmlEl.removeAttribute('dir')

      expect(getDefaultPlacement('bottom-start')).toBe('bottom-start')
      expect(getDefaultPlacement('bottom-end')).toBe('bottom-end')
      expect(getDefaultPlacement('top-start')).toBe('top-start')
      expect(getDefaultPlacement('top-end')).toBe('top-end')

      if (originalDir) {
        htmlEl.setAttribute('dir', originalDir)
      }
    })

    it('should flip alignment in RTL mode', () => {
      const htmlEl = document.documentElement
      const originalDir = htmlEl.getAttribute('dir')
      htmlEl.setAttribute('dir', 'rtl')

      expect(getDefaultPlacement('bottom-start')).toBe('bottom-end')
      expect(getDefaultPlacement('bottom-end')).toBe('bottom-start')
      expect(getDefaultPlacement('top-start')).toBe('top-end')
      expect(getDefaultPlacement('top-end')).toBe('top-start')

      if (originalDir) {
        htmlEl.setAttribute('dir', originalDir)
      } else {
        htmlEl.removeAttribute('dir')
      }
    })
  })

  describe('parseResponsivePlacement', () => {
    it('should return null for non-responsive placement strings', () => {
      expect(parseResponsivePlacement('bottom')).toBeNull()
      expect(parseResponsivePlacement('top-start')).toBeNull()
      expect(parseResponsivePlacement('left-end')).toBeNull()
      expect(parseResponsivePlacement('')).toBeNull()
      expect(parseResponsivePlacement(null)).toBeNull()
      expect(parseResponsivePlacement(undefined)).toBeNull()
    })

    it('should parse simple responsive placement', () => {
      const result = parseResponsivePlacement('bottom md:top')
      expect(result).toEqual({
        xs: 'bottom',
        md: 'top'
      })
    })

    it('should parse responsive placement with alignments', () => {
      const result = parseResponsivePlacement('bottom-start md:top-end lg:right')
      expect(result).toEqual({
        xs: 'bottom-start',
        md: 'top-end',
        lg: 'right'
      })
    })

    it('should parse all breakpoints', () => {
      const result = parseResponsivePlacement('bottom sm:top md:left lg:right xl:bottom-start 2xl:top-end')
      expect(result).toEqual({
        xs: 'bottom',
        sm: 'top',
        md: 'left',
        lg: 'right',
        xl: 'bottom-start',
        '2xl': 'top-end'
      })
    })

    it('should use default placement for xs when base is not specified', () => {
      const result = parseResponsivePlacement('md:top lg:bottom', 'right')
      expect(result).toEqual({
        xs: 'right',
        md: 'top',
        lg: 'bottom'
      })
    })

    it('should ignore invalid breakpoints', () => {
      const result = parseResponsivePlacement('bottom invalid:top md:left')
      expect(result).toEqual({
        xs: 'bottom',
        md: 'left'
      })
      expect(result.invalid).toBeUndefined()
    })

    it('should handle placement string with only responsive prefixes', () => {
      const result = parseResponsivePlacement('md:top')
      expect(result).toEqual({
        xs: 'bottom', // default
        md: 'top'
      })
    })
  })

  describe('getResponsivePlacement', () => {
    it('should return default placement when responsivePlacements is null', () => {
      expect(getResponsivePlacement(null)).toBe('bottom')
      expect(getResponsivePlacement(null, 'top')).toBe('top')
    })

    it('should return default placement when responsivePlacements is undefined', () => {
      expect(getResponsivePlacement(undefined)).toBe('bottom')
      expect(getResponsivePlacement(undefined, 'left')).toBe('left')
    })

    it('should return xs placement for small viewports', () => {
      // Mock a small viewport (less than sm breakpoint)
      spyOnProperty(window, 'innerWidth').and.returnValue(400)

      const placements = { xs: 'bottom', md: 'top' }
      expect(getResponsivePlacement(placements)).toBe('bottom')
    })

    it('should return appropriate placement for sm viewport', () => {
      spyOnProperty(window, 'innerWidth').and.returnValue(600)

      const placements = { xs: 'bottom', sm: 'top', md: 'left' }
      expect(getResponsivePlacement(placements)).toBe('top')
    })

    it('should return appropriate placement for md viewport', () => {
      spyOnProperty(window, 'innerWidth').and.returnValue(800)

      const placements = {
        xs: 'bottom',
        sm: 'top',
        md: 'left',
        lg: 'right'
      }
      expect(getResponsivePlacement(placements)).toBe('left')
    })

    it('should return appropriate placement for lg viewport', () => {
      spyOnProperty(window, 'innerWidth').and.returnValue(1100)

      const placements = { xs: 'bottom', md: 'top', lg: 'right' }
      expect(getResponsivePlacement(placements)).toBe('right')
    })

    it('should return appropriate placement for xl viewport', () => {
      spyOnProperty(window, 'innerWidth').and.returnValue(1300)

      const placements = { xs: 'bottom', lg: 'top', xl: 'left' }
      expect(getResponsivePlacement(placements)).toBe('left')
    })

    it('should return appropriate placement for 2xl viewport', () => {
      spyOnProperty(window, 'innerWidth').and.returnValue(1600)

      const placements = { xs: 'bottom', xl: 'top', '2xl': 'right-start' }
      expect(getResponsivePlacement(placements)).toBe('right-start')
    })

    it('should cascade to smaller breakpoints when larger ones are not defined', () => {
      spyOnProperty(window, 'innerWidth').and.returnValue(1600)

      // Only xs and md defined, viewport is 2xl
      const placements = { xs: 'bottom', md: 'top' }
      expect(getResponsivePlacement(placements)).toBe('top')
    })

    it('should use default when xs is not defined', () => {
      spyOnProperty(window, 'innerWidth').and.returnValue(400)

      const placements = { md: 'top' } // No xs
      expect(getResponsivePlacement(placements, 'left')).toBe('left')
    })
  })

  describe('createBreakpointListeners', () => {
    it('should create listeners for all breakpoints', () => {
      const callback = jasmine.createSpy('callback')
      const listeners = createBreakpointListeners(callback)

      expect(listeners).toEqual(jasmine.any(Array))
      expect(listeners.length).toBe(Object.keys(BREAKPOINTS).length)

      // Each listener should have mql and handler
      for (const listener of listeners) {
        expect(listener.mql).toBeDefined()
        expect(listener.handler).toBe(callback)
      }

      // Clean up
      disposeBreakpointListeners(listeners)
    })

    it('should create MediaQueryList objects with correct queries', () => {
      const callback = jasmine.createSpy('callback')
      const listeners = createBreakpointListeners(callback)

      // Verify media query objects are created
      expect(listeners[0].mql.media).toContain('min-width')

      // Clean up
      disposeBreakpointListeners(listeners)
    })
  })

  describe('disposeBreakpointListeners', () => {
    it('should remove all event listeners', () => {
      const callback = jasmine.createSpy('callback')
      const listeners = createBreakpointListeners(callback)

      // Spy on removeEventListener for each mql
      const spies = listeners.map(listener =>
        spyOn(listener.mql, 'removeEventListener').and.callThrough()
      )

      disposeBreakpointListeners(listeners)

      // Verify removeEventListener was called on each
      for (const spy of spies) {
        expect(spy).toHaveBeenCalledWith('change', callback)
      }
    })

    it('should handle empty array', () => {
      expect(() => disposeBreakpointListeners([])).not.toThrow()
    })
  })

  describe('getBarInsets', () => {
    const DISTANCE = 6
    let fixtureEl

    const getInsets = (html, triggerStyle = 'top: 200px') => {
      fixtureEl.innerHTML = [
        `<button type="button" style="position: absolute; left: 100px; height: 20px; ${triggerStyle}">Trigger</button>`,
        '<div class="floating" style="height: 200px"></div>',
        html
      ].join('')

      return getBarInsets(fixtureEl.querySelector('button'), fixtureEl.querySelector('.floating'), DISTANCE)
    }

    const getBar = style => `<div style="position: fixed; left: 0; right: 0; z-index: 1; ${style}"></div>`

    beforeAll(() => {
      // Put the content at the top left of the page, so it is in the viewport
      fixtureEl = document.createElement('div')
      fixtureEl.style.cssText = 'position: absolute; top: 0; left: 0; width: 100%; height: 100vh'
      document.body.append(fixtureEl)
    })

    afterEach(() => {
      fixtureEl.innerHTML = ''
    })

    afterAll(() => {
      fixtureEl.remove()
    })

    it('should return null without a bar', () => {
      expect(getInsets('')).toBeNull()
    })

    it('should return the height of a bar at the top', () => {
      expect(getInsets(getBar('top: 0; height: 50px'))).toEqual({
        top: 50, bottom: 0, isCovered: false, isGone: false
      })
    })

    it('should return the height of a bar at the bottom', () => {
      expect(getInsets(getBar('bottom: 0; height: 50px'), 'bottom: 200px')).toEqual({
        top: 0, bottom: 50, isCovered: false, isGone: false
      })
    })

    it('should add up stacked bars', () => {
      const top = getBar('top: 0; height: 50px') + getBar('top: 50px; height: 30px')
      const bottom = getBar('bottom: 0; height: 50px') + getBar('bottom: 50px; height: 30px')

      expect(getInsets(top).top).toEqual(80)
      expect(getInsets(bottom, 'bottom: 200px').bottom).toEqual(80)
    })

    for (const side of ['top', 'bottom']) {
      it(`should tell when a bar at the ${side} covers the reference, and keep the distance to that bar`, () => {
        const insets = getInsets(getBar(`${side}: 0; height: 50px`), `${side}: 10px`)

        expect(insets.isCovered).toBeTrue()
        expect(insets.isGone).toBeFalse()
        expect(insets[side]).toEqual(50 + DISTANCE)
      })

      it(`should tell when the reference has left the viewport at the ${side}`, () => {
        const insets = getInsets(getBar(`${side}: 0; height: 50px`), `${side}: -30px`)

        expect(insets.isGone).toBeTrue()
        expect(insets.isCovered).toBeFalse()
        expect(insets[side]).toEqual(50)
      })
    }

    it('should find a bar behind the floating element', () => {
      const insets = getInsets(getBar('top: 0; height: 50px').replace('</div>', '</div><style>.floating { position: fixed; inset: 0 0 auto; z-index: 2 }</style>'))

      expect(insets.top).toEqual(50)
    })

    it('should return null when the floating element does not fit next to the bar', () => {
      expect(getInsets(getBar('top: 0; height: 50px'), 'top: 100px; bottom: 100px; height: auto')).toBeNull()
    })

    for (const side of ['top', 'bottom']) {
      it(`should not count the space behind a bar at the ${side} that covers the reference`, () => {
        const { clientHeight } = document.documentElement
        // The floating element is 200px high, and it needs the distance to the bar too
        const getInsetsWithSpace = space => getInsets(getBar(`${side}: 0; height: ${clientHeight - space}px`), `${side}: 10px`)

        expect(getInsetsWithSpace(200 + DISTANCE)).not.toBeNull()
        expect(getInsetsWithSpace(200 + DISTANCE - 1)).toBeNull()
      })
    }

    it('should find a bar when the middle of the reference is beside the viewport', () => {
      expect(getInsets(getBar('top: 0; height: 50px'), 'top: 60px; left: -30px; width: 50px').top).toEqual(50)
      expect(getInsets(getBar('top: 0; height: 50px'), 'top: 60px; left: auto; right: -30px; width: 50px').top).toEqual(50)
    })

    it('should ignore a fixed element when the reference is painted over it', () => {
      expect(getInsets(getBar('top: 0; height: 100px'), 'top: 40px; z-index: 2')).toBeNull()
    })

    it('should ignore an element that sticks to another side', () => {
      const bar = getBar('position: sticky; height: 50px')

      expect(getInsets(bar.replace('style="', 'style="margin-top: -200px; '), 'top: 60px')).toBeNull()
    })

    it('should not throw when the reference is a link outside of the document', () => {
      getInsets(getBar('top: 0; height: 50px'))

      const link = document.createElement('a')
      link.href = 'https://getbootstrap.com/'

      expect(() => getBarInsets(link, fixtureEl.querySelector('.floating'), DISTANCE)).not.toThrow()
    })

    it('should ignore a fixed panel that is not a bar', () => {
      expect(getInsets(getBar('top: 0; height: 50px; right: auto; width: 40%'))).toBeNull()
    })

    it('should ignore an element that is not fixed or sticky', () => {
      expect(getInsets(getBar('top: 0; height: 50px; position: absolute'))).toBeNull()
    })

    it('should ignore a bar when the reference is in its own fixed layer', () => {
      expect(getInsets(getBar('top: 0; height: 50px'), 'top: 60px; position: fixed')).toBeNull()
    })

    it('should use a bar in the same fixed layer as the reference', () => {
      fixtureEl.innerHTML = [
        '<div style="position: fixed; inset: 0">',
        `  ${getBar('position: sticky; top: 0; height: 50px')}`,
        '  <button type="button">Trigger</button>',
        '</div>',
        '<div class="floating" style="height: 200px"></div>'
      ].join('')

      expect(getBarInsets(fixtureEl.querySelector('button'), fixtureEl.querySelector('.floating'), DISTANCE).top).toEqual(50)
    })

    it('should ignore the bar that holds the shadow root of the reference', () => {
      fixtureEl.innerHTML = `${getBar('top: 0; height: 50px').replace('</div>', '<span></span></div>')}<div class="floating" style="height: 20px"></div>`

      const root = fixtureEl.querySelector('span').attachShadow({ mode: 'open' })
      root.innerHTML = '<button type="button">Trigger</button>'

      expect(getBarInsets(root.querySelector('button'), fixtureEl.querySelector('.floating'), DISTANCE)).toBeNull()
    })

    it('should return null when the document cannot find elements at a point', () => {
      const { elementFromPoint } = document
      document.elementFromPoint = undefined

      const insets = getInsets(getBar('top: 0; height: 50px'))

      document.elementFromPoint = elementFromPoint
      expect(insets).toBeNull()
    })
  })
})
