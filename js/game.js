import { GameMap } from './map.js';
import { Player } from './player.js';
import { EnemyManager } from './enemy.js';
import { Renderer } from './renderer.js';
import { Camera } from './camera.js';
import { InputManager } from './input.js';
import { createPlayerSprites, createTileSprites, SpriteAnimator } from './sprite.js';
import { SlashEffect, PickUpEffect } from './effects.js';
import { Collider } from './collider.js';
import { UIManager } from './ui.js';
import { FPSCounter, randInt, distance } from './utils.js';
import { ITEMS, ITEM_TYPE, DROP_TABLE, GOLD_DROP, NPC_DEFS, SHOPS, QUEST_TEMPLATES } from './data.js';

var STATE = { MENU: 0, HALL: 1, WILD: 2, PAUSED: 3, GAMEOVER: 4, CUSTOMIZE: 5 };

var HALL = (function() {
    var W = 40, H = 25, t = [];
    for (var y = 0; y < H; y++) { var row = []; for (var x = 0; x < W; x++) row.push(2); t.push(row); }
    for (var y2 = 2; y2 < 22; y2++) for (var x2 = 2; x2 < 38; x2++) t[y2][x2] = 1;
    var pillars = [[3,3],[3,4],[4,3],[4,4],[36,3],[36,4],[37,3],[37,4],[3,20],[3,21],[4,20],[4,21],[36,20],[36,21],[37,20],[37,21]];
    pillars.forEach(function(p) { t[p[1]][p[0]] = 2; });
    for (var x3 = 2; x3 < 14; x3++) t[2][x3] = 2; t[2][7] = 1; t[2][8] = 1;
    for (var x4 = 2; x4 < 14; x4++) t[6][x4] = 2; t[6][7] = 1; t[6][8] = 1;
    for (var x5 = 26; x5 < 38; x5++) t[2][x5] = 2; t[2][31] = 1; t[2][32] = 1;
    for (var x6 = 26; x6 < 38; x6++) t[6][x6] = 2; t[6][31] = 1; t[6][32] = 1;
    for (var x7 = 28; x7 < 38; x7++) t[18][x7] = 2; t[18][32] = 1; t[18][33] = 1;
    for (var x8 = 28; x8 < 38; x8++) t[22][x8] = 2; t[22][32] = 1; t[22][33] = 1;
    t[11][19] = 2; t[11][20] = 2; t[12][19] = 2; t[12][20] = 2;
    t[10][19] = 2; t[10][20] = 2; t[13][19] = 2; t[13][20] = 2;
    for (var x9 = 17; x9 < 23; x9++) t[22][x9] = 2; t[22][19] = 1; t[22][20] = 1;
    t[23][19] = 3; t[23][20] = 3;
    for (var y3 = 7; y3 < 18; y3++) { t[y3][1] = 2; t[y3][38] = 2; }
    for (var x10 = 14; x10 < 27; x10++) { t[7][x10] = 2; } t[7][19] = 1; t[7][20] = 1;
    return { width: W, height: H, tiles: t, spawn: { col: 20, row: 16 },
        npcs: [{ id: 'blacksmith', col: 7, row: 4 }, { id: 'pharmacist', col: 31, row: 4 }, { id: 'quest_giver', col: 33, row: 20 }],
        portal: { col: 19, row: 23 }, decoPillars: pillars, fountainCenter: { col: 19.5, row: 11.5 } };
})();

export class Game {
    constructor(canvas) {
        this.canvas = canvas; this.ctx = canvas.getContext('2d');
        this.state = STATE.MENU; this.input = new InputManager();
        this.camera = new Camera(canvas.width, canvas.height, HALL.width * 48, HALL.height * 48);
        this.renderer = new Renderer(this.ctx); this.fps = new FPSCounter();
        this.tileSprites = null; this.playerSprites = null; this.player = null; this.enemyMgr = null;
        this.map = null; this.effects = []; this.drops = []; this.floor = 1; this.tileSize = 48;
        this.npcs = []; this.portalPos = null; this.inventory = []; this.equippedWeapon = null;
        this.gold = 0; this.quests = []; this.activeQuestId = null;
        this.killCount = { slime: 0, skeleton: 0 };
        this.customize = { hairStyle: 'default', hairColor: '#5a3825', skinColor: '#f5c6a0', shirtColor: '#3498db' };
        this.openPanel = null; this.shopData = null; this.interactHint = null; this.messages = [];
        this.stairsPos = null; this.collider = null; this.ui = null;
    }

