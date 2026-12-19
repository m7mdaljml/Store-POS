<template>
  <div
    v-if="loader.state.visible"
    class="app-loader"
    :class="[
      {
        'is-leaving': loader.state.leaving,
        'mode-switch': loader.state.mode === 'switch',
      },
    ]"
    role="status"
    aria-live="polite"
    aria-busy="true"
  >
    <div class="blob b1" aria-hidden="true"></div>
    <div class="blob b2" aria-hidden="true"></div>
    <div class="blob b3" aria-hidden="true"></div>
    <div class="grid" aria-hidden="true"></div>
    <i
      class="spark"
      style="left: 22%; top: 30%; animation-delay: 0.2s"
      aria-hidden="true"
    ></i>
    <i
      class="spark"
      style="left: 78%; top: 24%; animation-delay: 1.1s"
      aria-hidden="true"
    ></i>
    <i
      class="spark"
      style="left: 30%; top: 72%; animation-delay: 2s"
      aria-hidden="true"
    ></i>
    <i
      class="spark"
      style="left: 70%; top: 68%; animation-delay: 0.7s"
      aria-hidden="true"
    ></i>
    <i
      class="spark"
      style="left: 48%; top: 14%; animation-delay: 1.6s"
      aria-hidden="true"
    ></i>
    <i
      class="spark"
      style="left: 86%; top: 50%; animation-delay: 2.4s"
      aria-hidden="true"
    ></i>
    <div class="stack">
      <div class="stage" aria-hidden="true">
        <div class="track"></div>
        <div class="ripple"></div>
        <div class="ripple r2"></div>
        <div class="orbit2"><i class="dot t"></i><i class="dot b"></i></div>
        <div class="orbit">
          <div class="sat" style="--a: 0deg">
            <div class="up" style="--a: 0deg">
              <div class="chip" style="--d: 0.9s">
                <svg viewBox="0 0 24 24">
                  <path d="M3 4h2l2.4 11h10.2L20 7H6" />
                  <circle cx="9" cy="19" r="1.5" />
                  <circle cx="17" cy="19" r="1.5" />
                </svg>
              </div>
            </div>
          </div>
          <div class="sat" style="--a: 90deg">
            <div class="up" style="--a: 90deg">
              <div class="chip" style="--d: 1.05s">
                <svg viewBox="0 0 24 24">
                  <path d="M5 5v14M9 5v14M13 5v14M17 5v14M20 5v14" />
                </svg>
              </div>
            </div>
          </div>
          <div class="sat" style="--a: 180deg">
            <div class="up" style="--a: 180deg">
              <div class="chip" style="--d: 1.2s">
                <svg viewBox="0 0 24 24">
                  <path d="M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10" />
                </svg>
              </div>
            </div>
          </div>
          <div class="sat" style="--a: 270deg">
            <div class="up" style="--a: 270deg">
              <div class="chip" style="--d: 1.35s">
                <svg viewBox="0 0 24 24">
                  <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" />
                </svg>
              </div>
            </div>
          </div>
        </div>
        <div class="core">
          <div class="tilt">
            <div class="edge">
              <div class="face">
                <svg viewBox="0 0 24 24">
                  <path
                    pathLength="1"
                    d="M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="name">Store POS</div>
      <div class="bar" aria-hidden="true"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAppLoader } from "../composables/useAppLoader";

const loader = useAppLoader();
</script>

