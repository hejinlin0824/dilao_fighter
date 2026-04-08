export class Renderer {
    constructor(ctx) {
        this.ctx = ctx;
        this.damageNumbers = [];
        this.shakeTimer = 0;
        this.shakeIntensity = 0;
        this.shakeOffsetX = 0;
        this.shakeOffsetY = 0;
    }
    beginFrame() {
        if (this.shakeTimer > 0) {
            this.shakeTimer -= 16;
            this.shakeOffsetX = (Math.random() - 0.5) * this.shakeIntensity * 2;
            this.shakeOffsetY = (Math.random() - 0.5) * this.shakeIntensity * 2;
        } else { this.shakeOffsetX = 0; this.shakeOffsetY = 0; }
        this.ctx.save();
        this.ctx.translate(this.shakeOffsetX, this.shakeOffsetY);
    }
    endFrame(ctx) {
        this.ctx.restore();
        var dt = 16, dtSec = 0.016;
        ctx.font = 'bold 14px "Courier New",monospace';
        ctx.textAlign = 'center';
        for (var i = this.damageNumbers.length - 1; i >= 0; i--) {
            var dn = this.damageNumbers[i];
            dn.timer += dt; dn.y += dn.vy * dtSec;
            if (dn.timer >= dn.duration) { this.damageNumbers.splice(i, 1); continue; }
            ctx.globalAlpha = 1 - dn.timer / dn.duration;
            ctx.fillStyle = dn.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
            ctx.strokeText(dn.text, dn.x, dn.y); ctx.fillText(dn.text, dn.x, dn.y);
        }
        ctx.globalAlpha = 1.0;
    }
    renderPlayer(ctx, player) {
        var sprite = player.getCurrentSprite();
        if (!sprite) return;
        if (player.invincible && Math.floor(player.invincibleTimer / 80) % 2 === 0) ctx.globalAlpha = 0.4;
        ctx.drawImage(sprite, player.x - 6, player.y - 6, player.w + 12, player.h + 12);
        ctx.globalAlpha = 1.0;
    }
    renderEnemies(ctx, enemies, ts) {
        for (var i = 0; i < enemies.length; i++) {
            var e = enemies[i], sprite = e.getCurrentSprite();
            if (!sprite) continue;
            if (e.dead) { var a = 1 - (e.deathTimer / 300); ctx.globalAlpha = Math.max(0, a); if (a <= 0) { ctx.globalAlpha = 1; continue; } }
            ctx.drawImage(sprite, e.x, e.y, ts, ts);
            if (e.hurtTimer > 0 && !e.dead) { ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff'; ctx.fillRect(e.x, e.y, ts, ts); }
            ctx.globalAlpha = 1.0;
            if (e.hp < e.maxHp && !e.dead) {
                var r = e.hp / e.maxHp;
                ctx.fillStyle = '#333'; ctx.fillRect(e.x, e.y - 8, ts, 4);
                ctx.fillStyle = r > 0.3 ? '#e74c3c' : '#c0392b'; ctx.fillRect(e.x, e.y - 8, ts * r, 4);
            }
        }
    }
    addDamageNumber(x, y, damage, color) { this.damageNumbers.push({ x: x, y: y, text: String(damage), color: color || '#ff4444', timer: 0, duration: 800, vy: -60 }); }
    shakeScreen(intensity, duration) { this.shakeIntensity = intensity; this.shakeTimer = duration; }
}