    initUI() {
        this.ui = new UIManager(this);
        this.ui.initUI();
    }

    _startGame() {
        this.ui.hideScreen('customize-screen'); this.ui.hideScreen('start-screen'); this.ui.hideScreen('gameover-screen');
        this.tileSprites = createTileSprites(); this.playerSprites = createPlayerSprites(this.customize);
        this.player = new Player(0, 0, this.tileSize);
        this.player.animator = new SpriteAnimator(this.playerSprites, 150);
        this.gold = 0; this.inventory = []; this.equippedWeapon = null;
        this.quests = []; this.activeQuestId = null;
        this.killCount = { slime: 0, skeleton: 0 }; this.messages = [];
        this.ui.closeAllPanels(); this._setupHall(); this.state = STATE.HALL;
    }

    _setupHall() {
        this.map = { tiles: HALL.tiles, width: HALL.width, height: HALL.height, tileSize: this.tileSize,
            isSolid: function(col, row) { if (col < 0 || col >= this.width || row < 0 || row >= this.height) return true; var t = this.tiles[row][col]; return t === 0 || t === 2; }
        };
        this.collider = new Collider(this.map);
        var sp = HALL.spawn; this.player.x = sp.col * this.tileSize; this.player.y = sp.row * this.tileSize; this.player.direction = 'down';
        this.enemyMgr = null; this.effects = []; this.drops = []; this.floor = 1; this.npcs = []; this.stairsPos = null;
        var self = this;
        HALL.npcs.forEach(function(nd) { var def = NPC_DEFS[nd.id]; if (def) self.npcs.push({ x: nd.col * self.tileSize, y: nd.row * self.tileSize, def: def }); });
        this.portalPos = { x: HALL.portal.col * this.tileSize, y: HALL.portal.row * this.tileSize };
        this.camera.setMapSize(HALL.width * this.tileSize, HALL.height * this.tileSize);
        this._addMsg('欢迎来到冒险者大厅！');
    }

    _enterWild() { this.state = STATE.WILD; this.floor = 1; this.npcs = []; this.portalPos = null; this.ui.closeAllPanels(); this._generateWildFloor(); this._addMsg('进入野区 B1F'); }

    _generateWildFloor() {
        var gen = new GameMap(50, 40, this.tileSize); gen.generate(this.floor);
        this.map = { tiles: gen.tiles, width: gen.width, height: gen.height, rooms: gen.rooms, tileSize: this.tileSize,
            isSolid: function(col, row) { if (col < 0 || col >= this.width || row < 0 || row >= this.height) return true; var t = this.tiles[row][col]; return t === 0 || t === 2; }
        };
        this.collider = new Collider(this.map);
        var sp = gen.rooms[0]; this.player.x = sp.cx * this.tileSize; this.player.y = sp.cy * this.tileSize;
        var last = gen.rooms[gen.rooms.length - 1]; this.stairsPos = { x: last.cx * this.tileSize, y: last.cy * this.tileSize };
        this.enemyMgr = new EnemyManager(); this.enemyMgr.populate(this.map, this.floor);
        this.effects = []; this.drops = []; this.camera.setMapSize(gen.width * this.tileSize, gen.height * this.tileSize);
    }

    _returnToHall() { this.ui.hideScreen('gameover-screen'); this.ui.closeAllPanels(); if (this.player) { this.player.hp = this.player.maxHp; this.player.mp = this.player.maxMp; } this._setupHall(); this.state = STATE.HALL; }

    _addMsg(text) { this.messages.unshift({ text: text, time: Date.now() }); if (this.messages.length > 50) this.messages.pop(); }

    resize() { this.canvas.width = this.canvas.parentElement.clientWidth; this.canvas.height = this.canvas.parentElement.clientHeight; this.camera.setViewSize(this.canvas.width, this.canvas.height); }

