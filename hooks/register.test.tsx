import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'pixel-buddy',
  component: 'Backdrop',
  surface: 'desktop',
  props: { scene: 'pixel-buddy', plugin: 'pixel-buddy', glass: { blur: 16, opacity: 0.6 } },
} as const
const DONE = { reason: 'answer', answer: '', durationMs: 1, isAborted: false } as const

// The engine beneath: a mutable agent list, answered as `$.agent.list()` reads it.
function world(on: Parameters<TestBody>[1]) {
  const clock = mock.clock(on)
  const running = new Set<string>()
  // Runs once inside the next list read, after its snapshot: a subagent starting mid-read.
  const race: { during?: () => Promise<unknown> } = {}
  on('agent.list', async () => {
    const value = [...running].map(id => ({ id, kind: 'local_agent', status: 'running' })) as never
    const during = race.during
    race.during = undefined
    await during?.()
    return { value }
  })
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  return { clock, running, race }
}

async function svg($: Parameters<TestBody>[0]) {
  const ui = await $.ui.mount(BACKDROP)
  const node = await ui.find({ type: 'Svg' })
  await ui.unmount()
  return String(node?.props.source)
}
const minis = (s: string) => s.match(/scale\(5\)" class="m-/g)?.length ?? 0

test('main mood follows the turn', async ($, on) => {
  world(on)
  on('tool.check', () => ({ decision: 'ask' }))
  expect(await svg($)).toContain('m-idle')
  await $.turn.start({ text: 'hi', turnId: 't1' })
  expect(await svg($)).toContain('m-think')
  await $.tool.check({ tool: 'Bash', input: {} })
  expect(await svg($)).toContain('m-ask')
  await $.turn.complete({ turnId: 't1', ...DONE })
  expect(await svg($)).toContain('m-idle')
})

test('any number of subagents shows one mini, which leaves after the grace', async ($, on) => {
  const { clock, running } = world(on)
  for (const id of ['a1', 'a2', 'a3']) {
    running.add(id)
    await $.turn.start({ text: '', turnId: id, agentId: id })
  }
  let s = await svg($)
  expect(minis(s)).toBe(1)
  expect(s).toContain('class="in"')

  running.delete('a1')
  await $.turn.complete({ turnId: 'a1', agentId: 'a1', ...DONE })
  await clock.advance(1000)
  expect(minis(await svg($))).toBe(1) // others still run: no exit

  running.clear()
  await $.turn.complete({ turnId: 'a2', agentId: 'a2', ...DONE })
  await clock.advance(500)
  s = await svg($)
  expect(minis(s)).toBe(1) // inside the 0.8s grace
  expect(s).not.toContain('class="out"')
  await clock.advance(400)
  expect(await svg($)).toContain('class="out"')
  await clock.advance(400)
  expect(minis(await svg($))).toBe(0)
})

test('a subagent starting within the grace keeps the mini without replaying its entry', async ($, on) => {
  const { clock, running } = world(on)
  running.add('a1')
  await $.turn.start({ text: '', turnId: 'a1', agentId: 'a1' })
  await clock.advance(1000)
  running.clear()
  await $.turn.complete({ turnId: 'a1', agentId: 'a1', ...DONE })
  await clock.advance(300)
  running.add('a2')
  await $.turn.start({ text: '', turnId: 'a2', agentId: 'a2' })
  await clock.advance(1000)
  const s = await svg($)
  expect(minis(s)).toBe(1)
  expect(s).not.toMatch(/class="(in|out)"/)
})

test('a mini left by a reload is cleared when no subagent runs', async ($, on) => {
  const { clock } = world(on)
  let seeded = false // the stale mini an earlier load stored, read once; later reads see real writes
  on('state.get', (_, e, next) => {
    if (seeded || e.key !== 'mini') return next(e)
    seeded = true
    return { value: { value: { mood: 'write', born: 0, since: 0 }, version: 1 } }
  })
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'x' } as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  expect(minis(await svg($))).toBe(0)
})

test('a subagent starting while the exit re-checks the list keeps the mini', async ($, on) => {
  const { clock, running, race } = world(on)
  running.add('a1')
  await $.turn.start({ text: '', turnId: 'a1', agentId: 'a1' })
  await clock.advance(1000)
  running.clear()
  await $.turn.complete({ turnId: 'a1', agentId: 'a1', ...DONE })
  race.during = async () => {
    running.add('a2')
    await $.turn.start({ text: '', turnId: 'a2', agentId: 'a2' })
  }
  await clock.advance(2000) // grace ends: the exit's list read misses a2
  const s = await svg($)
  expect(minis(s)).toBe(1)
  expect(s).not.toContain('class="out"')
})
