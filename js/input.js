/**
 * 输入管理模块
 * 处理键盘按键状态
 */

export class InputManager {
    constructor() {
        /** @type {Set<string>} 当前按下的键 */
        this.keysDown = new Set();

        /** @type {Set<string>} 本帧新按下的键 */
        this.keysPressed = new Set();

        /** @type {Set<string>} 本帧释放的键 */
        this.keysReleased = new Set();

        this._onKeyDown = this._onKeyDown.bind(this);
        this._onKeyUp = this._onKeyUp.bind(this);

        window.addEventListener('keydown', this._onKeyDown);
        window.addEventListener('keyup', this._onKeyUp);
    }

    _onKeyDown(e) {
        const key = e.key.toLowerCase();
        // 阻止方向键和空格的默认行为（页面滚动等）
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
            e.preventDefault();
        }
        if (!this.keysDown.has(key)) {
            this.keysPressed.add(key);
        }
        this.keysDown.add(key);
    }

    _onKeyUp(e) {
        const key = e.key.toLowerCase();
        this.keysDown.delete(key);
        this.keysReleased.add(key);
    }

    /**
     * 是否正在按住某键
     */
    isDown(key) {
        return this.keysDown.has(key.toLowerCase());
    }

    /**
     * 本帧是否刚按下某键（只触发一次）
     */
    isPressed(key) {
        return this.keysPressed.has(key.toLowerCase());
    }

    /**
     * 本帧是否刚释放某键
     */
    isReleased(key) {
        return this.keysReleased.has(key.toLowerCase());
    }

    /**
     * 获取移动方向向量（WASD / 方向键）
     * @returns {{ x: number, y: number }}
     */
    getDirection() {
        let x = 0;
        let y = 0;
        if (this.isDown('a') || this.isDown('arrowleft')) x -= 1;
        if (this.isDown('d') || this.isDown('arrowright')) x += 1;
        if (this.isDown('w') || this.isDown('arrowup')) y -= 1;
        if (this.isDown('s') || this.isDown('arrowdown')) y += 1;
        return { x, y };
    }

    /**
     * 每帧结束时调用，清除单帧状态
     */
    update() {
        this.keysPressed.clear();
        this.keysReleased.clear();
    }

    /**
     * 销毁，移除事件监听
     */
    destroy() {
        window.removeEventListener('keydown', this._onKeyDown);
        window.removeEventListener('keyup', this._onKeyUp);
    }
}