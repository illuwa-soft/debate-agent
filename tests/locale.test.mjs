import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveLocale } from '../app/i18n/locale.ts'

const redirectHeaders = {
  Vary: 'Accept-Language',
  'Cache-Control': 'private, no-store',
}

test('locale routing follows URL precedence, language preferences and canonical URLs', () => {
  const cases = [
    [
      '/',
      null,
      {
        kind: 'redirect',
        locale: 'en',
        status: 302,
        location: '/en',
        headers: redirectHeaders,
      },
    ],
    [
      '/',
      'fr,ja;q=0.8,en;q=0.6',
      {
        kind: 'redirect',
        locale: 'ja',
        status: 302,
        location: '/ja',
        headers: redirectHeaders,
      },
    ],
    [
      '/',
      'ko;q=0.2,en;q=0.9',
      {
        kind: 'redirect',
        locale: 'en',
        status: 302,
        location: '/en',
        headers: redirectHeaders,
      },
    ],
    [
      '/',
      'ko;q=0,broken_tag,ja;q=0.8,en;q=0.8',
      {
        kind: 'redirect',
        locale: 'ja',
        status: 302,
        location: '/ja',
        headers: redirectHeaders,
      },
    ],
    [
      '/',
      'ko;q=2,en;q=oops,ja',
      {
        kind: 'redirect',
        locale: 'ja',
        status: 302,
        location: '/ja',
        headers: redirectHeaders,
      },
    ],
    [
      '/',
      'zh-CN,zh;q=0.9',
      {
        kind: 'redirect',
        locale: 'zh-Hans',
        status: 302,
        location: '/zh-Hans',
        headers: redirectHeaders,
      },
    ],
    [
      '/',
      'fr,*;q=0.5',
      {
        kind: 'redirect',
        locale: 'en',
        status: 302,
        location: '/en',
        headers: redirectHeaders,
      },
    ],
    ['/ja', 'ko', { kind: 'locale', locale: 'ja' }],
    ['/zh-Hans', 'zh-TW', { kind: 'locale', locale: 'zh-Hans' }],
    ['/zh-Hant/missing', 'zh-CN', { kind: 'locale', locale: 'zh-Hant' }],
    [
      '/EN-US/path/?a=1',
      'ko',
      {
        kind: 'redirect',
        locale: 'en',
        status: 301,
        location: '/en/path?a=1',
        headers: {},
      },
    ],
    [
      '/zh-hant',
      null,
      {
        kind: 'redirect',
        locale: 'zh-Hant',
        status: 301,
        location: '/zh-Hant',
        headers: {},
      },
    ],
    [
      '/ja/',
      null,
      {
        kind: 'redirect',
        locale: 'ja',
        status: 301,
        location: '/ja',
        headers: {},
      },
    ],
    [
      '/fr',
      'ko',
      {
        kind: 'notFound',
        locale: 'ko',
        status: 404,
        headers: { Vary: 'Accept-Language' },
      },
    ],
    [
      '/unknown',
      null,
      {
        kind: 'notFound',
        locale: 'en',
        status: 404,
        headers: { Vary: 'Accept-Language' },
      },
    ],
    ['/agents/debate/id', 'ja', { kind: 'bypass' }],
    ['/assets/app.js', 'ja', { kind: 'bypass' }],
    ['/favicon.svg', 'ja', { kind: 'bypass' }],
  ]
  for (const [path, header, expected] of cases) {
    assert.deepEqual(resolveLocale(path, header), expected, `${path} ${header}`)
  }
  for (const [tag, locale] of [
    ['zh-TW', 'zh-Hant'],
    ['zh-HK', 'zh-Hant'],
    ['zh-MO', 'zh-Hant'],
    ['zh-Hant-TW', 'zh-Hant'],
    ['zh', 'zh-Hans'],
    ['zh-US', 'zh-Hans'],
    ['zh-CN', 'zh-Hans'],
    ['zh-Hans-CN', 'zh-Hans'],
  ]) {
    assert.equal(resolveLocale('/', tag).locale, locale, tag)
    assert.deepEqual(resolveLocale(`/${tag}/path/?q=1`, 'en'), {
      kind: 'redirect',
      locale,
      status: 301,
      location: `/${locale}/path?q=1`,
      headers: {},
    })
  }
})
