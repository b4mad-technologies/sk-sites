<script>
import frames from '../../observations/first-life.json';

const captions = {
  empty: ['Empty world', 'Before the pool', 'The owner checked the new world. Both the place list and the actor list were empty.'],
  arrival: ['First cell', 'A cell in the pool', 'The player took control of the cell. Its energy reserve was empty.'],
  fed: ['First meal', 'The cell ate', 'Feed Self succeeded. Energy rose from zero to one and filled the reserve.'],
  refused: ['Meal refused', 'Already full', 'The server refused another meal. The energy reserve stayed at one.'],
  survey: ['Pool check', 'Back at the pool', 'The owner counted actors and places again. The player checked the cell’s energy.'],
};

export default {
  data: () => ({ frames, captions, index: frames.length - 1 }),
  computed: {
    frame() { return this.frames[this.index]; },
  },
};
</script>

<template>
  <section class="pool" aria-label="First Life observations">
    <div class="mast"><b>First Life</b><time :datetime="frame.date">Recorded · {{ frame.date }}</time></div>
    <div class="field" :class="{ dry: !frame.places, full: frame.energy === 1 }" aria-hidden="true">
      <svg viewBox="-180 -120 360 240" fill="none">
        <defs>
          <radialGradient id="membrane" cx=".35" cy=".29" r=".75">
            <stop stop-color="#98f2d2" stop-opacity=".55"/>
            <stop offset=".48" stop-color="#43baa0" stop-opacity=".29"/>
            <stop offset=".82" stop-color="#206f82" stop-opacity=".6"/>
            <stop offset="1" stop-color="#86f2d0" stop-opacity=".95"/>
          </radialGradient>
          <radialGradient id="reserve" cx=".37" cy=".33" r=".7">
            <stop stop-color="#fffadf"/><stop offset=".4" stop-color="#ffdc79"/><stop offset="1" stop-color="#df882a"/>
          </radialGradient>
        </defs>
        <g stroke="#98d4ca" opacity=".4">
          <circle r="93" stroke-dasharray="1 6"/>
          <path d="M-104 0h19 M85 0h19 M0 -104v19 M0 85v19"/>
        </g>
        <g v-if="frame.places">
          <circle v-for="i in 56" :key="i" :cx="(i*137)%359-179" :cy="(i*i*23)%233-116"
            :r="i%3*.45+.45" fill="#befae4" :opacity=".15+(i%6)*.08"/>
          <g class="cell">
            <path d="M-65 -8 C-59 -47 -19 -72 23 -56 S78 -10 57 29 S1 73 -34 54 S-76 25 -65 -8Z"
              fill="url(#membrane)" stroke="#92efd5" stroke-width="2"/>
            <path d="M-60 -7 C-54 -45 -18 -66 21 -51 S72 -10 52 27 S1 68 -32 49 S-70 23 -60 -7Z"
              stroke="#baf8df" stroke-dasharray="2 3" stroke-width="2" opacity=".72"/>
            <path d="M-50 -19 Q-32 -48 -5 -48 M20 48 Q39 42 46 27" stroke="#dcfff1" stroke-width="3" stroke-linecap="round" opacity=".65"/>
            <g v-for="i in 12" :key="i" :transform="'rotate('+i*30+') translate('+(31+i%4*4)+' 0)'">
              <ellipse rx="3" :ry="3+i%3*2" stroke="#97edd4" fill="#257680" opacity=".77"/>
              <circle cx="-8" cy="8" r="1.7" fill="#b9f1c1" opacity=".68"/>
            </g>
            <circle r="24" stroke="#c1f4d7" opacity=".5" stroke-dasharray="1 3"/>
            <circle r="19" :fill="frame.energy ? 'url(#reserve)' : '#113957'" :stroke="frame.energy ? '#fff1be' : '#9adaca'" stroke-width="1.5"/>
          </g>
        </g>
      </svg>
      <span class="location">{{ frame.places ? 'Pool' : 'No habitat' }}</span>
    </div>
    <div aria-live="polite" aria-atomic="true">
      <div class="stats">
        <div>Actors <strong>{{ frame.actors }}</strong></div>
        <div>Places <strong>{{ frame.places }}</strong></div>
        <div>Energy <strong>{{ frame.energy === null ? '—' : frame.energy + ' / 1' }}</strong></div>
      </div>
      <div class="note"><b>{{ captions[frame.event][1] }}</b> {{ captions[frame.event][2] }}</div>
    </div>
    <div class="steps" role="group" aria-label="Choose a recorded moment">
      <button v-for="(item, i) in frames" :key="i" type="button" :aria-pressed="index === i" @click="index = i">
        <span>{{ String(i + 1).padStart(2, '0') }}</span>{{ captions[item.event][0] }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.pool { background:#0d1830; color:#efe6cf; border:1px solid #536167; border-radius:14px; margin:24px 0; overflow:hidden; font-size:15px; line-height:1.55; }
.mast,.stats { display:flex; align-items:center; justify-content:space-between; padding:14px 20px; }
.mast b,.location,.steps span { color:#efc76e; font:600 12px/1.5 ui-monospace,monospace; text-transform:uppercase; letter-spacing:.12em }
.mast time { color:#c9d6db; font-size:13px }
.field { position:relative; background:radial-gradient(ellipse at 50% 43%,#185359 0%,#0a3344 47%,#091d33 90%); }
.field::before { content:""; position:absolute; inset:0; background:linear-gradient(90deg,#9edbc00b 1px,transparent 1px),linear-gradient(#9edbc00b 1px,transparent 1px); background-size:32px 32px; background-position:center; }
.field.dry { background:#091328 }
.field svg { width:100%; height:clamp(195px,31vw,276px); display:block }
.location { position:absolute; left:20px; bottom:12px; color:#b9e8e4 }
.cell { filter:drop-shadow(0 0 12px #63e3bd55) }
.full .cell > circle:last-child { filter:drop-shadow(0 0 9px #f7bd4f) }
@media (prefers-reduced-motion:no-preference) { .cell { animation:drift 4s ease-in-out } }
@keyframes drift { 50% { transform:translate(6px,-5px) rotate(6deg) } }
.stats { gap:8px; background:#152641; padding:10px 0; color:#c2d5dd }
.stats div { flex:1; text-align:center; font-size:13px }
.stats div + div { border-left:1px solid #465670 }
.stats strong { margin-left:6px; color:#fff1cf; font-size:18px; font-variant-numeric:tabular-nums }
.note { padding:16px 20px; min-height:7em }
.note b { display:block; font-size:19px; color:#ffe09b; margin-bottom:3px }
.steps { display:flex; flex-wrap:wrap; gap:6px; padding:0 16px 16px }
.steps button { flex:1 0 96px; padding:10px 4px; background:#1b3050; color:#edf4f3; font-weight:600; font-size:14px; border-radius:7px; border:1px solid transparent }
.steps span { display:block; color:#9edfd5 }
.steps button:hover { border-color:#9edfd5 }
.steps button[aria-pressed=true],.steps button[aria-pressed=true] span { background:#efc76e; color:#0d1830 }
.steps button:focus-visible { outline:3px solid white; outline-offset:2px }
@media(max-width:600px) {
  .mast { padding:12px; flex-wrap:wrap; gap:4px }
  .stats strong { display:block; margin:0 }
  .steps { padding:0 12px 12px }
  .steps button { flex-basis:40% }
  .note { padding:12px; min-height:9em }
}
</style>
