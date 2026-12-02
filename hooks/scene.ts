import type { Mini, Mood } from '../types'

export const EXIT_MS = 400

// Sprite grid: 12 x 9 cells. Body x1..10 y0..5, arms x0/x11, legs y6..7.
const r = (x: number, y: number, w: number, h: number, c: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${c}"/>`

// Frames that start hidden: a still (reduced-motion) scene shows only the first frame.
const f = (cls: string, body: string, hidden = false) =>
  `<g class="${cls}"${hidden ? ' opacity="0"' : ''}>${body}</g>`

// Keyboard in half cells: casing, lit top edge, two staggered key rows, space bar.
const KEYBOARD = r(-1.5, 6.5, 15, 3.5, 'kb') + r(-1.5, 6.5, 15, 0.5, 'kt') +
  [0, 1].map(row => Array.from({ length: 9 }, (_, i) =>
    r(-1 + row * 0.5 + i * 1.5, 7.5 + row, 1, 0.5, 'kk')).join('')).join('') +
  r(-1, 9.5, 2, 0.5, 'kk') + r(1.5, 9.5, 9, 0.5, 'kk') + r(11, 9.5, 2, 0.5, 'kk')

function face(m: Mood): string {
  switch (m) {
    case 'idle': // closed sleepy eyes
      return f('open', r(3, 1, 1, 2, 'k') + r(8, 1, 1, 2, 'k')) + f('shut', r(3, 2, 2, 1, 'k') + r(7, 2, 2, 1, 'k'), true)
    case 'think': // open eyes that glance around
      return `<g class="look">${r(3, 1, 1, 2, 'k')}${r(8, 1, 1, 2, 'k')}</g>`
    case 'write': // eyes down, pursed mouth
      return r(3, 3, 1, 1, 'k') + r(8, 3, 1, 1, 'k') + r(6, 4, 1, 1, 'k')
    case 'ask': // wide eyes, open mouth
      return f('big', r(3, 1, 2, 2, 'k') + r(7, 1, 2, 2, 'k')) + f('small', r(3, 1, 1, 1, 'k') + r(8, 1, 1, 1, 'k'), true) + r(5, 4, 2, 1, 'k')
  }
}

function extra(m: Mood): string {
  switch (m) {
    case 'idle':
      return ''
    case 'think':
      return r(7, -6, 9, 4, 'bub') + r(8, -2, 1, 1, 'bub') +
        r(9, -5, 1, 1, 'ink d1') + r(11, -5, 1, 1, 'ink d2') + r(13, -5, 1, 1, 'ink d3')
    case 'write':
      return KEYBOARD
    case 'ask':
      return `<g class="bang">${r(13, -3, 1, 3, 'ex')}${r(13, 1, 1, 1, 'ex')}</g>`
  }
}

export function sprite(m: Mood, x: number, y: number, s: number, anim = ''): string {
  const legs = r(2, 6, 1, 2, 'b') + r(4, 6, 1, 2, 'b') + r(7, 6, 1, 2, 'b') + r(9, 6, 1, 2, 'b')
  const arms = `<g class="al">${r(0, 2, 1, 2, 'b')}</g><g class="ar">${r(11, 2, 1, 2, 'b')}</g>`
  return `<g transform="translate(${x},${y}) scale(${s})" class="m-${m}">` +
    `<g${anim}><g class="body">${legs}${r(1, 0, 10, 6, 'b')}${arms}${face(m)}</g>${extra(m)}</g></g>`
}

const CSS = `
.b{fill:#D97757}.k{fill:#1c1917}.ex{fill:#F2B544}
.fx,.ink{fill:#a8a29e}.bub{fill:#3f3a36}.kb{fill:#44403c}.kt{fill:#78716c}.kk{fill:#a8a29e}
@media (prefers-color-scheme: light){.ex{fill:#C81E1E}.fx,.ink{fill:#78716c}.bub{fill:#e7e5e4}.kb{fill:#d6d3d1}.kt{fill:#f5f5f4}.kk{fill:#78716c}}
@media (max-width: 1799px){.c{display:none}}
@keyframes emerge{0%{transform:translate(0,-18px) scale(.4)}25%{transform:translate(0,-8px) scale(.7)}50%{transform:translate(0,1px)}75%,100%{transform:none}}
@keyframes retract{0%{transform:none}25%{transform:translate(0,1px)}50%{transform:translate(0,-8px) scale(.7)}75%,100%{transform:translate(0,-18px) scale(.4);opacity:0}}
@keyframes squash{0%{transform:translateY(1px)}25%{transform:none}}
@keyframes gulp{0%{transform:none}75%{transform:translateY(1px)}100%{transform:none}}
@keyframes near{0%{opacity:0}25%{opacity:1}50%{opacity:0}}
@keyframes far{0%{opacity:0}50%{opacity:1}75%{opacity:0}}
.in{animation:emerge .4s steps(1,end) both;transform-origin:6px 4px}
.out{animation:retract .4s steps(1,end) both;transform-origin:6px 4px}
.squash{animation:squash .4s steps(1,end) both}.gulp{animation:gulp .4s steps(1,end) both}
.in-near{animation:near .4s steps(1,end) both}.in-far{animation:far .4s steps(1,end) both}
.out-near{animation:far .4s steps(1,end) both}.out-far{animation:near .4s steps(1,end) both}
@keyframes bob{0%{transform:translateY(0)}50%{transform:translateY(1px)}}
@keyframes open{0%{opacity:1}86%{opacity:0}90%{opacity:1}93%{opacity:0}97%{opacity:1}}
@keyframes shut{0%{opacity:0}86%{opacity:1}90%{opacity:0}93%{opacity:1}97%{opacity:0}}
@keyframes on2{0%{opacity:1}50%{opacity:0}}
@keyframes off2{0%{opacity:0}50%{opacity:1}}
@keyframes look{0%{transform:translateX(0)}35%{transform:translateX(-1px)}70%{transform:translateX(1px)}}
@keyframes dot1{0%{opacity:0}25%{opacity:1}}
@keyframes dot2{0%{opacity:0}50%{opacity:1}}
@keyframes dot3{0%{opacity:0}75%{opacity:1}}
@keyframes tap{0%{transform:translateY(-1px)}50%{transform:translateY(1px)}}
@keyframes hop{0%{transform:translateY(0)}50%{transform:translateY(-1px)}}
@keyframes blink{0%{opacity:1}50%{opacity:.55}}
.open{animation:open 4.5s steps(1,end) infinite}.shut{animation:shut 4.5s steps(1,end) infinite}
.big{animation:on2 .9s steps(1,end) infinite}.small{animation:off2 .9s steps(1,end) infinite}
.m-think .body{animation:bob 1.6s steps(1,end) infinite}
.look{animation:look 2.8s steps(1,end) infinite}
.d1{animation:dot1 2.4s steps(1,end) infinite}.d2{animation:dot2 2.4s steps(1,end) infinite}.d3{animation:dot3 2.4s steps(1,end) infinite}
.m-write .body{animation:bob .5s steps(1,end) infinite}
.m-write .al{animation:tap .5s steps(1,end) infinite}.m-write .ar{animation:tap .5s steps(1,end) infinite;animation-delay:-.25s}
.m-ask .body{animation:hop 1s steps(1,end) infinite}
.bang{animation:blink 1.2s steps(1,end) infinite}
`

// Bottom-right margin beside the prompt box, right of the chat column (placed from a 1920px window).
// Entry or exit in progress, and how far in. A redraw mid-animation resumes it there
// (negative delay) instead of replaying it.
function phase(m: Mini, now: number): { k: 'in' | 'out'; d: number } | undefined {
  const [k, since] = m.bye !== undefined ? ['out', m.bye] as const : ['in', m.born] as const
  const t = now - since
  return t < EXIT_MS ? { k, d: Math.max(0, t) } : undefined
}
const play = (cls: string, d: number, hidden = false) =>
  ` class="${cls}" style="animation-delay:-${d}ms"${hidden ? ' opacity="0"' : ''}`

// Pixel bits flung from the main's feet, in mini cells (the main's bottom edge is y -8).
function sparks(p: { k: string; d: number }): string {
  return `<g transform="translate(1178,762) scale(5)">` +
    `<g${play(`${p.k}-near`, p.d, true)}>${r(1, -8, 1, 1, 'b')}${r(10, -8, 1, 1, 'b')}</g>` +
    `<g${play(`${p.k}-far`, p.d, true)}>${r(-1, -6, 1, 1, 'b')}${r(12, -6, 1, 1, 'b')}</g></g>`
}

// The mini sits centred under the main character (main: x 1160..1256, y 658..730).
export function scene(main: Mood, mini: Mini | null, now = 0): string {
  const p = mini === null ? undefined : phase(mini, now)
  const sub = mini === null ? '' : sprite(mini.mood, 1178, 762, 5, p ? play(p.k, p.d) : '')
  const bounce = p ? play(p.k === 'in' ? 'squash' : 'gulp', p.d) : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMaxYMax meet" shape-rendering="crispEdges">` +
    // the mini is drawn first so it slides out from behind the main's body
    `<style>${CSS}</style><g class="c">${sub}${p ? sparks(p) : ''}${sprite(main, 1160, 658, 8, bounce)}</g></svg>`
}
