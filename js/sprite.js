/**
 * 精灵/像素图生成与动画模块
 * 使用 Canvas 动态生成像素风素材，无需外部图片
 */

/**
 * 像素调色板
 */
export const PALETTES = {
    player: {
        skin: '#f5c6a0',
        hair: '#5a3825',
        shirt: '#3498db',
        pants: '#2c3e50',
        boots: '#8b4513',
        sword: '#c0c0c0',
        swordHandle: '#8b4513',
    },
    slime: {
        body: '#2ecc71',
        highlight: '#82e0aa',
        shadow: '#1a9c54',
        eye: '#fff',
        pupil: '#000',
    },
    skeleton: {
        bone: '#ecf0f1',
        boneShadow: '#bdc3c7',
        eye: '#e74c3c',
        weapon: '#95a5a6',
    },
    tile: {
        floor1: '#3d3d5c',
        floor2: '#353555',
        wall: '#5c5c7a',
        wallTop: '#7a7a9a',
        wallShadow: '#2a2a44',
        stairs: '#f1c40f',
        stairsDark: '#d4a017',
    },
    effects: {
        slash: '#fff',
        slashGlow: 'rgba(255,255,255,0.5)',
        hit: '#e74c3c',
        heal: '#2ecc71',
        levelUp: '#f1c40f',
    },
};

/**
 * 创建一个离屏 Canvas 用于绘制像素图
 */
function createOffscreen(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
}

/**
 * 像素绘制辅助：画一个像素块
 */
function px(ctx, x, y, color, size = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(x * size, y * size, size, size);
}

/**
 * 玩家精灵生成器
 * 16x16 像素，4方向，每方向3帧（idle/walk）
 */
export function createPlayerSprites(customize) {
    const SIZE = 16;
    const SCALE = 3;
    const directions = ['down', 'up', 'left', 'right'];
    const frames = 3;
    const sprites = {};
    const p = customize ? Object.assign({}, PALETTES.player, {
        hair: customize.hairColor || PALETTES.player.hair,
        skin: customize.skinColor || PALETTES.player.skin,
        shirt: customize.shirtColor || PALETTES.player.shirt,
    }) : PALETTES.player;
    const hairStyle = customize ? customize.hairStyle : 'default';

    for (const dir of directions) {
        sprites[dir] = [];
        for (let f = 0; f < frames; f++) {
            const c = createOffscreen(SIZE * SCALE, SIZE * SCALE);
            const ctx = c.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            drawPlayerFrame(ctx, dir, f, SIZE, SCALE, p, hairStyle);
            sprites[dir].push(c);
        }
    }
    return sprites;
}

