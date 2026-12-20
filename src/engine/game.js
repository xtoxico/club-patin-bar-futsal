// Motor de juego 5v5 Fútbol Sala + Cinemáticas Captain Tsubasa (Club Patín Bar F.S.)

import { CLUB_INFO, COACHES, DIFFICULTIES, GK_KITS, KIT_PRESETS } from '../data/roster.js';
import { sfx } from '../audio/sfx.js';
import { drawAnimeCutIn, drawBall, drawCourt, drawPlayer } from '../graphics/sprites.js';

export const CANVAS_W = 800;
export const CANVAS_H = 480;

export const FIELD = {
  left: 44,
  right: 756,
  top: 76,
  bottom: 468,
  w: 712,
  h: 392,
  cx: 400,
  cy: 272,
  goalTop: 210,
  goalBottom: 334,
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export class FutsalGame {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.callbacks = callbacks || {};

    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.lastTs = 0;
    this.time = 0;

    // Input state (teclado + táctil)
    this.keys = new Set();
    this.touchVec = { x: 0, y: 0 };
    this.inputQueue = { pass: false, shoot: false, dash: false, superShot: false };

    // Estado del partido
    this.homePlayers = [];
    this.awayPlayers = [];
    this.allPlayers = [];
    this.controlled = null;

    this.ball = this.createBall();
    this.homeScore = 0;
    this.awayScore = 0;
    this.half = 1;
    this.halfDuration = 75; // 1:15 por parte (partidos ágiles de 2:30)
    this.clock = this.halfDuration;
    this.isOvertime = false;

    this.homeSpirit = 35; // Arrancamos con energía para diversión rápida
    this.awaySpirit = 15;
    this.spiritReadyNotified = false;

    this.state = 'idle'; // kickoff, playing, cutin, goal, halftime, fulltime
    this.stateTimer = 0;
    this.cutIn = null;
    this.pendingSuperLaunch = null;
    this.goalBanner = null;
    this.celebratingTeam = null;

    this.netShakeL = 0;
    this.netShakeR = 0;
    this.screenShake = 0;
    this.particles = [];
    this.scorers = [];
    this.commentary = '¡Bienvenidos al Pabellón Municipal Matías Prats de Torredonjimeno!';
    this.commentaryTimer = 4;

    this.homeKit = KIT_PRESETS.home;
    this.homeGkKit = GK_KITS.red;
    this.rival = null;
    this.difficulty = DIFFICULTIES.benjamin;
    this.isTournament = false;
    this.gkHoldTimer = 0;
    this.gkHolder = null;
    this.tackleCooldown = 0;
    this.kickoffTeam = 'home';

    this.bindKeyboard();
  }

  createBall() {
    return {
      x: FIELD.cx,
      y: FIELD.cy,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      owner: null,
      lastTouchTeam: null,
      lastTouchPlayer: null,
      pickupLock: 0,
      spin: 0,
      superShot: null, // { player, team, color, secondary, curve, power, type, name }
      trail: [],
    };
  }

  bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (!this.running) return;
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        if (code === 'KeyZ' || code === 'KeyJ' || code === 'Enter') this.inputQueue.pass = true;
        if (code === 'KeyX' || code === 'KeyK') this.inputQueue.shoot = true;
        if (code === 'KeyC' || code === 'ShiftLeft' || code === 'ShiftRight') this.inputQueue.dash = true;
        if (code === 'Space' || code === 'KeyL') this.inputQueue.superShot = true;
        if (code === 'Escape' || code === 'KeyP') this.togglePause();
      }
      this.keys.add(code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  triggerAction(action) {
    if (!this.running) return;
    if (action in this.inputQueue) this.inputQueue[action] = true;
  }

  setTouchVector(x, y) {
    this.touchVec.x = x;
    this.touchVec.y = y;
  }

  setCommentary(text, dur = 3.5) {
    this.commentary = text;
    this.commentaryTimer = dur;
    if (this.callbacks.onCommentary) this.callbacks.onCommentary(text);
  }

  startMatch({ starters, captainId, homeKit, homeGkKit, rival, difficulty, isTournament }) {
    this.homeKit = homeKit || KIT_PRESETS.home;
    this.homeGkKit = homeGkKit || GK_KITS.red;
    this.rival = rival;
    this.difficulty = DIFFICULTIES[difficulty] || DIFFICULTIES.benjamin;
    this.isTournament = !!isTournament;

    this.homeScore = 0;
    this.awayScore = 0;
    this.half = 1;
    this.clock = this.halfDuration;
    this.isOvertime = false;
    this.homeSpirit = 40;
    this.awaySpirit = 10;
    this.spiritReadyNotified = false;
    this.scorers = [];
    this.particles = [];
    this.celebratingTeam = null;
    this.paused = false;

    // Construir 5 jugadores locales aplicando el brazalete y bonus al capitán elegido
    const rolesOrder = ['GK', 'DEF', 'WNG_L', 'WNG_R', 'FWD'];
    this.homePlayers = starters.slice(0, 5).map((p, idx) => {
      const isCap = !!captainId && p.id === captainId;
      const boost = isCap ? 3 : 0;
      return {
        ...p,
        isCaptain: isCap,
        isStar: isCap,
        stats: {
          speed: Math.min(99, p.stats.speed + boost),
          shot: Math.min(99, p.stats.shot + boost),
          pass: Math.min(99, p.stats.pass + boost),
          defense: Math.min(99, p.stats.defense + boost),
        },
        appearance: {
          ...p.appearance,
          captainBand: isCap ? '#facc15' : null,
        },
        team: 'home',
        slotRole: idx === 0 ? 'GK' : rolesOrder[idx] || 'FWD',
        x: FIELD.cx,
        y: FIELD.cy,
        vx: 0,
        vy: 0,
        faceX: 1,
        faceY: 0,
        animOffset: idx * 1.3,
        dashTimer: 0,
        stunTimer: 0,
        chargeGlow: 0,
        celebrating: false,
        aiShootCd: 0,
      };
    });

    // Construir 5 jugadores rivales
    const lvl = rival.difficultyMult || 0.85;
    this.awayPlayers = rival.players.slice(0, 5).map((rp, idx) => ({
      id: `${rival.id}_${idx}`,
      name: rp.name,
      number: rp.number,
      role: rp.role,
      slotRole: rolesOrder[idx] || 'FWD',
      team: 'away',
      stats: {
        speed: Math.round(74 * lvl + (rp.role === 'FWD' ? 8 : 0)),
        shot: Math.round(76 * lvl + (rp.role === 'FWD' ? 10 : 0)),
        pass: Math.round(75 * lvl),
        defense: Math.round(74 * lvl + (rp.role === 'GK' ? 12 : 0)),
      },
      appearance: {
        skin: '#efc09b',
        hair: rp.hair || '#2d1e15',
        hairStyle: rp.hairStyle || 'short',
        boots: '#111827',
        gloves: rp.role === 'GK' ? '#facc15' : null,
      },
      special: {
        name: rp.specialName || 'SUPERTIRO RIVAL',
        type: 'flame',
        color: rival.kit.secondary === '#ffffff' ? '#ef4444' : rival.kit.secondary,
        secondary: rival.kit.primary,
        quote: rival.aceQuote || '¡Allá va nuestro tiro especial!',
        curve: idx % 2 === 0 ? 0.28 : -0.28,
        power: 1.7 + rival.level * 0.05,
      },
      x: FIELD.cx,
      y: FIELD.cy,
      vx: 0,
      vy: 0,
      faceX: -1,
      faceY: 0,
      animOffset: idx * 1.7,
      dashTimer: 0,
      stunTimer: 0,
      chargeGlow: 0,
      celebrating: false,
      aiShootCd: 0,
    }));

    this.allPlayers = [...this.homePlayers, ...this.awayPlayers];
    this.kickoffTeam = 'home';
    this.resetPositions('home');

    const star = this.homePlayers.find((p) => p.isStar) || this.homePlayers[4];
    this.setCommentary(`¡Saca ${star.name} #${star.number}! ¡A por la victoria, ${CLUB_INFO.shortName}!`, 4);
    sfx.playWhistle(false);
    sfx.startMusic('match');

    this.running = true;
    this.lastTs = performance.now();
    this.syncHud();
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    sfx.stopMusic();
  }

  togglePause() {
    if (this.state === 'halftime' || this.state === 'fulltime') return;
    this.paused = !this.paused;
    if (this.callbacks.onPause) this.callbacks.onPause(this.paused);
  }

  resumeFromHalftime() {
    if (this.state !== 'halftime') return;
    this.half = 2;
    this.clock = this.halfDuration;
    this.kickoffTeam = 'away';
    this.resetPositions('away');
    this.setCommentary('¡Arranca la 2ª parte! ¡Vamos Club Patín Bar!', 3.5);
    sfx.playWhistle(false);
    this.syncHud();
  }

  getFormationPos(slotRole, team, attackingBias = 0) {
    const isHome = team === 'home';
    const dir = isHome ? 1 : -1;
    const base = {
      GK: { x: isHome ? FIELD.left + 26 : FIELD.right - 26, y: FIELD.cy },
      DEF: { x: FIELD.cx - dir * 165 + dir * attackingBias * 70, y: FIELD.cy },
      WNG_L: { x: FIELD.cx - dir * 75 + dir * attackingBias * 110, y: FIELD.cy - 108 },
      WNG_R: { x: FIELD.cx - dir * 75 + dir * attackingBias * 110, y: FIELD.cy + 108 },
      FWD: { x: FIELD.cx - dir * 24 + dir * attackingBias * 145, y: FIELD.cy },
    }[slotRole] || { x: FIELD.cx, y: FIELD.cy };

    return {
      x: clamp(base.x, FIELD.left + 26, FIELD.right - 26),
      y: clamp(base.y, FIELD.top + 28, FIELD.bottom - 24),
    };
  }

  resetPositions(kickoffTeam = 'home') {
    this.ball = this.createBall();
    this.gkHolder = null;
    this.gkHoldTimer = 0;
    this.celebratingTeam = null;

    this.homePlayers.forEach((p) => {
      const pos = this.getFormationPos(p.slotRole, 'home', 0);
      p.x = pos.x;
      p.y = pos.y;
      if (kickoffTeam === 'home' && p.slotRole === 'FWD') {
        p.x = FIELD.cx - 18;
        p.y = FIELD.cy;
      }
      p.vx = 0;
      p.vy = 0;
      p.faceX = 1;
      p.faceY = 0;
      p.dashTimer = 0;
      p.stunTimer = 0;
      p.chargeGlow = 0;
      p.celebrating = false;
    });

    this.awayPlayers.forEach((p) => {
      const pos = this.getFormationPos(p.slotRole, 'away', 0);
      p.x = pos.x;
      p.y = pos.y;
      if (kickoffTeam === 'away' && p.slotRole === 'FWD') {
        p.x = FIELD.cx + 18;
        p.y = FIELD.cy;
      }
      p.vx = 0;
      p.vy = 0;
      p.faceX = -1;
      p.faceY = 0;
      p.dashTimer = 0;
      p.stunTimer = 0;
      p.chargeGlow = 0;
      p.celebrating = false;
    });

    // Seleccionar al capitán (si juega en pista) o al pívot al sacar
    this.controlled =
      this.homePlayers.find((p) => p.isCaptain && p.slotRole !== 'GK') ||
      this.homePlayers.find((p) => p.slotRole === 'FWD') ||
      this.homePlayers[4];

    this.state = 'kickoff';
    this.stateTimer = 0.75;
  }

  loop(ts) {
    if (!this.running) return;
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;

    if (!this.paused) {
      this.update(dt);
    }
    this.render();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  getInputVector() {
    let x = this.touchVec.x;
    let y = this.touchVec.y;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y += 1;
    const m = Math.hypot(x, y);
    if (m > 1) {
      x /= m;
      y /= m;
    }
    return { x, y };
  }

  addSpirit(team, amount) {
    if (team === 'home') {
      const prev = this.homeSpirit;
      this.homeSpirit = clamp(this.homeSpirit + amount * this.difficulty.spiritGain, 0, 100);
      if (prev < 100 && this.homeSpirit >= 100 && !this.spiritReadyNotified) {
        this.spiritReadyNotified = true;
        sfx.playSpiritReady();
        const who = this.controlled || this.homePlayers[4];
        this.setCommentary(`★ ¡ESPÍRITU AL 100%! ¡Pulsa SUPERTIRO para el ${who.special.name}! ★`, 3.5);
      }
      if (this.homeSpirit < 100) this.spiritReadyNotified = false;
    } else {
      this.awaySpirit = clamp(this.awaySpirit + amount, 0, 100);
    }
  }

  spawnSparks(x, y, color, count = 14, speed = 170) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 2 + Math.random() * 3,
      });
    }
  }

  update(dt) {
    this.time += dt;
    this.netShakeL = Math.max(0, this.netShakeL - dt * 1.8);
    this.netShakeR = Math.max(0, this.netShakeR - dt * 1.8);
    this.screenShake = Math.max(0, this.screenShake - dt * 2.5);
    this.tackleCooldown = Math.max(0, this.tackleCooldown - dt);

    // Partículas
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    if (this.state === 'cutin') {
      this.cutIn.timer -= dt;
      if (this.cutIn.timer <= 0) {
        const launch = this.pendingSuperLaunch;
        this.cutIn = null;
        this.pendingSuperLaunch = null;
        this.state = 'playing';
        if (launch) launch();
      }
      this.clearInputQueue();
      return;
    }

    if (this.state === 'kickoff') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'playing';
        // Dar un pequeño toque inicial si saca la IA
        if (this.kickoffTeam === 'away') {
          const awayFwd = this.awayPlayers.find((p) => p.slotRole === 'FWD');
          if (awayFwd) this.ball.owner = awayFwd;
        }
      }
      this.clearInputQueue();
      return;
    }

    if (this.state === 'goal') {
      this.stateTimer -= dt;
      // Animar celebración en el campo
      for (const p of this.allPlayers) {
        if (p.celebrating) {
          p.x = clamp(p.x + p.vx * dt, FIELD.left + 20, FIELD.right - 20);
          p.y = clamp(p.y + p.vy * dt, FIELD.top + 20, FIELD.bottom - 20);
        }
      }
      if (this.stateTimer <= 0) {
        this.goalBanner = null;
        if (this.isOvertime) {
          this.finishMatch();
          return;
        }
        const nextKickoff = this.celebratingTeam === 'home' ? 'away' : 'home';
        this.kickoffTeam = nextKickoff;
        this.resetPositions(nextKickoff);
        sfx.playWhistle(false);
      }
      this.clearInputQueue();
      return;
    }

    if (this.state === 'halftime' || this.state === 'fulltime') {
      this.clearInputQueue();
      return;
    }

    // Reloj de partido
    if (!this.isOvertime) {
      this.clock -= dt;
      if (this.clock <= 0) {
        this.clock = 0;
        if (this.half === 1) {
          this.triggerHalftime();
          return;
        } else {
          if (this.isTournament && this.homeScore === this.awayScore) {
            this.isOvertime = true;
            this.resetPositions('home');
            this.setCommentary('¡EMPATE! ¡PRÓRROGA DE GOL DE ORO! ¡El que marque gana!', 4.5);
            sfx.playWhistle(true);
            this.syncHud();
            return;
          }
          this.finishMatch();
          return;
        }
      }
    }

    // Ganancia pasiva suave de espíritu
    this.addSpirit('home', dt * 2.4);
    this.addSpirit('away', dt * 1.4 * (this.rival?.difficultyMult || 0.8));

    // Gestión de portero reteniendo el balón tras parada
    if (this.gkHolder) {
      this.gkHoldTimer -= dt;
      this.ball.x = this.gkHolder.x + (this.gkHolder.team === 'home' ? 12 : -12);
      this.ball.y = this.gkHolder.y - 4;
      this.ball.vx = 0;
      this.ball.vy = 0;
      this.ball.z = 8;

      const userRelease = this.gkHolder.team === 'home' && (this.inputQueue.pass || this.inputQueue.shoot);
      if (this.gkHoldTimer <= 0 || userRelease) {
        const gk = this.gkHolder;
        this.gkHolder = null;
        this.ball.z = 0;
        this.releaseGoalkeeperBall(gk);
        this.clearInputQueue();
      }
    }

    // Procesar acciones del jugador 1P
    this.handlePlayerInput(dt);

    // Actualizar todos los jugadores
    for (const p of this.allPlayers) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.stunTimer = Math.max(0, p.stunTimer - dt);
      p.chargeGlow = Math.max(0, p.chargeGlow - dt);
      p.aiShootCd = Math.max(0, p.aiShootCd - dt);

      if (p === this.controlled && p !== this.gkHolder) {
        this.updateControlledPlayer(p, dt);
      } else {
        this.updateAIPlayer(p, dt);
      }
    }

    // Separación suave entre jugadores para que no se amontonen
    for (let i = 0; i < this.allPlayers.length; i++) {
      for (let j = i + 1; j < this.allPlayers.length; j++) {
        const a = this.allPlayers[i];
        const b = this.allPlayers[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.1 && d < 22) {
          const push = (22 - d) * 0.45;
          const nx = dx / d;
          const ny = dy / d;
          a.x = clamp(a.x - nx * push, FIELD.left + 12, FIELD.right - 12);
          a.y = clamp(a.y - ny * push, FIELD.top + 18, FIELD.bottom - 14);
          b.x = clamp(b.x + nx * push, FIELD.left + 12, FIELD.right - 12);
          b.y = clamp(b.y + ny * push, FIELD.top + 18, FIELD.bottom - 14);
        }
      }
    }

    // Actualizar balón
    this.updateBall(dt);

    this.clearInputQueue();
    this.syncHud();
  }

  clearInputQueue() {
    this.inputQueue.pass = false;
    this.inputQueue.shoot = false;
    this.inputQueue.dash = false;
    this.inputQueue.superShot = false;
  }

  handlePlayerInput() {
    const p = this.controlled;
    if (!p) return;

    const hasBall = this.ball.owner === p;
    const vec = this.getInputVector();

    // SUPERTIRO CAPTAIN TSUBASA
    if (this.inputQueue.superShot) {
      if (hasBall && this.homeSpirit >= 100 && p.slotRole !== 'GK') {
        this.triggerSuperShot(p);
        return;
      } else if (!hasBall && this.ball.owner?.team === 'home' && this.homeSpirit >= 100) {
        // Si otro compañero nuestro tiene el balón, cambiar a él y lanzar su supertiro
        this.controlled = this.ball.owner;
        if (this.controlled.slotRole !== 'GK') {
          this.triggerSuperShot(this.controlled);
          return;
        }
      } else if (hasBall) {
        this.setCommentary(`¡Falta Espíritu (${Math.floor(this.homeSpirit)}%)! Pasa o regatea para cargarlo.`, 2);
      }
    }

    // REGATE / SPRINT ESPECIAL
    if (this.inputQueue.dash && p.dashTimer <= 0) {
      if (this.homeSpirit >= 18) {
        this.homeSpirit = Math.max(0, this.homeSpirit - 18);
        p.dashTimer = 0.45;
        p.chargeGlow = 0.45;
        sfx.playDash();
        this.spawnSparks(p.x, p.y - 8, '#4ade80', 10, 130);
        if (hasBall) {
          this.setCommentary(`¡Regate relámpago de ${p.name}!`, 1.8);
        }
      } else {
        p.dashTimer = 0.22;
        sfx.playDash();
      }
    }

    // PASE / CAMBIO DE JUGADOR
    if (this.inputQueue.pass) {
      if (hasBall) {
        this.performPass(p, vec);
      } else {
        this.switchToNearestHomePlayer();
      }
    }

    // TIRO / ROBO
    if (this.inputQueue.shoot) {
      if (hasBall) {
        this.performShot(p, vec);
      } else if (this.tackleCooldown <= 0) {
        this.performSteal(p);
      }
    }
  }

  updateControlledPlayer(p, dt) {
    if (p.stunTimer > 0) {
      p.vx *= 0.85;
      p.vy *= 0.85;
      return;
    }
    const vec = this.getInputVector();
    const baseSpeed = 132 + (p.stats.speed - 70) * 1.45;
    const dashMult = p.dashTimer > 0 ? 1.55 : 1;
    const carryMult = this.ball.owner === p ? 0.94 : 1;
    const speed = baseSpeed * dashMult * carryMult;

    p.vx = vec.x * speed;
    p.vy = vec.y * speed;
    if (Math.hypot(vec.x, vec.y) > 0.15) {
      p.faceX = vec.x;
      p.faceY = vec.y;
    }

    p.x = clamp(p.x + p.vx * dt, FIELD.left + 12, FIELD.right - 12);
    p.y = clamp(p.y + p.vy * dt, FIELD.top + 18, FIELD.bottom - 14);
  }

  switchToNearestHomePlayer() {
    let best = null;
    let bestD = Infinity;
    for (const p of this.homePlayers) {
      if (p.slotRole === 'GK' || p === this.controlled) continue;
      const d = dist(p.x, p.y, this.ball.x, this.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) {
      this.controlled = best;
      sfx.playClick();
    }
  }

  performPass(p, aimVec) {
    const teamPlayers = p.team === 'home' ? this.homePlayers : this.awayPlayers;
    const hasAim = Math.hypot(aimVec.x, aimVec.y) > 0.25;
    let bestTarget = null;
    let bestScore = -Infinity;

    for (const mate of teamPlayers) {
      if (mate === p) continue;
      const dx = mate.x - p.x;
      const dy = mate.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 20) continue;

      let score = -d * 0.35;
      if (mate.slotRole === 'GK') score -= 180;
      if (hasAim) {
        const dot = (dx / d) * aimVec.x + (dy / d) * aimVec.y;
        score += dot * 260;
      } else {
        // Priorizar pases hacia adelante (hacia el capitán o el ataque)
        const forward = p.team === 'home' ? dx : -dx;
        score += forward * 0.75 + (mate.isCaptain ? 25 : 0);
      }
      if (score > bestScore) {
        bestScore = score;
        bestTarget = mate;
      }
    }

    let dirX = p.faceX || (p.team === 'home' ? 1 : -1);
    let dirY = p.faceY || 0;
    let power = 350;

    if (bestTarget) {
      const leadX = bestTarget.x + bestTarget.vx * 0.22;
      const leadY = bestTarget.y + bestTarget.vy * 0.22;
      const dx = leadX - p.x;
      const dy = leadY - p.y;
      const d = Math.hypot(dx, dy) || 1;
      dirX = dx / d;
      dirY = dy / d;
      power = clamp(275 + d * 0.78, 300, 470);
      if (p.team === 'home' && bestTarget.slotRole !== 'GK') {
        this.controlled = bestTarget;
      }
    }

    this.kickBall(p, dirX, dirY, power, 18, null);
    sfx.playPass();
    this.addSpirit(p.team, 9);
  }

  performShot(p, aimVec) {
    const targetGoalX = p.team === 'home' ? FIELD.right + 8 : FIELD.left - 8;
    // Apuntado asistido a la escuadra según el stick/teclas
    let targetGoalY = FIELD.cy + (aimVec.y || 0) * 46;
    if (Math.abs(aimVec.y) < 0.15) {
      // Escoge ligeramente el hueco contrario al portero rival
      const rivalGk = (p.team === 'home' ? this.awayPlayers : this.homePlayers).find((g) => g.slotRole === 'GK');
      const offset = rivalGk && rivalGk.y > FIELD.cy ? -34 : 34;
      targetGoalY = FIELD.cy + offset;
    }

    const dx = targetGoalX - p.x;
    const dy = targetGoalY - p.y;
    const d = Math.hypot(dx, dy) || 1;
    const power = 435 + (p.stats.shot - 70) * 3.2;

    this.kickBall(p, dx / d, dy / d, power, 65, null);
    sfx.playKick();
    this.spawnSparks(this.ball.x, this.ball.y, '#ffffff', 7, 110);
    this.addSpirit(p.team, 11);

    if (p.team === 'home') {
      this.setCommentary(`¡Disparo potente de ${p.name} #${p.number}!`, 2);
    }
  }

  performSteal(p) {
    this.tackleCooldown = 0.42;
    p.dashTimer = 0.2;
    const dx = this.ball.x - p.x;
    const dy = this.ball.y - p.y;
    const d = Math.hypot(dx, dy);

    if (d < 46 && this.ball.owner && this.ball.owner.team !== p.team) {
      const victim = this.ball.owner;
      victim.stunTimer = 0.55;
      this.ball.owner = p;
      this.ball.pickupLock = 0.22;
      this.ball.lastTouchTeam = p.team;
      this.ball.lastTouchPlayer = p;
      sfx.playSteal();
      this.spawnSparks(this.ball.x, this.ball.y, '#4ade80', 12, 160);
      this.addSpirit(p.team, 18);
      if (p.team === 'home') {
        this.setCommentary(`¡Gran robo de balón de ${p.name}!`, 2);
      }
    } else {
      sfx.playDash();
    }
  }

  triggerSuperShot(p) {
    const isHome = p.team === 'home';
    if (isHome) {
      this.homeSpirit = 0;
      this.spiritReadyNotified = false;
    } else {
      this.awaySpirit = 0;
    }

    const kit = isHome
      ? (p.slotRole === 'GK' ? this.homeGkKit : this.homeKit)
      : (p.slotRole === 'GK' ? this.rival.gkKit : this.rival.kit);

    this.state = 'cutin';
    this.cutIn = {
      player: p,
      special: p.special,
      kit,
      teamName: isHome ? CLUB_INFO.shortName : this.rival.shortName,
      duration: 1.4,
      timer: 1.4,
    };

    sfx.playSuperCutIn();
    if (p.isCaptain) {
      const capTitle = p.gender === 'f' ? 'LA CAPITANA' : 'EL CAPITÁN';
      this.setCommentary(`★ ¡¡${capTitle} ${p.name} #${p.number} DESATA EL ${p.special.name}!! ★`, 4);
    } else {
      this.setCommentary(`¡¡${p.name} #${p.number} LANZA: ${p.special.name}!!`, 3.5);
    }

    this.pendingSuperLaunch = () => {
      const targetGoalX = isHome ? FIELD.right + 14 : FIELD.left - 14;
      const corner = (p.special.curve || 0) >= 0 ? -36 : 36;
      const targetGoalY = FIELD.cy + corner;
      const dx = targetGoalX - p.x;
      const dy = targetGoalY - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const speed = 560 * (p.special.power / 1.85);

      const superData = {
        ...p.special,
        player: p,
        team: p.team,
        life: 1.8,
      };
      this.kickBall(p, dx / d, dy / d, speed, 85, superData);
      this.screenShake = 0.5;
      sfx.playSuperLaunch();
      this.spawnSparks(p.x, p.y - 8, p.special.color, 26, 260);
    };
  }

  triggerSuperSave(gk) {
    const isHome = gk.team === 'home';
    if (isHome) this.homeSpirit = Math.max(0, this.homeSpirit - 45);
    const kit = isHome ? this.homeGkKit : this.rival.gkKit;
    this.state = 'cutin';
    this.cutIn = {
      player: gk,
      special: {
        ...gk.special,
        name: gk.special.name || 'SUPERPARADA',
      },
      kit,
      teamName: isHome ? CLUB_INFO.shortName : this.rival.shortName,
      duration: 1.15,
      timer: 1.15,
    };
    sfx.playSuperCutIn();
    this.setCommentary(`¡¡${gk.name} #${gk.number}: ${gk.special.name}!!`, 3);

    this.pendingSuperLaunch = () => {
      this.ball.superShot = null;
      this.ball.trail = [];
      this.ball.owner = null;
      this.gkHolder = gk;
      this.gkHoldTimer = 0.65;
      this.screenShake = 0.35;
      sfx.playSave();
      this.spawnSparks(gk.x, gk.y - 10, '#facc15', 22, 210);
      this.setCommentary(`¡INCREÍBLE PARADÓN DE ${gk.name}! ¡El público aplaude!`, 3);
    };
  }

  kickBall(p, dirX, dirY, speed, vz, superShot) {
    this.ball.owner = null;
    this.ball.pickupLock = 0.16;
    this.ball.lastTouchTeam = p.team;
    this.ball.lastTouchPlayer = p;
    this.ball.x = p.x + dirX * 12;
    this.ball.y = p.y + dirY * 10;
    this.ball.vx = dirX * speed;
    this.ball.vy = dirY * speed;
    this.ball.vz = vz;
    this.ball.superShot = superShot;
    this.ball.trail = [];
    p.faceX = dirX;
    p.faceY = dirY;
  }

  releaseGoalkeeperBall(gk) {
    const mates = (gk.team === 'home' ? this.homePlayers : this.awayPlayers).filter((m) => m !== gk);
    // Pasar al compañero más libre o al capitán
    let target = mates.find((m) => m.isCaptain) || mates[0];
    let bestScore = -Infinity;
    for (const m of mates) {
      const score = (gk.team === 'home' ? m.x : -m.x) + (m.isCaptain ? 60 : 0);
      if (score > bestScore) {
        bestScore = score;
        target = m;
      }
    }
    const dx = target.x - gk.x;
    const dy = target.y - gk.y;
    const d = Math.hypot(dx, dy) || 1;
    this.kickBall(gk, dx / d, dy / d, 370, 40, null);
    if (gk.team === 'home') this.controlled = target;
    sfx.playPass();
  }

  updateAIPlayer(p, dt) {
    if (p.stunTimer > 0) {
      p.vx *= 0.85;
      p.vy *= 0.85;
      return;
    }

    // PORTEROS
    if (p.slotRole === 'GK') {
      const isHome = p.team === 'home';
      const goalX = isHome ? FIELD.left + 22 : FIELD.right - 22;
      const targetY = clamp(this.ball.y, FIELD.goalTop + 14, FIELD.goalBottom - 14);
      const gkSkill = isHome ? 0.96 : this.difficulty.gkSkill * (this.rival?.difficultyMult || 0.85);
      const maxSpd = 128 * gkSkill + 28;

      const dx = goalX - p.x;
      const dy = targetY - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 2) {
        const sp = Math.min(maxSpd, d * 6);
        p.vx = (dx / d) * sp;
        p.vy = (dy / d) * sp;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      } else {
        p.vx = 0;
        p.vy = 0;
      }
      p.faceX = isHome ? 1 : -1;
      p.faceY = 0;
      return;
    }

    const isHome = p.team === 'home';
    const hasBall = this.ball.owner === p;
    const teamHasBall = this.ball.owner?.team === p.team;
    const speedMult = isHome ? 0.93 : this.difficulty.aiSpeed * (this.rival?.difficultyMult || 0.85);
    const maxSpeed = (122 + (p.stats.speed - 70) * 1.2) * speedMult;

    let tx = p.x;
    let ty = p.y;

    if (hasBall && !isHome) {
      // IA Rival atacando hacia la portería izquierda
      const distToGoal = dist(p.x, p.y, FIELD.left, FIELD.cy);
      // ¿Lanza supertiro el rival si tiene 100% espíritu y está en rango?
      if (this.awaySpirit >= 100 && distToGoal < 270 && p.aiShootCd <= 0 && Math.random() < 0.04) {
        this.triggerSuperShot(p);
        return;
      }
      if (distToGoal < 210 && p.aiShootCd <= 0 && Math.random() < 0.035 * this.difficulty.aiReact) {
        p.aiShootCd = 1.4;
        this.performShot(p, { x: -1, y: (Math.random() - 0.5) * 1.2 });
        return;
      }
      // Pasar si un jugador del Patín Bar le presiona muy cerca
      const nearestHome = this.findNearestPlayer(p.x, p.y, this.homePlayers);
      if (nearestHome && dist(p.x, p.y, nearestHome.x, nearestHome.y) < 38 && Math.random() < 0.05) {
        this.performPass(p, { x: -1, y: 0 });
        return;
      }
      // Conducir hacia portería esquivando un poco
      tx = FIELD.left + 85;
      ty = FIELD.cy + Math.sin(this.time * 2.3 + p.animOffset) * 75;
    } else if (!isHome && !teamHasBall) {
      // Defensa rival: el más cercano presiona al balón
      const chaser = this.findNearestPlayer(this.ball.x, this.ball.y, this.awayPlayers.filter((m) => m.slotRole !== 'GK'));
      if (chaser === p) {
        tx = this.ball.x;
        ty = this.ball.y;
        // Intento de robo rival
        if (this.ball.owner?.team === 'home' && dist(p.x, p.y, this.ball.x, this.ball.y) < 24 && Math.random() < 0.035 * this.difficulty.aiReact) {
          if (this.ball.owner.dashTimer <= 0) {
            this.ball.owner.stunTimer = 0.4;
            this.ball.owner = p;
            this.ball.pickupLock = 0.24;
            this.ball.lastTouchTeam = 'away';
            this.ball.lastTouchPlayer = p;
            sfx.playSteal();
            this.addSpirit('away', 12);
          }
        }
      } else {
        const bias = ((FIELD.cx - this.ball.x) / (FIELD.w * 0.5)) * 0.6;
        const pos = this.getFormationPos(p.slotRole, 'away', clamp(bias, -0.5, 0.7));
        tx = pos.x;
        ty = pos.y + (this.ball.y - FIELD.cy) * 0.35;
      }
    } else {
      // Compañeros de equipo haciendo desmarques inteligentes en fútbol sala
      const ballBias = isHome
        ? (this.ball.x - FIELD.cx) / (FIELD.w * 0.5)
        : (FIELD.cx - this.ball.x) / (FIELD.w * 0.5);
      const pos = this.getFormationPos(p.slotRole, p.team, clamp(ballBias + (teamHasBall ? 0.38 : -0.15), -0.65, 0.9));
      tx = pos.x;
      ty = pos.y + (this.ball.y - FIELD.cy) * 0.25;

      // Si el balón está suelto muy cerca de este compañero, que corra a por él
      if (!this.ball.owner && dist(p.x, p.y, this.ball.x, this.ball.y) < 95) {
        tx = this.ball.x;
        ty = this.ball.y;
      }
    }

    const dx = tx - p.x;
    const dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) {
      const sp = Math.min(maxSpeed, d * 4.5);
      p.vx = (dx / d) * sp;
      p.vy = (dy / d) * sp;
      p.faceX = dx / d;
      p.faceY = dy / d;
      p.x = clamp(p.x + p.vx * dt, FIELD.left + 14, FIELD.right - 14);
      p.y = clamp(p.y + p.vy * dt, FIELD.top + 18, FIELD.bottom - 14);
    } else {
      p.vx *= 0.8;
      p.vy *= 0.8;
    }
  }

  findNearestPlayer(x, y, list) {
    let best = null;
    let bestD = Infinity;
    for (const p of list) {
      const d = dist(x, y, p.x, p.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  updateBall(dt) {
    const b = this.ball;
    b.pickupLock = Math.max(0, b.pickupLock - dt);

    if (this.gkHolder) return;

    if (b.owner) {
      const o = b.owner;
      const fx = Math.hypot(o.faceX, o.faceY) > 0.1 ? o.faceX : (o.team === 'home' ? 1 : -1);
      const fy = Math.hypot(o.faceX, o.faceY) > 0.1 ? o.faceY : 0;
      const norm = Math.hypot(fx, fy) || 1;
      b.x = o.x + (fx / norm) * 13;
      b.y = o.y + (fy / norm) * 9;
      b.z = 0;
      b.vx = o.vx;
      b.vy = o.vy;
      b.spin += Math.hypot(o.vx, o.vy) * dt * 0.08;
      b.superShot = null;
      b.trail = [];
      return;
    }

    // Efecto curva de Supertiro Captain Tsubasa!
    if (b.superShot) {
      b.superShot.life -= dt;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 60 && b.superShot.life > 0) {
        const perpX = -b.vy / sp;
        const perpY = b.vx / sp;
        const curveForce = (b.superShot.curve || 0) * 320;
        b.vx += perpX * curveForce * dt;
        b.vy += perpY * curveForce * dt;
      } else {
        b.superShot = null;
      }
    }

    // Física libre del balón sobre el parqué
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    if (b.z > 0 || b.vz !== 0) {
      b.vz -= 290 * dt;
      if (b.z <= 0) {
        b.z = 0;
        b.vz = Math.abs(b.vz) > 45 ? -b.vz * 0.45 : 0;
      }
    }

    const friction = b.superShot ? 0.992 : 0.976;
    b.vx *= Math.pow(friction, dt * 60);
    b.vy *= Math.pow(friction, dt * 60);
    b.spin += Math.hypot(b.vx, b.vy) * dt * 0.06;

    // Estela visual
    b.trail.push({ x: b.x, y: b.y, z: b.z });
    if (b.trail.length > (b.superShot ? 16 : 7)) b.trail.shift();

    // Comprobar GOLES antes de rebotes laterales
    const inGoalY = b.y > FIELD.goalTop + 5 && b.y < FIELD.goalBottom - 5;
    if (b.x > FIELD.right + 4 && inGoalY) {
      this.scoreGoal('home');
      return;
    }
    if (b.x < FIELD.left - 4 && inGoalY) {
      this.scoreGoal('away');
      return;
    }

    // Rebotes en postes de portería (¡CLANG!)
    const posts = [
      { x: FIELD.left, y: FIELD.goalTop },
      { x: FIELD.left, y: FIELD.goalBottom },
      { x: FIELD.right, y: FIELD.goalTop },
      { x: FIELD.right, y: FIELD.goalBottom },
    ];
    for (const post of posts) {
      if (dist(b.x, b.y, post.x, post.y) < 10) {
        const nx = (b.x - post.x) / (dist(b.x, b.y, post.x, post.y) || 1);
        const ny = (b.y - post.y) / (dist(b.x, b.y, post.x, post.y) || 1);
        const spd = Math.max(180, Math.hypot(b.vx, b.vy) * 0.8);
        b.vx = nx * spd;
        b.vy = ny * spd;
        b.superShot = null;
        sfx.playPost();
        this.spawnSparks(post.x, post.y, '#facc15', 10, 150);
        this.setCommentary('¡¡AL PALO!! ¡Qué cerca estuvo ese balón!', 2.2);
      }
    }

    // Rebotes en paredes del pabellón (mantiene ritmo arcade rápido y sin parones)
    if (b.y < FIELD.top + 14) {
      b.y = FIELD.top + 14;
      b.vy = Math.abs(b.vy) * 0.78;
      sfx.playPass();
    } else if (b.y > FIELD.bottom - 12) {
      b.y = FIELD.bottom - 12;
      b.vy = -Math.abs(b.vy) * 0.78;
      sfx.playPass();
    }
    if (!inGoalY) {
      if (b.x < FIELD.left + 6) {
        b.x = FIELD.left + 6;
        b.vx = Math.abs(b.vx) * 0.76;
        b.superShot = null;
        sfx.playPass();
      } else if (b.x > FIELD.right - 6) {
        b.x = FIELD.right - 6;
        b.vx = -Math.abs(b.vx) * 0.76;
        b.superShot = null;
        sfx.playPass();
      }
    }

    // Colisión con porteros y recogida por jugadores
    if (b.pickupLock <= 0) {
      for (const p of this.allPlayers) {
        if (p.stunTimer > 0) continue;
        const reach = p.slotRole === 'GK' ? 23 : 16;
        if (dist(p.x, p.y - 4, b.x, b.y) < reach) {
          if (p.slotRole === 'GK') {
            this.handleGoalkeeperCollision(p);
            return;
          } else {
            // No bloquear un supertiro de su propio equipo
            if (b.superShot && b.superShot.team === p.team) continue;
            // Si un defensa intercepta un supertiro, sale despedido con chispas!
            if (b.superShot && b.superShot.team !== p.team) {
              p.stunTimer = 0.65;
              sfx.playClash();
              this.spawnSparks(p.x, p.y - 8, b.superShot.color, 14, 190);
              b.vx *= 0.85;
              b.vy *= 0.85;
              continue;
            }
            b.owner = p;
            b.lastTouchTeam = p.team;
            b.lastTouchPlayer = p;
            b.superShot = null;
            if (p.team === 'home') this.controlled = p;
            return;
          }
        }
      }
    }
  }

  handleGoalkeeperCollision(gk) {
    const b = this.ball;
    // Si viene un SUPERTIRO rival hacia nuestro portero y tenemos espíritu >= 45%, ¡SUPERPARADA ANIME!
    if (b.superShot && b.superShot.team !== gk.team) {
      if (gk.team === 'home' && this.homeSpirit >= 45) {
        this.triggerSuperSave(gk);
        return;
      }

      // Choque épico Captain Tsubasa: ¿empuja al portero dentro o la despeja?
      const shotPower = b.superShot.power || 1.8;
      const gkSaveChance = gk.team === 'home' ? 0.35 : (0.18 + (this.rival?.level || 1) * 0.05) * this.difficulty.gkSkill;
      sfx.playClash();
      this.screenShake = 0.45;
      this.spawnSparks(gk.x, gk.y - 10, b.superShot.color, 22, 230);

      if (Math.random() > gkSaveChance || shotPower >= 2.0) {
        // ¡El supertiro arrolla al portero hacia la red!
        gk.stunTimer = 0.9;
        gk.x += gk.team === 'away' ? 18 : -18;
        b.vx *= 0.72;
        b.vy *= 0.5;
        b.pickupLock = 0.4;
        this.setCommentary('¡¡EL PORTERO NO PUEDE FRENAR LA POTENCIA DEL SUPERTIRO!!', 2.5);
        return;
      } else {
        // Despeje milagroso
        b.superShot = null;
        b.vx = (gk.team === 'home' ? 1 : -1) * 280;
        b.vy = (Math.random() - 0.5) * 240;
        b.pickupLock = 0.25;
        sfx.playSave();
        this.setCommentary(`¡Despeje al límite de ${gk.name}!`, 2.2);
        return;
      }
    }

    // Parada normal de portero
    const shotSpeed = Math.hypot(b.vx, b.vy);
    const saveThreshold = gk.team === 'home' ? 530 : 455 * this.difficulty.gkSkill;
    if (shotSpeed > saveThreshold && Math.random() < 0.35) {
      // Rechace peligroso
      b.vx = (gk.team === 'home' ? 1 : -1) * 210;
      b.vy = (Math.random() - 0.5) * 190;
      b.pickupLock = 0.22;
      sfx.playSave();
      this.spawnSparks(gk.x, gk.y - 8, '#ffffff', 10, 140);
      this.setCommentary(`¡Rechace de ${gk.name}! ¡Suelta el balón!`, 2);
      return;
    }

    b.owner = null;
    b.superShot = null;
    b.trail = [];
    this.gkHolder = gk;
    this.gkHoldTimer = 0.65;
    sfx.playSave();
    this.spawnSparks(gk.x, gk.y - 8, '#facc15', 10, 130);
    if (gk.team === 'home') {
      this.addSpirit('home', 16);
      this.setCommentary(`¡PARADÓN DE ${gk.name} #${gk.number}!`, 2.2);
    } else {
      this.setCommentary(`¡Detiene el portero rival ${gk.name}!`, 1.8);
    }
  }

  scoreGoal(team) {
    if (team === 'home') {
      this.homeScore++;
      this.netShakeR = 1.4;
      this.addSpirit('home', 22);
    } else {
      this.awayScore++;
      this.netShakeL = 1.4;
      this.addSpirit('home', 28); // ¡Remontada espíritu Tsubasa si nos marcan!
    }

    const scorer =
      this.ball.lastTouchTeam === team && this.ball.lastTouchPlayer
        ? this.ball.lastTouchPlayer
        : (team === 'home' ? this.controlled : this.awayPlayers[4]);

    const wasSuper = !!this.ball.superShot;
    const superName = this.ball.superShot?.name;

    this.scorers.push({
      team,
      name: scorer.name,
      number: scorer.number,
      isStar: !!scorer.isStar,
      superName: wasSuper ? superName : null,
      half: this.half,
    });

    this.celebratingTeam = team;
    this.state = 'goal';
    this.stateTimer = 2.6;
    this.screenShake = 0.6;
    sfx.playGoal();

    // Explosión festiva de chispas verdiblancas o rivales
    const gx = team === 'home' ? FIELD.right : FIELD.left;
    this.spawnSparks(gx, this.ball.y, team === 'home' ? '#22c55e' : '#ef4444', 34, 290);
    this.spawnSparks(gx, this.ball.y, '#facc15', 24, 240);

    // Poner a los jugadores del equipo goleador a celebrar levantando los brazos
    const teamList = team === 'home' ? this.homePlayers : this.awayPlayers;
    for (const p of teamList) {
      p.celebrating = true;
      p.vx = (FIELD.cx - p.x) * 0.45;
      p.vy = (FIELD.cy - p.y) * 0.45;
    }

    this.goalBanner = {
      team,
      scorer,
      superName: wasSuper ? superName : null,
    };

    if (team === 'home') {
      if (scorer.isCaptain) {
        const capTitle = scorer.gender === 'f' ? 'LA CAPITANA' : 'EL CAPITÁN';
        this.setCommentary(
          wasSuper
            ? `★ ¡¡¡GOLAZO DE ${capTitle} ${scorer.name} #${scorer.number} CON SU ${superName}!!! ★`
            : `★ ¡¡¡GOOOOOL DE ${capTitle} ${scorer.name} #${scorer.number}!!! ¡El Matías Prats estalla! ★`,
          4
        );
      } else {
        this.setCommentary(
          wasSuper
            ? `¡¡¡GOLAZO DE ${scorer.name} #${scorer.number} CON ${superName}!!!`
            : `¡¡¡GOOOOOL DE ${scorer.name} #${scorer.number} PARA EL CLUB PATÍN BAR!!!`,
          3.5
        );
      }
    } else {
      this.setCommentary(`¡Gol de ${this.rival.shortName} (${scorer.name})! ¡Ánimo Patín Bar, a remontar!`, 3);
    }

    this.syncHud();
  }

  triggerHalftime() {
    this.state = 'halftime';
    sfx.playWhistle(true);
    const coach = COACHES[Math.floor(Math.random() * COACHES.length)];
    if (this.callbacks.onHalftime) {
      this.callbacks.onHalftime({
        homeScore: this.homeScore,
        awayScore: this.awayScore,
        coach,
        rival: this.rival,
      });
    }
  }

  finishMatch() {
    this.state = 'fulltime';
    sfx.stopMusic();
    sfx.playWhistle(true);
    const won = this.homeScore > this.awayScore;
    if (won) setTimeout(() => sfx.playVictory(), 450);

    if (this.callbacks.onFulltime) {
      this.callbacks.onFulltime({
        homeScore: this.homeScore,
        awayScore: this.awayScore,
        won,
        draw: this.homeScore === this.awayScore,
        scorers: this.scorers,
        rival: this.rival,
        isTournament: this.isTournament,
      });
    }
  }

  syncHud() {
    if (!this.callbacks.onHudUpdate) return;
    const mins = Math.floor(this.clock / 60);
    const secs = Math.floor(this.clock % 60);
    const timeStr = this.isOvertime ? 'GOL ORO' : `${mins}:${secs.toString().padStart(2, '0')}`;
    this.callbacks.onHudUpdate({
      homeScore: this.homeScore,
      awayScore: this.awayScore,
      half: this.half,
      timeStr,
      spirit: Math.floor(this.homeSpirit),
      superReady: this.homeSpirit >= 100 && this.ball.owner?.team === 'home',
      controlled: this.controlled,
      rivalShort: this.rival?.shortName || 'RIVAL',
    });
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.screenShake > 0) {
      const mag = this.screenShake * 7;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Pista de parqué de Torredonjimeno, gradas, banquillo y porterías rojiblancas
    drawCourt(ctx, FIELD, CANVAS_W, CANVAS_H, this.time, this.netShakeL, this.netShakeR, this.celebratingTeam);

    // 2. Jugadores y balón ordenados por profundidad Y
    const drawList = [...this.allPlayers].sort((a, b) => a.y - b.y);
    let ballDrawn = false;
    for (const p of drawList) {
      if (!ballDrawn && this.ball.y < p.y) {
        drawBall(ctx, this.ball, this.time);
        ballDrawn = true;
      }
      const kit =
        p.team === 'home'
          ? (p.slotRole === 'GK' ? this.homeGkKit : this.homeKit)
          : (p.slotRole === 'GK' ? this.rival.gkKit : this.rival.kit);
      drawPlayer(ctx, p, kit, this.time, p === this.controlled, this.ball.owner === p);
    }
    if (!ballDrawn) {
      drawBall(ctx, this.ball, this.time);
    }

    // 3. Partículas retro
    for (const pt of this.particles) {
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), Math.round(pt.size), Math.round(pt.size));
    }
    ctx.globalAlpha = 1;

    // 4. Banner de saque / ¡GOOOOOL!
    if (this.state === 'kickoff') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(CANVAS_W / 2 - 140, CANVAS_H / 2 - 26, 280, 52);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.strokeRect(CANVAS_W / 2 - 140, CANVAS_H / 2 - 26, 280, 52);
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.isOvertime ? '¡GOL DE ORO!' : '¡PREPARADOS!', CANVAS_W / 2, CANVAS_H / 2);
    }

    if (this.goalBanner) {
      const gb = this.goalBanner;
      const isHome = gb.team === 'home';
      const pulse = 1 + Math.sin(this.time * 22) * 0.04;
      ctx.save();
      ctx.translate(CANVAS_W / 2, CANVAS_H / 2 - 10);
      ctx.scale(pulse, pulse);

      ctx.fillStyle = isHome ? 'rgba(6, 78, 38, 0.92)' : 'rgba(127, 29, 29, 0.92)';
      ctx.fillRect(-260, -64, 520, 128);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.strokeRect(-260, -64, 520, 128);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 42px monospace';
      ctx.fillText('¡¡¡GOOOOOL!!!', 3, -12);
      ctx.fillStyle = '#facc15';
      ctx.fillText('¡¡¡GOOOOOL!!!', 0, -15);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px monospace';
      const starMark = gb.scorer.isStar ? '★ ' : '';
      ctx.fillText(`${starMark}#${gb.scorer.number} ${gb.scorer.name} (${isHome ? CLUB_INFO.shortName : this.rival.shortName})`, 0, 22);

      if (gb.superName) {
        ctx.fillStyle = '#86efac';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(`SUPERTIRO: ${gb.superName}`, 0, 45);
      }
      ctx.restore();
    }

    // 5. Cinemática ANIME CAPTAIN TSUBASA
    if (this.state === 'cutin' && this.cutIn) {
      drawAnimeCutIn(ctx, this.cutIn, CANVAS_W, CANVAS_H, this.time);
    }

    // 6. Pausa
    if (this.paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 34px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSA', CANVAS_W / 2, CANVAS_H / 2 - 10);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('Pulsa P o ESC para continuar', CANVAS_W / 2, CANVAS_H / 2 + 24);
    }

    ctx.restore();
  }
}
