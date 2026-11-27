/* ==========================================================================
   Suttumaniiii 💋❤️ — Unified Interactive Script
   Execution order:
   1. RomanticAudio (synthesized Web Audio chimes & effects)
   2. ParticleEngine (HTML5 Canvas confetti poppers, hearts & stars)
   3. Interactive Surprise Flow (stages, arrow physics, typing & finale)
   ========================================================================== */

/**
 * 1. Gentle synthesized Web Audio API romantic sound effects (zero external dependencies).
 */
(() => {
  class RomanticAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensureContext() {
      if (this.muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.muted && this.ctx && this.ctx.state === "running") {
        this.ctx.suspend().catch(() => {});
      } else if (!this.muted && this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    playTone(freq, startOffset, duration, type = "sine", peakGain = 0.06) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playChime() {
      // Warm major-9th harp arpeggio
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
      notes.forEach((freq, i) => {
        this.playTone(freq, i * 0.075, 0.75, "sine", 0.05);
      });
    }

    playWhoosh() {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const duration = 0.36;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(2100, now + duration);
      filter.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start(now);
      noise.stop(now + duration);
    }

    playImpactBlast() {
      const ctx = this.ensureContext();
      if (!ctx) return;

      // Soft celebratory pop + sparkling chime cascade
      const now = ctx.currentTime;
      const popOsc = ctx.createOscillator();
      const popGain = ctx.createGain();
      popOsc.type = "triangle";
      popOsc.frequency.setValueAtTime(190, now);
      popOsc.frequency.exponentialRampToValueAtTime(52, now + 0.24);

      popGain.gain.setValueAtTime(0.18, now);
      popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

      popOsc.connect(popGain);
      popGain.connect(ctx.destination);
      popOsc.start(now);
      popOsc.stop(now + 0.28);

      // Sparkling celebration notes
      const chord = [587.33, 739.99, 880, 1174.66, 1318.51, 1567.98];
      chord.forEach((freq, i) => {
        this.playTone(freq, 0.04 + i * 0.055, 0.85, "sine", 0.045);
      });
    }

    playFinale() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((freq, i) => {
        this.playTone(freq, i * 0.06, 0.9, "sine", 0.045);
      });
    }
  }

  window.RomanticAudio = new RomanticAudio();
})();

/**
 * 2. High-performance Canvas particle engine for confetti poppers,
 * floating glowing hearts, sparkling stardust, and celebration bursts.
 */