function drawPlayerFrame(ctx, dir, frame, size, scale, p, hairStyle) {
    const s = scale;
    if (hairStyle === 'bald') {
        // 光头
    } else if (hairStyle === 'long') {
        for (let x = 4; x <= 11; x++) px(ctx, x, 0, p.hair, s);
        for (let x = 3; x <= 12; x++) px(ctx, x, 1, p.hair, s);
        for (let x = 4; x <= 11; x++) px(ctx, x, 2, p.hair, s);
        px(ctx, 3, 3, p.hair, s); px(ctx, 3, 4, p.hair, s);
        px(ctx, 12, 3, p.hair, s); px(ctx, 12, 4, p.hair, s);
    } else if (hairStyle === 'spiky') {
        px(ctx, 5, 0, p.hair, s); px(ctx, 7, 0, p.hair, s);
        px(ctx, 9, 0, p.hair, s); px(ctx, 11, 0, p.hair, s);
        for (let x = 4; x <= 11; x++) px(ctx, x, 1, p.hair, s);
        for (let x = 4; x <= 11; x++) px(ctx, x, 2, p.hair, s);
    } else {
        for (let x = 5; x <= 10; x++) px(ctx, x, 1, p.hair, s);
        for (let x = 4; x <= 11; x++) px(ctx, x, 2, p.hair, s);
    }
    // 脸
    for (let x = 5; x <= 10; x++) px(ctx, x, 3, p.skin, s);
    for (let x = 5; x <= 10; x++) px(ctx, x, 4, p.skin, s);
    // 眼睛（根据方向）
    if (dir === 'down') {
        px(ctx, 6, 3, '#000', s);
        px(ctx, 9, 3, '#000', s);
    } else if (dir === 'up') {
        // 背面不画眼睛
    } else if (dir === 'left') {
        px(ctx, 6, 3, '#000', s);
    } else {
        px(ctx, 9, 3, '#000', s);
    }
    // 身体
    for (let x = 5; x <= 10; x++) px(ctx, x, 5, p.shirt, s);
    for (let x = 4; x <= 11; x++) px(ctx, x, 6, p.shirt, s);
    for (let x = 4; x <= 11; x++) px(ctx, x, 7, p.shirt, s);
    for (let x = 5; x <= 10; x++) px(ctx, x, 8, p.shirt, s);
    // 裤子
    for (let x = 5; x <= 10; x++) px(ctx, x, 9, p.pants, s);
    const legOffset = frame === 1 ? 1 : 0;
    if (dir === 'left' || dir === 'right') {
        px(ctx, 5 + legOffset, 10, p.pants, s);
        px(ctx, 9 - legOffset, 10, p.pants, s);
        px(ctx, 5 + legOffset, 11, p.boots, s);
        px(ctx, 9 - legOffset, 11, p.boots, s);
    } else {
        px(ctx, 5 - legOffset, 10, p.pants, s);
        px(ctx, 10 + legOffset, 10, p.pants, s);
        px(ctx, 5 - legOffset, 11, p.boots, s);
        px(ctx, 10 + legOffset, 11, p.boots, s);
    }
    // 武器（右手侧）
    if (dir === 'right' || dir === 'down') {
        const swordX = 12;
        px(ctx, swordX, 5, p.swordHandle, s);
        px(ctx, swordX, 4, p.sword, s);
        px(ctx, swordX, 3, p.sword, s);
        px(ctx, swordX, 2, p.sword, s);
    } else if (dir === 'left' || dir === 'up') {
        const swordX = 3;
        px(ctx, swordX, 5, p.swordHandle, s);
        px(ctx, swordX, 4, p.sword, s);
        px(ctx, swordX, 3, p.sword, s);
        px(ctx, swordX, 2, p.sword, s);
    }
}

/**
 * 史莱姆精灵生成器
 * 12x12 像素，2帧动画
 */
export function createSlimeSprites() {
    const SIZE = 12;
    const SCALE = 3;
    const sprites = [];
    for (let f = 0; f < 2; f++) {
        const c = createOffscreen(SIZE * SCALE, SIZE * SCALE);
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        drawSlimeFrame(ctx, f, SIZE, SCALE, PALETTES.slime);
        sprites.push(c);
    }
    return sprites;
}

function drawSlimeFrame(ctx, frame, size, scale, p) {
    const s = scale;
    const squish = frame === 0 ? 0 : 1;
    // 身体
    const topY = 4 + squish;
    for (let x = 3 - squish; x <= 8 + squish; x++) px(ctx, x, topY, p.body, s);
    for (let x = 2 - squish; x <= 9 + squish; x++) px(ctx, x, topY + 1, p.body, s);
    for (let x = 2 - squish; x <= 9 + squish; x++) px(ctx, x, topY + 2, p.body, s);
    for (let x = 3 - squish; x <= 8 + squish; x++) px(ctx, x, topY + 3, p.body, s);
    for (let x = 4 - squish; x <= 7 + squish; x++) px(ctx, x, topY + 4, p.shadow, s);
    // 高光
    px(ctx, 3 - squish, topY, p.highlight, s);
    px(ctx, 3 - squish, topY + 1, p.highlight, s);
    // 眼睛
    px(ctx, 4, topY + 1, p.eye, s);
    px(ctx, 7, topY + 1, p.eye, s);
    px(ctx, 5, topY + 1, p.pupil, s);
    px(ctx, 7, topY + 1, p.pupil, s);
}

/**
 * 骷髅精灵生成器
 * 14x16 像素，2帧动画
 */
