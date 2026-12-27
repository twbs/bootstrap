/**
 * --------------------------------------------------------------------------
 * Bootstrap util/scroll-lock.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import SelectorEngine from '../dom/selector-engine.js'

const CLASS_NAME_OPEN = 'dialog-open'
const SELECTOR_FIXED_CONTENT = '.fixed-top, .fixed-bottom, .is-fixed'

const owners = new Map<HTMLDialogElement, (() => void) | undefined>()
let restore: (() => void) | null = null
let observer: MutationObserver | null = null

type StyleChange = {
  element: HTMLElement
  property: string
  value: string
  priority: string
  adjustedValue: string
}

const getStyleChange = (element: HTMLElement, property: string, offset: number): StyleChange => {
  const value = Number.parseFloat(getComputedStyle(element).getPropertyValue(property)) || 0
  return {
    element,
    property,
    value: element.style.getPropertyValue(property),
    priority: element.style.getPropertyPriority(property),
    adjustedValue: `${value + offset}px`
  }
}

const applyStyleChange = ({ element, property, adjustedValue }: StyleChange): void => {
  element.style.setProperty(property, adjustedValue, 'important')
}

const revertStyleChange = ({ element, property, value, priority }: StyleChange): void => {
  if (value) {
    element.style.setProperty(property, value, priority)
  } else {
    element.style.removeProperty(property)
  }
}

const releaseUnusedLock = (): void => {
  // A removed or natively closed dialog must not keep a later lock alive.
  for (const [owner, onDetach] of owners) {
    if (!owner.isConnected) {
      owners.delete(owner)
      if (onDetach) {
        queueMicrotask(onDetach)
      }
    } else if (!owner.open) {
      owners.delete(owner)
    }
  }

  if (owners.size === 0 && restore) {
    observer?.disconnect()
    observer = null
    restore()
    restore = null
  }
}

const lockScroll = (owner: HTMLDialogElement, onDetach?: () => void): void => {
  releaseUnusedLock()
  if (owners.has(owner)) {
    return
  }

  owners.set(owner, onDetach)
  if (owners.size > 1) {
    return
  }

  const root = document.documentElement
  const alreadyLocked = root.classList.contains(CLASS_NAME_OPEN)
  const initialWidth = root.offsetWidth
  const viewportWidth = root.clientWidth
  const initialLeft = root.getBoundingClientRect().left + root.clientLeft + window.scrollX
  const changes: StyleChange[] = []
  const fixed = SelectorEngine.find(SELECTOR_FIXED_CONTENT)
    .filter(element => !element.closest('dialog') && getComputedStyle(element).position === 'fixed' &&
      element.clientWidth >= viewportWidth)
    .map(element => ({ element, width: element.offsetWidth }))
  // A root that fills the viewport grows by the scrollbar. Set the padding together
  // with the lock, so the content keeps its width. A measurement between the two lays
  // out the whole page two times. Skip this when the gutter or the scrollbar can stay.
  const { overflowY, scrollbarGutter } = getComputedStyle(root)
  const canPredict = initialWidth === viewportWidth && overflowY !== 'scroll' && scrollbarGutter === 'auto'
  const scrollbarWidth = canPredict ? window.innerWidth - viewportWidth : 0
  const expectedSide = initialLeft >= scrollbarWidth ? 'left' : 'right'
  let expected = scrollbarWidth > 0 ? getStyleChange(root, `padding-${expectedSide}`, scrollbarWidth) : null

  root.classList.add(CLASS_NAME_OPEN)
  if (expected) {
    applyStyleChange(expected)
  }

  const measureRoot = (): { width: number, side: string } => ({
    // Use layout boxes: clientWidth can grow even when an application-owned
    // stable gutter still reserves space in the root's box.
    width: Math.max(0, root.offsetWidth - initialWidth),
    // RTL scrollbars can be on either side, depending on the browser and OS.
    side: initialLeft > root.getBoundingClientRect().left + root.clientLeft + window.scrollX ? 'left' : 'right'
  })
  let size = measureRoot()

  // The page did not grow as expected: remove the padding and measure without it.
  if (expected && (size.width !== scrollbarWidth || size.side !== expectedSide)) {
    revertStyleChange(expected)
    expected = null
    size = measureRoot()
  }

  const { width, side } = size

  const fixedChanges = fixed.map(item => ({
    element: item.element,
    width: Math.max(0, item.element.offsetWidth - item.width)
  }))

  // Finish geometry reads before applying spacing to avoid repeated layouts.
  if (expected) {
    changes.push(expected)
  } else if (width > 0) {
    changes.push(getStyleChange(root, `padding-${side}`, width))
  }

  // Normal-flow and sticky content follow the root padding. Full-width fixed
  // content uses the viewport instead; compensate only its actual expansion.
  for (const item of fixedChanges) {
    if (item.width > 0) {
      changes.push(getStyleChange(item.element, `margin-${side}`, item.width))
    }
  }

  for (const change of changes) {
    applyStyleChange(change)
  }

  restore = () => {
    for (const change of changes) {
      revertStyleChange(change)
    }

    if (!alreadyLocked) {
      root.classList.remove(CLASS_NAME_OPEN)
    }
  }

  // Native removal can end the modal without firing close.
  observer = new MutationObserver(releaseUnusedLock)
  observer.observe(root, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['open']
  })
}

const unlockScroll = (owner: HTMLDialogElement): void => {
  owners.delete(owner)
  releaseUnusedLock()
}

export { lockScroll, unlockScroll }
