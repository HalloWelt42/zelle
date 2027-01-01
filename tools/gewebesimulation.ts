import { ZIELE } from '../src/kern/gewebe/ziele.ts'
import { GEWEBESTRATEGEN, gewebeSpielen } from './gewebestrategen.ts'

const LAEUFE = Number(process.argv[2] ?? 30)
const mitte = (z: number[]): string => (z.length === 0 ? '-' : String(Math.round([...z].sort((a, b) => a - b)[Math.floor(z.length / 2)]!)))

/** Zweites Argument: nur die Spielweise mit dieser Nummer. So lassen sich alle gleichzeitig rechnen. */
const NUR = process.argv[3] === undefined ? null : Number(process.argv[3])

for (const st of GEWEBESTRATEGEN.filter((_, i) => NUR === null || i === NUR)) {
  const laeufe = Array.from({ length: LAEUFE }, (_, i) => gewebeSpielen(st, i * 7919 + 1))
  const anteil = (a: string | null): string => `${Math.round((100 * laeufe.filter((l) => l.ende.ausgang === a).length) / LAEUFE)} %`
  console.log(`\n${st.name}: überstanden ${anteil('ueberstanden')}, verloren ${anteil('verloren')}, Zellen am Ende ${mitte(laeufe.map((l) => l.ende.zellen.length))}, meiste Herde ${mitte(laeufe.map((l) => l.meisteHerde))}, Siege ${mitte(laeufe.map((l) => l.ende.gedaechtnis.virus + l.ende.gedaechtnis.bakterium))}`)
  console.log('  ' + ZIELE.map((z, i) => `${z.id} ${mitte(laeufe.flatMap((l) => l.zielzeiten[i] ?? []))}h/${laeufe.filter((l) => l.zielzeiten[i] !== undefined).length}`).join(', '))
}
