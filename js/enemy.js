import { SpriteAnimator, createSlimeSprites, createSkeletonSprites } from './sprite.js';
import { distance, randInt } from './utils.js';

var TYPES = {
    slime: { name: '史莱姆', hp: 20, attack: 5, defense: 0, speed: 40, exp: 5 },
    skeleton: { name: '骷髅战士', hp: 40, attack: 10, defense: 2, speed: 60, exp: 12 },
};
var slimeSprites = null, skeletonSprites = null;

export class Enemy {
    constructor(type, x, y, tileSize, floorScale) {
        var def = TYPES[type];
        this.type = type;
        this.tileSize = tileSize;
        this.x = x; this.y = y;
        this.maxHp = Math.floor(def.hp * (1 + (floorScale - 1) * 0.3));
        this.hp = this.maxHp;
        this.attack = Math.floor(def.attack * (1 + (floorScale - 1) * 0.2));
        this.defense = def.defense;
        this.speed = def.speed;
        this.exp = Math.floor(def.exp * (1 + (floorScale - 1) * 0.15));
        this.state = 'idle';
        this.stateTimer = 0;
        this.idleDuration = randInt(1000, 3000);
        this.detectionRange = tileSize * 5;
        this.attackRange = tileSize * 0.8;
        this.attackCooldown = 0;
        this.hurtTimer = 0;
        this.dead = false;
        this.deathTimer = 0;
        this.moving = false;
        if (!slimeSprites) slimeSprites = createSlimeSprites();
        if (!skeletonSprites) skeletonSprites = createSkeletonSprites();
        this.animator = new SpriteAnimator(type === 'slime' ? slimeSprites : skeletonSprites, 200);
    }
    update(dt, player, map) {
        if (this.dead) { this.deathTimer += dt; return null; }
        if (this.hurtTimer > 0) { this.hurtTimer -= dt; return null; }
        if (this.attackCooldown > 0) this.attackCooldown -= dt;
        var pcx = player.x + player.w / 2, pcy = player.y + player.h / 2;
        var ecx = this.x + this.tileSize / 2, ecy = this.y + this.tileSize / 2;
        var dist = distance(ecx, ecy, pcx, pcy);
        var result = null;
        if (this.state === 'idle') {
            this.moving = false; this.stateTimer += dt;
            if (this.stateTimer >= this.idleDuration || dist < this.detectionRange) { this.state = 'chase'; this.stateTimer = 0; }
        } else if (this.state === 'chase') {
            if (dist > this.detectionRange * 1.5) { this.state = 'idle'; this.idleDuration = randInt(1000, 3000); this.moving = false; }
            else if (dist < this.attackRange) { this.state = 'attack'; this.moving = false; }
            else {
                this.moving = true;
                var dx = pcx - ecx, dy = pcy - ecy, len = Math.sqrt(dx * dx + dy * dy);
                var nx = this.x + dx / len * this.speed * dt / 1000;
                var ny = this.y + dy / len * this.speed * dt / 1000;
                var tc = Math.floor(nx / this.tileSize), tr = Math.floor(ny / this.tileSize);
                if (tc >= 0 && tc < map.width && tr >= 0 && tr < map.height && map.tiles[tr][tc] === 1) { this.x = nx; this.y = ny; }
            }
        } else if (this.state === 'attack') {
            this.moving = false;
            if (dist > this.attackRange * 1.2) this.state = 'chase';
            else if (this.attackCooldown <= 0) { result = { damage: this.attack }; this.attackCooldown = 1000; }
        }
        if (this.animator) this.animator.update(dt, this.moving);
        return result;
    }
    takeDamage(damage) {
        if (this.dead) return 0;
        var actual = Math.max(1, damage - this.defense);
        this.hp -= actual; this.hurtTimer = 200;
        if (this.hp <= 0) { this.hp = 0; this.dead = true; this.deathTimer = 0; }
        return actual;
    }
    getCurrentSprite() { return this.animator ? this.animator.getCurrentFrame() : null; }
}

export class EnemyManager {
    constructor() { this.enemies = []; }
    populate(map, floor) {
        this.enemies = [];
        var rooms = map.rooms;
        if (!rooms || rooms.length < 2) return;
        var ts = 48;
        for (var i = 1; i < rooms.length; i++) {
            var room = rooms[i];
            var count = randInt(2, 3 + Math.floor(floor / 2));
            for (var j = 0; j < count; j++) {
                var col = randInt(room.x + 1, room.x + room.w - 2);
                var row = randInt(room.y + 1, room.y + room.h - 2);
                var type = (floor >= 3 && Math.random() < 0.4) ? 'skeleton' : 'slime';
                this.enemies.push(new Enemy(type, col * ts, row * ts, ts, floor));
            }
        }
    }
    update(dt, player, map) {
        for (var i = 0; i < this.enemies.length; i++) {
            var result = this.enemies[i].update(dt, player, map);
            if (result && !player.invincible) {
                player.takeDamage(result.damage);
                if (player.hp <= 0) return;
            }
        }
        this.enemies = this.enemies.filter(function(e) { return !(e.dead && e.deathTimer > 500); });
    }
}