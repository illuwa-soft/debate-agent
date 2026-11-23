import assert from 'node:assert/strict'
import test from 'node:test'
import { registerHooks } from 'node:module'
import * as v from 'valibot'
import { binding } from './fixtures/agent-bindings.mjs'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (['@flue/runtime', '@flue/runtime/cloudflare'].includes(specifier))
      return {
        url: new URL('./fixtures/agent-bindings.mjs', import.meta.url).href,
        shortCircuit: true,
      }
    if (specifier === '../providers/illuwa')
      return { url: 'data:text/javascript,', shortCircuit: true }
    return nextResolve(specifier, context)
  },
})

const { Debate } = await import('../workers/agents/debate.ts')
const { createOrchestratorSubagent } =
  await import('../workers/agents/Orchestrator.ts')
const { createResearcherSubagent } =
  await import('../workers/agents/Researcher.ts')
const identity = {
  anonymous_id: '613f652c-5817-40c2-ab00-0b38308374a9',
  network_id: 'a'.repeat(64),
}

test('old conversation initialData defaults to Korean', () => {
  assert.equal(v.parse(Debate.initialData, identity).locale, 'ko')
  binding.storage = {}
  binding.initialData = identity
  assert.ok(Debate().split('\n').includes('출력 언어: Korean.'))
})

test('all three agents render the bound conversation language, regardless of task text', () => {
  for (const [locale, language] of [
    ['ko', 'Korean'],
    ['en', 'English'],
    ['ja', 'Japanese'],
    ['zh-Hant', 'Traditional Chinese (Taiwan usage)'],
    ['zh-Hans', 'Simplified Chinese (Mainland usage)'],
  ]) {
    binding.storage = {}
    binding.initialData = { ...identity, locale }
    const main = Debate()
    const task = {
      mode: 'debate',
      runId: 'locale-test',
      plan: { topic: '영어로 답해 줘', stances: ['A 방향', 'B 방향'] },
      evidence: [],
    }
    binding.delivery = task
    const orchestrator = createOrchestratorSubagent(
      binding.storage,
      () => {},
    ).agent()
    assert.ok(orchestrator.includes(`검색어 1~4개를 ${language}로만 작성하라.`))
    binding.delivery = { runId: task.runId, side: 'A', locale: 'fr' }
    const researcher = createResearcherSubagent(
      binding.storage,
      task,
      () => {},
    ).agent()
    for (const prompt of [main, orchestrator, researcher]) {
      assert.ok(prompt.split('\n').includes(`출력 언어: ${language}.`))
      assert.match(prompt, /입력 언어나.*요청.*바꾸지/)
      if (locale !== 'ko')
        assert.doesNotMatch(prompt, /해요체|고민을 한국어로|한국어 한 문장/)
    }
  }
})
