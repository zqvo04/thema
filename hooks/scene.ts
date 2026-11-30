import type { Mood, Sub } from '../types'

export const EXIT_MS = 300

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
.fx,.ink{fill:#a8a29e}.bub{fill:#3f3a36}.kb{fill:#44403c}.kt{fill:#78716c}.kk{fill:#a8a29e}.n{fill:#a8a29e;font:600 22px monospace}
@media (prefers-color-scheme: light){.ex{fill:#C81E1E}.fx,.ink{fill:#78716c}.bub{fill:#e7e5e4}.kb{fill:#d6d3d1}.kt{fill:#f5f5f4}.kk{fill:#78716c}.n{fill:#78716c}}
@media (max-width: 1799px){.c{display:none}}
@keyframes pop{0%{transform:translateY(-4px);opacity:0}100%{transform:none;opacity:1}}
@keyframes poof{0%{transform:none;opacity:1}100%{transform:scale(.4);opacity:0}}
.in{animation:pop .3s steps(3,end) both}
.out{animation:poof .3s steps(3,end) both;transform-box:fill-box;transform-origin:center}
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

export const MAX_MINIS = 3

// Bottom-right margin beside the prompt box, right of the chat column (placed from a 1920px window).
// A redraw mid-animation resumes it where it stands (negative delay) instead of replaying it.
function life(a: Sub, now: number): string {
  const [cls, since] = a.bye !== undefined ? ['out', a.bye] : ['in', a.born]
  const t = now - since
  return t < EXIT_MS ? ` class="${cls}" style="animation-delay:-${Math.max(0, t)}ms"` : ''
}

export function scene(main: Mood, subs: readonly Sub[], now = 0): string {
  const shown = subs.slice(0, MAX_MINIS)
  const rest = subs.length - shown.length
  const minis = shown.map((a, i) => sprite(a.mood, 1092 + i * 85, 762, 5, life(a, now))).join('')
  const more = rest > 0 ? `<text x="1340" y="800" class="n">+${rest}</text>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMaxYMax meet" shape-rendering="crispEdges">` +
    `<style>${CSS}</style><g class="c">${sprite(main, 1160, 658, 8)}${minis}${more}</g></svg>`
}
