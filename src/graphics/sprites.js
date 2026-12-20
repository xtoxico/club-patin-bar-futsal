// Renderizador Pixel Art 16-bit (estilo SNES / Captain Tsubasa)
// Pista de parqué de Torredonjimeno, escudo Club Patín Bar F.S., equipaciones reales y escenas anime

import { ARENA_BOARDS, COACHES } from '../data/roster.js';

// Utilidad para dibujar rectángulos alineados a píxel
function pxRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Escudo pixel-art del Club Patín Bar F.S.
export function drawCrest(ctx, cx, cy, scale = 1, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(Math.round(cx), Math.round(cy));
  ctx.scale(scale, scale);

  // Banderas verdiblancas laterales (Andalucía)
  const drawFlag = (dir) => {
    ctx.save();
    ctx.scale(dir, 1);
    pxRect(ctx, -32, -16, 16, 4, '#0e7c3e');
    pxRect(ctx, -34, -12, 18, 4, '#ffffff');
    pxRect(ctx, -32, -8, 16, 4, '#0e7c3e');
    ctx.restore();
  };
  drawFlag(1);
  drawFlag(-1);

  // Cuerpo del escudo (silueta)
  ctx.fillStyle = '#0a3d20';
  ctx.beginPath();
  ctx.moveTo(-22, -16);
  ctx.lineTo(22, -16);
  ctx.lineTo(20, 8);
  ctx.lineTo(0, 28);
  ctx.lineTo(-20, 8);
  ctx.closePath();
  ctx.fill();

  // Interior blanco
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(-19, -13);
  ctx.lineTo(19, -13);
  ctx.lineTo(17, 7);
  ctx.lineTo(0, 24);
  ctx.lineTo(-17, 7);
  ctx.closePath();
  ctx.fill();

  // Punta inferior (bandera España)
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(-11, 13);
  ctx.lineTo(11, 13);
  ctx.lineTo(0, 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(-7, 13);
  ctx.lineTo(7, 13);
  ctx.lineTo(0, 20);
  ctx.closePath();
  ctx.fill();

  // Corona real superior
  pxRect(ctx, -13, -24, 26, 8, '#1d4ed8'); // Fondo azul real
  pxRect(ctx, -14, -18, 28, 4, '#facc15'); // Base dorada
  pxRect(ctx, -12, -26, 4, 6, '#facc15');
  pxRect(ctx, -2, -28, 4, 8, '#facc15');
  pxRect(ctx, 8, -26, 4, 6, '#facc15');
  // Perlas blancas
  pxRect(ctx, -11, -27, 2, 2, '#ffffff');
  pxRect(ctx, -5, -28, 2, 2, '#ffffff');
  pxRect(ctx, 3, -28, 2, 2, '#ffffff');
  pxRect(ctx, 9, -27, 2, 2, '#ffffff');
  pxRect(ctx, -1, -31, 2, 3, '#facc15');
  pxRect(ctx, -2, -30, 4, 1, '#facc15');

  // Patín clásico en el centro
  pxRect(ctx, -4, -9, 9, 9, '#111827'); // Bota negra
  pxRect(ctx, -8, -3, 13, 5, '#ffffff'); // Empeine blanco
  pxRect(ctx, -9, 1, 15, 3, '#111827'); // Suela
  // Cordones
  pxRect(ctx, -1, -7, 3, 1, '#ffffff');
  pxRect(ctx, -1, -5, 3, 1, '#ffffff');
  // Ruedas del patín
  pxRect(ctx, -8, 4, 4, 4, '#111827');
  pxRect(ctx, -7, 5, 2, 2, '#ffffff');
  pxRect(ctx, 2, 4, 4, 4, '#111827');
  pxRect(ctx, 3, 5, 2, 2, '#ffffff');

  // Cinta verde superior
  pxRect(ctx, -24, -15, 48, 6, '#0e7c3e');
  pxRect(ctx, -23, -14, 46, 1, '#4ade80');
  // Cinta verde inferior
  pxRect(ctx, -22, 8, 44, 6, '#0e7c3e');
  pxRect(ctx, -21, 9, 42, 1, '#4ade80');

  // Dos balones laterales
  const drawMiniBall = (bx, by) => {
    pxRect(ctx, bx - 4, by - 4, 8, 8, '#111827');
    pxRect(ctx, bx - 3, by - 3, 6, 6, '#ffffff');
    pxRect(ctx, bx - 1, by - 1, 2, 2, '#111827');
    pxRect(ctx, bx - 3, by - 3, 2, 1, '#111827');
    pxRect(ctx, bx + 1, by + 2, 2, 1, '#111827');
  };
  drawMiniBall(-22, 0);
  drawMiniBall(22, 0);

  // Texto en cintas si es suficientemente grande
  if (scale >= 1.1) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 4.5px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CLUB PATIN BAR', 0, -11.5);
    ctx.fillText('FUTBOL SALA', 0, 11.5);
  }

  ctx.restore();
}

