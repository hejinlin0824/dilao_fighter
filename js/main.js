/**
 * 地牢勇士 - 入口文件
 * 初始化游戏实例并启动
 */

import { Game } from './game.js';

// 等待 DOM 加载完成
document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) {
        console.error('[地牢勇士] 找不到 Canvas 元素');
        return;
    }

    // 创建游戏实例
    const game = new Game(canvas);

    // 初始化 UI 绑定
    game.initUI();

    // 首次调整画布尺寸
    game.resize();

    // 监听窗口大小变化
    window.addEventListener('resize', () => {
        game.resize();
    });

    // 启动游戏循环（此时处于菜单状态，等待玩家点击开始）
    game.start();

    // 暴露到全局方便调试
    if (typeof window !== 'undefined') {
        window.__game = game;
    }

    console.log('[地牢勇士] 脚手架已加载，等待开始游戏...');
});