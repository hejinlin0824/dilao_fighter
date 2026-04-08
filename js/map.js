/**
 * 地图模块
 * 地牢随机生成：房间 + 走廊算法
 */

import { randInt, randFloat } from './utils.js';

/**
 * 瓦片类型常量
 */
export const TILE = {
    VOID: 0,      // 虚空（不可通行，不可见）
    FLOOR: 1,     // 地板
    WALL: 2,      // 墙壁（不可通行）
    STAIRS: 3,    // 下楼梯
    DOOR: 4,      // 门
};

export class GameMap {
    /**
     * @param {number} width - 地图宽度（瓦片数）
     * @param {number} height - 地图高度（瓦片数）
     * @param {number} tileSize - 每个瓦片的像素尺寸
     */
    constructor(width = 50, height = 40, tileSize = 48) {
        this.width = width;
        this.height = height;
        this.tileSize = tileSize;

        /** 瓦片数据二维数组 */
        this.tiles = [];

        /** 房间列表 */
        this.rooms = [];

        /** 楼梯位置 { col, row } */
        this.stairsPos = null;

        /** 玩家出生位置 { col, row } */
        this.spawnPos = null;

        /** 像素尺寸 */
        this.pixelWidth = width * tileSize;
        this.pixelHeight = height * tileSize;
    }

    /**
     * 生成地牢
     * @param {number} floor - 楼层数（影响难度和房间数）
     */
    generate(floor = 1) {
        // 初始化为虚空
        this.tiles = Array.from({ length: this.height }, () =>
            new Array(this.width).fill(TILE.VOID)
        );
        this.rooms = [];
        this.stairsPos = null;
        this.spawnPos = null;

        // 根据楼层调整参数
        const roomCount = Math.min(5 + floor, 12);
        const minRoomSize = 4;
        const maxRoomSize = 8;

        // 生成房间
        for (let attempt = 0; attempt < 200 && this.rooms.length < roomCount; attempt++) {
            const w = randInt(minRoomSize, maxRoomSize);
            const h = randInt(minRoomSize, maxRoomSize);
            const x = randInt(1, this.width - w - 1);
            const y = randInt(1, this.height - h - 1);

            const room = { x, y, w, h, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2) };

            // 检查是否与已有房间重叠（含间距）
            if (this._roomOverlaps(room, 1)) continue;

            this.rooms.push(room);
            this._carveRoom(room);
        }

        // 如果没生成出房间，生成一个默认大房间
        if (this.rooms.length === 0) {
            const room = { x: 5, y: 5, w: 10, h: 8, cx: 10, cy: 9 };
            this.rooms.push(room);
            this._carveRoom(room);
        }

        // 连接房间（L形走廊）
        for (let i = 1; i < this.rooms.length; i++) {
            this._connectRooms(this.rooms[i - 1], this.rooms[i]);
        }

        // 设置出生点（第一个房间中心）
        this.spawnPos = { col: this.rooms[0].cx, row: this.rooms[0].cy };

        // 设置楼梯（最后一个房间中心）
        const lastRoom = this.rooms[this.rooms.length - 1];
        this.stairsPos = { col: lastRoom.cx, row: lastRoom.cy };
        this.tiles[this.stairsPos.row][this.stairsPos.col] = TILE.STAIRS;