// Dibuja el pabellón completo con parqué de madera, vallas de Torredonjimeno, banquillo y porterías rojiblancas
export function drawCourt(ctx, field, W, H, time, netShakeL, netShakeR, celebratingTeam) {
  // 1. Fondo superior (pared del pabellón + gradas)
  pxRect(ctx, 0, 0, W, field.top, '#1e293b');
  // Pared clara tipo pabellón real
  pxRect(ctx, 0, 0, W, field.top - 22, '#cbd5e1');
  // Red protectora detrás de la pared
  ctx.strokeStyle = 'rgba(100,116,139,0.22)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 12) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, field.top - 22);
    ctx.stroke();
  }
  for (let gy = 0; gy < field.top - 22; gy += 12) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Espectadores pixel art animando arriba
  const fanColors = ['#0e7c3e', '#ffffff', '#ef4444', '#facc15', '#3b82f6', '#0e7c3e', '#22c55e'];
  for (let fx = 16; fx < W - 16; fx += 22) {
    const isCoachZone = fx > 55 && fx < 175;
    if (isCoachZone) continue;
    const bounce = celebratingTeam === 'home'
      ? Math.abs(Math.sin(time * 14 + fx)) * 5
      : Math.sin(time * 3 + fx * 0.2) * 1.2;
    const shirt = fanColors[Math.floor(fx / 22) % fanColors.length];
    const fy = field.top - 34 - bounce;
    pxRect(ctx, fx - 4, fy + 6, 8, 8, shirt);
    pxRect(ctx, fx - 3, fy, 6, 6, '#f2c19b');
    pxRect(ctx, fx - 3, fy - 1, 6, 2, '#2d1e15');
  }

  // Banquillo con los 3 entrenadores reales del Club Patín Bar (izquierda superior)
  pxRect(ctx, 56, field.top - 42, 118, 18, '#0f172a');
  pxRect(ctx, 58, field.top - 40, 114, 4, '#0e7c3e');
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BANQUILLO PATIN BAR', 115, field.top - 36.5);

  COACHES.forEach((coach, idx) => {
    const cx = 78 + idx * 36;
    const jump = celebratingTeam === 'home' ? Math.abs(Math.sin(time * 15 + idx)) * 7 : 0;
    const cy = field.top - 32 - jump;
    // Chándal gris/negro del club
    pxRect(ctx, cx - 6, cy + 7, 12, 11, coach.jacket);
    pxRect(ctx, cx - 2, cy + 9, 3, 3, '#0e7c3e'); // Escudito
    // Brazos levantados si celebran
    if (celebratingTeam === 'home') {
      pxRect(ctx, cx - 9, cy + 1, 3, 8, coach.jacket);
      pxRect(ctx, cx + 6, cy + 1, 3, 8, coach.jacket);
    }
    // Cabeza
    pxRect(ctx, cx - 4, cy, 8, 7, '#efc09b');
    // Pelo
    if (coach.hairStyle === 'curly') {
      pxRect(ctx, cx - 5, cy - 3, 10, 4, coach.hair);
      pxRect(ctx, cx - 4, cy - 4, 8, 2, coach.hair);
    } else {
      pxRect(ctx, cx - 4, cy - 2, 8, 3, coach.hair);
    }
    // Gafas del míster del centro
    if (coach.glasses) {
      pxRect(ctx, cx - 3, cy + 2, 3, 2, '#111827');
      pxRect(ctx, cx + 1, cy + 2, 3, 2, '#111827');
      pxRect(ctx, cx, cy + 2, 1, 1, '#111827');
    } else {
      pxRect(ctx, cx - 2, cy + 3, 1, 1, '#111827');
      pxRect(ctx, cx + 2, cy + 3, 1, 1, '#111827');
    }
  });

  // 2. Vallas publicitarias locales (Torredonjimeno y patrocinadores de la camiseta)
  const boardY = field.top - 22;
  const boardH = 18;
  const boardW = 148;
  const totalBoardW = ARENA_BOARDS.length * boardW;
  const scroll = (time * 14) % totalBoardW;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, boardY, W, boardH);
  ctx.clip();
  for (let rep = -1; rep <= Math.ceil(W / totalBoardW) + 1; rep++) {
    ARENA_BOARDS.forEach((b, i) => {
      const bx = rep * totalBoardW + i * boardW - scroll;
      if (bx + boardW < 0 || bx > W) return;
      pxRect(ctx, bx, boardY, boardW - 2, boardH, b.bg);
      pxRect(ctx, bx, boardY, boardW - 2, 2, b.accent);
      pxRect(ctx, bx, boardY + boardH - 2, boardW - 2, 2, b.accent);
      ctx.fillStyle = b.fg;
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.text, bx + (boardW - 2) / 2, boardY + boardH / 2 + 0.5);
    });
  }
  ctx.restore();
  pxRect(ctx, 0, field.top - 4, W, 4, '#0f172a');

  // 3. Suelo exterior de pista (parqué más oscuro alrededor)
  pxRect(ctx, 0, field.top, W, H - field.top, '#b88346');

  // 4. Parqué de madera natural de la pista de fútbol sala
  const plankH = 14;
  for (let y = field.top; y < H; y += plankH) {
    const row = Math.floor((y - field.top) / plankH);
    const baseColor = row % 2 === 0 ? '#d7a25e' : '#cc9550';
    pxRect(ctx, 0, y, W, plankH, baseColor);
    // Juntas verticales de tablillas de parqué
    ctx.fillStyle = 'rgba(120, 72, 24, 0.16)';
    const offset = (row % 3) * 28;
    for (let x = offset; x < W; x += 64) {
      ctx.fillRect(x, y, 1, plankH);
    }
    ctx.fillRect(0, y, W, 1);
  }

  // Brillo sutil del pabellón en el centro del parqué
  const grad = ctx.createRadialGradient(
    field.cx, field.cy, 20,
    field.cx, field.cy, field.w * 0.55
  );
  grad.addColorStop(0, 'rgba(255, 248, 220, 0.16)');
  grad.addColorStop(1, 'rgba(90, 50, 10, 0.08)');
  ctx.fillStyle = grad;
  ctx.fillRect(field.left, field.top, field.w, field.h);

  // 5. Escudo del Club Patín Bar pintado suavemente en el centro de la pista
  drawCrest(ctx, field.cx, field.cy, 1.35, 0.22);

  // 6. Líneas de la pista de fútbol sala (blancas + línea azul exterior como en la foto!)
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2;
  ctx.strokeRect(field.left - 10, field.top + 4, field.w + 20, field.h - 8);

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 3;
  // Rectángulo exterior
  ctx.strokeRect(field.left, field.top + 10, field.w, field.h - 20);

  // Línea central
  ctx.beginPath();
  ctx.moveTo(field.cx, field.top + 10);
  ctx.lineTo(field.cx, field.bottom - 10);
  ctx.stroke();

  // Círculo central
  ctx.beginPath();
  ctx.arc(field.cx, field.cy, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(field.cx, field.cy, 4, 0, Math.PI * 2);
  ctx.fill();

  // Áreas de fútbol sala (semicírculos de 6m)
  const areaR = 76;
  // Área izquierda
  ctx.beginPath();
  ctx.arc(field.left, field.cy, areaR, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  // Punto de penalti izq
  ctx.beginPath();
  ctx.arc(field.left + 64, field.cy, 3, 0, Math.PI * 2);
  ctx.fill();
  // Doble penalti izq
  ctx.beginPath();
  ctx.arc(field.left + 108, field.cy, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Área derecha
  ctx.beginPath();
  ctx.arc(field.right, field.cy, areaR, Math.PI / 2, -Math.PI / 2);
  ctx.stroke();
  // Punto de penalti der
  ctx.beginPath();
  ctx.arc(field.right - 64, field.cy, 3, 0, Math.PI * 2);
  ctx.fill();
  // Doble penalti der
  ctx.beginPath();
  ctx.arc(field.right - 108, field.cy, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // 7. Porterías clásicas de fútbol sala a FRANJAS ROJAS Y BLANCAS
  drawGoal(ctx, field, 'left', netShakeL, time);
  drawGoal(ctx, field, 'right', netShakeR, time);
}

function drawGoal(ctx, field, side, shake, time) {
  const isLeft = side === 'left';
  const depth = 26;
  const x = isLeft ? field.left - depth : field.right;
  const y = field.goalTop;
  const h = field.goalBottom - field.goalTop;
  const wobble = shake > 0 ? Math.sin(time * 48) * shake * 4 : 0;

  // Fondo interior oscuro + red blanca pixelada
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
  ctx.fillRect(x, y, depth, h);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 1;
  for (let gx = x + 4; gx < x + depth; gx += 6) {
    ctx.beginPath();
    ctx.moveTo(gx + wobble * 0.5, y);
    ctx.lineTo(gx - wobble * 0.5, y + h);
    ctx.stroke();
  }
  for (let gy = y + 4; gy < y + h; gy += 6) {
    ctx.beginPath();
    ctx.moveTo(x, gy + wobble * 0.4);
    ctx.lineTo(x + depth, gy - wobble * 0.4);
    ctx.stroke();
  }

  // Marco trasero gris metálico
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, depth, h);

  // Postes delanteros a rayas rojas y blancas (como en las fotos del pabellón!)
  const postX = isLeft ? field.left - 3 : field.right - 3;
  const stripeSize = 10;
  for (let sy = y - 3; sy < y + h + 3; sy += stripeSize) {
    const idx = Math.floor((sy - y) / stripeSize);
    const col = idx % 2 === 0 ? '#dc2626' : '#ffffff';
    pxRect(ctx, postX, sy, 6, Math.min(stripeSize, y + h + 3 - sy), col);
  }
  // Postes horizontales superior e inferior
  for (let sx = x; sx < x + depth; sx += 8) {
    const idx = Math.floor((sx - x) / 8);
    const col = idx % 2 === 0 ? '#dc2626' : '#ffffff';
    pxRect(ctx, sx, y - 3, Math.min(8, x + depth - sx), 4, col);
    pxRect(ctx, sx, y + h - 1, Math.min(8, x + depth - sx), 4, col);
  }
  ctx.restore();
}

// Dibuja un jugador pixel-art 16-bit con su equipación, dorsal, pelo, botas y detalles reales
export function drawPlayer(ctx, p, kit, time, isControlled, hasBall) {
  ctx.save();
  const x = Math.round(p.x);
  const y = Math.round(p.y);
  const moving = Math.hypot(p.vx, p.vy) > 12;
  const runCycle = moving ? Math.sin(time * 16 + p.animOffset) : 0;
  const bob = moving ? Math.abs(Math.sin(time * 16 + p.animOffset)) * 2 : 0;
  const facingUp = p.faceY < -0.55 && Math.abs(p.faceY) > Math.abs(p.faceX) * 0.85;
  const dirX = p.faceX >= 0 ? 1 : -1;

  // Estela de sprint/regate anime
  if (p.dashTimer > 0) {
    ctx.globalAlpha = 0.35;
    pxRect(ctx, x - p.vx * 0.045 - 8, y - p.vy * 0.045 - 24, 16, 22, '#4ade80');
    ctx.globalAlpha = 1;
  }

  // Sombra en el parqué
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 10, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Aro de jugador controlado (amarillo brillante) o con balón
  if (isControlled) {
    ctx.strokeStyle = hasBall ? '#facc15' : '#4ade80';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 3, 13, 6, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Triángulo indicador 1P sobre la cabeza
    const triY = y - 36 - Math.sin(time * 8) * 2;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(x, triY + 6);
    ctx.lineTo(x - 5, triY);
    ctx.lineTo(x + 5, triY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Aura de carga de supertiro
  if (p.chargeGlow > 0) {
    ctx.strokeStyle = p.special?.color || '#facc15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(x, y - 10, 15 + Math.sin(time * 24) * 2, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const app = p.appearance || {};
  const skin = app.skin || '#f2c19b';
  const hair = app.hair || '#2d1e15';
  const boots = app.boots || '#1f2937';

  // Piernas, medias y botas
  const leftLegY = y - 7 + runCycle * 3.5;
  const rightLegY = y - 7 - runCycle * 3.5;
  // Muslos/piel
  pxRect(ctx, x - 5, leftLegY - 2, 4, 4, skin);
  pxRect(ctx, x + 1, rightLegY - 2, 4, 4, skin);
  // Rodillera verde de Martina
  if (app.kneePad) {
    pxRect(ctx, x - 5, leftLegY + 0, 4, 2, app.kneePad);
  }
  // Medias (verdes en Club Patín Bar!)
  pxRect(ctx, x - 5, leftLegY + 2, 4, 4, kit.socks);
  pxRect(ctx, x + 1, rightLegY + 2, 4, 4, kit.socks);
  // Botas (naranjas para Marcos!)
  pxRect(ctx, x - 6 + (dirX > 0 ? 1 : 0), leftLegY + 5, 5, 3, boots);
  pxRect(ctx, x + 1 + (dirX > 0 ? 1 : 0), rightLegY + 5, 5, 3, boots);

  // Pantalón corto (negro en Club Patín Bar!)
  pxRect(ctx, x - 6, y - 12 - bob, 12, 6, kit.shorts);

  // Camiseta (delantera a franjas verdiblancas / espalda verde lisa con dorsal blanco!)
  const torsoY = y - 22 - bob;
  if (facingUp) {
    // Espalda lisa con dorsal
    pxRect(ctx, x - 7, torsoY, 14, 11, kit.backColor || kit.primary);
    // Cuello blanco
    pxRect(ctx, x - 3, torsoY - 1, 6, 2, '#ffffff');
    // Número grande en la espalda
    ctx.fillStyle = kit.numberColor || '#ffffff';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), x, torsoY + 6);
  } else {
    // Delantera
    pxRect(ctx, x - 7, torsoY, 14, 11, kit.primary);
    if (kit.striped) {
      // Franjas horizontales verdiblancas reales de la camiseta!
      pxRect(ctx, x - 7, torsoY + 2, 14, 2, kit.secondary);
      pxRect(ctx, x - 7, torsoY + 6, 14, 2, kit.secondary);
      pxRect(ctx, x - 7, torsoY + 9, 14, 2, kit.secondary);
      // Cuadrito "GM" sutil en el pecho
      pxRect(ctx, x - 3, torsoY + 4, 6, 4, '#ffffff');
      pxRect(ctx, x - 2, torsoY + 5, 4, 2, '#1e293b');
    } else {
      // Cuello y detalles de la 2ª camiseta o portero
      pxRect(ctx, x - 3, torsoY + 4, 6, 3, kit.secondary === '#ffffff' ? 'rgba(15,23,42,0.18)' : kit.secondary);
    }
    // Cuello blanco
    pxRect(ctx, x - 3, torsoY - 1, 6, 2, '#ffffff');
    // Escudito en el pecho derecho (izquierda del jugador)
    pxRect(ctx, x + 3, torsoY + 1, 2, 2, '#facc15');
  }

  // Mangas y brazos (con puño blanco!)
  const armSwing = runCycle * 2.5;
  const celebrateLift = p.celebrating ? -7 : 0;
  // Brazo izquierdo
  pxRect(ctx, x - 10, torsoY + 1 + armSwing + celebrateLift, 3, 4, kit.primary);
  pxRect(ctx, x - 10, torsoY + 4 + armSwing + celebrateLift, 3, 1, '#ffffff'); // Puño blanco
  pxRect(ctx, x - 10, torsoY + 5 + armSwing + celebrateLift, 3, 4, app.gloves || skin);
  // Brazo derecho
  pxRect(ctx, x + 7, torsoY + 1 - armSwing + celebrateLift, 3, 4, kit.primary);
  pxRect(ctx, x + 7, torsoY + 4 - armSwing + celebrateLift, 3, 1, '#ffffff');
  pxRect(ctx, x + 7, torsoY + 5 - armSwing + celebrateLift, 3, 4, app.gloves || skin);

  // Brazalete de capitán dorado (Eduardo #10!)
  if (app.captainBand) {
    pxRect(ctx, x - 10, torsoY + 2 + armSwing + celebrateLift, 3, 2, app.captainBand);
  }

  // Muñequeras roja y gris de Gabriel!
  if (app.wristbands) {
    pxRect(ctx, x - 10, torsoY + 5 + armSwing + celebrateLift, 3, 2, app.wristbands[0]);
    pxRect(ctx, x + 7, torsoY + 5 - armSwing + celebrateLift, 3, 2, app.wristbands[1]);
  }

  // Cabeza (estilo chibi 16-bit Captain Tsubasa)
  const headY = y - 32 - bob;
  pxRect(ctx, x - 5, headY, 10, 10, skin);
  // Contorno suave
  pxRect(ctx, x - 5, headY + 9, 10, 1, 'rgba(0,0,0,0.18)');

  // Pelo según el jugador
  const style = app.hairStyle || 'short';
  pxRect(ctx, x - 6, headY - 2, 12, 4, hair);
  if (style === 'eduardo') {
    // Eduardo #10: pelo castaño claro/rubio oscuro con flequillo natural despeinado como en su foto
    pxRect(ctx, x - 6, headY - 3, 12, 4, hair);
    pxRect(ctx, x - 5, headY - 4, 10, 2, app.hairHighlight || '#bfa06e');
    // Flequillo cayendo sobre la frente
    pxRect(ctx, x - 5, headY + 1, 3, 2, hair);
    pxRect(ctx, x - 1, headY + 1, 3, 2, hair);
    pxRect(ctx, x + 3, headY + 1, 2, 2, hair);
    // Patillas suaves
    pxRect(ctx, x - 6, headY, 1, 4, hair);
    pxRect(ctx, x + 5, headY, 1, 4, hair);
  } else if (style === 'spiky') {
    // Marcos (rubio de punta)
    pxRect(ctx, x - 5, headY - 4, 3, 3, hair);
    pxRect(ctx, x - 1, headY - 5, 3, 4, hair);
    pxRect(ctx, x + 3, headY - 4, 3, 3, hair);
  } else if (style === 'ponytail') {
    // Martina (coleta recogida que se mueve al correr!)
    const tailX = dirX > 0 ? x - 8 : x + 5;
    pxRect(ctx, tailX, headY + 1, 3, 2, '#0e7c3e'); // Coletero verde
    pxRect(ctx, tailX - dirX * 2, headY + 2 + Math.abs(runCycle), 3, 6, hair);
    pxRect(ctx, x - 5, headY - 2, 10, 3, hair);
  } else if (style === 'buzz') {
    // Guillermo (pelo cortito)
    pxRect(ctx, x - 5, headY - 1, 10, 3, hair);
  } else if (style === 'middle') {
    // Mario (raya en medio)
    pxRect(ctx, x - 6, headY - 2, 5, 4, hair);
    pxRect(ctx, x + 1, headY - 2, 5, 4, hair);
    pxRect(ctx, x - 1, headY - 2, 2, 1, skin);
  } else if (style === 'tuft' || style === 'wavy') {
    // Iker #10 / Pablo
    pxRect(ctx, x - 5, headY - 4, 9, 3, hair);
    pxRect(ctx, x - 6, headY, 2, 3, hair);
    pxRect(ctx, x + 4, headY, 2, 3, hair);
  } else {
    pxRect(ctx, x - 6, headY, 2, 3, hair);
    pxRect(ctx, x + 4, headY, 2, 3, hair);
  }

  // Ojos (si no está totalmente de espaldas)
  if (!facingUp) {
    const eyeOff = dirX > 0 ? 1 : -1;
    pxRect(ctx, x - 3 + eyeOff, headY + 4, 2, 2, '#111827');
    pxRect(ctx, x + 1 + eyeOff, headY + 4, 2, 2, '#111827');
    // Destello blanco estilo anime
    pxRect(ctx, x - 3 + eyeOff, headY + 4, 1, 1, '#ffffff');
    pxRect(ctx, x + 1 + eyeOff, headY + 4, 1, 1, '#ffffff');
  }

  // Etiqueta pequeña con nombre + dorsal debajo si es controlado, lleva balón o es el capitán Eduardo #10
  if (isControlled || hasBall || p.isStar) {
    const label = p.isStar ? `★${p.number} ${p.name}` : `${p.number} ${p.name}`;
    ctx.font = 'bold 8px monospace';
    const tw = ctx.measureText(label).width + 6;
    pxRect(ctx, x - tw / 2, y + 8, tw, 11, p.isStar ? 'rgba(6, 52, 26, 0.9)' : 'rgba(15, 23, 42, 0.82)');
    if (p.isStar) {
      pxRect(ctx, x - tw / 2, y + 8, tw, 1, '#facc15');
    }
    ctx.fillStyle = p.isStar ? '#facc15' : (p.team === 'home' ? '#4ade80' : '#fca5a5');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 13.5);
  }

  ctx.restore();
}

// Dibuja el balón de fútbol sala con efecto 3D y estelas de Supertiro Captain Tsubasa
export function drawBall(ctx, ball, time) {
  ctx.save();

  // Estela de supertiro
  if (ball.superShot && ball.trail.length > 1) {
    const col1 = ball.superShot.color || '#facc15';
    const col2 = ball.superShot.secondary || '#22c55e';
    for (let i = 0; i < ball.trail.length; i++) {
      const t = ball.trail[i];
      const ratio = (i + 1) / ball.trail.length;
      ctx.globalAlpha = ratio * 0.72;
      ctx.fillStyle = i % 2 === 0 ? col1 : col2;
      const r = 3 + ratio * 10;
      ctx.beginPath();
      ctx.arc(t.x, t.y - t.z, r, 0, Math.PI * 2);
      ctx.fill();

      // Rayos eléctricos o chispas según tipo
      if (ball.superShot.type === 'lightning' && i % 2 === 0) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(t.x, t.y - t.z);
        ctx.lineTo(t.x + (Math.random() - 0.5) * 18, t.y - t.z + (Math.random() - 0.5) * 18);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  } else if (ball.trail.length > 1 && Math.hypot(ball.vx, ball.vy) > 260) {
    for (let i = 0; i < ball.trail.length; i++) {
      const t = ball.trail[i];
      const ratio = (i + 1) / ball.trail.length;
      ctx.globalAlpha = ratio * 0.25;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(t.x, t.y - t.z, 2 + ratio * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sombra en el suelo
  const shadowScale = Math.max(0.45, 1 - ball.z / 70);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 3, 6.5 * shadowScale, 3.2 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const bx = Math.round(ball.x);
  const by = Math.round(ball.y - ball.z);

  // Aura ardiente alrededor del balón en supertiro
  if (ball.superShot) {
    const pulse = 10 + Math.sin(time * 40) * 3;
    ctx.fillStyle = ball.superShot.color;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(bx, by, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Balón clásico blanco y negro (tamaño futsal)
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(bx, by, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = ball.superShot ? '#fef9c3' : '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, 5, 0, Math.PI * 2);
  ctx.fill();

  // Pentágonos girando
  const spin = ball.spin || 0;
  const px = Math.cos(spin) * 2.2;
  const py = Math.sin(spin) * 2.2;
  pxRect(ctx, bx - 1.5 + px * 0.4, by - 1.5 + py * 0.4, 3, 3, '#111827');
  pxRect(ctx, bx - 4 + (px > 0 ? 1 : 0), by - 1, 1.5, 2, '#111827');
  pxRect(ctx, bx + 2.5 - (px < 0 ? 1 : 0), by - 1, 1.5, 2, '#111827');

  ctx.restore();
}

// Dibuja la escena dramática tipo ANIME CAPTAIN TSUBASA (16-bit cut-in)
export function drawAnimeCutIn(ctx, cutIn, W, H, time) {
  ctx.save();
  const p = cutIn.player;
  const sp = cutIn.special;
  const col1 = sp.color || '#facc15';
  const col2 = sp.secondary || '#0e7c3e';

  // Oscurecer resto de pantalla
  ctx.fillStyle = 'rgba(4, 10, 20, 0.72)';
  ctx.fillRect(0, 0, W, H);

  // Franja cinematográfica central
  const bandH = 176;
  const bandY = H / 2 - bandH / 2;

  // Fondo con líneas de velocidad anime
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, bandY, W, bandH);
  ctx.clip();

  const grad = ctx.createLinearGradient(0, bandY, W, bandY + bandH);
  grad.addColorStop(0, '#071c12');
  grad.addColorStop(0.5, col2);
  grad.addColorStop(1, '#091525');
  ctx.fillStyle = grad;
  ctx.fillRect(0, bandY, W, bandH);

  // Líneas de velocidad parpadeantes
  for (let i = 0; i < 28; i++) {
    const sy = bandY + ((i * 19 + time * 520) % bandH);
    const sx = ((i * 97 - time * 1400) % (W + 240)) + W;
    const len = 80 + (i % 4) * 55;
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : col1;
    ctx.globalAlpha = i % 3 === 0 ? 0.55 : 0.35;
    ctx.fillRect(sx - W, sy, len, i % 2 === 0 ? 3 : 6);
  }
  ctx.globalAlpha = 1;

  // Retrato anime pixel-art del jugador a la izquierda
  const slideIn = Math.min(1, (cutIn.duration - cutIn.timer) / 0.18);
  const portraitX = -60 + slideIn * 175;
  const portraitY = bandY + bandH / 2 + 8;
  drawAnimePortrait(ctx, portraitX, portraitY, p, cutIn.kit, time);

  // Bola energética girando a la derecha
  const ballX = W - 95;
  const ballY = bandY + bandH / 2;
  for (let r = 0; r < 6; r++) {
    ctx.strokeStyle = r % 2 === 0 ? col1 : '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ballX, ballY, 22 + r * 8 + Math.sin(time * 30 + r) * 3, time * 8 + r, time * 8 + r + 1.8);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ballX, ballY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(ballX, ballY, 7, 0, Math.PI * 2);
  ctx.fill();

  // Nombre del jugador + dorsal + ¡NOMBRE DEL SUPERTIRO!
  ctx.textAlign = 'center';
  const textX = W * 0.54;

  // Etiqueta jugador
  pxRect(ctx, textX - 125, bandY + 18, 250, 26, 'rgba(15, 23, 42, 0.88)');
  pxRect(ctx, textX - 125, bandY + 18, 250, 3, col1);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(`#${p.number} ${p.name} · ${p.team === 'home' ? 'CLUB PATÍN BAR' : cutIn.teamName}`, textX, bandY + 36);

  // Nombre del supertiro con sombra retro
  ctx.font = 'bold 26px monospace';
  const shakeX = Math.sin(time * 60) * 2;
  ctx.fillStyle = '#0f172a';
  ctx.fillText(`¡¡${sp.name}!!`, textX + 3 + shakeX, bandY + 95);
  ctx.fillStyle = col1;
  ctx.fillText(`¡¡${sp.name}!!`, textX + shakeX, bandY + 92);

  // Frase épica anime
  if (sp.quote) {
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`"${sp.quote}"`, textX, bandY + 136);
  }

  ctx.restore();

  // Bordes dorados/blancos de la franja cinematográfica
  pxRect(ctx, 0, bandY - 4, W, 4, col1);
  pxRect(ctx, 0, bandY + bandH, W, 4, col1);
  pxRect(ctx, 0, bandY - 7, W, 3, '#ffffff');
  pxRect(ctx, 0, bandY + bandH + 4, W, 3, '#ffffff');

  ctx.restore();
}

// Retrato cercano estilo anime 16-bit del niño o niña
export function drawAnimePortrait(ctx, cx, cy, p, kit, time) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  const app = p.appearance || {};
  const skin = app.skin || '#f2c19b';
  const hair = app.hair || '#2d1e15';
  const style = app.hairStyle || 'short';

  // Marco circular brillante
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 64, 0, Math.PI * 2);
  ctx.clip();

  // Fondo detrás del retrato
  ctx.fillStyle = '#0b4f28';
  ctx.fillRect(-66, -66, 132, 132);

  // Hombros con camiseta real (franjas verdiblancas o camiseta rival)
  pxRect(ctx, -46, 26, 92, 46, kit.primary);
  if (kit.striped) {
    pxRect(ctx, -46, 36, 92, 10, kit.secondary);
    pxRect(ctx, -46, 56, 92, 10, kit.secondary);
  }
  // Cuello blanco
  pxRect(ctx, -18, 22, 36, 10, '#ffffff');
  // Cuello de piel
  pxRect(ctx, -12, 10, 24, 18, skin);

  // Coleta detrás si es Martina
  if (style === 'ponytail') {
    const sway = Math.sin(time * 22) * 3;
    pxRect(ctx, 22, -20 + sway, 22, 48, hair);
    pxRect(ctx, 20, -18, 8, 8, '#0e7c3e');
  }

  // Rostro anime
  pxRect(ctx, -28, -32, 56, 48, skin);
  pxRect(ctx, -22, 14, 44, 6, skin);

  // Pelo detallado según jugador
  pxRect(ctx, -32, -48, 64, 22, hair);
  if (style === 'eduardo') {
    // Retrato fiel de Eduardo #10 basado en su foto (castaño claro con mechones dorados y flequillo natural)
    const hi = app.hairHighlight || '#bfa06e';
    pxRect(ctx, -32, -52, 64, 24, hair);
    pxRect(ctx, -24, -54, 48, 8, hi);
    pxRect(ctx, -18, -46, 12, 6, hi);
    pxRect(ctx, 4, -46, 14, 6, hi);
    // Flequillo natural a mechones cayendo sobre la frente
    pxRect(ctx, -26, -32, 10, 14, hair);
    pxRect(ctx, -14, -32, 10, 17, hair);
    pxRect(ctx, -2, -32, 10, 15, hair);
    pxRect(ctx, 10, -32, 10, 16, hair);
    pxRect(ctx, 22, -32, 10, 13, hair);
    // Orejas visibles como en la foto
    pxRect(ctx, -34, -12, 6, 14, skin);
    pxRect(ctx, 28, -12, 6, 14, skin);
    // Escudito en la camiseta + marca OS + cuadrito GM
    pxRect(ctx, 14, 38, 10, 10, '#0e7c3e');
    pxRect(ctx, 16, 36, 6, 3, '#facc15');
    pxRect(ctx, -24, 40, 12, 5, '#0e7c3e');
  } else if (style === 'spiky') {
    pxRect(ctx, -26, -60, 14, 18, hair);
    pxRect(ctx, -6, -64, 16, 22, hair);
    pxRect(ctx, 14, -58, 14, 16, hair);
  } else if (style === 'middle') {
    pxRect(ctx, -32, -32, 12, 20, hair);
    pxRect(ctx, 20, -32, 12, 20, hair);
    pxRect(ctx, -4, -36, 8, 10, skin);
  } else if (style === 'buzz') {
    pxRect(ctx, -28, -42, 56, 14, hair);
  } else {
    pxRect(ctx, -32, -32, 8, 20, hair);
    pxRect(ctx, 24, -32, 8, 20, hair);
    // Flequillo anime
    pxRect(ctx, -20, -32, 12, 10, hair);
    pxRect(ctx, 2, -32, 14, 10, hair);
  }

  // Cejas decididas estilo Captain Tsubasa
  pxRect(ctx, -22, -16, 16, 4, hair);
  pxRect(ctx, 6, -16, 16, 4, hair);
  // Inclinación épica
  pxRect(ctx, -10, -13, 6, 3, hair);
  pxRect(ctx, 4, -13, 6, 3, hair);

  // Ojos grandes anime con brillo
  pxRect(ctx, -21, -10, 14, 10, '#ffffff');
  pxRect(ctx, 7, -10, 14, 10, '#ffffff');
  pxRect(ctx, -16, -9, 8, 9, '#1e293b');
  pxRect(ctx, 10, -9, 8, 9, '#1e293b');
  pxRect(ctx, -14, -8, 3, 3, '#ffffff');
  pxRect(ctx, 12, -8, 3, 3, '#ffffff');

  // Sonrojo/intensidad y boca gritando "¡ALLÁ VA!"
  pxRect(ctx, -12, 4, 24, 10, '#991b1b');
  pxRect(ctx, -10, 4, 20, 3, '#ffffff'); // Dientes superiores

  ctx.restore();
  ctx.restore();
}
