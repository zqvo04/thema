import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Mood, Sub } from '../types'
import { EXIT_MS, scene } from './scene'

const main = atom({ plugin: 'pixel-buddy', key: 'main' } as const, 'idle' as Mood)
const subs = atom({ plugin: 'pixel-buddy', key: 'subs' } as const, [] as Sub[])

// Last mood written per loop ('' = main): skips state writes, and so redraws, while the mood holds.
const last = new Map<string, Mood>()

async function set($: EngineInterface, agentId: string | undefined, mood: Mood) {
  const key = agentId ?? ''
  if (last.get(key) === mood) return
  last.set(key, mood)
  if (agentId === undefined) return update($, main, () => mood)
  const now = await $.clock.now()
  return update($, subs, list =>
    list.some(a => a.id === agentId)
      ? list.map(a => (a.id === agentId ? { ...a, mood } : a))
      : [...list, { id: agentId, mood, born: now }])
}

// Plays the exit, then removes the mini once it has run (turn.complete and agent.report both call this).
async function drop($: EngineInterface, agentId: string) {
  if (!last.delete(agentId)) return
  const now = await $.clock.now()
  await update($, subs, list => list.map(a => (a.id === agentId ? { ...a, bye: now } : a)))
  $.clock.after(EXIT_MS, () => void update($, subs, list => list.filter(a => a.id !== agentId)))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.theme.set({ backdrop: { scene: 'pixel-buddy' } })
    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    await set($, e.agentId, 'think')
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    await set($, e.agentId, 'think')
    const it = next(e)[Symbol.asyncIterator]()
    for (let r = await it.next(); ; r = await it.next()) {
      if (r.done) {
        await set($, e.agentId, 'think') // between steps a tool runs
        return r.value
      }
      const k = r.value.kind
      if (k === 'text' || k === 'tool' || k === 'input') await set($, e.agentId, 'write')
      else if (k === 'thinking') await set($, e.agentId, 'think')
      yield r.value
    }
  })

  on('tool.check', async ($, e, next) => {
    const verdict = await next(e)
    if (verdict.decision === 'ask') await set($, e.agentId, 'ask')
    return verdict
  }).catch(($, e, next) => (next.called ? undefined : next(e))) // never change a verdict

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) await set($, undefined, 'idle')
    else await drop($, e.agentId) // a subagent's run is one turn
    return next(e)
  })

  on('agent.report', async ($, e, next) => {
    await drop($, e.agentId)
    return next(e)
  }).catch(($, e, next) => (next.called ? undefined : next(e)))

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || e.props.plugin !== 'pixel-buddy') return next(e)
    const { Svg } = $.ui.resolve(e)
    const svg = scene(await read($, main), await read($, subs), await $.clock.now())
    return <Svg source={svg} alt="Pixel mascot showing Claude's work state" />
  })
}
