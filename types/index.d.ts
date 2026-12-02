export type Mood = 'idle' | 'think' | 'write' | 'ask'
// The one mini that stands for every running subagent. born / bye / since: epoch ms
// timing its 0.3s entry and exit and its 0.6s mood hold.
export type Mini = { mood: 'write' | 'ask'; born: number; since: number; bye?: number }

declare module 'claude-code' {
  interface PluginState {
    'pixel-buddy': { main: Mood; mini: Mini | null }
  }
}
