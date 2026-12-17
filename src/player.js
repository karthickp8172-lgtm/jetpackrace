/**
 * Detailed Futuristic Jetpack Pilot: Gravity, Movement, Thrust, Fuel, and Canvas Rendering.
 */
window.JetpackRace = window.JetpackRace || {};

(function (JR) {
  'use strict';

  class Player {
    constructor() {
      this.reset(330);
    }

    reset(baseSpeed = 330) {
      this.x = 180;
      this.y = JR.WORLD.HEIGHT * 0.5;
      this.vx = baseSpeed;
      this.vy = 0;
      this.baseSpeed = baseSpeed;

      // Jetpack fuel & hull shield
      this.fuel = 100;
      this.maxFuel = 100;
      this.fuelCooldown = 0;
      this.shield = 3;
      this.maxShield = 3;
      this.invulnTimer = 0;

      // Animation state
      this.tilt = 0;
      this.thrustPower = 0;
      this.isThrusting = false;
      this.isClimbing = false;
      this.animTime = 0;
      this.hitboxRadius = 19;
    }

    update(dt, input, cameraX, worldWidth, particles) {
      this.animTime += dt;
      if (this.invulnTimer > 0) {
        this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      }

      const canSpaceThrust = input.space && this.fuel > 0.5;
      this.isThrusting = canSpaceThrust;
      this.isClimbing = input.up || canSpaceThrust;

      // Vertical forces: gravity + WASD/Arrow + Spacebar jetpack thrust
      const gravity = 540;
      let ay = gravity;

      if (input.up) ay -= 1180;
      if (input.down) ay += 760;

      if (canSpaceThrust) {
        ay -= 1360;
        this.fuel = Math.max(0, this.fuel - 26 * dt);
        this.fuelCooldown = 0.25;
      } else {
        if (this.fuelCooldown > 0) {
          this.fuelCooldown = Math.max(0, this.fuelCooldown - dt);
        } else {
          this.fuel = Math.min(this.maxFuel, this.fuel + 22 * dt);
        }
      }

      this.vy += ay * dt;
      this.vy *= Math.pow(0.28, dt);
      this.vy = Math.max(-540, Math.min(580, this.vy));

      // Horizontal movement relative to base track speed
      let offsetVx = 0;
      if (input.right) offsetVx += 210;
      if (input.left) offsetVx -= 185;
      if (canSpaceThrust) offsetVx += 115;

      const targetVx = this.baseSpeed + offsetVx;
      this.vx += (targetVx - this.vx) * Math.min(1, dt * 7.5);

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Keep pilot inside visible corridor
      const minX = cameraX + 85;
      const maxX = cameraX + Math.min(worldWidth * 0.62, 680);
      if (this.x < minX) {
        this.x = minX;
        if (this.vx < this.baseSpeed) this.vx = this.baseSpeed;
      } else if (this.x > maxX) {
        this.x = maxX;
        if (this.vx > this.baseSpeed) this.vx = this.baseSpeed;
      }

      const minY = JR.WORLD.CEILING_Y + 28;
      const maxY = JR.WORLD.FLOOR_Y - 28;
      if (this.y < minY) {
        this.y = minY;
        this.vy = Math.max(0, this.vy * 0.2);
      } else if (this.y > maxY) {
        this.y = maxY;
        this.vy = Math.min(0, this.vy * 0.2);
      }

      const targetTilt = Math.max(
        -0.42,
        Math.min(0.42, this.vy * 0.00075 + (input.right ? 0.1 : input.left ? -0.1 : 0))
      );
      this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 11);

      const targetPower = canSpaceThrust ? 1.0 : input.up ? 0.68 : input.right ? 0.48 : 0.22;
      this.thrustPower += (targetPower - this.thrustPower) * Math.min(1, dt * 14);

      if (particles && (canSpaceThrust || input.up || input.right || Math.random() < 0.45)) {
        const nozzleX = this.x - Math.cos(this.tilt) * 20;
        const nozzleY = this.y + 8 - Math.sin(this.tilt) * 14;
        particles.spawnExhaust(nozzleX, nozzleY, this.vx * 0.25, this.vy * 0.25 + 60, canSpaceThrust);
      }
    }

    updateDemo(dt, particles) {
      this.animTime += dt;
      this.vx = 300;
      this.x += this.vx * dt;
      this.y = JR.WORLD.HEIGHT * 0.48 + Math.sin(this.animTime * 1.9) * 58;
      this.vy = Math.cos(this.animTime * 1.9) * 95;
      this.tilt = this.vy * 0.0008;
      this.thrustPower = 0.58 + Math.sin(this.animTime * 5) * 0.15;
      this.isThrusting = true;
      if (particles) {
        particles.spawnExhaust(this.x - 20, this.y + 8, 70, 50, false);
      }
    }

    takeDamage() {
      if (this.invulnTimer > 0) return false;
      this.shield = Math.max(0, this.shield - 1);
      this.invulnTimer = 1.35;
      this.vy = -170;
      return true;
    }

    render(ctx, cameraX) {
      const sx = this.x - cameraX;
      const sy = this.y;
      const t = this.animTime;
      const hoverBob = Math.sin(t * 7.5) * (this.isClimbing ? 1.2 : 2.8);

      ctx.save();
      if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 0) {
        ctx.globalAlpha = 0.42;
      }

      ctx.translate(sx, sy + hoverBob);
      ctx.rotate(this.tilt);

      if (this.invulnTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#00F0FF';
        ctx.lineWidth = 2.5;
        ctx.globalAlpha *= 0.65;
        ctx.shadowColor = '#00F0FF';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(0, 0, 35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 1. Animated Exhaust Flames
      const flicker = 0.85 + Math.sin(t * 48) * 0.15 + Math.cos(t * 31) * 0.08;
      const flameLen = (18 + this.thrustPower * 36) * flicker;
      const flameSpread = 6 + this.thrustPower * 6;

      ctx.save();
      ctx.translate(-17, 9);
      ctx.rotate(0.42);

      const outerGrad = ctx.createLinearGradient(0, 0, -flameLen, flameLen * 0.7);
      outerGrad.addColorStop(0, '#00F0FF');
      outerGrad.addColorStop(0.45, '#FF6B00');
      outerGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = outerGrad;
      ctx.shadowColor = this.isThrusting ? '#00F0FF' : '#FF6B00';
      ctx.shadowBlur = this.isThrusting ? 18 : 10;
      ctx.beginPath();
      ctx.moveTo(0, -flameSpread);
      ctx.lineTo(-flameLen * 1.15, flameLen * 0.35);
      ctx.lineTo(0, flameSpread);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -flameSpread * 0.45);
      ctx.lineTo(-flameLen * 0.58, flameLen * 0.16);
      ctx.lineTo(0, flameSpread * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 2. Back Leg & Boot
      const legSwing = Math.sin(t * 8) * (this.isClimbing ? 1.5 : 4);
      ctx.save();
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, 11);
      ctx.lineTo(-12, 22 + legSwing * 0.3);
      ctx.lineTo(-18, 28 + legSwing * 0.4);
      ctx.stroke();

      ctx.fillStyle = '#FF6B00';
      ctx.fillRect(-23, 25 + legSwing * 0.4, 9, 4);
      ctx.restore();

      // 3. Visible Jetpack with Live Fuel Gauge
      ctx.save();
      ctx.fillStyle = '#172042';
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#A855F7';
      ctx.shadowBlur = 8;
      this._roundRect(ctx, -23, -10, 14, 24, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.fillRect(-21, 12, 10, 6);

      const fuelRatio = Math.max(0, Math.min(1, this.fuel / this.maxFuel));
      ctx.fillStyle = fuelRatio > 0.25 ? '#00F0FF' : '#FF3366';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 6;
      ctx.fillRect(-19, -5 + (14 * (1 - fuelRatio)), 4, 14 * fuelRatio);
      ctx.restore();

      // 4. Racing Suit Torso & Chest Core
      ctx.save();
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 2;
      this._roundRect(ctx, -9, -11, 20, 25, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#00F0FF';
      ctx.shadowColor = '#00F0FF';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(4, -1, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#312E81';
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(-1, -7, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 5. Front Leg & Racing Boot
      ctx.save();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2, 12);
      ctx.lineTo(5, 22 - legSwing * 0.25);
      ctx.lineTo(-2, 29 - legSwing * 0.35);
      ctx.stroke();

      ctx.fillStyle = '#00F0FF';
      ctx.fillRect(-7, 26 - legSwing * 0.35, 10, 4.5);
      ctx.restore();

      // 6. Aerodynamic Helmet & Neon Visor
      ctx.save();
      ctx.translate(4, -20);
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(0, 240, 255, 0.45)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#A855F7';
      ctx.beginPath();
      ctx.moveTo(-11, -6);
      ctx.lineTo(-2, -15);
      ctx.lineTo(6, -11);
      ctx.closePath();
      ctx.fill();

      const visorGrad = ctx.createLinearGradient(-2, -5, 13, 5);
      visorGrad.addColorStop(0, '#00F0FF');
      visorGrad.addColorStop(0.6, '#0EA5E9');
      visorGrad.addColorStop(1, '#FF6B00');
      ctx.fillStyle = visorGrad;
      ctx.beginPath();
      ctx.moveTo(-1, -5);
      ctx.quadraticCurveTo(12, -5, 12, 1);
      ctx.quadraticCurveTo(11, 6, 0, 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.ellipse(5, -2, 3.5, 1.3, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 7. Forward Arm & Gauntlet
      ctx.save();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2, -5);
      ctx.lineTo(13, 1);
      ctx.lineTo(18, -2);
      ctx.stroke();

      ctx.fillStyle = '#FF6B00';
      ctx.beginPath();
      ctx.arc(19, -2, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  }

  JR.Player = Player;
})(window.JetpackRace);