<style scoped>
.app-loader {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: grid;
  place-items: center;
  background: var(--loader-bg);
  overflow: hidden;
  color: var(--loader-text);
  font-family: Inter, system-ui, sans-serif;
}
.app-loader.mode-switch {
  animation: loader-fade-in 0.15s ease-out;
}
@keyframes loader-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(90px);
  will-change: transform;
}
.b1 {
  width: 560px;
  height: 560px;
  left: -120px;
  top: -160px;
  background: var(--loader-blob1);
  animation: drift1 16s ease-in-out infinite;
}
.b2 {
  width: 520px;
  height: 520px;
  right: -140px;
  bottom: -180px;
  background: var(--loader-blob2);
  animation: drift2 19s ease-in-out infinite;
}
.b3 {
  width: 420px;
  height: 420px;
  left: 55%;
  top: -120px;
  background: var(--loader-blob3);
  animation: drift3 22s ease-in-out infinite;
}
.grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(var(--loader-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--loader-grid) 1px, transparent 1px);
  background-size: 44px 44px;
  -webkit-mask-image: radial-gradient(
    ellipse at center,
    #000 15%,
    transparent 68%
  );
  mask-image: radial-gradient(ellipse at center, #000 15%, transparent 68%);
}
.spark {
  position: absolute;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--loader-a3);
  box-shadow: 0 0 10px var(--loader-a3);
  opacity: 0;
  animation: twinkle 3.2s ease-in-out infinite;
}
.stack {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22px;
}
.stage {
  position: relative;
  width: 240px;
  height: 240px;
  perspective: 700px;
}
.track {
  position: absolute;
  inset: 12px;
  border-radius: 50%;
  border: 1px dashed var(--loader-ring);
  animation: fadein 0.8s ease-out 0.4s both;
}
.ripple {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 104px;
  height: 104px;
  margin: -52px 0 0 -52px;
  border-radius: 32px;
  border: 1.5px solid var(--loader-a1);
  opacity: 0;
  animation: ripple 3.2s ease-out infinite;
}
.ripple.r2 {
  animation-delay: 1.6s;
}
.orbit {
  position: absolute;
  inset: 0;
  animation: spin 14s linear infinite;
}
.sat {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
  transform: rotate(var(--a)) translateY(-108px);
}
.up {
  position: absolute;
  left: 0;
  top: 0;
  transform: rotate(calc(var(--a) * -1));
}
.chip {
  position: absolute;
  left: -20px;
  top: -20px;
  width: 40px;
  height: 40px;
  border-radius: 13px;
  display: grid;
  place-items: center;
  background: var(--loader-chip-bg);
  border: 1px solid var(--loader-chip-border);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
  box-shadow: 0 6px 18px rgba(20, 24, 60, 0.18);
  animation:
    spinr 14s linear infinite,
    pop 0.5s cubic-bezier(0.2, 0.9, 0.25, 1.3) both;
  animation-delay: 0s, var(--d);
}
.chip svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: var(--loader-icon);
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.orbit2 {
  position: absolute;
  inset: 34px;
  animation: spinr 7s linear infinite;
}
.dot {
  position: absolute;
  left: 50%;
  width: 6px;
  height: 6px;
  margin-left: -3px;
  border-radius: 50%;
  background: var(--loader-a3);
  box-shadow: 0 0 12px var(--loader-a3);
}
.dot.t {
  top: -3px;
}
.dot.b {
  bottom: -3px;
  background: var(--loader-a2);
  box-shadow: 0 0 12px var(--loader-a2);
}
.core {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 104px;
  height: 104px;
  margin: -52px 0 0 -52px;
  animation: pop 0.7s cubic-bezier(0.2, 0.9, 0.25, 1.25) both;
}
.tilt {
  width: 100%;
  height: 100%;
  animation: tilt 6s ease-in-out 0.7s infinite;
  transform-style: preserve-3d;
}
.edge {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 32px;
  overflow: hidden;
  padding: 3px;
  box-shadow: var(--loader-tile-shadow);
}
.edge::before {
  content: "";
  position: absolute;
  inset: -60%;
  background: conic-gradient(
    from 0deg,
    transparent 0 55%,
    var(--loader-a3) 75%,
    #fff 88%,
    var(--loader-a1) 94%,
    transparent 100%
  );
  animation: spin 2.8s linear infinite;
}
.face {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 29px;
  background: linear-gradient(145deg, var(--loader-a1), var(--loader-a2));
  display: grid;
  place-items: center;
  overflow: hidden;
}
.face::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(
    115deg,
    transparent 35%,
    rgba(255, 255, 255, 0.42) 50%,
    transparent 65%
  );
  background-size: 260% 100%;
  animation: sheen 2.8s ease-in-out 1s infinite;
}
.face::before {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at 30% 18%,
    rgba(255, 255, 255, 0.35),
    transparent 55%
  );
}
.face svg {
  position: relative;
  z-index: 1;
  width: 52px;
  height: 52px;
  fill: none;
  stroke: #fff;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
  filter: drop-shadow(0 2px 8px rgba(0, 0, 0, 0.25));
}
.face svg path {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: draw 1s ease-out 0.35s forwards;
}
.name {
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.01em;
  background: linear-gradient(
    90deg,
    var(--loader-name-from) 0 35%,
    var(--loader-name-via) 50%,
    var(--loader-name-from) 65% 100%
  );
  background-size: 250% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation:
    rise 0.6s ease-out 0.6s both,
    shimmer 3.2s ease-in-out 1.4s infinite;
}
.bar {
  position: relative;
  width: 220px;
  height: 5px;
  border-radius: 99px;
  background: var(--loader-track);
  overflow: hidden;
  animation: rise 0.5s ease-out 0.8s both;
}
.bar::after {
  content: "";
  position: absolute;
  inset: 0 auto 0 0;
  width: 42%;
  border-radius: inherit;
  background: linear-gradient(
    90deg,
    var(--loader-a3),
    var(--loader-a1),
    var(--loader-a2)
  );
  box-shadow: 0 0 14px var(--loader-a1);
  animation: slide 1.5s cubic-bezier(0.5, 0, 0.3, 1) infinite;
}
:global([dir="rtl"]) .bar::after {
  inset: 0 0 0 auto;
  animation-direction: reverse;
}
.msgs {
  position: relative;
  height: 20px;
  width: 260px;
  text-align: center;
  margin-top: -6px;
}
.msgs span {
  position: absolute;
  inset: 0;
  font-size: 13px;
  color: var(--loader-muted);
  opacity: 0;
  animation: msg 6s ease-in-out infinite;
}
.msgs span:nth-child(1) {
  animation-delay: 0.9s;
}
.msgs span:nth-child(2) {
  animation-delay: 2.9s;
}
.msgs span:nth-child(3) {
  animation-delay: 4.9s;
}
.app-loader.is-leaving {
  animation: leave 0.45s ease-in forwards;
}

