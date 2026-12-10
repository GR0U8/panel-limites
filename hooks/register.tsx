import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Limite } from '../types'

const PANE = 'panel-limites'
const TITULO = 'Límites de Claude'
const limites = atom({ plugin: 'panel-limites', key: 'limites' } as const, [], {
  shape: 'limites-1',
})
// Hora actual, refrescada cada minuto para que la cuenta atrás avance sola.
const ahora = atom({ plugin: 'panel-limites', key: 'ahora' } as const, 0)

type Estilo = { nombre: string; corto: string; color: string; fondo: string; icono: string }
const ESTILOS: Record<string, Estilo> = {
  five_hour: { nombre: 'Límite de 5 horas', corto: '5 h', color: '#FF6A1F', fondo: '#FF6A1F33', icono: '⏳' },
  seven_day: { nombre: 'Límite semanal', corto: 'Semana', color: '#1FB6F5', fondo: '#1FB6F533', icono: '📅' },
}
const OTRO: Estilo = { nombre: 'Límite', corto: 'Límite', color: '#FFC21A', fondo: '#FFC21A33', icono: '⚡' }
const ORDEN = ['five_hour', 'seven_day']

function quedaPara(resetsAt: string | undefined, now: number): string {
  if (!resetsAt) return 'sin hora de reinicio'
  const ms = Date.parse(resetsAt) - now
  if (!Number.isFinite(ms)) return 'sin hora de reinicio'
  if (ms <= 0) return 'se reinicia ya'
  const min = Math.floor(ms / 60000)
  const d = Math.floor(min / 1440)
  const h = Math.floor((min % 1440) / 60)
  const m = min % 60
  return `se reinicia en ${d > 0 ? `${d} d ${h} h` : h > 0 ? `${h} h ${m} min` : `${m} min`}`
}

function libre(l: Limite): number {
  return Math.max(0, Math.min(100, Math.round((100 - l.percentUsed) * 10) / 10))
}

// Anillos concéntricos: el exterior es el primer límite; cada arco se llena con lo que queda.
function anillos(lista: Limite[]): string {
  const size = 160
  const c = size / 2
  const grosor = 18
  const hueco = 5
  const arcos = lista
    .map((l, i) => {
      const est = ESTILOS[l.kind] ?? OTRO
      const r = c - grosor / 2 - 2 - i * (grosor + hueco)
      if (r <= grosor / 2) return ''
      const largo = 2 * Math.PI * r
      const lleno = (libre(l) / 100) * largo
      return (
        `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${est.fondo}" stroke-width="${grosor}"/>` +
        (lleno > 0
          ? `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${est.color}" stroke-width="${grosor}" ` +
            `stroke-linecap="round" stroke-dasharray="${lleno.toFixed(2)} ${largo.toFixed(2)}" ` +
            `transform="rotate(-90 ${c} ${c})"/>`
          : '')
      )
    })
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${arcos}</svg>`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'limites',
      description: 'Muestra el panel con tus límites de 5 horas y semanal',
    })
    await update($, ahora, () => Date.now())
    try {
      const u = await $.session.usage()
      if (u.rateLimits.length > 0) await update($, limites, () => u.rateLimits.map(r => ({ ...r })))
    } catch {
      // Sin datos todavía: llegarán con la primera respuesta.
    }
    $.clock.every(60_000, () => void update($, ahora, () => Date.now()))
    void $.ui.open({ id: PANE, title: TITULO })

    return next(e)
  })

  on('command.run', { command: 'limites' }, async $ => {
    await $.ui.open({ id: PANE, title: TITULO })
    return { text: 'Panel de límites abierto.' }
  })

  on('session.measure', async ($, e, next) => {
    if (e.rateLimits.length > 0) {
      const nuevos: Limite[] = e.rateLimits.map(r => ({ ...r }))
      await update($, limites, () => nuevos)
      await update($, ahora, () => Date.now())
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const { Box, Text } = ui
    const lista = await read($, limites)
    const now = (await read($, ahora)) || Date.now()
    const rango = (k: string) => (ORDEN.indexOf(k) < 0 ? 99 : ORDEN.indexOf(k))
    const visibles = [...lista].sort((a, b) => rango(a.kind) - rango(b.kind))

    if (visibles.length === 0) {
      return (
        <Box flexDirection="column" padding={1}>
          <Text dimColor>Aún no hay datos de uso.</Text>
          <Text dimColor>Se mostrarán tras la próxima respuesta de Claude.</Text>
        </Box>
      )
    }

    const leyenda = (
      <Box flexDirection="column" gap={1} flexShrink={1}>
        {visibles.map(l => {
          const est = ESTILOS[l.kind] ?? OTRO
          return (
            <Box key={l.kind} flexDirection="column">
              <Box flexDirection="row" gap={1} alignItems="center">
                <Text>{est.icono}</Text>
                <Text size="title" weight="bold" color={est.color} tabular>{`${libre(l)} %`}</Text>
                <Text dimColor>{`libre · ${est.corto}`}</Text>
              </Box>
              <Text dimColor size="footnote">{quedaPara(l.resetsAt, now)}</Text>
            </Box>
          )
        })}
      </Box>
    )

    const alt = visibles
      .map(l => `${(ESTILOS[l.kind] ?? OTRO).nombre}: ${libre(l)} % libre`)
      .join('; ')

    if ('Svg' in ui) {
      const Svg = ui.Svg
      return (
        <Box flexDirection="row" flexWrap="wrap" alignItems="center" gap={3} padding={2}>
          <Svg source={anillos(visibles)} alt={alt} width={160} height={160} />
          {leyenda}
        </Box>
      )
    }

    return (
      <Box flexDirection="column" padding={1}>
        {leyenda}
      </Box>
    )
  })
}
