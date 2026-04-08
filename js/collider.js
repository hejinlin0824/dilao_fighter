/**
 * 碰撞检测模块
 * 基于地图瓦片的碰撞系统
 */

import { clamp } from './utils.js';

export class Collider {
    /**
     * @param {import('./map.js').GameMap} gameMap - 地图实例
     */
    constructor(gameMap) {
        this.map = gameMap;
    }

    /**
     * 检测某个矩形区域是否与实心瓦片碰撞
     * @param {number} x - 矩形左上角x（世界像素坐标）
     * @param {number} y - 矩形左上角y
     * @param {number} w - 宽度
     * @param {number} h - 高度
     * @returns {boolean}
     */
    isSolid(x, y, w, h) {
        const ts = this.map.tileSize;
        // 计算可能碰撞的瓦片范围
        const startCol = Math.floor(x / ts);
        const endCol = Math.floor((x + w - 1) / ts);
        const startRow = Math.floor(y / ts);
        const endRow = Math.floor((y + h - 1) / ts);

        for (let row = startRow; row <= endRow; row++) {
            for (let col = startCol; col <= endCol; col++) {
                if (this.map.isSolid(col, row)) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * 移动实体并处理碰撞（分轴滑动）
     * @param {{ x: number, y: number, w: number, h: number }} entity - 实体碰撞盒
     * @param {number} dx - x方向移动量
     * @param {number} dy - y方向移动量
     * @returns {{ x: number, y: number, collidedX: boolean, collidedY: boolean }}
     */
    moveAndCollide(entity, dx, dy) {
        let { x, y, w, h } = entity;
        let collidedX = false;
        let collidedY = false;

        // X 轴移动
        if (dx !== 0) {
            const newX = x + dx;
            if (!this.isSolid(newX, y, w, h)) {
                x = newX;
            } else {
                collidedX = true;
                // 尝试贴墙滑动
                if (dx > 0) {
                    x = Math.floor((x + w + dx) / this.map.tileSize) * this.map.tileSize - w;
                } else {
                    x = Math.ceil((x + dx) / this.map.tileSize) * this.map.tileSize;
                }
            }
        }

        // Y 轴移动
        if (dy !== 0) {
            const newY = y + dy;
            if (!this.isSolid(x, newY, w, h)) {
                y = newY;
            } else {
                collidedY = true;
                if (dy > 0) {
                    y = Math.floor((y + h + dy) / this.map.tileSize) * this.map.tileSize - h;
                } else {
                    y = Math.ceil((y + dy) / this.map.tileSize) * this.map.tileSize;
                }
            }
        }

        return { x, y, collidedX, collidedY };
    }

    /**
     * 检测两个实体是否碰撞（AABB）
     */
    static entityCollision(a, b) {
        return (
            a.x < b.x + b.w &&
            a.x + a.w > b.x &&
            a.y < b.y + b.h &&
            a.y + a.h > b.y
        );
    }

    /**
     * 获取某个瓦片坐标处的碰撞信息
     * @param {number} col
     * @param {number} row
     * @returns {{ solid: boolean, col: number, row: number }}
     */
    getTileInfo(col, row) {
        return {
            solid: this.map.isSolid(col, row),
            col,
            row,
        };
    }
}