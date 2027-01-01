<script lang="ts">
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { ZIEL_TEXT } from '../inhalt/gewebetexte.ts'
  import { LEXIKON } from '../inhalt/lexikon.ts'
  import type { Gewebestand } from '../kern/gewebe/typen.ts'
  import { ZIELE } from '../kern/gewebe/ziele.ts'

  interface Props { gewebe: Gewebestand }
  const { gewebe }: Props = $props()
  const regel = $derived(ZIELE[gewebe.ziel])
  const text = $derived(regel ? ZIEL_TEXT[regel.id] : { titel: 'Alle Ziele erreicht', hinweis: 'Halte dein Gewebe weiter gesund.', begriff: 'organ' as const })
  const stand = $derived(regel && regel.soll > 1 ? `${Math.min(regel.soll, regel.stand(gewebe))}/${regel.soll}` : '')
</script>

<button class="aufgabe" data-fuehrung="aufgabe" onclick={() => spiel.handeln({ art: 'seite', seite: 'ziele' })}>
  <span class="farbsymbol" style:--f={LEXIKON[text.begriff].farbe}><i class="fa-solid {LEXIKON[text.begriff].symbol}"></i></span>
  <span class="text"><span class="titel">{text.titel}</span><span class="hinweis">{text.hinweis}</span></span>
  <span class="stufe zahl">{stand}</span>
</button>

<style>
  .aufgabe { display: flex; gap: 10px; align-items: center; width: 100%; text-align: left; padding: 7px 10px 7px 7px; min-height: 5.4rem; }
  .farbsymbol { width: 38px; font-size: 27px; }
  .stufe { margin-left: auto; align-self: start; color: var(--text-2); font-weight: 600; }
  .text { display: flex; flex-direction: column; line-height: 1.25; min-width: 0; }
  .titel { font-weight: 700; }
  .hinweis { color: var(--text-2); font-size: 0.92rem; }
  @media (max-width: 760px), (max-height: 480px) { .aufgabe { min-height: 44px; } .hinweis { display: none; } .farbsymbol { width: 30px; font-size: 21px; } }
</style>
