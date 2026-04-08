/**
 * 数据定义模块 - 物品、商店、任务、NPC、角色定制选项
 */

/* ===== 角色定制 ===== */
export const CUSTOMIZE = {
    hairStyles: [
        { id: 'default', name: '短发' },
        { id: 'long', name: '长发' },
        { id: 'spiky', name: '刺头' },
        { id: 'bald', name: '光头' },
    ],
    hairColors: [
        { id: '#5a3825', name: '棕色' },
        { id: '#1a1a1a', name: '黑色' },
        { id: '#c0392b', name: '红色' },
        { id: '#f39c12', name: '金色' },
        { id: '#ecf0f1', name: '银色' },
        { id: '#8e44ad', name: '紫色' },
    ],
    skinColors: [
        { id: '#f5c6a0', name: '白皙' },
        { id: '#d4a574', name: '小麦' },
        { id: '#a0724a', name: '古铜' },
        { id: '#6b4226', name: '深棕' },
    ],
    shirtColors: [
        { id: '#3498db', name: '蓝色' },
        { id: '#e74c3c', name: '红色' },
        { id: '#2ecc71', name: '绿色' },
        { id: '#f39c12', name: '橙色' },
        { id: '#9b59b6', name: '紫色' },
        { id: '#1a1a2e', name: '黑色' },
        { id: '#ecf0f1', name: '白色' },
    ],
};

/* ===== 物品类型 ===== */
export const ITEM_TYPE = {
    WEAPON: 'weapon',
    CONSUMABLE: 'consumable',
    MATERIAL: 'material',
};

/* ===== 物品定义 ===== */
export const ITEMS = {
    // 武器
    wooden_sword: { id: 'wooden_sword', name: '木剑', type: ITEM_TYPE.WEAPON, attack: 3, price: 50, desc: '普通的木剑' },
    iron_sword: { id: 'iron_sword', name: '铁剑', type: ITEM_TYPE.WEAPON, attack: 8, price: 150, desc: '锋利的铁剑' },
    flame_sword: { id: 'flame_sword', name: '烈焰剑', type: ITEM_TYPE.WEAPON, attack: 15, price: 400, desc: '附带火焰之力' },
    dark_blade: { id: 'dark_blade', name: '暗影之刃', type: ITEM_TYPE.WEAPON, attack: 25, price: 1000, desc: '传说级武器' },
    // 消耗品
    hp_potion_s: { id: 'hp_potion_s', name: '小回复药', type: ITEM_TYPE.CONSUMABLE, heal: 30, price: 10, desc: '恢复30HP' },
    hp_potion_m: { id: 'hp_potion_m', name: '中回复药', type: ITEM_TYPE.CONSUMABLE, heal: 80, price: 30, desc: '恢复80HP' },
    hp_potion_l: { id: 'hp_potion_l', name: '大回复药', type: ITEM_TYPE.CONSUMABLE, heal: 200, price: 80, desc: '恢复200HP' },
    mp_potion_s: { id: 'mp_potion_s', name: '小蓝药', type: ITEM_TYPE.CONSUMABLE, mpRestore: 20, price: 15, desc: '恢复20MP' },
    mp_potion_m: { id: 'mp_potion_m', name: '中蓝药', type: ITEM_TYPE.CONSUMABLE, mpRestore: 50, price: 40, desc: '恢复50MP' },
    // 材料
    slime_gel: { id: 'slime_gel', name: '史莱姆凝胶', type: ITEM_TYPE.MATERIAL, price: 5, desc: '史莱姆掉落的凝胶' },
    bone_fragment: { id: 'bone_fragment', name: '骨片', type: ITEM_TYPE.MATERIAL, price: 8, desc: '骷髅掉落的碎骨' },
};

/* ===== 敌人掉落表 ===== */
export const DROP_TABLE = {
    slime: [
        { itemId: 'slime_gel', chance: 0.6, count: [1, 2] },
        { itemId: 'hp_potion_s', chance: 0.15, count: [1, 1] },
    ],
    skeleton: [
        { itemId: 'bone_fragment', chance: 0.5, count: [1, 3] },
        { itemId: 'hp_potion_s', chance: 0.2, count: [1, 1] },
        { itemId: 'mp_potion_s', chance: 0.1, count: [1, 1] },
    ],
};

/* ===== 金币掉落 ===== */
export const GOLD_DROP = {
    slime: [3, 8],
    skeleton: [8, 20],
};

