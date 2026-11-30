export type Mood = 'idle' | 'think' | 'write' | 'ask'
export type Sub = { id: string; mood: Mood }

declare module 'claude-code' {
  interface PluginState {
    'pixel-buddy': { main: Mood; subs: Sub[] }
  }
}
