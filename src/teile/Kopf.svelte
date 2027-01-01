<script lang="ts">
  import { TEMPI, spiel, type Tempo } from '../ansicht/spiel.svelte.ts'
  import { GROSSE_WELLE_DAUER } from '../kern/gewebe/erreger.ts'
  import { warnung } from '../kern/gewebe/lage.ts'
  import { STUNDE } from '../kern/werte.ts'

  const TASTE: Record<Tempo, { symbol: string; name: string }> = {
    0: { symbol: 'fa-pause', name: 'Pause' },
    1: { symbol: 'fa-play', name: 'Normal' },
    3: { symbol: 'fa-forward', name: 'Dreifach' },
    10: { symbol: 'fa-forward-fast', name: 'Zehnfach' },
  }
  const zeit = $derived.by(() => {
    const stunden = Math.floor(spiel.zeit / STUNDE)
    const minuten = Math.floor((spiel.zeit % STUNDE) / 60)
    return spiel.gewebe ? `Tag ${Math.floor(stunden / 24) + 1}, ${stunden % 24}:${String(minuten).padStart(2, '0')}` : `${stunden}:${String(minuten).padStart(2, '0')} h`
  })
  const bis = (wann: number): string => `${Math.max(0, Math.ceil((wann - spiel.zeit) / STUNDE))} h`
  const welle = $derived.by(() => {
    const g = spiel.gewebe
    if (!g || g.grosseWelle === 0 || g.ausgang) return null
    if (g.grosseWelleDa) return { text: 'Große Welle, noch', kurz: 'noch', zeit: bis(g.grosseWelle + GROSSE_WELLE_DAUER), gefahr: true }
    const gemeldet = warnung(g, spiel.lage!)
    if (gemeldet) return { text: 'Erreger in', kurz: 'in', zeit: bis(gemeldet), gefahr: true }
    return { text: 'Große Welle in', kurz: 'in', zeit: bis(g.grosseWelle), gefahr: false }
  })
  const gesperrt = $derived(spiel.lehre !== null || spiel.angehalten || spiel.gewebe?.ausgang === 'verloren')
</script>

<header>
  <img src="{import.meta.env.BASE_URL}favicon.svg" alt="" width="34" height="34" />
  <h1>Zelle</h1>
  <span class="zeit zahl" title="Spielzeit">{zeit}</span>
  {#if spiel.gezeigt('tempo')}
    <div class="tempo" role="group" aria-label="Tempo" data-fuehrung="tempo">
      {#each TEMPI as t (t)}
        {const an = $derived(!spiel.lehre && !spiel.angehalten && spiel.tempo === t)}
        <button class={{ an }} disabled={gesperrt} aria-pressed={an} aria-label={TASTE[t].name} title={TASTE[t].name} onclick={() => (spiel.tempo = t)}>
          <i class="fa-solid {TASTE[t].symbol}"></i>
        </button>
      {/each}
    </div>
  {/if}
  {#if welle && spiel.gezeigt('welle')}
    <span class={['welle zahl', { gefahr: welle.gefahr }]} data-fuehrung="welle"><i class="fa-solid fa-viruses"></i><span class="lang">{welle.text}</span><span class="kurz">{welle.kurz}</span> {welle.zeit}</span>
  {/if}
</header>

<style>
  header { display: flex; align-items: center; gap: 10px; padding: calc(6px + env(safe-area-inset-top)) 10px 6px; background: var(--flaeche); min-height: 56px; }
  h1 { font-size: 1.25rem; font-weight: 700; }
  .zeit { font-weight: 600; min-width: 6.4em; white-space: nowrap; }
  .tempo { display: flex; gap: 4px; }
  .tempo button { width: 44px; padding: 0; }
  .tempo button.an { background: var(--akzent); color: var(--auf-akzent); }
  .tempo button:disabled { opacity: 0.45; }
  .welle { white-space: nowrap; font-weight: 600; color: var(--text-2); }
  .welle i { margin-right: 7px; }
  .welle.gefahr { color: var(--gefahr); }
  .kurz { display: none; }
  img { display: block; }
  @media (max-height: 480px) and (orientation: landscape) { h1, img { display: none; } }
  @media (min-width: 1181px) and (max-width: 1420px) { h1, .lang { display: none; } .kurz { display: inline; } }
  @media (max-width: 560px), (max-height: 480px) { header { gap: 6px; padding-inline: 6px; } h1, img, .lang { display: none; } .kurz { display: inline; } .zeit { min-width: 5.9em; } .welle { margin-left: auto; } .tempo button { width: 40px; } .welle i { margin-right: 4px; } }
</style>
