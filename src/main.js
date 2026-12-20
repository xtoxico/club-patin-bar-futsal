// Punto de entrada: Menús, Vestuario, Liga 3ª Andaluza Benjamín F.S., Controles Táctiles y Portada

import { CLUB_INFO, GK_KITS, KIT_PRESETS, RIVAL_TEAMS, TEAM_ROSTER } from './data/roster.js';
import { sfx } from './audio/sfx.js';
import { drawAnimePortrait, drawCrest } from './graphics/sprites.js';
import { FutsalGame } from './engine/game.js';

// Estado global de la app
const savedCap = localStorage.getItem('patinbar_captain');
const appState = {
  difficulty: 'benjamin',
  homeKitId: 'home',
  gkKitId: 'red',
  // IDs de los 5 titulares (1 portero + 4 de pista)
  starterIds: TEAM_ROSTER.filter((p) => p.starter).map((p) => p.id),
  // Capitán elegido libremente por el jugador (ninguno forzado por defecto)
  captainId: TEAM_ROSTER.some((p) => p.id === savedCap) ? savedCap : null,
  mode: 'tournament', // 'tournament' | 'quick'
  tournamentRound: Number(localStorage.getItem('patinbar_round') || 0),
  currentRivalIdx: 0,
  touchVisible: 'ontouchstart' in window || navigator.maxTouchPoints > 0,
};

// Elementos DOM
const $ = (id) => document.getElementById(id);
const screenTitle = $('screen-title');
const screenRoster = $('screen-roster');
const screenRivals = $('screen-rivals');
const screenGame = $('screen-game');
const matchHud = $('match-hud');
const overlayHalftime = $('overlay-halftime');
const overlayFulltime = $('overlay-fulltime');
const touchControls = $('touch-controls');

const titleCanvas = $('title-canvas');
const hudCrest = $('hud-crest');
const gameCanvas = $('game-canvas');

// Dibujar escudo mini en el HUD
function renderHudCrest() {
  const ctx = hudCrest.getContext('2d');
  ctx.clearRect(0, 0, 32, 32);
  drawCrest(ctx, 16, 17, 0.48, 1);
}
renderHudCrest();

// Animación de la pantalla de título del Club Patín Bar F.S. (16-bit Captain Tsubasa)
let titleAnimId = null;
function startTitleAnimation() {
  if (titleAnimId) cancelAnimationFrame(titleAnimId);
  const ctx = titleCanvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const drawFrame = (ts) => {
    const t = ts / 1000;
    const W = titleCanvas.width;
    const H = titleCanvas.height;

    // Fondo retro stadium verdiblanco con rayos anime
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#052212');
    bg.addColorStop(0.5, '#0e5b2e');
    bg.addColorStop(1, '#04140c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Líneas de velocidad anime suaves
    for (let i = 0; i < 16; i++) {
      const y = (i * 15 + t * 24) % H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.14)' : 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(0, y, W, 3);
    }

    // Franjas horizontales verdiblancas sutiles
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, 26, W, 18);
    ctx.fillRect(0, 164, W, 18);

    // Escudo oficial Club Patín Bar a la izquierda
    const crestBob = Math.sin(t * 2.5) * 3;
    drawCrest(ctx, 84, 108 + crestBob, 1.95, 1);

    // Balón ardiente estilo Captain Tsubasa a la derecha (en lugar de un solo jugador)
    const bx = W - 84;
    const by = 106 + Math.sin(t * 2.8 + 1) * 3.5;
    for (let r = 0; r < 5; r++) {
      ctx.strokeStyle = r % 2 === 0 ? '#facc15' : '#4ade80';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by, 26 + r * 7 + Math.sin(t * 10 + r) * 2, t * 4 + r, t * 4 + r + 1.9);
      ctx.stroke();
    }
    // Cuerpo del balón pixelado
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(bx, by, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, by, 22, 0, Math.PI * 2);
    ctx.fill();
    // Pentágonos girando
    const sp = t * 2.6;
    ctx.fillStyle = '#111827';
    ctx.fillRect(Math.round(bx - 5 + Math.cos(sp) * 5), Math.round(by - 5 + Math.sin(sp) * 5), 10, 10);
    for (let k = 0; k < 5; k++) {
      const ang = sp + (k * Math.PI * 2) / 5;
      const px = bx + Math.cos(ang) * 15;
      const py = by + Math.sin(ang) * 15;
      ctx.fillRect(Math.round(px - 3), Math.round(py - 3), 6, 6);
    }
    // Etiqueta del club bajo el balón
    ctx.fillStyle = '#07180f';
    ctx.fillRect(bx - 54, 164, 108, 22);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx - 54, 164, 108, 22);
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BENJAMÍN 26/27', bx, 178);

    // Título central estilo Captain Tsubasa SNES
    ctx.textAlign = 'center';
    const cx = W / 2;
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('PAB. MATÍAS PRATS · DESDE 1995', cx, 42);

    ctx.font = 'bold 26px monospace';
    ctx.fillStyle = '#031209';
    ctx.fillText('CLUB PATÍN BAR', cx + 3, 83);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('CLUB PATÍN BAR', cx, 80);

    ctx.font = 'bold 28px monospace';
    ctx.fillStyle = '#031209';
    ctx.fillText('SUPER FUTSAL', cx + 3, 118);
    ctx.fillStyle = '#facc15';
    ctx.fillText('SUPER FUTSAL', cx, 115);

    // Sub-banner Captain Tsubasa vibe
    ctx.fillStyle = '#0e7c3e';
    ctx.fillRect(cx - 102, 134, 204, 24);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 102, 134, 204, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('¡EDICIÓN TORREDONJIMENO!', cx, 150);

    // Estrellitas pixeladas brillando
    for (let s = 0; s < 6; s++) {
      const sx = 155 + s * 42;
      const sy = 180 + Math.sin(t * 4 + s) * 6;
      const sz = 2 + (Math.sin(t * 8 + s * 2) > 0.3 ? 2 : 0);
      ctx.fillStyle = s % 2 === 0 ? '#facc15' : '#4ade80';
      ctx.fillRect(sx, sy, sz, sz);
    }

    titleAnimId = requestAnimationFrame(drawFrame);
  };
  titleAnimId = requestAnimationFrame(drawFrame);
}

