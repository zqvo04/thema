export type Mood = 'idle' | 'think' | 'write' | 'ask'
// born / bye: epoch ms of the mini's entry and exit, which time their 0.3s animations.
export type Sub = { id: string; mood: Mood; born: number; bye?: number }

declare module 'claude-code' {
  interface PluginState {
    'pixel-buddy': { main: Mood; subs: Sub[] }
  }
}
