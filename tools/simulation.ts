import { STUNDE } from '../src/kern/werte.ts'
import { STRATEGEN, spielen } from './strategen.ts'

const LAEUFE = Number(process.argv[2] ?? 100)

const mitte = (zahlen: number[]): number => zahlen.sort((a, b) => a - b)[Math.floor(zahlen.length / 2)] ?? NaN

for (const stratege of STRATEGEN) {
  const ende = Array.from({ length: LAEUFE }, (_, i) => spielen(stratege, i * 7919 + 1))
  const anteil = (a: string | null): string => `${Math.round((100 * ende.filter((s) => s.ausgang === a).length) / LAEUFE)} %`.padStart(5)
  const geteilt = ende.filter((s) => s.ausgang === 'geteilt')
  const nachbarn = ende.reduce((n, s) => n + s.nachbarn.filter((x) => x !== 'infiziert').length, 0) / LAEUFE
  console.log(
    stratege.name.padEnd(28),
    'geteilt', anteil('geteilt'), '| Apoptose', anteil('apoptose'), '| Nekrose', anteil('nekrose'), '| offen', anteil(null),
    '| Stunden', String(Math.round((10 * mitte(geteilt.map((s) => s.stand))) / STUNDE) / 10).padStart(5),
    '| Ende sonst', String(Math.round((10 * mitte(ende.filter((s) => s.ausgang && s.ausgang !== 'geteilt').map((s) => s.stand))) / STUNDE) / 10).padStart(5),
    '| gesunde Nachbarn', nachbarn.toFixed(1),
  )
}