export function createSkeletonSprites() {
    const SIZE_W = 14;
    const SIZE_H = 16;
    const SCALE = 3;
    const sprites = [];
    for (let f = 0; f < 2; f++) {
        const c = createOffscreen(SIZE_W * SCALE, SIZE_H * SCALE);
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        drawSkeletonFrame(ctx, f, SCALE, PALETTES.skeleton);
        sprites.push(c);
    }
    return sprites;
}

function drawSkeletonFrame(ctx, frame, s, p) {
    // 头骨
    for (let x = 5; x <= 8; x++) px(ctx, x, 0, p.bone, s);
    for (let x = 4; x <= 9; x++) px(ctx, x, 1, p.bone, s);
    for (let x = 4; x <= 9; x++) px(ctx, x, 2, p.bone, s);
    for (let x = 5; x <= 8; x++) px(ctx, x, 3, p.bone, s);
    // 眼眶
    px(ctx, 5, 1, p.eye, s);
    px(ctx, 8, 1, p.eye, s);
    px(ctx, 5, 2, '#000', s);
    px(ctx, 8, 2, '#000', s);
    // 嘴
    px(ctx, 6, 3, '#000', s);
    px(ctx, 7, 3, '#000', s);
    // 脊椎
    for (let y = 4; y <= 9; y++) px(ctx, 6, y, p.boneShadow, s);
    for (let y = 4; y <= 9; y++) px(ctx, 7, y, p.boneShadow, s);
    // 肋骨
    for (let y = 5; y <= 7; y++) {
        px(ctx, 4, y, p.bone, s);
        px(ctx, 9, y, p.bone, s);
    }
    // 手臂（拿武器）
    const armSwing = frame === 0 ? 0 : 1;
    px(ctx, 3, 5 + armSwing, p.bone, s);
    px(ctx, 2, 6 + armSwing, p.bone, s);
    px(ctx, 10, 5 - armSwing, p.weapon, s);
    px(ctx, 11, 4 - armSwing, p.weapon, s);
    // 腿
    const legOff = frame === 0 ? 0 : 1;
    px(ctx, 5, 10, p.boneShadow, s);
    px(ctx, 8, 10, p.boneShadow, s);
    px(ctx, 5 + legOff, 11, p.boneShadow, s);
    px(ctx, 8 - legOff, 11, p.boneShadow, s);
    px(ctx, 5 + legOff, 12, p.bone, s);
    px(ctx, 8 - legOff, 12, p.bone, s);
}

/**
 * 地砖精灵生成器
 * 16x16 像素
 */