(() => {
  const CONFETTI_PALETTE = [
    "#ff3b82",
    "#ff75b5",
    "#ffd166",
    "#fff0f6",
    "#c77dff",
    "#ff4d6d",
    "#ff9ebb",
    "#7bf1a8",
    "#72efdd"
  ];

  const SPARK_PALETTE = ["#fff4f8", "#ffd494", "#ff7eb6", "#e0aaff", "#ff3b82"];

  class ParticleEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.particles = [];
      this.ambient = [];
      this.rafId = null;
      this.lastTime = 0;
      this.paused = false;
      this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      this.handleResize = this.resize.bind(this);
      window.addEventListener("resize", this.handleResize, { passive: true });
      this.resize();
      this.seedAmbient();
      if (!this.reducedMotion) {
        this.startLoop();
      }
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    setPaused(paused) {
      this.paused = Boolean(paused);
      if (this.paused) {
        this.stopLoop();
        this.ctx.clearRect(0, 0, this.width, this.height);
      } else if (!this.reducedMotion) {
        this.startLoop();
      }
    }

    setReducedMotion(reduced) {
      this.reducedMotion = Boolean(reduced);
      if (this.reducedMotion) {
        this.particles = [];
        this.stopLoop();
        this.ctx.clearRect(0, 0, this.width, this.height);
      } else if (!this.paused) {
        this.startLoop();
      }
    }

    seedAmbient() {
      const count = Math.min(34, Math.max(18, Math.floor(this.width / 42)));
      this.ambient = [];
      for (let i = 0; i < count; i++) {
        this.ambient.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: 1.1 + Math.random() * 2.4,
          vy: -(8 + Math.random() * 18),
          vx: (Math.random() - 0.5) * 10,
          alpha: 0.2 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          color: SPARK_PALETTE[i % SPARK_PALETTE.length],
          isHeart: i % 5 === 0
        });
      }
    }

    startLoop() {
      if (this.rafId !== null || this.paused) return;
      this.lastTime = performance.now();
      const tick = (now) => {
        const dt = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;
        this.update(dt, now);
        this.render(now);
        if (!this.paused && (!this.reducedMotion || this.particles.length > 0)) {
          this.rafId = requestAnimationFrame(tick);
        } else {
          this.rafId = null;
        }
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    emitTrailSpark(x, y) {
      if (this.paused || this.reducedMotion) return;
      for (let i = 0; i < 3; i++) {
        this.particles.push({
          kind: "spark",
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 45,
          vy: (Math.random() - 0.5) * 45,
          size: 2.2 + Math.random() * 2.8,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.3,
          gravity: 20,
          drag: 0.96,
          color: SPARK_PALETTE[Math.floor(Math.random() * SPARK_PALETTE.length)]
        });
      }
      this.startLoop();
    }

    /**
     * Massive popper blast at arrow impact + side party popper cannons!
     */
    triggerPopperBlast(centerX, centerY) {
      if (this.paused) return;

      const isMobile = this.width < 640;
      const radialCount = this.reducedMotion ? 26 : isMobile ? 95 : 135;
      const cannonCount = this.reducedMotion ? 16 : isMobile ? 55 : 80;

      // 1. Center Radial Explosion (hearts, stars, confetti, sparkles)
      for (let i = 0; i < radialCount; i++) {
        const angle = (Math.PI * 2 * i) / radialCount + (Math.random() - 0.5) * 0.25;
        const speed = 150 + Math.random() * (isMobile ? 360 : 520);
        const roll = Math.random();
        let kind = "confetti";
        if (roll < 0.24) kind = "heart";
        else if (roll < 0.44) kind = "star";
        else if (roll < 0.62) kind = "spark";

        this.particles.push({
          kind,
          x: centerX,
          y: centerY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          size: kind === "heart" ? 8 + Math.random() * 10 : kind === "star" ? 6 + Math.random() * 7 : 6 + Math.random() * 8,
          aspect: 0.45 + Math.random() * 0.45,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 11,
          tiltPhase: Math.random() * Math.PI * 2,
          tiltSpeed: 5 + Math.random() * 7,
          life: 0,
          maxLife: 1.9 + Math.random() * 1.4,
          gravity: kind === "heart" ? 130 : 280,
          drag: 0.982,
          color: CONFETTI_PALETTE[Math.floor(Math.random() * CONFETTI_PALETTE.length)]
        });
      }

      // 2. Left & Right Confetti Popper Cannons
      this.fireCannon(0, this.height * 0.88, -Math.PI / 3.4, cannonCount);
      this.fireCannon(this.width, this.height * 0.88, -Math.PI + Math.PI / 3.4, cannonCount);

      this.startLoop();
    }

    triggerFinaleBurst(centerX, centerY) {
      if (this.paused) return;
      const isMobile = this.width < 640;
      const count = this.reducedMotion ? 24 : isMobile ? 90 : 125;

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 120 + Math.random() * (isMobile ? 320 : 440);
        const roll = Math.random();
        const kind = roll < 0.35 ? "heart" : roll < 0.58 ? "star" : "confetti";

        this.particles.push({
          kind,
          x: centerX,
          y: centerY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 90,
          size: kind === "heart" ? 9 + Math.random() * 11 : 6 + Math.random() * 8,
          aspect: 0.5 + Math.random() * 0.4,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
          tiltPhase: Math.random() * Math.PI * 2,
          tiltSpeed: 4 + Math.random() * 6,
          life: 0,
          maxLife: 2.1 + Math.random() * 1.3,
          gravity: kind === "heart" ? 110 : 250,
          drag: 0.984,
          color: CONFETTI_PALETTE[Math.floor(Math.random() * CONFETTI_PALETTE.length)]
        });
      }

      this.fireCannon(this.width * 0.12, this.height, -Math.PI / 2.6, Math.floor(count * 0.45));
      this.fireCannon(this.width * 0.88, this.height, -Math.PI + Math.PI / 2.6, Math.floor(count * 0.45));
      this.startLoop();
    }

    fireCannon(originX, originY, baseAngle, count) {
      const spread = 0.55;
      for (let i = 0; i < count; i++) {
        const angle = baseAngle + (Math.random() - 0.5) * spread;
        const speed = 420 + Math.random() * Math.min(540, this.height * 0.8);
        const roll = Math.random();
        const kind = roll < 0.16 ? "heart" : roll < 0.32 ? "star" : "confetti";

        this.particles.push({
          kind,
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: kind === "heart" ? 8 + Math.random() * 8 : 6 + Math.random() * 8,
          aspect: 0.42 + Math.random() * 0.48,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 12,
          tiltPhase: Math.random() * Math.PI * 2,
          tiltSpeed: 6 + Math.random() * 8,
          life: 0,
          maxLife: 2.2 + Math.random() * 1.4,
          gravity: 320,
          drag: 0.986,
          color: CONFETTI_PALETTE[Math.floor(Math.random() * CONFETTI_PALETTE.length)]
        });
      }
    }

    update(dt, now) {
      if (!this.reducedMotion) {
        for (const p of this.ambient) {
          p.y += p.vy * dt;
          p.x += (p.vx + Math.sin(now * 0.001 + p.phase) * 8) * dt;
          if (p.y < -20) {
            p.y = this.height + 20;
            p.x = Math.random() * this.width;
          }
          if (p.x < -20) p.x = this.width + 20;
          if (p.x > this.width + 20) p.x = -20;
        }
      }

      const nextParticles = [];
      for (const p of this.particles) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;

        const damp = Math.pow(p.drag, dt * 60);
        p.vx *= damp;
        p.vy = p.vy * damp + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.rotation !== undefined) {
          p.rotation += p.vRot * dt;
          p.tiltPhase += p.tiltSpeed * dt;
        }
        nextParticles.push(p);
      }
      this.particles = nextParticles;
    }

    drawHeart(ctx, size) {
      const s = size * 0.55;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.45);
      ctx.bezierCurveTo(-s * 1.15, -s * 0.35, -s * 0.65, -s * 1.25, 0, -s * 0.52);
      ctx.bezierCurveTo(s * 0.65, -s * 1.25, s * 1.15, -s * 0.35, 0, s * 0.45);
      ctx.closePath();
      ctx.fill();
    }

    drawStar(ctx, size) {
      const spikes = 4;
      const outer = size;
      const inner = size * 0.36;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const radius = i % 2 === 0 ? outer : inner;
        const angle = (i * Math.PI) / spikes;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    render(now) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // Ambient sparkles & soft bokeh hearts
      if (!this.reducedMotion) {
        for (const p of this.ambient) {
          const pulse = 0.55 + 0.45 * Math.sin(now * 0.002 + p.phase);
          ctx.save();
          ctx.globalAlpha = p.alpha * pulse;
          ctx.fillStyle = p.color;
          ctx.translate(p.x, p.y);
          if (p.isHeart) {
            this.drawHeart(ctx, p.r * 3.4);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Active burst particles
      for (const p of this.particles) {
        const progress = p.life / p.maxLife;
        const alpha = progress < 0.7 ? 1 : 1 - (progress - 0.7) / 0.3;

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);

        if (p.kind === "confetti") {
          ctx.rotate(p.rotation);
          const tiltScale = Math.cos(p.tiltPhase);
          ctx.scale(1, Math.abs(tiltScale) * 0.8 + 0.2);
          ctx.fillRect(-p.size / 2, (-p.size * p.aspect) / 2, p.size, p.size * p.aspect);
        } else if (p.kind === "heart") {
          ctx.rotate(Math.sin(p.tiltPhase) * 0.35);
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          this.drawHeart(ctx, p.size);
        } else if (p.kind === "star") {
          ctx.rotate(p.rotation);
          ctx.shadowColor = "#fff4f8";
          ctx.shadowBlur = 12;
          this.drawStar(ctx, p.size * 0.85);
        } else {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  window.ParticleEngine = ParticleEngine;
})();

/**
 * 3. Interactive Romantic Surprise Flow for Suttumaniiii 💋❤️
 */
(() => {
  const LOVE_MESSAGE =
    "My Dear Suttumaniiii 💋❤️\n\n" +
    "You are very special to me. I want to give you all the love, care and priority you deserve.\n\n" +
    "Please don't ever deceive me, and I promise I won't deceive you.\n\n" +
    "I want you to always be happy. Let's always understand, trust and support each other.\n\n" +
    "Let's meet on the 30th! I'll bring you a little surprise gift and buy you chocolates. 🍫❤️\n\n" +
    "Never forget how special you are to me. You will always have a special place in my heart.\n\n" +
    "With lots of love, just for you! 💋❤️";

  const prefersReducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  // DOM References
  const canvas = document.getElementById("fx-canvas");
  const impactFlash = document.getElementById("impact-flash");
  const srAnnouncer = document.getElementById("sr-announcer");

  const btnToggleSound = document.getElementById("toggle-sound");
  const btnToggleMotion = document.getElementById("toggle-motion");

  const stageWelcome = document.getElementById("stage-welcome");
  const stageArrow = document.getElementById("stage-arrow");
  const stageLove = document.getElementById("stage-love");
  const stageFinale = document.getElementById("stage-finale");

  const btnOpenSurprise = document.getElementById("btn-open-surprise");
  const btnShootArrow = document.getElementById("btn-shoot-arrow");
  const btnToFinale = document.getElementById("btn-to-finale");
  const btnOneMore = document.getElementById("btn-one-more");
  const btnReplay = document.getElementById("btn-replay");

  const arrowArena = document.getElementById("arrow-arena");
  const targetHeartWrap = document.getElementById("target-heart-wrap");
  const heartCenterAnchor = document.getElementById("heart-center-anchor");
  const shockwave1 = document.getElementById("impact-shockwave");
  const shockwave2 = document.getElementById("impact-shockwave-2");
  const cupidArrow = document.getElementById("cupid-arrow");

  const loveLine1 = document.getElementById("love-line-1");
  const loveLine2 = document.getElementById("love-line-2");
  const loveFloatingHearts = document.getElementById("love-floating-hearts");

  const messageCard = document.getElementById("message-card");
  const messageScrollBody = document.getElementById("message-scroll-body");
  const typedMessageEl = document.getElementById("typed-message");
  const typingCursorEl = document.getElementById("typing-cursor");
  const messageActionsEl = document.getElementById("message-actions");

  const finaleHeart = document.getElementById("finale-heart");
  const finalLoveNote = document.getElementById("final-love-note");

  const particles = new window.ParticleEngine(canvas);
  const audio = window.RomanticAudio;

  let activeTimers = [];
  let typingCancelled = false;
  let arrowShot = false;
  let motionPaused = false;
  let activeArrowAnim = null;
  let supportsDisplayTransition;

  /**
   * Reliable discrete display transition probe (handles Firefox where
   * transition-behavior: allow-discrete parses but doesn't animate display).
   */
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
      supportsDisplayTransition = false;
      return false;
    }
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = "none";
    supportsDisplayTransition = getComputedStyle(probe).display === "block";
    probe.remove();
    return supportsDisplayTransition;
  }

  async function hideElement(el) {
    if (el.hidden) return;
    if (canTransitionDisplay()) {
      el.hidden = true;
    } else {
      el.setAttribute("data-closing", "");
    }
    const animations = el.getAnimations();
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 900))
      ]);
    }
    if (el.hasAttribute("data-closing")) {
      el.removeAttribute("data-closing");
      el.hidden = true;
    }
  }

  function showElement(el) {
    el.removeAttribute("data-closing");
    el.hidden = false;
  }

  function addTimer(fn, delay) {
    const id = setTimeout(fn, delay);
    activeTimers.push(id);
    return id;
  }

  function clearAllTimers() {
    for (const id of activeTimers) {
      clearTimeout(id);
    }
    activeTimers = [];
  }

  function announce(text) {
    if (!srAnnouncer) return;
    srAnnouncer.textContent = "";
    requestAnimationFrame(() => {
      srAnnouncer.textContent = text;
    });
  }

  function splitGraphemes(str) {
    if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
      const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
      return Array.from(segmenter.segment(str), (s) => s.segment);
    }
    return Array.from(str);
  }

  async function transitionStage(fromStage, toStage, focusSelector) {
    if (fromStage && !fromStage.hidden) {
      await hideElement(fromStage);
    }
    showElement(toStage);

    // Ensure focus moves cleanly for keyboard & screen-reader users
    if (focusSelector) {
      const target = toStage.querySelector(focusSelector);
      if (target) {
        requestAnimationFrame(() => target.focus({ preventScroll: true }));
      }
    }
  }

  /**
   * Computes live geometry between the arrow and the exact center of the 3D heart.
   */
  function computeArrowTrajectory() {
    // Temporarily clear inline transform to measure exact rest box
    const prevTransform = cupidArrow.style.transform;
    cupidArrow.style.transform = "none";

    const arenaRect = arrowArena.getBoundingClientRect();
    const scaleFactor = arrowArena.offsetWidth > 0 ? arenaRect.width / arrowArena.offsetWidth : 1;

    const arrowRect = cupidArrow.getBoundingClientRect();
    const anchorRect = heartCenterAnchor.getBoundingClientRect();

    cupidArrow.style.transform = prevTransform;

    const arrowCenterX = arrowRect.left + arrowRect.width / 2;
    const arrowCenterY = arrowRect.top + arrowRect.height / 2;

    const heartCenterX = anchorRect.left + anchorRect.width / 2;
    const heartCenterY = anchorRect.top + anchorRect.height / 2;

    const dx = (heartCenterX - arrowCenterX) / scaleFactor;
    const dy = (heartCenterY - arrowCenterY) / scaleFactor;
    const angleRad = Math.atan2(dy, dx);
    const angleDeg = (angleRad * 180) / Math.PI;

    // Arrowhead tip sits at x=212 in viewBox 0..220 (~0.4636 of width past center).
    // Stop slightly past heart center so the arrowhead visibly embeds into the heart!
    const arrowLocalWidth = arrowRect.width / scaleFactor;
    const tipFromCenter = arrowLocalWidth * (212 / 220 - 0.5);
    const embedOffset = Math.min(20, arrowLocalWidth * 0.09);
    const stopDistanceFromCenter = tipFromCenter - embedOffset;

    const targetDx = dx - Math.cos(angleRad) * stopDistanceFromCenter;
    const targetDy = dy - Math.sin(angleRad) * stopDistanceFromCenter;

    return {
      angleRad,
      angleDeg,
      targetDx,
      targetDy,
      heartCenterX,
      heartCenterY,
      arrowCenterX,
      arrowCenterY
    };
  }

  function aimArrow() {
    if (arrowShot || stageArrow.hidden) return;
    const { angleDeg } = computeArrowTrajectory();
    cupidArrow.style.transform = `rotate(${angleDeg}deg)`;
    cupidArrow.classList.add("is-ready");
  }

  async function shootArrow() {
    if (arrowShot) return;
    arrowShot = true;
    btnShootArrow.disabled = true;

    cupidArrow.classList.remove("is-ready");
    if (activeArrowAnim) {
      activeArrowAnim.cancel();
      activeArrowAnim = null;
    }

    const {
      angleDeg,
      targetDx,
      targetDy,
      heartCenterX,
      heartCenterY
    } = computeArrowTrajectory();

    audio.playWhoosh();

    const isReduced = prefersReducedMotionQuery.matches || motionPaused;
    const flightDuration = isReduced ? 10 : 680;

    let trailRaf = null;
    if (!isReduced) {
      const emitAlongFlight = () => {
        const rect = cupidArrow.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        particles.emitTrailSpark(cx, cy);
        if (activeArrowAnim && activeArrowAnim.playState === "running") {
          trailRaf = requestAnimationFrame(emitAlongFlight);
        }
      };

      activeArrowAnim = cupidArrow.animate(
        [
          { transform: `translate3d(0px, 0px, 0px) rotate(${angleDeg}deg) scale(1)` },
          { transform: `translate3d(${targetDx * 0.25}px, ${targetDy * 0.25}px, 0px) rotate(${angleDeg}deg) scale(1.04)`, offset: 0.28 },
          { transform: `translate3d(${targetDx}px, ${targetDy}px, 0px) rotate(${angleDeg}deg) scale(0.96)` }
        ],
        {
          duration: flightDuration,
          easing: "cubic-bezier(0.22, 0.88, 0.32, 1)",
          fill: "forwards"
        }
      );

      trailRaf = requestAnimationFrame(emitAlongFlight);
      try {
        await activeArrowAnim.finished;
      } catch (_) {
        // Ignore if cancelled during replay
      }
      if (trailRaf) cancelAnimationFrame(trailRaf);
    } else {
      cupidArrow.style.transform = `translate3d(${targetDx}px, ${targetDy}px, 0px) rotate(${angleDeg}deg)`;
    }

    if (!arrowShot) return;

    // Lock final embedded position
    cupidArrow.style.transform = `translate3d(${targetDx}px, ${targetDy}px, 0px) rotate(${angleDeg}deg)`;
    cupidArrow.classList.add("is-embedded");

    // STAGE 3: EXACT MOMENT OF IMPACT — POPPERS BLAST!
    triggerImpactExplosion(heartCenterX, heartCenterY);
  }

  function triggerImpactExplosion(originX, originY) {
    // 1. Expand & pulse the 3D heart + concentric shockwaves
    targetHeartWrap.classList.remove("is-hit");
    shockwave1.classList.remove("is-active");
    shockwave2.classList.remove("is-active");
    impactFlash.classList.remove("is-flashing");

    // Force style recalc for reliable replay
    void targetHeartWrap.offsetWidth;

    targetHeartWrap.classList.add("is-hit");
    shockwave1.classList.add("is-active");
    shockwave2.classList.add("is-active");

    // 2. Smooth radial flash bloom (WCAG safe: single smooth bloom)
    if (!prefersReducedMotionQuery.matches && !motionPaused) {
      impactFlash.classList.add("is-flashing");
    }

    // 3. Confetti poppers + floating hearts + glowing stars + sound
    particles.triggerPopperBlast(originX, originY);
    audio.playImpactBlast();
    announce("Arrow hit the heart! Confetti celebration for Suttumaniiii.");

    // 4. After explosion peak, reveal Stylish Love Text
    addTimer(() => {
      revealLoveStage();
    }, 1250);
  }

  function populateFloatingHearts() {
    loveFloatingHearts.innerHTML = "";
    const symbols = ["❤️", "💗", "💋", "💖", "✨", "💕"];
    const count = window.innerWidth < 600 ? 12 : 18;
    for (let i = 0; i < count; i++) {
      const span = document.createElement("span");
      span.className = "dom-float-heart";
      span.textContent = symbols[i % symbols.length];
      span.style.left = `${4 + (i * (92 / count)) + (Math.random() * 4 - 2)}%`;
      span.style.setProperty("--size", `${0.95 + Math.random() * 0.9}rem`);
      span.style.setProperty("--dur", `${6.2 + Math.random() * 4.5}s`);
      span.style.setProperty("--delay", `${(i * 0.45) % 5}s`);
      span.style.setProperty("--drift", `${(Math.random() - 0.5) * 70}px`);
      loveFloatingHearts.appendChild(span);
    }
  }

  async function revealLoveStage() {
    populateFloatingHearts();
    await transitionStage(stageArrow, stageLove);

    // Trigger love text animations sequentially
    loveLine1.classList.add("is-revealed");
    loveLine2.classList.add("is-revealed");
    announce("I love you, Suttumaniiii!");

    // Wait until love text animation finishes completely before opening message card
    const waitMs = prefersReducedMotionQuery.matches ? 450 : 1850;
    addTimer(() => {
      openSpecialLoveMessage();
    }, waitMs);
  }

  async function openSpecialLoveMessage() {
    showElement(messageCard);

    // Wait for the glass card's smooth opening animation before typing starts
    const openDelay = prefersReducedMotionQuery.matches ? 150 : 880;
    addTimer(() => {
      startTypingMessage();
    }, openDelay);
  }

  async function startTypingMessage() {
    typingCancelled = false;
    typedMessageEl.textContent = "";
    typingCursorEl.classList.remove("is-done");
    messageActionsEl.hidden = true;

    if (prefersReducedMotionQuery.matches) {
      typedMessageEl.textContent = LOVE_MESSAGE;
      finishTypingMessage();
      return;
    }

    const graphemes = splitGraphemes(LOVE_MESSAGE);
    let buffer = "";

    for (let i = 0; i < graphemes.length; i++) {
      if (typingCancelled) return;
      const ch = graphemes[i];
      buffer += ch;
      typedMessageEl.textContent = buffer;

      // Keep newest line smoothly visible inside glass card on mobile
      if (messageScrollBody.scrollHeight > messageScrollBody.clientHeight) {
        messageScrollBody.scrollTop = messageScrollBody.scrollHeight;
      }

      let delay = 28 + Math.random() * 18;
      if (ch === "," || ch === ";") delay = 145;
      else if (ch === "." || ch === "!" || ch === "?") delay = 270;
      else if (ch === "\n") delay = 220;

      await new Promise((resolve) => addTimer(resolve, delay));
    }

    if (!typingCancelled) {
      finishTypingMessage();
    }
  }

  function finishTypingMessage() {
    typingCursorEl.classList.add("is-done");
    showElement(messageActionsEl);
    announce("Special love letter is complete. You can now continue to the final surprise.");
  }

  async function goToFinale() {
    audio.playFinale();
    await transitionStage(stageLove, stageFinale, "#btn-one-more");

    // Subtle celebration sparkle around the finale heart
    const rect = finaleHeart.getBoundingClientRect();
    particles.triggerFinaleBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
  }

  function triggerOneMoreSurprise() {
    audio.playFinale();

    finaleHeart.classList.remove("is-celebrating");
    void finaleHeart.offsetWidth;
    finaleHeart.classList.add("is-celebrating");

    const rect = finaleHeart.getBoundingClientRect();
    particles.triggerFinaleBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);

    if (finalLoveNote.hidden) {
      showElement(finalLoveNote);
    }
    if (btnReplay.hidden) {
      showElement(btnReplay);
    }

    announce("Sending you unlimited love, Suttumaniiii!");
  }

  async function replayFromStart() {
    clearAllTimers();
    typingCancelled = true;
    arrowShot = false;
    if (activeArrowAnim) {
      activeArrowAnim.cancel();
      activeArrowAnim = null;
    }

    // Reset Arrow Stage
    btnShootArrow.disabled = false;
    cupidArrow.style.transform = "";
    cupidArrow.classList.remove("is-embedded", "is-ready");
    targetHeartWrap.classList.remove("is-hit");
    shockwave1.classList.remove("is-active");
    shockwave2.classList.remove("is-active");
    impactFlash.classList.remove("is-flashing");

    // Reset Love & Message Stage
    loveLine1.classList.remove("is-revealed");
    loveLine2.classList.remove("is-revealed");
    loveFloatingHearts.innerHTML = "";
    messageCard.hidden = true;
    messageCard.removeAttribute("data-closing");
    typedMessageEl.textContent = "";
    typingCursorEl.classList.remove("is-done");
    messageActionsEl.hidden = true;

    // Reset Finale Stage
    finaleHeart.classList.remove("is-celebrating");
    finalLoveNote.hidden = true;
    btnReplay.hidden = true;

    await transitionStage(stageFinale, stageWelcome, "#btn-open-surprise");
    announce("Returned to welcome screen.");
  }

  // =========================================================================
  // Event Listeners
  // =========================================================================

  btnOpenSurprise.addEventListener("click", async () => {
    audio.playChime();
    await transitionStage(stageWelcome, stageArrow, "#btn-shoot-arrow");
    requestAnimationFrame(() => aimArrow());
    announce("Arrow and heart ready. Press Shoot the Arrow.");
  });

  btnShootArrow.addEventListener("click", () => {
    shootArrow();
  });

  btnToFinale.addEventListener("click", () => {
    goToFinale();
  });

  btnOneMore.addEventListener("click", () => {
    triggerOneMoreSurprise();
  });

  btnReplay.addEventListener("click", () => {
    replayFromStart();
  });

  btnToggleSound.addEventListener("click", () => {
    const nextMuted = !audio.muted;
    audio.setMuted(nextMuted);
    btnToggleSound.querySelector(".pill-control__icon").textContent = nextMuted ? "🔇" : "🔊";
    btnToggleSound.querySelector(".pill-control__label").textContent = nextMuted ? "Sound Muted" : "Sound On";
    btnToggleSound.setAttribute(
      "aria-label",
      nextMuted ? "Sound Muted, unmute romantic sound effects" : "Sound On, mute romantic sound effects"
    );
  });

  btnToggleMotion.addEventListener("click", () => {
    motionPaused = !motionPaused;
    document.body.classList.toggle("is-motion-paused", motionPaused);
    particles.setPaused(motionPaused);
    btnToggleMotion.querySelector(".pill-control__icon").textContent = motionPaused ? "▶️" : "✨";
    btnToggleMotion.querySelector(".pill-control__label").textContent = motionPaused
      ? "Play Effects"
      : "Pause Effects";
  });

  window.addEventListener(
    "resize",
    () => {
      if (!stageArrow.hidden && !arrowShot) {
        aimArrow();
      }
    },
    { passive: true }
  );

  prefersReducedMotionQuery.addEventListener("change", (event) => {
    particles.setReducedMotion(event.matches);
  });
})();

