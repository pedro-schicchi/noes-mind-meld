/* =========================================================
   Noe's Mind Meld — game.js
   ---------------------------------------------------------
   1. Config & helpers
   2. State
   3. DOM references
   4. Dial drawing (SVG)
   5. Animation helpers (tween, confetti)
   6. Sound effects
   7. Character
   8. Scoring
   9. Game flow (setup → turns → win)
   10. Rendering
   11. Input (buttons, pointer, keyboard)
   ========================================================= */
(function () {
  'use strict';

  /* ========== 1. CONFIG & HELPERS ========== */

  const DEFAULT_WIN_SCORE = 10;
  const BAND_DEG = 7;          // width of ONE scoring band, in degrees (5 bands = 35°)
  const FACE_R = 100;          // dial face radius (SVG units)

  /** Animation lengths in ms. Set to 0 automatically under prefers-reduced-motion. */
  const DURATION = {
    spin: 2400,
    peek: 450,
    reveal: 1400,
    close: 600,
    snap: 260,
    keyStep: 90,
    count: 900,
  };

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reducedMotion = () => motionQuery.matches;
  const dur = (name) => (reducedMotion() ? 0 : DURATION[name]);

  const $ = (id) => document.getElementById(id);
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /** Create an SVG element with attributes, optionally appended to a parent. */
  function svgEl(tag, attrs, parent) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const key in attrs) el.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(el);
    return el;
  }

  /** Point on the dial. Angle 0° = left end, 90° = top, 180° = right end. */
  function polar(angleDeg, r) {
    const a = (angleDeg * Math.PI) / 180;
    return [-r * Math.cos(a), -r * Math.sin(a)];
  }

  /** Pie-slice path from the center between two dial angles (a1 < a2). */
  function wedgePath(a1, a2, r) {
    const [x1, y1] = polar(a1, r);
    const [x2, y2] = polar(a2, r);
    const largeArc = a2 - a1 > 180 ? 1 : 0;
    return `M0 0 L${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
  }

  /** Fisher–Yates shuffle (returns a new array). */
  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ========== 2. STATE ========== */

  /*
    phase:
      'setup'    – setup screen
      'closing'  – cover closing at the start of a turn
      'ready'    – card shown, waiting for Spin (New card allowed once)
      'spinning' – wheel spinning
      'spun'     – target hidden, waiting for the clue-giver to Peek
      'peeking'  – cover open for the clue-giver
      'guessing' – cover closed, team moves the pointer
      'bonus'    – pointer locked, opponent picks Left/Right (bonus mode only)
      'revealed' – round scored, waiting for Next turn
      'over'     – win screen
  */
  const state = {
    screen: 'setup',
    phase: 'setup',
    busy: false,               // true while an animation runs (all actions disabled)
    teams: [{ name: 'Team 1', score: 0 }, { name: 'Team 2', score: 0 }],
    shownScores: [0, 0],       // what the scoreboard shows (for the count-up)
    active: 0,                 // index of the team whose turn it is
    bonusEnabled: false,
    winScore: DEFAULT_WIN_SCORE,
    deck: [],                  // shuffled card indexes not yet used this session
    cardIndex: -1,
    redrawUsed: false,
    target: 90,                // target center angle (0–180)
    pointer: 90,               // where the team's pointer is (0–180)
    pointerShown: 90,          // drawn angle (differs while animating)
    coverAngle: 0,             // 0 = closed, 180 = open
    swirlAngle: 0,
    bonusChoice: null,         // 'left' | 'right' | null
    result: null,
    moods: ['idle', 'idle'],      // per team: idle | cranking | happy | sad
  };

  const activeTeam = () => state.teams[state.active];
  const otherTeam = () => state.teams[1 - state.active];
  const currentCard = () => SPECTRUMS[state.cardIndex] || ['?', '?'];

  /* ========== 3. DOM REFERENCES ========== */

  const dom = {
    screens: { setup: $('screen-setup'), game: $('screen-game'), win: $('screen-win') },
    form: $('setup-form'),
    nameInputs: [$('team-a-name'), $('team-b-name')],
    starterLabels: [$('starter-a-label'), $('starter-b-label')],
    bonusToggle: $('bonus-toggle'),

    winScoreInput: $('win-score'),
    howToWinScore: $('how-to-win-score'),

    teamBoxes: [$('team-0'), $('team-1')],
    teamNames: [$('team-0-name'), $('team-1-name')],
    teamScores: [$('team-0-score'), $('team-1-score')],
    teamProgress: [$('team-0-progress'), $('team-1-progress')],
    goal: $('scoreboard-goal'),
    goalScore: $('goal-score'),

    muteBtn: $('mute-btn'),
    quitBtn: $('quit-btn'),

    stage: document.querySelector('.stage'),
    banner: $('banner'),
    labelLeft: $('label-left'),
    labelRight: $('label-right'),
    dial: $('dial'),
    ticks: $('ticks'),
    target: $('target'),
    cover: $('cover'),
    swirl: $('cover-swirl'),
    pointer: $('pointer'),
    floatLayer: $('float-layer'),
    // index = team: [0] Watermelons (left), [1] Cats (right)
    characterWraps: [$('character-wrap-0'), $('character-wrap-1')],
    characters: [$('character-0'), $('character-1')],
    winCharacters: [$('win-character-0'), $('win-character-1')],

    hint: $('hint'),
    btn: {
      newCard: $('btn-newcard'),
      spin: $('btn-spin'),
      peek: $('btn-peek'),
      lock: $('btn-lock'),
      left: $('btn-left'),
      right: $('btn-right'),
      reveal: $('btn-reveal'),
      next: $('btn-next'),
    },
    peekLabel: $('peek-label'),
    bonusChoice: $('bonus-choice'),
    bonusWho: $('bonus-who'),

    winnerName: $('winner-name'),
    winTitle: $('winner-name'),
    finalScore: $('final-score'),
    btnAgain: $('btn-again'),
    btnChange: $('btn-change'),
    confetti: $('confetti'),
  };

  /* ========== 4. DIAL DRAWING ========== */

  /** Build the tick marks, target bands and cover swirl once at startup. */
  function buildDial() {
    // Tick marks every 10°, longer every 30°
    for (let a = 0; a <= 180; a += 10) {
      const major = a % 30 === 0;
      const [x1, y1] = polar(a, FACE_R - (major ? 9 : 5));
      const [x2, y2] = polar(a, FACE_R - 1);
      svgEl('line', { x1, y1, x2, y2, class: major ? 'tick tick--major' : 'tick' }, dom.ticks);
    }

    // Target: 5 bands drawn centered on 90° (straight up), then rotated into place
    const bands = [
      { from: -2.5, to: -1.5, color: 'green', pts: 2 },
      { from: -1.5, to: -0.5, color: 'blue', pts: 3 },
      { from: -0.5, to: 0.5, color: 'red', pts: 4 },
      { from: 0.5, to: 1.5, color: 'blue', pts: 3 },
      { from: 1.5, to: 2.5, color: 'green', pts: 2 },
    ];
    bands.forEach((b) => {
      svgEl('path', {
        d: wedgePath(90 + b.from * BAND_DEG, 90 + b.to * BAND_DEG, FACE_R),
        class: `band band--${b.color}`,
      }, dom.target);
    });
    bands.forEach((b) => {
      const offset = ((b.from + b.to) / 2) * BAND_DEG;
      const label = svgEl('text', { x: 0, y: -(FACE_R - 14), class: 'band-num', transform: `rotate(${offset})` }, dom.target);
      label.textContent = b.pts;
    });

    // Cover swirl: alternating rays around a full circle (it spins)
    const rays = 18;
    for (let i = 0; i < rays; i++) {
      const a1 = (360 / rays) * i;
      svgEl('path', { d: wedgePath(a1, a1 + 360 / rays, 130), class: i % 2 ? 'ray--a' : 'ray--b' }, dom.swirl);
    }
  }

  function drawPointer(angle) {
    state.pointerShown = angle;
    dom.pointer.setAttribute('transform', `rotate(${clamp(angle, -4, 184).toFixed(2)})`);
  }

  function drawCover(angle) {
    state.coverAngle = angle;
    dom.cover.setAttribute('transform', `rotate(${angle.toFixed(2)})`);
  }

  function drawSwirl(angle) {
    state.swirlAngle = angle;
    dom.swirl.setAttribute('transform', `rotate(${angle.toFixed(2)})`);
  }

  /** Put the (hidden) target at state.target. */
  function placeTarget() {
    dom.target.setAttribute('transform', `rotate(${(state.target - 90).toFixed(2)})`);
    dom.target.setAttribute('visibility', 'visible');
  }

  function hideTarget() {
    dom.target.setAttribute('visibility', 'hidden');
  }

  /* ========== 5. ANIMATION HELPERS ========== */

  const ease = {
    linear: (t) => t,
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outQuart: (t) => 1 - Math.pow(1 - t, 4),
    outBack: (t) => {
      const c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
  };

  /**
   * Animate a number from `from` to `to`, calling onUpdate each frame.
   * Returns a cancel function. Calls onDone when finished (not when cancelled).
   */
  function tween(from, to, ms, easing, onUpdate, onDone) {
    if (ms <= 0) {
      onUpdate(to);
      if (onDone) onDone();
      return () => {};
    }
    const start = performance.now();
    let rafId = 0;
    let cancelled = false;
    const step = (now) => {
      if (cancelled) return;
      const t = Math.min(1, (now - start) / ms);
      onUpdate(from + (to - from) * easing(t));
      if (t < 1) rafId = requestAnimationFrame(step);
      else if (onDone) onDone();
    };
    rafId = requestAnimationFrame(step);
    return () => { cancelled = true; cancelAnimationFrame(rafId); };
  }

  /** Promise version of tween (for the cover and spin sequences). */
  const tweenAsync = (from, to, ms, easing, onUpdate) =>
    new Promise((resolve) => tween(from, to, ms, easing, onUpdate, resolve));

  const animateCover = (to, ms, easing = ease.inOutCubic) => tweenAsync(state.coverAngle, to, ms, easing, drawCover);

  /** Re-trigger a CSS animation class on an element. */
  function replayClass(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth; // force reflow so the animation restarts
    el.classList.add(cls);
  }

  /** Simple canvas confetti. */
  const Confetti = (() => {
    const canvas = dom.confetti;
    const ctx = canvas.getContext('2d');
    const colors = ['#FFD23F', '#FF5DA2', '#3DDC84', '#3A86FF', '#FF3B3B', '#19B5A8', '#FF8A3D', '#ffffff'];
    let pieces = [];
    let rafId = 0;
    let width = 0, height = 0;

    function resize() {
      const dpr = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function add(count, origin) {
      for (let i = 0; i < count; i++) {
        const fromTop = origin === 'top';
        pieces.push({
          x: fromTop ? Math.random() * width : width * (0.5 + (Math.random() - 0.5) * 0.2),
          y: fromTop ? -20 - Math.random() * height * 0.5 : height * 0.45,
          vx: fromTop ? (Math.random() - 0.5) * 3 : (Math.random() - 0.5) * 22,
          vy: fromTop ? 2 + Math.random() * 3 : -8 - Math.random() * 14,
          size: 7 + Math.random() * 9,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.3,
          color: colors[(Math.random() * colors.length) | 0],
          round: Math.random() < 0.3,
          wobble: Math.random() * 10,
        });
      }
      if (!rafId) rafId = requestAnimationFrame(frame);
    }

    function frame() {
      ctx.clearRect(0, 0, width, height);
      pieces.forEach((p) => {
        p.vy = Math.min(p.vy + 0.32, 7);
        p.vx *= 0.985;
        p.wobble += 0.1;
        p.x += p.vx + Math.sin(p.wobble) * 0.8;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        }
        ctx.restore();
      });
      pieces = pieces.filter((p) => p.y < height + 40);
      rafId = pieces.length ? requestAnimationFrame(frame) : 0;
      if (!rafId) ctx.clearRect(0, 0, width, height);
    }

    window.addEventListener('resize', resize);
    resize();

    return {
      /** Burst from the middle of the screen. */
      burst(count = 120) { if (!reducedMotion()) add(count, 'center'); },
      /** Rain from the top (win screen). */
      rain(count = 260) { if (!reducedMotion()) add(count, 'top'); },
      clear() { pieces = []; },
    };
  })();

  /* ========== 6. SOUND EFFECTS (Web Audio, no files needed) ========== */

  const Sound = (() => {
    let ctx = null;
    let muted = false;

    function audio() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }

    /** One short synth note. */
    function tone(freq, { len = 0.15, type = 'sine', vol = 0.15, delay = 0, to = null } = {}) {
      const c = audio();
      if (!c) return;
      const t = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (to) osc.frequency.exponentialRampToValueAtTime(to, t + len);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
      osc.connect(gain).connect(c.destination);
      osc.start(t);
      osc.stop(t + len + 0.05);
    }

    const notes = (list, opts) => list.forEach((f, i) => tone(f, { ...opts, delay: i * (opts.gap || 0.1) }));

    const library = {
      click: () => tone(620, { len: 0.06, type: 'triangle', vol: 0.08 }),
      tick: () => tone(1500, { len: 0.025, type: 'square', vol: 0.03 }),
      card: () => notes([520, 780], { len: 0.1, type: 'triangle', vol: 0.12, gap: 0.07 }),
      spinStop: () => notes([440, 660], { len: 0.12, type: 'triangle', vol: 0.14, gap: 0.08 }),
      open: () => tone(260, { len: 0.3, type: 'sawtooth', vol: 0.04, to: 820 }),
      close: () => tone(820, { len: 0.25, type: 'sawtooth', vol: 0.04, to: 260 }),
      drumroll: () => { for (let i = 0; i < 12; i++) tone(180 + i * 18, { len: 0.06, type: 'square', vol: 0.035, delay: i * 0.1 }); },
      score4: () => notes([523, 659, 784, 1047, 1319], { len: 0.18, type: 'triangle', vol: 0.16, gap: 0.09 }),
      score3: () => notes([523, 659, 784], { len: 0.18, type: 'triangle', vol: 0.15, gap: 0.1 }),
      score2: () => notes([523, 659], { len: 0.2, type: 'triangle', vol: 0.14, gap: 0.12 }),
      score0: () => notes([392, 370, 349, 262], { len: 0.32, type: 'sawtooth', vol: 0.06, gap: 0.26 }),
      bonus: () => notes([880, 1175], { len: 0.12, type: 'sine', vol: 0.15, gap: 0.08 }),
      win: () => notes([523, 523, 523, 659, 784, 659, 784, 1047], { len: 0.22, type: 'triangle', vol: 0.16, gap: 0.13 }),
    };

    return {
      play(name) { if (!muted && library[name]) library[name](); },
      toggle() { muted = !muted; return muted; },
      get muted() { return muted; },
    };
  })();

  /* ========== 7. CHARACTER ========== */

  /** Send the mood to an <object> holding character.svg (works from file:// too). */
  function postMood(objectEl, mood) {
    try {
      if (objectEl && objectEl.contentWindow) {
        objectEl.contentWindow.postMessage({ type: 'mind-meld-character', mood }, '*');
      }
    } catch (err) { /* character not loaded yet: ignore */ }
  }

  /** Set one team's character mood: 'idle' | 'cranking' | 'happy' | 'sad' */
  function setCharacter(team, mood) {
    state.moods[team] = mood;
    postMood(dom.characters[team], mood);
    // whole-body motion is done by the page, so it also works with a single-image character
    const wrap = dom.characterWraps[team];
    wrap.classList.remove('mood-idle', 'mood-cranking', 'mood-happy', 'mood-sad');
    wrap.classList.add(`mood-${mood}`);
  }

  function setBothCharacters(mood) {
    setCharacter(0, mood);
    setCharacter(1, mood);
  }

  /** After a reveal: the playing team reacts to its points, the rival to the bonus (or gloats). */
  function reactToResult(result) {
    const team = state.active;
    const rival = 1 - team;
    if (result.points === 4) setCharacter(team, 'happy');
    else if (result.points === 0) setCharacter(team, 'sad');
    else setCharacter(team, 'idle');

    if (result.bonusAwarded || result.points === 0) setCharacter(rival, 'happy');
    else if (result.points === 4) setCharacter(rival, 'sad');
    else setCharacter(rival, 'idle');
  }

  /* ========== 8. SCORING ========== */

  /** Points for a pointer angle vs. the target center angle. */
  function pointsFor(pointer, target) {
    const diff = Math.abs(pointer - target);
    if (diff <= BAND_DEG * 0.5) return 4;
    if (diff <= BAND_DEG * 1.5) return 3;
    if (diff <= BAND_DEG * 2.5) return 2;
    return 0;
  }

  /** Was the opponent's left/right guess right? (target exactly on the pointer = wrong) */
  function sideIsCorrect(choice, pointer, target) {
    if (choice === 'left') return target < pointer;
    if (choice === 'right') return target > pointer;
    return false;
  }

  /** Full round result. */
  function scoreRound(pointer, target, bonusChoice) {
    const points = pointsFor(pointer, target);
    const bonusCorrect = bonusChoice ? sideIsCorrect(bonusChoice, pointer, target) : false;
    const bonusAwarded = !!bonusChoice && bonusCorrect && points < 4;
    return { points, bonusChoice, bonusCorrect, bonusAwarded, distance: Math.abs(pointer - target) };
  }

  /** Winner index, or null if nobody reached the goal. Tie → the team that just played. */
  function findWinner() {
    const [a, b] = state.teams.map((t) => t.score);
    if (a < state.winScore && b < state.winScore) return null;
    if (a === b) return state.active;
    return a > b ? 0 : 1;
  }

  const RESULT_TEXT = {
    4: { title: 'Bullseye!', emoji: '🎯' },
    3: { title: 'So close!', emoji: '🔥' },
    2: { title: 'Nice!', emoji: '👍' },
    0: { title: 'Missed!', emoji: '💨' },
  };

  /* ========== 9. GAME FLOW ========== */

  function showScreen(name) {
    state.screen = name;
    Object.entries(dom.screens).forEach(([key, el]) => el.classList.toggle('is-active', key === name));
  }

  /** Cards are drawn from a shuffled deck so nothing repeats within the session. */
  function drawCard() {
    if (!state.deck.length) {
      // Every card has been used: reshuffle, but never repeat the current one back-to-back
      state.deck = shuffle(SPECTRUMS.map((_, i) => i)).filter((i) => i !== state.cardIndex);
    }
    state.cardIndex = state.deck.pop();
  }

  function startGame({ names, starter, bonus, winScore }) {
    state.teams = names.map((name) => ({ name, score: 0 }));
    state.winScore = winScore;
    state.shownScores = [0, 0];
    state.active = starter;
    state.bonusEnabled = bonus;
    showScreen('game');
    renderScoreboard();
    startTurn();
  }

  async function startTurn() {
    state.phase = 'closing';
    state.busy = true;
    state.redrawUsed = false;
    state.bonusChoice = null;
    state.result = null;
    setBothCharacters('idle');
    drawCard();
    renderCard(true);
    render();
    setPointer(90, dur('snap'));

    if (state.coverAngle > 0) {
      Sound.play('close');
      await animateCover(0, dur('close'));
    }
    hideTarget();
    state.phase = 'ready';
    state.busy = false;
    render();
  }

  function newCard() {
    if (state.busy || state.phase !== 'ready' || state.redrawUsed) return;
    state.redrawUsed = true;
    drawCard();
    Sound.play('card');
    renderCard(true);
    render();
  }

  async function spin() {
    if (state.busy || state.phase !== 'ready') return;
    state.phase = 'spinning';
    state.busy = true;
    render();

    // Pick the target now; it stays hidden under the cover
    state.target = Math.round(Math.random() * 1800) / 10; // 0.0–180.0°
    hideTarget();
    setCharacter(state.active, 'cranking');

    const turns = 3 + Math.random() * 2;
    let lastTick = Math.floor(state.swirlAngle / 20);
    await tweenAsync(state.swirlAngle, state.swirlAngle + 360 * turns, dur('spin'), ease.outQuart, (a) => {
      drawSwirl(a);
      const tick = Math.floor(a / 20);
      if (tick !== lastTick) { lastTick = tick; Sound.play('tick'); }
    });
    if (reducedMotion()) await sleep(250);
    drawSwirl(state.swirlAngle % 360);

    placeTarget();
    setCharacter(state.active, 'idle');
    Sound.play('spinStop');
    state.phase = 'spun';
    state.busy = false;
    render();
  }

  async function togglePeek() {
    if (state.busy) return;
    if (state.phase === 'spun') {
      state.busy = true;
      render();
      Sound.play('open');
      await animateCover(180, dur('peek'));
      state.phase = 'peeking';
    } else if (state.phase === 'peeking') {
      state.busy = true;
      render();
      Sound.play('close');
      await animateCover(0, dur('peek'));
      state.phase = 'guessing';
    } else {
      return;
    }
    state.busy = false;
    render();
  }

  /** Bonus mode: freeze the pointer so the opponent can pick a side. */
  function lockGuess() {
    if (state.busy || state.phase !== 'guessing' || !state.bonusEnabled) return;
    state.phase = 'bonus';
    Sound.play('click');
    render();
  }

  function chooseSide(side) {
    if (state.busy || state.phase !== 'bonus') return;
    state.bonusChoice = side;
    Sound.play('click');
    render();
  }

  function canReveal() {
    if (state.busy) return false;
    if (state.phase === 'guessing') return !state.bonusEnabled;
    if (state.phase === 'bonus') return !!state.bonusChoice;
    return false;
  }

  async function reveal() {
    if (!canReveal()) return;
    state.busy = true;
    render();

    Sound.play('drumroll');
    await animateCover(180, dur('reveal'), ease.inOutCubic);

    const result = scoreRound(state.pointer, state.target, state.bonusEnabled ? state.bonusChoice : null);
    state.result = result;
    activeTeam().score += result.points;
    if (result.bonusAwarded) otherTeam().score += 1;

    state.phase = 'revealed';
    state.busy = false;

    // feedback
    Sound.play(`score${result.points}`);
    if (result.bonusAwarded) setTimeout(() => Sound.play('bonus'), 700);
    showFloatingScore(result.points);
    reactToResult(result);
    if (result.points === 4) Confetti.burst(90);

    renderScoreboard(true);
    render();
    replayClass(dom.banner, 'pop');
  }

  function nextTurn() {
    if (state.busy || state.phase !== 'revealed') return;
    if (findWinner() !== null) {
      showWin();
      return;
    }
    state.active = 1 - state.active;
    startTurn();
  }

  function showWin() {
    const winner = findWinner();
    state.phase = 'over';
    state.winner = winner;
    dom.winnerName.textContent = `${state.teams[winner].name}!`;
    dom.winTitle.classList.toggle('team-1', winner === 1);
    dom.finalScore.textContent = `${state.teams[0].name} ${state.teams[0].score} – ${state.teams[1].score} ${state.teams[1].name}`;
    showScreen('win');
    dom.winCharacters.forEach((obj, i) => { obj.hidden = i !== winner; });
    postMood(dom.winCharacters[winner], 'happy');
    Sound.play('win');
    Confetti.rain(280);
    setTimeout(() => Confetti.burst(140), 400);
    dom.btnAgain.focus({ preventScroll: true });
  }

  /** Same teams, scores reset; the team that lost starts. */
  function playAgain() {
    const starter = state.winner === 0 ? 1 : 0;
    Confetti.clear();
    startGame({ names: state.teams.map((t) => t.name), starter, bonus: state.bonusEnabled, winScore: state.winScore });
  }

  function backToSetup() {
    Confetti.clear();
    state.phase = 'setup';
    state.busy = false;
    setBothCharacters('idle');
    showScreen('setup');
  }

  /* ========== 10. RENDERING ========== */

  function render() {
    document.body.dataset.active = String(state.active);
    renderTeamsActive();
    renderBanner();
    renderControls();
    renderHint();
    renderPointerState();
  }

  /** Scores, progress bars and (optionally) a count-up animation. */
  function renderScoreboard(animate = false) {
    dom.goal.textContent = `First to ${state.winScore}`;
    state.teams.forEach((team, i) => {
      dom.teamNames[i].textContent = team.name;
      dom.teamNames[i].title = team.name;
      dom.teamProgress[i].style.width = `${(Math.min(team.score, state.winScore) / state.winScore) * 100}%`;

      const from = state.shownScores[i];
      const to = team.score;
      state.shownScores[i] = to;
      if (!animate || from === to) {
        dom.teamScores[i].textContent = to;
        dom.goalScore.textContent = state.winScore;
        return;
      }
      tween(from, to, dur('count'), ease.outCubic, (v) => { dom.teamScores[i].textContent = Math.round(v); });
      replayClass(dom.teamScores[i], 'bump');
    });
  }

  function renderTeamsActive() {
    dom.teamBoxes.forEach((box, i) => box.classList.toggle('is-active', i === state.active));
    dom.characterWraps.forEach((wrap, i) => wrap.classList.toggle('is-turn', i === state.active));
  }

  function renderCard(animate) {
    const [left, right] = currentCard();
    dom.labelLeft.textContent = left;
    dom.labelRight.textContent = right;
    dom.pointer.setAttribute('aria-valuetext', '');
    if (animate) {
      replayClass(dom.labelLeft, 'flip-in');
      replayClass(dom.labelRight, 'flip-in');
    }
  }

  function renderBanner() {
    const team = activeTeam();
    dom.banner.className = 'banner';
    if (state.phase === 'revealed' && state.result) {
      const pts = state.result.points;
      const t = RESULT_TEXT[pts];
      dom.banner.textContent = `${t.emoji} ${t.title} ${team.name} +${pts}`;
      dom.banner.classList.add(`result-${pts}`);
    } else {
      dom.banner.textContent = `🎯 ${team.name}, you're up!`;
    }
  }

  /** The button that Space presses in the current phase. */
  function primaryButton() {
    if (state.busy) return null;
    const b = dom.btn;
    switch (state.phase) {
      case 'ready': return b.spin;
      case 'spun':
      case 'peeking': return b.peek;
      case 'guessing': return state.bonusEnabled ? b.lock : b.reveal;
      case 'bonus': return state.bonusChoice ? b.reveal : null;
      case 'revealed': return b.next;
      default: return null;
    }
  }

  function renderControls() {
    const { phase, busy, bonusEnabled } = state;
    const b = dom.btn;

    b.newCard.disabled = busy || phase !== 'ready' || state.redrawUsed;
    b.newCard.title = state.redrawUsed ? 'Already redrawn this turn' : 'Redraw once per turn (N)';
    b.spin.disabled = busy || phase !== 'ready';
    b.peek.disabled = busy || (phase !== 'spun' && phase !== 'peeking');
    dom.peekLabel.textContent = phase === 'peeking' ? '🙈 Hide' : '👀 Peek';

    b.lock.hidden = !bonusEnabled;
    b.lock.disabled = busy || phase !== 'guessing';

    dom.bonusChoice.hidden = !bonusEnabled;
    dom.bonusWho.textContent = `${otherTeam().name}:`;
    b.left.disabled = b.right.disabled = busy || phase !== 'bonus';
    b.left.setAttribute('aria-pressed', String(state.bonusChoice === 'left'));
    b.right.setAttribute('aria-pressed', String(state.bonusChoice === 'right'));

    b.reveal.disabled = !canReveal();

    b.next.disabled = busy || phase !== 'revealed';
    b.next.textContent = phase === 'revealed' && findWinner() !== null ? '🏆 See the winner' : 'Next turn ▶';

    // highlight the next step
    const next = primaryButton();
    Object.values(b).forEach((el) => el.classList.toggle('is-next', el === next));
    const pickSide = !busy && phase === 'bonus' && !state.bonusChoice;
    b.left.classList.toggle('is-next', pickSide);
    b.right.classList.toggle('is-next', pickSide);
  }

  function renderHint() {
    const t = escapeHtml(activeTeam().name);
    const o = escapeHtml(otherTeam().name);
    let html = '';
    switch (state.phase) {
      case 'closing': html = 'Get ready…'; break;
      case 'ready':
        html = `<b>${t}</b>: choose a clue-giver. Happy with the card? Press <b>Spin</b>!`;
        break;
      case 'spinning': html = 'Spinning the wheel…'; break;
      case 'spun': html = `🙈 Everyone except the clue-giver, <b>look away!</b> Clue-giver: press <b>Peek</b>.`; break;
      case 'peeking': html = 'Clue-giver: remember where the target is, then press <b>Hide</b>.'; break;
      case 'guessing':
        html = state.bonusEnabled
          ? `🗣️ Say your clue! <b>${t}</b>: drag the red pointer, then <b>Lock</b> it.`
          : `🗣️ Say your clue! <b>${t}</b>: drag the red pointer, then <b>Reveal</b>.`;
        break;
      case 'bonus':
        html = state.bonusChoice
          ? `<b>${o}</b> says <b>${state.bonusChoice.toUpperCase()}</b>. Drumroll… <b>Reveal</b>!`
          : `<b>${o}</b>: is the target <b>LEFT</b> or <b>RIGHT</b> of the pointer?`;
        break;
      case 'revealed': html = resultHint(state.result, t, o); break;
      default: html = '';
    }
    if (dom.hint.innerHTML !== html) dom.hint.innerHTML = html;
  }

  function resultHint(r, t, o) {
    if (!r) return '';
    const pct = Math.round((r.distance / 180) * 100);
    let text = r.points === 4 ? 'Perfect mind meld!' : `The pointer was ${pct}% away from the bullseye.`;
    if (r.bonusChoice) {
      if (r.points === 4) text += ` No bonus for <b>${o}</b> on a bullseye.`;
      else if (r.bonusAwarded) text += ` <b>${o}</b> guessed ${r.bonusChoice}: correct, <b>+1</b>!`;
      else text += ` <b>${o}</b> guessed ${r.bonusChoice}: wrong.`;
    }
    return text;
  }

  function renderPointerState() {
    const canDrag = canMovePointer();
    dom.stage.classList.toggle('can-drag', canDrag);
    dom.stage.classList.toggle('pointer-locked', !canDrag);
    dom.pointer.setAttribute('aria-disabled', String(!canDrag));
  }

  function showFloatingScore(points) {
    const el = document.createElement('div');
    el.className = 'float-score';
    el.textContent = `+${points}`;
    dom.floatLayer.appendChild(el);
    setTimeout(() => el.remove(), 2000);
  }

  /* ========== 11. INPUT ========== */

  /* ---- Pointer (mouse, touch, keyboard) ---- */

  let cancelPointerTween = null;
  let dragging = false;

  const canMovePointer = () => !state.busy && state.phase === 'guessing';

  /** Move the pointer to an angle (0–180), optionally animated. */
  function setPointer(angle, ms = 0, easing = ease.outBack) {
    angle = clamp(Math.round(angle * 2) / 2, 0, 180);
    state.pointer = angle;
    if (cancelPointerTween) cancelPointerTween();
    cancelPointerTween = tween(state.pointerShown, angle, ms, easing, drawPointer);
    const [left, right] = currentCard();
    const pct = Math.round((angle / 180) * 100);
    dom.pointer.setAttribute('aria-valuenow', String(pct));
    dom.pointer.setAttribute('aria-valuetext', `${100 - pct}% ${left}, ${pct}% ${right}`);
  }

  /** Convert a mouse/touch position to a dial angle. */
  function angleFromEvent(event) {
    const pt = dom.dial.createSVGPoint();
    pt.x = event.clientX;
    pt.y = event.clientY;
    const p = pt.matrixTransform(dom.dial.getScreenCTM().inverse());
    if (p.y >= 0) return p.x < 0 ? 0 : 180; // below the baseline: snap to the nearest end
    return clamp((Math.atan2(-p.y, -p.x) * 180) / Math.PI, 0, 180);
  }

  function onDialPointerDown(event) {
    if (!canMovePointer() || event.button > 0) return;
    event.preventDefault();
    dragging = true;
    dom.stage.classList.add('is-dragging');
    dom.dial.setPointerCapture(event.pointerId);
    // Clicking the face makes the pointer snap there; grabbing the knob follows directly
    const grabbedKnob = !!event.target.closest('#pointer');
    setPointer(angleFromEvent(event), grabbedKnob ? 0 : dur('snap'));
    dom.pointer.focus({ preventScroll: true });
  }

  function onDialPointerMove(event) {
    if (!dragging) return;
    if (!canMovePointer()) { endDrag(); return; }
    setPointer(angleFromEvent(event), 0);
  }

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    dom.stage.classList.remove('is-dragging');
    Sound.play('click');
  }

  function nudgePointer(delta) {
    if (!canMovePointer()) return;
    setPointer(state.pointer + delta, dur('keyStep'), ease.outCubic);
  }

  /* ---- Keyboard shortcuts ---- */

  function pressPrimary() {
    const btn = primaryButton();
    if (btn && !btn.disabled) btn.click();
  }

  function onKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const typing = event.target.matches && event.target.matches('input, textarea, select');
    if (typing) return;

    const key = event.key;
    if (key === 'm' || key === 'M') { toggleMute(); return; }

    if (state.screen === 'game') {
      if (key === ' ' || event.code === 'Space') {
        event.preventDefault();
        if (!event.repeat) pressPrimary();
        return;
      }
      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        event.preventDefault();
        const dir = key === 'ArrowLeft' ? -1 : 1;
        if (state.phase === 'bonus') chooseSide(dir < 0 ? 'left' : 'right');
        else nudgePointer(dir * (event.shiftKey ? 5 : 1));
        return;
      }
      if ((key === 'l' || key === 'L') && state.phase === 'bonus') chooseSide('left');
      if ((key === 'r' || key === 'R') && state.phase === 'bonus') chooseSide('right');
      if (key === 'n' || key === 'N') newCard();
    } else if (state.screen === 'win' && (key === ' ' || key === 'Enter')) {
      event.preventDefault();
      playAgain();
    }
  }

  // Stop a focused button from also "clicking" on Space (we already handled it on keydown)
  function onKeyUp(event) {
    if (state.screen !== 'setup' && (event.key === ' ' || event.code === 'Space')) event.preventDefault();
  }

  function toggleMute() {
    const muted = Sound.toggle();
    dom.muteBtn.textContent = muted ? '🔇' : '🔊';
    dom.muteBtn.setAttribute('aria-pressed', String(muted));
    dom.muteBtn.setAttribute('aria-label', muted ? 'Unmute sounds' : 'Mute sounds');
  }

  /* ---- Setup form ---- */

  function syncStarterLabels() {
    dom.nameInputs.forEach((input, i) => {
      dom.starterLabels[i].textContent = input.value.trim() || `Team ${i + 1}`;
    });
  }

  function onSetupSubmit(event) {
    event.preventDefault();
    let names = dom.nameInputs.map((input, i) => input.value.trim() || `Team ${i + 1}`);
    if (names[0].toLowerCase() === names[1].toLowerCase()) names = [`${names[0]} 1`, `${names[1]} 2`];
    const choice = dom.form.querySelector('input[name="starter"]:checked').value;
    const starter = choice === 'random' ? (Math.random() < 0.5 ? 0 : 1) : Number(choice);
    const winScore = clamp(Number.parseInt(dom.winScoreInput.value, 10) || DEFAULT_WIN_SCORE, 1, 100);
    dom.winScoreInput.value = String(winScore);
    dom.howToWinScore.textContent = String(winScore);
    Sound.play('card');
    startGame({ names, starter, bonus: dom.bonusToggle.checked, winScore });
  }

  /* ---- Wire everything up ---- */

  function bindEvents() {
    dom.form.addEventListener('submit', onSetupSubmit);
    dom.nameInputs.forEach((input) => input.addEventListener('input', syncStarterLabels));

    const b = dom.btn;
    b.newCard.addEventListener('click', newCard);
    b.spin.addEventListener('click', spin);
    b.peek.addEventListener('click', togglePeek);
    b.lock.addEventListener('click', lockGuess);
    b.left.addEventListener('click', () => chooseSide('left'));
    b.right.addEventListener('click', () => chooseSide('right'));
    b.reveal.addEventListener('click', reveal);
    b.next.addEventListener('click', nextTurn);

    dom.muteBtn.addEventListener('click', toggleMute);
    dom.quitBtn.addEventListener('click', () => {
      if (window.confirm('Quit this game and go back to setup? Scores will be lost.')) backToSetup();
    });
    dom.btnAgain.addEventListener('click', playAgain);
    dom.btnChange.addEventListener('click', backToSetup);

    dom.dial.addEventListener('pointerdown', onDialPointerDown);
    dom.dial.addEventListener('pointermove', onDialPointerMove);
    dom.dial.addEventListener('pointerup', endDrag);
    dom.dial.addEventListener('pointercancel', endDrag);
    dom.dial.addEventListener('lostpointercapture', endDrag);

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    // When a character finishes loading, tell it the current mood
    dom.characters.forEach((obj, i) => obj.addEventListener('load', () => postMood(obj, state.moods[i])));
    dom.winCharacters.forEach((obj) => obj.addEventListener('load', () => postMood(obj, state.phase === 'over' ? 'happy' : 'idle')));
  }

  function init() {
    if (typeof SPECTRUMS === 'undefined' || !Array.isArray(SPECTRUMS) || SPECTRUMS.length === 0) {
      document.body.innerHTML = '<p style="color:#fff;font-size:2rem;padding:2rem">Could not load spectrums.js — check that it sits next to index.html.</p>';
      return;
    }
    buildDial();
    drawCover(0);
    drawPointer(90);
    bindEvents();
    syncStarterLabels();
    dom.nameInputs[0].focus();
  }

  init();

  // Small hook for debugging/tests from the browser console
  window.MindMeld = { state, pointsFor, scoreRound };
})();
