import Collapse from '../../src/collapse.js'
import EventHandler from '../../src/dom/event-handler.js'
import SelectorEngine from '../../src/dom/selector-engine.js'
import { clearFixture, createEvent, getFixture } from '../helpers/fixture.js'

const setHash = hash => {
  const url = new URL(window.location.href)
  url.hash = hash
  window.history.replaceState(null, '', url)
}

const clearHash = () => {
  setHash('')
}

describe('Collapse', () => {
  let fixtureEl

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
    clearHash()
  })

  describe('VERSION', () => {
    it('should return plugin version', () => {
      expect(Collapse.VERSION).toEqual(jasmine.any(String))
    })
  })

  describe('Default', () => {
    it('should return plugin default config', () => {
      expect(Collapse.Default).toEqual(jasmine.any(Object))
    })
  })

  describe('DATA_KEY', () => {
    it('should return plugin data key', () => {
      expect(Collapse.DATA_KEY).toEqual('bs.collapse')
    })
  })

  describe('constructor', () => {
    it('should take care of element either passed as a CSS selector or DOM element', () => {
      fixtureEl.innerHTML = '<div class="my-collapse"></div>'

      const collapseEl = fixtureEl.querySelector('div.my-collapse')
      const collapseBySelector = new Collapse('div.my-collapse')
      expect(collapseBySelector._element).toEqual(collapseEl)

      const collapseByElement = new Collapse(collapseEl)
      expect(collapseByElement._element).toEqual(collapseEl)
    })

    it('should allow object in parent config', () => {
      fixtureEl.innerHTML = [
        '<div class="my-collapse">',
        '  <div class="item">',
        '    <a data-bs-toggle="collapse" href="#">Toggle item</a>',
        '    <div class="collapse">Lorem ipsum</div>',
        '  </div>',
        '</div>'
      ].join('')

      const collapseEl = fixtureEl.querySelector('div.collapse')
      const myCollapseEl = fixtureEl.querySelector('.my-collapse')
      const collapse = new Collapse(collapseEl, {
        parent: myCollapseEl
      })

      expect(collapse._config.parent).toEqual(myCollapseEl)
    })

    it('should allow string selector in parent config', () => {
      fixtureEl.innerHTML = [
        '<div class="my-collapse">',
        '  <div class="item">',
        '    <a data-bs-toggle="collapse" href="#">Toggle item</a>',
        '    <div class="collapse">Lorem ipsum</div>',
        '  </div>',
        '</div>'
      ].join('')

      const collapseEl = fixtureEl.querySelector('div.collapse')
      const myCollapseEl = fixtureEl.querySelector('.my-collapse')
      const collapse = new Collapse(collapseEl, {
        parent: 'div.my-collapse'
      })

      expect(collapse._config.parent).toEqual(myCollapseEl)
    })
  })

  describe('trigger lookup', () => {
    const SELECTOR_TRIGGER = '[data-bs-toggle="collapse"]'

    // The plain definition of a trigger: a document query for its target finds the element
    const queryTriggers = element => [...document.querySelectorAll(SELECTOR_TRIGGER)]
      .filter(trigger => SelectorEngine.getMultipleElementsFromSelector(trigger).includes(element))

    const expectTriggers = element => {
      // The first instance of a task has its own index, the later ones share one
      expect(new Collapse(element)._triggerArray).toEqual(queryTriggers(element))
      const triggers = new Collapse(element)._triggerArray

      expect(triggers).toEqual(queryTriggers(element))
      return triggers.map(trigger => trigger.id)
    }

    it('should find the triggers for each type of target, in document order', () => {
      fixtureEl.innerHTML = [
        '<button id="t1" data-bs-toggle="collapse" data-bs-target=".item"></button>',
        '<button id="t2" data-bs-toggle="collapse" data-bs-target="#one"></button>',
        '<button id="t3" data-bs-toggle="collapse" data-bs-target="#one, #a:b/c"></button>',
        '<a id="t4" data-bs-toggle="collapse" href="#one"></a>',
        '<a id="t5" data-bs-toggle="collapse" href="https://example.com/#one"></a>',
        '<a id="t6" data-bs-toggle="collapse" href="#one" data-bs-target="#"></a>',
        '<a id="t7" data-bs-toggle="collapse" href="#one" data-bs-target="#a:b/c"></a>',
        '<button id="t8" data-bs-toggle="collapse" data-bs-target=" #one "></button>',
        '<button id="t9" data-bs-toggle="collapse" data-bs-target="#fixture #one"></button>',
        '<button id="t10" data-bs-toggle="collapse" data-bs-target="#ONE"></button>',
        '<button id="t11" data-bs-toggle="collapse" data-bs-target="#none"></button>',
        '<button id="t12" data-bs-toggle="collapse"></button>',
        '<button id="t13" data-bs-toggle="collapse" data-bs-target="#one"></button>',
        '<div class="collapse item" id="one"></div>',
        '<div class="collapse item" id="a:b/c"></div>',
        '<div class="collapse item"></div>',
        '<form class="collapse" id="form"><input name="id"></form>',
        '<button id="t14" data-bs-toggle="collapse" data-bs-target="#form"></button>'
      ].join('')

      const [one, special, noId, form] = fixtureEl.querySelectorAll('.collapse')

      expect(expectTriggers(one)).toEqual(['t1', 't2', 't3', 't4', 't5', 't6', 't8', 't9', 't13'])
      expect(expectTriggers(special)).toEqual(['t1', 't3', 't7'])
      expect(expectTriggers(noId)).toEqual(['t1'])
      expect(expectTriggers(form)).toEqual(['t14'])
    })

    it('should see DOM changes between two instances of the same task', () => {
      fixtureEl.innerHTML = [
        '<button id="t1" data-bs-toggle="collapse" data-bs-target="#one"></button>',
        '<button id="t2" data-bs-toggle="collapse" data-bs-target=".two"></button>',
        '<a id="t3" data-bs-toggle="collapse" href="#one"></a>',
        '<div class="collapse" id="one"></div>'
      ].join('')

      const element = fixtureEl.querySelector('.collapse')
      const [t1, , t3] = fixtureEl.querySelectorAll(SELECTOR_TRIGGER)
      expect(expectTriggers(element)).toEqual(['t1', 't3'])

      t1.insertAdjacentHTML('afterend', '<button id="t4" data-bs-toggle="collapse" data-bs-target="#one"></button>')
      expect(expectTriggers(element)).toEqual(['t1', 't4', 't3'])

      t1.setAttribute('data-bs-target', '#two')
      t3.setAttribute('href', '#two')
      expect(expectTriggers(element)).toEqual(['t4'])

      element.classList.add('two')
      expect(expectTriggers(element)).toEqual(['t4', 't2'])

      element.id = 'two'
      expect(expectTriggers(element)).toEqual(['t1', 't2', 't3'])

      t1.removeAttribute('data-bs-toggle')
      t3.remove()
      expect(expectTriggers(element)).toEqual(['t2'])

      element.remove()
      expect(expectTriggers(element)).toEqual([])
    })

    it('should see DOM changes from a later task', async () => {
      fixtureEl.innerHTML = [
        '<button id="t1" data-bs-toggle="collapse" data-bs-target="#one"></button>',
        '<div class="collapse" id="one"></div>'
      ].join('')

      const element = fixtureEl.querySelector('.collapse')
      const trigger = fixtureEl.querySelector('#t1')
      expect(expectTriggers(element)).toEqual(['t1'])

      await Promise.resolve()
      trigger.setAttribute('data-bs-target', '#two')
      expect(expectTriggers(element)).toEqual([])
    })

    it('should find triggers with a path of classes and ids, in document order', () => {
      const targets = [
        '.root .collapse',
        '.root > .collapse',
        '.outer .root > .item',
        '  .outer   >   .root .item',
        '#outer .item',
        '.outer #one',
        '#one',
        'div.root .collapse',
        '.ROOT .collapse',
        '.root collapse',
        '.root + .root .collapse',
        '.root .item, #two',
        '.root:not(.last) .item',
        '.none .item',
        '.item.collapse',
        '.item.none',
        '.item'
      ]
      fixtureEl.innerHTML = [
        ...targets.map((target, index) => `<button id="t${index}" data-bs-toggle="collapse" data-bs-target="${target}"></button>`),
        '<a id="h1" data-bs-toggle="collapse" href=".root .item"></a>',
        '<a id="h2" data-bs-toggle="collapse" href=".none #one"></a>',
        '<a id="h3" data-bs-toggle="collapse" href=".none #one" data-bs-target=".item"></a>',
        '<div class="outer" id="outer">',
        '  <div class="root"><div class="collapse item" id="one"><div class="collapse" id="nested"></div></div></div>',
        '  <div class="root last"><form class="collapse item" id="two"><input name="id"></form></div>',
        '</div>'
      ].join('')

      const [one, nested, two] = fixtureEl.querySelectorAll('.collapse')

      expect(expectTriggers(one)).toEqual([
        't0', 't1', 't2', 't3', 't4', 't5', 't6', 't7', 't11', 't12', 't14', 't16', 'h1', 'h2', 'h3'
      ])
      expect(expectTriggers(nested)).toEqual(['t0', 't7'])
      expect(expectTriggers(two)).toEqual([
        't0', 't1', 't2', 't3', 't4', 't7', 't10', 't11', 't14', 't16', 'h1', 'h3'
      ])
    })

    it('should see changed names of the ancestors in the same task', () => {
      fixtureEl.innerHTML = [
        '<button id="t1" data-bs-toggle="collapse" data-bs-target=".one .collapse"></button>',
        '<button id="t2" data-bs-toggle="collapse" data-bs-target="#two .collapse"></button>',
        '<div class="one"><div class="collapse"></div></div>',
        '<section></section>'
      ].join('')

      const element = fixtureEl.querySelector('.collapse')
      const wrapper = fixtureEl.querySelector('.one')
      expect(expectTriggers(element)).toEqual(['t1'])

      wrapper.id = 'two'
      expect(expectTriggers(element)).toEqual(['t1', 't2'])

      wrapper.classList.remove('one')
      expect(expectTriggers(element)).toEqual(['t2'])

      fixtureEl.querySelector('section').append(element)
      expect(expectTriggers(element)).toEqual([])

      wrapper.attachShadow({ mode: 'open' }).append(element)
      expect(expectTriggers(element)).toEqual([])
    })

    it('should throw for an invalid path', () => {
      for (const target of ['> .item', '.root > > .item', '.root >', '.root .1a', '.root..item']) {
        fixtureEl.innerHTML = [
          `<button data-bs-toggle="collapse" data-bs-target="${target}"></button>`,
          '<div class="collapse"></div>'
        ].join('')

        expect(() => new Collapse(fixtureEl.querySelector('.collapse'))).toThrow()
        expect(() => new Collapse(fixtureEl.querySelector('.collapse'))).toThrow()
      }
    })

    it('should test only the triggers that need a name of the element or its ancestors', () => {
      fixtureEl.innerHTML = Array.from({ length: 5 }, (_, index) => [
        `<div class="page"><div class="root-${index}">`,
        `<button data-bs-toggle="collapse" data-bs-target=".page .root-${index} .collapse"></button>`,
        '<div class="collapse"></div></div></div>'
      ].join('')).join('')

      const spy = spyOn(SelectorEngine, 'isTargetedBy').and.callThrough()

      for (const element of fixtureEl.querySelectorAll('.collapse')) {
        expect(new Collapse(element)._triggerArray).toEqual([element.previousElementSibling])
      }

      // The first trigger is in the list of the shared `.page`, so each element tests it too
      expect(spy.calls.count()).toEqual(9)
    })

    it('should share the search between the instances of one task, then stop observing', async () => {
      fixtureEl.innerHTML = Array.from({ length: 5 }, (_, index) => [
        `<button data-bs-toggle="collapse" data-bs-target="#item${index}"></button>`,
        `<div class="collapse" id="item${index}"></div>`
      ].join('')).join('')

      // Drop an index that an earlier spec left in this task
      await Promise.resolve()

      const spyFind = spyOn(SelectorEngine, 'find').and.callThrough()
      const spyObserve = spyOn(MutationObserver.prototype, 'observe').and.callThrough()
      const spyDisconnect = spyOn(MutationObserver.prototype, 'disconnect').and.callThrough()
      const searches = () => spyFind.calls.all().filter(call => call.args[0] === SELECTOR_TRIGGER).length
      const [first, ...others] = fixtureEl.querySelectorAll('.collapse')

      expect(new Collapse(first)._triggerArray).toHaveSize(1)
      expect(searches()).toEqual(1)
      expect(spyObserve).not.toHaveBeenCalled()

      for (const element of others) {
        expect(new Collapse(element)._triggerArray).toHaveSize(1)
      }

      expect(searches()).toEqual(2)
      expect(spyObserve).toHaveBeenCalledTimes(1)
      expect(spyDisconnect).not.toHaveBeenCalled()

      await Promise.resolve()
      expect(spyDisconnect).toHaveBeenCalledTimes(1)

      expect(new Collapse(first)._triggerArray).toHaveSize(1)
      expect(searches()).toEqual(3)
      expect(spyObserve).toHaveBeenCalledTimes(1)
    })

    it('should throw for an invalid target, and still open the collapse later', async () => {
      fixtureEl.innerHTML = [
        '<button id="t1" data-bs-toggle="collapse" data-bs-target="#one"></button>',
        '<button id="t2" data-bs-toggle="collapse" data-bs-target="##one"></button>',
        '<div class="collapse" id="one"></div>'
      ].join('')

      const element = fixtureEl.querySelector('.collapse')
      const spyShown = jasmine.createSpy('shown')
      element.addEventListener('shown.bs.collapse', spyShown)

      expect(() => new Collapse(element)).toThrow()
      expect(() => new Collapse(document.createElement('div'))).toThrow()

      await Collapse.getInstance(element).show()

      expect(element).toHaveClass('show')
      expect(spyShown).toHaveBeenCalled()
      expect(fixtureEl.querySelector('#t1').getAttribute('aria-expanded')).toEqual('true')
    })
  })

  describe('toggle', () => {
    it('should call show method if show class is not present', () => {
      fixtureEl.innerHTML = '<div></div>'

      const collapseEl = fixtureEl.querySelector('div')
      const collapse = new Collapse(collapseEl)

      const spy = spyOn(collapse, 'show')

      collapse.toggle()

      expect(spy).toHaveBeenCalled()
    })

    it('should call hide method if show class is present', () => {
      fixtureEl.innerHTML = '<div class="show"></div>'

      const collapseEl = fixtureEl.querySelector('.show')
      const collapse = new Collapse(collapseEl)

      const spy = spyOn(collapse, 'hide')

      collapse.toggle()

      expect(spy).toHaveBeenCalled()
    })

    it('should find collapse children if they have collapse class too not only data-bs-parent', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<div class="my-collapse">',
          '  <div class="item">',
          '    <a data-bs-toggle="collapse" href="#">Toggle item 1</a>',
          '    <div id="collapse1" class="collapse show">Lorem ipsum 1</div>',
          '  </div>',
          '  <div class="item">',
          '    <a id="triggerCollapse2" data-bs-toggle="collapse" href="#">Toggle item 2</a>',
          '    <div id="collapse2" class="collapse">Lorem ipsum 2</div>',
          '  </div>',
          '</div>'
        ].join('')

        const parent = fixtureEl.querySelector('.my-collapse')
        const collapseEl1 = fixtureEl.querySelector('#collapse1')
        const collapseEl2 = fixtureEl.querySelector('#collapse2')

        const collapseList = [...fixtureEl.querySelectorAll('.collapse')]
          .map(el => new Collapse(el, {
            parent
          }))

        collapseEl2.addEventListener('shown.bs.collapse', () => {
          expect(collapseEl2).toHaveClass('show')
          expect(collapseEl1).not.toHaveClass('show')
          resolve()
        })

        collapseList[1].toggle()
      })
    })
  })

  describe('show', () => {
    it('should do nothing if is transitioning', () => {
      fixtureEl.innerHTML = '<div></div>'

      const spy = spyOn(EventHandler, 'trigger')

      const collapseEl = fixtureEl.querySelector('div')
      const collapse = new Collapse(collapseEl)

      collapse._isTransitioning = true
      collapse.show()

      expect(spy).not.toHaveBeenCalled()
    })

    it('should do nothing if already shown', () => {
      fixtureEl.innerHTML = '<div class="show"></div>'

      const spy = spyOn(EventHandler, 'trigger')

      const collapseEl = fixtureEl.querySelector('div')
      const collapse = new Collapse(collapseEl)

      collapse.show()

      expect(spy).not.toHaveBeenCalled()
    })

    it('should show a collapsed element', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<div class="collapse"></div>'

        const collapseEl = fixtureEl.querySelector('div')
        const collapse = new Collapse(collapseEl)

        // The CSS animates the size, so the element keeps its own styles
        collapseEl.addEventListener('show.bs.collapse', () => {
          expect(collapseEl.style.height).toEqual('')
        })
        collapseEl.addEventListener('shown.bs.collapse', () => {
          expect(collapseEl).toHaveClass('show')
          expect(collapseEl.style.height).toEqual('')
          resolve()
        })

        collapse.show()
      })
    })

    it('should show a collapsed element on width', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<div class="collapse collapse-horizontal"></div>'

        const collapseEl = fixtureEl.querySelector('div')
        const collapse = new Collapse(collapseEl)

        collapseEl.addEventListener('show.bs.collapse', () => {
          expect(collapseEl.style.width).toEqual('')
        })
        collapseEl.addEventListener('shown.bs.collapse', () => {
          expect(collapseEl).toHaveClass('show')
          expect(collapseEl.style.width).toEqual('')
          resolve()
        })

        collapse.show()
      })
    })

    it('should collapse only the first collapse', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<div class="card" id="accordion1">',
          '  <div id="collapse1" class="collapse"></div>',
          '</div>',
          '<div class="card" id="accordion2">',
          '  <div id="collapse2" class="collapse show"></div>',
          '</div>'
        ].join('')

        const el1 = fixtureEl.querySelector('#collapse1')
        const el2 = fixtureEl.querySelector('#collapse2')
        const collapse = new Collapse(el1)

        el1.addEventListener('shown.bs.collapse', () => {
          expect(el1).toHaveClass('show')
          expect(el2).toHaveClass('show')
          resolve()
        })

        collapse.show()
      })
    })

    it('should be able to handle toggling of other children siblings', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<div id="parentGroup" class="accordion">',
          '  <div class="accordion-header">',
          '    <button data-bs-target="#parentContent" data-bs-toggle="collapse" class="accordion-toggle">Parent</button>',
          '  </div>',
          '  <div id="parentContent" class="collapse" data-bs-parent="#parentGroup">',
          '    <div class="accordion-body">',
          '      <div id="childGroup" class="accordion">',
          '        <div class="accordion-item">',
          '          <div class="accordion-header">',
          '            <button data-bs-target="#childContent1" data-bs-toggle="collapse" class="accordion-toggle">Child 1</button>',
          '          </div>',
          '          <div id="childContent1" class="collapse" data-bs-parent="#childGroup">',
          '            <div>content</div>',
          '          </div>',
          '        </div>',
          '        <div class="accordion-item">',
          '          <div class="accordion-header">',
          '            <button data-bs-target="#childContent2" data-bs-toggle="collapse" class="accordion-toggle">Child 2</button>',
          '          </div>',
          '          <div id="childContent2" class="collapse" data-bs-parent="#childGroup">',
          '            <div>content</div>',
          '          </div>',
          '        </div>',
          '      </div>',
          '    </div>',
          '  </div>',
          '</div>'
        ].join('')

        const el = selector => fixtureEl.querySelector(selector)

        const parentBtn = el('[data-bs-target="#parentContent"]')
        const childBtn1 = el('[data-bs-target="#childContent1"]')
        const childBtn2 = el('[data-bs-target="#childContent2"]')

        const parentCollapseEl = el('#parentContent')
        const childCollapseEl1 = el('#childContent1')
        const childCollapseEl2 = el('#childContent2')

        parentCollapseEl.addEventListener('shown.bs.collapse', () => {
          expect(parentCollapseEl).toHaveClass('show')
          childBtn1.click()
        })
        childCollapseEl1.addEventListener('shown.bs.collapse', () => {
          expect(childCollapseEl1).toHaveClass('show')
          childBtn2.click()
        })
        childCollapseEl2.addEventListener('shown.bs.collapse', () => {
          expect(childCollapseEl2).toHaveClass('show')
          expect(childCollapseEl1).not.toHaveClass('show')
          resolve()
        })

        parentBtn.click()
      })
    })

    it('should not change tab tabpanels descendants on accordion', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<div class="accordion" id="accordionExample">',
          '  <div class="accordion-item">',
          '    <h2 class="accordion-header">',
          '      <button type="button" data-bs-toggle="collapse" data-bs-target="#collapseOne" aria-expanded="true" aria-controls="collapseOne">',
          '        Accordion Item #1',
          '      </button>',
          '    </h2>',
          '    <div id="collapseOne" class="collapse show" data-bs-parent="#accordionExample">',
          '      <div class="accordion-body">',
          '        <nav>',
          '          <div class="nav nav-tabs" id="nav-tab" role="tablist">',
          '            <button class="nav-link active" id="nav-home-tab" data-bs-toggle="tab" data-bs-target="#nav-home" type="button" role="tab" aria-controls="nav-home" aria-selected="true">Home</button>',
          '            <button class="nav-link" id="nav-profile-tab" data-bs-toggle="tab" data-bs-target="#nav-profile" type="button" role="tab" aria-controls="nav-profile" aria-selected="false">Profile</button>',
          '          </div>',
          '        </nav>',
          '        <div class="tab-content" id="nav-tabContent">',
          '          <div class="tab-pane fade show active" id="nav-home" role="tabpanel" aria-labelledby="nav-home-tab">Home</div>',
          '          <div class="tab-pane fade" id="nav-profile" role="tabpanel" aria-labelledby="nav-profile-tab">Profile</div>',
          '        </div>',
          '      </div>',
          '    </div>',
          '  </div>',
          '</div>'
        ].join('')

        const el = fixtureEl.querySelector('#collapseOne')
        const activeTabPane = fixtureEl.querySelector('#nav-home')
        const collapse = new Collapse(el)
        let times = 1

        el.addEventListener('hidden.bs.collapse', () => {
          collapse.show()
        })

        el.addEventListener('shown.bs.collapse', () => {
          expect(activeTabPane).toHaveClass('show')
          times++
          if (times === 2) {
            resolve()
          }

          collapse.hide()
        })

        // The element starts shown, so close it to begin the hide/show cycle
        collapse.hide()
      })
    })

    it('should not fire shown when show is prevented', () => {
      return new Promise((resolve, reject) => {
        fixtureEl.innerHTML = '<div class="collapse"></div>'

        const collapseEl = fixtureEl.querySelector('div')
        const collapse = new Collapse(collapseEl)

        const expectEnd = () => {
          setTimeout(() => {
            expect().nothing()
            resolve()
          }, 10)
        }

        collapseEl.addEventListener('show.bs.collapse', event => {
          event.preventDefault()
          expectEnd()
        })

        collapseEl.addEventListener('shown.bs.collapse', () => {
          reject(new Error('should not fire shown event'))
        })

        collapse.show()
      })
    })
  })

  describe('hide', () => {
    it('should do nothing if is transitioning', () => {
      fixtureEl.innerHTML = '<div></div>'

      const spy = spyOn(EventHandler, 'trigger')

      const collapseEl = fixtureEl.querySelector('div')
      const collapse = new Collapse(collapseEl)

      collapse._isTransitioning = true
      collapse.hide()

      expect(spy).not.toHaveBeenCalled()
    })

    it('should do nothing if already shown', () => {
      fixtureEl.innerHTML = '<div></div>'

      const spy = spyOn(EventHandler, 'trigger')

      const collapseEl = fixtureEl.querySelector('div')
      const collapse = new Collapse(collapseEl)

      collapse.hide()

      expect(spy).not.toHaveBeenCalled()
    })

    it('should hide a collapsed element', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = '<div class="collapse show"></div>'

        const collapseEl = fixtureEl.querySelector('div')
        const collapse = new Collapse(collapseEl)

        collapseEl.addEventListener('hidden.bs.collapse', () => {
          expect(collapseEl).not.toHaveClass('show')
          expect(collapseEl.style.height).toEqual('')
          resolve()
        })

        collapse.hide()
      })
    })

    it('should not fire hidden when hide is prevented', () => {
      return new Promise((resolve, reject) => {
        fixtureEl.innerHTML = '<div class="collapse show"></div>'

        const collapseEl = fixtureEl.querySelector('div')
        const collapse = new Collapse(collapseEl)

        const expectEnd = () => {
          setTimeout(() => {
            expect().nothing()
            resolve()
          }, 10)
        }

        collapseEl.addEventListener('hide.bs.collapse', event => {
          event.preventDefault()
          expectEnd()
        })

        collapseEl.addEventListener('hidden.bs.collapse', () => {
          reject(new Error('should not fire hidden event'))
        })

        collapse.hide()
      })
    })
  })

  describe('dispose', () => {
    it('should destroy a collapse', () => {
      fixtureEl.innerHTML = '<div class="collapse show"></div>'

      const collapseEl = fixtureEl.querySelector('div')
      const collapse = new Collapse(collapseEl)

      expect(Collapse.getInstance(collapseEl)).toEqual(collapse)

      collapse.dispose()

      expect(Collapse.getInstance(collapseEl)).toBeNull()
    })
  })

  describe('data-api', () => {
    it('should prevent url change if click on nested elements', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<a role="button" data-bs-toggle="collapse" href="#collapse">',
          '  <span id="nested"></span>',
          '</a>',
          '<div id="collapse" class="collapse"></div>'
        ].join('')

        const triggerEl = fixtureEl.querySelector('a')
        const nestedTriggerEl = fixtureEl.querySelector('#nested')

        const spy = spyOn(Event.prototype, 'preventDefault').and.callThrough()

        triggerEl.addEventListener('click', event => {
          expect(event.target.isEqualNode(nestedTriggerEl)).toBeTrue()
          expect(event.delegateTarget.isEqualNode(triggerEl)).toBeTrue()
          expect(spy).toHaveBeenCalled()
          resolve()
        })

        nestedTriggerEl.click()
      })
    })

    it('should show multiple collapsed elements', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<a role="button" data-bs-toggle="collapse" href=".multi"></a>',
          '<div id="collapse1" class="collapse multi"></div>',
          '<div id="collapse2" class="collapse multi"></div>'
        ].join('')

        const trigger = fixtureEl.querySelector('a')
        const collapse1 = fixtureEl.querySelector('#collapse1')
        const collapse2 = fixtureEl.querySelector('#collapse2')

        collapse2.addEventListener('shown.bs.collapse', () => {
          expect(trigger.getAttribute('aria-expanded')).toEqual('true')
          expect(collapse1).toHaveClass('show')
          expect(collapse1).toHaveClass('show')
          resolve()
        })

        trigger.click()
      })
    })

    it('should hide multiple collapsed elements', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<a role="button" data-bs-toggle="collapse" href=".multi"></a>',
          '<div id="collapse1" class="collapse multi show"></div>',
          '<div id="collapse2" class="collapse multi show"></div>'
        ].join('')

        const trigger = fixtureEl.querySelector('a')
        const collapse1 = fixtureEl.querySelector('#collapse1')
        const collapse2 = fixtureEl.querySelector('#collapse2')

        collapse2.addEventListener('hidden.bs.collapse', () => {
          expect(trigger.getAttribute('aria-expanded')).toEqual('false')
          expect(collapse1).not.toHaveClass('show')
          expect(collapse1).not.toHaveClass('show')
          resolve()
        })

        trigger.click()
      })
    })

    it('should set aria-expanded to true on triggers when collapse is shown', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<a id="link1" role="button" data-bs-toggle="collapse" href="#" data-bs-target="#test1"></a>',
          '<a id="link2" role="button" data-bs-toggle="collapse" href="#" data-bs-target="#test1"></a>',
          '<div id="test1"></div>'
        ].join('')

        const link1 = fixtureEl.querySelector('#link1')
        const link2 = fixtureEl.querySelector('#link2')
        const collapseTest1 = fixtureEl.querySelector('#test1')

        collapseTest1.addEventListener('shown.bs.collapse', () => {
          expect(link1.getAttribute('aria-expanded')).toEqual('true')
          expect(link2.getAttribute('aria-expanded')).toEqual('true')
          resolve()
        })

        link1.click()
      })
    })

    it('should set aria-expanded to false on triggers when collapse is hidden', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<a id="link1" role="button" data-bs-toggle="collapse" href="#" data-bs-target="#test1"></a>',
          '<a id="link2" role="button" data-bs-toggle="collapse" href="#" data-bs-target="#test1"></a>',
          '<div id="test1" class="show"></div>'
        ].join('')

        const link1 = fixtureEl.querySelector('#link1')
        const link2 = fixtureEl.querySelector('#link2')
        const collapseTest1 = fixtureEl.querySelector('#test1')

        collapseTest1.addEventListener('hidden.bs.collapse', () => {
          expect(link1.getAttribute('aria-expanded')).toEqual('false')
          expect(link2.getAttribute('aria-expanded')).toEqual('false')
          resolve()
        })

        link1.click()
      })
    })

    it('should allow accordion to use children other than card', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<div id="accordion">',
          '  <div class="item">',
          '    <a id="linkTrigger" data-bs-toggle="collapse" href="#collapseOne" aria-expanded="false" aria-controls="collapseOne"></a>',
          '    <div id="collapseOne" class="collapse" role="tabpanel" data-bs-parent="#accordion"></div>',
          '  </div>',
          '  <div class="item">',
          '    <a id="linkTriggerTwo" data-bs-toggle="collapse" href="#collapseTwo" aria-expanded="false" aria-controls="collapseTwo"></a>',
          '    <div id="collapseTwo" class="collapse show" role="tabpanel" data-bs-parent="#accordion"></div>',
          '  </div>',
          '</div>'
        ].join('')

        const trigger = fixtureEl.querySelector('#linkTrigger')
        const triggerTwo = fixtureEl.querySelector('#linkTriggerTwo')
        const collapseOne = fixtureEl.querySelector('#collapseOne')
        const collapseTwo = fixtureEl.querySelector('#collapseTwo')

        collapseOne.addEventListener('shown.bs.collapse', () => {
          expect(collapseOne).toHaveClass('show')
          expect(collapseTwo).not.toHaveClass('show')

          collapseTwo.addEventListener('shown.bs.collapse', () => {
            expect(collapseOne).not.toHaveClass('show')
            expect(collapseTwo).toHaveClass('show')
            resolve()
          })

          triggerTwo.click()
        })

        trigger.click()
      })
    })

    it('should not prevent event for input', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<input type="checkbox" data-bs-toggle="collapse" data-bs-target="#collapsediv1">',
          '<div id="collapsediv1"></div>'
        ].join('')

        const target = fixtureEl.querySelector('input')
        const collapseEl = fixtureEl.querySelector('#collapsediv1')

        collapseEl.addEventListener('shown.bs.collapse', () => {
          expect(collapseEl).toHaveClass('show')
          expect(target.checked).toBeTrue()
          resolve()
        })

        target.click()
      })
    })

    it('should allow accordion to contain nested elements', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<div id="accordion">',
          '  <div class="row">',
          '    <div class="lg:col-6">',
          '      <div class="item">',
          '        <a id="linkTrigger" data-bs-toggle="collapse" href="#collapseOne" aria-expanded="false" aria-controls="collapseOne"></a>',
          '        <div id="collapseOne" class="collapse" role="tabpanel" data-bs-parent="#accordion"></div>',
          '      </div>',
          '    </div>',
          '    <div class="lg:col-6">',
          '      <div class="item">',
          '        <a id="linkTriggerTwo" data-bs-toggle="collapse" href="#collapseTwo" aria-expanded="false" aria-controls="collapseTwo"></a>',
          '        <div id="collapseTwo" class="collapse show" role="tabpanel" data-bs-parent="#accordion"></div>',
          '      </div>',
          '    </div>',
          '  </div>',
          '</div>'
        ].join('')

        const triggerEl = fixtureEl.querySelector('#linkTrigger')
        const triggerTwoEl = fixtureEl.querySelector('#linkTriggerTwo')
        const collapseOneEl = fixtureEl.querySelector('#collapseOne')
        const collapseTwoEl = fixtureEl.querySelector('#collapseTwo')

        collapseOneEl.addEventListener('shown.bs.collapse', () => {
          expect(collapseOneEl).toHaveClass('show')
          expect(triggerEl.getAttribute('aria-expanded')).toEqual('true')

          expect(collapseTwoEl).not.toHaveClass('show')
          expect(triggerTwoEl.getAttribute('aria-expanded')).toEqual('false')

          collapseTwoEl.addEventListener('shown.bs.collapse', () => {
            expect(collapseOneEl).not.toHaveClass('show')
            expect(triggerEl.getAttribute('aria-expanded')).toEqual('false')

            expect(collapseTwoEl).toHaveClass('show')
            expect(triggerTwoEl.getAttribute('aria-expanded')).toEqual('true')
            resolve()
          })

          triggerTwoEl.click()
        })

        triggerEl.click()
      })
    })

    it('should allow accordion to target multiple elements', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<div id="accordion">',
          '  <a id="linkTriggerOne" data-bs-toggle="collapse" data-bs-target=".collapseOne" href="#" aria-expanded="false" aria-controls="collapseOne"></a>',
          '  <a id="linkTriggerTwo" data-bs-toggle="collapse" data-bs-target=".collapseTwo" href="#" aria-expanded="false" aria-controls="collapseTwo"></a>',
          '  <div id="collapseOneOne" class="collapse collapseOne" role="tabpanel" data-bs-parent="#accordion"></div>',
          '  <div id="collapseOneTwo" class="collapse collapseOne" role="tabpanel" data-bs-parent="#accordion"></div>',
          '  <div id="collapseTwoOne" class="collapse collapseTwo" role="tabpanel" data-bs-parent="#accordion"></div>',
          '  <div id="collapseTwoTwo" class="collapse collapseTwo" role="tabpanel" data-bs-parent="#accordion"></div>',
          '</div>'
        ].join('')

        const trigger = fixtureEl.querySelector('#linkTriggerOne')
        const triggerTwo = fixtureEl.querySelector('#linkTriggerTwo')
        const collapseOneOne = fixtureEl.querySelector('#collapseOneOne')
        const collapseOneTwo = fixtureEl.querySelector('#collapseOneTwo')
        const collapseTwoOne = fixtureEl.querySelector('#collapseTwoOne')
        const collapseTwoTwo = fixtureEl.querySelector('#collapseTwoTwo')
        const collapsedElements = {
          one: false,
          two: false
        }

        function firstTest() {
          expect(collapseOneOne).toHaveClass('show')
          expect(collapseOneTwo).toHaveClass('show')

          expect(collapseTwoOne).not.toHaveClass('show')
          expect(collapseTwoTwo).not.toHaveClass('show')

          triggerTwo.click()
        }

        function secondTest() {
          expect(collapseOneOne).not.toHaveClass('show')
          expect(collapseOneTwo).not.toHaveClass('show')

          expect(collapseTwoOne).toHaveClass('show')
          expect(collapseTwoTwo).toHaveClass('show')
          resolve()
        }

        collapseOneOne.addEventListener('shown.bs.collapse', () => {
          if (collapsedElements.one) {
            firstTest()
          } else {
            collapsedElements.one = true
          }
        })

        collapseOneTwo.addEventListener('shown.bs.collapse', () => {
          if (collapsedElements.one) {
            firstTest()
          } else {
            collapsedElements.one = true
          }
        })

        collapseTwoOne.addEventListener('shown.bs.collapse', () => {
          if (collapsedElements.two) {
            secondTest()
          } else {
            collapsedElements.two = true
          }
        })

        collapseTwoTwo.addEventListener('shown.bs.collapse', () => {
          if (collapsedElements.two) {
            secondTest()
          } else {
            collapsedElements.two = true
          }
        })

        trigger.click()
      })
    })

    it('should collapse accordion children but not nested accordion children', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<div id="accordion">',
          '  <div class="item">',
          '    <a id="linkTrigger" data-bs-toggle="collapse" href="#collapseOne" aria-expanded="false" aria-controls="collapseOne"></a>',
          '    <div id="collapseOne" data-bs-parent="#accordion" class="collapse" role="tabpanel">',
          '      <div id="nestedAccordion">',
          '        <div class="item">',
          '          <a id="nestedLinkTrigger" data-bs-toggle="collapse" href="#nestedCollapseOne" aria-expanded="false" aria-controls="nestedCollapseOne"></a>',
          '          <div id="nestedCollapseOne" data-bs-parent="#nestedAccordion" class="collapse" role="tabpanel"></div>',
          '        </div>',
          '      </div>',
          '    </div>',
          '  </div>',
          '  <div class="item">',
          '    <a id="linkTriggerTwo" data-bs-toggle="collapse" href="#collapseTwo" aria-expanded="false" aria-controls="collapseTwo"></a>',
          '    <div id="collapseTwo" data-bs-parent="#accordion" class="collapse show" role="tabpanel"></div>',
          '  </div>',
          '</div>'
        ].join('')

        const trigger = fixtureEl.querySelector('#linkTrigger')
        const triggerTwo = fixtureEl.querySelector('#linkTriggerTwo')
        const nestedTrigger = fixtureEl.querySelector('#nestedLinkTrigger')
        const collapseOne = fixtureEl.querySelector('#collapseOne')
        const collapseTwo = fixtureEl.querySelector('#collapseTwo')
        const nestedCollapseOne = fixtureEl.querySelector('#nestedCollapseOne')

        // `shown.bs.collapse` bubbles, so each handler stops listening before it
        // opens the next collapse
        function handlerCollapseOne() {
          collapseOne.removeEventListener('shown.bs.collapse', handlerCollapseOne)

          expect(collapseOne).toHaveClass('show')
          expect(collapseTwo).not.toHaveClass('show')
          expect(nestedCollapseOne).not.toHaveClass('show')

          nestedCollapseOne.addEventListener('shown.bs.collapse', handlerNestedCollapseOne)
          nestedTrigger.click()
        }

        function handlerNestedCollapseOne() {
          nestedCollapseOne.removeEventListener('shown.bs.collapse', handlerNestedCollapseOne)

          expect(collapseOne).toHaveClass('show')
          expect(collapseTwo).not.toHaveClass('show')
          expect(nestedCollapseOne).toHaveClass('show')

          collapseTwo.addEventListener('shown.bs.collapse', () => {
            expect(collapseOne).not.toHaveClass('show')
            expect(collapseTwo).toHaveClass('show')
            expect(nestedCollapseOne).toHaveClass('show')
            resolve()
          })

          triggerTwo.click()
        }

        collapseOne.addEventListener('shown.bs.collapse', handlerCollapseOne)
        trigger.click()
      })
    })

    it('should set aria-expanded on triggers only when all the targeted collapse are hidden', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<a id="trigger1" role="button" data-bs-toggle="collapse" href="#test1"></a>',
          '<a id="trigger2" role="button" data-bs-toggle="collapse" href="#0/my/id"></a>',
          '<a id="trigger3" role="button" data-bs-toggle="collapse" href=".multi"></a>',
          '<div id="test1" class="multi"></div>',
          '<div id="0/my/id" class="multi"></div>'
        ].join('')

        const trigger1 = fixtureEl.querySelector('#trigger1')
        const trigger2 = fixtureEl.querySelector('#trigger2')
        const trigger3 = fixtureEl.querySelector('#trigger3')
        const target1 = fixtureEl.querySelector('#test1')
        const target2 = fixtureEl.querySelector(`#${CSS.escape('0/my/id')}`)

        const target2Shown = () => {
          expect(trigger1.getAttribute('aria-expanded')).toEqual('true')

          expect(trigger2.getAttribute('aria-expanded')).toEqual('true')

          expect(trigger3.getAttribute('aria-expanded')).toEqual('true')

          target2.addEventListener('hidden.bs.collapse', () => {
            expect(trigger1.getAttribute('aria-expanded')).toEqual('true')

            expect(trigger2.getAttribute('aria-expanded')).toEqual('false')

            expect(trigger3.getAttribute('aria-expanded')).toEqual('true')

            target1.addEventListener('hidden.bs.collapse', () => {
              expect(trigger1.getAttribute('aria-expanded')).toEqual('false')

              expect(trigger2.getAttribute('aria-expanded')).toEqual('false')

              expect(trigger3.getAttribute('aria-expanded')).toEqual('false')
              resolve()
            })

            trigger1.click()
          })

          trigger2.click()
        }

        target2.addEventListener('shown.bs.collapse', target2Shown)
        trigger3.click()
      })
    })
  })

  describe('getInstance', () => {
    it('should return collapse instance', () => {
      fixtureEl.innerHTML = '<div></div>'

      const div = fixtureEl.querySelector('div')
      const collapse = new Collapse(div)

      expect(Collapse.getInstance(div)).toEqual(collapse)
      expect(Collapse.getInstance(div)).toBeInstanceOf(Collapse)
    })

    it('should return null when there is no collapse instance', () => {
      fixtureEl.innerHTML = '<div></div>'

      const div = fixtureEl.querySelector('div')

      expect(Collapse.getInstance(div)).toBeNull()
    })
  })

  describe('getOrCreateInstance', () => {
    it('should return collapse instance', () => {
      fixtureEl.innerHTML = '<div></div>'

      const div = fixtureEl.querySelector('div')
      const collapse = new Collapse(div)

      expect(Collapse.getOrCreateInstance(div)).toEqual(collapse)
      expect(Collapse.getInstance(div)).toEqual(Collapse.getOrCreateInstance(div, {}))
      expect(Collapse.getOrCreateInstance(div)).toBeInstanceOf(Collapse)
    })

    it('should return new instance when there is no collapse instance', () => {
      fixtureEl.innerHTML = '<div></div>'

      const div = fixtureEl.querySelector('div')

      expect(Collapse.getInstance(div)).toBeNull()
      expect(Collapse.getOrCreateInstance(div)).toBeInstanceOf(Collapse)
    })

    it('should return new instance when there is no collapse instance with given configuration', () => {
      fixtureEl.innerHTML = '<div></div>'

      const div = fixtureEl.querySelector('div')

      expect(Collapse.getInstance(div)).toBeNull()
      const collapse = Collapse.getOrCreateInstance(div, {
        parent: fixtureEl
      })
      expect(collapse).toBeInstanceOf(Collapse)

      expect(collapse._config.parent).toEqual(fixtureEl)
    })

    it('should return the instance when exists without given configuration', () => {
      fixtureEl.innerHTML = '<div></div>'

      const div = fixtureEl.querySelector('div')
      const collapse = new Collapse(div, {
        parent: fixtureEl
      })
      expect(Collapse.getInstance(div)).toEqual(collapse)

      const collapse2 = Collapse.getOrCreateInstance(div, {
        parent: null
      })
      expect(collapse).toBeInstanceOf(Collapse)
      expect(collapse2).toEqual(collapse)

      expect(collapse2._config.parent).toEqual(fixtureEl)
    })
  })

  describe('hash target', () => {
    it('should scroll the trigger, show the collapse, then scroll the target on load', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<a id="collapseHashTrigger" href="#collapseHash" data-bs-toggle="collapse">Toggle</a>',
          '<div id="collapseHash" class="collapse" data-bs-hash></div>'
        ].join('')

        const triggerEl = fixtureEl.querySelector('#collapseHashTrigger')
        const collapseEl = fixtureEl.querySelector('#collapseHash')
        const triggerScrollSpy = spyOn(triggerEl, 'scrollIntoView')

        spyOn(collapseEl, 'scrollIntoView').and.callFake(() => {
          expect(triggerScrollSpy).toHaveBeenCalled()
          expect(collapseEl).toHaveClass('show')
          resolve()
        })

        setHash('collapseHash')
        window.dispatchEvent(createEvent('load'))
      })
    })

    it('should scroll the trigger, show the collapse, then scroll the target on hashchange', () => {
      return new Promise(resolve => {
        fixtureEl.innerHTML = [
          '<a id="collapseHashChangeTrigger" href="#collapseHashChange" data-bs-toggle="collapse">Toggle</a>',
          '<div id="collapseHashChange" class="collapse" data-bs-hash></div>'
        ].join('')

        const triggerEl = fixtureEl.querySelector('#collapseHashChangeTrigger')
        const collapseEl = fixtureEl.querySelector('#collapseHashChange')
        const triggerScrollSpy = spyOn(triggerEl, 'scrollIntoView')

        spyOn(collapseEl, 'scrollIntoView').and.callFake(() => {
          expect(triggerScrollSpy).toHaveBeenCalled()
          expect(collapseEl).toHaveClass('show')
          resolve()
        })

        setHash('collapseHashChange')
        window.dispatchEvent(createEvent('hashchange'))
      })
    })

    it('should scroll an already-open hash target into view', () => {
      fixtureEl.innerHTML = '<div id="collapseHashOpen" class="collapse show" data-bs-hash></div>'

      const collapseEl = fixtureEl.querySelector('#collapseHashOpen')
      const scrollSpy = spyOn(collapseEl, 'scrollIntoView')
      const showSpy = spyOn(Collapse.prototype, 'show').and.callThrough()

      setHash('collapseHashOpen')
      window.dispatchEvent(createEvent('load'))

      expect(showSpy).not.toHaveBeenCalled()
      expect(scrollSpy).toHaveBeenCalled()
    })

    it('should ignore hash targets without data-bs-hash', () => {
      fixtureEl.innerHTML = '<div id="collapseNoHash" class="collapse"></div>'

      const collapseEl = fixtureEl.querySelector('#collapseNoHash')
      const showSpy = spyOn(Collapse.prototype, 'show').and.callThrough()

      setHash('collapseNoHash')
      window.dispatchEvent(createEvent('load'))

      expect(collapseEl).not.toHaveClass('show')
      expect(showSpy).not.toHaveBeenCalled()
    })
  })
})
