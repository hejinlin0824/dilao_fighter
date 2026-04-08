import { GameMap } from './map.js';
import { Player } from './player.js';
import { EnemyManager } from './enemy.js';
import { Renderer } from './renderer.js';
import { Camera } from './camera.js';
import { InputManager } from './input.js';
import { createPlayerSprites, createTileSprites, SpriteAnimator } from './sprite.js';
import { SlashEffect, PickUpEffect } from './effects.js';
import { FPSCounter, randInt, distance } from './utils.js';
import { ITEMS, ITEM_TYPE, DROP_TABLE, GOLD_DROP, NPC_DEFS, SHOPS, QUEST_TEMPLATES, CUSTOMIZE } from './data.js';

var STATE = { MENU: 0, HALL: 1, WILD: 2, PAUSED: 3, GAMEOVER: 4, CUSTOMIZE: 5 };

function canMove(tiles, mw, mh, ts, x, y, pw, ph) {
    var sc = Math.floor(x / ts), ec = Math.floor((x + pw - 1) / ts);
    var sr = Math.floor(y / ts), er = Math.floor((y + ph - 1) / ts);
    for (var r = sr; r <= er; r++) {
        for (var c = sc; c <= ec; c++) {
            if (c < 0 || c >= mw || r < 0 || r >= mh) return false;
            var t = tiles[r][c]; if (t === 0 || t === 2) return false;
        }
    }
    return true;
}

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
        this.stairsPos = null; this._customizeDirty = true;
    }

    initUI() {
        var self = this;
        var btn = document.getElementById('btn-start');
        if (btn) btn.onclick = function() { self.state = STATE.CUSTOMIZE; self._showScreen('customize-screen'); self._hideScreen('start-screen'); self._customizeDirty = true; };
        var btnC = document.getElementById('btn-customize-ok');
        if (btnC) btnC.onclick = function() { self._startGame(); };
        var btnBack = document.getElementById('btn-back-menu');
        if (btnBack) btnBack.onclick = function() { self.state = STATE.MENU; self._showScreen('start-screen'); self._hideScreen('customize-screen'); };
        var btnRetry = document.getElementById('btn-retry');
        if (btnRetry) btnRetry.onclick = function() { self._returnToHall(); };
    }

    _showScreen(id) { var el = document.getElementById(id); if (el) el.classList.remove('hidden'); }
    _hideScreen(id) { var el = document.getElementById(id); if (el) el.classList.add('hidden'); }

    _renderCustomizePreview() {
        var c = document.getElementById('customize-preview'); if (!c) return;
        var ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, c.width, c.height);
        var sprites = createPlayerSprites(this.customize); var frame = sprites.down[0];
        ctx.drawImage(frame, c.width / 2 - frame.width / 2, c.height / 2 - frame.height / 2);
    }

    _bindCustomizeOptions() {
        if (!this._customizeDirty) return; this._customizeDirty = false;
        var self = this;
        var map = { hairStyle: 'hairStyles', hairColor: 'hairColors', skinColor: 'skinColors', shirtColor: 'shirtColors' };
        Object.keys(map).forEach(function(g) {
            var container = document.getElementById('opt-' + g); if (!container) return; container.innerHTML = '';
            CUSTOMIZE[map[g]].forEach(function(opt) {
                var btn = document.createElement('button');
                btn.className = 'opt-btn' + (self.customize[g] === opt.id ? ' active' : '');
                if (g === 'hairStyle') { btn.textContent = opt.name; }
                else { btn.style.background = opt.id; btn.style.width = '32px'; btn.style.height = '32px'; btn.style.border = '2px solid ' + (self.customize[g] === opt.id ? '#f1c40f' : '#555'); btn.title = opt.name; }
                btn.onclick = function(e) { e.stopPropagation(); self.customize[g] = opt.id; self._customizeDirty = true; };
                container.appendChild(btn);
            });
        });
        this._renderCustomizePreview();
    }

    _closeAllPanels() {
        this.openPanel = null; this.shopData = null;
        document.getElementById('inventory-panel').classList.add('hidden');
        document.getElementById('quest-panel').classList.add('hidden');
        document.getElementById('shop-panel').classList.add('hidden');
    }

    _startGame() {
        this._hideScreen('customize-screen'); this._hideScreen('start-screen'); this._hideScreen('gameover-screen');
        this.tileSprites = createTileSprites(); this.playerSprites = createPlayerSprites(this.customize);
        this.player = new Player(0, 0, this.tileSize);
        this.player.animator = new SpriteAnimator(this.playerSprites, 150);
        this.gold = 0; this.inventory = []; this.equippedWeapon = null;
        this.quests = []; this.activeQuestId = null;
        this.killCount = { slime: 0, skeleton: 0 }; this.messages = [];
        this._closeAllPanels(); this._setupHall(); this.state = STATE.HALL;
    }

    _setupHall() {
        this.map = { tiles: HALL.tiles, width: HALL.width, height: HALL.height };
        var sp = HALL.spawn; this.player.x = sp.col * this.tileSize; this.player.y = sp.row * this.tileSize; this.player.direction = 'down';
        this.enemyMgr = null; this.effects = []; this.drops = []; this.floor = 1; this.npcs = []; this.stairsPos = null;
        var self = this;
        HALL.npcs.forEach(function(nd) { var def = NPC_DEFS[nd.id]; if (def) self.npcs.push({ x: nd.col * self.tileSize, y: nd.row * self.tileSize, def: def }); });
        this.portalPos = { x: HALL.portal.col * this.tileSize, y: HALL.portal.row * this.tileSize };
        this.camera.setMapSize(HALL.width * this.tileSize, HALL.height * this.tileSize);
        this._addMsg('欢迎来到冒险者大厅！');
    }

    _enterWild() { this.state = STATE.WILD; this.floor = 1; this.npcs = []; this.portalPos = null; this._closeAllPanels(); this._generateWildFloor(); this._addMsg('进入野区 B1F'); }

    _generateWildFloor() {
        var gen = new GameMap(50, 40, this.tileSize); gen.generate(this.floor);
        this.map = { tiles: gen.tiles, width: gen.width, height: gen.height, rooms: gen.rooms };
        var sp = gen.rooms[0]; this.player.x = sp.cx * this.tileSize; this.player.y = sp.cy * this.tileSize;
        var last = gen.rooms[gen.rooms.length - 1]; this.stairsPos = { x: last.cx * this.tileSize, y: last.cy * this.tileSize };
        this.enemyMgr = new EnemyManager(); this.enemyMgr.populate(this.map, this.floor);
        this.effects = []; this.drops = []; this.camera.setMapSize(gen.width * this.tileSize, gen.height * this.tileSize);
    }

    _returnToHall() { this._hideScreen('gameover-screen'); this._closeAllPanels(); if (this.player) { this.player.hp = this.player.maxHp; this.player.mp = this.player.maxMp; } this._setupHall(); this.state = STATE.HALL; }

    _addMsg(text) { this.messages.unshift({ text: text, time: Date.now() }); if (this.messages.length > 50) this.messages.pop(); }

    resize() { this.canvas.width = this.canvas.parentElement.clientWidth; this.canvas.height = this.canvas.parentElement.clientHeight; this.camera.setViewSize(this.canvas.width, this.canvas.height); }

    start() {
        var self = this; var lastTime = 0;
        function loop(time) { var dt = lastTime ? time - lastTime : 16; if (dt > 100) dt = 16; lastTime = time; self.update(dt); self.render(); self.input.update(); requestAnimationFrame(loop); }
        requestAnimationFrame(loop);
    }

    update(dt) {
        this.fps.tick();
        if (this.state === STATE.CUSTOMIZE) { this._bindCustomizeOptions(); return; }
        if (this.state !== STATE.HALL && this.state !== STATE.WILD) return;
        if (this.openPanel) { this._updatePanelInput(); return; }
        if (this.input.isPressed('i')) { this.openPanel = 'inventory'; this._buildInventoryUI(); return; }
        if (this.input.isPressed('q')) { this.openPanel = 'quest'; this._buildQuestUI(); return; }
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
            var nx = this.player.x + dir.x * speed, ny = this.player.y + dir.y * speed;
            if (canMove(this.map.tiles, this.map.width, this.map.height, this.tileSize, nx, this.player.y, this.player.w, this.player.h)) this.player.x = nx;
            if (canMove(this.map.tiles, this.map.width, this.map.height, this.tileSize, this.player.x, ny, this.player.w, this.player.h)) this.player.y = ny;
        }
        if (this.input.isPressed('j')) this._playerAttack();
        this.player.update(dt, moving);
    }

    _playerAttack() { if (this.player.isAttacking()) return; this.player.startAttack(); var cx = this.player.x + this.tileSize / 2, cy = this.player.y + this.tileSize / 2; this.effects.push(new SlashEffect(cx, cy, this.player.direction, this.tileSize)); }

    _updateWild(dt) {
        if (!this.enemyMgr) return;
        this.enemyMgr.update(dt, this.player, this.map);
        if (this.player.hp <= 0) { this.state = STATE.GAMEOVER; this._closeAllPanels(); this._showScreen('gameover-screen'); return; }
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

    _interactNPC(npc) { if (npc.def.type === 'shop') { this.shopData = SHOPS[npc.def.shopId]; this.openPanel = 'shop'; this._buildShopUI(); } else if (npc.def.type === 'quest') { this.openPanel = 'quest'; this._buildQuestUI(); } }
    _updatePanelInput() { if (this.input.isPressed('escape') || this.input.isPressed('i') || this.input.isPressed('q') || this.input.isPressed('e')) { this._closeAllPanels(); } }
    _updateEffects(dt) { for (var i = this.effects.length - 1; i >= 0; i--) { this.effects[i].update(dt); if (this.effects[i].done) this.effects.splice(i, 1); } }

    _updateQuestKill(type) { if (!this.activeQuestId) return; var q = this._findQ(this.activeQuestId); if (!q || q.completed || q.claimed || q.type !== 'kill' || q.target !== type) return; q.progress++; if (q.progress >= q.targetCount) { q.completed = true; this._addMsg('任务完成: ' + q.name); } }
    _updateQuestCollect(itemId) { if (!this.activeQuestId) return; var q = this._findQ(this.activeQuestId); if (!q || q.completed || q.claimed || q.type !== 'collect' || q.target !== itemId) return; q.progress = this._countItem(itemId); if (q.progress >= q.targetCount) { q.completed = true; this._addMsg('任务完成: ' + q.name); } }
    _findQ(id) { for (var i = 0; i < this.quests.length; i++) { if (this.quests[i].id === id) return this.quests[i]; } return null; }

    _buildInventoryUI() {
        var el = document.getElementById('panel-body'); if (!el) return;
        var html = '<h3>背包</h3><div class="inv-grid">'; if (this.inventory.length === 0) html += '<p class="empty-hint">空空如也</p>';
        var self = this;
        this.inventory.forEach(function(inv) { var item = ITEMS[inv.itemId]; if (!item) return; var eq = self.equippedWeapon === inv.itemId;
            html += '<div class="inv-item' + (eq ? ' equipped' : '') + '"><div class="inv-name">' + item.name + (inv.count > 1 ? ' x' + inv.count : '') + '</div><div class="inv-desc">' + item.desc + '</div>';
            if (item.type === ITEM_TYPE.WEAPON) html += '<div class="inv-stat">攻击+' + item.attack + '</div><button class="panel-btn" onclick="window.__game._equipWeapon(\'' + inv.itemId + '\')">装备</button>';
            if (item.type === ITEM_TYPE.CONSUMABLE) html += '<button class="panel-btn" onclick="window.__game._useItem(\'' + inv.itemId + '\')">使用</button>';
            if (item.type === ITEM_TYPE.MATERIAL) html += '<div class="inv-stat">售价:' + item.price + 'G</div>';
            html += '<button class="panel-btn btn-drop" onclick="window.__game._dropItem(\'' + inv.itemId + '\')">丢弃</button></div>'; });
        html += '</div>'; if (this.equippedWeapon && ITEMS[this.equippedWeapon]) html += '<div class="equip-info">武器: ' + ITEMS[this.equippedWeapon].name + ' (攻击+' + ITEMS[this.equippedWeapon].attack + ')</div>';
        el.innerHTML = html; document.getElementById('inventory-panel').classList.remove('hidden'); document.getElementById('quest-panel').classList.add('hidden'); document.getElementById('shop-panel').classList.add('hidden');
    }

    _equipWeapon(id) { this.equippedWeapon = id; this._buildInventoryUI(); this._addMsg('装备了 ' + ITEMS[id].name); }
    _useItem(id) { var item = ITEMS[id]; if (!item || item.type !== ITEM_TYPE.CONSUMABLE || !this._removeItem(id, 1)) return; if (item.heal) { this.player.hp = Math.min(this.player.maxHp, this.player.hp + item.heal); this._addMsg('恢复 ' + item.heal + ' HP'); } if (item.mpRestore) { this.player.mp = Math.min(this.player.maxMp, this.player.mp + item.mpRestore); this._addMsg('恢复 ' + item.mpRestore + ' MP'); } this._buildInventoryUI(); }
    _dropItem(id) { this._removeItem(id, 1); this._buildInventoryUI(); this._addMsg('丢弃了 ' + (ITEMS[id] ? ITEMS[id].name : id)); }

    _buildQuestUI() {
        var el = document.getElementById('panel-body2'); if (!el) return;
        var html = '<h3>任务</h3>', self = this;
        if (this.activeQuestId) { var q = this._findQ(this.activeQuestId); if (q) { html += '<div class="quest-item active' + (q.completed ? ' completed' : '') + '"><div class="quest-name">' + q.name + '</div><div class="quest-desc">' + q.desc + '</div><div class="quest-progress">' + q.progress + '/' + q.targetCount + '</div><div class="quest-reward">' + q.goldReward + 'G ' + q.expReward + 'EXP</div>'; if (q.completed && !q.claimed && this.state === STATE.HALL) html += '<button class="panel-btn btn-claim" onclick="window.__game._claimQuest(\'' + q.id + '\')">领取奖励</button>'; html += '</div>'; } }
        else html += '<p class="empty-hint">当前没有任务</p>';
        html += '<h3 style="margin-top:16px">可接任务</h3>';
        QUEST_TEMPLATES.forEach(function(t) { if (self._findQ(t.id)) return; html += '<div class="quest-item"><div class="quest-name">' + t.name + '</div><div class="quest-desc">' + t.desc + '</div><div class="quest-reward">' + t.goldReward + 'G ' + t.expReward + 'EXP</div>'; if (!self.activeQuestId) html += '<button class="panel-btn" onclick="window.__game._acceptQuest(\'' + t.id + '\')">接取</button>'; html += '</div>'; });
        el.innerHTML = html; document.getElementById('quest-panel').classList.remove('hidden'); document.getElementById('inventory-panel').classList.add('hidden'); document.getElementById('shop-panel').classList.add('hidden');
    }

    _acceptQuest(id) { var t = null; for (var i = 0; i < QUEST_TEMPLATES.length; i++) { if (QUEST_TEMPLATES[i].id === id) { t = QUEST_TEMPLATES[i]; break; } } if (!t) return; var q = Object.assign({}, t, { progress: 0, completed: false, claimed: false }); if (q.type === 'collect') q.progress = this._countItem(q.target); this.quests.push(q); this.activeQuestId = id; this._addMsg('接取任务: ' + q.name); this._buildQuestUI(); }
    _claimQuest(id) { var q = this._findQ(id); if (!q || !q.completed || q.claimed) return; q.claimed = true; this.gold += q.goldReward; this.player.gainExp(q.expReward); if (q.itemReward && q.itemRewardCount) this._addItem(q.itemReward, q.itemRewardCount); this.activeQuestId = null; this._addMsg('领取奖励: ' + q.goldReward + 'G ' + q.expReward + 'EXP'); this._buildQuestUI(); }

    _buildShopUI() {
        var el = document.getElementById('panel-body3'); if (!el || !this.shopData) return;
        var html = '<h3>' + this.shopData.name + '</h3><div class="shop-gold">金币: ' + this.gold + 'G</div>', self = this;
        this.shopData.items.forEach(function(itemId) { var item = ITEMS[itemId]; if (!item) return; html += '<div class="shop-item"><div class="shop-name">' + item.name + '</div><div class="shop-desc">' + item.desc + '</div>'; if (item.attack) html += '<div class="shop-stat">攻击+' + item.attack + '</div>'; if (item.heal) html += '<div class="shop-stat">恢复+' + item.heal + 'HP</div>'; if (item.mpRestore) html += '<div class="shop-stat">恢复+' + item.mpRestore + 'MP</div>'; html += '<div class="shop-price">' + item.price + 'G</div><button class="panel-btn' + (self.gold < item.price ? ' disabled' : '') + '" onclick="window.__game._buyItem(\'' + itemId + '\')">购买</button></div>'; });
        el.innerHTML = html; document.getElementById('shop-panel').classList.remove('hidden'); document.getElementById('inventory-panel').classList.add('hidden'); document.getElementById('quest-panel').classList.add('hidden');
    }

    _buyItem(id) { var item = ITEMS[id]; if (!item || this.gold < item.price) return; this.gold -= item.price; this._addItem(id, 1); this._addMsg('购买 ' + item.name + ' -' + item.price + 'G'); this._buildShopUI(); }

    render() {
        var ctx = this.ctx, w = this.canvas.width, h = this.canvas.height;
        ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0, 0, w, h);
        if (this.state === STATE.MENU || this.state === STATE.CUSTOMIZE || this.state === STATE.GAMEOVER) return;
        if (!this.map || !this.player) return;
        this.renderer.beginFrame();
        this.camera.follow(this.player.x + this.tileSize / 2, this.player.y + this.tileSize / 2); this.camera.update(16);
        ctx.save(); this.camera.applyTransform(ctx);
        this._renderTiles(ctx);
        if (this.state === STATE.HALL) this._renderHallDecor(ctx);
        if (this.portalPos) this._renderPortal(ctx);
        this._renderDrops(ctx); this._renderNPCs(ctx);
        if (this.enemyMgr) this.renderer.renderEnemies(ctx, this.enemyMgr.enemies, this.tileSize);
        this.renderer.renderPlayer(ctx, this.player);
        for (var i = 0; i < this.effects.length; i++) this.effects[i].render(ctx);
        ctx.restore(); this.renderer.endFrame(ctx);
        this._renderHUD(ctx, w, h);
        if (this.interactHint) this._renderHint(ctx);
        if (this.openPanel) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, w, h); }
    }

    _renderTiles(ctx) {
        if (!this.tileSprites) return; var ts = this.tileSize;
        var sx = Math.max(0, Math.floor(this.camera.x / ts)), sy = Math.max(0, Math.floor(this.camera.y / ts));
        var ex = Math.min(this.map.width, Math.ceil((this.camera.x + this.canvas.width / this.camera.scale) / ts) + 1);
        var ey = Math.min(this.map.height, Math.ceil((this.camera.y + this.canvas.height / this.camera.scale) / ts) + 1);
        for (var r = sy; r < ey; r++) { for (var c = sx; c < ex; c++) { var tile = this.map.tiles[r][c]; if (tile === 0) continue; var sp = null; if (tile === 1) sp = this.tileSprites[(c + r) % 2 === 0 ? 'floor1' : 'floor2']; else if (tile === 2) sp = this.tileSprites.wall; else if (tile === 3) sp = this.tileSprites.stairs; if (sp) ctx.drawImage(sp, c * ts, r * ts, ts, ts); } }
    }

    _renderHallDecor(ctx) {
        var ts = this.tileSize, fx = HALL.fountainCenter.col * ts, fy = HALL.fountainCenter.row * ts;
        ctx.fillStyle = '#5c5c7a'; ctx.fillRect(fx - ts * 0.7, fy - ts * 0.7, ts * 1.4, ts * 1.4);
        ctx.fillStyle = '#7a7a9a'; ctx.fillRect(fx - ts * 0.5, fy - ts * 0.5, ts, ts);
        ctx.fillStyle = '#3498db'; ctx.globalAlpha = 0.6 + 0.2 * Math.sin(Date.now() / 400); ctx.fillRect(fx - ts * 0.35, fy - ts * 0.35, ts * 0.7, ts * 0.7); ctx.globalAlpha = 1;
        ctx.fillStyle = '#aaa'; ctx.font = '9px "Courier New",monospace'; ctx.textAlign = 'center'; ctx.fillText('喷泉', fx, fy + ts * 0.9);
        var pc = '#7a7a9a', ps = '#5c5c7a';
        HALL.decoPillars.forEach(function(p) { var px = p[0] * ts, py = p[1] * ts; ctx.fillStyle = ps; ctx.fillRect(px + 4, py + 4, ts - 8, ts - 8); ctx.fillStyle = pc; ctx.fillRect(px + 8, py + 2, ts - 16, 6); ctx.fillRect(px + 8, py + ts - 8, ts - 16, 6); });
        ctx.fillStyle = '#f1c40f'; ctx.font = 'bold 10px "Courier New",monospace'; ctx.textAlign = 'center';
        ctx.fillText('[武器商店]', 7.5 * ts, 2.3 * ts - 4); ctx.fillText('[药店]', 31.5 * ts, 2.3 * ts - 4);
        ctx.fillText('[冒险公会]', 33 * ts, 18.3 * ts - 4); ctx.fillText('[野区入口]', 19.5 * ts, 22.3 * ts - 4);
    }

    _renderPortal(ctx) {
        var x = this.portalPos.x, y = this.portalPos.y, ts = this.tileSize, t = Date.now() / 400;
        ctx.save();
        ctx.globalAlpha = 0.3 + 0.15 * Math.sin(t); ctx.fillStyle = '#8e44ad'; ctx.beginPath(); ctx.arc(x + ts / 2, y + ts / 2, ts * 0.6, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.6 + 0.2 * Math.sin(t * 1.5); ctx.fillStyle = '#9b59b6'; ctx.beginPath(); ctx.arc(x + ts / 2, y + ts / 2, ts * 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.8 + 0.2 * Math.sin(t * 2); ctx.fillStyle = '#d4a0ff'; ctx.beginPath(); ctx.arc(x + ts / 2, y + ts / 2, ts * 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    _renderDrops(ctx) { var ts = this.tileSize; for (var i = 0; i < this.drops.length; i++) { var d = this.drops[i], item = ITEMS[d.itemId]; ctx.save(); ctx.globalAlpha = 0.8 + 0.2 * Math.sin(Date.now() / 300 + i); ctx.fillStyle = (item && item.type === ITEM_TYPE.MATERIAL) ? '#e67e22' : '#2ecc71'; ctx.fillRect(d.x + ts / 2 - 6, d.y + ts / 2 - 6, 12, 12); ctx.restore(); } }

    _renderNPCs(ctx) {
        var ts = this.tileSize;
        for (var i = 0; i < this.npcs.length; i++) {
            var n = this.npcs[i], px = n.x, py = n.y;
            var c; if (n.def.id === 'blacksmith') c = { head: '#f5c6a0', hair: '#5a3825', body: '#c0392b', belt: '#8b4513', legs: '#2c3e50', boots: '#5a3825' };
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

    _renderHUD(ctx, w, h) {
        if (!this.player) return; var p = this.player;
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(8, 8, 160, 40);
        ctx.fillStyle = '#e74c3c'; ctx.fillRect(12, 12, 150 * Math.max(0, p.hp / p.maxHp), 8);
        ctx.fillStyle = '#3498db'; ctx.fillRect(12, 24, 150 * Math.max(0, p.mp / p.maxMp), 8);
        ctx.fillStyle = '#fff'; ctx.font = '10px "Courier New",monospace'; ctx.textAlign = 'left';
        ctx.fillText('HP ' + p.hp + '/' + p.maxHp, 14, 20); ctx.fillText('MP ' + p.mp + '/' + p.maxMp, 14, 32);
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(8, 52, 130, 18); ctx.fillStyle = '#f1c40f'; ctx.fillText('Lv.' + p.level + ' EXP:' + p.exp + '/' + p.expToNext, 12, 64);
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(8, 74, 80, 18); ctx.fillStyle = '#f1c40f'; ctx.fillText('G ' + this.gold, 12, 86);
        if (this.state === STATE.WILD) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(w - 90, 8, 82, 18); ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.fillText('B' + this.floor + 'F', w - 14, 20); }
        if (this.state === STATE.HALL) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(w / 2 - 50, 8, 100, 18); ctx.fillStyle = '#f1c40f'; ctx.textAlign = 'center'; ctx.fillText('冒险者大厅', w / 2, 20); }
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(8, h - 24, 260, 18); ctx.fillStyle = '#888'; ctx.font = '9px "Courier New",monospace'; ctx.textAlign = 'left'; ctx.fillText('WASD移动 J攻击 I背包 Q任务 E交互', 12, h - 12);
        ctx.fillStyle = '#555'; ctx.textAlign = 'right'; ctx.fillText('FPS:' + this.fps.fps, w - 8, h - 12); ctx.textAlign = 'left';
        for (var i = 0; i < Math.min(5, this.messages.length); i++) { var age = (Date.now() - this.messages[i].time) / 1000; if (age > 8) continue; ctx.globalAlpha = Math.max(0, 1 - age / 8); ctx.fillStyle = '#ddd'; ctx.font = '11px "Courier New",monospace'; ctx.fillText(this.messages[i].text, w / 2 - 100, h - 50 - i * 16); }
        ctx.globalAlpha = 1;
    }

    _renderHint(ctx) { var h = this.interactHint; ctx.save(); ctx.fillStyle = '#fff'; ctx.font = 'bold 11px "Courier New",monospace'; ctx.textAlign = 'center'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.strokeText(h.text, h.x + this.tileSize / 2, h.y); ctx.fillText(h.text, h.x + this.tileSize / 2, h.y); ctx.restore(); }
}