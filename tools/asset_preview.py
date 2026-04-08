#!/usr/bin/env python3
"""
地牢勇士 - 素材预览工具
在服务器上运行后，用浏览器打开生成的 HTML 文件即可预览地图/精灵等素材。

用法：
    cd /home/ubuntu/home/vibe-coding/dilao_fighter
    python3 tools/asset_preview.py [--port 8765]

功能：
    1. 预览随机生成的地牢地图
    2. 预览像素精灵（玩家、史莱姆、骷髅）
    3. 重新生成按钮
"""

import http.server
import json
import os
import random
import socketserver
import sys
import webbrowser
import argparse

# ============ 地图生成器（与 JS 版逻辑一致）============

TILE_VOID = 0
TILE_FLOOR = 1
TILE_WALL = 2
TILE_STAIRS = 3

TILE_COLORS = {
    TILE_VOID: '#0a0a1a',
    TILE_FLOOR_1: '#3d3d5c',
    TILE_FLOOR_2: '#353555',
    TILE_WALL: '#5c5c7a',
    TILE_STAIRS: '#f1c40f',
}


def generate_dungeon(width=50, height=40, room_count=8, seed=None):
    """生成地牢地图，返回瓦片数组和房间列表"""
    if seed is not None:
        random.seed(seed)

    tiles = [[TILE_VOID] * width for _ in range(height)]
    rooms = []

    for _ in range(300):
        if len(rooms) >= room_count:
            break
        w = random.randint(4, 8)
        h = random.randint(4, 8)
        x = random.randint(1, width - w - 1)
        y = random.randint(1, height - h - 1)
        room = {'x': x, 'y': y, 'w': w, 'h': h,
                'cx': x + w // 2, 'cy': y + h // 2}

        # 检查重叠
        overlap = False
        for r in rooms:
            if (room['x'] - 1 < r['x'] + r['w'] and
                room['x'] + room['w'] + 1 > r['x'] and
                room['y'] - 1 < r['y'] + r['h'] and
                room['y'] + room['h'] + 1 > r['y']):
                overlap = True
                break
        if overlap:
            continue

        rooms.append(room)
        for ry in range(y, y + h):
            for rx in range(x, x + w):
                tiles[ry][rx] = TILE_FLOOR

    if not rooms:
        room = {'x': 5, 'y': 5, 'w': 10, 'h': 8, 'cx': 10, 'cy': 9}
        rooms.append(room)
        for ry in range(room['y'], room['y'] + room['h']):
            for rx in range(room['x'], room['x'] + room['w']):
                tiles[ry][rx] = TILE_FLOOR

    # 连接房间
    for i in range(1, len(rooms)):
        a, b = rooms[i - 1], rooms[i]
        cx, cy = a['cx'], a['cy']
        tx, ty = b['cx'], b['cy']
        if random.random() < 0.5:
            _carve_h(tiles, cx, tx, cy, width, height)
            _carve_v(tiles, cy, ty, tx, width, height)
        else:
            _carve_v(tiles, cy, ty, cx, width, height)
            _carve_h(tiles, cx, tx, ty, width, height)

    # 楼梯
    last = rooms[-1]
    tiles[last['cy']][last['cx']] = TILE_STAIRS

    return tiles, rooms


def _carve_h(tiles, x1, x2, y, w, h):
    for x in range(min(x1, x2), max(x1, x2) + 1):
        if 0 <= y < h and 0 <= x < w and tiles[y][x] == TILE_VOID:
            tiles[y][x] = TILE_FLOOR


def _carve_v(tiles, y1, y2, x, w, h):
    for y in range(min(y1, y2), max(y1, y2) + 1):
        if 0 <= y < h and 0 <= x < w and tiles[y][x] == TILE_VOID:
            tiles[y][x] = TILE_FLOOR


def tiles_to_pixel_data(tiles, pixel_size=4):
    """将瓦片地图转为像素数据（用于Canvas渲染）"""
    rows = len(tiles)
    cols = len(tiles[0]) if rows > 0 else 0
    pixels = []
    for r in range(rows):
        row_data = []
        for c in range(cols):
            tile = tiles[r][c]
            if tile == TILE_VOID:
                color = TILE_COLORS[TILE_VOID]
            elif tile == TILE_STAIRS:
                color = TILE_COLORS[TILE_STAIRS]
            elif tile == TILE_WALL:
                color = TILE_COLORS[TILE_WALL]
            else:
                color = TILE_COLORS[f'TILE_FLOOR_{(c + r) % 2 + 1}']
            row_data.append(color)
        pixels.append(row_data)
    return pixels


# ============ 精灵数据（与 JS 版对应）============

PLAYER_FRAMES = {
    'down': [
        # frame 0
        [
            "................",
            ".....XXXXXX.....",
            "....XXXXXXXX....",
            ".....SSSSSS.....",
            ".....SSSSSS.....",
            ".....BBBBBB.....",
            "....BBBBBBBB....",
            "....BBBBBBBB....",
            "....BBBBBBBB....",
            ".....BBBBBB.....",
            ".....PPPPPP.....",
            "....PP....PP....",
            "....OO....OO....",
            "................",
            "................",
            "................",
        ],
        # frame 1
        [
            "................",
            ".....XXXXXX.....",
            "....XXXXXXXX....",
            ".....SSSSSS.....",
            ".....SSSSSS.....",
            ".....BBBBBB.....",
            "....BBBBBBBB....",
            "....BBBBBBBB....",
            "....BBBBBBBB....",
            ".....BBBBBB.....",
            ".....PPPPPP.....",
            "...PPP....PPP...",
            "...OOO....OOO...",
            "................",
            "................",
            "................",
        ],
        # frame 2 (same as 0)
        [
            "................",
            ".....XXXXXX.....",
            "....XXXXXXXX....",
            ".....SSSSSS.....",
            ".....SSSSSS.....",
            ".....BBBBBB.....",
            "....BBBBBBBB....",
            "....BBBBBBBB....",
            "....BBBBBBBB....",
            ".....BBBBBB.....",
            ".....PPPPPP.....",
            "....PP....PP....",
            "....OO....OO....",
            "................",
            "................",
            "................",
        ],
    ],
}

COLOR_MAP = {
    'X': '#5a3825',  # hair
    'S': '#f5c6a0',  # skin
    'B': '#3498db',  # shirt
    'P': '#2c3e50',  # pants
    'O': '#8b4513',  # boots
    'G': '#2ecc71',  # slime green
    'H': '#82e0aa',  # slime highlight
    'D': '#1a9c54',  # slime shadow
    'W': '#ecf0f1',  # bone white
    'R': '#bdc3c7',  # bone shadow
    'E': '#e74c3c',  # red eye
    'A': '#95a5a6',  # weapon gray
    '.': None,       # transparent
}


def sprite_to_base64(sprite_lines, pixel_size=6):
    """将精灵文本转为 base64 PNG 数据URL"""
    import base64
    import struct
    import zlib

    h = len(sprite_lines)
    w = len(sprite_lines[0]) if h > 0 else 0
    pw = w * pixel_size
    ph = h * pixel_size

    # 构建 RGBA 像素数据
    raw = bytearray()
    for y in range(h):
        for py in range(pixel_size):
            for x in range(w):
                ch = sprite_lines[y][x] if x < len(sprite_lines[y]) else '.'
                color = COLOR_MAP.get(ch)
                if color:
                    r = int(color[1:3], 16)
                    g = int(color[3:5], 16)
                    b = int(color[5:7], 16)
                    for _ in range(pixel_size):
                        raw.extend([r, g, b, 255])
                else:
                    for _ in range(pixel_size):
                        raw.extend([0, 0, 0, 0])

    # 生成 PNG
    def make_png(width, height, rgba_data):
        def chunk(ctype, data):
            c = ctype + data
            crc = struct.pack('>I', zlib.crc32(c) & 0xffffffff)
            return struct.pack('>I', len(data)) + c + crc

        sig = b'\x89PNG\r\n\x1a\n'
        ihdr = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
        raw_rows = b''
        for y in range(height):
            raw_rows += b'\x00' + rgba_data[y * width * 4:(y + 1) * width * 4]
        compressed = zlib.compress(raw_rows)
        return sig + chunk(b'IHDR', ihdr) + chunk(b'IDAT', compressed) + chunk(b'IEND', b'')

    png_data = make_png(pw, ph, bytes(raw))
    b64 = base64.b64encode(png_data).decode('ascii')
    return f'data:image/png;base64,{b64}'


# ============ HTTP 服务 ============

class AssetHandler(http.server.SimpleHTTPRequestHandler):
    """处理素材预览请求"""

    def do_GET(self):
        if self.path == '/' or self.path == '/index.html':
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.end_headers()
            html = self._build_html()
            self.wfile.write(html.encode('utf-8'))
        elif self.path == '/api/map':
            self._send_json(self._gen_map_data())
        elif self.path == '/api/sprites':
            self._send_json(self._gen_sprite_data())
        else:
            self.send_error(404)

    def _send_json(self, data):
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode('utf-8'))

    def _gen_map_data(self):
        tiles, rooms = generate_dungeon(50, 40, room_count=8)
        pixels = tiles_to_pixel_data(tiles)
        spawn = rooms[0] if rooms else None
        stairs = rooms[-1] if rooms else None
        return {
            'width': 50,
            'height': 40,
            'pixels': pixels,
            'rooms': rooms,
            'spawn': spawn,
            'stairs': stairs,
            'roomCount': len(rooms),
        }

    def _gen_sprite_data(self):
        result = {}
        for direction, frames in PLAYER_FRAMES.items():
            result[f'player_{direction}'] = [
                sprite_to_base64(frame) for frame in frames
            ]
        # 史莱姆
        slime_0 = [
            "............",
            "............",
            "............",
            "............",
            "...GGGGGG...",
            "..GGGGGGGG..",
            "..GGGGGGGG..",
            "..GGGGGGGG..",
            "...GGGGGG...",
            "....GDDGG...",
            "............",
            "............",
        ]
        slime_1 = [
            "............",
            "............",
            "............",
            "...GGGGGG...",
            "..GGGGGGGG..",
            ".GGGGGGGGGG.",
            ".GGGGGGGGGG.",
            ".GGGGGGGGGG.",
            "..GGGGGGGG..",
            "...GDDGG....",
            "............",
            "............",
        ]
        result['slime'] = [sprite_to_base64(slime_0), sprite_to_base64(slime_1)]

        # 骷髅
        skeleton_0 = [
            "......WWWW......",
            "....WWWWWWWW....",
            "....WWWWWWWW....",
            ".....WWWWWW.....",
            "......RRRR......",
            "......RRRR......",
            "......RRRR......",
            "......RRRR......",
            "......RRRR......",
            "......RRRR......",
            "W....RRRR....W..",
            "W....RRRR....A..",
            "W..........A....",
            ".....W...W......",
            ".....W...W......",
            ".....W...W......",
        ]
        result['skeleton'] = [sprite_to_base64(skeleton_0)]
        return result

    def _build_html(self):
        return '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>地牢勇士 - 素材预览工具</title>
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body { background:#111; color:#eee; font-family:'Courier New',monospace; padding:20px; }
h1 { color:#f1c40f; margin-bottom:20px; font-size:24px; }
.section { margin-bottom:30px; }
.section h2 { color:#3498db; margin-bottom:10px; font-size:18px; border-bottom:1px solid #333; padding-bottom:5px; }
canvas { image-rendering:pixelated; border:2px solid #333; background:#0a0a1a; }
.controls { margin:10px 0; }
button {
    padding:8px 20px; background:#2c3e50; color:#fff; border:2px solid #f1c40f;
    cursor:pointer; font-family:inherit; font-size:14px; margin-right:10px;
}
button:hover { background:#f1c40f; color:#2c3e50; }
.info { color:#888; font-size:13px; margin:5px 0; }
.sprite-row { display:flex; gap:20px; align-items:flex-end; flex-wrap:wrap; }
.sprite-item { text-align:center; }
.sprite-item p { font-size:12px; color:#888; margin-top:4px; }
.sprite-item canvas { border:1px solid #444; }
</style>
</head>
<body>
<h1>🏗️ 地牢勇士 - 素材预览工具</h1>

<div class="section">
    <h2>🗺️ 地图预览</h2>
    <div class="controls">
        <button onclick="regenMap()">🔄 重新生成</button>
        <span class="info" id="map-info">房间数: -</span>
    </div>
    <canvas id="map-canvas" width="500" height="400"></canvas>
</div>

<div class="section">
    <h2>🧑 精灵预览</h2>
    <div class="controls">
        <button onclick="loadSprites()">🔄 重新加载</button>
    </div>
    <div class="sprite-row" id="sprite-container"></div>
</div>

<script>
let mapCanvas = document.getElementById('map-canvas');
let mapCtx = mapCanvas.getContext('2d');
mapCtx.imageSmoothingEnabled = false;

const TILE_COLORS = {
    0: '#0a0a1a',
    1: null, // floor, check variant
    2: '#5c5c7a',
    3: '#f1c40f',
};
const FLOOR_1 = '#3d3d5c';
const FLOOR_2 = '#353555';

function drawMap(data) {
    const { width, height, pixels, rooms, spawn, stairs } = data;
    mapCanvas.width = width * 10;
    mapCanvas.height = height * 10;
    const s = 10;

    for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
            const tile = pixels[r][c];
            let color;
            if (tile === FLOOR_1 || tile === FLOOR_2) {
                color = (c + r) % 2 === 0 ? FLOOR_1 : FLOOR_2;
            } else {
                color = tile;
            }
            mapCtx.fillStyle = color;
            mapCtx.fillRect(c * s, r * s, s, s);
        }
    }

    // 标记房间
    mapCtx.strokeStyle = 'rgba(52,152,219,0.4)';
    mapCtx.lineWidth = 1;
    for (const room of rooms) {
        mapCtx.strokeRect(room.x * s, room.y * s, room.w * s, room.h * s);
    }

    // 标记出生点
    if (spawn) {
        mapCtx.fillStyle = '#2ecc71';
        mapCtx.beginPath();
        mapCtx.arc(spawn.cx * s + s/2, spawn.cy * s + s/2, s, 0, Math.PI * 2);
        mapCtx.fill();
    }

    // 标记楼梯
    if (stairs) {
        mapCtx.fillStyle = '#f1c40f';
        mapCtx.font = 'bold 12px monospace';
        mapCtx.textAlign = 'center';
        mapCtx.fillText('▼', stairs.cx * s + s/2, stairs.cy * s + s/2 + 4);
    }

    document.getElementById('map-info').textContent =
        '房间数: ' + rooms.length + ' | 出生: (' + (spawn?.cx??'?') + ',' + (spawn?.cy??'?') + ') | 楼梯: (' + (stairs?.cx??'?') + ',' + (stairs?.cy??'?') + ')';
}

async function regenMap() {
    const resp = await fetch('/api/map');
    const data = await resp.json();
    drawMap(data);
}

async function loadSprites() {
    const resp = await fetch('/api/sprites');
    const data = await resp.json();
    const container = document.getElementById('sprite-container');
    container.innerHTML = '';

    for (const [name, frames] of Object.entries(data)) {
        const item = document.createElement('div');
        item.className = 'sprite-item';

        const label = document.createElement('p');
        label.textContent = name + (frames.length > 1 ? ' (' + frames.length + '帧)' : '');
        item.appendChild(label);

        for (let i = 0; i < frames.length; i++) {
            const img = new Image();
            img.src = frames[i];
            img.style.width = '96px';
            img.style.height = '96px';
            img.style.imageRendering = 'pixelated';
            item.appendChild(img);
        }

        container.appendChild(item);
    }
}

// 初始加载
regenMap();
loadSprites();
</script>
</body>
</html>'''

    def log_message(self, format, *args):
        print(f'[素材预览] {args[0]}')


def find_free_port(port):
    """查找可用端口"""
    with socketserver.TCPServer(('', port), None) as s:
        return port


def main():
    parser = argparse.ArgumentParser(description='地牢勇士 - 素材预览工具')
    parser.add_argument('--port', type=int, default=8765, help='HTTP 服务端口 (默认: 8765)')
    parser.add_argument('--bind', type=str, default='0.0.0.0', help='绑定地址 (默认: 0.0.0.0)')
    args = parser.parse_args()

    os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

    with socketserver.TCPServer((args.bind, args.port), AssetHandler) as httpd:
        print(f'''
╔══════════════════════════════════════════╗
║     地牢勇士 - 素材预览工具               ║
╠══════════════════════════════════════════╣
║  地图预览:  http://localhost:{args.port:<5}       ║
║  重新生成:  点击页面上的"重新生成"按钮      ║
║  停止服务:  Ctrl+C                        ║
╚══════════════════════════════════════════╝
''')
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print('\n[素材预览] 服务已停止')
            httpd.server_close()


if __name__ == '__main__':
    main()