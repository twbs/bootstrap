/* global describe, expect, it, jasmine */

'use strict'

const path = require('node:path')
const sass = require('sass')

const loadPaths = [path.join(__dirname, '../..')]

// sass-true cannot catch `@warn`, so collect the warnings with a Sass logger
const getWarnings = (entrypoint, breakpoints) => {
  const warnings = []
  const config = breakpoints ? `@use "config" with ($breakpoints: (${breakpoints}));` : ''

  sass.compileString(`${config} @use "${entrypoint}";`, {
    loadPaths,
    logger: { warn: message => warnings.push(message) }
  })

  return warnings
}

describe('$breakpoints warnings', () => {
  for (const entrypoint of ['bootstrap', 'bootstrap-grid', 'bootstrap-reboot', 'bootstrap-utilities']) {
    describe(entrypoint, () => {
      it('should not warn with the default map', () => {
        expect(getWarnings(entrypoint)).toEqual([])
      })

      it('should warn once if the map is not in ascending order', () => {
        expect(getWarnings(entrypoint, 'xs: 0, lg: 1024px, md: 768px')).toEqual([
          jasmine.stringContaining('key \'md\' has value 768px which isn\'t greater than 1024px')
        ])
      })

      it('should warn once if the map does not start at 0', () => {
        expect(getWarnings(entrypoint, 'sm: 576px, md: 768px')).toEqual([
          'First breakpoint in $breakpoints must start at 0, but starts at 576px.'
        ])
      })
    })
  }

  it('should skip values that are not numbers', () => {
    expect(getWarnings('bootstrap-reboot', 'xs: 0, sm: calc(30rem + 1px), md: null')).toEqual([])
  })
})
