"use strict";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let audioContext;
let sparkFrame;

function playSound(effect, enabled) {
  if (!enabled) return;
  try {
    audioContext ??= new AudioContext();
    const audio = audioContext;
    if (audio.state === "suspended") audio.resume().catch(() => {});
    const now = audio.currentTime;
    if (effect === "tear") {
      const length = Math.floor(audio.sampleRate * .23);
      const source = audio.createBufferSource();
      source.buffer = audio.createBuffer(1, length, audio.sampleRate);
      const samples = source.buffer.getChannelData(0);
      for (let index = 0; index < length; index++) samples[index] = (Math.random() * 2 - 1) * Math.sin(Math.PI * index / length);
      const filter = audio.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 930;
      const gain = audio.createGain();
      gain.gain.setValueAtTime(.065, now);
      gain.gain.exponentialRampToValueAtTime(.001, now + .23);
      source.connect(filter).connect(gain).connect(audio.destination);
      source.start();
      return;
    }
    const notes = effect === "ur" ? [440, 659.25, 880, 1318.5] :
      effect === "ssr" ? [440, 554.37, 880] : effect === "chest" ? [329.63, 493.88, 659.25] : [392];
    notes.forEach((frequency, index) => {
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      const start = now + index * .068;
      tone.type = index === 0 ? "triangle" : "sine";
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(.001, start);
      gain.gain.exponentialRampToValueAtTime(.075 / notes.length, start + .022);
      gain.gain.exponentialRampToValueAtTime(.001, start + .29);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + .32);
    });
  } catch {
    // The game also runs in browsers without Web Audio.
  }
}

function burst(tier, location = "center") {
  if (reduced.matches) return;
  const canvas = document.getElementById("particle-view");
  const screen = canvas.getBoundingClientRect();
  if (!screen.width || !screen.height) return;
  cancelAnimationFrame(sparkFrame);
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(screen.width * scale);
  canvas.height = Math.round(screen.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  const color = tier === 4 ? [185, 153, 255] : tier === 3 ? [245, 201, 120] : [152, 230, 210];
  const size = tier >= 3 ? 72 : 26;
  const start = performance.now();
  const origin = [screen.width / 2, screen.height * (location === "seam" ? .3 : .43)];
  const dots = Array.from({ length: size }, (_, index) => {
    const angle = 2 * Math.PI * (index / size + Math.random() * .1);
    const speed = Math.random() * 3.8 + 1;
    return {
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1.7,
      life: .44 + Math.random() * .56, radius: .65 + Math.random() * 2.3,
      hue: tier === 4 && index % 3 === 0 ? [94, 234, 225] : color
    };
  });
  const total = tier >= 3 ? 1100 : 540;
  const paint = now => {
    const progress = (now - start) / total;
    ctx.clearRect(0, 0, screen.width, screen.height);
    if (progress >= 1) return;
    for (const dot of dots) {
      if (progress > dot.life) continue;
      const t = progress * total / 11;
      const x = origin[0] + dot.vx * t;
      const y = origin[1] + dot.vy * t + .02 * t * t;
      const alpha = (1 - progress / dot.life) * .85;
      ctx.fillStyle = `rgba(${dot.hue.join(",")},${alpha})`;
      ctx.fillRect(x, y, dot.radius * 1.5, dot.radius);
    }
    sparkFrame = requestAnimationFrame(paint);
  };
  sparkFrame = requestAnimationFrame(paint);
}

function motionPause(ms) {
  return new Promise(resolve => setTimeout(resolve, reduced.matches ? 22 : ms));
}

function animatePackToTray(button) {
  if (reduced.matches) return;
  const origin = button.closest(".market-pack")?.querySelector(".foil-mini") ?? button;
  const destination = document.querySelector('[data-nav="station"]');
  if (!destination) return;
  const a = origin.getBoundingClientRect();
  const b = destination.getBoundingClientRect();
  const copy = origin.cloneNode(true);
  copy.classList.add("fly-pack");
  copy.style.setProperty("--fly-x", `${a.x}px`);
  copy.style.setProperty("--fly-y", `${a.y}px`);
  copy.style.setProperty("--fly-w", `${a.width}px`);
  copy.style.setProperty("--fly-h", `${a.height}px`);
  document.body.append(copy);
  const flight = copy.animate([
    { transform: "rotate(-7deg) scale(1)", opacity: .95 },
    { transform: `translate(${b.x - a.x}px,${b.y - a.y}px) rotate(22deg) scale(.16)`, opacity: .1 }
  ], { duration: 580, easing: "cubic-bezier(.4,.04,.2,1)" });
  flight.finished.then(() => copy.remove(), () => copy.remove());
}

function attachFoilGesture(stage, onOpen) {
  let grip;
  stage.addEventListener("pointerdown", event => {
    const button = event.target.closest(".foil-action[data-tear]");
    if (!button || (event.button !== 0 && event.pointerType === "mouse")) return;
    grip = { id: event.pointerId, button, start: event.clientX, width: button.clientWidth, pixels: 0, target: button.closest(".pack-rig") };
    button.setPointerCapture(event.pointerId);
  });
  stage.addEventListener("pointermove", event => {
    if (!grip || event.pointerId !== grip.id) {
      if (event.pointerType !== "mouse") return;
      const packet = event.target.closest(".pack-rig");
      if (!packet || packet.dataset.phase !== "ready") return;
      const box = packet.getBoundingClientRect();
      packet.style.setProperty("--glint", `${(event.clientX - box.x) / box.width * 100}%`);
      packet.style.setProperty("--tilt", `${((event.clientX - box.x) / box.width - .5) * 13}deg`);
      return;
    }
    grip.pixels = event.clientX - grip.start;
    const fraction = Math.max(0, Math.min(grip.pixels / grip.width, .98));
    grip.target.style.setProperty("--drag", `${fraction * 100}%`);
    grip.target.style.setProperty("--grip-skew", `${fraction * 3}deg`);
    if (grip.pixels > 12) grip.target.dataset.dragging = "yes";
  });
  function release(event, cancelled = false) {
    if (!grip || grip.id !== event.pointerId) return;
    const released = grip;
    grip = null;
    const { target, pixels, width, button } = released;
    target.dataset.dragging = "no";
    if (!cancelled && pixels >= Math.max(55, width * .33)) {
      stage.dataset.suppressPress = "1";
      onOpen(button);
      setTimeout(() => delete stage.dataset.suppressPress, 200);
    } else {
      target.style.setProperty("--drag", "0%");
      target.style.setProperty("--grip-skew", "0deg");
      if (Math.abs(pixels) >= 12) {
        stage.dataset.suppressPress = "1";
        setTimeout(() => delete stage.dataset.suppressPress, 200);
      }
    }
  }
  stage.addEventListener("pointerup", event => release(event));
  stage.addEventListener("pointercancel", event => release(event, true));
  stage.addEventListener("pointerleave", () => stage.querySelector(".pack-rig")?.style.setProperty("--tilt", "0deg"));
}
