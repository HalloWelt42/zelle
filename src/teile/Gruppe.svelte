<script lang="ts">
  import type { Snippet } from 'svelte'
  /** Überschrift mit Stand rechts und darunter eine dichte Liste. */
  interface Props { name: string; stand?: string; children: Snippet }
  const { name, stand = '', children }: Props = $props()
</script>

<section>
  <div class="titel"><h2>{name}</h2><span class="zahl">{stand}</span></div>
  <div class="raster">{@render children()}</div>
</section>

<style>
  section { padding-bottom: 10px; }
  .titel { display: flex; justify-content: space-between; align-items: baseline; padding: 2px 2px 5px; }
  h2 { font-size: 1rem; }
  .titel span { color: var(--text-2); font-weight: 600; }
  .raster { display: grid; gap: 5px; }
</style>