export function createTileSprites() {
    const SIZE = 16;
    const SCALE = 3;
    const result = {};

    // 地板砖（棋盘格变体）
    for (const variant of [1, 2]) {
        const c = createOffscreen(SIZE * SCALE, SIZE * SCALE);
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        const baseColor = variant === 1 ? PALETTES.tile.floor1 : PALETTES.tile.floor2;
        for (let x = 0; x < SIZE; x++) {
            for (let y = 0; y < SIZE; y++) {
                px(ctx, x, y, baseColor, SCALE);
            }
        }
        // 随机纹理点
        const seed = variant * 1000;
        for (let i = 0; i < 8; i++) {
            const rx = ((seed + i * 7) * 13) % SIZE;
            const ry = ((seed + i * 11) * 17) % SIZE;
            px(ctx, rx, ry, variant === 1 ? '#454568' : '#2e2e4e', SCALE);
        }
        // 边框
        for (let x = 0; x < SIZE; x++) {
            px(ctx, x, 0, '#2a2a44', SCALE);
            px(ctx, x, SIZE - 1, '#2a2a44', SCALE);
        }
        for (let y = 0; y < SIZE; y++) {
            px(ctx, 0, y, '#2a2a44', SCALE);
            px(ctx, SIZE - 1, y, '#2a2a44', SCALE);
        }
        result[`floor${variant}`] = c;
    }

    // 墙壁
    const wallC = createOffscreen(SIZE * SCALE, SIZE * SCALE);
    const wallCtx = wallC.getContext('2d');
    wallCtx.imageSmoothingEnabled = false;
    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {
            if (y < 4) {
                px(wallCtx, x, y, PALETTES.tile.wallTop, SCALE);
            } else {
                px(wallCtx, x, y, PALETTES.tile.wall, SCALE);
            }
        }
    }
    // 砖缝
    for (let x = 0; x < SIZE; x++) {
        px(wallCtx, x, 4, PALETTES.tile.wallShadow, SCALE);
        px(wallCtx, x, 8, PALETTES.tile.wallShadow, SCALE);
        px(wallCtx, x, 12, PALETTES.tile.wallShadow, SCALE);
    }
    px(wallCtx, 8, 0, PALETTES.tile.wallShadow, SCALE);
    px(wallCtx, 8, 1, PALETTES.tile.wallShadow, SCALE);
    px(wallCtx, 8, 2, PALETTES.tile.wallShadow, SCALE);
    px(wallCtx, 8, 3, PALETTES.tile.wallShadow, SCALE);
    px(wallCtx, 4, 4, PALETTES.tile.wallShadow, SCALE);
    px(wallCtx, 4, 5, PALETTES.tile.wallShadow, SCALE);
    px(wallCtx, 4, 6, PALETTES.tile.wallShadow, SCALE);
    px(wallCtx, 4, 7, PALETTES.tile.wallShadow, SCALE);
    px(wallCtx, 12, 8, PALETTES.tile.wallShadow, SCALE);
    px(wallCtx, 12, 9, PALETTES.tile.wallShadow, SCALE);
    px(wallCtx, 12, 10, PALETTES.tile.wallShadow, SCALE);
    px(wallCtx, 12, 11, PALETTES.tile.wallShadow, SCALE);
    result.wall = wallC;

    // 楼梯
    const stairC = createOffscreen(SIZE * SCALE, SIZE * SCALE);
    const stairCtx = stairC.getContext('2d');
    stairCtx.imageSmoothingEnabled = false;
    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {
            px(stairCtx, x, y, PALETTES.tile.floor1, SCALE);
        }
    }
    // 楼梯图案
    for (let i = 0; i < 4; i++) {
        for (let x = 2 + i; x <= 13 - i; x++) {
            px(stairCtx, x, 11 - i * 2, PALETTES.tile.stairs, SCALE);
            px(stairCtx, x, 12 - i * 2, PALETTES.tile.stairsDark, SCALE);
        }
    }
    result.stairs = stairC;

    return result;
}

/**
 * 精灵动画控制器
 */
export class SpriteAnimator {
    /**
     * @param {Object} sprites - { direction: [canvas, ...] } 或 [canvas, ...]
     * @param {number} frameDuration - 每帧持续时间(ms)
     */
    constructor(sprites, frameDuration = 150) {
        this.sprites = sprites;
        this.frameDuration = frameDuration;
        this.currentFrame = 0;
        this.elapsed = 0;
        this.direction = 'down';
    }

    /**
     * 设置方向（仅对方向精灵有效）
     */
    setDirection(dir) {
        this.direction = dir;
    }

    /**
     * 更新动画帧
     * @param {number} dt - 帧间隔(ms)
     * @param {boolean} moving - 是否在移动中
     */
    update(dt, moving = true) {
        if (!moving) {
            this.currentFrame = 0;
            this.elapsed = 0;
            return;
        }
        this.elapsed += dt;
        if (this.elapsed >= this.frameDuration) {
            this.elapsed -= this.frameDuration;
            const frames = this.getCurrentFrames();
            this.currentFrame = (this.currentFrame + 1) % frames.length;
        }
    }

    /**
     * 获取当前帧的 Canvas
     */
    getCurrentFrame() {
        const frames = this.getCurrentFrames();
        return frames[this.currentFrame] || frames[0];
    }

    getCurrentFrames() {
        if (Array.isArray(this.sprites)) {
            return this.sprites;
        }
        return this.sprites[this.direction] || Object.values(this.sprites)[0];
    }

    reset() {
        this.currentFrame = 0;
        this.elapsed = 0;
    }
}