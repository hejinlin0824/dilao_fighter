/**
 * 摄像机模块
 * 跟随玩家，限制在地图边界内
 */

import { lerp, clamp } from './utils.js';

export class Camera {
    /**
     * @param {number} viewWidth - 视口宽度（像素）
     * @param {number} viewHeight - 视口高度（像素）
     * @param {number} mapWidth - 地图宽度（像素）
     * @param {number} mapHeight - 地图高度（像素）
     */
    constructor(viewWidth, viewHeight, mapWidth, mapHeight) {
        this.viewWidth = viewWidth;
        this.viewHeight = viewHeight;
        this.mapWidth = mapWidth;
        this.mapHeight = mapHeight;

        /** 摄像机左上角坐标 */
        this.x = 0;
        this.y = 0;

        /** 跟踪目标 */
        this.targetX = 0;
        this.targetY = 0;

        /** 平滑跟随系数 (0~1, 越大越快) */
        this.smoothing = 0.1;

        /** 是否启用平滑 */
        this.smooth = true;

        /** 视口缩放比例 */
        this.scale = 1;
    }

    /**
     * 设置地图尺寸（切换楼层时调用）
     */
    setMapSize(w, h) {
        this.mapWidth = w;
        this.mapHeight = h;
    }

    /**
     * 设置视口尺寸（窗口缩放时调用）
     */
    setViewSize(w, h) {
        this.viewWidth = w;
        this.viewHeight = h;
    }

    /**
     * 跟随目标
     * @param {number} x - 目标中心x
     * @param {number} y - 目标中心y
     */
    follow(x, y) {
        // 摄像机中心对准目标
        this.targetX = x - this.viewWidth / (2 * this.scale);
        this.targetY = y - this.viewHeight / (2 * this.scale);
    }

    /**
     * 每帧更新
     * @param {number} dt - 帧间隔(ms)
     */
    update(dt) {
        if (this.smooth) {
            this.x = lerp(this.x, this.targetX, this.smoothing);
            this.y = lerp(this.y, this.targetY, this.smoothing);
        } else {
            this.x = this.targetX;
            this.y = this.targetY;
        }

        // 限制在地图边界内
        this.x = clamp(this.x, 0, Math.max(0, this.mapWidth - this.viewWidth / this.scale));
        this.y = clamp(this.y, 0, Math.max(0, this.mapHeight - this.viewHeight / this.scale));
    }

    /**
     * 世界坐标转屏幕坐标
     */
    worldToScreen(wx, wy) {
        return {
            x: (wx - this.x) * this.scale,
            y: (wy - this.y) * this.scale,
        };
    }

    /**
     * 屏幕坐标转世界坐标
     */
    screenToWorld(sx, sy) {
        return {
            x: sx / this.scale + this.x,
            y: sy / this.scale + this.y,
        };
    }

    /**
     * 判断世界坐标是否在可视范围内
     */
    isVisible(wx, wy, margin = 64) {
        const sx = (wx - this.x) * this.scale;
        const sy = (wy - this.y) * this.scale;
        return (
            sx >= -margin &&
            sx <= this.viewWidth + margin &&
            sy >= -margin &&
            sy <= this.viewHeight + margin
        );
    }

    /**
     * 应用摄像机变换到 Canvas 上下文
     */
    applyTransform(ctx) {
        ctx.setTransform(this.scale, 0, 0, this.scale, -this.x * this.scale, -this.y * this.scale);
    }

    /**
     * 重置 Canvas 变换
     */
    resetTransform(ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
}