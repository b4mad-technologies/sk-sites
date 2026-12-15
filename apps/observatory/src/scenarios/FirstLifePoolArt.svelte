<script lang="ts">
  let { actors, places, energy }: { actors: number; places: number; energy: number | null } = $props();
</script>

<figure class="pool-plate">
  <div class="plate-heading"><span class="sk-label">Field of view / 01</span><span>{places ? 'Pool' : 'No habitat recorded'}</span></div>
  <svg class="pool-art" viewBox="0 0 760 490" role="img" aria-labelledby="pool-title" aria-describedby="pool-desc">
    <title id="pool-title">{places ? 'An illustrated pool' : 'An empty field of view'}</title>
    <desc id="pool-desc">{actors ? `One illustrative cell with ${energy === 1 ? 'a gold, full' : 'an empty'} energy reserve. The readout gives the observed counts.` : 'No cell or pool has been recorded at this moment.'} Position, scale and surrounding marks are illustrative.</desc>
    <defs>
      <pattern id="weave" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 1h5M7 7h5" stroke="#b6cabc" stroke-opacity=".1" /></pattern>
      <pattern id="water" width="32" height="24" patternUnits="userSpaceOnUse"><path d="M0 12h8m8 0h8M8 0v5m16 14v5" stroke="#8bbfb2" stroke-opacity=".18" /></pattern>
    </defs>
    <rect width="760" height="490" fill="#101f30"/>
    <rect width="760" height="490" fill="url(#weave)"/>
    {#if places}
      <path d="M48 211 81 140 161 88 269 52 407 48 548 87 654 150 710 233 688 329 602 400 471 444 316 449 176 409 79 333Z" fill="#223d43" stroke="#587c72"/>
      <path d="M74 216 110 151 182 107 280 76 404 74 532 109 629 167 682 239 661 313 586 374 466 418 321 423 190 384 105 317Z" fill="#193e49" stroke="#668f80" stroke-dasharray="3 7"/>
      <path d="M108 220 140 174 207 132 289 104 400 103 518 137 602 184 650 245 631 298 565 349 459 389 327 394 210 360 133 301Z" fill="#1d5058"/>
      <path d="M146 226 179 190 233 160 302 133 398 133 502 162 577 202 616 247 600 283 545 323 452 358 333 362 232 334 167 284Z" fill="#235e60"/>
      <path d="M184 233 210 208 257 185 315 163 395 163 487 190 551 220 582 250 570 268 524 297 445 327 339 332 254 310 201 272Z" fill="#286a67"/>
      <path d="M108 220 140 174 207 132 289 104 400 103M602 184 650 245 631 298 565 349 459 389" fill="none" stroke="#92b9a1" stroke-opacity=".5"/>
      <path d="M178 192h28m315 150h32M304 98h31M571 154h18M135 294h23M422 401h23" stroke="#a1bba4" stroke-width="3"/>
      <path d="M146 226 179 190 233 160 302 133 398 133 502 162 577 202 616 247 600 283 545 323 452 358 333 362 232 334 167 284Z" fill="url(#water)"/>
      <g fill="#a6c4ac" opacity=".55">
        {#each Array.from({ length: 34 }, (_, i) => i) as i}
          <rect x={155 + (i * 131) % 440} y={170 + (i * 53) % 150} width={i % 3 + 2} height="2"/>
        {/each}
      </g>
      {#if actors}
        <g transform="translate(380 247)">
          <path d="M-71 -18 -58 -48 -30 -65 10 -68 48 -46 67 -13 64 25 41 54 4 67 -34 54 -63 24Z" fill="#387e78" stroke="#b8d7af" stroke-width="3"/>
          <path d="M-61 -15 -50 -42 -26 -56 8 -58 41 -39 57 -11 54 21 35 46 3 57 -29 46 -54 20Z" fill="#306e6b" stroke="#79af95" stroke-dasharray="3 5" stroke-width="2"/>
          <path d="M-46 -25 -29 -41 -5 -45M35 32 19 43" fill="none" stroke="#c5dabc" stroke-width="4"/>
          <g fill="#85b39a"><rect x="-38" y="7" width="7" height="12"/><rect x="21" y="-29" width="12" height="6"/><rect x="28" y="15" width="7" height="9"/><rect x="-13" y="33" width="9" height="5"/></g>
          <path d="M-21 -10 -11 -23 10 -23 24 -8 22 13 8 25 -12 21 -24 7Z" fill={energy === 1 ? '#d3a342' : '#173d49'} stroke={energy === 1 ? '#f5dc9a' : '#9ebea7'} stroke-width="2"/>
          {#if energy === 1}<path d="M-10 -12h14v6h-14Z" fill="#f5dc9a"/>{/if}
        </g>
        <path d="M449 230h56l28 -36h64" fill="none" stroke="#c9c2ad"/>
        <text x="540" y="183" fill="#efe6cf" font-size="14">Cell · {energy === 1 ? 'reserve full' : 'reserve empty'}</text>
      {/if}
    {:else}
      <path d="M330 245h100M380 195v100" stroke="#7c8a83" stroke-dasharray="3 6"/>
      <text x="380" y="344" text-anchor="middle" fill="#c9c2ad" font-size="17">No places. No actors. A beginning yet to come.</text>
    {/if}
    <g stroke="#a6b0a1" fill="none"><path d="M24 50V24h26M710 24h26v26M736 440v26h-26M50 466H24v-26"/><path d="M32 430h80m-80 -5v10m80 -10v10"/></g>
    <text x="32" y="452" fill="#c9c2ad" font-size="11" letter-spacing="1.5">ILLUSTRATIVE SCALE</text>
  </svg>
  <figcaption><span class="legend-square" aria-hidden="true"></span>Gold marks a full energy reserve. Shape and scale are illustrative.</figcaption>
</figure>

<style>
.pool-plate { margin: 0; background: #101f30; display: flex; flex-direction: column; }
.plate-heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 20px 24px; color: #c9c2ad; border-bottom: 1px solid #40545a; font-size: .85rem; }
.plate-heading .sk-label { font-size: .65rem; }
.pool-art { width: 100%; height: auto; flex: 1; min-height: 300px; }
figcaption { padding: 16px 24px; font-size: .72rem; color: #c9c2ad; display: flex; align-items: baseline; gap: 10px; }
.legend-square { display: inline-block; flex-shrink: 0; width: 8px; height: 8px; background: var(--primary); }
@media(max-width:1000px){.pool-art{min-height:280px}}
@media(max-width:720px){.pool-art{min-height:0}.plate-heading{padding:16px}figcaption{padding:16px;font-size:.7rem}}
</style>