/* ===== 商店数据 ===== */
export const SHOPS = {
    weapon_shop: {
        name: '武器商店',
        npcName: '铁匠·格尔',
        items: ['wooden_sword', 'iron_sword', 'flame_sword', 'dark_blade'],
    },
    consumable_shop: {
        name: '消耗品商店',
        npcName: '药师·莉娜',
        items: ['hp_potion_s', 'hp_potion_m', 'hp_potion_l', 'mp_potion_s', 'mp_potion_m'],
    },
};

/* ===== NPC定义 ===== */
export const NPC_DEFS = {
    blacksmith: {
        id: 'blacksmith',
        name: '铁匠·格尔',
        type: 'shop',
        shopId: 'weapon_shop',
        dialog: ['需要好武器吗？我这里应有尽有！', '这把剑可是上等货色！'],
    },
    pharmacist: {
        id: 'pharmacist',
        name: '药师·莉娜',
        type: 'shop',
        shopId: 'consumable_shop',
        dialog: ['药水补充完毕~', '冒险前记得带够药水哦！'],
    },
    quest_giver: {
        id: 'quest_giver',
        name: '冒险公会·汤姆',
        type: 'quest',
        dialog: ['有新的委托，有兴趣看看吗？'],
    },
};

/* ===== 任务模板 ===== */
export const QUEST_TEMPLATES = [
    {
        id: 'kill_slime_5',
        name: '史莱姆清剿',
        desc: '消灭5只史莱姆',
        type: 'kill',
        target: 'slime',
        targetCount: 5,
        goldReward: 30,
        expReward: 15,
        itemReward: 'hp_potion_s',
        itemRewardCount: 3,
    },
    {
        id: 'kill_slime_15',
        name: '史莱姆狂潮',
        desc: '消灭15只史莱姆',
        type: 'kill',
        target: 'slime',
        targetCount: 15,
        goldReward: 80,
        expReward: 40,
        itemReward: 'hp_potion_m',
        itemRewardCount: 2,
    },
    {
        id: 'kill_skeleton_5',
        name: '骷髅猎手',
        desc: '消灭5只骷髅战士',
        type: 'kill',
        target: 'skeleton',
        targetCount: 5,
        goldReward: 100,
        expReward: 50,
        itemReward: 'mp_potion_m',
        itemRewardCount: 2,
    },
    {
        id: 'collect_gel_10',
        name: '凝胶收集',
        desc: '收集10个史莱姆凝胶',
        type: 'collect',
        target: 'slime_gel',
        targetCount: 10,
        goldReward: 60,
        expReward: 25,
        itemReward: 'hp_potion_m',
        itemRewardCount: 3,
    },
    {
        id: 'collect_bone_8',
        name: '碎骨收集',
        desc: '收集8个骨片',
        type: 'collect',
        target: 'bone_fragment',
        targetCount: 8,
        goldReward: 90,
        expReward: 35,
        itemReward: 'iron_sword',
        itemRewardCount: 1,
    },
];

/* ===== 大厅地图布局 (30x20) ===== */
export const HALL_MAP = {
    width: 30,
    height: 20,
    // 0=void 1=floor 2=wall 3=portal
    tiles: (function() {
        var w = 30, h = 20;
        var t = [];
        for (var y = 0; y < h; y++) {
            var row = [];
            for (var x = 0; x < w; x++) {
                // 边界是墙
                if (y === 0 || y === h - 1 || x === 0 || x === w - 1) {
                    row.push(2);
                } else {
                    row.push(1);
                }
            }
            t.push(row);
        }
        // 内部装饰墙
        for (var x2 = 10; x2 <= 19; x2++) { t[6][x2] = 2; t[13][x2] = 2; }
        for (var x3 = 20; x3 <= 29; x3++) { t[6][x3] = 2; t[13][x3] = 2; }
        // 门洞
        t[6][14] = 1; t[6][15] = 1;
        t[13][14] = 1; t[13][15] = 1;
        t[6][24] = 1; t[6][25] = 1;
        t[13][24] = 1; t[13][25] = 1;
        // 野区传送门
        t[9][27] = 3;
        return t;
    })(),
    spawn: { col: 5, row: 10 },
    npcs: [
        { id: 'blacksmith', col: 15, row: 3 },
        { id: 'pharmacist', col: 15, row: 16 },
        { id: 'quest_giver', col: 24, row: 3 },
    ],
    portal: { col: 27, row: 9 },
};