function stopTitleAnimation() {
  if (titleAnimId) cancelAnimationFrame(titleAnimId);
  titleAnimId = null;
}

// Instancia del motor de partido
const game = new FutsalGame(gameCanvas, {
  onHudUpdate: (hud) => {
    $('hud-home-score').textContent = hud.homeScore;
    $('hud-away-score').textContent = hud.awayScore;
    $('hud-half').textContent = hud.half === 1 ? '1ª PARTE' : '2ª PARTE';
    $('hud-clock').textContent = hud.timeStr;
    $('hud-rival-name').textContent = hud.rivalShort;

    const fill = $('hud-spirit-fill');
    fill.style.width = `${hud.spirit}%`;
    fill.classList.toggle('ready', hud.spirit >= 100);

    const tbtnSuper = $('tbtn-super');
    tbtnSuper.classList.toggle('super-ready', hud.superReady);

    if (hud.controlled) {
      const star = hud.controlled.isStar ? '★ ' : '';
      $('hud-player-label').textContent = `${star}#${hud.controlled.number} ${hud.controlled.name} · ${hud.controlled.special.name}`;
    }
    $('hud-spirit-pct').textContent = hud.spirit >= 100 ? '★ ¡SUPERTIRO LISTO! ★' : `ESPÍRITU ${hud.spirit}%`;
  },
  onCommentary: (text) => {
    $('hud-commentary').textContent = text;
  },
  onHalftime: ({ homeScore, awayScore, coach, rival }) => {
    $('ht-score').textContent = `PATÍN BAR ${homeScore} - ${awayScore} ${rival.shortName}`;
    $('ht-coach-name').textContent = `${coach.name} · BANQUILLO PATÍN BAR`;
    $('ht-quote').textContent = `"${coach.quote}"`;
    overlayHalftime.classList.remove('hidden');
  },
  onFulltime: ({ homeScore, awayScore, won, draw, scorers, rival, isTournament }) => {
    $('ft-score').textContent = `PATÍN BAR ${homeScore} - ${awayScore} ${rival.shortName}`;
    const btnPrimary = $('btn-ft-primary');

    if (isTournament && won) {
      const isFinal = appState.currentRivalIdx >= RIVAL_TEAMS.length - 1;
      if (isFinal) {
        $('ft-tag').textContent = '★ ¡CAMPEONES 3ª ANDALUZA BENJAMÍN F.S.! ★';
        $('ft-headline').textContent = '¡¡¡CLUB PATÍN BAR F.S. CAMPEÓN DE LIGA!!!';
        btnPrimary.textContent = '★ NUEVA TEMPORADA';
        appState.tournamentRound = 0;
        localStorage.setItem('patinbar_round', '0');
      } else {
        $('ft-tag').textContent = `RONDA SUPERADA · ${rival.roundName}`;
        $('ft-headline').textContent = '¡VICTORIA VERDIBLANCA!';
        btnPrimary.textContent = 'SIGUIENTE RIVAL →';
        if (appState.currentRivalIdx + 1 > appState.tournamentRound) {
          appState.tournamentRound = appState.currentRivalIdx + 1;
          localStorage.setItem('patinbar_round', String(appState.tournamentRound));
        }
      }
      btnPrimary.classList.remove('hidden');
    } else if (won) {
      $('ft-tag').textContent = 'PARTIDO RÁPIDO · FINAL';
      $('ft-headline').textContent = '¡VICTORIA DEL CLUB PATÍN BAR!';
      btnPrimary.classList.add('hidden');
    } else if (draw) {
      $('ft-tag').textContent = 'FINAL DEL PARTIDO';
      $('ft-headline').textContent = '¡EMPATE MUY REÑIDO!';
      btnPrimary.classList.add('hidden');
    } else {
      $('ft-tag').textContent = 'FINAL DEL PARTIDO';
      $('ft-headline').textContent = '¡BUEN INTENTO! ¡A POR LA REVANCHA!';
      btnPrimary.classList.add('hidden');
    }

    const scorersBox = $('ft-scorers');
    if (scorers.length === 0) {
      scorersBox.innerHTML = '<div>Partido sin goles. ¡Gran duelo de porteros!</div>';
    } else {
      const homeGoals = scorers.filter((s) => s.team === 'home');
      let html = scorers
        .map((s) => {
          const teamTag = s.team === 'home' ? '[PATÍN BAR]' : `[${rival.shortName}]`;
          const sp = s.superName ? ` · * ${s.superName}` : '';
          const star = s.isStar ? '★ ' : '';
          return `<div>${teamTag}: <strong>${star}#${s.number} ${s.name}</strong>${sp}</div>`;
        })
        .join('');
      if (homeGoals.length > 0) {
        const counts = new Map();
        for (const g of homeGoals) {
          const key = `${g.number}|${g.name}`;
          counts.set(key, (counts.get(key) || 0) + 1);
        }
        const [topKey, topCount] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
        const [num, name] = topKey.split('|');
        html += `<div style="color:#facc15;margin-top:4px;">★ MVP DEL PARTIDO: #${num} ${name} (${topCount} ${topCount === 1 ? 'gol' : 'goles'}) ★</div>`;
      }
      scorersBox.innerHTML = html;
    }

    overlayFulltime.classList.remove('hidden');
  },
});

