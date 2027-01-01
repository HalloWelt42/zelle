import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-700.css'
import '@fortawesome/fontawesome-free/css/fontawesome.min.css'
import '@fortawesome/fontawesome-free/css/solid.min.css'
import './stil.css'
import { mount } from 'svelte'
import App from './App.svelte'
import OhneGrafik from './teile/OhneGrafik.svelte'
import { spiel } from './ansicht/spiel.svelte.ts'

const ziel = document.getElementById('app')
if (!ziel) throw new Error('Mount-Ziel #app fehlt')
if (import.meta.env.DEV) Object.assign(window, { spiel })

const kannRaeumlich = document.createElement('canvas').getContext('webgl2') !== null

export default kannRaeumlich ? mount(App, { target: ziel }) : mount(OhneGrafik, { target: ziel })
