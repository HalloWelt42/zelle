import { Box3, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { einzelstueck } from '../src/buehne/einzelstuecke.ts'
import { EINZELTEILE, einzelteile, type NahBegriff } from '../src/inhalt/einzelteile.ts'

describe('Einzelansicht', () => {
  for (const begriff of Object.keys(EINZELTEILE) as NahBegriff[]) {
    it(`${begriff}: jedes beschriebene Teil hat einen Ort auf dem Modell`, () => {
      const stueck = einzelstueck(begriff)
      expect(Object.keys(stueck.orte).sort()).toEqual(einzelteile(begriff).map(([k]) => k).sort())
      stueck.form.updateMatrixWorld(true)
      const huelle = new Box3().setFromObject(stueck.form).expandByScalar(0.05 * stueck.radius)
      for (const ort of Object.values(stueck.orte)) expect(huelle.containsPoint(ort)).toBe(true)
      expect(huelle.getSize(new Vector3()).length() / 2).toBeLessThan(stueck.radius * 1.6)
    })
  }
})
