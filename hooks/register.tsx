import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { Mini, Mood } from '../types'
import { EXIT_MS, scene } from './scene'

const main = atom({ plugin: 'pixel-buddy', key: 'main' } as const, 'idle' as Mood)
const mini = atom({ plugin: 'pixel-buddy', key: 'mini' } as const, null as Mini | null)

const EXIT_GRACE_MS = 800 // back-to-back subagents keep the mini instead of poof-and-pop
const HOLD_MS = 600 // a mood shows at least this long before the next one
const LIVE = new Set(['pending', 'running', 'waiting'])

// Module state starts over on a reload; every timer here only ever re-checks the engine.
let lastMain: Mood | undefined
let exitTimer: Timer | undefined
let holdTimer: Timer | undefined
let want: Mini['mood'] = 'write'
let activity = 0 // bumped on every subagent event: proof one is running, newer than any list read

async function setMain($: EngineInterface, mood: Mood) {
  if (lastMain === mood) return
  lastMain = mood
  await update($, main, () => mood)
}

// Whether a subagent runs, by the engine's own list rather than events this plugin may have missed.
async function anyRunning($: EngineInterface, ending?: string) {
  const list = await $.agent.list()
  return list.some(a => a.kind === 'local_agent' && a.id !== ending && LIVE.has(a.status))
}

async function sync($: EngineInterface, opts: { starting?: boolean; ending?: string } = {}) {
  if (opts.starting === true) activity++
  if (opts.starting === true || (await anyRunning($, opts.ending))) {
    exitTimer?.cancel()
    exitTimer = undefined
    const cur = await read($, mini)
    if (cur !== null && cur.bye === undefined) return
    const now = await $.clock.now()
    want = 'write'
    await update($, mini, () => ({ mood: 'write', born: now, since: now }))
    return
  }
  exitTimer ??= $.clock.after(EXIT_GRACE_MS, () => void leave($))
}

async function leave($: EngineInterface) {
  exitTimer = undefined
  const seen = activity
  if (await anyRunning($)) return
  const cur = await read($, mini)
  const now = await $.clock.now()
  // a subagent that started while the list was read may not be on it yet
  if (cur === null || cur.bye !== undefined || activity !== seen) return
  holdTimer?.cancel()
  await update($, mini, m => (m === null ? m : { ...m, bye: now }))
  $.clock.after(EXIT_MS, () => void update($, mini, m => (m?.bye !== undefined ? null : m)))
}

async function setMini($: EngineInterface, mood: Mini['mood']): Promise<void> {
  want = mood
  activity++
  const cur = await read($, mini)
  if (cur === null || cur.bye !== undefined) {
    // a subagent is plainly running, so a missing or leaving mini comes back
    await sync($, { starting: true })
    if (mood !== 'write') await setMini($, mood)
    return
  }
  if (cur.mood === mood) return
  const now = await $.clock.now()
  holdTimer?.cancel()
  const wait = cur.since + HOLD_MS - now
  if (wait > 0) {
    holdTimer = $.clock.after(wait, () => void setMini($, want))
    return
  }
  holdTimer = undefined
  await update($, mini, m => (m === null ? m : { ...m, mood, since: now }))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.theme.set({ backdrop: { scene: 'pixel-buddy' } })
    await sync($) // clears a mini a reload or resume left behind
    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) await setMain($, 'think')
    else {
      await sync($, { starting: true })
      await setMini($, 'write')
    }
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    if (e.agentId !== undefined) {
      await setMini($, 'write') // a new step means any approval was answered
      return yield* next(e)
    }
    await setMain($, 'think')
    const it = next(e)[Symbol.asyncIterator]()
    for (let r = await it.next(); ; r = await it.next()) {
      if (r.done) {
        await setMain($, 'think') // between steps a tool runs
        return r.value
      }
      const k = r.value.kind
      if (k === 'text' || k === 'tool' || k === 'input') await setMain($, 'write')
      else if (k === 'thinking') await setMain($, 'think')
      yield r.value
    }
  })

  on('tool.check', async ($, e, next) => {
    const verdict = await next(e)
    if (verdict.decision === 'ask') {
      if (e.agentId === undefined) await setMain($, 'ask')
      else await setMini($, 'ask')
    }
    return verdict
  }).catch(($, e, next) => (next.called ? undefined : next(e))) // never change a verdict

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      await setMain($, 'idle')
      await sync($)
    } else await sync($, { ending: e.agentId })
    return next(e)
  })

  on('agent.report', async ($, e, next) => {
    await sync($, { ending: e.agentId })
    return next(e)
  }).catch(($, e, next) => (next.called ? undefined : next(e)))

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || e.props.plugin !== 'pixel-buddy') return next(e)
    const { Svg } = $.ui.resolve(e)
    const svg = scene(await read($, main), await read($, mini), await $.clock.now())
    return <Svg source={svg} alt="Pixel mascot showing Claude's work state" />
  })
}