/* Switch mode: opacity-only entrance, no tile pop-in replay */
.mode-switch .core,
.mode-switch .track,
.mode-switch .name,
.mode-switch .bar {
  animation: none;
  opacity: 1;
  transform: none;
}
.mode-switch .face svg path {
  animation: none;
  stroke-dashoffset: 0;
}
.mode-switch .chip {
  animation: spinr 14s linear infinite;
  opacity: 1;
}
.mode-switch .name {
  animation: shimmer 3.2s ease-in-out 0s infinite;
}
.mode-switch .bar::after {
  animation: slide 1.5s cubic-bezier(0.5, 0, 0.3, 1) infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes spinr {
  to {
    transform: rotate(-360deg);
  }
}
@keyframes drift1 {
  50% {
    transform: translate(120px, 90px) scale(1.15);
  }
}
@keyframes drift2 {
  50% {
    transform: translate(-140px, -80px) scale(1.1);
  }
}
@keyframes drift3 {
  50% {
    transform: translate(-160px, 120px) scale(0.9);
  }
}
@keyframes twinkle {
  0%,
  100% {
    opacity: 0;
    transform: scale(0.4);
  }
  50% {
    opacity: 0.9;
    transform: scale(1.2);
  }
}
@keyframes ripple {
  0% {
    opacity: 0.55;
    transform: scale(0.9);
  }
  100% {
    opacity: 0;
    transform: scale(2.5);
  }
}
@keyframes pop {
  from {
    opacity: 0;
    transform: scale(0.6);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
@keyframes tilt {
  0%,
  100% {
    transform: rotateY(-12deg) rotateX(7deg) translateY(0);
  }
  50% {
    transform: rotateY(12deg) rotateX(-5deg) translateY(-6px);
  }
}
@keyframes sheen {
  0% {
    background-position: 150% 0;
  }
  60%,
  100% {
    background-position: -50% 0;
  }
}
@keyframes draw {
  to {
    stroke-dashoffset: 0;
  }
}
@keyframes fadein {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes shimmer {
  0% {
    background-position: 120% 0;
  }
  60%,
  100% {
    background-position: -20% 0;
  }
}
@keyframes slide {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(250%);
  }
}
@keyframes msg {
  0% {
    opacity: 0;
    transform: translateY(8px);
  }
  6%,
  28% {
    opacity: 1;
    transform: none;
  }
  34%,
  100% {
    opacity: 0;
    transform: translateY(-8px);
  }
}
@keyframes leave {
  to {
    opacity: 0;
    transform: scale(1.06);
    filter: blur(10px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .blob,
  .spark,
  .ripple,
  .orbit,
  .orbit2,
  .chip,
  .tilt,
  .edge::before,
  .face::after,
  .name {
    animation: none !important;
  }
  .chip {
    opacity: 1;
  }
  .core {
    animation: none;
    opacity: 1;
  }
  .face svg path {
    animation: none;
    stroke-dashoffset: 0;
  }
  .name {
    background: none;
    color: var(--loader-text);
  }
  .msgs span:first-child {
    opacity: 1;
    animation: none;
  }
  .bar::after,
  .mode-switch .bar::after {
    animation: pl 1.6s ease-in-out infinite;
    width: 100%;
    opacity: 0.5;
  }
  @keyframes pl {
    50% {
      opacity: 1;
    }
  }
}
</style>
