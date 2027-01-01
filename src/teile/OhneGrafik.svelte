<script lang="ts">
  /** Steht statt einer leeren Seite da, wenn der Browser keine räumliche Grafik kann. */
  const gruende = [
    'Dieser Browser zeigt gerade keine 3D-Grafik an, deshalb kann das Spiel nicht starten.',
    'Öffne die Seite in einem aktuellen Browser oder schalte in den Einstellungen die Hardwarebeschleunigung (WebGL) ein.',
  ]
</script>

<main>
  <h1>Zelle</h1>
  {#each gruende as g (g)}<p>{g}</p>{/each}
</main>

<style>
  main { height: 100%; display: grid; gap: 12px; align-content: center; width: min(28rem, 100%); margin: 0 auto; padding: 20px; text-align: center; }
  h1 { font-size: 2.6rem; }
</style>
