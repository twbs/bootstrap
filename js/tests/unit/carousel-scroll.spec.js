import Carousel from '../../src/carousel.js'

describe('Carousel scroll wrapping', () => {
  const cases = [
    { direction: 'ltr', visible: 3, keyboard: false },
    { direction: 'rtl', visible: 3, keyboard: true },
    { direction: 'ltr', visible: 1, keyboard: false }
  ]

  for (const { direction, visible, keyboard } of cases) {
    it(`should wrap at both ends with ${visible} visible slides in ${direction.toUpperCase()}`, async () => {
      const originalDirection = document.documentElement.dir
      document.documentElement.dir = direction
      const element = document.createElement('div')
      const itemWidth = 300 / visible
      element.className = 'carousel'
      element.innerHTML = [
        '<div class="carousel-inner" style="display: flex; overflow-x: auto; width: 300px; scroll-snap-type: x mandatory;">',
        ...Array.from({ length: 6 }, (_, i) => `<div class="carousel-item" style="flex: 0 0 ${itemWidth}px; scroll-snap-align: start;">${i}</div>`),
        '</div>'
      ].join('')
      document.body.append(element)
      const viewport = element.querySelector('.carousel-inner')
      const sign = direction === 'rtl' ? -1 : 1
      const end = sign * (6 - visible) * itemWidth
      const carousel = new Carousel(element, { ends: 'wrap' })

      try {
        carousel.prev()
        await expect.poll(() => viewport.scrollLeft).toBe(end)

        if (keyboard) {
          viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
        } else {
          carousel.next()
        }

        await expect.poll(() => viewport.scrollLeft).toBe(0)

        carousel.next()
        await expect.poll(() => viewport.scrollLeft).toBe(sign * itemWidth)
      } finally {
        carousel.dispose()
        element.remove()
        document.documentElement.dir = originalDirection
      }
    })
  }
})
