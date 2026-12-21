/**
 * ============================================================================
 *  CONFIGURACIÓN FÁCIL — PERSONALIZA TU EXPERIENCIA NAVIDEÑA AQUÍ
 * ============================================================================
 *  Puedes cambiar estos valores directamente o pasar parámetros en la URL:
 *  index.html?nombre=Sofía&titulo=Feliz%20Navidad&mensaje=Te%20Amo
 */
const CONFIG = {
  nombre: "Mi Amor",             // Nombre de tu persona especial
  titulo: "Feliz Navidad",       // Mensaje principal
  mensaje: "Te Amo",             // Mensaje secundario
  velocidad: 1,                  // 1 = normal, 1.3 = más rápida, 0.8 = más lenta
  duracionExperiencia: 16500,    // Duración base en ms (Escenas 1 a 6)
  mostrarNombre: true,           // true para mostrar el nombre debajo
  sonidoInicial: true,           // true para iniciar con música y efectos
  coloresLuces: [
    "#fff4c8", // Blanco cálido
    "#ffd166", // Dorado champán
    "#ff4d5e", // Rojo rubí
    "#54aaff", // Azul zafiro
    "#4ee69a", // Verde esmeralda
    "#ff9f43"  // Ámbar suave
  ],
  particulasNieve: 190           // Densidad de copos de nieve
};

/* Permitir sobrescribir textos fácilmente mediante parámetros de URL */
(() => {
  const params = new URLSearchParams(window.location.search);
  if (params.has("nombre") && params.get("nombre").trim()) {
    CONFIG.nombre = params.get("nombre").trim().slice(0, 42);
  }
  if (params.has("titulo") && params.get("titulo").trim()) {
    CONFIG.titulo = params.get("titulo").trim().slice(0, 36);
  }
  if (params.has("mensaje") && params.get("mensaje").trim()) {
    CONFIG.mensaje = params.get("mensaje").trim().slice(0, 40);
  }
  if (params.has("velocidad")) {
    const v = parseFloat(params.get("velocidad"));
    if (!Number.isNaN(v) && v >= 0.4 && v <= 2.5) CONFIG.velocidad = v;
  }
})();

/* ============================================================================
 *  UTILIDADES MATEMÁTICAS Y DE EASING
 * ============================================================================ */
const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rangeProgress = (t, start, end) => clamp((t - start) / (end - start));

const Ease = {
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  outQuart: (t) => 1 - Math.pow(1 - t, 4),
  outExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  outBack: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  outElasticSoft: (t) => {
    if (t === 0 || t === 1) return t;
    const c4 = (2 * Math.PI) / 3.4;
    return Math.pow(2, -8.5 * t) * Math.sin((t * 8.5 - 0.75) * c4) + 1;
  },
  inQuad: (t) => t * t
};

/* Generador pseudoaleatorio determinista para un árbol armonioso en cada recarga */
function createRng(seed = 20261225) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/* ============================================================================
 *  MOTOR DE AUDIO PROCEDURAL (WEB AUDIO API — SIN ARCHIVOS EXTERNOS)
 *  Cajita de música romántica + efectos sincronizados para cada escena.
 * ============================================================================ */
class HolidayAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.delayNode = null;
    this.delayFeedback = null;
    this.isMuted = !CONFIG.sonidoInicial;
    this.isPlayingMelody = false;
    this.melodyTimers = [];
    this.noteIndex = 0;

    // Arreglo delicado en Fa mayor de "Noche de Paz" (dominio público)
    this.melody = [
      // Frase 1
      { f: 392.0, d: 1.05, b: 174.61 }, // G4
      { f: 440.0, d: 0.38 },            // A4
      { f: 392.0, d: 0.75 },            // G4
      { f: 329.63, d: 2.05 },           // E4
      // Frase 2
      { f: 392.0, d: 1.05, b: 196.0 },  // G4
      { f: 440.0, d: 0.38 },            // A4
      { f: 392.0, d: 0.75 },            // G4
      { f: 329.63, d: 2.05 },           // E4
      // Frase 3
      { f: 587.33, d: 1.4, b: 233.08 }, // D5
      { f: 587.33, d: 0.72 },           // D5
      { f: 493.88, d: 2.1, b: 196.0 },  // B4
      // Frase 4
      { f: 523.25, d: 1.4, b: 174.61 }, // C5
      { f: 523.25, d: 0.72 },           // C5
      { f: 392.0, d: 2.1, b: 130.81 },  // G4
      // Frase 5
      { f: 440.0, d: 1.4, b: 146.83 },  // A4
      { f: 440.0, d: 0.72 },            // A4
      { f: 523.25, d: 1.05 },           // C5
      { f: 493.88, d: 0.38 },           // B4
      { f: 440.0, d: 0.75 },            // A4
      { f: 392.0, d: 1.05, b: 174.61 }, // G4
      { f: 440.0, d: 0.38 },            // A4
      { f: 392.0, d: 0.75 },            // G4
      { f: 329.63, d: 2.1 },            // E4
      // Frase 6 (clímax dulce)
      { f: 587.33, d: 1.4, b: 196.0 },  // D5
      { f: 587.33, d: 0.72 },           // D5
      { f: 659.25, d: 1.05 },           // E5
      { f: 587.33, d: 0.38 },           // D5
      { f: 493.88, d: 0.75 },           // B4
      { f: 523.25, d: 2.05, b: 130.81 },// C5
      { f: 659.25, d: 2.15 },           // E5
      // Resolución
      { f: 523.25, d: 1.05, b: 130.81 },// C5
      { f: 392.0, d: 0.38 },            // G4
      { f: 329.63, d: 0.75 },           // E4
      { f: 392.0, d: 1.05, b: 196.0 },  // G4
      { f: 349.23, d: 0.38 },           // F4
      { f: 293.66, d: 0.75 },           // D4
      { f: 261.63, d: 3.1, b: 130.81 }  // C4
    ];
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.isMuted ? 0 : 0.42;

      // Eco suave tipo sala de cristal / catedral
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.34;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.28;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = "lowpass";
      delayFilter.frequency.value = 2600;

      this.master.connect(this.ctx.destination);
      this.master.connect(this.delayNode);
      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.ctx.destination);
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(muted ? 0 : 0.42, now, 0.08);
    }
  }

  toggleMute() {
    this.ensureContext();
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  /** Nota tipo cajita de música / celesta */
  playChime(freq, duration = 1.6, volume = 0.14, delay = 0) {
    if (!this.ensureContext() || this.isMuted) return;
    const now = this.ctx.currentTime + delay;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, now);

    // Armónico cristalino suave
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2, now);
    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.22, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.45);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.master);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  /** Pad cálido suave de fondo */
  playPad(freq, duration = 3.2, volume = 0.045) {
    if (!this.ensureContext() || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(640, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

    osc.start(now);
    osc.stop(now + duration + 0.1);
  }

  /** Arpegio ascendente mágico */
  playSparkleSweep(notes, step = 0.065, volume = 0.08) {
    if (!this.ensureContext() || this.isMuted) return;
    notes.forEach((f, i) => {
      this.playChime(f, 1.35, volume * (0.85 + 0.15 * Math.sin(i)), i * step);
    });
  }

  /** Explosión luminosa de la estrella (Escena 4) */
  playStarburstSwell() {
    if (!this.ensureContext() || this.isMuted) return;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    this.playPad(130.81, 4.4, 0.08);
    this.playPad(261.63, 4.0, 0.05);
    chord.forEach((f, idx) => {
      this.playChime(f, 2.8, 0.095, idx * 0.055);
    });
  }

  /** Acorde cálido de cierre para el mensaje romántico (Escena 6) */
  playRomanticChord() {
    if (!this.ensureContext() || this.isMuted) return;
    this.playPad(174.61, 4.2, 0.055);
    this.playSparkleSweep([523.25, 659.25, 783.99, 987.77, 1046.5], 0.11, 0.065);
  }

  startMelody() {
    this.stopMelody();
    if (!this.ensureContext()) return;
    this.isPlayingMelody = true;
    this.noteIndex = 0;

    const scheduleNext = () => {
      if (!this.isPlayingMelody) return;
      const n = this.melody[this.noteIndex];
      const tempoScale = 0.88;
      if (!this.isMuted) {
        this.playChime(n.f * 2, Math.max(1.2, n.d * 1.45), 0.068, 0);
        this.playChime(n.f, Math.max(1.0, n.d * 1.25), 0.05, 0);
        if (n.b) this.playPad(n.b, Math.max(2.6, n.d * 2.4), 0.042);
      }
      this.noteIndex = (this.noteIndex + 1) % this.melody.length;
      const pause = this.noteIndex === 0 ? 1800 : 0;
      const timer = window.setTimeout(scheduleNext, n.d * 1000 * tempoScale + pause);
      this.melodyTimers.push(timer);
    };

    const startTimer = window.setTimeout(scheduleNext, 350);
    this.melodyTimers.push(startTimer);
  }

  stopMelody() {
    this.isPlayingMelody = false;
    this.melodyTimers.forEach((id) => window.clearTimeout(id));
    this.melodyTimers = [];
  }
}

/* ============================================================================
 *  APLICACIÓN PRINCIPAL: MOTOR VISUAL 3D EN CANVAS 2D
 * ============================================================================ */
class ChristmasExperience {
  constructor() {
    this.stage = document.getElementById("stage");
    this.canvas = document.getElementById("sceneCanvas");
    this.ctx = this.canvas.getContext("2d", { alpha: false });

    // Referencias DOM
    this.introOverlay = document.getElementById("introOverlay");
    this.startBtn = document.getElementById("startBtn");
    this.controls = document.getElementById("controls");
    this.replayBtn = document.getElementById("replayBtn");
    this.soundBtn = document.getElementById("soundBtn");
    this.soundLabel = document.getElementById("soundLabel");
    this.progressTrack = document.getElementById("progressTrack");
    this.progressFill = document.getElementById("progressFill");
    this.romanticMessage = document.getElementById("romanticMessage");
    this.messageAura = document.getElementById("messageAura");
    this.titleText = document.getElementById("titleText");
    this.subtitleText = document.getElementById("subtitleText");
    this.nameWrap = document.getElementById("nameWrap");
    this.messageName = document.getElementById("messageName");

    this.audio = new HolidayAudioEngine();

    // Dimensiones y geometría responsiva
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.layout = {};

    // Estado de reproducción
    this.hasStarted = false;
    this.elapsed = 0;          // tiempo de la experiencia en segundos (escalado por CONFIG.velocidad)
    this.idleClock = 0;        // reloj continuo para nieve/estrellas antes y después de iniciar
    this.lastFrameTime = 0;
    this.rafId = null;

    // Bandera de eventos únicos (audio + explosiones)
    this.triggers = {};

    // Sprites pre-renderizados en memoria (máximo rendimiento 60fps)
    this.glowSprites = new Map();
    this.sparkleSprite = null;
    this.moonCanvas = null;

    // Colecciones procedurales
    this.skyStars = [];
    this.distantTrees = [];
    this.distantLights = [];
    this.snowflakes = [];
    this.shootingStarsBg = [];
    this.nextBgMeteor = 6;

    // Geometría 3D del árbol
    this.branches = [];
    this.treeLights = [];
    this.ornaments = [];
    this.garlandPoints = [];
    this.ribbonSegments = [];
    this.sparkleSpots = [];
    this.gifts = [];

    // Partículas dinámicas
    this.spiralEmbers = [];
    this.starburstRays = [];
    this.starburstSparks = [];
    this.ambientMotes = [];
    this.interactiveSparks = [];
    this.giftPuffs = [];

    // Línea de tiempo base en segundos (con CONFIG.velocidad === 1)
    this.timeline = {
      introEnd: 2.2,
      treeStart: 2.0,
      treeEnd: 7.4,
      decoStart: 6.7,
      decoEnd: 9.8,
      starStart: 9.6,
      starEnd: 11.9,
      giftsStart: 11.4,
      giftsEnd: 13.7,
      messageStart: 13.2,
      fullEnd: CONFIG.duracionExperiencia / 1000
    };

    this.applyConfigText();
    this.buildSprites();
    this.updateSoundUI();
    this.handleResize();
    this.generateSkyAndLandscape();
    this.generateTreeGeometry();
    this.generateGifts();
    this.bindEvents();

    // Arranca el bucle ambiente inmediatamente para que la portada ya brille
    this.lastFrameTime = performance.now();
    this.loop(this.lastFrameTime);
  }

  /* --------------------------------------------------------------------------
   *  CONFIGURACIÓN Y EVENTOS
   * -------------------------------------------------------------------------- */
  applyConfigText() {
    this.titleText.textContent = CONFIG.titulo;
    this.subtitleText.textContent = CONFIG.mensaje;
    if (CONFIG.mostrarNombre && CONFIG.nombre && CONFIG.nombre.trim()) {
      this.messageName.textContent = CONFIG.nombre.trim();
      this.nameWrap.classList.remove("is-hidden");
    } else {
      this.nameWrap.classList.add("is-hidden");
    }
    document.title = `${CONFIG.titulo} — ${CONFIG.nombre || "Para Ti"}`;
  }

  bindEvents() {
    window.addEventListener("resize", () => this.handleResize());

    this.startBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.startExperience();
    });

    this.replayBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.restartExperience();
    });

    this.soundBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.audio.toggleMute();
      this.updateSoundUI();
    });

    // Interacción mágica: tocar o hacer clic crea destellos dorados
    const spawnTouchMagic = (clientX, clientY) => {
      if (!this.hasStarted) return;
      this.spawnInteractiveBurst(clientX, clientY);
      if (!this.audio.isMuted && this.elapsed > 1.5) {
        const chimePool = [783.99, 880, 1046.5, 1174.66, 1318.5];
        const note = chimePool[Math.floor(Math.random() * chimePool.length)];
        this.audio.playChime(note, 1.1, 0.045);
      }
    };

    this.stage.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button") || !this.hasStarted) return;
      spawnTouchMagic(e.clientX, e.clientY);
    });
  }

  updateSoundUI() {
    const muted = this.audio.isMuted;
    this.soundBtn.classList.toggle("is-muted", muted);
    this.soundBtn.setAttribute("aria-pressed", String(!muted));
    this.soundBtn.setAttribute("aria-label", muted ? "Activar sonido" : "Desactivar sonido");
    this.soundLabel.textContent = muted ? "Silencio" : "Sonido";
  }

  startExperience() {
    this.hasStarted = true;
    this.stage.classList.add("is-running");
    this.introOverlay.classList.add("is-hidden");
    this.controls.classList.add("is-visible");
    this.progressTrack.classList.add("is-visible");

    this.audio.ensureContext();
    this.audio.setMuted(this.audio.isMuted);
    this.audio.startMelody();
    this.updateSoundUI();

    this.resetTimelineState();
  }

  restartExperience() {
    this.audio.stopMelody();
    this.audio.startMelody();
    this.resetTimelineState();
  }

  resetTimelineState() {
    this.elapsed = 0;
    this.triggers = {};
    this.spiralEmbers = [];
    this.starburstRays = [];
    this.starburstSparks = [];
    this.ambientMotes = [];
    this.giftPuffs = [];
    this.interactiveSparks = [];

    // Reiniciar clases del mensaje romántico con reflow forzado para repetir transición limpia
    this.romanticMessage.classList.remove("is-visible");
    this.messageAura.classList.remove("is-visible");
    void this.romanticMessage.offsetWidth;

    this.progressTrack.classList.add("is-visible");
    this.progressTrack.classList.remove("is-done");
    this.progressFill.style.width = "0%";
  }

  /* --------------------------------------------------------------------------
   *  LAYOUT RESPONSIVO (MÓVIL, TABLET Y ESCRITORIO)
   * -------------------------------------------------------------------------- */
  handleResize() {
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const isPortrait = this.h > this.w * 1.05;
    const isShort = this.h < 640;

    // Altura y base del árbol perfectamente centrados con espacio generoso para el mensaje superior
    const horizonY = isPortrait ? this.h * 0.805 : isShort ? this.h * 0.86 : this.h * 0.85;
    const treeBaseY = horizonY + Math.min(this.h * 0.05, 40);

    const maxTreeHByHeight = isPortrait ? this.h * 0.49 : isShort ? this.h * 0.46 : this.h * 0.48;
    const maxTreeHByWidth = this.w * (isPortrait ? 0.94 : 0.68);
    const treeH = Math.min(maxTreeHByHeight, maxTreeHByWidth);
    const treeRadius = treeH * (isPortrait ? 0.42 : 0.435);
    const treeTopY = treeBaseY - treeH;

    // Posición de la luna en la parte superior derecha (sin invadir el texto ni el árbol)
    const moonR = clamp(Math.min(this.w, this.h) * (isPortrait ? 0.066 : 0.054), 24, 50);
    const moonX = isPortrait ? this.w * 0.84 : this.w * 0.81;
    const moonY = isPortrait ? Math.max(moonR + 30, this.h * 0.215) : Math.max(moonR + 28, this.h * 0.18);

    this.layout = {
      isPortrait,
      horizonY,
      treeX: this.w * 0.5,
      treeBaseY,
      treeTopY,
      treeH,
      treeRadius,
      moonX,
      moonY,
      moonR,
      starSize: clamp(treeH * 0.098, 25, 48)
    };

    // Reposicionar copos y paisaje si cambia el tamaño
    if (this.skyStars.length > 0) {
      this.generateSkyAndLandscape();
    }
  }

  /* --------------------------------------------------------------------------
   *  SPRITES PRE-RENDERIZADOS (RENDIMIENTO ULTRA FLUIDO)
   * -------------------------------------------------------------------------- */
  buildSprites() {
    // Sprites radiales de brillo para cada color de luz
    const allColors = [...new Set([...CONFIG.coloresLuces, "#fffaf0", "#ffd97d", "#ff3b5c", "#f5f7ff"])];
    allColors.forEach((hex) => {
      const s = 64;
      const off = document.createElement("canvas");
      off.width = s;
      off.height = s;
      const c = off.getContext("2d");
      const { r, g, b } = hexToRgb(hex);
      const grad = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.16, `rgba(${Math.min(255, r + 40)},${Math.min(255, g + 40)},${Math.min(255, b + 40)},0.92)`);
      grad.addColorStop(0.42, `rgba(${r},${g},${b},0.36)`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      c.fillStyle = grad;
      c.fillRect(0, 0, s, s);
      this.glowSprites.set(hex, off);
    });

    // Sprite de destello en forma de estrella de 4 puntas
    const sp = 64;
    const sc = document.createElement("canvas");
    sc.width = sp;
    sc.height = sp;
    const sctx = sc.getContext("2d");
    const cx = sp / 2;
    const gGlow = sctx.createRadialGradient(cx, cx, 0, cx, cx, cx * 0.72);
    gGlow.addColorStop(0, "rgba(255,252,238,0.95)");
    gGlow.addColorStop(0.28, "rgba(255,222,140,0.42)");
    gGlow.addColorStop(1, "rgba(255,210,120,0)");
    sctx.fillStyle = gGlow;
    sctx.beginPath();
    sctx.arc(cx, cx, cx * 0.72, 0, Math.PI * 2);
    sctx.fill();

    sctx.fillStyle = "#fffdf5";
    sctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? cx * 0.96 : cx * 0.14;
      const px = cx + Math.cos(ang) * rad;
      const py = cx + Math.sin(ang) * rad;
      if (i === 0) sctx.moveTo(px, py);
      else sctx.lineTo(px, py);
    }
    sctx.closePath();
    sctx.fill();
    this.sparkleSprite = sc;

    // Textura lunar realista con cráteres sutiles
    const ms = 160;
    const mc = document.createElement("canvas");
    mc.width = ms;
    mc.height = ms;
    const mctx = mc.getContext("2d");
    const r = ms * 0.44;
    const mcx = ms / 2;

    const moonGrad = mctx.createRadialGradient(mcx - r * 0.28, mcx - r * 0.28, r * 0.08, mcx, mcx, r);
    moonGrad.addColorStop(0, "#ffffff");
    moonGrad.addColorStop(0.55, "#eef4ff");
    moonGrad.addColorStop(0.86, "#d7e3f7");
    moonGrad.addColorStop(1, "#b8cbe8");
    mctx.fillStyle = moonGrad;
    mctx.beginPath();
    mctx.arc(mcx, mcx, r, 0, Math.PI * 2);
    mctx.fill();

    // Mares y cráteres delicados
    mctx.save();
    mctx.beginPath();
    mctx.arc(mcx, mcx, r, 0, Math.PI * 2);
    mctx.clip();
    const craters = [
      { x: -0.22, y: -0.14, rad: 0.26, a: 0.08 },
      { x: 0.18, y: 0.2, rad: 0.22, a: 0.07 },
      { x: 0.24, y: -0.26, rad: 0.14, a: 0.06 },
      { x: -0.32, y: 0.28, rad: 0.16, a: 0.065 },
      { x: 0.0, y: -0.05, rad: 0.11, a: 0.055 },
      { x: -0.08, y: 0.4, rad: 0.12, a: 0.05 }
    ];
    craters.forEach((cr) => {
      const cg = mctx.createRadialGradient(
        mcx + cr.x * r,
        mcx + cr.y * r,
        0,
        mcx + cr.x * r,
        mcx + cr.y * r,
        cr.rad * r
      );
      cg.addColorStop(0, `rgba(130, 152, 188, ${cr.a})`);
      cg.addColorStop(0.8, `rgba(130, 152, 188, ${cr.a * 0.45})`);
      cg.addColorStop(1, "rgba(130, 152, 188, 0)");
      mctx.fillStyle = cg;
      mctx.beginPath();
      mctx.arc(mcx + cr.x * r, mcx + cr.y * r, cr.rad * r, 0, Math.PI * 2);
      mctx.fill();
    });
    mctx.restore();
    this.moonCanvas = mc;
  }

  /* --------------------------------------------------------------------------
   *  GENERACIÓN DEL CIELO, BOSQUE LEJANO Y NIEVE
   * -------------------------------------------------------------------------- */
  generateSkyAndLandscape() {
    const rng = createRng(991122);

    // Estrellas del cielo
    const starCount = Math.round(clamp((this.w * this.h) / 5200, 110, 210));
    this.skyStars = [];
    for (let i = 0; i < starCount; i++) {
      const yNorm = Math.pow(rng(), 0.78) * 0.9;
      this.skyStars.push({
        x: rng() * this.w,
        y: yNorm * this.layout.horizonY,
        r: rng() < 0.14 ? 1.5 + rng() * 1.1 : 0.55 + rng() * 1.0,
        baseAlpha: 0.35 + rng() * 0.6,
        phase: rng() * Math.PI * 2,
        speed: 0.7 + rng() * 2.1,
        tint: rng() < 0.22 ? "#ffe8b8" : rng() < 0.4 ? "#cde2ff" : "#ffffff",
        cross: rng() < 0.08
      });
    }

    // Siluetas de pinos lejanos en el horizonte (izquierda y derecha, dejando centro libre)
    this.distantTrees = [];
    const treeCount = Math.max(22, Math.round(this.w / 34));
    for (let i = 0; i < treeCount; i++) {
      const xNorm = i / (treeCount - 1) + (rng() - 0.5) * 0.03;
      const distFromCenter = Math.abs(xNorm - 0.5);
      // Más altos hacia los extremos, despejando el centro para el árbol protagonista
      const heightFactor = distFromCenter < 0.16 ? 0.35 + rng() * 0.28 : 0.55 + rng() * 0.78;
      this.distantTrees.push({
        x: xNorm * this.w,
        h: (26 + rng() * 44) * heightFactor * (this.layout.isPortrait ? 0.85 : 1.05),
        w: (14 + rng() * 18) * heightFactor,
        layer: rng() < 0.45 ? 0 : 1,
        alpha: rng() < 0.45 ? 0.55 : 0.82
      });
    }
    this.distantTrees.sort((a, b) => a.layer - b.layer);

    // Pequeñas luces cálidas lejanas (como aldea navideña / guirnalda distante en el video)
    this.distantLights = [];
    const dlCount = Math.round(clamp(this.w / 46, 14, 34));
    for (let i = 0; i < dlCount; i++) {
      const side = i % 2 === 0 ? rng() * 0.34 : 0.66 + rng() * 0.34;
      this.distantLights.push({
        x: side * this.w,
        y: this.layout.horizonY - rng() * 24 + 4,
        r: 1.3 + rng() * 1.9,
        phase: rng() * Math.PI * 2,
        speed: 1.0 + rng() * 2.2,
        color: rng() < 0.7 ? "#ffcf75" : rng() < 0.86 ? "#ff7675" : "#74b9ff"
      });
    }

    // Copos de nieve en 3 capas de profundidad (paralaje)
    const count = Math.round(CONFIG.particulasNieve * (this.w < 600 ? 0.82 : 1));
    this.snowflakes = [];
    for (let i = 0; i < count; i++) {
      const depth = rng(); // 0 = lejano, 1 = cercano
      const layer = depth < 0.55 ? 0 : depth < 0.86 ? 1 : 2;
      this.snowflakes.push({
        x: rng() * this.w,
        y: rng() * this.h,
        r: layer === 0 ? 0.8 + rng() * 1.1 : layer === 1 ? 1.5 + rng() * 1.6 : 2.8 + rng() * 2.6,
        vy: layer === 0 ? 18 + rng() * 16 : layer === 1 ? 34 + rng() * 26 : 58 + rng() * 34,
        vx: -8 + rng() * 16,
        swayAmp: 0.4 + rng() * (layer === 2 ? 1.9 : 1.1),
        swaySpeed: 0.5 + rng() * 1.4,
        phase: rng() * Math.PI * 2,
        alpha: layer === 0 ? 0.32 + rng() * 0.25 : layer === 1 ? 0.55 + rng() * 0.3 : 0.36 + rng() * 0.26,
        layer
      });
    }
  }

  /* --------------------------------------------------------------------------
   *  GENERACIÓN 3D PROCEDURAL DEL ÁRBOL, LUCES, ESFERAS Y GUIRNALDAS
   * -------------------------------------------------------------------------- */
  getConeRadiusFactor(u) {
    // Perfil natural con niveles ligeramente escalonados como abeto real
    const tiers = 11.5;
    const wave = 0.87 + 0.13 * Math.pow(Math.sin(u * tiers * Math.PI), 2);
    const taper = Math.pow(1 - clamp(u, 0, 1), 0.92);
    return Math.max(0.015, taper * wave);
  }

  generateTreeGeometry() {
    const rng = createRng(773311);
    this.branches = [];
    this.treeLights = [];
    this.ornaments = [];
    this.garlandPoints = [];
    this.ribbonSegments = [];
    this.sparkleSpots = [];

    // 1. Ramas y racimos de agujas de pino (2,850 elementos en volumen 3D frondoso)
    const branchCount = 2850;
    for (let i = 0; i < branchCount; i++) {
      // Más densidad en la parte inferior y media donde el radio es mayor
      const uRaw = 1 - Math.pow(rng(), 0.72);
      const u = 0.025 + uRaw * 0.965;
      const angle = rng() * Math.PI * 2;
      const coneR = this.getConeRadiusFactor(u);
      const shell = 0.14 + Math.pow(rng(), 0.44) * 0.88; // interior oscuro + exterior frondoso
      const rNorm = coneR * shell;

      // Color según profundidad y altura (sombra interior profunda + esmeralda + puntas escarchadas)
      const sinA = Math.sin(angle); // >0 al frente, <0 atrás
      const lightBias = clamp(shell * 0.72 + (sinA * 0.22 + 0.12) + u * 0.12, 0, 1);

      let col;
      if (shell < 0.48) {
        col = `rgb(${Math.round(4 + lightBias * 8)}, ${Math.round(22 + lightBias * 20)}, ${Math.round(14 + lightBias * 12)})`;
      } else if (shell < 0.82) {
        col = `rgb(${Math.round(9 + lightBias * 16)}, ${Math.round(48 + lightBias * 38)}, ${Math.round(26 + lightBias * 20)})`;
      } else {
        col = `rgb(${Math.round(18 + lightBias * 26)}, ${Math.round(72 + lightBias * 48)}, ${Math.round(40 + lightBias * 26)})`;
      }

      // Algunas ramas exteriores con toque sutil de escarcha bajo la luna
      const isFrosted = shell > 0.85 && rng() < 0.3;
      const frostAlpha = isFrosted ? 0.14 + rng() * 0.22 : 0;

      // Reducir largo en la base para un borde inferior limpio y natural
      const skirtTaper = u < 0.08 ? lerp(0.62, 1, (u - 0.025) / 0.055) : 1;

      this.branches.push({
        u,
        angle,
        rNorm,
        shell,
        needles: 4 + Math.floor(rng() * 3),
        lenNorm: (0.036 + rng() * 0.034) * (0.48 + (1 - u) * 0.52) * skirtTaper,
        droop: 0.14 + rng() * 0.24,
        spread: 0.46 + rng() * 0.48,
        tiltJitter: (rng() - 0.5) * 0.32,
        color: col,
        frostAlpha,
        zKey: sinA * rNorm
      });
    }
    // Ordenar de atrás hacia adelante por profundidad z
    this.branches.sort((a, b) => a.zKey - b.zKey);

    // 2. Luces navideñas (195 focos balanceados para evitar sobreexposición en la punta)
    const palette = CONFIG.coloresLuces;
    const lightCount = 195;
    for (let i = 0; i < lightCount; i++) {
      const t = i / (lightCount - 1);
      const u = 0.055 + Math.pow(t, 0.78) * 0.855 + (rng() - 0.5) * 0.022;
      const angle = t * Math.PI * 2 * 12.8 + (rng() - 0.5) * 0.65;
      const rNorm = this.getConeRadiusFactor(u) * (0.86 + rng() * 0.19);

      // En el video predominan el dorado cálido y blanco cálido con acentos de color
      const color = rng() < 0.54 ? (rng() < 0.6 ? palette[0] : palette[1]) : palette[Math.floor(rng() * palette.length)];

      // Reducir tamaño suavemente en el tercio superior para mantener contraste esmeralda
      const topScale = u > 0.72 ? lerp(1, 0.62, (u - 0.72) / 0.22) : 1;

      this.treeLights.push({
        u: clamp(u, 0.04, 0.92),
        angle,
        rNorm,
        color,
        size: (0.62 + rng() * 0.62) * topScale,
        phase: rng() * Math.PI * 2,
        speed: 1.5 + rng() * 3.1,
        depth: Math.sin(angle)
      });
    }

    // 3. Esferas decorativas 3D (rojas, doradas y plateadas)
    const ornamentStyles = [
      { type: "red", main: "#e6243e", light: "#ff8da0", dark: "#690717", cap: "#f2cb6b" },
      { type: "gold", main: "#f1be49", light: "#fff3c4", dark: "#8c5b11", cap: "#ffe6a3" },
      { type: "silver", main: "#ced8e6", light: "#ffffff", dark: "#5f6e85", cap: "#e8eef7" }
    ];
    const ornCount = 64;
    for (let i = 0; i < ornCount; i++) {
      const t = i / (ornCount - 1);
      const u = 0.05 + Math.pow(t, 0.82) * 0.83 + (rng() - 0.5) * 0.02;
      const angle = i * 2.39996 + rng() * 0.35; // ángulo áureo para distribución perfecta
      const sinA = Math.sin(angle);
      const rNorm = this.getConeRadiusFactor(u) * (0.94 + rng() * 0.08);
      const styleIdx = rng() < 0.44 ? 0 : rng() < 0.78 ? 1 : 2;
      this.ornaments.push({
        u: clamp(u, 0.04, 0.9),
        angle,
        rNorm,
        sizeNorm: 0.017 + rng() * 0.014,
        style: ornamentStyles[styleIdx],
        revealOrder: clamp(u * 0.85 + rng() * 0.15),
        sparklePhase: rng() * Math.PI * 2,
        depth: sinA * rNorm
      });
    }
    this.ornaments.sort((a, b) => a.depth - b.depth);

    // 4. Guirnalda dorada luminosa (espiral continua de cuentas y luz)
    const garlandSteps = 260;
    const garlandTurns = 6.2;
    for (let i = 0; i <= garlandSteps; i++) {
      const t = i / garlandSteps;
      const u = 0.055 + t * 0.885;
      const angle = t * Math.PI * 2 * garlandTurns + 0.6;
      // Ligera caída catenaria natural entre vueltas
      const droopOffset = Math.sin(angle * 2) * 0.01;
      const rNorm = this.getConeRadiusFactor(u) * 1.025;
      this.garlandPoints.push({
        t,
        u: clamp(u - droopOffset, 0.03, 0.96),
        angle,
        rNorm,
        twinkle: rng() * Math.PI * 2
      });
    }

    // 5. Cinta roja aterciopelada (espiral elegante como el video de referencia)
    const ribbonSteps = 220;
    const ribbonTurns = 4.6;
    for (let i = 0; i <= ribbonSteps; i++) {
      const t = i / ribbonSteps;
      const u = 0.09 + t * 0.82;
      const angle = t * Math.PI * 2 * ribbonTurns + Math.PI * 0.95;
      const droop = Math.sin(angle * 2.5) * 0.013;
      const rNorm = this.getConeRadiusFactor(u) * 1.045;
      this.ribbonSegments.push({
        t,
        u: clamp(u - droop, 0.04, 0.94),
        angle,
        rNorm
      });
    }

    // 6. Puntos de destello en diamante
    for (let i = 0; i < 36; i++) {
      const u = 0.08 + rng() * 0.82;
      const angle = rng() * Math.PI; // cara frontal
      this.sparkleSpots.push({
        u,
        angle,
        rNorm: this.getConeRadiusFactor(u) * (0.95 + rng() * 0.1),
        phase: rng() * Math.PI * 2,
        speed: 0.7 + rng() * 1.8,
        size: 0.55 + rng() * 0.9
      });
    }
  }

  /* --------------------------------------------------------------------------
   *  REGALOS 3D EN ARCO ALREDEDOR DE LA BASE (ESCENA 5)
   * -------------------------------------------------------------------------- */
  generateGifts() {
    const defs = [
      // Fila trasera (más lejos)
      { xOff: -0.78, yOff: -0.055, w: 0.18, h: 0.16, d: 0.1, front: "#7f1435", side: "#4e0b20", top: "#a9214a", ribbon: "#f4cd74", order: 0.25 },
      { xOff: -0.34, yOff: -0.07, w: 0.19, h: 0.17, d: 0.1, front: "#1f3d7a", side: "#12264e", top: "#2e549e", ribbon: "#e4ecfa", order: 0.15 },
      { xOff: 0.28, yOff: -0.068, w: 0.18, h: 0.16, d: 0.1, front: "#195c3f", side: "#0e3826", top: "#267d57", ribbon: "#f4cd74", order: 0.18 },
      { xOff: 0.76, yOff: -0.052, w: 0.19, h: 0.18, d: 0.1, front: "#531f73", side: "#34124a", top: "#6f2e96", ribbon: "#f7d98b", order: 0.28 },

      // Fila intermedia
      { xOff: -0.96, yOff: 0.015, w: 0.16, h: 0.15, d: 0.09, front: "#d9b04a", side: "#a67c22", top: "#f0cc73", ribbon: "#b81d38", order: 0.45 },
      { xOff: -0.58, yOff: 0.018, w: 0.22, h: 0.2, d: 0.11, front: "#5c1b70", side: "#3a0e47", top: "#7a2a91", ribbon: "#f4cd74", order: 0.36 },
      { xOff: 0.56, yOff: 0.015, w: 0.22, h: 0.19, d: 0.11, front: "#b81633", side: "#7a0c20", top: "#db2848", ribbon: "#f7d98b", order: 0.40 },
      { xOff: 0.94, yOff: 0.02, w: 0.16, h: 0.14, d: 0.09, front: "#1b4978", side: "#102c4a", top: "#2965a1", ribbon: "#dce6f5", order: 0.50 },

      // Fila frontal protagonista
      { xOff: -0.40, yOff: 0.088, w: 0.17, h: 0.16, d: 0.09, front: "#e8ecf4", side: "#b8c4d9", top: "#f8faff", ribbon: "#c81d38", order: 0.62 },
      { xOff: -0.10, yOff: 0.095, w: 0.21, h: 0.17, d: 0.1, front: "#c41b35", side: "#840e21", top: "#e3304b", ribbon: "#f6d379", order: 0.72 },
      { xOff: 0.22, yOff: 0.092, w: 0.18, h: 0.15, d: 0.09, front: "#214b8f", side: "#132d59", top: "#3166ba", ribbon: "#f4cd74", order: 0.68 },
      { xOff: 0.68, yOff: 0.072, w: 0.15, h: 0.13, d: 0.08, front: "#a51e43", side: "#6a102a", top: "#c72d58", ribbon: "#e9effa", order: 0.80 }
    ];

    this.gifts = defs.sort((a, b) => a.yOff - b.yOff);
  }

  /* --------------------------------------------------------------------------
   *  PROYECCIÓN 3D → 2D EN EL CONO DEL ÁRBOL
   * -------------------------------------------------------------------------- */
  projectCone(u, angle, rNorm, swirlSpin = 0) {
    const { treeX, treeBaseY, treeH, treeRadius } = this.layout;
    const a = angle + swirlSpin;
    const r = rNorm * treeRadius;
    const x = treeX + Math.cos(a) * r;
    const sinA = Math.sin(a);
    // Perspectiva sutil elíptica para volumen 3D real
    const yEllipse = sinA * r * 0.21 * (1 - u * 0.22);
    const y = treeBaseY - u * treeH + yEllipse;
    return { x, y, z: sinA, r };
  }

  /* --------------------------------------------------------------------------
   *  DISPARADORES DE EFECTOS DE PARTÍCULAS
   * -------------------------------------------------------------------------- */
  triggerStarburst() {
    const apexX = this.layout.treeX;
    const apexY = this.layout.treeTopY - 4;
    const maxSpan = Math.hypot(this.w, this.h) * 0.72;

    this.starburstRays = [];
    const rayCount = 46;
    for (let i = 0; i < rayCount; i++) {
      const baseAngle = (i / rayCount) * Math.PI * 2;
      const angle = baseAngle + (Math.random() - 0.5) * 0.1;
      const speed = (0.38 + Math.random() * 0.72) * maxSpan;
      this.starburstRays.push({
        angle,
        x: apexX,
        y: apexY,
        dist: 0,
        speed,
        life: 0,
        maxLife: 1.45 + Math.random() * 0.9,
        size: 10 + Math.random() * 20,
        tailLen: 46 + Math.random() * 110,
        spin: (Math.random() - 0.5) * 4,
        hue: Math.random() < 0.72 ? "#ffe8a3" : "#ffffff"
      });
    }

    // Chispas doradas flotantes del estallido
    this.starburstSparks = [];
    for (let i = 0; i < 95; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * (Math.min(this.w, this.h) * 0.55);
      this.starburstSparks.push({
        x: apexX,
        y: apexY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        life: 0,
        maxLife: 1.0 + Math.random() * 1.4,
        r: 1.2 + Math.random() * 2.5,
        color: Math.random() < 0.65 ? "#ffe38f" : "#ffffff"
      });
    }
  }

  spawnGiftPuff(gx, gy) {
    for (let i = 0; i < 14; i++) {
      const ang = -Math.PI * Math.random();
      const spd = 28 + Math.random() * 75;
      this.giftPuffs.push({
        x: gx + (Math.random() - 0.5) * 26,
        y: gy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 12,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.55,
        r: 1.4 + Math.random() * 2.2,
        color: Math.random() < 0.5 ? "#ffe8a6" : "#eef6ff"
      });
    }
  }

  spawnInteractiveBurst(x, y) {
    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * 125;
      this.interactiveSparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.75,
        r: 1.4 + Math.random() * 2.6,
        star: Math.random() < 0.35,
        color: Math.random() < 0.6 ? "#ffe38f" : Math.random() < 0.8 ? "#ffffff" : "#ff8fa3"
      });
    }
  }

  spawnSpiralEmber(x, y, amount = 3) {
    for (let i = 0; i < amount; i++) {
      if (this.spiralEmbers.length > 260) this.spiralEmbers.shift();
      this.spiralEmbers.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 44,
        vy: -18 - Math.random() * 52,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.9,
        r: 1.0 + Math.random() * 2.4,
        color: Math.random() < 0.65 ? "#ffe89e" : "#ffffff"
      });
    }
  }

  /* --------------------------------------------------------------------------
   *  BUCLE PRINCIPAL (60 FPS)
   * -------------------------------------------------------------------------- */
  loop(now) {
    const rawDt = Math.min((now - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = now;

    this.idleClock += rawDt;
    if (this.hasStarted) {
      this.elapsed += rawDt * CONFIG.velocidad;
      this.updateTriggers();
    }

    this.updateDynamicParticles(rawDt);
    this.render();

    this.rafId = window.requestAnimationFrame((t) => this.loop(t));
  }

  updateTriggers() {
    const t = this.elapsed;
    const tl = this.timeline;

    // Progreso visual sutil
    const pct = clamp(t / tl.fullEnd) * 100;
    this.progressFill.style.width = `${pct.toFixed(2)}%`;
    if (t >= tl.fullEnd + 1.2) {
      this.progressTrack.classList.add("is-done");
    }

    // Campanillas suaves al arrancar la construcción del árbol
    if (!this.triggers.treeStart && t >= tl.treeStart) {
      this.triggers.treeStart = true;
      this.audio.playSparkleSweep([523.25, 659.25, 783.99, 1046.5], 0.14, 0.055);
    }

    // Arpegio de cristales al colocar las decoraciones y la guirnalda
    if (!this.triggers.decoStart && t >= tl.decoStart) {
      this.triggers.decoStart = true;
      this.audio.playSparkleSweep([659.25, 783.99, 987.77, 1174.66, 1318.5], 0.09, 0.05);
    }

    // Estallido luminoso de la estrella (Escena 4)
    if (!this.triggers.starburst && t >= tl.starStart + 0.12) {
      this.triggers.starburst = true;
      this.triggerStarburst();
      this.audio.playStarburstSwell();
    }

    // Chispas y campanillas al aparecer cada regalo (Escena 5)
    if (t >= tl.giftsStart) {
      const span = tl.giftsEnd - tl.giftsStart;
      this.gifts.forEach((g, idx) => {
        const key = `gift_${idx}`;
        const triggerTime = tl.giftsStart + g.order * span * 0.88;
        if (!this.triggers[key] && t >= triggerTime) {
          this.triggers[key] = true;
          const gx = this.layout.treeX + g.xOff * this.layout.treeRadius * 1.15;
          const gy = this.layout.treeBaseY + g.yOff * this.layout.treeH;
          this.spawnGiftPuff(gx, gy);
          if (idx % 3 === 0) {
            const notes = [783.99, 987.77, 1046.5, 1318.5];
            this.audio.playChime(notes[idx % notes.length], 1.1, 0.036);
          }
        }
      });
    }

    // Revelación del mensaje romántico (Escena 6)
    if (!this.triggers.message && t >= tl.messageStart) {
      this.triggers.message = true;
      this.romanticMessage.classList.add("is-visible");
      this.messageAura.classList.add("is-visible");
      this.audio.playRomanticChord();
    }
  }

  updateDynamicParticles(dt) {
    // Actualizar nieve de fondo y primer plano
    for (let i = 0; i < this.snowflakes.length; i++) {
      const s = this.snowflakes[i];
      s.y += s.vy * dt;
      s.x += (s.vx + Math.sin(this.idleClock * s.swaySpeed + s.phase) * 14 * s.swayAmp) * dt;
      if (s.y > this.h + 12) {
        s.y = -10;
        s.x = Math.random() * this.w;
      }
      if (s.x < -16) s.x = this.w + 14;
      if (s.x > this.w + 16) s.x = -14;
    }

    // Estrella fugaz ocasional en el cielo lejano
    this.nextBgMeteor -= dt;
    if (this.nextBgMeteor <= 0) {
      this.nextBgMeteor = 9 + Math.random() * 10;
      const startX = this.w * (0.1 + Math.random() * 0.55);
      const startY = this.h * (0.04 + Math.random() * 0.22);
      this.shootingStarsBg.push({
        x: startX,
        y: startY,
        vx: 240 + Math.random() * 140,
        vy: 85 + Math.random() * 65,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.45
      });
    }
    this.shootingStarsBg = this.shootingStarsBg.filter((m) => {
      m.life += dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      return m.life < m.maxLife;
    });

    // Chispas de la espiral de construcción
    this.spiralEmbers = this.spiralEmbers.filter((p) => {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
      p.vy += 12 * dt;
      return p.life < p.maxLife;
    });

    // Rayos del estallido estelar (Escena 4)
    this.starburstRays = this.starburstRays.filter((r) => {
      r.life += dt;
      const p = clamp(r.life / r.maxLife);
      const d = r.speed * Ease.outCubic(p);
      r.dist = d;
      r.x = this.layout.treeX + Math.cos(r.angle) * d;
      r.y = this.layout.treeTopY - 4 + Math.sin(r.angle) * d;
      return r.life < r.maxLife;
    });

    // Chispas del estallido estelar
    this.starburstSparks = this.starburstSparks.filter((p) => {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.95;
      p.vy = p.vy * 0.95 + 32 * dt;
      return p.life < p.maxLife;
    });

    // Polvo mágico alrededor del árbol terminado
    if (this.hasStarted && this.elapsed > this.timeline.treeStart + 1.5 && this.ambientMotes.length < 44) {
      if (Math.random() < 0.35) {
        const u = Math.random() * 0.98;
        const coneR = this.getConeRadiusFactor(u) * this.layout.treeRadius;
        this.ambientMotes.push({
          x: this.layout.treeX + (Math.random() - 0.5) * coneR * 2.55,
          y: this.layout.treeBaseY - u * this.layout.treeH + (Math.random() - 0.5) * 20,
          vx: (Math.random() - 0.5) * 14,
          vy: -10 - Math.random() * 18,
          life: 0,
          maxLife: 2.2 + Math.random() * 2.6,
          r: 0.9 + Math.random() * 1.9,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    this.ambientMotes = this.ambientMotes.filter((m) => {
      m.life += dt;
      m.x += (m.vx + Math.sin(this.idleClock * 1.8 + m.phase) * 9) * dt;
      m.y += m.vy * dt;
      return m.life < m.maxLife;
    });

    // Puffs de nieve al aparecer regalos
    this.giftPuffs = this.giftPuffs.filter((p) => {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      return p.life < p.maxLife;
    });

    // Chispas interactivas por clic o toque
    this.interactiveSparks = this.interactiveSparks.filter((p) => {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.95;
      p.vy = p.vy * 0.95 + 55 * dt;
      return p.life < p.maxLife;
    });
  }

  /* --------------------------------------------------------------------------
   *  RENDER PRINCIPAL POR CAPAS
   * -------------------------------------------------------------------------- */
  render() {
    const ctx = this.ctx;
    const t = this.hasStarted ? this.elapsed : 0;
    const tl = this.timeline;

    // Progreso de cada escena
    const introP = this.hasStarted ? Ease.outCubic(rangeProgress(t, 0, tl.introEnd)) : 0.92;
    const starsP = this.hasStarted ? Ease.outCubic(rangeProgress(t, 0.25, tl.introEnd)) : 0.92;
    const groundP = this.hasStarted ? Ease.outCubic(rangeProgress(t, 0.55, tl.introEnd + 0.3)) : 0.85;
    const buildRaw = this.hasStarted ? rangeProgress(t, tl.treeStart, tl.treeEnd) : 0;
    const buildP = Ease.inOutCubic(buildRaw);
    const decoP = this.hasStarted ? rangeProgress(t, tl.decoStart, tl.decoEnd) : 0;
    const starRaw = this.hasStarted ? rangeProgress(t, tl.starStart, tl.starEnd) : 0;
    const giftsRaw = this.hasStarted ? rangeProgress(t, tl.giftsStart, tl.giftsEnd) : 0;

    // 1. Cielo nocturno profundo
    this.drawSky(ctx, introP);

    // 2. Estrellas parpadeantes y estrellas fugaces lejanas
    this.drawSkyStars(ctx, starsP);
    this.drawBgShootingStars(ctx);

    // 3. Luna brillante con halo suave en la parte superior derecha
    this.drawMoon(ctx, introP);

    // 4. Nieve lejana (detrás del árbol)
    this.drawSnowLayer(ctx, 0, this.hasStarted ? lerp(0.55, 1, introP) : 0.72);

    // 5. Colinas nevadas, bosque lejano con luces y suelo cubierto de nieve
    this.drawLandscape(ctx, groundP, buildP);

    // 6. Nieve media
    this.drawSnowLayer(ctx, 1, this.hasStarted ? lerp(0.45, 1, introP) : 0.65);

    // 7. Regalos traseros (para oclusión natural con la base del árbol)
    if (giftsRaw > 0) {
      this.drawGiftsLayer(ctx, giftsRaw, "back");
    }

    // 8. Árbol de Navidad 3D + Espiral luminosa + Decoraciones
    if (buildRaw > 0) {
      this.drawTreeBaseAura(ctx, buildP, starRaw);
      this.drawTrunkAndSkirtShadow(ctx, buildP);
      this.drawSpiralRingHalf(ctx, buildP, buildRaw, "back");
      this.drawTreeBranches(ctx, buildP);
      this.drawGarlandAndRibbon(ctx, decoP, "back");
      this.drawTreeLights(ctx, buildP, decoP, "back");
      this.drawOrnaments(ctx, decoP, "back");
      this.drawOrnaments(ctx, decoP, "front");
      this.drawGarlandAndRibbon(ctx, decoP, "front");
      this.drawTreeLights(ctx, buildP, decoP, "front");
      this.drawSparkleSpots(ctx, decoP);
      this.drawSpiralRingHalf(ctx, buildP, buildRaw, "front");
    }

    // 9. Regalos frontales
    if (giftsRaw > 0) {
      this.drawGiftsLayer(ctx, giftsRaw, "front");
    }

    // 10. Partículas ascendentes, chispas de regalos y polvo mágico
    this.drawParticleArray(ctx, this.giftPuffs, false);
    this.drawParticleArray(ctx, this.spiralEmbers, true);
    this.drawAmbientMotes(ctx);

    // 11. Estallido estelar y estrella dorada 3D (Escena 4)
    if (starRaw > 0) {
      this.drawStarburstExplosion(ctx, starRaw);
      this.drawTopperStar(ctx, starRaw);
    }

    // 12. Nieve cercana (desenfoque bokeh sutil para profundidad)
    this.drawSnowLayer(ctx, 2, this.hasStarted ? lerp(0.35, 1, introP) : 0.62);

    // 13. Destellos interactivos por toque/clic
    this.drawInteractiveSparks(ctx);
  }

  /* --------------------------------------------------------------------------
   *  DIBUJO DE CIELO, ESTRELLAS, LUNA Y PAISAJE
   * -------------------------------------------------------------------------- */
  drawSky(ctx, introP) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.h);
    const lift = lerp(0.38, 1, introP);
    grad.addColorStop(0, `rgb(${Math.round(2 * lift)}, ${Math.round(8 * lift)}, ${Math.round(22 * lift)})`);
    grad.addColorStop(0.45, `rgb(${Math.round(6 * lift)}, ${Math.round(20 * lift)}, ${Math.round(46 * lift)})`);
    grad.addColorStop(0.78, `rgb(${Math.round(16 * lift)}, ${Math.round(40 * lift)}, ${Math.round(76 * lift)})`);
    grad.addColorStop(1, `rgb(${Math.round(26 * lift)}, ${Math.round(52 * lift)}, ${Math.round(92 * lift)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.w, this.h);

    // Resplandor ambiental suave alrededor de la posición del árbol
    const glow = ctx.createRadialGradient(
      this.layout.treeX,
      this.layout.horizonY - this.layout.treeH * 0.25,
      10,
      this.layout.treeX,
      this.layout.horizonY - this.layout.treeH * 0.25,
      Math.max(this.w, this.h) * 0.56
    );
    glow.addColorStop(0, `rgba(48, 86, 138, ${0.18 * introP})`);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, this.w, this.h);
  }

  drawSkyStars(ctx, starsP) {
    if (starsP <= 0) return;
    ctx.save();
    for (let i = 0; i < this.skyStars.length; i++) {
      const s = this.skyStars[i];
      const twinkle = 0.55 + 0.45 * Math.sin(this.idleClock * s.speed + s.phase);
      const a = s.baseAlpha * twinkle * starsP;
      if (a <= 0.02) continue;

      ctx.globalAlpha = a;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();

      if (s.cross && a > 0.42) {
        ctx.strokeStyle = s.tint;
        ctx.lineWidth = 0.7;
        const l = s.r * 3.1;
        ctx.beginPath();
        ctx.moveTo(s.x - l, s.y);
        ctx.lineTo(s.x + l, s.y);
        ctx.moveTo(s.x, s.y - l);
        ctx.lineTo(s.x, s.y + l);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawBgShootingStars(ctx) {
    if (this.shootingStarsBg.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    this.shootingStarsBg.forEach((m) => {
      const p = m.life / m.maxLife;
      const a = Math.sin(p * Math.PI) * 0.72;
      const tx = m.x - m.vx * 0.24;
      const ty = m.y - m.vy * 0.24;
      const grad = ctx.createLinearGradient(tx, ty, m.x, m.y);
      grad.addColorStop(0, "rgba(255,255,255,0)");
      grad.addColorStop(1, `rgba(255, 246, 214, ${a})`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();

      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  drawMoon(ctx, introP) {
    const { moonX, moonY, moonR } = this.layout;
    const pulse = 1 + 0.03 * Math.sin(this.idleClock * 1.1);

    ctx.save();
    ctx.globalAlpha = introP;

    // Halo exterior atmosférico amplio
    const outerHalo = ctx.createRadialGradient(moonX, moonY, moonR * 0.6, moonX, moonY, moonR * 4.4 * pulse);
    outerHalo.addColorStop(0, "rgba(225, 240, 255, 0.34)");
    outerHalo.addColorStop(0.28, "rgba(170, 205, 255, 0.14)");
    outerHalo.addColorStop(0.65, "rgba(110, 155, 225, 0.04)");
    outerHalo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = outerHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 4.4 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Halo cercano cálido-plateado
    const innerHalo = ctx.createRadialGradient(moonX, moonY, moonR * 0.78, moonX, moonY, moonR * 1.65);
    innerHalo.addColorStop(0, "rgba(255, 255, 255, 0.7)");
    innerHalo.addColorStop(1, "rgba(220, 235, 255, 0)");
    ctx.fillStyle = innerHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 1.65, 0, Math.PI * 2);
    ctx.fill();

    // Disco lunar pre-renderizado
    const drawSize = moonR * 2.28;
    ctx.drawImage(this.moonCanvas, moonX - drawSize / 2, moonY - drawSize / 2, drawSize, drawSize);
    ctx.restore();
  }

  drawLandscape(ctx, groundP, buildP) {
    const { horizonY, treeX, treeBaseY, treeRadius } = this.layout;
    const revealOffset = (1 - groundP) * 52;

    ctx.save();
    ctx.globalAlpha = clamp(groundP * 1.15);

    // Colina lejana suave
    ctx.fillStyle = "#162d4e";
    ctx.beginPath();
    ctx.moveTo(0, this.h);
    ctx.lineTo(0, horizonY - 12 + revealOffset);
    ctx.quadraticCurveTo(this.w * 0.28, horizonY - 38 + revealOffset, this.w * 0.56, horizonY - 10 + revealOffset);
    ctx.quadraticCurveTo(this.w * 0.82, horizonY + 8 + revealOffset, this.w, horizonY - 18 + revealOffset);
    ctx.lineTo(this.w, this.h);
    ctx.closePath();
    ctx.fill();

    // Siluetas de pinos lejanos
    for (let i = 0; i < this.distantTrees.length; i++) {
      const tr = this.distantTrees[i];
      const baseY = horizonY + (tr.layer === 0 ? -4 : 3) + revealOffset;
      ctx.fillStyle = tr.layer === 0 ? `rgba(14, 30, 54, ${tr.alpha})` : `rgba(8, 20, 39, ${tr.alpha})`;

      for (let tier = 0; tier < 3; tier++) {
        const ty = baseY - tr.h * (tier * 0.27);
        const th = tr.h * (0.48 - tier * 0.06);
        const tw = tr.w * (1 - tier * 0.22);
        ctx.beginPath();
        ctx.moveTo(tr.x, ty - th);
        ctx.lineTo(tr.x - tw, ty);
        ctx.lineTo(tr.x + tw, ty);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Lucecitas cálidas lejanas (profundidad de cuento de hadas)
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < this.distantLights.length; i++) {
      const dl = this.distantLights[i];
      const twinkle = 0.45 + 0.55 * Math.sin(this.idleClock * dl.speed + dl.phase);
      const r = dl.r * (2.6 + twinkle);
      const g = ctx.createRadialGradient(dl.x, dl.y + revealOffset, 0, dl.x, dl.y + revealOffset, r);
      g.addColorStop(0, `rgba(255, 245, 210, ${0.58 * twinkle})`);
      g.addColorStop(0.5, dl.color + "55");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(dl.x, dl.y + revealOffset, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Neblina invernal suave sobre el horizonte
    const mist = ctx.createLinearGradient(0, horizonY - 28 + revealOffset, 0, horizonY + 26 + revealOffset);
    mist.addColorStop(0, "rgba(180, 208, 245, 0)");
    mist.addColorStop(0.55, "rgba(170, 202, 240, 0.16)");
    mist.addColorStop(1, "rgba(215, 232, 250, 0.22)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, horizonY - 28 + revealOffset, this.w, 58);

    // Suelo completamente cubierto de nieve
    const snowTop = horizonY + revealOffset * 0.7;
    const snowGrad = ctx.createLinearGradient(0, snowTop - 6, 0, this.h);
    snowGrad.addColorStop(0, "#cfe0f5");
    snowGrad.addColorStop(0.26, "#e6effa");
    snowGrad.addColorStop(0.68, "#f3f7fd");
    snowGrad.addColorStop(1, "#dce8f6");

    ctx.fillStyle = snowGrad;
    ctx.beginPath();
    ctx.moveTo(0, this.h);
    ctx.lineTo(0, snowTop + 8);
    ctx.bezierCurveTo(
      this.w * 0.24,
      snowTop - 10,
      this.w * 0.72,
      snowTop - 10,
      this.w,
      snowTop + 6
    );
    ctx.lineTo(this.w, this.h);
    ctx.closePath();
    ctx.fill();

    // Sutil línea de brillo lunar en el borde de la nieve
    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, snowTop + 8);
    ctx.bezierCurveTo(
      this.w * 0.24,
      snowTop - 10,
      this.w * 0.72,
      snowTop - 10,
      this.w,
      snowTop + 6
    );
    ctx.stroke();

    // Sombra ambiental del árbol + reflejo cálido de sus luces en la nieve
    if (buildP > 0.01) {
      const shW = treeRadius * (1.28 + 0.1 * buildP);
      const shH = Math.max(18, treeRadius * 0.24);
      const shadow = ctx.createRadialGradient(treeX, treeBaseY + 10, shW * 0.1, treeX, treeBaseY + 10, shW);
      shadow.addColorStop(0, `rgba(22, 42, 74, ${0.42 * buildP})`);
      shadow.addColorStop(0.55, `rgba(48, 76, 118, ${0.2 * buildP})`);
      shadow.addColorStop(1, "rgba(60, 90, 130, 0)");
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.ellipse(treeX, treeBaseY + 10, shW, shH, 0, 0, Math.PI * 2);
      ctx.fill();

      // Reflejo dorado suave proyectado sobre la nieve
      const warmPulse = 0.85 + 0.15 * Math.sin(this.idleClock * 2.2);
      const warm = ctx.createRadialGradient(treeX, treeBaseY + 16, 4, treeX, treeBaseY + 16, shW * 1.15);
      warm.addColorStop(0, `rgba(255, 212, 112, ${0.24 * buildP * warmPulse})`);
      warm.addColorStop(0.5, `rgba(255, 190, 88, ${0.09 * buildP * warmPulse})`);
      warm.addColorStop(1, "rgba(255, 190, 88, 0)");
      ctx.fillStyle = warm;
      ctx.beginPath();
      ctx.ellipse(treeX, treeBaseY + 16, shW * 1.15, shH * 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /* --------------------------------------------------------------------------
   *  DIBUJO DEL ÁRBOL DE NAVIDAD 3D Y ESPIRAL DE CONSTRUCCIÓN
   * -------------------------------------------------------------------------- */
  drawTreeBaseAura(ctx, buildP, starRaw) {
    const { treeX, treeBaseY, treeRadius } = this.layout;
    const baseFade = buildP < 0.99 ? 1 : lerp(1, 0.28, clamp(starRaw * 1.5));
    const r = treeRadius * 1.06;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const grad = ctx.createRadialGradient(treeX, treeBaseY + 2, r * 0.08, treeX, treeBaseY + 2, r);
    grad.addColorStop(0, `rgba(255, 232, 160, ${0.32 * baseFade * clamp(buildP * 4)})`);
    grad.addColorStop(0.55, `rgba(255, 194, 82, ${0.14 * baseFade * clamp(buildP * 4)})`);
    grad.addColorStop(1, "rgba(255, 180, 60, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(treeX, treeBaseY + 2, r, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawTrunkAndSkirtShadow(ctx, buildP) {
    const reveal = clamp(buildP * 4.5);
    if (reveal <= 0.01) return;
    const { treeX, treeBaseY, treeH, treeRadius } = this.layout;
    const tw = treeRadius * 0.11;
    const th = treeH * 0.048;

    ctx.save();
    ctx.globalAlpha = reveal;
    const tg = ctx.createLinearGradient(treeX - tw, treeBaseY, treeX + tw, treeBaseY);
    tg.addColorStop(0, "#160b05");
    tg.addColorStop(0.5, "#3b2011");
    tg.addColorStop(1, "#120804");
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(treeX - tw * 0.85, treeBaseY - th);
    ctx.lineTo(treeX + tw * 0.85, treeBaseY - th);
    ctx.lineTo(treeX + tw * 1.15, treeBaseY + 6);
    ctx.lineTo(treeX - tw * 1.15, treeBaseY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawTreeBranches(ctx, buildP) {
    const { treeH } = this.layout;
    const band = 0.09; // suavidad del despliegue en el frente de onda

    ctx.save();
    ctx.lineCap = "round";

    for (let i = 0; i < this.branches.length; i++) {
      const b = this.branches[i];
      if (b.u > buildP + 0.01) continue;

      const localReveal = Ease.outCubic(clamp((buildP - b.u + band) / band));
      if (localReveal <= 0.02) continue;

      const p = this.projectCone(b.u, b.angle, b.rNorm * lerp(0.28, 1, localReveal));
      const baseLen = b.lenNorm * treeH * localReveal;
      const outDir = Math.cos(b.angle) >= 0 ? 1 : -1;
      const baseAng =
        Math.PI * 0.5 + outDir * (-0.56 - (1 - b.shell) * 0.25) + b.tiltJitter * (1 - b.u * 0.4);

      ctx.strokeStyle = b.color;
      ctx.lineWidth = Math.max(1.2, (2.7 - b.u * 1.15) * (0.75 + 0.25 * b.shell));

      ctx.beginPath();
      for (let n = 0; n < b.needles; n++) {
        const frac = (n / (b.needles - 1)) - 0.5;
        const na = baseAng + frac * b.spread * 2 + outDir * b.droop * 0.2;
        const len = baseLen * (0.8 + 0.28 * (1 - Math.abs(frac)));
        const ex = p.x + Math.cos(na) * len;
        const ey = p.y + Math.sin(na) * len;
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(ex, ey);
      }
      ctx.stroke();

      // Puntas ligeramente escarchadas en el borde exterior
      if (b.frostAlpha > 0 && localReveal > 0.65) {
        ctx.strokeStyle = `rgba(210, 234, 255, ${b.frostAlpha * localReveal})`;
        ctx.lineWidth = Math.max(0.85, 1.35 - b.u * 0.5);
        ctx.beginPath();
        const na = baseAng + outDir * b.droop * 0.12;
        const len = baseLen * 0.96;
        ctx.moveTo(p.x + Math.cos(na) * len * 0.55, p.y + Math.sin(na) * len * 0.55);
        ctx.lineTo(p.x + Math.cos(na) * len * 1.04, p.y + Math.sin(na) * len * 1.04);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /** Anillo espiral brillante dorado característico de la Escena 2 */
  drawSpiralRingHalf(ctx, buildP, buildRaw, half) {
    if (buildRaw <= 0.005 || buildRaw >= 0.995) return;
    const fadeOut = buildRaw > 0.88 ? 1 - (buildRaw - 0.88) / 0.12 : 1;
    const fadeIn = buildRaw < 0.08 ? buildRaw / 0.08 : 1;
    const alpha = fadeIn * fadeOut;
    if (alpha <= 0.02) return;

    const u = clamp(buildP, 0.01, 0.99);
    const rNorm = this.getConeRadiusFactor(u) * 1.15;
    const headAngle = this.idleClock * 5.8 + u * Math.PI * 10;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    const segs = 56;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const midA = (a0 + a1) * 0.5;
      const sinM = Math.sin(midA);
      if (half === "back" && sinM >= 0) continue;
      if (half === "front" && sinM < 0) continue;

      const p0 = this.projectCone(u, a0, rNorm);
      const p1 = this.projectCone(u, a1, rNorm);

      // Cometa brillante que recorre el anillo
      let dist = (headAngle - midA) % (Math.PI * 2);
      if (dist < 0) dist += Math.PI * 2;
      const comet = dist < 2.2 ? Math.pow(1 - dist / 2.2, 1.5) : 0.08;

      ctx.strokeStyle = `rgba(255, 222, 126, ${alpha * (0.42 + comet * 0.7) * (half === "front" ? 1 : 0.6)})`;
      ctx.lineWidth = (half === "front" ? 4.2 : 2.4) + comet * 6.5;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      // Núcleo blanco-dorado brillante
      if (comet > 0.2) {
        ctx.strokeStyle = `rgba(255, 253, 236, ${alpha * comet * 0.92})`;
        ctx.lineWidth = 1.8 + comet * 2.6;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }

    // Cabeza de cometa + generación de chispas doradas
    const head = this.projectCone(u, headAngle, rNorm);
    const isFrontHead = head.z >= 0;
    if ((half === "front" && isFrontHead) || (half === "back" && !isFrontHead)) {
      const sprite = this.glowSprites.get("#ffd97d");
      const sz = 72 * alpha;
      ctx.drawImage(sprite, head.x - sz / 2, head.y - sz / 2, sz, sz);
      ctx.drawImage(this.sparkleSprite, head.x - 24 * alpha, head.y - 24 * alpha, 48 * alpha, 48 * alpha);
      if (this.hasStarted) {
        this.spawnSpiralEmber(head.x, head.y, 4);
      }
    }

    ctx.restore();
  }

  /** Guirnalda dorada luminosa + cinta roja aterciopelada (Escena 3) */
  drawGarlandAndRibbon(ctx, decoP, half) {
    if (decoP <= 0.01) return;
    const drawLimit = Ease.inOutCubic(clamp(decoP * 1.15));

    // --- 1. Cinta roja de terciopelo con borde dorado ---
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const rLen = Math.floor(this.ribbonSegments.length * drawLimit);
    const baseWidth = clamp(this.layout.treeH * 0.017, 4.5, 9.2);

    for (let i = 1; i < rLen; i++) {
      const a = this.ribbonSegments[i - 1];
      const b = this.ribbonSegments[i];
      const p0 = this.projectCone(a.u, a.angle, a.rNorm);
      const p1 = this.projectCone(b.u, b.angle, b.rNorm);
      const isFront = (p0.z + p1.z) * 0.5 >= -0.02;
      if (half === "back" && isFront) continue;
      if (half === "front" && !isFront) continue;

      const taper = 1 - b.u * 0.42;
      const rw = baseWidth * taper;
      const depthAlpha = half === "front" ? 0.94 : 0.42;

      // Borde dorado fino
      ctx.strokeStyle = `rgba(245, 204, 108, ${0.72 * depthAlpha})`;
      ctx.lineWidth = rw + 2.2;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      // Cuerpo carmesí satinado
      ctx.strokeStyle = half === "front" ? `rgba(186, 16, 40, ${depthAlpha})` : `rgba(110, 10, 26, ${depthAlpha})`;
      ctx.lineWidth = rw;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      // Brillo satinado central
      if (half === "front") {
        ctx.strokeStyle = "rgba(255, 118, 134, 0.34)";
        ctx.lineWidth = rw * 0.32;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y - rw * 0.14);
        ctx.lineTo(p1.x, p1.y - rw * 0.14);
        ctx.stroke();
      }
    }
    ctx.restore();

    // --- 2. Guirnalda dorada de cuentas luminosas ---
    const gLen = Math.floor(this.garlandPoints.length * drawLimit);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const goldSprite = this.glowSprites.get("#ffd97d");

    for (let i = 1; i < gLen; i++) {
      const gp = this.garlandPoints[i];
      const prev = this.garlandPoints[i - 1];
      const p0 = this.projectCone(prev.u, prev.angle, prev.rNorm);
      const p1 = this.projectCone(gp.u, gp.angle, gp.rNorm);
      const isFront = p1.z >= -0.02;
      if (half === "back" && isFront) continue;
      if (half === "front" && !isFront) continue;

      ctx.strokeStyle = half === "front" ? "rgba(255, 222, 132, 0.56)" : "rgba(220, 180, 96, 0.22)";
      ctx.lineWidth = half === "front" ? 1.8 : 1.0;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      // Cuentas brillantes espaciadas
      if (i % 3 === 0) {
        const tw = 0.55 + 0.45 * Math.sin(this.idleClock * 2.6 + gp.twinkle);
        const beadSize = (half === "front" ? 13 : 8) * (0.7 + tw * 0.5);
        ctx.globalAlpha = (half === "front" ? 0.72 : 0.3) * tw;
        ctx.drawImage(goldSprite, p1.x - beadSize / 2, p1.y - beadSize / 2, beadSize, beadSize);
      }
    }
    ctx.restore();
  }

  /** Esferas navideñas 3D (rojas, doradas y plateadas) */
  drawOrnaments(ctx, decoP, half) {
    if (decoP <= 0.01) return;
    const { treeH } = this.layout;

    ctx.save();
    for (let i = 0; i < this.ornaments.length; i++) {
      const o = this.ornaments[i];
      const isFront = o.depth >= -0.03;
      if (half === "back" && isFront) continue;
      if (half === "front" && !isFront) continue;

      const popRaw = clamp((decoP - o.revealOrder * 0.72) / 0.28);
      if (popRaw <= 0.01) continue;

      const scale = Ease.outBack(popRaw);
      const p = this.projectCone(o.u, o.angle, o.rNorm);
      const r = o.sizeNorm * treeH * scale;
      if (r <= 0.8) continue;

      ctx.globalAlpha = half === "front" ? clamp(popRaw * 1.4) : clamp(popRaw) * 0.48;

      // Sombra suave bajo la esfera
      ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
      ctx.beginPath();
      ctx.arc(p.x + 1, p.y + 1.5, r * 1.04, 0, Math.PI * 2);
      ctx.fill();

      // Gradiente esférico 3D
      const sg = ctx.createRadialGradient(p.x - r * 0.32, p.y - r * 0.32, r * 0.06, p.x, p.y, r);
      sg.addColorStop(0, o.style.light);
      sg.addColorStop(0.38, o.style.main);
      sg.addColorStop(0.88, o.style.dark);
      sg.addColorStop(1, "#0d090a");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Capuchón dorado superior
      if (half === "front") {
        ctx.fillStyle = o.style.cap;
        ctx.fillRect(p.x - r * 0.26, p.y - r * 1.15, r * 0.52, r * 0.26);

        // Brillo especular
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        ctx.beginPath();
        ctx.ellipse(p.x - r * 0.3, p.y - r * 0.34, r * 0.28, r * 0.16, -0.65, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /** Luces navideñas intermitentes con bloom aditivo */
  drawTreeLights(ctx, buildP, decoP, half) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const twinkleDepth = lerp(0.18, 0.58, clamp(decoP * 1.4));

    for (let i = 0; i < this.treeLights.length; i++) {
      const l = this.treeLights[i];
      if (l.u > buildP - 0.015) continue;

      const isFront = l.depth >= -0.04;
      if (half === "back" && isFront) continue;
      if (half === "front" && !isFront) continue;

      const ignite = Ease.outCubic(clamp((buildP - l.u) / 0.09));
      const twinkle = 1 - twinkleDepth * 0.5 + twinkleDepth * 0.5 * Math.sin(this.idleClock * l.speed + l.phase);
      const alpha = ignite * twinkle * (half === "front" ? 0.96 : 0.42);
      if (alpha <= 0.04) continue;

      const p = this.projectCone(l.u, l.angle, l.rNorm);
      const sprite = this.glowSprites.get(l.color) || this.glowSprites.get("#fff4c8");
      const sz = (11 + 12 * l.size) * (half === "front" ? 1 : 0.65) * (0.85 + 0.28 * twinkle);

      ctx.globalAlpha = alpha * (l.u > 0.78 ? 0.78 : 0.94);
      ctx.drawImage(sprite, p.x - sz / 2, p.y - sz / 2, sz, sz);
    }

    ctx.restore();
  }

  /** Pequeños destellos en diamante repartidos por el árbol */
  drawSparkleSpots(ctx, decoP) {
    if (decoP <= 0.25) return;
    const appear = clamp((decoP - 0.25) / 0.65);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < this.sparkleSpots.length; i++) {
      const sp = this.sparkleSpots[i];
      const wave = Math.sin(this.idleClock * sp.speed + sp.phase);
      if (wave < 0.35) continue;

      const intensity = ((wave - 0.35) / 0.65) * appear;
      const p = this.projectCone(sp.u, sp.angle, sp.rNorm);
      const sz = (14 + 18 * sp.size) * intensity;
      ctx.globalAlpha = intensity * 0.92;
      ctx.drawImage(this.sparkleSprite, p.x - sz / 2, p.y - sz / 2, sz, sz);
    }
    ctx.restore();
  }

  /* --------------------------------------------------------------------------
   *  ESCENA 4: ESTALLIDO DE ESTRELLAS DORADAS Y ESTRELLA 3D EN LA PUNTA
   * -------------------------------------------------------------------------- */
  drawStarburstExplosion(ctx, starRaw) {
    const apexX = this.layout.treeX;
    const apexY = this.layout.treeTopY - 4;

    // Destello radial dorado suave (sin borde marcado)
    if (starRaw < 0.72) {
      const rp = clamp(starRaw / 0.72);
      const maxR = Ease.outExpo(rp) * Math.min(this.w, this.h) * 0.68;
      const haloA = (1 - rp) * 0.24;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const shock = ctx.createRadialGradient(apexX, apexY, 0, apexX, apexY, maxR);
      shock.addColorStop(0, `rgba(255, 244, 200, ${haloA})`);
      shock.addColorStop(0.45, `rgba(255, 212, 112, ${haloA * 0.45})`);
      shock.addColorStop(1, "rgba(255, 200, 96, 0)");
      ctx.fillStyle = shock;
      ctx.beginPath();
      ctx.arc(apexX, apexY, maxR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Estrellas fugaces doradas radiantes saliendo de la punta (efecto estrella del video)
    if (this.starburstRays.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < this.starburstRays.length; i++) {
        const r = this.starburstRays[i];
        const p = r.life / r.maxLife;
        const alpha = (1 - Ease.inQuad(p)) * 0.96;
        if (alpha <= 0.02) continue;

        // Mantener el protagonismo en el cielo oscuro sin cruzar rayas sobre la nieve blanca
        const fadeOverSnow = r.y > this.layout.horizonY ? clamp(1 - (r.y - this.layout.horizonY) / 70) : 1;
        const finalA = alpha * fadeOverSnow;
        if (finalA <= 0.02) continue;

        const tailDist = Math.max(0, r.dist - r.tailLen * (1 - p * 0.32));
        const tx = apexX + Math.cos(r.angle) * tailDist;
        const ty = apexY + Math.sin(r.angle) * tailDist;

        const grad = ctx.createLinearGradient(tx, ty, r.x, r.y);
        grad.addColorStop(0, "rgba(245, 178, 56, 0)");
        grad.addColorStop(0.55, `rgba(255, 206, 88, ${finalA * 0.58})`);
        grad.addColorStop(1, `rgba(255, 248, 214, ${finalA})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3.2 * (1 - p * 0.42);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(r.x, r.y);
        ctx.stroke();

        // Cabeza en forma de estrella dorada brillante
        const starSz = r.size * (1.22 - p * 0.32);
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(r.life * r.spin + r.angle);
        ctx.globalAlpha = finalA;
        this.drawFivePointStarPath(ctx, 0, 0, starSz * 0.68, starSz * 0.27);
        ctx.fillStyle = r.hue === "#ffffff" ? "#fff6d6" : "#ffd670";
        ctx.fill();
        ctx.drawImage(this.sparkleSprite, -starSz * 1.1, -starSz * 1.1, starSz * 2.2, starSz * 2.2);
        ctx.restore();
      }
      ctx.restore();
    }

    // Chispas doradas del estallido
    this.drawParticleArray(ctx, this.starburstSparks, true);
  }

  drawTopperStar(ctx, starRaw) {
    const cx = this.layout.treeX;
    const cy = this.layout.treeTopY - 4;
    const scale = Ease.outElasticSoft(clamp(starRaw / 0.72));
    const R = this.layout.starSize * scale;
    if (R <= 1) return;

    const pulse = 1 + 0.08 * Math.sin(this.idleClock * 2.9);

    ctx.save();

    // Resplandor ambiental amplio y corona pulsante
    ctx.globalCompositeOperation = "lighter";
    const halo = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 3.8 * pulse);
    halo.addColorStop(0, "rgba(255, 252, 232, 0.92)");
    halo.addColorStop(0.22, "rgba(255, 214, 110, 0.56)");
    halo.addColorStop(0.55, "rgba(244, 178, 56, 0.16)");
    halo.addColorStop(1, "rgba(244, 178, 56, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 3.8 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Rayos de luz girando lentamente
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.idleClock * 0.18);
    const rayCount = 8;
    for (let i = 0; i < rayCount; i++) {
      ctx.rotate((Math.PI * 2) / rayCount);
      const len = i % 2 === 0 ? R * 2.7 * pulse : R * 1.65 * pulse;
      const rg = ctx.createLinearGradient(0, 0, len, 0);
      rg.addColorStop(0, "rgba(255, 248, 220, 0.65)");
      rg.addColorStop(0.4, "rgba(255, 218, 125, 0.22)");
      rg.addColorStop(1, "rgba(255, 218, 125, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.08);
      ctx.lineTo(len, 0);
      ctx.lineTo(0, R * 0.08);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Estrella dorada biselada en 3D (facetas alternas de luz y sombra)
    ctx.globalCompositeOperation = "source-over";
    const points = 5;
    const outerR = R * 0.92;
    const innerR = R * 0.39;
    const rotOffset = -Math.PI / 2;

    for (let i = 0; i < points * 2; i++) {
      const a0 = rotOffset + (i * Math.PI) / points;
      const a1 = rotOffset + ((i + 1) * Math.PI) / points;
      const r0 = i % 2 === 0 ? outerR : innerR;
      const r1 = i % 2 === 0 ? innerR : outerR;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0);
      ctx.lineTo(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1);
      ctx.closePath();

      ctx.fillStyle = i % 2 === 0 ? "#fff3bd" : "#d89626";
      ctx.fill();
    }

    // Borde dorado luminoso
    this.drawFivePointStarPath(ctx, cx, cy, outerR, innerR);
    ctx.strokeStyle = "rgba(255, 248, 220, 0.9)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Destello central
    ctx.globalCompositeOperation = "lighter";
    const coreSz = R * 2.1 * pulse;
    ctx.drawImage(this.sparkleSprite, cx - coreSz / 2, cy - coreSz / 2, coreSz, coreSz);

    ctx.restore();
  }

  drawFivePointStarPath(ctx, cx, cy, outerR, innerR) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  /* --------------------------------------------------------------------------
   *  ESCENA 5: CAJAS DE REGALOS 3D EN PERSPECTIVA
   * -------------------------------------------------------------------------- */
  drawGiftsLayer(ctx, giftsRaw, layer) {
    const { treeX, treeBaseY, treeH, treeRadius, isPortrait } = this.layout;
    const scaleBase = treeRadius * (isPortrait ? 1.04 : 1.15);

    for (let i = 0; i < this.gifts.length; i++) {
      const g = this.gifts[i];
      const isBack = g.yOff < 0;
      if (layer === "back" && !isBack) continue;
      if (layer === "front" && isBack) continue;

      const localT = clamp((giftsRaw - g.order * 0.72) / 0.28);
      if (localT <= 0.01) continue;

      const pop = Ease.outBack(localT);
      const lift = (1 - Ease.outCubic(localT)) * 22;

      const x = treeX + g.xOff * scaleBase;
      const y = treeBaseY + g.yOff * treeH - lift;
      const w = g.w * scaleBase * pop;
      const h = g.h * treeRadius * 1.05 * pop;
      const d = g.d * scaleBase * pop;

      // Sombra de contacto en la nieve
      ctx.save();
      ctx.globalAlpha = clamp(localT * 1.4);
      const sh = ctx.createRadialGradient(x + d * 0.12, y + 3, 2, x + d * 0.12, y + 3, w * 0.85);
      sh.addColorStop(0, "rgba(22, 40, 72, 0.38)");
      sh.addColorStop(1, "rgba(22, 40, 72, 0)");
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(x + d * 0.1, y + 3, w * 0.85, Math.max(5, d * 0.42), 0, 0, Math.PI * 2);
      ctx.fill();

      // Cara frontal
      const fx = x - w * 0.55;
      const fy = y - h;
      ctx.fillStyle = g.front;
      ctx.fillRect(fx, fy, w, h);

      // Cara lateral derecha (profundidad 3D)
      const dx = d * 0.52;
      const dy = d * 0.28;
      ctx.fillStyle = g.side;
      ctx.beginPath();
      ctx.moveTo(fx + w, fy);
      ctx.lineTo(fx + w + dx, fy - dy);
      ctx.lineTo(fx + w + dx, fy + h - dy);
      ctx.lineTo(fx + w, fy + h);
      ctx.closePath();
      ctx.fill();

      // Tapa superior
      ctx.fillStyle = g.top;
      ctx.beginPath();
      ctx.moveTo(fx - 1.5, fy);
      ctx.lineTo(fx + dx, fy - dy - 1);
      ctx.lineTo(fx + w + dx + 1.5, fy - dy - 1);
      ctx.lineTo(fx + w + 1.5, fy);
      ctx.closePath();
      ctx.fill();

      // Cinta satinada vertical frontal
      const rw = Math.max(4, w * 0.18);
      ctx.fillStyle = g.ribbon;
      ctx.fillRect(fx + w * 0.5 - rw * 0.5, fy, rw, h);

      // Cinta lateral
      ctx.fillStyle = g.ribbon;
      ctx.globalAlpha *= 0.78;
      ctx.beginPath();
      ctx.moveTo(fx + w + dx * 0.36, fy - dy * 0.36);
      ctx.lineTo(fx + w + dx * 0.68, fy - dy * 0.68);
      ctx.lineTo(fx + w + dx * 0.68, fy + h - dy * 0.68);
      ctx.lineTo(fx + w + dx * 0.36, fy + h - dy * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = clamp(localT * 1.4);

      // Cinta cruzada sobre la tapa superior
      ctx.beginPath();
      ctx.moveTo(fx + w * 0.5 - rw * 0.5, fy);
      ctx.lineTo(fx + w * 0.5 - rw * 0.5 + dx, fy - dy - 1);
      ctx.lineTo(fx + w * 0.5 + rw * 0.5 + dx, fy - dy - 1);
      ctx.lineTo(fx + w * 0.5 + rw * 0.5, fy);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(fx + dx * 0.36, fy - dy * 0.36);
      ctx.lineTo(fx + w + dx * 0.36, fy - dy * 0.36);
      ctx.lineTo(fx + w + dx * 0.68, fy - dy * 0.68);
      ctx.lineTo(fx + dx * 0.68, fy - dy * 0.68);
      ctx.closePath();
      ctx.fill();

      // Lazo 3D en la parte superior
      const bowX = fx + w * 0.5 + dx * 0.5;
      const bowY = fy - dy * 0.52;
      const bowR = Math.max(4, w * 0.17);
      ctx.strokeStyle = g.ribbon;
      ctx.lineWidth = Math.max(2.2, rw * 0.36);
      ctx.lineCap = "round";

      ctx.beginPath();
      ctx.ellipse(bowX - bowR * 0.72, bowY - bowR * 0.38, bowR * 0.78, bowR * 0.42, -0.45, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(bowX + bowR * 0.72, bowY - bowR * 0.38, bowR * 0.78, bowR * 0.42, 0.45, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#fff4d2";
      ctx.beginPath();
      ctx.arc(bowX, bowY - bowR * 0.2, Math.max(2, rw * 0.26), 0, Math.PI * 2);
      ctx.fill();

      // Sutil brillo cálido reflejado desde el árbol
      const topGlow = ctx.createLinearGradient(fx, fy - dy, fx, fy + h * 0.35);
      topGlow.addColorStop(0, "rgba(255, 224, 150, 0.16)");
      topGlow.addColorStop(1, "rgba(255, 224, 150, 0)");
      ctx.fillStyle = topGlow;
      ctx.fillRect(fx, fy - dy, w + dx, h * 0.5 + dy);

      ctx.restore();
    }
  }

  /* --------------------------------------------------------------------------
   *  NIEVE, POLVO MÁGICO Y CHISPAS
   * -------------------------------------------------------------------------- */
  drawSnowLayer(ctx, layer, globalAlpha = 1) {
    ctx.save();
    for (let i = 0; i < this.snowflakes.length; i++) {
      const s = this.snowflakes[i];
      if (s.layer !== layer) continue;

      const a = s.alpha * globalAlpha;
      if (layer === 2) {
        // Bokeh suave en primer plano
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
        g.addColorStop(0, `rgba(255, 255, 255, ${a})`);
        g.addColorStop(0.55, `rgba(225, 240, 255, ${a * 0.45})`);
        g.addColorStop(1, "rgba(225, 240, 255, 0)");
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = `rgba(240, 248, 255, ${a})`;
      }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawAmbientMotes(ctx) {
    if (this.ambientMotes.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < this.ambientMotes.length; i++) {
      const m = this.ambientMotes[i];
      const p = m.life / m.maxLife;
      const a = Math.sin(p * Math.PI) * 0.65;
      const r = m.r * 3.1;
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, r);
      g.addColorStop(0, `rgba(255, 250, 224, ${a})`);
      g.addColorStop(0.5, `rgba(255, 214, 118, ${a * 0.45})`);
      g.addColorStop(1, "rgba(255, 214, 118, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawParticleArray(ctx, arr, additive) {
    if (arr.length === 0) return;
    ctx.save();
    if (additive) ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      const frac = p.life / p.maxLife;
      const a = Math.max(0, 1 - frac);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * a), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawInteractiveSparks(ctx) {
    if (this.interactiveSparks.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < this.interactiveSparks.length; i++) {
      const p = this.interactiveSparks[i];
      const a = Math.max(0, 1 - p.life / p.maxLife);
      if (p.star) {
        const sz = p.r * 7.5 * a;
        ctx.globalAlpha = a;
        ctx.drawImage(this.sparkleSprite, p.x - sz / 2, p.y - sz / 2, sz, sz);
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * a), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

/* Inicialización segura al cargar el DOM */
window.addEventListener("DOMContentLoaded", () => {
  window.christmasApp = new ChristmasExperience();
});
