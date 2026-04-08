/**
 * 玩家模块
 */
export class Player {
    constructor(x, y, tileSize) {
        this.tileSize = tileSize;
        this.w = tileSize - 12;
        this.h = tileSize - 12;
        this.x = x;
        this.y = y;
        this.speed = 150;
        this.direction = 'down';
        this.level = 1;
        this.exp = 0;
        this.expToNext = 20;
        this.maxHp = 100;
        this.hp = 100;
        this.maxMp = 50;
        this.mp = 50;
        this.attack = 10;
        this.defense = 2;
        this.attackTimer = 0;
        this.attackDuration = 300;
        this.attackCooldown = 0;
        this.invincible = false;
        this.invincibleTimer = 0;
        this.invincibleDuration = 800;
        this.animator = null;
        this.killCount = 0;
    }

    setDirection(dir) {
        if (dir) this.direction = dir;
    }

    isAttacking() {
        return this.attackTimer > 0;
    }

    startAttack() {
        if (this.attackTimer > 0 || this.attackCooldown > 0) return;
        this.attackTimer = this.attackDuration;
        this.attackCooldown = 500;
    }

    update(dt, moving) {
        if (this.attackTimer > 0) this.attackTimer -= dt;
        if (this.attackCooldown > 0) this.attackCooldown -= dt;
        if (this.invincibleTimer > 0) {
            this.invincibleTimer -= dt;
            if (this.invincibleTimer <= 0) this.invincible = false;
        }
        if (this.mp < this.maxMp) this.mp = Math.min(this.maxMp, this.mp + 0.5 * dt / 1000);
        if (this.animator) {
            this.animator.setDirection(this.direction);
            this.animator.update(dt, moving);
        }
    }

    takeDamage(damage) {
        if (this.invincible) return 0;
        var actual = Math.max(1, damage - this.defense);
        this.hp = Math.max(0, this.hp - actual);
        this.invincible = true;
        this.invincibleTimer = this.invincibleDuration;
        return actual;
    }

    gainExp(amount) {
        this.exp += amount;
        if (this.exp >= this.expToNext) {
            this.level++;
            this.exp -= this.expToNext;
            this.expToNext = Math.floor(this.expToNext * 1.5);
            this.maxHp += 15;
            this.maxMp += 8;
            this.hp = this.maxHp;
            this.mp = this.maxMp;
            this.attack += 3;
            this.defense += 1;
            return true;
        }
        return false;
    }

    getCurrentSprite() {
        return this.animator ? this.animator.getCurrentFrame() : null;
    }
}