    start() {
        var self = this; var lastTime = 0;
        function loop(time) { var dt = lastTime ? time - lastTime : 16; if (dt > 100) dt = 16; lastTime = time; self.update(dt); self.render(); self.input.update(); requestAnimationFrame(loop); }
        requestAnimationFrame(loop);
    }

    update(dt) {
        this.fps.tick();
        if (this.state === STATE.CUSTOMIZE) { this.ui.bindCustomizeOptions(); return; }
        if (this.state !== STATE.HALL && this.state !== STATE.WILD) return;
        if (this.openPanel) { this._updatePanelInput(); return; }
        if (this.input.isPressed('i')) { this.openPanel = 'inventory'; this.ui.buildInventoryUI(); return; }
        if (this.input.isPressed('q')) { this.openPanel = 'quest'; this.ui.buildQuestUI(); return; }
        this._updatePlayer(dt); this._updateEffects(dt);
        if (this.state === STATE.HALL) this._updateHallInteraction();
        else if (this.state === STATE.WILD) this._updateWild(dt);
    }

    _updatePlayer(dt) {
        var dir = this.input.getDirection(); var moving = dir.x !== 0 || dir.y !== 0;
        if (moving) {
            if (Math.abs(dir.x) >= Math.abs(dir.y)) this.player.setDirection(dir.x > 0 ? 'right' : 'left');
            else this.player.setDirection(dir.y > 0 ? 'down' : 'up');
            var speed = this.player.speed * dt / 1000;
            var result = this.collider.moveAndCollide(this.player, dir.x * speed, dir.y * speed);
            this.player.x = result.x; this.player.y = result.y;
        }
        if (this.input.isPressed('j')) this._playerAttack();
        this.player.update(dt, moving);
    }

    _playerAttack() { if (this.player.isAttacking()) return; this.player.startAttack(); var cx = this.player.x + this.tileSize / 2, cy = this.player.y + this.tileSize / 2; this.effects.push(new SlashEffect(cx, cy, this.player.direction, this.tileSize)); }

    _updateWild(dt) {
        if (!this.enemyMgr) return;
        this.enemyMgr.update(dt, this.player, this.map);
        if (this.player.hp <= 0) { this.state = STATE.GAMEOVER; this.ui.closeAllPanels(); this.ui.showScreen('gameover-screen'); return; }
        if (this.player.attackTimer > 0 && this.player.attackTimer > this.player.attackDuration - 150) {
            var cx = this.player.x + this.tileSize / 2, cy = this.player.y + this.tileSize / 2, range = this.tileSize * 1.0, hitAny = false;
            for (var i = this.enemyMgr.enemies.length - 1; i >= 0; i--) {
                var e = this.enemyMgr.enemies[i]; if (e.dead) continue;
                var ex = e.x + this.tileSize / 2, ey = e.y + this.tileSize / 2;
                if (distance(cx, cy, ex, ey) > range || !this._inDir(cx, cy, ex, ey) || hitAny) continue;
                hitAny = true; var wAtk = 0; if (this.equippedWeapon && ITEMS[this.equippedWeapon]) wAtk = ITEMS[this.equippedWeapon].attack || 0;
                var dmg = Math.max(1, this.player.attack + wAtk - e.defense); e.takeDamage(dmg);
                this.renderer.addDamageNumber(ex, ey, dmg, '#fff'); this.renderer.shakeScreen(3, 150); if (e.dead) this._onKill(e);
            }
        }
        if (this.stairsPos && Math.abs(this.player.x - this.stairsPos.x) < this.tileSize && Math.abs(this.player.y - this.stairsPos.y) < this.tileSize) {
            this.floor++; this._generateWildFloor(); this.player.hp = this.player.maxHp; this.player.mp = this.player.maxMp; this._addMsg('进入 B' + this.floor + 'F');
        }
        this._updateDrops();
    }

    _inDir(cx, cy, ex, ey) { var d = this.player.direction, dx = ex - cx, dy = ey - cy; if (d === 'right') return dx > 0 && Math.abs(dx) >= Math.abs(dy); if (d === 'left') return dx < 0 && Math.abs(dx) >= Math.abs(dy); if (d === 'down') return dy > 0 && Math.abs(dy) >= Math.abs(dx); if (d === 'up') return dy < 0 && Math.abs(dy) >= Math.abs(dx); return true; }

