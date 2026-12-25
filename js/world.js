// 7-District Open-World Metro Network for Neon Rift:
// Ember Street (Safe Hub) + Station 07 + Watson Night Market + Pacifica +
// Dome HQ + Arasaka Tower / Deep Station 07 + Post-Game Badlands.
// Supports Metro Fast Travel, Rest/Respawn bonfires, chests, harvest nodes,
// breakable crates, story NPCs, and Soulslike corpse recovery.
(() => {
  'use strict'

  const DISTRICTS = [
    {
      id:'ember', name:'余烬街', sub:'安全主城 · 商店与休闲', tier:1, safe:true,
      color:'#f0c446', mapX:16, mapY:52, unlockNote:'初始开放',
      metroZone:'ember_plaza',
      zones:['ember_plaza','ember_alley','ember_pier']
    },
    {
      id:'station07', name:'七号站', sub:'地铁七号线终点 · 序章地下城', tier:1, safe:false,
      color:'#89c2c9', mapX:34, mapY:64, unlockNote:'初始开放',
      metroZone:'s07_metro',
      zones:['s07_metro','s07_gate','s07_corridor','s07_cargo','s07_core']
    },
    {
      id:'watson', name:'沃森夜市', sub:'阿婆面摊 · 黑市 · 蜂鸟领地', tier:2, safe:false,
      color:'#ff9044', mapX:38, mapY:28, unlockNote:'完成序章或直接前往探索',
      metroZone:'w_metro',
      zones:['w_metro','w_noodle','w_market','w_clinic','w_roof']
    },
    {
      id:'pacifica', name:'太平洲', sub:'霓虹长廊 · 地下赌场 · 废弃观景台', tier:3, safe:false,
      color:'#ff5386', mapX:58, mapY:74, unlockNote:'第一幕后解锁',
      metroZone:'p_metro',
      zones:['p_metro','p_strip','p_casino','p_pier','p_vault']
    },
    {
      id:'dome', name:'穹顶总部', sub:'方舟数据廊 · 闸机测试室 · 黑墙', tier:4, safe:false,
      color:'#45eaff', mapX:62, mapY:30, unlockNote:'第二幕后解锁',
      metroZone:'d_metro',
      zones:['d_metro','d_lobby','d_server','d_lab','d_blackwall']
    },
    {
      id:'arasaka', name:'荒坂塔 · 深层', sub:'地下47层 · 第六节车厢 · 最终决战', tier:5, safe:false,
      color:'#e6394c', mapX:82, mapY:44, unlockNote:'第三幕后解锁',
      metroZone:'a_metro',
      zones:['a_metro','a_hall','a_door','a_descent','a_car6','a_ark']
    },
    {
      id:'badlands', name:'城郊荒原', sub:'游牧民营地 · 高危挑战区', tier:6, safe:false,
      color:'#d4a259', mapX:86, mapY:78, unlockNote:'通关任意主线结局解锁',
      metroZone:'b_metro',
      zones:['b_metro','b_camp','b_wreck','b_ridge']
    }
  ]

  const ZONES = {
    // 1. Ember Street (Safe Hub)
    ember_plaza: {
      id:'ember_plaza', district:'ember', name:'余烬酒吧前街', bg:'gate', width:1760, safe:true, metro:true,
      gx:0, gy:0, exits:{E:'ember_alley', S:'s07_metro'},
      npcs:[
        {id:'shop_bar', name:'老岑 · 余烬酒吧', x:520, y:510, kind:'shop', target:'bar', tone:'#f0c446'},
        {id:'story_board', name:'72小时时间轴 / 剧情', x:860, y:510, kind:'timeline', tone:'#e6394c'},
        {id:'shop_gate77', name:'七十七号杂货闸机', x:1220, y:520, kind:'shop', target:'gate77', tone:'#89c2c9'}
      ],
      chests:[], nodes:[], crates:[], wave:[]
    },
    ember_alley: {
      id:'ember_alley', district:'ember', name:'工坊与义体巷', bg:'lab', width:1760, safe:true, metro:false,
      gx:1, gy:0, exits:{W:'ember_plaza', E:'ember_pier'},
      npcs:[
        {id:'shop_work', name:'扳手工坊（强化/重铸）', x:460, y:515, kind:'shop', target:'workshop', tone:'#e7dfac'},
        {id:'shop_clinic', name:'白芷义体诊所', x:880, y:515, kind:'shop', target:'clinic', tone:'#64ffc0'},
        {id:'shop_guns', name:'热砂枪械摊', x:1300, y:515, kind:'shop', target:'guns', tone:'#ff9044'}
      ],
      chests:[{id:'ch_ember_start', x:1520, y:545, tier:'common', eddies:90, mat:'scrap', qty:4}],
      nodes:[], crates:[], wave:[]
    },
    ember_pier: {
      id:'ember_pier', district:'ember', name:'余烬雨夜码头', bg:'rail', width:1680, safe:true, metro:false,
      gx:2, gy:0, exits:{W:'ember_alley'},
      npcs:[
        {id:'casual_fish', name:'码头夜钓点', x:1180, y:535, kind:'casual', target:'fish', tone:'#45eaff'},
        {id:'npc_nighthawk_pier', name:'夜隼（清单进度）', x:620, y:525, kind:'talk', speaker:'ninja', tone:'#bd89ff',
          line:'“海面上全是雾。零鸦说真正的海比这里蓝多了……等攒够钱，我也想去看一眼。”'}
      ],
      chests:[], nodes:[{id:'nd_pier', x:900, y:560, mat:'scrap', qty:2}], crates:[], wave:[]
    },

    // 2. Station 07 (Tier 1)
    s07_metro: {
      id:'s07_metro', district:'station07', name:'七号地铁站台', bg:'gate', width:1760, safe:true, metro:true,
      gx:0, gy:0, exits:{N:'ember_plaza', E:'s07_gate'},
      npcs:[
        {id:'npc_zero_note', name:'旧检票记录终端', x:640, y:515, kind:'talk', speaker:'hacker', tone:'#45eaff',
          line:'“三年前平安夜 23:57，第六节车厢共刷卡 47 次。记录员签名：岑远。”'}
      ],
      chests:[], nodes:[], crates:[{x:1260, y:560}], wave:[]
    },
    s07_gate: {
      id:'s07_gate', district:'station07', name:'入口检票大厅', bg:'gate', width:2240, safe:false, metro:false,
      gx:1, gy:0, exits:{W:'s07_metro', E:'s07_corridor'},
      npcs:[], chests:[{id:'ch_s07_1', x:1860, y:475, tier:'common', eddies:110, mat:'circuit', qty:3}],
      nodes:[{id:'nd_s07_1', x:1120, y:575, mat:'scrap', qty:3}],
      crates:[{x:820, y:550}, {x:1520, y:565}],
      wave:['hound','hound','guard']
    },
    s07_corridor: {
      id:'s07_corridor', district:'station07', name:'换乘检修连廊', bg:'lab', width:2240, safe:false, metro:false,
      gx:2, gy:0, exits:{W:'s07_gate', E:'s07_cargo', N:'s07_core'},
      npcs:[], chests:[], nodes:[{id:'nd_s07_2', x:1340, y:520, mat:'gel', qty:2}],
      crates:[{x:940, y:540}],
      wave:['guard','hound','drone']
    },
    s07_cargo: {
      id:'s07_cargo', district:'station07', name:'货运东线支路', bg:'rail', width:2240, safe:false, metro:false,
      gx:3, gy:0, exits:{W:'s07_corridor'}, elite:true,
      npcs:[], chests:[{id:'ch_s07_2', x:1960, y:525, tier:'rare', eddies:220, mat:'alloy', qty:3, weaponTpl:'w_blade_2'}],
      nodes:[{id:'nd_s07_3', x:1460, y:565, mat:'circuit', qty:3}],
      crates:[{x:780, y:555}, {x:1720, y:555}],
      wave:['guard','guard','hound','drone']
    },
    s07_core: {
      id:'s07_core', district:'station07', name:'记忆库（零点）', bg:'core', width:1800, safe:false, metro:false,
      gx:2, gy:-1, exits:{S:'s07_corridor'}, bossKind:'zero',
      npcs:[], chests:[{id:'ch_s07_boss', x:1540, y:525, tier:'rare', eddies:300, mat:'core', qty:1}],
      nodes:[], crates:[], wave:['boss']
    },

    // 3. Watson Night Market (Tier 2)
    w_metro: {
      id:'w_metro', district:'watson', name:'沃森夜市地铁站', bg:'watson', width:1760, safe:true, metro:true,
      gx:0, gy:0, exits:{E:'w_noodle'},
      npcs:[], chests:[], nodes:[], crates:[{x:1350, y:555}], wave:[]
    },
    w_noodle: {
      id:'w_noodle', district:'watson', name:'阿婆拉面街', bg:'watson', width:2080, safe:true, metro:false,
      gx:1, gy:0, exits:{W:'w_metro', E:'w_market', N:'w_clinic'},
      npcs:[
        {id:'casual_ramen', name:'阿婆手工拉面摊', x:760, y:510, kind:'casual', target:'ramen', tone:'#ff9044'},
        {id:'npc_apo_intel', name:'阿婆（打听沃森消息）', x:1160, y:515, kind:'talk', speaker:'npc:apo', tone:'#f0c446',
          line:'“姑娘，天台那边最近不太平，有个穿着荒坂破风衣的小伙子犯了赛博精神病，千万小心。”'}
      ],
      chests:[], nodes:[{id:'nd_w_1', x:1660, y:555, mat:'gel', qty:2}], crates:[], wave:[]
    },
    w_market: {
      id:'w_market', district:'watson', name:'沃森霓虹黑市', bg:'watson', width:2240, safe:false, metro:false,
      gx:2, gy:0, exits:{W:'w_noodle', E:'w_roof'},
      npcs:[
        {id:'shop_bm', name:'沃森黑市商人', x:1920, y:515, kind:'shop', target:'blackmarket', tone:'#c992ff'}
      ],
      chests:[{id:'ch_w_1', x:1480, y:485, tier:'rare', eddies:240, mat:'alloy', qty:3}],
      nodes:[{id:'nd_w_2', x:980, y:570, mat:'circuit', qty:3}],
      crates:[{x:720, y:540}, {x:1360, y:565}],
      wave:['guard','hound','hound','drone']
    },
    w_clinic: {
      id:'w_clinic', district:'watson', name:'旧创伤诊所废墟', bg:'lab', width:2240, safe:false, metro:false,
      gx:1, gy:-1, exits:{S:'w_noodle'}, elite:true,
      npcs:[], chests:[{id:'ch_w_2', x:1880, y:520, tier:'epic', eddies:320, mat:'gel', qty:4, gearTpl:'g_body_2'}],
      nodes:[{id:'nd_w_3', x:1240, y:540, mat:'gel', qty:3}],
      crates:[{x:860, y:560}],
      wave:['guard','guard','drone','drone']
    },
    w_roof: {
      id:'w_roof', district:'watson', name:'雨夜天台（蜂鸟）', bg:'watson', width:1880, safe:false, metro:false,
      gx:3, gy:0, exits:{W:'w_market'}, bossKind:'hummingbird',
      npcs:[], chests:[{id:'ch_w_boss', x:1620, y:525, tier:'epic', eddies:420, mat:'core', qty:1}],
      nodes:[], crates:[], wave:['boss']
    },

    // 4. Pacifica (Tier 3)
    p_metro: {
      id:'p_metro', district:'pacifica', name:'太平洲轻轨站', bg:'pacifica', width:1760, safe:true, metro:true,
      gx:0, gy:0, exits:{E:'p_strip'},
      npcs:[], chests:[], nodes:[], crates:[], wave:[]
    },
    p_strip: {
      id:'p_strip', district:'pacifica', name:'霓虹赌城大道', bg:'pacifica', width:2240, safe:false, metro:false,
      gx:1, gy:0, exits:{W:'p_metro', E:'p_casino', N:'p_pier'},
      npcs:[], chests:[{id:'ch_p_1', x:1720, y:490, tier:'rare', eddies:290, mat:'alloy', qty:4}],
      nodes:[{id:'nd_p_1', x:1060, y:570, mat:'alloy', qty:2}],
      crates:[{x:840, y:545}, {x:1480, y:560}],
      wave:['guard','hound','drone','drone']
    },
    p_casino: {
      id:'p_casino', district:'pacifica', name:'地下霓虹赌场', bg:'pacifica', width:2080, safe:true, metro:false,
      gx:2, gy:0, exits:{W:'p_strip', E:'p_vault'},
      npcs:[
        {id:'casual_dice', name:'霓虹骰盅桌（赌博）', x:760, y:515, kind:'casual', target:'dice', tone:'#ff5386'},
        {id:'casual_bj', name:'夜城 21 点赌桌', x:1220, y:515, kind:'casual', target:'blackjack', tone:'#f0c446'},
        {id:'npc_redheart_casino', name:'红桃（闲聊）', x:1580, y:520, kind:'talk', speaker:'gambler', tone:'#ff5386',
          line:'“想赢庄家？别信运气，信你自己看准的那半秒。来一把吗？”'}
      ],
      chests:[], nodes:[], crates:[], wave:[]
    },
    p_pier: {
      id:'p_pier', district:'pacifica', name:'海滨废弃观景台', bg:'pacifica', width:1760, safe:true, metro:false,
      gx:1, gy:-1, exits:{S:'p_strip'},
      npcs:[
        {id:'npc_moon_view', name:'望月护栏', x:940, y:500, kind:'talk', speaker:'gambler', tone:'#f0c446',
          line:'“月亮上没有荒坂，也没有人会翻你的旧账。一个人安安静静地……当一次输家也行。”'}
      ],
      chests:[{id:'ch_p_moon', x:1460, y:535, tier:'epic', eddies:360, mat:'neuro', qty:2, weaponTpl:'w_pistol_2'}],
      nodes:[], crates:[], wave:[]
    },
    p_vault: {
      id:'p_vault', district:'pacifica', name:'赌场安保金库', bg:'pacifica', width:2240, safe:false, metro:false,
      gx:3, gy:0, exits:{W:'p_casino'}, elite:true,
      npcs:[], chests:[{id:'ch_p_vault', x:1940, y:525, tier:'epic', eddies:520, mat:'neuro', qty:3, gearTpl:'g_arms_3'}],
      nodes:[{id:'nd_p_2', x:1280, y:555, mat:'alloy', qty:3}],
      crates:[{x:880, y:550}, {x:1600, y:550}],
      wave:['guard','guard','hound','drone','drone']
    },

    // 5. Dome HQ (Tier 4)
    d_metro: {
      id:'d_metro', district:'dome', name:'穹顶通勤站', bg:'tower', width:1760, safe:true, metro:true,
      gx:0, gy:0, exits:{E:'d_lobby'},
      npcs:[], chests:[], nodes:[], crates:[], wave:[]
    },
    d_lobby: {
      id:'d_lobby', district:'dome', name:'穹顶一层大厅', bg:'tower', width:2240, safe:false, metro:false,
      gx:1, gy:0, exits:{W:'d_metro', E:'d_server', N:'d_lab'},
      npcs:[], chests:[{id:'ch_d_1', x:1780, y:490, tier:'epic', eddies:380, mat:'alloy', qty:4}],
      nodes:[{id:'nd_d_1', x:1120, y:565, mat:'alloy', qty:3}],
      crates:[{x:820, y:550}, {x:1500, y:560}],
      wave:['guard','guard','hound','drone']
    },
    d_server: {
      id:'d_server', district:'dome', name:'方舟数据廊', bg:'tower', width:2240, safe:false, metro:false,
      gx:2, gy:0, exits:{W:'d_lobby', E:'d_blackwall'},
      npcs:[], chests:[], nodes:[{id:'nd_d_2', x:1360, y:540, mat:'neuro', qty:2}],
      crates:[{x:960, y:555}],
      wave:['guard','guard','drone','drone']
    },
    d_lab: {
      id:'d_lab', district:'dome', name:'v7 闸机测试室', bg:'lab', width:2240, safe:false, metro:false,
      gx:1, gy:-1, exits:{S:'d_lobby'}, elite:true,
      npcs:[], chests:[{id:'ch_d_lab', x:1880, y:525, tier:'epic', eddies:460, mat:'neuro', qty:3, gearTpl:'g_head_3'}],
      nodes:[{id:'nd_d_3', x:1220, y:555, mat:'neuro', qty:2}],
      crates:[{x:800, y:560}],
      wave:['guard','guard','hound','hound','drone']
    },
    d_blackwall: {
      id:'d_blackwall', district:'dome', name:'黑墙防火墙（热风）', bg:'tower', width:1920, safe:false, metro:false,
      gx:3, gy:0, exits:{W:'d_server'}, bossKind:'blackwall',
      npcs:[], chests:[{id:'ch_d_boss', x:1660, y:525, tier:'legend', eddies:620, mat:'core', qty:1}],
      nodes:[], crates:[], wave:['boss']
    },

    // 6. Arasaka Tower / Deep Station 07 (Tier 5)
    a_metro: {
      id:'a_metro', district:'arasaka', name:'荒坂塔地下47层', bg:'tower', width:1760, safe:true, metro:true,
      gx:0, gy:0, exits:{E:'a_hall'},
      npcs:[
        {id:'npc_rogue_a', name:'罗格（通讯中继）', x:620, y:515, kind:'talk', speaker:'npc:rogue', tone:'#f0c446',
          line:'“地下 47 层警报随时会响。记住竹村的话——碰到亚当重锤，别跟他硬拼正面。”'}
      ],
      chests:[], nodes:[], crates:[], wave:[]
    },
    a_hall: {
      id:'a_hall', district:'arasaka', name:'塔内重装安保廊', bg:'tower', width:2240, safe:false, metro:false,
      gx:1, gy:0, exits:{W:'a_metro', E:'a_door'},
      npcs:[], chests:[{id:'ch_a_1', x:1760, y:490, tier:'epic', eddies:480, mat:'neuro', qty:3}],
      nodes:[{id:'nd_a_1', x:1140, y:565, mat:'alloy', qty:4}],
      crates:[{x:860, y:550}, {x:1520, y:555}],
      wave:['guard','guard','guard','drone']
    },
    a_door: {
      id:'a_door', district:'arasaka', name:'防爆隔离门（镜面双子）', bg:'tower', width:1960, safe:false, metro:false,
      gx:2, gy:0, exits:{W:'a_hall', E:'a_descent'}, bossKind:'twins',
      npcs:[], chests:[{id:'ch_a_twins', x:1700, y:525, tier:'legend', eddies:720, mat:'core', qty:1}],
      nodes:[], crates:[], wave:['boss']
    },
    a_descent: {
      id:'a_descent', district:'arasaka', name:'七号站深层铁轨', bg:'rail', width:2240, safe:false, metro:false,
      gx:3, gy:0, exits:{W:'a_door', E:'a_car6'},
      npcs:[], chests:[{id:'ch_a_rail', x:1860, y:520, tier:'legend', eddies:560, mat:'neuro', qty:4, weaponTpl:'w_katana_3'}],
      nodes:[{id:'nd_a_2', x:1260, y:555, mat:'neuro', qty:3}],
      crates:[{x:900, y:555}],
      wave:['guard','guard','hound','drone','drone']
    },
    a_car6: {
      id:'a_car6', district:'arasaka', name:'第六节车厢', bg:'core', width:1760, safe:true, metro:true,
      gx:4, gy:0, exits:{W:'a_descent', E:'a_ark'},
      npcs:[
        {id:'npc_shiyin_car6', name:'拾音的全息回声', x:920, y:510, kind:'talk', speaker:'npc:shiyin', tone:'#45eaff',
          line:'“姐……你终于来了。47 个人都在这里。前面就是方舟主机……亚当重锤在外面守着。”'}
      ],
      chests:[], nodes:[], crates:[], wave:[]
    },
    a_ark: {
      id:'a_ark', district:'arasaka', name:'方舟主机厅（亚当重锤）', bg:'core', width:2040, safe:false, metro:false,
      gx:5, gy:0, exits:{W:'a_car6'}, bossKind:'smasher',
      npcs:[], chests:[{id:'ch_a_smasher', x:1780, y:525, tier:'legend', eddies:1200, mat:'core', qty:2}],
      nodes:[], crates:[], wave:['boss']
    },

    // 7. Badlands (Post-Game Tier 6)
    b_metro: {
      id:'b_metro', district:'badlands', name:'荒原公路站', bg:'badlands', width:1760, safe:true, metro:true,
      gx:0, gy:0, exits:{E:'b_camp'},
      npcs:[], chests:[], nodes:[], crates:[], wave:[]
    },
    b_camp: {
      id:'b_camp', district:'badlands', name:'阿德卡多营地', bg:'badlands', width:1880, safe:true, metro:false,
      gx:1, gy:0, exits:{W:'b_metro', E:'b_wreck'},
      npcs:[
        {id:'npc_panam_camp', name:'热砂与帕南（营地篝火）', x:940, y:515, kind:'talk', speaker:'gunner', tone:'#d4a259',
          line:'“风沙里安静多了。帕南说前面荒坂残骸里还有不少军规芯片，想活动筋骨就去东边。”'}
      ],
      chests:[{id:'ch_b_camp', x:1480, y:525, tier:'legend', eddies:650, mat:'core', qty:1, gearTpl:'g_legs_4'}],
      nodes:[], crates:[], wave:[]
    },
    b_wreck: {
      id:'b_wreck', district:'badlands', name:'荒坂车队残骸', bg:'badlands', width:2400, safe:false, metro:false,
      gx:2, gy:0, exits:{W:'b_camp', E:'b_ridge'}, elite:true,
      npcs:[], chests:[{id:'ch_b_wreck', x:2020, y:510, tier:'legend', eddies:820, mat:'neuro', qty:4}],
      nodes:[{id:'nd_b_1', x:1320, y:560, mat:'alloy', qty:5}],
      crates:[{x:880, y:550}, {x:1640, y:555}],
      wave:['guard','guard','hound','hound','drone']
    },
    b_ridge: {
      id:'b_ridge', district:'badlands', name:'幽灵高地（巅峰试炼）', bg:'badlands', width:2040, safe:false, metro:false,
      gx:3, gy:0, exits:{W:'b_wreck'}, elite:true, bossKind:'smasher',
      npcs:[], chests:[{id:'ch_b_ridge', x:1760, y:525, tier:'legend', eddies:1500, mat:'core', qty:2, weaponTpl:'w_rifle_3'}],
      nodes:[], crates:[], wave:['boss']
    }
  }

  function getDistrict(id) { return DISTRICTS.find(d => d.id === id) || DISTRICTS[0] }
  function getZone(id) { return ZONES[id] || ZONES.ember_plaza }
  function districtZones(districtId) {
    const d = getDistrict(districtId)
    return d.zones.map(id => ZONES[id]).filter(Boolean)
  }

  function isDistrictUnlocked(districtId, storyState) {
    if (districtId === 'ember' || districtId === 'station07' || districtId === 'watson') return true
    const done = storyState?.completed || []
    if (districtId === 'pacifica') return done.includes('m1') || done.includes('m0') || (storyState?.unlockedDistricts || []).includes('pacifica')
    if (districtId === 'dome') return done.includes('m1') || (storyState?.unlockedDistricts || []).includes('dome')
    if (districtId === 'arasaka') return done.includes('m2') || (storyState?.unlockedDistricts || []).includes('arasaka')
    if (districtId === 'badlands') return (storyState?.endings || []).length > 0 || done.includes('m5')
    return false
  }

  function exitPositions(zone) {
    const W = zone.width || 2240
    return {
      W: {x: 84, y: 532, rx: 56, ry: 96, auto: true},
      E: {x: W - 84, y: 532, rx: 56, ry: 96, auto: true},
      N: {x: Math.round(W * .5), y: 432, rx: 78, ry: 36, auto: false},
      S: {x: Math.round(W * .5), y: 632, rx: 78, ry: 32, auto: false}
    }
  }

  function entrySpawn(zone, fromDir) {
    const W = zone.width || 2240
    if (fromDir === 'E') return {x: 185, y: 536, dir: 1}
    if (fromDir === 'W') return {x: W - 185, y: 536, dir: -1}
    if (fromDir === 'N') return {x: Math.round(W * .5), y: 586, dir: 1}
    if (fromDir === 'S') return {x: Math.round(W * .5), y: 472, dir: 1}
    return {x: 240, y: 536, dir: 1}
  }

  function metroTerminalPos(zone) {
    if (!zone.metro) return null
    return {x: 260, y: 500, rx: 76, ry: 56}
  }

  globalThis.OpenWorld = {
    DISTRICTS, ZONES,
    getDistrict, getZone, districtZones, isDistrictUnlocked,
    exitPositions, entrySpawn, metroTerminalPos
  }
})()
