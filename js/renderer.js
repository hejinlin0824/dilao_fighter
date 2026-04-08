/**
 * 渲染模块
 * 负责所有 Canvas 绘制：瓦片、装饰、传送门、掉落物、NPC、HUD 等
 */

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

    /**
     * 渲染瓦片地图
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} tileSprites - 精灵表对象
     * @param {Object} map - { tiles, width, height }
     * @param {Object} camera - 相机实例
     * @param {HTMLCanvasElement} canvas - 画布
     * @param {number} ts - 瓦片像素尺寸
     */
    renderTiles(ctx, tileSprites, map, camera, canvas, ts) {
        if (!tileSprites) return;
        var sx = Math.max(0, Math.floor(camera.x / ts)), sy = Math.max(0, Math.floor(camera.y / ts));
        var ex = Math.min(map.width, Math.ceil((camera.x + canvas.width / camera.scale) / ts) + 1);
        var ey = Math.min(map.height, Math.ceil((camera.y + canvas.height / camera.scale) / ts) + 1);
        for (var r = sy; r < ey; r++) {
            for (var c = sx; c < ex; c++) {
                var tile = map.tiles[r][c]; if (tile === 0) continue;
                var sp = null;
                if (tile === 1) sp = tileSprites[(c + r) % 2 === 0 ? 'floor1' : 'floor2'];
                else if (tile === 2) sp = tileSprites.wall;
                else if (tile === 3) sp = tileSprites.stairs;
                if (sp) ctx.drawImage(sp, c * ts, r * ts, ts, ts);
            }
        }
    }

    /**
     * 渲染大厅装饰（喷泉、柱子、标牌）
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} hallData - HALL 常量数据（含 fountainCenter, decoPillars）
     * @param {number} ts - 瓦片像素尺寸
     */
    renderHallDecor(ctx, hallData, ts) {
        var fx = hallData.fountainCenter.col * ts, fy = hallData.fountainCenter.row * ts;
        ctx.fillStyle = '#5c5c7a'; ctx.fillRect(fx - ts * 0.7, fy - ts * 0.7, ts * 1.4, ts * 1.4);
        ctx.fillStyle = '#7a7a9a'; ctx.fillRect(fx - ts * 0.5, fy - ts * 0.5, ts, ts);
        ctx.fillStyle = '#3498db'; ctx.globalAlpha = 0.6 + 0.2 * Math.sin(Date.now() / 400); ctx.fillRect(fx - ts * 0.35, fy - ts * 0.35, ts * 0.7, ts * 0.7); ctx.globalAlpha = 1;
        ctx.fillStyle = '#aaa'; ctx.font = '9px "Courier New",monospace'; ctx.textAlign = 'center'; ctx.fillText('喷泉', fx, fy + ts * 0.9);
        var pc = '#7a7a9a', ps = '#5c5c7a';
        hallData.decoPillars.forEach(function(p) { var px = p[0] * ts, py = p[1] * ts; ctx.fillStyle = ps; ctx.fillRect(px + 4, py + 4, ts - 8, ts - 8); ctx.fillStyle = pc; ctx.fillRect(px + 8, py + 2, ts - 16, 6); ctx.fillRect(px + 8, py + ts - 8, ts - 16, 6); });
        ctx.fillStyle = '#f1c40f'; ctx.font = 'bold 10px "Courier New",monospace'; ctx.textAlign = 'center';
        ctx.fillText('[武器商店]', 7.5 * ts, 2.3 * ts - 4); ctx.fillText('[药店]', 31.5 * ts, 2.3 * ts - 4);
        ctx.fillText('[冒险公会]', 33 * ts, 18.3 * ts - 4); ctx.fillText('[野区入口]', 19.5 * ts, 22.3 * ts - 4);
    }

    /**
     * 渲染传送门
     */
    renderPortal(ctx, portalPos, ts) {
        var x = portalPos.x, y = portalPos.y, t = Date.now() / 400;
        ctx.save();
        ctx.globalAlpha = 0.3 + 0.15 * Math.sin(t); ctx.fillStyle = '#8e44ad'; ctx.beginPath(); ctx.arc(x + ts / 2, y + ts / 2, ts * 0.6, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.6 + 0.2 * Math.sin(t * 1.5); ctx.fillStyle = '#9b59b6'; ctx.beginPath(); ctx.arc(x + ts / 2, y + ts / 2, ts * 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.8 + 0.2 * Math.sin(t * 2); ctx.fillStyle = '#d4a0ff'; ctx.beginPath(); ctx.arc(x + ts / 2, y + ts / 2, ts * 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    /**
     * 渲染地面掉落物
     * @param {CanvasRenderingContext2D} ctx
     * @param {Array} drops - 掉落物列表
     * @param {Object} ITEMS - 物品数据表
     * @param {Object} ITEM_TYPE - 物品类型枚举
     * @param {number} ts - 瓦片像素尺寸
     */
    renderDrops(ctx, drops, ITEMS, ITEM_TYPE, ts) {
        for (var i = 0; i < drops.length; i++) {
            var d = drops[i], item = ITEMS[d.itemId];
            ctx.save();
            ctx.globalAlpha = 0.8 + 0.2 * Math.sin(Date.now() / 300 + i);
            ctx.fillStyle = (item && item.type === ITEM_TYPE.MATERIAL) ? '#e67e22' : '#2ecc71';
            ctx.fillRect(d.x + ts / 2 - 6, d.y + ts / 2 - 6, 12, 12);
            ctx.restore();
        }
    }

    /**
     * 渲染 NPC（像素小人 + 名字 + 感叹号）
     */
    renderNPCs(ctx, npcs, ts) {
        for (var i = 0; i < npcs.length; i++) {
            var n = npcs[i], px = n.x, py = n.y;
            var c;
            if (n.def.id === 'blacksmith') c = { head: '#f5c6a0', hair: '#5a3825', body: '#c0392b', belt: '#8b4513', legs: '#2c3e50', boots: '#5a3825' };
            else if (n.def.id === 'pharmacist') c = { head: '#f5c6a0', hair: '#27ae60', body: '#2980b9', belt: '#f39c12', legs: '#2c3e50', boots: '#5a3825' };
            else c = { head: '#f5c6a0', hair: '#ecf0f1', body: '#8e44ad', belt: '#f1c40f', legs: '#2c3e50', boots: '#5a3825' };
            ctx.fillStyle = c.head; ctx.fillRect(px + 14, py + 2, 20, 14);
            ctx.fillStyle = c.hair; ctx.fillRect(px + 14, py, 20, 6);
            if (n.def.id === 'pharmacist') { ctx.fillRect(px + 12, py + 2, 4, 10); ctx.fillRect(px + 32, py + 2, 4, 10); }
            if (n.def.id === 'quest_giver') { ctx.fillRect(px + 14, py, 4, 3); ctx.fillRect(px + 22, py, 4, 3); ctx.fillRect(px + 30, py, 4, 3); }
            ctx.fillStyle = '#000'; ctx.fillRect(px + 18, py + 7, 3, 3); ctx.fillRect(px + 27, py + 7, 3, 3);
            ctx.fillStyle = c.body; ctx.fillRect(px + 10, py + 16, 28, 18);
            ctx.fillStyle = c.belt; ctx.fillRect(px + 10, py + 30, 28, 4);
            ctx.fillStyle = c.legs; ctx.fillRect(px + 12, py + 34, 10, 8); ctx.fillRect(px + 26, py + 34, 10, 8);
            ctx.fillStyle = c.boots; ctx.fillRect(px + 12, py + 40, 10, 6); ctx.fillRect(px + 26, py + 40, 10, 6);
            if (n.def.id === 'blacksmith') { ctx.fillStyle = '#95a5a6'; ctx.fillRect(px + 38, py + 10, 4, 20); ctx.fillStyle = '#7f8c8d'; ctx.fillRect(px + 34, py + 8, 12, 6); }
            ctx.fillStyle = '#fff'; ctx.font = 'bold 10px "Courier New",monospace'; ctx.textAlign = 'center'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
            ctx.strokeText(n.def.name, px + ts / 2, py - 4); ctx.fillText(n.def.name, px + ts / 2, py - 4);
            ctx.fillStyle = '#f1c40f'; ctx.font = 'bold 16px "Courier New",monospace'; ctx.fillText('!', px + ts / 2, py - 16);
        }
    }

    /**
     * 渲染 HUD（血条、蓝条、等级、金币、楼层、消息等）
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} w - 画布宽度
     * @param {number} h - 画布高度
     * @param {Object} data - { player, state, floor, gold, messages, fps }
     */
    renderHUD(ctx, w, h, data) {
        var p = data.player;
        if (!p) return;
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(8, 8, 160, 40);
        ctx.fillStyle = '#e74c3c'; ctx.fillRect(12, 12, 150 * Math.max(0, p.hp / p.maxHp), 8);
        ctx.fillStyle = '#3498db'; ctx.fillRect(12, 24, 150 * Math.max(0, p.mp / p.maxMp), 8);
        ctx.fillStyle = '#fff'; ctx.font = '10px "Courier New",monospace'; ctx.textAlign = 'left';
        ctx.fillText('HP ' + p.hp + '/' + p.maxHp, 14, 20); ctx.fillText('MP ' + p.mp + '/' + p.maxMp, 14, 32);
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(8, 52, 130, 18); ctx.fillStyle = '#f1c40f'; ctx.fillText('Lv.' + p.level + ' EXP:' + p.exp + '/' + p.expToNext, 12, 64);
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(8, 74, 80, 18); ctx.fillStyle = '#f1c40f'; ctx.fillText('G ' + data.gold, 12, 86);
        if (data.state === 2) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(w - 90, 8, 82, 18); ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.fillText('B' + data.floor + 'F', w - 14, 20); }
        if (data.state === 1) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(w / 2 - 50, 8, 100, 18); ctx.fillStyle = '#f1c40f'; ctx.textAlign = 'center'; ctx.fillText('冒险者大厅', w / 2, 20); }
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(8, h - 24, 260, 18); ctx.fillStyle = '#888'; ctx.font = '9px "Courier New",monospace'; ctx.textAlign = 'left'; ctx.fillText('WASD移动 J攻击 I背包 Q任务 E交互', 12, h - 12);
        ctx.fillStyle = '#555'; ctx.textAlign = 'right'; ctx.fillText('FPS:' + data.fps, w - 8, h - 12); ctx.textAlign = 'left';
        for (var i = 0; i < Math.min(5, data.messages.length); i++) { var age = (Date.now() - data.messages[i].time) / 1000; if (age > 8) continue; ctx.globalAlpha = Math.max(0, 1 - age / 8); ctx.fillStyle = '#ddd'; ctx.font = '11px "Courier New",monospace'; ctx.fillText(data.messages[i].text, w / 2 - 100, h - 50 - i * 16); }
        ctx.globalAlpha = 1;
    }

    /**
     * 渲染交互提示文字
     */
    renderHint(ctx, hint, ts) {
        ctx.save();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px "Courier New",monospace'; ctx.textAlign = 'center';
        ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
        ctx.strokeText(hint.text, hint.x + ts / 2, hint.y);
        ctx.fillText(hint.text, hint.x + ts / 2, hint.y);
        ctx.restore();
    }

    addDamageNumber(x, y, damage, color) { this.damageNumbers.push({ x: x, y: y, text: String(damage), color: color || '#ff4444', timer: 0, duration: 800, vy: -60 }); }
    shakeScreen(intensity, duration) { this.shakeIntensity = intensity; this.shakeTimer = duration; }
}