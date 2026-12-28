import EventHandler from '../../src/dom/event-handler.js'
import Popover from '../../src/popover.js'
import {
  clearFixture, getFixture, createEvent
} from '../helpers/fixture.js'

describe('Popover', () => {
  let fixtureEl

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()

    const popoverList = document.querySelectorAll('.popover')

    for (const popoverEl of popoverList) {
      popoverEl.remove()
    }
  })

  describe('VERSION', () => {
    it('should return plugin version', () => {
      expect(Popover.VERSION).toEqual(jasmine.any(String))
    })
  })

  describe('Default', () => {
    it('should return plugin default config', () => {
      expect(Popover.Default).toEqual(jasmine.any(Object))
    })
  })

  describe('NAME', () => {
    it('should return plugin name', () => {
      expect(Popover.NAME).toEqual(jasmine.any(String))
    })
  })

  describe('DATA_KEY', () => {
    it('should return plugin data key', () => {
      expect(Popover.DATA_KEY).toEqual('bs.popover')
    })
  })

  describe('EVENT_KEY', () => {
    it('should return plugin event key', () => {
      expect(Popover.EVENT_KEY).toEqual('.bs.popover')
    })
  })

  describe('DefaultType', () => {
    it('should return plugin default type', () => {
      expect(Popover.DefaultType).toEqual(jasmine.any(Object))
    })
  })

  describe('raw content attributes', () => {
    it('should display the literal decimal content', async () => {
      const element = document.createElement('button')
      element.setAttribute('data-bs-content', '9.90')
      fixtureEl.append(element)

      const popover = new Popover(element, { animation: false, trigger: 'manual' })
      await popover.show()

      expect(document.querySelector('.popover-body').textContent).toEqual('9.90')
      popover.dispose()
    })

    it('should show content when the title attribute is empty', async () => {
      const element = document.createElement('button')
      element.setAttribute('data-bs-title', '')
      element.setAttribute('data-bs-content', 'Body without a heading')
      fixtureEl.append(element)

      const popover = new Popover(element, { animation: false, trigger: 'manual' })
      await popover.show()

      expect(document.querySelector('.popover-header')).toBeNull()
      expect(document.querySelector('.popover-body').textContent).toEqual('Body without a heading')
      popover.dispose()
    })

    it('should prefer an explicit content option over the raw attribute', () => {
      const element = document.createElement('button')
      element.setAttribute('data-bs-content', '9.90')
      fixtureEl.append(element)

      const popover = new Popover(element, { content: 'Explicit content' })

      expect(popover._config.content).toEqual('Explicit content')
      popover.dispose()
    })

    for (const html of [false, true]) {
      it(`should retain the HTML security boundary with html: ${html}`, () => {
        const element = document.createElement('button')
        const content = '<b onclick="window.__unexpected = true">Text</b><script>window.__unexpected = true</script>'
        element.setAttribute('data-bs-content', content)
        element.setAttribute('data-bs-sanitize', 'false')
        element.setAttribute('data-bs-allow-list', '{}')
        element.setAttribute('data-bs-sanitize-fn', 'ignored')
        fixtureEl.append(element)

        const popover = new Popover(element, { html })
        const tip = popover._getTemplateFactory(popover._getContentForTemplate()).toHtml()
        const body = tip.querySelector('.popover-body')

        expect(popover._config.sanitize).toBeTrue()
        expect(popover._config.sanitizeFn).toBeNull()
        if (html) {
          expect(body.querySelector('b').textContent).toEqual('Text')
          expect(body.querySelector('[onclick], script')).toBeNull()
        } else {
          expect(body.textContent).toEqual(content)
          expect(body.children.length).toEqual(0)
        }

        popover.dispose()
      })
    }
  })

  describe('show', () => {
    it('should toggle a popover after show', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" title="Popover" data-bs-content="https://x.com/getbootstrap">BS X</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl)

        popoverEl.addEventListener('shown.bs.popover', () => {
          expect(document.querySelector('.popover')).not.toBeNull()
          popover.toggle()
        })
        popoverEl.addEventListener('hidden.bs.popover', () => {
          expect(document.querySelector('.popover')).toBeNull()
          resolve()
        })

        popover.show()
      })
    })

    it('should show a popover', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" title="Popover" data-bs-content="https://x.com/getbootstrap">BS X</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl)

        popoverEl.addEventListener('shown.bs.popover', () => {
          expect(document.querySelector('.popover')).not.toBeNull()
          resolve()
        })

        popover.show()
      })
    })

    it('should set title and content from functions', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#">BS X</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl, {
          title: () => 'Bootstrap',
          content: () => 'loves writing tests （╯°□°）╯︵ ┻━┻'
        })

        popoverEl.addEventListener('shown.bs.popover', () => {
          const popoverDisplayed = document.querySelector('.popover')

          expect(popoverDisplayed).not.toBeNull()
          expect(popoverDisplayed.querySelector('.popover-header').textContent).toEqual('Bootstrap')
          expect(popoverDisplayed.querySelector('.popover-body').textContent).toEqual('loves writing tests （╯°□°）╯︵ ┻━┻')
          resolve()
        })

        popover.show()
      })
    })

    it('should call content and title functions with trigger element', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" data-foo="bar">BS X</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl, {
          title(el) {
            return el.dataset.foo
          },
          content(el) {
            return el.dataset.foo
          }
        })

        popoverEl.addEventListener('shown.bs.popover', () => {
          const popoverDisplayed = document.querySelector('.popover')

          expect(popoverDisplayed).not.toBeNull()
          expect(popoverDisplayed.querySelector('.popover-header').textContent).toEqual('bar')
          expect(popoverDisplayed.querySelector('.popover-body').textContent).toEqual('bar')
          resolve()
        })

        popover.show()
      })
    })

    it('should call content and title functions with correct this value', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" data-foo="bar">BS X</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl, {
          title() {
            return this.dataset.foo
          },
          content() {
            return this.dataset.foo
          }
        })

        popoverEl.addEventListener('shown.bs.popover', () => {
          const popoverDisplayed = document.querySelector('.popover')

          expect(popoverDisplayed).not.toBeNull()
          expect(popoverDisplayed.querySelector('.popover-header').textContent).toEqual('bar')
          expect(popoverDisplayed.querySelector('.popover-body').textContent).toEqual('bar')
          resolve()
        })

        popover.show()
      })
    })

    it('should show a popover with just content without having header', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#">Nice link</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl, {
          content: 'Some beautiful content :)'
        })

        popoverEl.addEventListener('shown.bs.popover', () => {
          const popoverDisplayed = document.querySelector('.popover')

          expect(popoverDisplayed).not.toBeNull()
          expect(popoverDisplayed.querySelector('.popover-header')).toBeNull()
          expect(popoverDisplayed.querySelector('.popover-body').textContent).toEqual('Some beautiful content :)')
          resolve()
        })

        popover.show()
      })
    })

    it('should show a popover whose content was set only via setContent()', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#">Nice link</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl, {})

        popover.setContent({ '.popover-header': 'Late header', '.popover-body': 'Late content' })

        popoverEl.addEventListener('shown.bs.popover', () => {
          const popoverDisplayed = document.querySelector('.popover')

          expect(popoverDisplayed).not.toBeNull()
          expect(popoverDisplayed.querySelector('.popover-body').textContent).toEqual('Late content')
          resolve()
        })

        popover.show()
      })
    })

    it('should show a popover with just title without having body', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#">Nice link</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl, {
          title: 'Title which does not require content'
        })

        popoverEl.addEventListener('shown.bs.popover', () => {
          const popoverDisplayed = document.querySelector('.popover')

          expect(popoverDisplayed).not.toBeNull()
          expect(popoverDisplayed.querySelector('.popover-body')).toBeNull()
          expect(popoverDisplayed.querySelector('.popover-header').textContent).toEqual('Title which does not require content')
          resolve()
        })

        popover.show()
      })
    })

    it('should show a popover with just title without having body using data-attribute to get config', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" data-bs-content="" title="Title which does not require content">Nice link</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl)

        popoverEl.addEventListener('shown.bs.popover', () => {
          const popoverDisplayed = document.querySelector('.popover')

          expect(popoverDisplayed).not.toBeNull()
          expect(popoverDisplayed.querySelector('.popover-body')).toBeNull()
          expect(popoverDisplayed.querySelector('.popover-header').textContent).toEqual('Title which does not require content')
          resolve()
        })

        popover.show()
      })
    })

    it('should NOT show a popover without `title` and `content`', () => {
      fixtureEl.innerHTML = '<a href="#" data-bs-content="" title="">Nice link</a>'

      const popoverEl = fixtureEl.querySelector('a')
      const popover = new Popover(popoverEl, { animation: false })
      const spy = spyOn(EventHandler, 'trigger').and.callThrough()

      popover.show()

      expect(spy).not.toHaveBeenCalledWith(popoverEl, Popover.eventName('show'))
      expect(document.querySelector('.popover')).toBeNull()
    })

    it('"setContent" should keep the initial template', () => {
      fixtureEl.innerHTML = '<a href="#" title="Popover" data-bs-content="https://x.com/getbootstrap" data-bs-custom-class="custom-class">BS X</a>'

      const popoverEl = fixtureEl.querySelector('a')
      const popover = new Popover(popoverEl)

      popover.setContent({ '.tooltip-inner': 'foo' })
      const tip = popover._getTipElement()

      expect(tip).toHaveClass('popover')
      expect(tip).toHaveClass('bs-popover-auto')
      expect(tip.querySelector('.popover-arrow')).not.toBeNull()
      expect(tip.querySelector('.popover-header')).not.toBeNull()
      expect(tip.querySelector('.popover-body')).not.toBeNull()
    })

    it('should call setContent once', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#">BS X</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl, {
          content: 'Popover content'
        })
        expect(popover._templateFactory).toBeNull()
        let spy = null
        let times = 1

        popoverEl.addEventListener('hidden.bs.popover', () => {
          popover.show()
        })

        popoverEl.addEventListener('shown.bs.popover', () => {
          spy = spy || spyOn(popover._templateFactory, 'constructor').and.callThrough()
          const popoverDisplayed = document.querySelector('.popover')

          expect(popoverDisplayed).not.toBeNull()
          expect(popoverDisplayed.querySelector('.popover-body').textContent).toEqual('Popover content')
          expect(spy).toHaveBeenCalledTimes(0)
          if (times > 1) {
            resolve()
            return
          }

          times++
          popover.hide()
        })
        popover.show()
      })
    })

    it('should show a popover with provided custom class', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" title="Popover" data-bs-content="https://x.com/getbootstrap" data-bs-custom-class="custom-class">BS X</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl)

        popoverEl.addEventListener('shown.bs.popover', () => {
          const tip = document.querySelector('.popover')
          expect(tip).not.toBeNull()
          expect(tip).toHaveClass('custom-class')
          resolve()
        })

        popover.show()
      })
    })

    it('should keep popover open when mouse leaves after click trigger', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" title="Popover" data-bs-content="https://x.com/getbootstrap" data-bs-trigger="hover click">BS X</a>'

        const popoverEl = fixtureEl.querySelector('a')
        new Popover(popoverEl) // eslint-disable-line no-new

        popoverEl.addEventListener('shown.bs.popover', () => {
          popoverEl.dispatchEvent(createEvent('mouseout'))

          popoverEl.addEventListener('hide.bs.popover', () => {
            throw new Error('Popover should not hide when mouse leaves after click')
          })

          expect(document.querySelector('.popover')).not.toBeNull()
          resolve()
        })

        popoverEl.click()
      })
    })

    it('should toggle on each click with the "click focus" trigger while the element keeps focus', async () => {
      fixtureEl.innerHTML = '<button type="button" data-bs-content="Popover content">Popover</button>'

      const popoverEl = fixtureEl.querySelector('button')
      new Popover(popoverEl, { animation: false, trigger: 'click focus' }) // eslint-disable-line no-new
      const nextEvent = name => new Promise(resolve => {
        popoverEl.addEventListener(`${name}.bs.popover`, resolve, { once: true })
      })

      // A mouse press moves focus to the button before the click
      let shown = nextEvent('shown')
      popoverEl.focus()
      await shown
      popoverEl.click()
      await new Promise(resolve => {
        setTimeout(resolve, 20)
      })
      expect(document.querySelector('.popover')).not.toBeNull()

      const hidden = nextEvent('hidden')
      popoverEl.click()
      await hidden
      expect(document.querySelector('.popover')).toBeNull()
      expect(document.activeElement).toBe(popoverEl)

      shown = nextEvent('shown')
      popoverEl.click()
      await shown
      expect(document.querySelector('.popover')).not.toBeNull()
    })

    it('should stay open on a click inside a popover nested in the toggle with the "click focus" trigger', async () => {
      fixtureEl.innerHTML = '<span tabindex="0" role="button" data-bs-content="Popover content">Popover</span>'

      const popoverEl = fixtureEl.querySelector('span')
      const popover = new Popover(popoverEl, { animation: false, container: popoverEl, trigger: 'click focus' })
      const shown = new Promise(resolve => {
        popoverEl.addEventListener('shown.bs.popover', resolve, { once: true })
      })

      popoverEl.focus()
      await shown
      popoverEl.click()
      popover.tip.querySelector('.popover-body').click()
      await new Promise(resolve => {
        setTimeout(resolve, 20)
      })
      expect(document.querySelector('.popover')).not.toBeNull()
    })

    it('should stay open on a second click with the "hover click focus" trigger until the pointer leaves', async () => {
      fixtureEl.innerHTML = '<button type="button" data-bs-content="Popover content">Popover</button>'

      const popoverEl = fixtureEl.querySelector('button')
      new Popover(popoverEl, { animation: false, trigger: 'hover click focus' }) // eslint-disable-line no-new
      const nextEvent = name => new Promise(resolve => {
        popoverEl.addEventListener(`${name}.bs.popover`, resolve, { once: true })
      })

      const shown = nextEvent('shown')
      popoverEl.dispatchEvent(createEvent('mouseover'))
      popoverEl.focus()
      await shown
      popoverEl.click()
      popoverEl.click()
      await new Promise(resolve => {
        setTimeout(resolve, 20)
      })
      expect(document.querySelector('.popover')).not.toBeNull()

      const hidden = nextEvent('hidden')
      popoverEl.dispatchEvent(createEvent('mouseout'))
      await hidden
      expect(document.querySelector('.popover')).toBeNull()
    })
  })

  describe('hide', () => {
    it('should hide a popover', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" title="Popover" data-bs-content="https://x.com/getbootstrap">BS X</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl)

        popoverEl.addEventListener('shown.bs.popover', () => {
          popover.hide()
        })

        popoverEl.addEventListener('hidden.bs.popover', () => {
          expect(document.querySelector('.popover')).toBeNull()
          resolve()
        })

        popover.show()
      })
    })
  })

  describe('getInstance', () => {
    it('should return popover instance', () => {
      fixtureEl.innerHTML = '<a href="#" title="Popover" data-bs-content="https://x.com/getbootstrap">BS X</a>'

      const popoverEl = fixtureEl.querySelector('a')
      const popover = new Popover(popoverEl)

      expect(Popover.getInstance(popoverEl)).toEqual(popover)
      expect(Popover.getInstance(popoverEl)).toBeInstanceOf(Popover)
    })

    it('should return null when there is no popover instance', () => {
      fixtureEl.innerHTML = '<a href="#" title="Popover" data-bs-content="https://x.com/getbootstrap">BS X</a>'

      const popoverEl = fixtureEl.querySelector('a')

      expect(Popover.getInstance(popoverEl)).toBeNull()
    })
  })

  describe('getOrCreateInstance', () => {
    it('should return popover instance', () => {
      fixtureEl.innerHTML = '<div></div>'

      const div = fixtureEl.querySelector('div')
      const popover = new Popover(div)

      expect(Popover.getOrCreateInstance(div)).toEqual(popover)
      expect(Popover.getInstance(div)).toEqual(Popover.getOrCreateInstance(div, {}))
      expect(Popover.getOrCreateInstance(div)).toBeInstanceOf(Popover)
    })

    it('should return new instance when there is no popover instance', () => {
      fixtureEl.innerHTML = '<div></div>'

      const div = fixtureEl.querySelector('div')

      expect(Popover.getInstance(div)).toBeNull()
      expect(Popover.getOrCreateInstance(div)).toBeInstanceOf(Popover)
    })

    it('should return new instance when there is no popover instance with given configuration', () => {
      fixtureEl.innerHTML = '<div></div>'

      const div = fixtureEl.querySelector('div')

      expect(Popover.getInstance(div)).toBeNull()
      const popover = Popover.getOrCreateInstance(div, {
        placement: 'top'
      })
      expect(popover).toBeInstanceOf(Popover)

      expect(popover._config.placement).toEqual('top')
    })

    it('should return the instance when exists without given configuration', () => {
      fixtureEl.innerHTML = '<div></div>'

      const div = fixtureEl.querySelector('div')
      const popover = new Popover(div, {
        placement: 'top'
      })
      expect(Popover.getInstance(div)).toEqual(popover)

      const popover2 = Popover.getOrCreateInstance(div, {
        placement: 'bottom'
      })
      expect(popover).toBeInstanceOf(Popover)
      expect(popover2).toEqual(popover)

      expect(popover2._config.placement).toEqual('top')
    })
  })

  describe('dismiss on next click', () => {
    it('should not hide when focus moves into the popover', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" tabindex="0">Dismissible</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl, {
          trigger: 'focus',
          html: true,
          content: '<a href="#inside" class="inside-link">Inside</a>'
        })

        popoverEl.addEventListener('shown.bs.popover', () => {
          const tip = document.querySelector('.popover')
          const insideLink = tip.querySelector('.inside-link')
          const leaveSpy = spyOn(popover, '_leave').and.callThrough()

          popoverEl.dispatchEvent(new FocusEvent('focusout', {
            bubbles: true,
            relatedTarget: insideLink
          }))

          expect(leaveSpy).toHaveBeenCalled()
          expect(popover._activeTrigger.focus).toBeTrue()
          expect(tip).toHaveClass('show')
          resolve()
        })

        popoverEl.dispatchEvent(createEvent('focusin'))
      })
    })

    it('should hide when focus leaves the trigger for outside content', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" tabindex="0">Dismissible</a>'

        const popoverEl = fixtureEl.querySelector('a')
        // eslint-disable-next-line no-new
        new Popover(popoverEl, {
          trigger: 'focus',
          content: 'Selectable text'
        })

        popoverEl.addEventListener('shown.bs.popover', () => {
          popoverEl.addEventListener('hidden.bs.popover', () => {
            expect(document.querySelector('.popover')).toBeNull()
            resolve()
          })

          popoverEl.dispatchEvent(new FocusEvent('focusout', {
            bubbles: true,
            relatedTarget: document.body
          }))
        })

        popoverEl.dispatchEvent(createEvent('focusin'))
      })
    })

    it('should stay open when the pointer presses inside the tip', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" tabindex="0">Dismissible</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl, {
          trigger: 'focus',
          content: 'Selectable text'
        })

        popoverEl.addEventListener('shown.bs.popover', () => {
          const tip = document.querySelector('.popover')
          const body = tip.querySelector('.popover-body')

          body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
          popoverEl.dispatchEvent(new FocusEvent('focusout', {
            bubbles: true,
            relatedTarget: null
          }))

          expect(popover._activeTrigger.focus).toBeTrue()
          expect(tip).toHaveClass('show')
          resolve()
        })

        popoverEl.dispatchEvent(createEvent('focusin'))
      })
    })

    it('should dismiss on pointerdown outside the tip after tip interaction', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" tabindex="0">Dismissible</a>'

        const popoverEl = fixtureEl.querySelector('a')
        // eslint-disable-next-line no-new
        new Popover(popoverEl, {
          trigger: 'focus',
          content: 'Selectable text'
        })

        popoverEl.addEventListener('shown.bs.popover', () => {
          const tip = document.querySelector('.popover')
          const body = tip.querySelector('.popover-body')

          popoverEl.addEventListener('hidden.bs.popover', () => {
            expect(document.querySelector('.popover')).toBeNull()
            resolve()
          })

          body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
          popoverEl.dispatchEvent(new FocusEvent('focusout', {
            bubbles: true,
            relatedTarget: null
          }))
          document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
          document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
        })

        popoverEl.dispatchEvent(createEvent('focusin'))
      })
    })

    it('should allow focusable tip content to receive focus without dismissing', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" tabindex="0">Dismissible</a>'

        const popoverEl = fixtureEl.querySelector('a')
        const popover = new Popover(popoverEl, {
          trigger: 'focus',
          html: true,
          content: '<a href="#action" class="inside-link">Action</a>'
        })

        popoverEl.addEventListener('shown.bs.popover', () => {
          const tip = document.querySelector('.popover')
          const link = tip.querySelector('.inside-link')

          popoverEl.dispatchEvent(new FocusEvent('focusout', {
            bubbles: true,
            relatedTarget: link
          }))

          expect(popover._activeTrigger.focus).toBeTrue()
          expect(tip).toHaveClass('show')
          resolve()
        })

        popoverEl.dispatchEvent(createEvent('focusin'))
      })
    })

    it('should hide when focus leaves focusable tip content for outside content', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" tabindex="0">Dismissible</a>'

        const popoverEl = fixtureEl.querySelector('a')
        // eslint-disable-next-line no-new
        new Popover(popoverEl, {
          trigger: 'focus',
          html: true,
          content: '<a href="#action" class="inside-link">Action</a>'
        })

        popoverEl.addEventListener('shown.bs.popover', () => {
          const tip = document.querySelector('.popover')

          popoverEl.addEventListener('hidden.bs.popover', () => {
            expect(document.querySelector('.popover')).toBeNull()
            resolve()
          })

          tip.dispatchEvent(new FocusEvent('focusout', {
            bubbles: true,
            relatedTarget: document.body
          }))
        })

        popoverEl.dispatchEvent(createEvent('focusin'))
      })
    })
  })

  describe('data-api', () => {
    it('should toggle popover on click via data-api', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<a href="#" data-bs-toggle="popover" title="Popover Title" data-bs-content="Popover content">Click me</a>'

        const popoverEl = fixtureEl.querySelector('[data-bs-toggle="popover"]')

        popoverEl.addEventListener('shown.bs.popover', () => {
          expect(document.querySelector('.popover')).not.toBeNull()
          resolve()
        })

        popoverEl.click()
      })
    })

    it('should do nothing when clicking on element without data-bs-toggle', () => {
      fixtureEl.innerHTML = '<a href="#" title="Not a popover">Click me</a>'

      const linkEl = fixtureEl.querySelector('a')
      linkEl.click()

      expect(document.querySelector('.popover')).toBeNull()
      expect(Popover.getInstance(linkEl)).toBeNull()
    })

    it('should show popover on focusin via data-api', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<button data-bs-toggle="popover" data-bs-trigger="focus" title="Popover Title" data-bs-content="Popover content">Focus me</button>'

        const popoverEl = fixtureEl.querySelector('[data-bs-toggle="popover"]')

        popoverEl.addEventListener('shown.bs.popover', () => {
          expect(document.querySelector('.popover')).not.toBeNull()
          resolve()
        })

        const focusEvent = createEvent('focusin')
        popoverEl.dispatchEvent(focusEvent)
      })
    })

    it('should prevent default on click via data-api', () => {
      fixtureEl.innerHTML = '<a href="#test" data-bs-toggle="popover" title="Popover Title" data-bs-content="Popover content">Click me</a>'

      const popoverEl = fixtureEl.querySelector('[data-bs-toggle="popover"]')
      const clickEvent = createEvent('click')
      const preventDefaultSpy = spyOn(clickEvent, 'preventDefault').and.callThrough()

      popoverEl.dispatchEvent(clickEvent)

      expect(preventDefaultSpy).toHaveBeenCalled()
    })

    it('should not prevent default on click via data-api for a hover or focus popover', () => {
      fixtureEl.innerHTML = '<a href="#test" data-bs-toggle="popover" data-bs-trigger="hover focus" title="Popover Title" data-bs-content="Popover content">Profile</a>'

      const popoverEl = fixtureEl.querySelector('[data-bs-toggle="popover"]')
      const clickEvent = createEvent('click')
      const preventDefaultSpy = spyOn(clickEvent, 'preventDefault').and.callThrough()

      popoverEl.dispatchEvent(clickEvent)

      expect(preventDefaultSpy).not.toHaveBeenCalled()
      expect(Popover.getInstance(popoverEl)).not.toBeNull()
    })

    it('should let a checkbox with a hover popover change state via data-api', () => {
      fixtureEl.innerHTML = '<input type="checkbox" data-bs-toggle="popover" data-bs-trigger="hover focus" data-bs-content="One email per month">'

      const checkboxEl = fixtureEl.querySelector('input')
      checkboxEl.click()

      expect(checkboxEl.checked).toBeTrue()
    })

    it('should let a submit button in a hover popover wrapper submit its form via data-api', () => {
      fixtureEl.innerHTML = [
        '<form>',
        '  <span class="d-inline-block" tabindex="0" data-bs-toggle="popover" data-bs-trigger="hover focus" data-bs-content="Popover content">',
        '    <button type="submit">Save</button>',
        '  </span>',
        '</form>'
      ].join('')

      const formEl = fixtureEl.querySelector('form')
      const submitSpy = jasmine.createSpy('submit').and.callFake(event => event.preventDefault())
      formEl.addEventListener('submit', submitSpy)

      formEl.querySelector('button').click()

      expect(submitSpy).toHaveBeenCalled()
    })
  })
})
