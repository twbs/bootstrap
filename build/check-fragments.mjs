#!/usr/bin/env node

/*!
 * Script to check that every internal link with a `#fragment` in the built docs
 * points to an element with that `id` on the target page.
 *
 * astro-broken-links-checker only checks that the target page exists: it removes
 * the fragment first, so a renamed or removed heading goes unnoticed.
 *
 * Copyright 2017-2026 The Bootstrap Authors
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 */

import fs from 'node:fs/promises'
import path from 'node:path'
import { globby } from 'globby'

const SITE_DIR = '_site'
// Any origin works: it only resolves relative links and tells internal ones apart
const ORIGIN = 'https://bootstrap.invalid'

const ID_REGEX = /\sid="([^"]*)"/g
const LINK_REGEX = /<a\s(?:[^>]*?\s)?href="([^"]*#[^"]*)"/g
const REFRESH_REGEX = /<meta\s+http-equiv="refresh"\s+content="[^"]*url=([^"]+)"/

const decodeEntities = value => value
  .replaceAll('&quot;', '"')
  .replaceAll('&#39;', '\'')
  .replaceAll('&#x27;', '\'')
  .replaceAll('&lt;', '<')
  .replaceAll('&gt;', '>')
  .replaceAll('&amp;', '&')

const decodeFragment = fragment => {
  try {
    return decodeURIComponent(fragment)
  } catch {
    return fragment
  }
}

// `_site/docs/6.0/components/nav/index.html` is served at `/docs/6.0/components/nav/`
const fileToUrlPath = file => {
  const urlPath = `/${path.relative(SITE_DIR, file).split(path.sep).join('/')}`
  return urlPath.endsWith('/index.html') ? urlPath.slice(0, -'index.html'.length) : urlPath
}

// `/docs/6.0/components/nav/`, `/docs/6.0/components/nav` and `/docs/6.0/components/nav/index.html` are the same page
const urlPathToKey = urlPath => {
  let decoded
  try {
    decoded = decodeURI(urlPath)
  } catch {
    decoded = urlPath
  }
  if (decoded.endsWith('.html')) {
    return decoded.endsWith('/index.html') ? decoded.slice(0, -'index.html'.length) : decoded
  }

  return decoded.endsWith('/') ? decoded : `${decoded}/`
}

async function checkFragments() {
  const files = await globby(`${SITE_DIR}/**/*.html`)
  const contents = await Promise.all(files.map(file => fs.readFile(file, 'utf8')))

  const pages = new Map()
  for (const [index, file] of files.entries()) {
    const html = contents[index]
    const refresh = html.match(REFRESH_REGEX)

    pages.set(urlPathToKey(fileToUrlPath(file)), {
      file,
      html,
      ids: new Set([...html.matchAll(ID_REGEX)].map(match => decodeEntities(match[1]))),
      redirect: refresh ? decodeEntities(refresh[1]) : null
    })
  }

  const errors = []
  for (const [pageKey, page] of pages) {
    const pageUrl = new URL(pageKey, ORIGIN)

    for (const match of page.html.matchAll(LINK_REGEX)) {
      const href = decodeEntities(match[1])
      const url = new URL(href, pageUrl)

      // Leave external links, `#` and the `#top` the browser handles to others
      if (url.origin !== ORIGIN || url.hash === '' || url.hash === '#top') {
        continue
      }

      const target = pages.get(urlPathToKey(url.pathname))
      const fragment = decodeFragment(url.hash.slice(1))

      if (!target) {
        errors.push(`${pageKey}: ${href} (no such page)`)
      } else if (target.redirect) {
        errors.push(`${pageKey}: ${href} (redirects to ${target.redirect}, which drops the fragment)`)
      } else if (!target.ids.has(fragment)) {
        errors.push(`${pageKey}: ${href} (no element with id="${fragment}")`)
      }
    }
  }

  const uniqueErrors = [...new Set(errors)]
  if (uniqueErrors.length > 0) {
    console.error(`${uniqueErrors.length} links point to a fragment that doesn't exist:\n`)
    for (const error of uniqueErrors) {
      console.error(`  ${error}`)
    }

    process.exit(1)
  }

  console.log(`✓ All links to a fragment in ${pages.size} pages land on an existing element!`)
}

checkFragments()
