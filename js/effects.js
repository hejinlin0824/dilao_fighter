/**
 * 特效模块 - 攻击斩击动画、拾取特效等
 */

export class SlashEffect {
    constructor(x, y, direction, tileSize) {
        this.x = x;
        this.y = y;
        this.direction = direction;
        this.tileSize = tileSize || 48;
        this.timer = 0;
        this.duration = 250;
        this.done = false;
        this.arcStart = this._arcStart();
        this.arcEnd = this._arcEnd();
    }
    _arcStart() {
        var d = this.direction;
        if (d === 'right') return -Math.PI / 3;
        if (d === 'left') return Math.PI - Math.PI / 3;
        if (d === 'down') return Math.PI / 6;
        return -Math.PI - Math.PI / 6;
    }
    _arcEnd() {
        var d = this.direction;
        if (d === 'right') return Math.PI / 3;
        if (d === 'left') return Math.PI + Math.PI / 3;
        if (d === 'down') return Math.PI * 5 / 6;
        return -Math.PI * 5 / 6;
    }
    update(dt) {
        this.timer += dt;
        if (this.timer >= this.duration) this.done = true;
    }
    render(ctx) {
        if (this.done) return;
        var p = this.timer / this.duration;
        var alpha = 1 - p;
        var r = this.tileSize * 0.8 + p * this.tileSize * 0.4;
        var end = this.arcStart + (this.arcEnd - this.arcStart) * Math.min(p * 3, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 4 - p * 2;
        ctx.lineCap = 'round';
        ctx.shadowColor = '#fff';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(this.x, this.y, r, this.arcStart, end);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,200,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x, this.y, r - 4, this.arcStart, end);
        ctx.stroke();
        ctx.restore();
    }
}

export class PickUpEffect {
    constructor(x, y, text, color) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color || '#f1c40f';
        this.timer = 0;
        this.duration = 600;
        this.done = false;
    }
    update(dt) {
        this.timer += dt;
        if (this.timer >= this.duration) this.done = true;
    }
    render(ctx) {
        if (this.done) return;
        var p = this.timer / this.duration;
        ctx.save();
        ctx.globalAlpha = 1 - p;
        ctx.font = 'bold 13px "Courier New",monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.strokeText(this.text, this.x, this.y - 40 * p);
        ctx.fillText(this.text, this.x, this.y - 40 * p);
        ctx.restore();
    }
}