    _onKill(e) {
        var type = e.type || 'slime'; this.killCount[type] = (this.killCount[type] || 0) + 1;
        var gd = GOLD_DROP[type]; if (gd) { var g = randInt(gd[0], gd[1]); this.gold += g; this.effects.push(new PickUpEffect(e.x + 24, e.y, '+' + g + 'G', '#f1c40f')); }
        var dt2 = DROP_TABLE[type]; if (dt2) { var self = this; dt2.forEach(function(d) { if (Math.random() < d.chance) self.drops.push({ x: e.x, y: e.y, itemId: d.itemId, count: randInt(d.count[0], d.count[1]) }); }); }
        this.player.gainExp(e.exp || 5); this._updateQuestKill(type);
    }

    _updateDrops() { for (var i = this.drops.length - 1; i >= 0; i--) { var d = this.drops[i]; if (Math.abs(this.player.x - d.x) < this.tileSize && Math.abs(this.player.y - d.y) < this.tileSize) { this._addItem(d.itemId, d.count); var item = ITEMS[d.itemId]; if (item) this.effects.push(new PickUpEffect(d.x + 24, d.y, item.name + 'x' + d.count, '#2ecc71')); this._updateQuestCollect(d.itemId); this.drops.splice(i, 1); } } }

    _addItem(id, n) { for (var i = 0; i < this.inventory.length; i++) { if (this.inventory[i].itemId === id) { this.inventory[i].count += n; return; } } this.inventory.push({ itemId: id, count: n }); }
    _removeItem(id, n) { for (var i = 0; i < this.inventory.length; i++) { if (this.inventory[i].itemId === id) { this.inventory[i].count -= n; if (this.inventory[i].count <= 0) this.inventory.splice(i, 1); return true; } } return false; }
    _countItem(id) { for (var i = 0; i < this.inventory.length; i++) { if (this.inventory[i].itemId === id) return this.inventory[i].count; } return 0; }

    _updateHallInteraction() {
        this.interactHint = null;
        for (var i = 0; i < this.npcs.length; i++) { var n = this.npcs[i]; if (distance(this.player.x, this.player.y, n.x, n.y) < this.tileSize * 1.5) { this.interactHint = { text: '[E] ' + n.def.name, x: n.x, y: n.y - 20 }; if (this.input.isPressed('e')) { this._interactNPC(n); return; } } }
        if (this.portalPos && distance(this.player.x, this.player.y, this.portalPos.x, this.portalPos.y) < this.tileSize * 1.2) { this.interactHint = { text: '[E] 进入野区', x: this.portalPos.x, y: this.portalPos.y - 20 }; if (this.input.isPressed('e')) { this._enterWild(); return; } }
    }

    _interactNPC(npc) { if (npc.def.type === 'shop') { this.shopData = SHOPS[npc.def.shopId]; this.openPanel = 'shop'; this.ui.buildShopUI(); } else if (npc.def.type === 'quest') { this.openPanel = 'quest'; this.ui.buildQuestUI(); } }
    _updatePanelInput() { if (this.input.isPressed('escape') || this.input.isPressed('i') || this.input.isPressed('q') || this.input.isPressed('e')) { this.ui.closeAllPanels(); } }
    _updateEffects(dt) { for (var i = this.effects.length - 1; i >= 0; i--) { this.effects[i].update(dt); if (this.effects[i].done) this.effects.splice(i, 1); } }

    _updateQuestKill(type) { if (!this.activeQuestId) return; var q = this._findQ(this.activeQuestId); if (!q || q.completed || q.claimed || q.type !== 'kill' || q.target !== type) return; q.progress++; if (q.progress >= q.targetCount) { q.completed = true; this._addMsg('任务完成: ' + q.name); } }
    _updateQuestCollect(itemId) { if (!this.activeQuestId) return; var q = this._findQ(this.activeQuestId); if (!q || q.completed || q.claimed || q.type !== 'collect' || q.target !== itemId) return; q.progress = this._countItem(itemId); if (q.progress >= q.targetCount) { q.completed = true; this._addMsg('任务完成: ' + q.name); } }
    _findQ(id) { for (var i = 0; i < this.quests.length; i++) { if (this.quests[i].id === id) return this.quests[i]; } return null; }