// Navegación entre pantallas
function showScreen(name) {
  screenTitle.classList.toggle('hidden', name !== 'title');
  screenRoster.classList.toggle('hidden', name !== 'roster');
  screenRivals.classList.toggle('hidden', name !== 'rivals');
  screenGame.classList.toggle('hidden', name !== 'game');
  matchHud.classList.toggle('hidden', name !== 'game');

  if (name === 'title') {
    game.stop();
    overlayHalftime.classList.add('hidden');
    overlayFulltime.classList.add('hidden');
    startTitleAnimation();
  } else {
    stopTitleAnimation();
  }

  if (name === 'roster') renderRosterGrid();
  if (name === 'rivals') renderRivalsList();
  if (name === 'game') {
    touchControls.classList.toggle('hidden', !appState.touchVisible);
  }
}

// ===== PANTALLA DE VESTUARIO (11 JUGADORES) =====
function getOrderedStarters() {
  const chosen = appState.starterIds
    .map((id) => TEAM_ROSTER.find((p) => p.id === id))
    .filter(Boolean);
  // Asegurar que el portero está en índice 0
  const gkIdx = chosen.findIndex((p) => p.role === 'GK');
  if (gkIdx > 0) {
    const [gk] = chosen.splice(gkIdx, 1);
    chosen.unshift(gk);
  }
  return chosen;
}