        return this;
    }

    /**
     * 检查房间是否与已有房间重叠
     */
    _roomOverlaps(room, padding) {
        for (const r of this.rooms) {
            if (
                room.x - padding < r.x + r.w &&
                room.x + room.w + padding > r.x &&
                room.y - padding < r.y + r.h &&
                room.y + room.h + padding > r.y
            ) {
                return true;
            }
        }
        return false;
    }

    /**
     * 挖出房间（填地板 + 围墙）
     */
    _carveRoom(room) {
        for (let y = room.y; y < room.y + room.h; y++) {
            for (let x = room.x; x < room.x + room.w; x++) {
                this.tiles[y][x] = TILE.FLOOR;
            }
        }
    }

    /**
     * 连接两个房间（L形走廊）
     */
    _connectRooms(a, b) {
        let cx = a.cx;
        let cy = a.cy;
        const tx = b.cx;
        const ty = b.cy;

        // 随机选择先水平还是先垂直
        if (Math.random() < 0.5) {
            this._carveHCorridor(cx, tx, cy);
            this._carveVCorridor(cy, ty, tx);
        } else {
            this._carveVCorridor(cy, ty, cx);
            this._carveHCorridor(cx, tx, ty);
        }
    }

    /**
     * 挖水平走廊
     */
    _carveHCorridor(x1, x2, y) {
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        for (let x = minX; x <= maxX; x++) {
            if (y >= 0 && y < this.height && x >= 0 && x < this.width) {
                if (this.tiles[y][x] === TILE.VOID) {
                    this.tiles[y][x] = TILE.FLOOR;
                }
            }
        }
    }

    /**
     * 挖垂直走廊
     */
    _carveVCorridor(y1, y2, x) {
        const minY = Math.min(y1, y2);
        const maxY = Math.max(y1, y2);
        for (let y = minY; y <= maxY; y++) {
            if (y >= 0 && y < this.height && x >= 0 && x < this.width) {
                if (this.tiles[y][x] === TILE.VOID) {
                    this.tiles[y][x] = TILE.FLOOR;
                }
            }
        }
    }

    /**
     * 判断指定瓦片是否为实心（不可通行）
     */
    isSolid(col, row) {
        // 越界视为实心
        if (col < 0 || col >= this.width || row < 0 || row >= this.height) return true;
        const tile = this.tiles[row][col];
        return tile === TILE.VOID || tile === TILE.WALL;
    }

    /**
     * 获取指定位置的瓦片类型
     */
    getTile(col, row) {
        if (col < 0 || col >= this.width || row < 0 || row >= this.height) return TILE.VOID;
        return this.tiles[row][col];
    }

    /**
     * 判断位置是否是楼梯
     */
    isStairs(col, row) {
        return this.stairsPos &&
            this.stairsPos.col === col &&
            this.stairsPos.row === row;
    }

    /**
     * 获取地板瓦片变体（用于视觉多样性）
     */
    getFloorVariant(col, row) {
        return (col + row) % 2 === 0 ? 1 : 2;
    }

    /**
     * 在指定房间中获取一个随机地板位置
     */
    getRandomFloorInRoom(roomIndex) {
        const room = this.rooms[roomIndex];
        if (!room) return null;
        let attempts = 0;
        while (attempts < 50) {
            const col = randInt(room.x + 1, room.x + room.w - 2);
            const row = randInt(room.y + 1, room.y + room.h - 2);
            if (this.tiles[row][col] === TILE.FLOOR) {
                return { col, row };
            }
            attempts++;
        }
        return { col: room.cx, row: room.cy };
    }

    /**
     * 获取所有非第一个房间中的随机地板位置（用于放敌人）
     */
    getEnemySpawnPoints(count) {
        const points = [];
        for (let i = 1; i < this.rooms.length && points.length < count; i++) {
            const room = this.rooms[i];
            // 每个房间放 1-3 个敌人
            const perRoom = randInt(1, Math.min(3, count - points.length));
            for (let j = 0; j < perRoom; j++) {
                const pos = this.getRandomFloorInRoom(i);
                if (pos) {
                    points.push({
                        col: pos.col,
                        row: pos.row,
                        roomIndex: i,
                    });
                }
            }
        }
        return points;
    }

    /**
     * 自动给地板周围补墙（简化处理：void旁边不补，只标记边缘）
     */
    addWalls() {
        // 对所有FLOOR瓦片，检查四周是否有VOID，如果是则不改变（保持简洁）
        // 实际碰撞由 isSolid 处理 VOID 即可
    }
}