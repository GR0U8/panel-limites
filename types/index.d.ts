export type Limite = { kind: string; percentUsed: number; resetsAt?: string }

declare module 'claude-code' {
  interface PluginState {
    'panel-limites': { limites: Shaped<Limite[]>; ahora: number }
  }
}
