import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/** Richtet Leinwand, Umgebungslicht und Schatten ein, gleich für Zelle und Einzelansicht. */
export function malerEinrichten(leinwand: HTMLCanvasElement, szene: THREE.Scene, umgebung: number): THREE.WebGLRenderer {
  const maler = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true })
  maler.toneMapping = THREE.NeutralToneMapping
  maler.toneMappingExposure = 1.05
  maler.shadowMap.enabled = true
  maler.shadowMap.type = THREE.PCFShadowMap
  const pmrem = new THREE.PMREMGenerator(maler)
  szene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  szene.environmentIntensity = umgebung
  pmrem.dispose()
  return maler
}