function setCaptain(player) {
  if (appState.captainId === player.id) {
    appState.captainId = null;
    localStorage.removeItem('patinbar_captain');
    sfx.playClick();
  } else {
    appState.captainId = player.id;
    localStorage.setItem('patinbar_captain', player.id);
    // Asegurar que el capitán elegido salga en el quinteto titular
    if (!appState.starterIds.includes(player.id)) {
      toggleStarter(player, true);
      return;
    }
    sfx.playConfirm();
  }
  renderRosterGrid();
}

function toggleStarter(player, silent = false) {
  const isStarter = appState.starterIds.includes(player.id);
  const current = appState.starterIds.map((id) => TEAM_ROSTER.find((p) => p.id === id));

  if (player.role === 'GK') {
    // Intercambio automático entre los porteros (Iker #1 <-> Gabriel #13)
    if (!isStarter) {
      const oldGk = current.find((p) => p.role === 'GK');
      appState.starterIds = appState.starterIds.filter((id) => id !== oldGk?.id);
      appState.starterIds.unshift(player.id);
      if (oldGk && appState.captainId === oldGk.id) {
        appState.captainId = null;
        localStorage.removeItem('patinbar_captain');
      }
      if (!silent) sfx.playConfirm();
    } else if (!silent) {
      sfx.playClick();
    }
    renderRosterGrid();
    return;
  }

  if (isStarter) {
    // Quitar si hay más de 1 jugador de campo
    const courtCount = current.filter((p) => p.role !== 'GK').length;
    if (courtCount > 1) {
      appState.starterIds = appState.starterIds.filter((id) => id !== player.id);
      if (appState.captainId === player.id) {
        appState.captainId = null;
        localStorage.removeItem('patinbar_captain');
      }
      if (!silent) sfx.playClick();
    }
  } else {
    const courtStarters = current.filter((p) => p.role !== 'GK');
    if (courtStarters.length >= 4) {
      // Sustituir al último jugador de pista que no sea el capitán actual
      const toReplace =
        [...courtStarters].reverse().find((p) => p.id !== appState.captainId) ||
        courtStarters[courtStarters.length - 1];
      appState.starterIds = appState.starterIds.filter((id) => id !== toReplace.id);
    }
    appState.starterIds.push(player.id);
    if (!silent) sfx.playConfirm();
  }
  renderRosterGrid();
}

function renderRosterGrid() {
  const grid = $('roster-grid');
  grid.innerHTML = '';
  const homeKit = KIT_PRESETS[appState.homeKitId];
  const gkKit = GK_KITS[appState.gkKitId];

  // Ordenar: capitán elegido primero (si hay), luego porteros, luego por dorsal
  const sorted = [...TEAM_ROSTER].sort((a, b) => {
    if (a.id === appState.captainId) return -1;
    if (b.id === appState.captainId) return 1;
    if (a.role === 'GK' && b.role !== 'GK') return -1;
    if (b.role === 'GK' && a.role !== 'GK') return 1;
    return a.number - b.number;
  });

  sorted.forEach((p) => {
    const isStarter = appState.starterIds.includes(p.id);
    const isCap = p.id === appState.captainId;
    const card = document.createElement('div');
    card.className = `player-card ${isStarter ? 'starter' : ''} ${isCap ? 'star' : ''}`;

    const cv = document.createElement('canvas');
    cv.width = 140;
    cv.height = 140;
    const cctx = cv.getContext('2d');
    cctx.imageSmoothingEnabled = false;
    drawAnimePortrait(cctx, 70, 70, p, p.role === 'GK' ? gkKit : homeKit, 0);

    const capLabel = p.gender === 'f' ? 'CAPITANA' : 'CAPITÁN';
    const info = document.createElement('div');
    info.className = 'pcard-info';
    info.innerHTML = `
      <div class="pcard-top">
        <span class="pcard-name">${isCap ? '★ ' : ''}#${p.number} ${p.name}</span>
        <span class="pcard-badge">${isStarter ? 'TITULAR' : 'BANQUILLO'}</span>
      </div>
      <div class="pcard-role">${p.roleLabel} · VEL ${p.stats.speed} · TIR ${p.stats.shot}</div>
      <div class="pcard-special">* ${p.special.name}</div>
      <div class="pcard-actions">
        <button type="button" class="cap-btn ${isCap ? 'active' : ''}">${isCap ? `★ ${capLabel}` : `+ HACER ${capLabel}`}</button>
      </div>
    `;

    const capBtn = info.querySelector('.cap-btn');
    capBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setCaptain(p);
    });

    card.appendChild(cv);
    card.appendChild(info);
    card.addEventListener('click', () => toggleStarter(p));
    grid.appendChild(card);
  });

  const capPlayer = TEAM_ROSTER.find((p) => p.id === appState.captainId);
  $('starter-count').textContent = `TITULARES: ${appState.starterIds.length} / 5`;
  $('captain-status').textContent = capPlayer
    ? `CAPITÁN: ★ #${capPlayer.number} ${capPlayer.name}`
    : 'CAPITÁN: ELIGE QUIEN QUIERAS';
  $('btn-roster-play').disabled = appState.starterIds.length !== 5;
}

