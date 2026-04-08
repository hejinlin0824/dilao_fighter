/**
 * UI 管理模块
 * 负责 DOM 显隐、界面初始化、面板构建
 */

import { ITEMS, ITEM_TYPE, QUEST_TEMPLATES, CUSTOMIZE } from './data.js';
import { createPlayerSprites } from './sprite.js';

export class UIManager {
    /**
     * @param {import('./game.js').Game} game - Game 实例引用
     */
    constructor(game) {
        this.game = game;
        this._customizeDirty = true;

        // 缓存面板 DOM 引用
        this._panels = {
            inventory: document.getElementById('inventory-panel'),
            quest: document.getElementById('quest-panel'),
            shop: document.getElementById('shop-panel'),
        };

        // 用事件委托绑定面板按钮点击
        this._bindPanelDelegation();
    }

    /** 绑定面板内按钮的事件委托 */
    _bindPanelDelegation() {
        var self = this;

        // 背包面板
        var invBody = document.getElementById('panel-body');
        if (invBody) {
            invBody.addEventListener('click', function(e) {
                var btn = e.target.closest('[data-action]');
                if (!btn) return;
                var action = btn.getAttribute('data-action');
                var itemId = btn.getAttribute('data-item-id');
                if (action === 'equip') self.game._equipWeapon(itemId);
                else if (action === 'use') self.game._useItem(itemId);
                else if (action === 'drop') self.game._dropItem(itemId);
            });
        }

        // 任务面板
        var questBody = document.getElementById('panel-body2');
        if (questBody) {
            questBody.addEventListener('click', function(e) {
                var btn = e.target.closest('[data-action]');
                if (!btn) return;
                var action = btn.getAttribute('data-action');
                var questId = btn.getAttribute('data-quest-id');
                if (action === 'accept') self.game._acceptQuest(questId);
                else if (action === 'claim') self.game._claimQuest(questId);
            });
        }

        // 商店面板
        var shopBody = document.getElementById('panel-body3');
        if (shopBody) {
            shopBody.addEventListener('click', function(e) {
                var btn = e.target.closest('[data-action]');
                if (!btn) return;
                var action = btn.getAttribute('data-action');
                var itemId = btn.getAttribute('data-item-id');
                if (action === 'buy') self.game._buyItem(itemId);
            });
        }
    }

    /** 初始化主菜单按钮绑定 */
    initUI() {
        var self = this;
        var game = this.game;

        var btn = document.getElementById('btn-start');
        if (btn) btn.onclick = function() {
            game.state = 5; // STATE.CUSTOMIZE
            self.showScreen('customize-screen');
            self.hideScreen('start-screen');
            self._customizeDirty = true;
        };

        var btnC = document.getElementById('btn-customize-ok');
        if (btnC) btnC.onclick = function() { game._startGame(); };

        var btnBack = document.getElementById('btn-back-menu');
        if (btnBack) btnBack.onclick = function() {
            game.state = 0; // STATE.MENU
            self.showScreen('start-screen');
            self.hideScreen('customize-screen');
        };

        var btnRetry = document.getElementById('btn-retry');
        if (btnRetry) btnRetry.onclick = function() { game._returnToHall(); };
    }

    /** 显示指定屏幕 */
    showScreen(id) {
        var el = document.getElementById(id);
        if (el) el.classList.remove('hidden');
    }

    /** 隐藏指定屏幕 */
    hideScreen(id) {
        var el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    }

