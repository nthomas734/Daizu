// Approved device and split-flap styles, scoped to the library shadow root.
export default String.raw`.pal-cafe {
  --bg: #1b3a2f;
  --cream: #f5ede0;
  --brass: #c8a97e;
  --accent: #a84438;
  --surface: #1a1a1a;
  --tiletext: #fff8ec;
  --board: #0a0a0a;
}
.pal-bar {
  --bg: #1a2a3f;
  --cream: #f5ede0;
  --brass: #c8a97e;
  --accent: #a84438;
  --surface: #1a1a1a;
  --tiletext: #fff8ec;
  --board: #0a0a0a;
}
.menu {
  min-height: 100%;
  padding: 28px 16px 60px;
  display: flex;
  flex-direction: column;
  gap: 28px;
  position: relative;
}
.mast {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  padding-bottom: 4px;
  width: 100%;
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.bean {
  cursor: pointer;
  display: inline-flex;
  color: var(--brass);
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  position: relative;
  transition: transform 300ms ease;
}
@keyframes ringPulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.45;
    transform: scale(1.12);
  }
}
.names {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.names h1 {
  font-family: 'DaizuLibraryFraunces', serif;
  font-weight: 300;
  font-size: 32px;
  color: var(--cream);
  letter-spacing: -0.02em;
  margin: 0;
  line-height: 1;
}
.names span {
  font-family: 'Noto Serif JP', serif;
  font-size: 18px;
  color: var(--brass);
  font-weight: 400;
}
.modebtn {
  background: transparent;
  border: 1px solid var(--brass);
  color: var(--brass);
  font-family: 'DaizuLibraryGeist', monospace !important;
  font-size: 10px;
  letter-spacing: 0.15em;
  padding: 5px 9px;
  border-radius: 2px;
  text-transform: uppercase;
  cursor: pointer;
  flex-shrink: 0;
  white-space: nowrap;
}
.board {
  background: var(--board);
  border-radius: 6px;
  padding: 18px 12px;
  border: 1px solid rgba(200, 169, 126, 0.2);
  box-shadow:
    inset 0 0 30px rgba(0, 0, 0, 0.6),
    0 8px 24px rgba(0, 0, 0, 0.4);
  display: flex;
  flex-direction: column;
  gap: 6px;
  position: relative;
}
.bhead {
  padding: 0 8px 6px 10px;
  border-bottom: 1px solid rgba(200, 169, 126, 0.13);
  margin-bottom: 4px;
  display: flex;
  justify-content: center;
}
.bfoot {
  padding: 6px 8px 0 10px;
  border-top: 1px solid rgba(200, 169, 126, 0.13);
  margin-top: 4px;
  display: flex;
  justify-content: center;
}
.drow {
  background: transparent;
  border: none;
  border-left: 2px solid transparent;
  padding: 4px 8px;
  border-radius: 2px;
  cursor: pointer;
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
}
.frow {
  display: flex;
  gap: 2px;
  width: 100%;
  min-width: 0;
  justify-content: center;
}
.tile {
  position: relative;
  height: 30px;
  flex: 1 1 0;
  min-width: 0;
  max-width: 21px;
  background: var(--surface);
  color: var(--tiletext);
  font-family: 'DaizuLibraryGeist', 'JetBrains Mono', ui-monospace, monospace;
  font-weight: 700;
  font-size: 19px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 2px;
  box-shadow:
    inset 0 -1px 2px rgba(0, 0, 0, 0.6),
    0 1px 0 rgba(255, 255, 255, 0.04);
  overflow: hidden;
}
.tile.jp {
  font-family: 'Noto Serif JP', serif;
  font-size: 15px;
}
.tile span {
  line-height: 1;
  transform: translateY(-1px);
  white-space: pre;
}
.tile::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
  background: rgba(0, 0, 0, 0.85);
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.06);
}
.forbean {
  text-align: center;
  font-family: 'DaizuLibraryGeist', monospace;
  font-size: 10px;
  letter-spacing: 0.2em;
  color: var(--brass);
  opacity: 0.6;
  text-transform: uppercase;
  margin: 0;
}
.pal-cafe2 {
  --bg: #10241d;
  --cream: #f5ede0;
  --brass: #c8a97e;
  --accent: #c4574a;
  --surface: #1a1a1a;
  --tiletext: #fff8ec;
  --board: #0a0a0a;
}
.pal-bar2 {
  --bg: #0e1826;
  --cream: #f5ede0;
  --brass: #c8a97e;
  --accent: #c4574a;
  --surface: #1a1a1a;
  --tiletext: #fff8ec;
  --board: #0a0a0a;
}
.bback {
  background: transparent;
  border: none;
  border-top: 1px solid rgba(200, 169, 126, 0.13);
  padding: 6px 8px 0 10px;
  margin-top: 4px;
  display: flex;
  justify-content: center;
  width: 100%;
  min-width: 0;
  cursor: pointer;
}
#bean {
  border: none;
  background: none;
  padding: 0;
  align-items: center;
  justify-content: center;
}
#bean::before,
.modebtn::before {
  content: '';
  position: absolute;
  inset: -5px;
}
.modebtn {
  position: relative;
}
.modebtn::before {
  inset: -10px 0;
}
#bean svg {
  overflow: visible;
  transform-origin: 50% 65%;
  transition: transform 0.24s ease-out;
}
#bean path:nth-child(-n + 2) {
  transform-box: fill-box;
  transform-origin: 50% 95%;
  transition: transform 0.22s ease-out;
}
#bean[data-pet='1'] svg {
  transform: rotate(-6deg) scale(1.06);
}
#bean[data-pet='1'] path:first-child {
  animation: flick 0.42s ease-out both;
}
@keyframes flick {
  30% {
    transform: rotate(-58deg) scaleY(2.25);
  }
  60% {
    transform: rotate(12deg) scaleY(1.4);
  }
  100% {
    transform: rotate(-25deg) scaleY(1.6);
  }
}
#bean[data-pet='2'] svg {
  transform: translateY(-3px) rotate(19deg) scale(1.14);
}
#bean:is([data-pet='2'], [data-pet='3']) path:first-child {
  transform: rotate(-18deg) scaleY(2);
}
#bean:is([data-pet='2'], [data-pet='3']) path:nth-child(2) {
  transform: rotate(18deg) scaleY(2);
}
#bean[data-pet='3'] svg {
  animation: wiggle 0.49s ease-in-out both;
}
@keyframes wiggle {
  0% {
    transform: rotate(19deg) scale(1.14);
  }
  18% {
    transform: translateY(2px) scale(1.18, 0.85);
  }
  40% {
    transform: translateY(-10px) rotate(-22deg) scale(1.22);
  }
  60% {
    transform: translateY(-6px) rotate(16deg) scale(1.16);
  }
  80% {
    transform: translateY(-1px) rotate(-8deg);
  }
  100% {
    transform: none;
  }
}
.pal-bar2 .board {
  --surface: #24201f;
  --tiletext: #fff1dc;
  --board: #100e0e;
  --brass: #e2b57a;
}
.landing :is(.bhead, .bback) .tile {
  color: var(--brass);
}
.board .unused {
  pointer-events: none;
}
.board .tile::before {
  content: '';
  position: absolute;
  inset: 0 0 50%;
  background: #ffffff09;
}
.board .tile::after {
  z-index: 3;
}
.board .leaf {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: var(--surface);
  backface-visibility: hidden;
  transform-origin: center;
  z-index: 2;
}
.board .leaf.upper {
  clip-path: inset(0 0 50%);
  background: #2b2725;
}
.board .leaf.lower {
  clip-path: inset(50% 0 0);
}
.basic {
  transform-style: preserve-3d;
}
.basic .slab {
  position: absolute;
  left: 0;
  top: 0;
  transform-style: preserve-3d;
  height: 30px;
  font:
    700 19px 'DaizuLibraryGeist',
    ui-monospace,
    monospace;
  color: #fff8ec;
}
.basic .slab span {
  line-height: 1;
  transform: translateY(-1px);
}
.basic .slab > b {
  position: absolute;
  display: grid;
  place-items: center;
  inset: 0;
  backface-visibility: hidden;
  font: inherit;
}
.basic .slab .face,
.basic .slab .reverse {
  border-radius: 1.6px;
  background: #18191b;
  box-shadow:
    inset 0 1px #595951,
    inset 1px 0 #ffffff22,
    inset -1px -1px #0008,
    0 2px 5px #000b;
}
.basic .slab .face {
  transform: translateZ(2.2px);
}
.basic .face::before {
  content: '';
  position: absolute;
  inset: 0 0 50%;
  background: #ffffff0e;
}
.basic .face::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
  background: #080808;
  box-shadow: 0 1px #ffffff24;
}
.basic .slab .reverse {
  transform: rotateY(180deg) translateZ(2.2px);
  background: #1e1e20;
}
.basic .reverse::before {
  content: '';
  position: absolute;
  inset: 4px 3px;
  border-radius: 1px;
  background: #141413;
  box-shadow:
    inset 0 1px 2px #121211,
    0 1px #716e68;
}
.basic .reverse::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 47%;
  height: 2px;
  background: #966e46;
  box-shadow: 0 1px 2px #080807;
}
.basic .slab .rim {
  inset: auto 0;
  height: 4.4px;
  background: #575550;
  box-shadow:
    inset 0 1px #837e76,
    inset 0 -1px #2e2823;
}
.basic .slab .north {
  top: 0;
  transform: translateY(-50%) rotateX(90deg);
}
.basic .slab .south {
  bottom: 0;
  transform: translateY(50%) rotateX(-90deg);
}
.basic .slab .edge {
  inset: 0 auto;
  width: 4.4px;
  background: #655f59;
  box-shadow:
    inset 1px 0 #aaa397,
    inset -1px 0 #201e1d;
}
.basic .slab .east {
  right: 0;
  transform: translateX(50%) rotateY(90deg);
}
.basic .slab .west {
  left: 0;
  transform: translateX(-50%) rotateY(-90deg);
}
.portal {
  position: absolute;
  pointer-events: none;
  overflow: hidden;
  z-index: 2;
  border-radius: 6px;
}
.portal .board {
  position: absolute;
  inset: 0;
  box-shadow: none;
}
@media (prefers-reduced-motion: reduce) {
  #bean svg,
  #bean path,
  #bean::after,
  .app,
  .bean {
    animation: none !important;
    transition: none !important;
  }
  #bean[data-pet] {
    color: #ffe4ad;
  }
}
.portal .carrier {
  background: transparent;
  box-shadow: none;
  border-color: transparent;
  --tiletext: #fff8ec;
  --surface: #1a1a1a;
}
.portal .carrier > * {
  border-color: transparent;
}
.portal .carrier .tile {
  color: #fff8ec;
}
.machinery {
  pointer-events: none;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: 6px;
}
.portal .catch {
  position: absolute;
  bottom: 31px;
  width: 20px;
  height: 6px;
  background: #98754a;
  border-top: 1px solid #c7ae82;
  border-bottom: 1px solid #573c22;
  box-shadow: 0 2px 4px #0009;
  border-radius: 1px;
}
.portal .catch::before {
  content: '';
  position: absolute;
  inset: 0 2px;
  border-inline: 1px solid #533d25;
  box-shadow:
    inset 1px 0 #be9b6d,
    inset -1px 0 #be9b6d;
}
.portal .catch.west {
  left: 0;
}
:root {
  --grain: url('data:image/png;base64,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');
}
/* Let the recessed rails and contact shadows define the black flaps. */
#dez .board.instrument {
  --case: #0a0a0a;
  --edge: #ffffff0d;
  --shaft: #111;
  --screw: #30302f;
  --surface: #191919;
  --upper: #1e1e1e;
  --crease: #0007;
  --rail: #212120;
  --ink: #fff8ec;
  --pivot: #454545;
  background: var(--case);
  border-color: var(--edge);
  border-radius: 6px;
  box-shadow: inset 0 0 24px #0006, 0 8px 24px #0005;
  isolation: isolate;
  -webkit-user-select: none;
  user-select: none;
}
.instrument::after {
  content: '';
  position: absolute;
  pointer-events: none;
  inset: 0;
  background-image: var(--grain);
  opacity: 0.38;
  border-radius: inherit;
}
.instrument :is(.bhead, .bback, .bfoot) {
  border-color: var(--rail);
}
.instrument .drow {
  position: relative;
  outline-offset: -2px;
}
.instrument button.drow::before,
.instrument button.bback::before {
  content: '';
  position: absolute;
  inset: -3px 0;
}
.instrument .bback {
  position: relative;
}
.instrument .frow {
  position: relative;
  isolation: isolate;
}
.instrument .frow::before {
  content: '';
  pointer-events: none;
  position: absolute;
  z-index: -1;
  inset: -2px -3px -3px;
  border-radius: 3px;
  background: #060606;
  box-shadow: inset 0 2px 3px #000a, 0 1px 0 #ffffff05;
}
.instrument .frow::after {
  content: '';
  position: absolute;
  inset: calc(50% - 0.5px) -3px auto;
  height: 1.5px;
  background: var(--shaft);
  z-index: -1;
  pointer-events: none;
}
.instrument .tile {
  background: var(--surface);
  color: var(--ink);
  border-radius: 2px;
  box-shadow: inset 0 -1px 2px #0009, 0 1.5px 1px #000b;
}
.instrument .tile::before {
  background: var(--upper);
  box-shadow: inset 0 1px 1px #ffffff06, inset 0 -0.5px #0004;
  inset: 0 0 50%;
  border-radius: 2px 2px 0 0;
}
.instrument .tile::after {
  height: 1px;
  background: var(--crease);
  box-shadow: none;
  top: calc(50% - 0.5px);
}
.instrument .tile .leaf.upper {
  background: var(--upper);
}
.instrument .tile .leaf.lower {
  background: var(--surface);
}
.instrument .tile > span,
.instrument .leaf span {
  position: relative;
  display: inline-grid;
  place-items: center;
}
.instrument .pivot {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(50% - 1.45px);
  height: 2.9px;
  opacity: 0.5;
  pointer-events: none;
  z-index: 4;
}
.pivot::after,
.pivot::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--pivot);
  box-shadow: inset 0 -0.5px #0009;
}
.pivot::before {
  left: 0;
  border-radius: 0 0.6px 0.6px 0;
}
.pivot::after {
  right: 0;
  border-radius: 0.6px 0 0 0.6px;
}
.instrument .casework {
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  color: var(--screw);
  opacity: 1;
}
.instrument .screw {
  position: absolute;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  box-shadow: 0 0 0 1px #050505, inset 0 -1px #0007;
  background: currentColor;
}
.instrument .screw::before {
  content: '';
  display: block;
  width: 80%;
  height: 1px;
  position: absolute;
  left: 10%;
  top: 40%;
  background: #060605bf;
  transform: rotate(var(--rot));
  box-shadow: 0 0.5px #ffffff0b;
}
.instrument .screw {
  --inset: 4px;
}
.screw:nth-child(1) {
  inset: var(--inset) auto auto var(--inset);
  --rot: -32deg;
}
.screw:nth-child(2) {
  inset: var(--inset) var(--inset) auto auto;
  --rot: 45deg;
}
.screw:nth-child(3) {
  inset: auto var(--inset) var(--inset) auto;
  --rot: -68deg;
}
.screw:nth-child(4) {
  inset: auto auto var(--inset) var(--inset);
  --rot: 16deg;
}
.instrument .tile .letter {
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  font-size: 0;
  text-shadow: none;
  transform: none;
  pointer-events: none;
}
.instrument .tile .letter svg {
  display: block;
  width: 100%;
  max-width: 14px;
  max-height: 20px;
  height: 100%;
  flex: none;
  overflow: visible;
}
.instrument .tile .letter svg path {
  stroke-linejoin: round;
}
.instrument .tile .letter.mark svg {
  max-width: 16px;
  max-height: 22px;
}
.instrument .tile .letter.dot {
  color: var(--leader);
}
.instrument .tile .leaf {
  display: flex;
  align-items: center;
  justify-content: center;
}
.instrument.private .tile .leaf {
  background: var(--surface);
}
.instrument.private .tile .leaf.upper {
  background: var(--upper);
}
.instrument.private .bback .tile .letter svg {
  max-width: 12px;
  max-height: 17px;
}
.instrument.private .bhead .tile {
  color: var(--key);
}
.instrument.private .bback .tile {
  color: var(--return);
}
.instrument.private .tile .mark {
  color: var(--key);
}
.instrument.private .frow::after {
  background: var(--shaft);
}
.instrument.private:not(.mainType) .tile {
  font-size: 18px;
}
.instrument.mainType .tile > span,
.instrument.mainType .tile .leaf span {
  font-family: inherit;
}
.instrument.mainType .tile > span.leader {
  opacity: 0.68;
}
#dez .instrument.private {
  --leader: #8a7760;
  --crease: #0005;
  --pivot: #696053;
  --rail: #46392b;
}
#dez .instrument.private .tile[data-count] {
  color: var(--key) !important;
}
#dez .instrument.private .tile[data-count] .letter svg {
  max-width: 12.5px;
}
@media (max-width: 350px) {
  .instrument .tile .letter svg {
    max-height: 17px;
    max-width: 11px;
  }
  .instrument .tile .letter.mark svg {
    max-height: 17px;
    max-width: 12px;
  }
  .instrument .pivot:before,
  .instrument .pivot:after {
    width: 0.85px;
  }
}
.instrument button:is(.drow, .bback):active .frow {
  transform: translateY(1px);
}
.instrument button:is(.drow, .bback):active .tile {
  color: var(--key, #e1bf8a);
  box-shadow: inset 0 2px 4px #000a;
}
.instrument.house .tile {
  font-weight: 700;
}
.instrument.house .bhead .tile,
.instrument.house .bfoot .tile {
  color: var(--tiletext);
}
#dez .instrument.carrier {
  background: transparent;
  box-shadow: none;
  border-color: transparent;
}
#dez .instrument.carrier::before,
#dez .instrument.carrier .frow::before,
#dez .instrument.carrier .frow::after {
  display: none;
}
.instrument.carrier :is(.bhead, .bfoot) {
  border-color: transparent;
}
/* Hidden bar finishes */
[data-finish='oxblood'] .pal-bar2 {
  --bg: #421821;
  --cream: #fff1d9;
  --brass: #d8b897;
}
[data-finish='oxblood'] #dez .instrument.private {
  --case: #0b090a;
  --surface: #181717;
  --upper: #1e1d1d;
  --rail: #24201f;
  --key: #eac7a6;
  --ink: #fff5e7;
  --return: #dac2ae;
  --leader: #897f75;
}
[data-finish='oxblood'] .private .screw {
  width: 4px;
  height: 4px;
}
#dez .board.instrument.private .bhead,
#dez .board.instrument.private .bback {
  border-color: var(--rail);
}
.board.original .tile::before {
  display: none;
}
#dez .board.instrument .tile::before {
  background: var(--upper);
}
#dez .instrument.house .tile {
  color: var(--tiletext);
}
#dez .instrument .bback::before {
  inset: -4px 0 -3px;
}
#dez .instrument .bback:focus-visible,
#dez .instrument .drow:focus-visible {
  outline: 2px solid #f5d6a2;
  outline-offset: 0;
}
.instrument.carrier::after {
  display: none;
}

.instrument .tile .letter.dot {
  transform: translateY(2px);
}
.instrument .tile .leader {
  transform: translateY(0);
  opacity: 0.82;
}
@media (max-width: 350px) {
  #dez .board.instrument {
    --crease: #0005;
  }
  .instrument .tile .letter.mark svg {
    max-width: 11.5px;
  }
}
#dez .instrument.carrier .casework {
  inset: -1px;
  box-shadow: inset 0 0 0 10px var(--case);
  border: 1px solid var(--edge);
}
#dez .carrier .casework .screw {
  width: 5px;
  height: 5px;
}
.fallLight {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.menu .mast,
.menu .forbean {
  position: relative;
}
#dez .board.instrument .tile:has(> .letter.dot) {
  --crease: #0009;
}
#dez .instrument:is(.house, .private) .bhead {
  border-bottom-color: var(--rail);
}
#dez .instrument button.drow:focus-visible,
#dez .instrument .bback:focus-visible {
  outline: 2px solid #f5d6a2;
  outline-offset: 0;
}

/* Keep the back panel and the detached modules on separate surfaces only in transit. */
.fallLight,
.portal .casework {
  will-change: opacity;
}
.portal .board,
.portal .carrier .frow,
.menu .board[inert] {
  will-change: transform;
}
.portal {
  contain: paint;
}
/* Use the available phone height. On taller screens add up to 20px
   across eight drink rows and the two dividers, keeping 30px tiles. */
.guestDemo .menu {
  --room: clamp(0px, 100cqh - 568px, 170px);
  --trim: clamp(0px, (628px - 100cqh)/60, 1px);
  --row-pad: clamp(0px, (100cqh - 640px)/80, 1px);
  gap: clamp(7px, 7px + 0.12 * var(--room), 26px);
  padding: 38px 16px 22px;
  padding-top: max(env(safe-area-inset-top), 4px + 0.2 * var(--room));
  padding-bottom: max(env(safe-area-inset-bottom), 14px - 10 * var(--trim), min(38cqh - 238px, 92px));
}
.guestDemo #bean svg {
  height: calc(42px - 4 * var(--trim));
}
.menu .board {
  padding-block: calc(18px - 3 * var(--trim));
}
.menu .drow {
  padding-block: calc(4px + var(--row-pad));
}
.menu .bhead {
  margin-bottom: calc(4px - 4 * var(--trim) + 2 * var(--row-pad));
}
.menu :is(.bfoot, .bback) {
  margin-top: calc(4px - 4 * var(--trim) + 2 * var(--row-pad));
}
.guestDemo #bean {
  pointer-events: none;
}
.guestExtras {
  display: flex;
  justify-content: center;
  gap: 16px;
  align-items: center;
  margin-top: auto;
}
.guestExtras button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: calc(46px - 2 * var(--trim));
  min-width: 74px;
  padding: 0 10px;
  cursor: pointer;
  touch-action: manipulation;
  background: none;
  border: none;
  font-size: 15px;
  font-weight: 500;
  color: var(--brass);
}
.guestExtras .ink {
  width: 29px;
  height: 29px;
}
.guestExtras button:active {
  color: var(--cream);
  transform: translateY(1px);
}
.guestExtras button:focus-visible {
  outline: 2px solid var(--brass);
  outline-offset: 1px;
  border-radius: 5px;
}
@media (hover: hover) {
  .guestExtras button:hover {
    color: var(--cream);
  }
}
@media (max-width: 440px) {
  .guestDemo #colDez {
    max-width: none;
    width: 100%;
  }
  .guestDemo .stage .phone {
    height: 100dvh;
    border-radius: 0;
    box-shadow: none;
  }
}
@media (max-width: 350px) {
  .guestDemo .menu {
    padding-inline: 12px;
  }
  .guestDemo .mast {
    padding-left: 3px;
  }
}
@container (max-height:567px) {
  .guestDemo .menu {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-rows: 46px auto;
    align-content: start;
    gap: 10px 0;
    padding: 10px 12px;
  }
  .guestDemo .board {
    grid-area: 2/1/3/-1;
    min-width: 0;
  }
  .guestExtras {
    grid-area: 1/2;
    gap: 4px;
  }
  .guestExtras button {
    padding: 0 4px;
    min-width: 48px;
    font-size: 14px;
  }
  .guestExtras .ink {
    display: none;
  }
  .guestDemo .brand {
    gap: 6px;
  }
  .guestDemo .names h1 {
    font-size: 28px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .guestDemo .app {
    transition: none;
  }
}
#dez,
#dez *,
#dez *::before,
#dez *::after {
  box-sizing: border-box;
}
#dez {
  position: relative;
  isolation: isolate;
  color: var(--cream);
  background: var(--bg);
  transition: background 0.6s ease;
  width: 100%;
  min-height: 0;
}
#dez .boardMount {
  position: relative;
  flex: none;
  min-width: 0;
  width: 100%;
}
#dez .menu,
#dez .mast {
  --trim: clamp(0px, (628px - 100cqh)/60, 1px);
  --row-pad: clamp(0px, (100cqh - 640px)/80, 1px);
}
#dez .mast {
  position: relative;
  z-index: 4;
}
#dez > .fallLight {
  z-index: -1;
}
#dez .drow.selected {
  background: #c8a97e1a;
  border-left-color: var(--brass);
}
.phoneFrame #dez.phone {
  display: flex;
  flex-direction: column;
}
.daily .mast {
  flex: none;
  padding: calc(max(28px, env(safe-area-inset-top)) + 12px) 16px 4px;
}
.daily .menu {
  padding-bottom: max(60px, env(safe-area-inset-bottom));
}
.daily .menu,
.guestDemo .menu {
  overflow-y: auto;
  overscroll-behavior: none;
  min-height: 0;
  flex: 1 1 0;
  isolation: isolate;
}
.guestDemo .mast {
  padding: 0;
}
.guestDemo .boardMount {
  grid-area: 2/1/3/-1;
}
#dez.phone {
  container-type: size;
  max-width: 512px;
  margin: auto;
  height: 100%;
}
#dez.tablet {
  min-height: 100dvh;
  padding: clamp(16px, 3vh, 40px) clamp(16px, 4vw, 60px);
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: clamp(16px, 3vh, 32px);
}
.tablet .menu {
  --row-pad: 1px !important;
  --trim: 0px !important;
  min-height: 0;
  padding: 0;
  width: 100%;
  max-width: 1200px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
}
.tablet .menu.preview {
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  gap: clamp(14px, 3vw, 40px);
}
.tablet .boardMount {
  max-width: 717px;
  margin: auto;
  container-type: inline-size;
}
.tablet .menu .board {
  padding: 20px 12px;
  gap: 5px;
}
.tablet .tile {
  height: 38px;
  max-width: 30px;
  font-size: 24px;
}
.tablet .tile.jp {
  font-size: 19px;
}
.tablet .frow {
  gap: 3px;
}
.tablet .preview .tile {
  height: 40px;
  max-width: 28px;
}
.tablet .names h1 {
  font-size: 38px;
}
.tablet .names span {
  font-size: 22px;
}
.tablet .modebtn {
  font-size: 12px !important;
  padding: 7px 12px;
}
@media (min-height: 900px) {
  .tablet .menu:not(.preview) .boardMount {
    max-width: 837px;
  }
  .tablet .menu:not(.preview) .tile {
    height: 50px;
    font-size: 31px;
    max-width: 36px;
  }
  .tablet .menu:not(.preview) .tile.jp {
    font-size: 24px;
  }
}
@container (max-width:640px) {
  .tablet .boardMount .board .tile {
    font-size: min(24px, 4.5cqw);
  }
  .tablet .boardMount .board .tile.jp {
    font-size: min(19px, 3.2cqw);
  }
  .tablet .frow {
    gap: 1.5px;
  }
}
@media (max-width: 350px) {
  .tile {
    font-size: 16px;
  }
  .brand {
    gap: 6px;
  }
}
@media (prefers-reduced-motion: reduce) {
  #dez,
  #dez .mast,
  #dez #bean svg,
  #dez #bean path {
    animation: none !important;
    transition: none !important;
  }
}
/* customize (app/customize/[drink]/page.tsx) */
.cust {
  padding: 20px 20px 150px;
}
.backbtn {
  background: transparent;
  border: none;
  color: var(--brass);
  font-family: 'DaizuLibraryGeist', monospace !important;
  font-size: 11px;
  letter-spacing: 0.15em;
  padding: 8px 0;
  text-transform: uppercase;
  cursor: pointer;
  min-height: 36px;
}
.mini {
  font-family: 'DaizuLibraryGeist', monospace;
  font-size: 10px;
  letter-spacing: 0.2em;
  color: var(--brass);
  text-transform: uppercase;
  margin: 0 0 10px;
}
.cust h2 {
  font-family: 'DaizuLibraryFraunces', serif;
  font-weight: 300;
  font-size: 38px;
  margin: 4px 0 0;
  letter-spacing: -0.02em;
  line-height: 1;
  overflow-wrap: anywhere;
}
.cnote {
  color: var(--brass);
  font-size: 13px;
  margin: 6px 0 0;
  font-style: italic;
  opacity: 0.8;
}
.sec {
  margin-bottom: 26px;
}
.pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.pill {
  background: transparent;
  color: var(--cream);
  border: 1px solid rgba(200, 169, 126, 0.4);
  padding: 8px 14px;
  font-size: 13px;
  border-radius: 20px;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition: all 200ms ease;
  display: inline-flex;
  align-items: center;
}
.pill.on {
  background: var(--cream);
  color: var(--bg);
  border-color: var(--cream);
}
.pill small {
  font-size: 9px;
  margin-left: 6px;
  opacity: 0.7;
}
.pill small.seasonal {
  color: var(--accent);
  letter-spacing: 0.1em;
  opacity: 1;
}
.field {
  width: 100%;
  color: var(--cream);
  font-family: 'DaizuLibraryManrope', sans-serif;
  font-size: 16px;
  background: transparent;
  border: 1px solid rgba(200, 169, 126, 0.33);
  border-radius: 10px;
  padding: 10px 14px;
}
textarea.field {
  min-height: 60px;
  resize: vertical;
}
.field::placeholder {
  color: rgba(245, 237, 224, 0.4);
}
.qty {
  display: flex;
  align-items: center;
  gap: 14px;
}
.qty button {
  width: 40px;
  height: 40px;
  background: transparent;
  border: 1px solid rgba(200, 169, 126, 0.4);
  border-radius: 10px;
  color: var(--cream);
  font-size: 20px;
  font-family: 'DaizuLibraryGeist', monospace !important;
  cursor: pointer;
}
.qty button:disabled {
  opacity: 0.4;
  cursor: default;
}
.qty b {
  font-family: 'DaizuLibraryFraunces', serif;
  font-size: 28px;
  font-weight: 300;
  min-width: 32px;
  text-align: center;
}
.qty i {
  font-size: 12px;
  color: var(--brass);
  margin-left: 8px;
}
.usual {
  width: 100%;
  padding: 12px;
  margin-bottom: 16px;
  background: transparent;
  border: 1px dashed rgba(200, 169, 126, 0.47);
  border-radius: 12px;
  color: var(--cream);
  font-size: 13px;
  cursor: pointer;
  text-align: left;
  display: flex;
  align-items: center;
  gap: 10px;
}
.usual.on {
  background: rgba(200, 169, 126, 0.13);
}
.usual span {
  width: 18px;
  height: 18px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--bg);
  font-size: 11px;
  font-weight: 700;
  border: 1px solid rgba(200, 169, 126, 0.5);
}
.usual.on span {
  background: var(--brass);
}
.send {
  display: block;
  margin: 0 20px 20px;
  width: calc(100% - 40px);
  background: var(--cream);
  color: var(--bg);
  border: none;
  padding: 16px;
  font-family: 'DaizuLibraryGeist', monospace !important;
  font-size: 13px;
  letter-spacing: 0.25em;
  font-weight: 600;
  text-transform: uppercase;
  border-radius: 14px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  cursor: pointer;
}
.blurb {
  font-size: 15px;
  line-height: 1.5;
  margin: 12px 0 0;
  color: var(--cream);
  opacity: 0.92;
}
.again {
  margin-top: 14px;
  background: transparent;
  border: 1px solid rgba(200, 169, 126, 0.5);
  color: var(--brass);
  font-family: 'DaizuLibraryGeist', monospace !important;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  padding: 0 14px;
  min-height: 40px;
  border-radius: 20px;
  cursor: pointer;
}
.phoneFrame {
  flex: 1 1 0;
  min-height: 0;
  width: 100%;
  position: relative;
}
.closedBar {
  background: #1a2a3f;
  color: #f5ede0;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font:
    300 28px DaizuLibraryFraunces,
    serif;
}
.retryMenu {
  flex: none;
  align-self: center;
  margin: 0 60px env(safe-area-inset-bottom);
  min-height: 44px;
  background: transparent;
  color: var(--cream);
  font: inherit;
  font-size: 13px;
  border: 0;
  cursor: pointer;
}
#dez .cust {
  width: 100%;
  max-width: 480px;
  margin: auto;
  padding-top: max(20px, env(safe-area-inset-top));
}
#dez .cust .field {
  display: block;
}
#dez .cust .sec .mini {
  display: block;
}
#dez .cust button {
  font-family: inherit;
}
#dez .cust .send {
  position: fixed;
  bottom: max(env(safe-area-inset-bottom), 20px);
  width: min(440px, 100% - 40px);
  margin: 0;
}
#dez .cust .send:disabled {
  opacity: 0.75;
}
#dez .cust button:focus-visible {
  outline: 2px solid var(--brass);
  outline-offset: 2px;
}
#dez.cardFrame {
  height: 100dvh;
  overflow: auto;
  overscroll-behavior: none;
}
.tablet .menu.preview > * {
  overflow-wrap: anywhere;
}

.guestExtras button {
  font-family: inherit;
}
@media (min-width: 441px) {
  .guestDemo #dez.phone {
    max-width: 393px;
    height: min(820px, 100%);
  }
}
@container (max-height:680px) {
  .daily .menu {
    --space: clamp(7px, 10cqh - 49.8px, 18px);
    gap: var(--space);
    padding-top: var(--space);
    padding-bottom: max(18px, env(safe-area-inset-bottom));
  }
  .daily .mast {
    padding-block: max(4px, env(safe-area-inset-top)) 0;
  }
  /* Share the footer's bottom padding with Retry on short phones. */
  .daily .menu:has(+ .retryMenu) {
    padding-bottom: 0;
  }
  .daily .retryMenu {
    margin-top: -8px;
    padding-top: 8px;
    position: relative;
  }
  .daily #bean svg {
    height: calc(42px - 4 * var(--trim));
  }
  .daily .forbean {
    padding-inline: 40px;
    letter-spacing: 0.1em;
    font-size: 9px;
  }
  .daily button[aria-label='barista access (long press)'] {
    --maker-bottom: max(3px, env(safe-area-inset-bottom));
  }
}
*{box-sizing:border-box}:host{margin:0;background:#efebe3;color:#272d27;font:15px/1.48 DaizuLibraryManrope,system-ui,sans-serif;-webkit-text-size-adjust:100%}h1,h2,h3,p,ul,ol{margin:0}h1,h2,.logo{font:350 31px/1.14 DaizuLibraryFraunces,Georgia,serif;letter-spacing:-.035em;text-wrap:balance}button,select{min-height:44px;font:inherit;color:inherit;border:none;background:none;cursor:pointer;padding:0;text-align:left;touch-action:manipulation;-webkit-tap-highlight-color:transparent}button:active{transform:scale(.98)}button:disabled{opacity:.65;cursor:default}button:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #efbd84;outline-offset:-3px;border-radius:6px}button b{font-weight:600}small{font-size:13px;display:block;line-height:1.48}summary{padding:12px 0;cursor:pointer;font-weight:600}.device{position:relative;width:100%;margin:auto;border-radius:34px;color:#f5ede0;background:#1b3a2f;overflow:hidden;box-shadow:0 16px 35px #282c1b22,0 0 0 5px #14271f;height:min(852px,calc(100dvh - 64px));min-height:568px;display:flex;flex-direction:column;overscroll-behavior:none;--line:#f5ede024;--dim:#cfdbd0;--gold:#e2bd87;overflow-wrap:anywhere}.device *{min-width:0}.flex,.brand,.row,.tabs,header,.top,.cells{display:flex;align-items:center;gap:10px}header{justify-content:space-between;flex:none;padding:11px 20px 6px}.logo{font-size:26px;font-weight:300}.brand{gap:6px}.brand svg,.brand .jp,em{color:var(--gold);font-style:normal}.brand .jp{font:15px Georgia}.device small,.muted{color:var(--dim)}.back,.minor{padding:7px 12px;border-radius:30px;border:1px solid #f5ede046;font-size:13px;font-weight:600;flex-shrink:0}.body{overflow:auto;overscroll-behavior:contain;min-height:0;flex:1;padding:8px 20px 25px;scrollbar-width:thin;scrollbar-color:#d7c3a666 transparent;scroll-padding-block:10px}.body h2{font-size:32px;margin:7px 0}.body h3{font:360 23px/1.2 DaizuLibraryFraunces,Georgia,serif;margin:16px 0 4px;letter-spacing:-.02em}.body p{font-size:14px;color:var(--dim);margin:6px 0 12px;text-wrap:pretty}.body .sub{font-size:13px;line-height:1.47}.top{justify-content:space-between;margin:2px 0 8px}.top .link{margin-left:auto;flex-shrink:0}.link{color:var(--gold);font-weight:600;font-size:14px}.tabs{gap:4px;padding:3px;background:#112e23;border-radius:13px;margin:16px 0 5px}.tabs button{border-radius:10px;flex:1;text-align:center;font-weight:600;color:#e3e9df;font-size:14px}.tabs [aria-pressed=true]{background:#f5ede0;color:#18392d}.row{width:100%;gap:10px;padding:12px 0;border-bottom:1px solid var(--line);min-height:56px;line-height:1.4}.row>:first-child:not(.check):not(.g),.row>.g+span{flex:1}.row small{margin-top:3px}.row .meta,.meta{font-size:13px;color:var(--gold);flex:none}.row .arrow{color:#e8d8bd;font-size:22px;line-height:1;flex:none}.row em{text-wrap:pretty;display:block;font-size:14px;font-weight:600}.row .check{width:21px;height:21px;border:1px solid #f5ede083;border-radius:50%;display:grid;place-items:center;flex-shrink:0;font-weight:bold;font-size:14px}.row[aria-pressed=true] .check{background:#e6c89c;border-color:#e6c89c;color:#153024}.row[aria-pressed=false] .check:after{content:''}.check+span{flex:1}.row .count{font:400 14px 'DaizuLibraryGeist',monospace;color:var(--gold);flex-shrink:0}.row:last-child{border:0}.primary{width:100%;background:#f5ede0;color:#19392e;min-height:48px;text-align:center;border-radius:13px;padding:8px 10px;margin:16px 0 5px;font-weight:700}.device nav{display:grid;grid-template-columns:repeat(4,1fr);background:#142e25;border-top:1px solid var(--line);flex:none;padding:5px 8px max(6px,env(safe-area-inset-bottom))}.device nav span,.device nav button{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px;font:11px 'DaizuLibraryGeist',monospace;letter-spacing:.04em;color:#c3bcae;min-height:54px}.device nav button[aria-current]{color:var(--gold)}.row .g{display:flex;justify-content:center;width:40px;flex:none;color:var(--gold)}.g svg{width:40px;height:48px}.hero{color:var(--gold);flex:none}.hero svg{width:64px;height:70px}.num{font:400 17px/1.3 'DaizuLibraryGeist',monospace;color:var(--gold)}.group{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:16px 0 3px}.group h3{margin:4px 0}.group select,select{max-width:100%;padding:6px 10px;font-size:16px;border-radius:9px;background:#142e25;color:#f5ede0;border:1px solid #f5ede04f}ol,ul{padding:0 0 0 1.3em}li{font-size:14px;line-height:1.55;margin:10px 0;padding-left:2px}li::marker{color:var(--gold)}.body .notice{padding:12px 0;border-block:1px solid var(--line);margin:15px 0}.body .notice b{color:var(--gold)}.target{margin:14px 0 2px}.body details{border-bottom:1px solid var(--line)}.body details p{color:var(--dim)}.body .label{display:block;color:var(--dim);margin-top:16px;font-size:13px}.body .label select{width:100%;display:block;margin-top:6px}.body .shortcut{width:100%;text-align:center}.body .note{color:#ffdbac}.body .section{border-top:1px solid var(--line);margin-top:16px}.body .strong{color:#f5ede0}.chipset{display:flex;flex-wrap:wrap;gap:6px}.chipset button[aria-pressed=false]{border-style:dashed;color:#d1d9cf;text-decoration:line-through}.chipset button[aria-pressed=true]{background:#f5ede013}.chipset button{border:1px solid #f5ede055;border-radius:32px;font-size:14px;padding:5px 12px}.toast{padding:11px 18px;display:flex;align-items:center;justify-content:space-between;gap:8px;border-top:1px solid #f5ede048;color:#ffdfae;background:#122d22;font-size:14px}.toast:empty{display:none}.toast button{font-size:14px;text-decoration:underline;min-width:max-content}#note{font-size:14px}
@media(max-width:365px){.body{padding:4px 14px 20px}header{padding:8px 14px 0}.body h2{font-size:27px}.tabs button{font-size:13px}.row{gap:7px}.row .g,.brand .jp{display:none}.row .count{font-size:13px}.link{font-size:13px}.top{gap:6px}.num{font-size:15px}.tabs{gap:0}}
.device{position:sticky;top:30px;align-self:start}.body{scrollbar-width:none;position:relative;overscroll-behavior:none;touch-action:pan-y}.body::-webkit-scrollbar{display:none}.body:focus{outline:none}.body .row .g{display:flex}.body .group select{max-width:60%}.row svg,.hero svg,.g svg{display:block}.device button{min-height:44px}.device button:not(.row):not(.path){text-wrap:pretty}.device .tabs{gap:2px}.tabs button{font-size:13px}.device .primary{min-height:48px}.device .top{gap:6px}.device .back{min-width:68px;text-align:center}.device .body .label{margin-block:15px}label select,label textarea,label input{display:block;margin-top:6px;width:100%}input,textarea{background:#142e25;font:16px/1.5 DaizuLibraryManrope,sans-serif;color:#f5ede0;border:1px solid #f5ede066;border-radius:10px;padding:10px}textarea{resize:vertical}input:focus,textarea:focus{outline:2px solid var(--gold)}input::placeholder,textarea::placeholder{color:#c5d1c7}.search{display:flex;align-items:center;min-height:46px;gap:10px;margin:10px 0 8px;padding:0 10px;border:1px solid #f5ede04d;border-radius:11px;color:#d2ddce;background:#142e25;position:sticky;top:0;z-index:2;box-shadow:0 -10px 0 #1b3a2f,0 4px 0 #1b3a2f}.search svg{flex:none}.search:focus-within{outline:2px solid var(--gold);outline-offset:-2px}.search input{font-size:16px;flex:auto;width:100%;border:0;background:none;outline:none;padding:8px 0;min-height:44px;color-scheme:dark}.body:has(.search){scroll-padding-top:60px}.decision{padding:4px 0 12px;border-bottom:1px solid var(--line)}.decision .row{padding-bottom:3px;border:0}.under{padding-left:50px;color:var(--dim)}.under .minor{margin:8px 22px 0 0}.under .link{min-width:55px;text-align:center}.link{text-underline-offset:4px}.pair{display:flex;gap:10px;align-items:center;border-bottom:1px solid var(--line)}.pair .row{border:0;flex:1}.pair>.link{font-size:13px;max-width:30%;text-align:right}.outcome,.compare,.split{display:grid;grid-template-columns:1fr 1fr;gap:12px}.outcome{padding:13px 0 16px;border-block:1px solid var(--line)}.outcome strong{color:var(--gold);display:block;font:350 31px/1.45 DaizuLibraryFraunces,serif}.split{gap:7px}.split .tabs{margin:4px 0 6px}.split .tabs button{font-size:12px}.spec{padding:14px 0 5px;border-top:1px solid var(--line);font-size:14px}.spec .g svg{width:44px;height:48px;margin:0 auto 10px 0;color:var(--gold)}.spec b{font:390 19px/1.24 DaizuLibraryFraunces,serif}.spec .measure{margin:10px 0;font-size:13px;line-height:1.55}.spec em{display:block;margin-top:7px;font-weight:600}.many .spec .g{float:right}.many .spec p{margin-bottom:1px}.compare{gap:20px}.compare .spec{display:flex;flex-direction:column}.compare .measure{flex:1}.empty{padding:24px 0}.toast{z-index:3}.toast button{min-width:46px;text-align:center}.device.boardMode{background:#1a2a3f}.device.boardMode.dark{background:#0e1826}.boardMode header,.boardMode nav{display:none}.boardMode .body{padding:0}.device #dez .menu{padding:25px 16px;gap:22px}.device #dez .mast{display:flex;align-items:center;justify-content:space-between}.device #dez .logo{font-size:32px}.device #dez .brand{gap:10px}.device #dez .pet{min-width:44px;text-align:center}.device #dez .board button{min-height:0}.device #dez .board .drow{min-height:44px}.device #dez .g svg{width:25px;height:30px}.device #dez .wineButton,.modeSwitch{color:var(--gold);display:flex;align-items:center;justify-content:center;margin:auto;gap:8px}.device #boardFooter{margin-top:auto}.device .modeSwitch{font-size:12px;color:#e0ddd0}.device #dez .bback{min-height:44px}.device #dez .menu .back{min-height:44px;font-family:DaizuLibraryManrope,sans-serif}.boardMode .body{max-width:100%}
@media(max-width:365px){.device .tabs button{font-size:12px}.device .row .g svg{width:32px}.body .row .g{width:32px}.under{padding-left:39px}.compare{gap:10px}.device .split .tabs button{font-size:11px}.device .top select{max-width:55%}.device .body .top .link{font-size:13px}.device #dez .menu{padding:10px 9px;gap:12px}}
@media(hover:hover) and (pointer:fine){.link:hover{text-decoration:underline}.device .body>.row:hover{background:#ffffff08}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
:host{display:block;background:#1b3a2f; -webkit-font-smoothing:auto}
.device{width:100%;max-width:393px;min-height:0;height:100dvh;top:0;position:relative;box-shadow:none;border-radius:0;padding-top:env(safe-area-inset-top)}
@media(min-width: 600px){:host([data-open]){background:#f1eee6}}
:host([data-open]){position:fixed;inset:0;z-index:41;overflow:hidden;padding-inline:env(safe-area-inset-left) env(safe-area-inset-right)}
:host(:not([data-open])) .device{height:auto;overflow:visible}
:host(:not([data-open])) .body{padding:0;overflow:visible;flex:auto;touch-action:auto}
:host(:not([data-open])) .device{padding:0}
:host(:not([data-open])) header,:host(:not([data-open])) nav{display:none}
.device nav:empty{display:none}
.device button{user-select:none;-webkit-user-select:none}
.device nav button{position:relative}
.device nav button i{position:absolute;top:0;left:54%;background:#a84438;color:#fff;border-radius:12px;padding:1px 5px;font-style:normal}
`