    _equipWeapon(id) { this.equippedWeapon = id; this.ui.buildInventoryUI(); this._addMsg('装备了 ' + ITEMS[id].name); }
    _useItem(id) { var item = ITEMS[id]; if (!item || item.type !== ITEM_TYPE.CONSUMABLE || !this._removeItem(id, 1)) return; if (item.heal) { this.player.hp = Math.min(this.player.maxHp, this.player.hp + item.heal); this._addMsg('恢复 ' + item.heal + ' HP'); } if (item.mpRestore) { this.player.mp = Math.min(this.player.maxMp, this.player.mp + item.mpRestore); this._addMsg('恢复 ' + item.mpRestore + ' MP'); } this.ui.buildInventoryUI(); }
    _dropItem(id) { this._removeItem(id, 1); this.ui.buildInventoryUI(); this._addMsg('丢弃了 ' + (ITEMS[id] ? ITEMS[id].name : id)); }

    _acceptQuest(id) { var t = null; for (var i = 0; i < QUEST_TEMPLATES.length; i++) { if (QUEST_TEMPLATES[i].id === id) { t = QUEST_TEMPLATES[i]; break; } } if (!t) return; var q = Object.assign({}, t, { progress: 0, completed: false, claimed: false }); if (q.type === 'collect') q.progress = this._countItem(q.target); this.quests.push(q); this.activeQuestId = id; this._addMsg('接取任务: ' + q.name); this.ui.buildQuestUI(); }
    _claimQuest(id) { var q = this._findQ(id); if (!q || !q.completed || q.claimed) return; q.claimed = true; this.gold += q.goldReward; this.player.gainExp(q.expReward); if (q.itemReward && q.itemRewardCount) this._addItem(q.itemReward, q.itemRewardCount); this.activeQuestId = null; this._addMsg('领取奖励: ' + q.goldReward + 'G ' + q.expReward + 'EXP'); this.ui.buildQuestUI(); }

    _buyItem(id) { var item = ITEMS[id]; if (!item || this.gold < item.price) return; this.gold -= item.price; this._addItem(id, 1); this._addMsg('购买 ' + item.name + ' -' + item.price + 'G'); this.ui.buildShopUI(); }

    render() {
        var ctx = this.ctx, w = this.canvas.width, h = this.canvas.height;
        ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0, 0, w, h);
        if (this.state === STATE.MENU || this.state === STATE.CUSTOMIZE || this.state === STATE.GAMEOVER) return;
        if (!this.map || !this.player) return;

        this.renderer.beginFrame();
        this.camera.follow(this.player.x + this.tileSize / 2, this.player.y + this.tileSize / 2);
        this.camera.update(16);

        ctx.save();
        this.camera.applyTransform(ctx);

        // 世界层绘制
        this.renderer.renderTiles(ctx, this.tileSprites, this.map, this.camera, this.canvas, this.tileSize);
        if (this.state === STATE.HALL) this.renderer.renderHallDecor(ctx, HALL, this.tileSize);
        if (this.portalPos) this.renderer.renderPortal(ctx, this.portalPos, this.tileSize);
        this.renderer.renderDrops(ctx, this.drops, ITEMS, ITEM_TYPE, this.tileSize);
        this.renderer.renderNPCs(ctx, this.npcs, this.tileSize);
        if (this.enemyMgr) this.renderer.renderEnemies(ctx, this.enemyMgr.enemies, this.tileSize);
        this.renderer.renderPlayer(ctx, this.player);
        for (var i = 0; i < this.effects.length; i++) this.effects[i].render(ctx);

        ctx.restore();
        this.renderer.endFrame(ctx);

        // UI 层绘制
        this.renderer.renderHUD(ctx, w, h, {
            player: this.player, state: this.state, floor: this.floor,
            gold: this.gold, messages: this.messages, fps: this.fps.fps
        });
        if (this.interactHint) this.renderer.renderHint(ctx, this.interactHint, this.tileSize);
        if (this.openPanel) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, w, h); }
    }
}