// ===== PANTALLA DE RIVALES / COPA DE JAÉN =====
function renderRivalsList() {
  const list = $('rivals-list');
  list.innerHTML = '';
  const isTourn = appState.mode === 'tournament';
  $('rivals-title').textContent = isTourn
    ? '★ 3ª ANDALUZA BENJAMÍN (JAÉN) · 2026-27'
    : '>> PARTIDO RÁPIDO · 9 RIVALES REALES RFAF';
  $('rivals-subtitle').textContent = isTourn
    ? 'Supera a los 9 rivales oficiales del grupo único (del 10º al líder A.C.D. Aeduja) para conquistar la Liga.'
    : 'Elige cualquier rival oficial de la 3ª Andaluza Benjamín F.S. para jugar un amistoso.';

  RIVAL_TEAMS.forEach((rival, idx) => {
    const locked = isTourn && idx > appState.tournamentRound;
    const beaten = isTourn && idx < appState.tournamentRound;
    const isNext = isTourn && idx === appState.tournamentRound;

    const card = document.createElement('div');
    card.className = `rival-card ${locked ? 'locked' : ''} ${beaten ? 'beaten' : ''}`;
    card.innerHTML = `
      <div class="rival-round">${rival.roundName} · ${rival.standing || ''}</div>
      <div class="rival-name">
        <span class="kit-swatch" style="background:${rival.kit.primary};border-color:${rival.kit.secondary}"></span>
        ${rival.name}
      </div>
      <div class="rival-quote">PISTA: ${rival.city} · ${rival.arena}</div>
      <div class="rival-quote">"${rival.aceQuote}"</div>
      <div class="rival-status">
        ${locked ? '[BLOQUEADO]' : beaten ? '[OK] SUPERADO (REJUGAR)' : isNext ? '> SIGUIENTE JORNADA' : '> JUGAR AHORA'}
      </div>
    `;
    if (!locked) {
      card.addEventListener('click', () => {
        sfx.playConfirm();
        launchMatch(idx);
      });
    }
    list.appendChild(card);
  });
}

function launchMatch(rivalIdx) {
  appState.currentRivalIdx = rivalIdx;
  const rival = RIVAL_TEAMS[rivalIdx];
  overlayHalftime.classList.add('hidden');
  overlayFulltime.classList.add('hidden');
  showScreen('game');

  game.startMatch({
    starters: getOrderedStarters(),
    captainId: appState.captainId,
    homeKit: KIT_PRESETS[appState.homeKitId],
    homeGkKit: GK_KITS[appState.gkKitId],
    rival,
    difficulty: appState.difficulty,
    isTournament: appState.mode === 'tournament',
  });
}

// ===== CONTROLES TÁCTILES (JOYSTICK VIRTUAL + BOTONES) =====
function setupTouchControls() {
  const zone = $('joystick-zone');
  const knob = $('joystick-knob');
  let activePointerId = null;
  let center = { x: 0, y: 0 };
  const maxR = 38;

  const updateStick = (clientX, clientY) => {
    const dx = clientX - center.x;
    const dy = clientY - center.y;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(d, maxR);
    const nx = d > 0 ? (dx / d) * (clamped / maxR) : 0;
    const ny = d > 0 ? (dy / d) * (clamped / maxR) : 0;
    knob.style.transform = `translate(${nx * maxR}px, ${ny * maxR}px)`;
    game.setTouchVector(nx, ny);
  };

  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    activePointerId = e.pointerId;
    zone.setPointerCapture(e.pointerId);
    const rect = zone.getBoundingClientRect();
    center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateStick(e.clientX, e.clientY);
  });

  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePointerId) return;
    e.preventDefault();
    updateStick(e.clientX, e.clientY);
  });

  const endStick = (e) => {
    if (e.pointerId !== activePointerId) return;
    activePointerId = null;
    knob.style.transform = 'translate(0px, 0px)';
    game.setTouchVector(0, 0);
  };
  zone.addEventListener('pointerup', endStick);
  zone.addEventListener('pointercancel', endStick);

  const bindBtn = (id, action) => {
    const el = $(id);
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      game.triggerAction(action);
    });
  };
  bindBtn('tbtn-pass', 'pass');
  bindBtn('tbtn-shoot', 'shoot');
  bindBtn('tbtn-dash', 'dash');
  bindBtn('tbtn-super', 'superShot');
}
setupTouchControls();

