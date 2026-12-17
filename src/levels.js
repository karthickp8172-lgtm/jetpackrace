/**
 * Seven-Level Campaign Architecture, Level 1 Course Builder, Entities, and Parallax Neon City Renderer.
 */
window.JetpackRace = window.JetpackRace || {};

(function (JR) {
  'use strict';

  const WORLD_HEIGHT = 720;
  const CEILING_Y = 58;
  const FLOOR_Y = 662;
  const PIXELS_PER_METER = 34;

  JR.WORLD = Object.freeze({
    HEIGHT: WORLD_HEIGHT,
    CEILING_Y,
    FLOOR_Y,
    PIXELS_PER_METER
  });

  function circleIntersectsRect(cx, cy, r, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  /**
   * Level 1: Neon City Sprint (1200m) obstacles and energy coin placement.
   */
  function buildNeonCityCourse(level) {
    const finishX = level.targetDistance * PIXELS_PER_METER;
    const obstacles = [];
    const coins = [];

    const addCoinArc = (startMeter, count, centerY, amplitude, stepMeters = 3.2) => {
      for (let i = 0; i < count; i++) {
        const m = startMeter + i * stepMeters;
        const t = count > 1 ? i / (count - 1) : 0.5;
        const y = centerY - Math.sin(t * Math.PI) * amplitude;
        coins.push({
          x: m * PIXELS_PER_METER,
          y: Math.max(CEILING_Y + 46, Math.min(FLOOR_Y - 46, y)),
          radius: 15,
          collected: false,
          phase: m * 0.35
        });
      }
    };

    const addPylon = (meter, fromTop, height, width = 46) => {
      const y = fromTop ? CEILING_Y : FLOOR_Y - height;
      obstacles.push({
        type: 'pylon',
        x: meter * PIXELS_PER_METER,
        y,
        width,
        height,
        fromTop,
        pulse: meter * 0.25
      });
    };

    const addLaserGate = (meter, gapY, gapHeight, movingAmp = 0, speed = 1.8) => {
      obstacles.push({
        type: 'laserGate',
        x: meter * PIXELS_PER_METER,
        baseGapY: gapY,
        gapY,
        gapHeight,
        width: 28,
        movingAmp,
        speed,
        phase: meter * 0.17
      });
    };

    const addDrone = (meter, baseY, ampY = 65, speed = 2.2) => {
      obstacles.push({
        type: 'drone',
        x: meter * PIXELS_PER_METER,
        baseY,
        y: baseY,
        radius: 25,
        ampY,
        speed,
        phase: meter * 0.31
      });
    };

    // Zone 1: Launch Runway (30m - 280m)
    addCoinArc(32, 5, 390, 90, 4);
    addPylon(85, false, 165);
    addCoinArc(82, 3, 270, 35, 3.5);

    addPylon(135, true, 175);
    addCoinArc(132, 3, 470, 30, 3.5);

    addDrone(190, 350, 70, 1.8);
    addCoinArc(182, 4, 210, 40, 4.5);

    addLaserGate(245, 360, 220, 0);
    addCoinArc(240, 3, 360, 0, 4.5);

    // Zone 2: Hologram Alley (300m - 620m)
    addPylon(305, false, 215);
    addPylon(305, true, 130);
    addCoinArc(302, 3, 305, 15, 3.5);

    addDrone(365, 250, 85, 2.3);
    addDrone(405, 470, 75, 2.1);
    addCoinArc(355, 6, 365, 95, 5.2);

    addLaserGate(465, 310, 195, 55, 1.6);
    addCoinArc(490, 4, 430, 60, 4);

    addPylon(540, true, 230);
    addDrone(585, 420, 90, 2.4);
    addCoinArc(535, 5, 500, 70, 4.2);

    // Zone 3: Skyway Overdrive (640m - 950m)
    addLaserGate(645, 410, 185, 70, 2.0);
    addPylon(705, false, 240);
    addCoinArc(698, 4, 235, 45, 4);

    addDrone(760, 280, 100, 2.7);
    addDrone(795, 450, 95, 2.5);
    addCoinArc(750, 5, 365, 0, 5);

    addLaserGate(850, 285, 180, 65, 2.2);
    addPylon(910, true, 250);
    addPylon(910, false, 155);
    addCoinArc(904, 3, 375, 0, 4);

    // Zone 4: Final Neon Sprint (960m - 1170m)
    addDrone(970, 340, 110, 2.8);
    addCoinArc(965, 5, 210, 55, 4.5);

    addLaserGate(1030, 380, 185, 85, 2.3);
    addDrone(1085, 260, 95, 2.9);
    addPylon(1130, false, 200);
    addCoinArc(1118, 6, 250, 60, 4.2);

    return { finishX, obstacles, coins };
  }

  JR.CAMPAIGN_LEVELS = [
    {
      id: 1,
      code: 'SECTOR 01',
      name: 'Neon City Sprint',
      description: 'Blast through towering cyber skyscrapers, dodge laser gates, and ride the neon slipstream to the finish arch.',
      playable: true,
      statusLabel: 'PLAYABLE',
      difficulty: 'ROOKIE',
      targetDistance: 1200,
      baseSpeed: 330,
      palette: {
        primary: '#00F0FF',
        secondary: '#A855F7',
        accent: '#FF6B00',
        skyTop: '#06081C',
        skyBottom: '#160B36'
      },
      buildCourse: buildNeonCityCourse
    },
    {
      id: 2,
      code: 'SECTOR 02',
      name: 'Skybridge Rush',
      description: 'High-altitude suspension highways whipped by crosswinds and shifting plasma dividers.',
      playable: false,
      statusLabel: 'PHASE 02',
      difficulty: 'NORMAL',
      targetDistance: 1500,
      baseSpeed: 365,
      palette: { primary: '#38BDF8', secondary: '#6366F1', accent: '#F59E0B', skyTop: '#07132A', skyBottom: '#1D1B4E' }
    },
    {
      id: 3,
      code: 'SECTOR 03',
      name: 'Industrial Danger Zone',
      description: 'Navigate molten refinery vents, crushing pistons, and heavy reactor security drones.',
      playable: false,
      statusLabel: 'PHASE 02',
      difficulty: 'HARD',
      targetDistance: 1700,
      baseSpeed: 390,
      palette: { primary: '#FF6B00', secondary: '#EF4444', accent: '#00F0FF', skyTop: '#190A08', skyBottom: '#331217' }
    },
    {
      id: 4,
      code: 'SECTOR 04',
      name: 'Thunderstorm Flight',
      description: 'Soar above electrified cloudbanks where lightning arcs and storm turbulence test thruster control.',
      playable: false,
      statusLabel: 'PHASE 03',
      difficulty: 'HARD',
      targetDistance: 1850,
      baseSpeed: 410,
      palette: { primary: '#60A5FA', secondary: '#A855F7', accent: '#FDE047', skyTop: '#060D20', skyBottom: '#1E1B4B' }
    },
    {
      id: 5,
      code: 'SECTOR 05',
      name: 'Crystal Canyon',
      description: 'Thread razor-sharp prism caverns refracting hyper-laser beams across glowing mineral spires.',
      playable: false,
      statusLabel: 'PHASE 03',
      difficulty: 'EXPERT',
      targetDistance: 2000,
      baseSpeed: 430,
      palette: { primary: '#2DD4BF', secondary: '#EC4899', accent: '#A855F7', skyTop: '#081822', skyBottom: '#2B0F3A' }
    },
    {
      id: 6,
      code: 'SECTOR 06',
      name: 'Orbital Challenge',
      description: 'Low-gravity satellite corridor packed with defense turrets, debris fields, and boost rings.',
      playable: false,
      statusLabel: 'PHASE 04',
      difficulty: 'EXPERT',
      targetDistance: 2250,
      baseSpeed: 455,
      palette: { primary: '#00F0FF', secondary: '#3B82F6', accent: '#FF6B00', skyTop: '#02040E', skyBottom: '#0B1330' }
    },
    {
      id: 7,
      code: 'SECTOR 07',
      name: 'Ultimate Jetpack Championship',
      description: 'The grand hyper-neon finale combining every hazard at supersonic racing speeds.',
      playable: false,
      statusLabel: 'PHASE 04',
      difficulty: 'CHAMPION',
      targetDistance: 2600,
      baseSpeed: 490,
      palette: { primary: '#FFD166', secondary: '#00F0FF', accent: '#FF3366', skyTop: '#0C061F', skyBottom: '#2E0A3D' }
    }
  ];

  class CourseEntities {
    constructor(courseData) {
      this.finishX = courseData.finishX;
      this.obstacles = courseData.obstacles;
      this.coins = courseData.coins;
      this.markers = [
        { x: 300 * PIXELS_PER_METER, label: '300M · HOLOGRAM ALLEY' },
        { x: 640 * PIXELS_PER_METER, label: '640M · SKYWAY OVERDRIVE' },
        { x: 960 * PIXELS_PER_METER, label: '960M · FINAL SPRINT' }
      ];
      this.time = 0;
    }

    update(dt, player) {
      this.time += dt;

      for (const obs of this.obstacles) {
        if (obs.type === 'laserGate' && obs.movingAmp > 0) {
          obs.gapY = obs.baseGapY + Math.sin(this.time * obs.speed + obs.phase) * obs.movingAmp;
        } else if (obs.type === 'drone') {
          obs.y = obs.baseY + Math.sin(this.time * obs.speed + obs.phase) * obs.ampY;
        }
      }

      for (const coin of this.coins) {
        if (coin.collected) continue;
        const dx = player.x - coin.x;
        const dy = player.y - coin.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 78 && dist > 1) {
          const pull = 280 * dt;
          coin.x += (dx / dist) * pull;
          coin.y += (dy / dist) * pull;
        }
      }
    }

    checkCollisions(player) {
      const result = { collectedCoins: [], hitObstacle: null };

      for (const coin of this.coins) {
        if (coin.collected) continue;
        const dist = Math.hypot(player.x - coin.x, player.y - coin.y);
        if (dist < player.hitboxRadius + coin.radius + 4) {
          coin.collected = true;
          result.collectedCoins.push(coin);
        }
      }

      if (player.invulnTimer <= 0) {
        const px = player.x;
        const py = player.y;
        const pr = player.hitboxRadius;

        for (const obs of this.obstacles) {
          if (obs.type === 'pylon') {
            if (circleIntersectsRect(px, py, pr, obs.x + 4, obs.y + 4, obs.width - 8, obs.height - 8)) {
              result.hitObstacle = obs;
              break;
            }
          } else if (obs.type === 'drone') {
            if (Math.hypot(px - obs.x, py - obs.y) < pr + obs.radius - 3) {
              result.hitObstacle = obs;
              break;
            }
          } else if (obs.type === 'laserGate') {
            const topBottomY = obs.gapY - obs.gapHeight * 0.5;
            const botTopY = obs.gapY + obs.gapHeight * 0.5;
            const beamX = obs.x - obs.width * 0.5 + 5;
            const beamW = obs.width - 10;

            const hitTop = circleIntersectsRect(px, py, pr, beamX, CEILING_Y, beamW, topBottomY - CEILING_Y);
            const hitBot = circleIntersectsRect(px, py, pr, beamX, botTopY, beamW, FLOOR_Y - botTopY);
            if (hitTop || hitBot) {
              result.hitObstacle = obs;
              break;
            }
          }
        }
      }

      return result;
    }

    render(ctx, cameraX, worldWidth) {
      const viewLeft = cameraX - 140;
      const viewRight = cameraX + worldWidth + 140;

      for (const m of this.markers) {
        if (m.x >= viewLeft - 120 && m.x <= viewRight + 120) {
          this._renderMarker(ctx, m, cameraX);
        }
      }

      for (const coin of this.coins) {
        if (coin.collected || coin.x < viewLeft || coin.x > viewRight) continue;
        this._renderCoin(ctx, coin, cameraX);
      }

      for (const obs of this.obstacles) {
        if (obs.x < viewLeft - 80 || obs.x > viewRight + 80) continue;
        if (obs.type === 'pylon') this._renderPylon(ctx, obs, cameraX);
        else if (obs.type === 'drone') this._renderDrone(ctx, obs, cameraX);
        else if (obs.type === 'laserGate') this._renderLaserGate(ctx, obs, cameraX);
      }

      if (this.finishX >= viewLeft - 180 && this.finishX <= viewRight + 180) {
        this._renderFinishLine(ctx, cameraX);
      }
    }

    _renderMarker(ctx, marker, cameraX) {
      const sx = marker.x - cameraX;
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.16)';
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, CEILING_Y);
      ctx.lineTo(sx, FLOOR_Y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(11, 16, 38, 0.72)';
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(sx - 96, CEILING_Y + 12, 192, 24);
      ctx.strokeRect(sx - 96, CEILING_Y + 12, 192, 24);

      ctx.fillStyle = '#00F0FF';
      ctx.font = '700 11px "Orbitron", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(marker.label, sx, CEILING_Y + 24);
      ctx.restore();
    }

    _renderCoin(ctx, coin, cameraX) {
      const sx = coin.x - cameraX;
      const sy = coin.y + Math.sin(this.time * 4.5 + coin.phase) * 4;
      const spinScale = 0.55 + Math.abs(Math.cos(this.time * 4 + coin.phase)) * 0.45;

      ctx.save();
      ctx.translate(sx, sy);

      ctx.fillStyle = 'rgba(0, 240, 255, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 0, coin.radius + 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(spinScale, 1);

      const grad = ctx.createRadialGradient(-3, -4, 2, 0, 0, coin.radius);
      grad.addColorStop(0, '#FFF7CC');
      grad.addColorStop(0.55, '#FFD166');
      grad.addColorStop(1, '#FF6B00');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#FFD166';
      ctx.shadowBlur = 14;

      ctx.beginPath();
      ctx.arc(0, 0, coin.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0B112B';
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5, 0);
      ctx.lineTo(0, 7);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    _renderPylon(ctx, obs, cameraX) {
      const sx = obs.x - cameraX;
      const sy = obs.y;
      const pulse = 0.65 + Math.sin(this.time * 6 + obs.pulse) * 0.35;

      ctx.save();
      const grad = ctx.createLinearGradient(sx, sy, sx + obs.width, sy);
      grad.addColorStop(0, '#1B224B');
      grad.addColorStop(0.5, '#2E1A4A');
      grad.addColorStop(1, '#121735');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#FF6B00';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(255, 107, 0, 0.45)';
      ctx.shadowBlur = 10;

      ctx.fillRect(sx, sy, obs.width, obs.height);
      ctx.strokeRect(sx, sy, obs.width, obs.height);

      ctx.shadowBlur = 0;
      ctx.fillStyle = `rgba(255, 107, 0, ${0.4 + pulse * 0.45})`;
      for (let y = sy + 12; y < sy + obs.height - 14; y += 28) {
        ctx.fillRect(sx + 8, y, obs.width - 16, 10);
      }

      const tipY = obs.fromTop ? sy + obs.height - 12 : sy;
      ctx.fillStyle = '#FF3366';
      ctx.shadowColor = '#FF3366';
      ctx.shadowBlur = 14;
      ctx.fillRect(sx - 3, tipY, obs.width + 6, 12);
      ctx.restore();
    }

    _renderDrone(ctx, obs, cameraX) {
      const sx = obs.x - cameraX;
      const sy = obs.y;
      const rotorSpin = this.time * 22;

      ctx.save();
      ctx.translate(sx, sy);

      ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -18, 22 * Math.abs(Math.cos(rotorSpin)) + 6, 5, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#1E1B4B';
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#A855F7';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#FF6B00';
      ctx.fillRect(-obs.radius - 6, -4, 8, 8);
      ctx.fillRect(obs.radius - 2, -4, 8, 8);

      const eyeGlow = 0.75 + Math.sin(this.time * 9 + obs.phase) * 0.25;
      ctx.fillStyle = `rgba(255, 51, 102, ${eyeGlow})`;
      ctx.shadowColor = '#FF3366';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(-5, 0, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-7, -2, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _renderLaserGate(ctx, obs, cameraX) {
      const sx = obs.x - cameraX;
      const topEnd = obs.gapY - obs.gapHeight * 0.5;
      const botStart = obs.gapY + obs.gapHeight * 0.5;
      const flicker = 0.78 + Math.sin(this.time * 24 + obs.phase) * 0.22;

      ctx.save();
      const drawBeam = (y1, y2) => {
        if (y2 <= y1) return;
        ctx.strokeStyle = `rgba(255, 51, 102, ${0.42 * flicker})`;
        ctx.lineWidth = 18;
        ctx.shadowColor = '#FF3366';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(sx, y1);
        ctx.lineTo(sx, y2);
        ctx.stroke();

        ctx.strokeStyle = '#FFD1DC';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(sx, y1);
        ctx.lineTo(sx, y2);
        ctx.stroke();
      };

      drawBeam(CEILING_Y, topEnd);
      drawBeam(botStart, FLOOR_Y);

      const drawEmitter = (ey) => {
        ctx.shadowColor = '#00F0FF';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#1E293B';
        ctx.strokeStyle = '#00F0FF';
        ctx.lineWidth = 2;
        ctx.fillRect(sx - 14, ey - 10, 28, 20);
        ctx.strokeRect(sx - 14, ey - 10, 28, 20);

        ctx.fillStyle = '#FF3366';
        ctx.beginPath();
        ctx.arc(sx, ey, 4.5, 0, Math.PI * 2);
        ctx.fill();
      };

      drawEmitter(topEnd);
      drawEmitter(botStart);
      ctx.restore();
    }

    _renderFinishLine(ctx, cameraX) {
      const sx = this.finishX - cameraX;
      const height = FLOOR_Y - CEILING_Y;
      const pulse = 0.75 + Math.sin(this.time * 6) * 0.25;

      ctx.save();
      const beamGrad = ctx.createLinearGradient(sx - 24, 0, sx + 24, 0);
      beamGrad.addColorStop(0, 'rgba(0, 240, 255, 0)');
      beamGrad.addColorStop(0.5, `rgba(0, 240, 255, ${0.28 * pulse})`);
      beamGrad.addColorStop(1, 'rgba(255, 107, 0, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(sx - 24, CEILING_Y, 48, height);

      const sq = 22;
      for (let y = CEILING_Y; y < FLOOR_Y; y += sq) {
        const idx = Math.floor((y - CEILING_Y) / sq);
        ctx.fillStyle = idx % 2 === 0 ? '#00F0FF' : '#FFFFFF';
        ctx.globalAlpha = 0.85;
        ctx.fillRect(sx - 8, y, 8, Math.min(sq, FLOOR_Y - y));
        ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#FF6B00';
        ctx.fillRect(sx, y, 8, Math.min(sq, FLOOR_Y - y));
      }

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#FFD166';
      ctx.shadowBlur = 18;
      ctx.fillRect(sx - 68, CEILING_Y + 12, 136, 36);
      ctx.strokeRect(sx - 68, CEILING_Y + 12, 136, 36);

      ctx.fillStyle = '#FFD166';
      ctx.font = '900 18px "Orbitron", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FINISH LINE', sx, CEILING_Y + 30);
      ctx.restore();
    }
  }

  class WorldRenderer {
    constructor() {
      this.stars = [];
      for (let i = 0; i < 85; i++) {
        this.stars.push({
          x: (i * 197) % 2400,
          y: 30 + ((i * 89) % 420),
          size: 1 + (i % 3) * 0.7,
          twinkle: i * 0.7
        });
      }

      this.farBuildings = this._generateSkyline(22, 120, 260, 320);
      this.midBuildings = this._generateSkyline(18, 160, 230, 390);
    }

    _generateSkyline(count, minW, maxH, minH) {
      const items = [];
      let cursor = 0;
      for (let i = 0; i < count; i++) {
        const w = minW + ((i * 37) % 85);
        const h = minH - ((i * 61) % (minH - maxH));
        const accent = i % 3 === 0 ? '#00F0FF' : i % 3 === 1 ? '#A855F7' : '#FF6B00';
        items.push({ x: cursor, width: w, height: h, accent, hasSpire: i % 2 === 0, hasBillboard: i % 4 === 1 });
        cursor += w + 14 + (i % 3) * 12;
      }
      return { items, span: cursor };
    }

    renderBackground(ctx, cameraX, worldWidth, time, palette) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
      skyGrad.addColorStop(0, palette.skyTop || '#06081C');
      skyGrad.addColorStop(0.65, palette.skyBottom || '#160B36');
      skyGrad.addColorStop(1, '#260E47');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, worldWidth, WORLD_HEIGHT);

      const sunX = worldWidth * 0.74;
      const sunY = WORLD_HEIGHT * 0.34;
      const sunGrad = ctx.createLinearGradient(sunX, sunY - 120, sunX, sunY + 120);
      sunGrad.addColorStop(0, 'rgba(255, 107, 0, 0.36)');
      sunGrad.addColorStop(0.55, 'rgba(168, 85, 247, 0.24)');
      sunGrad.addColorStop(1, 'rgba(0, 240, 255, 0.05)');
      ctx.save();
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 125, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.skyBottom || '#160B36';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(sunX - 130, sunY + 22 + i * 16, 260, 4 + i * 0.7);
      }
      ctx.restore();

      ctx.save();
      for (const star of this.stars) {
        const sx = ((star.x - cameraX * 0.05) % worldWidth + worldWidth) % worldWidth;
        const alpha = 0.35 + Math.sin(time * 2.5 + star.twinkle) * 0.35;
        ctx.fillStyle = `rgba(224, 242, 254, ${alpha})`;
        ctx.fillRect(sx, star.y, star.size, star.size);
      }
      ctx.restore();

      ctx.save();
      for (let i = 0; i < 3; i++) {
        const bx = ((i * 520 - cameraX * 0.12) % (worldWidth + 300) + (worldWidth + 300)) % (worldWidth + 300) - 150;
        const sway = Math.sin(time * 0.7 + i * 2) * 140;
        const beamGrad = ctx.createLinearGradient(bx, WORLD_HEIGHT, bx + sway, 40);
        beamGrad.addColorStop(0, 'rgba(0, 240, 255, 0.11)');
        beamGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(bx - 16, WORLD_HEIGHT);
        ctx.lineTo(bx + sway - 70, 40);
        ctx.lineTo(bx + sway + 70, 40);
        ctx.lineTo(bx + 16, WORLD_HEIGHT);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      this._renderSkylineLayer(ctx, this.farBuildings, cameraX * 0.18, worldWidth, WORLD_HEIGHT - 58, '#0B102B', 0.28, false);
      this._renderSkylineLayer(ctx, this.midBuildings, cameraX * 0.42, worldWidth, WORLD_HEIGHT - 58, '#11163A', 0.72, true);
      this._renderTrackBounds(ctx, cameraX, worldWidth, time);
    }

    _renderSkylineLayer(ctx, skyline, scrollX, worldWidth, baseY, bodyColor, glowAlpha, detailed) {
      const span = skyline.span;
      const offset = ((scrollX % span) + span) % span;

      ctx.save();
      for (let pass = -1; pass <= Math.ceil(worldWidth / span) + 1; pass++) {
        const baseOffset = pass * span - offset;
        for (const b of skyline.items) {
          const x = baseOffset + b.x;
          if (x + b.width < -60 || x > worldWidth + 60) continue;
          const y = baseY - b.height;

          ctx.fillStyle = bodyColor;
          ctx.fillRect(x, y, b.width, b.height);

          ctx.fillStyle = b.accent;
          ctx.globalAlpha = glowAlpha;
          ctx.fillRect(x, y, b.width, 3);

          if (b.hasSpire) {
            ctx.fillRect(x + b.width * 0.5 - 1.5, y - 36, 3, 36);
          }

          if (detailed) {
            ctx.globalAlpha = 0.28;
            for (let wy = y + 18; wy < baseY - 24; wy += 22) {
              for (let wx = x + 12; wx < x + b.width - 14; wx += 18) {
                if ((wx + wy) % 5 !== 0) ctx.fillRect(wx, wy, 8, 10);
              }
            }

            if (b.hasBillboard) {
              ctx.globalAlpha = 0.85;
              ctx.fillStyle = '#090D24';
              ctx.strokeStyle = b.accent;
              ctx.lineWidth = 1.5;
              ctx.fillRect(x + 10, y + 36, b.width - 20, 26);
              ctx.strokeRect(x + 10, y + 36, b.width - 20, 26);
            }
          }
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();
    }

    _renderTrackBounds(ctx, cameraX, worldWidth, time) {
      ctx.save();

      ctx.fillStyle = '#070B1E';
      ctx.fillRect(0, 0, worldWidth, CEILING_Y);
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#A855F7';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, CEILING_Y);
      ctx.lineTo(worldWidth, CEILING_Y);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#080C22';
      ctx.fillRect(0, FLOOR_Y, worldWidth, WORLD_HEIGHT - FLOOR_Y);

      const spacing = 90;
      const startX = -((cameraX % spacing) + spacing) % spacing;
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
      ctx.lineWidth = 2;
      for (let x = startX; x < worldWidth + spacing; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, FLOOR_Y);
        ctx.lineTo(x - 38, WORLD_HEIGHT);
        ctx.stroke();

        ctx.fillStyle = '#00F0FF';
        ctx.fillRect(x, CEILING_Y - 6, 18, 4);
      }

      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = '#00F0FF';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(0, FLOOR_Y);
      ctx.lineTo(worldWidth, FLOOR_Y);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = `rgba(255, 107, 0, ${0.4 + Math.sin(time * 5) * 0.2})`;
      ctx.fillRect(0, FLOOR_Y + 8, worldWidth, 3);
      ctx.restore();
    }
  }

  JR.CourseEntities = CourseEntities;
  JR.WorldRenderer = WorldRenderer;
})(window.JetpackRace);