    /** 渲染自定义角色预览 */
    renderCustomizePreview() {
        var c = document.getElementById('customize-preview');
        if (!c) return;
        var ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, c.width, c.height);
        var sprites = createPlayerSprites(this.game.customize);
        var frame = sprites.down[0];
        ctx.drawImage(frame, c.width / 2 - frame.width / 2, c.height / 2 - frame.height / 2);
    }

    /** 绑定自定义选项按钮（有脏标记，避免重复构建） */
    bindCustomizeOptions() {
        if (!this._customizeDirty) return;
        this._customizeDirty = false;

        var self = this;
        var map = { hairStyle: 'hairStyles', hairColor: 'hairColors', skinColor: 'skinColors', shirtColor: 'shirtColors' };

        Object.keys(map).forEach(function(g) {
            var container = document.getElementById('opt-' + g);
            if (!container) return;
            container.innerHTML = '';

            CUSTOMIZE[map[g]].forEach(function(opt) {
                var btn = document.createElement('button');
                btn.className = 'opt-btn' + (self.game.customize[g] === opt.id ? ' active' : '');
                if (g === 'hairStyle') {
                    btn.textContent = opt.name;
                } else {
                    btn.style.background = opt.id;
                    btn.style.width = '32px';
                    btn.style.height = '32px';
                    btn.style.border = '2px solid ' + (self.game.customize[g] === opt.id ? '#f1c40f' : '#555');
                    btn.title = opt.name;
                }
                btn.onclick = function(e) {
                    e.stopPropagation();
                    self.game.customize[g] = opt.id;
                    self._customizeDirty = true;
                };
                container.appendChild(btn);
            });
        });

        this.renderCustomizePreview();
    }

    /** 关闭所有面板 */
    closeAllPanels() {
        this.game.openPanel = null;
        this.game.shopData = null;
        if (this._panels.inventory) this._panels.inventory.classList.add('hidden');
        if (this._panels.quest) this._panels.quest.classList.add('hidden');
        if (this._panels.shop) this._panels.shop.classList.add('hidden');
    }

    /** 构建背包面板 */
    buildInventoryUI() {
        var el = document.getElementById('panel-body');
        if (!el) return;

        var game = this.game;
        var html = '<h3>背包</h3><div class="inv-grid">';
        if (game.inventory.length === 0) html += '<p class="empty-hint">空空如也</p>';

        game.inventory.forEach(function(inv) {
            var item = ITEMS[inv.itemId];
            if (!item) return;
            var eq = game.equippedWeapon === inv.itemId;
            html += '<div class="inv-item' + (eq ? ' equipped' : '') + '">'
                + '<div class="inv-name">' + item.name + (inv.count > 1 ? ' x' + inv.count : '') + '</div>'
                + '<div class="inv-desc">' + item.desc + '</div>';
            if (item.type === ITEM_TYPE.WEAPON) {
                html += '<div class="inv-stat">攻击+' + item.attack + '</div>'
                    + '<button class="panel-btn" data-action="equip" data-item-id="' + inv.itemId + '">装备</button>';
            }
            if (item.type === ITEM_TYPE.CONSUMABLE) {
                html += '<button class="panel-btn" data-action="use" data-item-id="' + inv.itemId + '">使用</button>';
            }
            if (item.type === ITEM_TYPE.MATERIAL) {
                html += '<div class="inv-stat">售价:' + item.price + 'G</div>';
            }
            html += '<button class="panel-btn btn-drop" data-action="drop" data-item-id="' + inv.itemId + '">丢弃</button></div>';
        });

        html += '</div>';
        if (game.equippedWeapon && ITEMS[game.equippedWeapon]) {
            html += '<div class="equip-info">武器: ' + ITEMS[game.equippedWeapon].name + ' (攻击+' + ITEMS[game.equippedWeapon].attack + ')</div>';
        }

        el.innerHTML = html;
        if (this._panels.inventory) this._panels.inventory.classList.remove('hidden');
        if (this._panels.quest) this._panels.quest.classList.add('hidden');
        if (this._panels.shop) this._panels.shop.classList.add('hidden');
    }

    /** 构建任务面板 */
    buildQuestUI() {
        var el = document.getElementById('panel-body2');
        if (!el) return;

        var game = this.game;
        var html = '<h3>任务</h3>';

        if (game.activeQuestId) {
            var q = game._findQ(game.activeQuestId);
            if (q) {
                html += '<div class="quest-item active' + (q.completed ? ' completed' : '') + '">'
                    + '<div class="quest-name">' + q.name + '</div>'
                    + '<div class="quest-desc">' + q.desc + '</div>'
                    + '<div class="quest-progress">' + q.progress + '/' + q.targetCount + '</div>'
                    + '<div class="quest-reward">' + q.goldReward + 'G ' + q.expReward + 'EXP</div>';
                if (q.completed && !q.claimed && game.state === 1) { // STATE.HALL
                    html += '<button class="panel-btn btn-claim" data-action="claim" data-quest-id="' + q.id + '">领取奖励</button>';
                }
                html += '</div>';
            }
        } else {
            html += '<p class="empty-hint">当前没有任务</p>';
        }

        html += '<h3 style="margin-top:16px">可接任务</h3>';
        QUEST_TEMPLATES.forEach(function(t) {
            if (game._findQ(t.id)) return;
            html += '<div class="quest-item">'
                + '<div class="quest-name">' + t.name + '</div>'
                + '<div class="quest-desc">' + t.desc + '</div>'
                + '<div class="quest-reward">' + t.goldReward + 'G ' + t.expReward + 'EXP</div>';
            if (!game.activeQuestId) {
                html += '<button class="panel-btn" data-action="accept" data-quest-id="' + t.id + '">接取</button>';
            }
            html += '</div>';
        });

        el.innerHTML = html;
        if (this._panels.quest) this._panels.quest.classList.remove('hidden');
        if (this._panels.inventory) this._panels.inventory.classList.add('hidden');
        if (this._panels.shop) this._panels.shop.classList.add('hidden');
    }

    /** 构建商店面板 */
    buildShopUI() {
        var el = document.getElementById('panel-body3');
        if (!el || !this.game.shopData) return;

        var game = this.game;
        var shopData = game.shopData;
        var html = '<h3>' + shopData.name + '</h3><div class="shop-gold">金币: ' + game.gold + 'G</div>';

        shopData.items.forEach(function(itemId) {
            var item = ITEMS[itemId];
            if (!item) return;
            html += '<div class="shop-item">'
                + '<div class="shop-name">' + item.name + '</div>'
                + '<div class="shop-desc">' + item.desc + '</div>';
            if (item.attack) html += '<div class="shop-stat">攻击+' + item.attack + '</div>';
            if (item.heal) html += '<div class="shop-stat">恢复+' + item.heal + 'HP</div>';
            if (item.mpRestore) html += '<div class="shop-stat">恢复+' + item.mpRestore + 'MP</div>';
            html += '<div class="shop-price">' + item.price + 'G</div>'
                + '<button class="panel-btn' + (game.gold < item.price ? ' disabled' : '') + '" data-action="buy" data-item-id="' + itemId + '">购买</button>'
                + '</div>';
        });

        el.innerHTML = html;
        if (this._panels.shop) this._panels.shop.classList.remove('hidden');
        if (this._panels.inventory) this._panels.inventory.classList.add('hidden');
        if (this._panels.quest) this._panels.quest.classList.add('hidden');
    }
}