// ===== EVENTOS DE BOTONES DE MENÚ Y HUD =====
document.querySelectorAll('.diff-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.diff-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    appState.difficulty = btn.dataset.diff;
    sfx.playClick();
  });
});

$('btn-tournament').addEventListener('click', () => {
  sfx.playConfirm();
  appState.mode = 'tournament';
  showScreen('rivals');
});

$('btn-quick').addEventListener('click', () => {
  sfx.playConfirm();
  appState.mode = 'quick';
  showScreen('rivals');
});

$('btn-roster').addEventListener('click', () => {
  sfx.playClick();
  showScreen('roster');
});

$('btn-roster-back').addEventListener('click', () => {
  sfx.playClick();
  showScreen('title');
});

$('btn-roster-play').addEventListener('click', () => {
  sfx.playConfirm();
  appState.mode = 'tournament';
  showScreen('rivals');
});

$('btn-rivals-back').addEventListener('click', () => {
  sfx.playClick();
  showScreen('title');
});

$('kit-home').addEventListener('click', () => {
  appState.homeKitId = 'home';
  $('kit-home').classList.add('active');
  $('kit-away').classList.remove('active');
  sfx.playClick();
  renderRosterGrid();
});

$('kit-away').addEventListener('click', () => {
  appState.homeKitId = 'away';
  $('kit-away').classList.add('active');
  $('kit-home').classList.remove('active');
  sfx.playClick();
  renderRosterGrid();
});

$('gk-red').addEventListener('click', () => {
  appState.gkKitId = 'red';
  $('gk-red').classList.add('active');
  $('gk-sky').classList.remove('active');
  sfx.playClick();
  renderRosterGrid();
});

$('gk-sky').addEventListener('click', () => {
  appState.gkKitId = 'sky';
  $('gk-sky').classList.add('active');
  $('gk-red').classList.remove('active');
  sfx.playClick();
  renderRosterGrid();
});

// Botones HUD
$('btn-music').addEventListener('click', () => {
  const on = sfx.toggleMusic();
  $('btn-music').textContent = on ? 'MUS ON' : 'MUS OFF';
});

$('btn-mute').addEventListener('click', () => {
  const muted = sfx.toggleMute();
  $('btn-mute').textContent = muted ? 'SFX OFF' : 'SFX ON';
});

$('btn-touch-toggle').addEventListener('click', () => {
  appState.touchVisible = !appState.touchVisible;
  touchControls.classList.toggle('hidden', !appState.touchVisible);
  sfx.playClick();
});

$('btn-pause').addEventListener('click', () => {
  game.togglePause();
  $('btn-pause').textContent = game.paused ? '>' : 'II';
});

$('btn-quit').addEventListener('click', () => {
  sfx.playClick();
  showScreen('title');
});

// Overlays de Descanso y Final
$('btn-second-half').addEventListener('click', () => {
  sfx.playConfirm();
  overlayHalftime.classList.add('hidden');
  game.resumeFromHalftime();
});

$('btn-ft-primary').addEventListener('click', () => {
  sfx.playConfirm();
  const nextIdx = (appState.currentRivalIdx + 1) % RIVAL_TEAMS.length;
  launchMatch(nextIdx);
});

$('btn-ft-rematch').addEventListener('click', () => {
  sfx.playConfirm();
  launchMatch(appState.currentRivalIdx);
});

$('btn-ft-menu').addEventListener('click', () => {
  sfx.playClick();
  showScreen('title');
});

// Arrancar en la pantalla de título
showScreen('title');
