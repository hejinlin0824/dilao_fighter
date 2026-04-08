/**
 * 工具函数模块
 */

/**
 * 生成指定范围的随机整数 [min, max]
 */
export function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * 生成指定范围的随机浮点数 [min, max)
 */
export function randFloat(min, max) {
    return Math.random() * (max - min) + min;
}

/**
 * 两点间距离
 */
export function distance(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
}

/**
 * 矩形碰撞检测 (AABB)
 */
export function rectIntersect(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

/**
 * 限制值在范围内
 */
export function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

/**
 * 线性插值
 */
export function lerp(a, b, t) {
    return a + (b - a) * t;
}

/**
 * 深拷贝
 */
export function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

/**
 * 简单的帧率计算器
 */
export class FPSCounter {
    constructor() {
        this.frames = 0;
        this.lastTime = performance.now();
        this.fps = 0;
    }

    tick() {
        this.frames++;
        const now = performance.now();
        if (now - this.lastTime >= 1000) {
            this.fps = this.frames;
            this.frames = 0;
            this.lastTime = now;
        }
        return this.fps;
    }
}

/**
 * 简单的事件总线（发布/订阅）
 */
export class EventBus {
    constructor() {
        this._listeners = {};
    }

    on(event, callback) {
        if (!this._listeners[event]) {
            this._listeners[event] = [];
        }
        this._listeners[event].push(callback);
        return () => this.off(event, callback);
    }

    off(event, callback) {
        if (!this._listeners[event]) return;
        this._listeners[event] = this._listeners[event].filter(cb => cb !== callback);
    }

    emit(event, ...args) {
        if (!this._listeners[event]) return;
        for (const cb of this._listeners[event]) {
            cb(...args);
        }
    }
}

/**
 * 延迟工具
 */
export function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}