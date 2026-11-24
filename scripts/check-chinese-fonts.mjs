import assert from 'node:assert/strict'
import { chromium } from 'playwright'

// 생성기의 입력 목록과 무관하게 고정한 일반 본문입니다.
const paragraphs = {
  'zh-Hans':
    '最近工作越来越忙，我每天回家后都觉得很累，周末也不想出门！朋友建议我先调整睡眠和饮食（比如早点休息），再安排一些轻松的运动、散步或者读《小王子》。我想知道怎样在不影响工作的情况下，逐渐恢复精神，并且给家人留出更多相处的时间。',
  'zh-Hant':
    '最近工作越來越忙，我每天回家後都覺得很累，週末也不想出門！朋友建議我先調整睡眠和飲食（比如早點休息），再安排一些輕鬆的運動、散步或者讀《小王子》。我想知道怎樣在不影響工作的情況下，逐漸恢復精神，並且給家人留出更多相處的時間。',
}

// 실제 앱의 cold-cache 탐색으로 전송량과 본문 폰트를 함께 검증합니다.
const browser = await chromium.launch()
try {
  for (const [locale, region] of [
    ['zh-Hans', 'SC'],
    ['zh-Hant', 'TC'],
  ]) {
    const context = await browser.newContext()
    const page = await context.newPage()
    const response = await page.goto(
      `${process.env.FONT_TEST_URL ?? 'http://127.0.0.1:5135'}/${locale}`,
      {
        waitUntil: 'networkidle',
      },
    )
    assert.equal(response.status(), 200, `${locale}: 정상 첫 화면이어야 합니다`)
    await page.locator('main textarea').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const result = await page.evaluate(() => ({
      family: getComputedStyle(document.querySelector('main p')).fontFamily,
      fonts: performance
        .getEntriesByType('resource')
        .filter((entry) => /\.woff2(?:\?|$)/.test(entry.name))
        .map((entry) => ({
          url: entry.name,
          bytes: entry.encodedBodySize,
          transfer: entry.transferSize,
        })),
    }))
    const bytes = result.fonts.reduce((sum, font) => sum + font.bytes, 0)
    console.log(JSON.stringify({ locale, bytes, ...result }, null, 2))
    assert.ok(bytes > 0, `${locale}: 실제 폰트 응답 본문이 필요합니다`)
    const family = process.env.FONT_BASELINE ? 'Source Han Sans' : 'Debate Han'
    assert.ok(result.family.startsWith(`"${family} ${region}"`))
    assert.ok(result.fonts.some((font) => font.url.includes(region)))
    assert.ok(
      result.fonts.every(
        (font) => !font.url.includes(region === 'SC' ? 'TC' : 'SC'),
      ),
    )
    if (!process.env.FONT_BASELINE) {
      assert.ok(bytes > 0 && bytes < 1_000_000, `${locale}: ${bytes} bytes`)
      assert.equal(result.fonts.length, 1)
      assert.ok(result.fonts.every((font) => font.url.endsWith('-ui.woff2')))
      const session = await context.newCDPSession(page)
      await session.send('DOM.enable')
      await session.send('CSS.enable')
      const { root } = await session.send('DOM.getDocument')
      const { nodeId } = await session.send('DOM.querySelector', {
        nodeId: root.nodeId,
        selector: 'main p',
      })
      const { fonts } = await session.send('CSS.getPlatformFontsForNode', {
        nodeId,
      })
      assert.ok(
        fonts.some(
          (font) =>
            font.isCustomFont && font.familyName === `Debate Han ${region}`,
        ),
      )
      await page
        .locator('main p')
        .first()
        .evaluate((element, text) => {
          element.textContent = text
        }, paragraphs[locale])
      await page.evaluate(() => document.fonts.ready)
      const paragraphResult = await page.evaluate(() => {
        const fonts = performance
          .getEntriesByType('resource')
          .filter((entry) => /\.woff2(?:\?|$)/.test(entry.name))
          .map((entry) => ({
            url: entry.name,
            bytes: entry.encodedBodySize,
            transfer: entry.transferSize,
          }))
        return {
          fonts,
          bytes: fonts.reduce((sum, font) => sum + font.bytes, 0),
        }
      })
      const paragraphFonts = await session.send('CSS.getPlatformFontsForNode', {
        nodeId,
      })
      console.log(
        JSON.stringify({
          locale,
          paragraph: paragraphs[locale],
          paragraphResult,
          paragraphFonts: paragraphFonts.fonts,
        }),
      )
      assert.ok(paragraphResult.bytes > bytes, 'UI 밖 글꼴 요청이 필요합니다')
      assert.ok(paragraphFonts.fonts.length > 0)
      assert.ok(
        paragraphFonts.fonts.every(
          (font) =>
            font.isCustomFont && font.familyName === `Debate Han ${region}`,
        ),
        '본문 전체가 해당 지역의 웹폰트로 렌더되어야 합니다',
      )
      if (!process.env.FONT_PARAGRAPH_BASELINE) {
        assert.ok(
          paragraphResult.bytes < 4_000_000,
          `${locale}: 본문 포함 ${paragraphResult.bytes} bytes`,
        )
      }
      // UI에 없던 글자도 시스템 폰트나 반대 지역 자형으로 떨어지지 않습니다.
      await page
        .locator('main p')
        .first()
        .evaluate((element) => {
          element.textContent = '龘'
        })
      await page.evaluate(
        (family) => document.fonts.load(`16px "${family}"`, '龘'),
        `Debate Han ${region}`,
      )
      const extra = await session.send('CSS.getPlatformFontsForNode', {
        nodeId,
      })
      assert.ok(
        extra.fonts.some(
          (font) =>
            font.isCustomFont && font.familyName === `Debate Han ${region}`,
        ),
      )
      console.log(
        JSON.stringify({
          locale,
          renderedFonts: fonts,
          nonUiFonts: extra.fonts,
        }),
      )
    }
    await context.close()
  }
} finally {
  await browser.close()
}
