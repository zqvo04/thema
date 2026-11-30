import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'pixel-buddy',
  component: 'Backdrop',
  surface: 'desktop',
  props: { scene: 'pixel-buddy', plugin: 'pixel-buddy', glass: { blur: 16, opacity: 0.6 } },
} as const

test('main mood and subagent minis follow the turns', async ($, on) => {
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('tool.check', () => ({ decision: 'ask' }))

  const svg = async () => {
    const ui = await $.ui.mount(BACKDROP)
    const node = await ui.find({ type: 'Svg' })
    await ui.unmount()
    return String(node?.props.source)
  }

  expect(await svg()).toContain('m-idle')
  await $.turn.start({ text: 'hi', turnId: 't1' })
  expect(await svg()).toContain('m-think')
  await $.tool.check({ tool: 'Bash', input: {} })
  expect(await svg()).toContain('m-ask')

  for (const id of ['a1', 'a2', 'a3', 'a4', 'a5']) await $.turn.start({ text: '', turnId: id, agentId: id })
  const five = await svg()
  expect(five.match(/scale\(5\)/g)?.length).toBe(3)
  expect(five).toContain('+2')

  await $.turn.complete({ turnId: 'a1', agentId: 'a1', reason: 'answer', answer: '', durationMs: 1, isAborted: false })
  expect(await svg()).toContain('+1')
  await $.turn.complete({ turnId: 't1', reason: 'answer', answer: '', durationMs: 1, isAborted: false })
  expect(await svg()).toContain('m-idle')
})
