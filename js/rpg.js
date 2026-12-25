// Permanent ARPG progression: Eurodollars, tiered materials, consumables,
// weapon & cyberware catalogs (+0..+10 never-fail enhancement, salvage, reforge),
// dual-weapon loadout, soulslike corpse drop, bounties, and 6 NPC shops.
(() => {
  'use strict'

  const TIERS = {
    common: {name:'制式', color:'#d8dee9', mult:1.0, sell:45},
    rare:   {name:'精工', color:'#56ecff', mult:1.22, sell:110},
    epic:   {name:'军规', color:'#c992ff', mult:1.48, sell:240},
    legend: {name:'不朽', color:'#ffd155', mult:1.78, sell:520}
  }

  const MATERIALS = [
    {id:'scrap',   name:'废铁构件', tier:'common', price:18, desc:'随处可见的义体与闸机金属零件，基础强化必需。'},
    {id:'circuit', name:'超频电路板', tier:'common', price:32, desc:'从无人机与黑市拆出的控制主板，中低阶强化材料。'},
    {id:'gel',     name:'生物凝胶', tier:'rare',   price:68, desc:'医疗级神经缓冲液，用于义体改造与高级针剂合成。'},
    {id:'alloy',   name:'荒坂合金', tier:'rare',   price:95, desc:'军规级高密度碳钛合金，+4 以上强化核心材料。'},
    {id:'neuro',   name:'神经芯片模组', tier:'epic', price:180, desc:'方舟协议加密芯片，高阶武器与义体突破(+7~+10)必需。'},
    {id:'core',    name:'首领核心', tier:'legend', price:420, desc:'从强敌体内拆出的过载能量核心，锻造与终极突破材料。'}
  ]

  const ITEMS = [
    {id:'stim',     name:'回复针剂',   tier:'common', price:35,  usable:true,  refill:true,  desc:'立刻恢复 45% 最大生命，在地铁站休息时自动补满。'},
    {id:'adreno',   name:'肾上腺素针', tier:'rare',   price:65,  usable:true,  refill:false, desc:'12 秒内攻速 +35%、伤害 +25% 并获得 15 点纳米护盾。'},
    {id:'emp',      name:'EMP 破韧雷', tier:'rare',   price:75,  usable:true,  refill:false, desc:'引爆大范围电磁脉冲：清除弹幕、造成 70 伤与 65 点高额破韧。'},
    {id:'antidote', name:'神经稳定剂', tier:'common', price:50,  usable:true,  refill:false, desc:'立刻获得 40 点护盾并解除硬直，短时间内移速提升。'},
    {id:'ramen',    name:'阿婆手工拉面', tier:'rare', price:55,  usable:true,  refill:false, desc:'绝非合成蛋白的真骨汤拉面：恢复 40 生命，本场攻击 +15%。'}
  ]

  const QUEST_ITEMS = {
    hairpin: {id:'hairpin', name:'拾音的发光发卡', desc:'三年前留在七号站失物招领处的蓝光发卡，铸山一直悄悄保管着。'},
    lighter: {id:'lighter', name:'磨损的黄铜打火机', desc:'红桃一年前在赌场顺手偷走的打火机，底部刻着「07」。'},
    tape:    {id:'tape',    name:'热风的荒原磁带', desc:'老式磁带，背面写着「给弟弟热砂，三个月后回家」。'},
    helmet:  {id:'helmet',  name:'铸山的头盔录像', desc:'记录着 2074 年平安夜 23:57 六号车厢门内最后 40 秒的监控芯片。'},
    v7key:   {id:'v7key',   name:'v7 调试后门密钥', desc:'扳手五年前偷偷留在闸机固件里的维修密钥，也是打开方舟的唯一钥匙。'},
    list:    {id:'list',    name:'夜隼的十八岁清单', desc:'皱巴巴的便签纸，写着 18 件“活到十八岁要做的事”。'}
  }

  // 24 concrete weapons across all 8 weapon classes (3 per class: common -> rare/epic -> legend)
  const WEAPONS_CATALOG = [
    {id:'w_blade_1',    base:'blade',    name:'街区弧光刀',     tier:'common', atk:0,  crit:0,   poise:0,  price:90,   perk:''},
    {id:'w_blade_2',    base:'blade',    name:'武士高频刃',     tier:'rare',   atk:14, crit:.06, poise:8,  price:280,  perk:'三连终结技范围扩大'},
    {id:'w_blade_3',    base:'blade',    name:'赤月·断层',      tier:'legend', atk:32, crit:.14, poise:18, price:820,  perk:'不朽：终结技与处决伤害 +20%'},

    {id:'w_gauntlet_1', base:'gauntlet', name:'义体指虎',       tier:'common', atk:0,  crit:0,   poise:4,  price:90,   perk:''},
    {id:'w_gauntlet_2', base:'gauntlet', name:'猩红大猩猩臂',   tier:'epic',   atk:22, crit:.08, poise:16, price:460,  perk:'每次连击额外削韧'},
    {id:'w_gauntlet_3', base:'gauntlet', name:'重锤原型臂铠',   tier:'legend', atk:34, crit:.12, poise:28, price:860,  perk:'不朽：破韧速度大幅提升'},

    {id:'w_spear_1',    base:'spear',    name:'工地合金长矛',   tier:'common', atk:0,  crit:0,   poise:2,  price:95,   perk:''},
    {id:'w_spear_2',    base:'spear',    name:'荒坂仪仗长枪',   tier:'epic',   atk:24, crit:.10, poise:14, price:480,  perk:'贯穿距离与暴击提升'},
    {id:'w_spear_3',    base:'spear',    name:'黑墙穿刺者',     tier:'legend', atk:36, crit:.15, poise:20, price:880,  perk:'不朽：对护盾与高韧目标破防极强'},

    {id:'w_katana_1',   base:'katana',   name:'黑市碳钢太刀',   tier:'common', atk:0,  crit:.04, poise:0,  price:100,  perk:''},
    {id:'w_katana_2',   base:'katana',   name:'热能觉刀',       tier:'epic',   atk:24, crit:.14, poise:10, price:510,  perk:'弹反后下击必暴'},
    {id:'w_katana_3',   base:'katana',   name:'觉·末班车',      tier:'legend', atk:38, crit:.20, poise:18, price:920,  perk:'不朽：居合终结技威力极高'},

    {id:'w_pistol_1',   base:'pistol',   name:'联合动能双枪',   tier:'common', atk:0,  crit:.03, poise:0,  price:95,   perk:''},
    {id:'w_pistol_2',   base:'pistol',   name:'黑桃·左轮对枪',  tier:'rare',   atk:16, crit:.10, poise:6,  price:310,  perk:'幸运与暴击率提升'},
    {id:'w_pistol_3',   base:'pistol',   name:'马洛里安·回声',  tier:'legend', atk:34, crit:.18, poise:16, price:890,  perk:'不朽：银手同款高爆手炮双持版'},

    {id:'w_rifle_1',    base:'rifle',    name:'民用电磁步枪',   tier:'common', atk:0,  crit:.04, poise:4,  price:110,  perk:''},
    {id:'w_rifle_2',    base:'rifle',    name:'阿德卡多守望',   tier:'epic',   atk:26, crit:.14, poise:15, price:520,  perk:'远距穿透伤害提高'},
    {id:'w_rifle_3',    base:'rifle',    name:'零点轨炮原型',   tier:'legend', atk:40, crit:.20, poise:24, price:940,  perk:'不朽：超导贯穿伤害大幅强化'},

    {id:'w_hammer_1',   base:'hammer',   name:'地铁检修重锤',   tier:'common', atk:0,  crit:0,   poise:10, price:105,  perk:''},
    {id:'w_hammer_2',   base:'hammer',   name:'创伤破门锤',     tier:'rare',   atk:18, crit:.04, poise:20, price:330,  perk:'震地断层高额削韧'},
    {id:'w_hammer_3',   base:'hammer',   name:'铸山之誓',       tier:'legend', atk:36, crit:.10, poise:34, price:900,  perk:'不朽：最高破韧，破门者的遗志'},

    {id:'w_disc_1',     base:'disc',     name:'工业切割飞盘',   tier:'common', atk:0,  crit:.02, poise:2,  price:100,  perk:''},
    {id:'w_disc_2',     base:'disc',     name:'神舆数据刃盘',   tier:'epic',   atk:22, crit:.10, poise:12, price:490,  perk:'多段切割稳定叠连击'},
    {id:'w_disc_3',     base:'disc',     name:'第四十六号光环', tier:'legend', atk:34, crit:.16, poise:20, price:880,  perk:'不朽：零鸦铭刻的高频共鸣盘'}
  ]

  // 4 Cyberware Equipment Slots: head, body, arms, legs
  const GEAR_CATALOG = [
    // Head (crit & skill cooldown)
    {id:'g_head_1', slot:'head', name:'岐路司 Mk.I 目镜',   tier:'common', crit:.05, cd:.05, hp:0,  def:0,   atk:0,  poise:0,  speed:0,   dash:0,   price:110},
    {id:'g_head_2', slot:'head', name:'岐路司 Mk.III 义眼', tier:'rare',   crit:.10, cd:.10, hp:8,  def:0,   atk:4,  poise:0,  speed:0,   dash:0,   price:280},
    {id:'g_head_3', slot:'head', name:'黑墙神经接入仓',     tier:'epic',   crit:.15, cd:.16, hp:12, def:.03, atk:8,  poise:4,  speed:0,   dash:0,   price:540},
    {id:'g_head_4', slot:'head', name:'奥特·幽灵接入仓',    tier:'legend', crit:.22, cd:.24, hp:20, def:.05, atk:14, poise:8,  speed:.04, dash:0,   price:920},
    // Body (HP & defense)
    {id:'g_body_1', slot:'body', name:'皮下凯夫拉护甲',     tier:'common', hp:18, def:.06, atk:0,  crit:0,   cd:0,  poise:0,  speed:0,   dash:0,   price:120},
    {id:'g_body_2', slot:'body', name:'创伤小组防弹衣',     tier:'rare',   hp:34, def:.12, atk:0,  crit:0,   cd:0,  poise:4,  speed:0,   dash:0,   price:300},
    {id:'g_body_3', slot:'body', name:'次表皮碳钛装甲',     tier:'epic',   hp:52, def:.18, atk:6,  crit:0,   cd:0,  poise:8,  speed:0,   dash:0,   price:560},
    {id:'g_body_4', slot:'body', name:'荒坂军规外骨骼',     tier:'legend', hp:78, def:.24, atk:12, crit:.04, cd:0,  poise:12, speed:0,   dash:0,   price:960},
    // Arms (attack & poise)
    {id:'g_arms_1', slot:'arms', name:'液压肌腱增强',       tier:'common', atk:8,  poise:8,  hp:0,  def:0,   crit:.02, cd:0,  speed:0,   dash:0,   price:115},
    {id:'g_arms_2', slot:'arms', name:'弹道协同处理器',     tier:'rare',   atk:16, poise:14, hp:0,  def:0,   crit:.06, cd:0,  speed:0,   dash:0,   price:295},
    {id:'g_arms_3', slot:'arms', name:'荒坂螳螂伺服臂',     tier:'epic',   atk:26, poise:22, hp:6,  def:0,   crit:.10, cd:.05, speed:0,  dash:0,   price:550},
    {id:'g_arms_4', slot:'arms', name:'斯安威斯坦协同臂',   tier:'legend', atk:38, poise:32, hp:12, def:.04, crit:.14, cd:.10, speed:.05, dash:0,  price:950},
    // Legs (speed & dash)
    {id:'g_legs_1', slot:'legs', name:'强化肌腱踝件',       tier:'common', speed:.06, dash:.08, hp:6,  def:0,   atk:0,  crit:0,   cd:0,  poise:0,  price:110},
    {id:'g_legs_2', slot:'legs', name:'山猫静音义足',       tier:'rare',   speed:.11, dash:.14, hp:10, def:.03, atk:0,  crit:.04, cd:0,  poise:0,  price:280},
    {id:'g_legs_3', slot:'legs', name:'影刃推进义腿',       tier:'epic',   speed:.16, dash:.20, hp:14, def:.05, atk:6,  crit:.06, cd:.04, poise:0, price:520},
    {id:'g_legs_4', slot:'legs', name:'黑隼零重力推进器',   tier:'legend', speed:.22, dash:.28, hp:20, def:.08, atk:10, crit:.10, cd:.08, poise:6, price:900}
  ]

  const AFFIX_POOL = [
    {id:'af_atk',   name:'超频刃口', desc:'攻击 +8%',      stat:'atkPct',   val:.08},
    {id:'af_crit',  name:'精准校瞄', desc:'暴击 +7%',      stat:'crit',     val:.07},
    {id:'af_poise', name:'破甲震波', desc:'削韧 +15%',     stat:'poisePct', val:.15},
    {id:'af_hp',    name:'活性纤维', desc:'最大生命 +18',  stat:'hp',       val:18},
    {id:'af_def',   name:'硬化镀层', desc:'减伤 +6%',      stat:'def',      val:.06},
    {id:'af_cd',    name:'脉冲电容', desc:'技能冷却 -10%', stat:'cd',       val:.10},
    {id:'af_spd',   name:'神经加速', desc:'移速 +7%',      stat:'speed',    val:.07},
    {id:'af_eddy',  name:'赏金模组', desc:'金币掉落 +20%', stat:'eddyPct',  val:.20}
  ]

  const BOUNTIES = [
    {id:'b_dogs',    name:'清理七号站巡逻犬',   desc:'在任意城区击破 6 名敌人。',           target:6,  kind:'kills',      rewardEddies:180, rewardMat:'scrap',   rewardQty:4},
    {id:'b_parry',   name:'反击艺术',           desc:'累计完成 4 次精准弹反。',             target:4,  kind:'parries',    rewardEddies:240, rewardMat:'circuit', rewardQty:4},
    {id:'b_exec',    name:'干净利落',           desc:'打空敌方韧性并完成 3 次处决。',       target:3,  kind:'executions', rewardEddies:320, rewardMat:'alloy',   rewardQty:3},
    {id:'b_watson',  name:'沃森夜市治安清扫',   desc:'在沃森夜市或太平洲击破 10 名敌人。',  target:10, kind:'kills',      rewardEddies:420, rewardMat:'gel',     rewardQty:4},
    {id:'b_crates',  name:'拾荒回收令',         desc:'开启 3 个物资宝箱或打碎 6 个补给箱。', target:6,  kind:'scavenge',   rewardEddies:260, rewardMat:'alloy',   rewardQty:3},
    {id:'b_fish',    name:'码头失物打捞',       desc:'在余烬码头成功夜钓 3 次。',           target:3,  kind:'fish',       rewardEddies:220, rewardMat:'neuro',   rewardQty:2}
  ]

  const SHOPS = {
    bar: {
      id:'bar', name:'余烬酒吧', owner:'老岑', portrait:'npc:laocen',
      quote:'“喝一杯再出发。七号站的铁轨很冷，别空着肚子下去。”',
      tabs:['drinks','bounties']
    },
    workshop: {
      id:'workshop', name:'扳手工坊', owner:'扳手', portrait:'engineer',
      quote:'“坏了就修，钝了就砸。只要材料够，我能把废铁敲到 +10——绝不炸炉！”',
      tabs:['upgrade','craft','salvage']
    },
    clinic: {
      id:'clinic', name:'白芷义体诊所', owner:'白芷', portrait:'medic',
      quote:'“活人优先。把保命的义体和针剂带齐，别让我白给你缝针。”',
      tabs:['gear','stims']
    },
    guns: {
      id:'guns', name:'热砂枪械摊', owner:'热砂', portrait:'gunner',
      quote:'“城里好货不多，这批是我从荒原车队里翻出来的真家伙。试顺手再买！”',
      tabs:['weapons','ammo']
    },
    gate77: {
      id:'gate77', name:'七十七号杂货闸机', owner:'七十七号 AI', portrait:'npc:apo',
      quote:'“滴——欢迎刷卡！别问一台报废闸机怎么进货的，反正比荒坂便宜！”',
      tabs:['materials','supplies']
    },
    blackmarket: {
      id:'blackmarket', name:'沃森霓虹黑市', owner:'神秘中间人', portrait:'npc:rogue',
      quote:'“来源别问，概不退换。这批军规货和不朽原型，错过可就进荒坂熔炉了。”',
      tabs:['rare']
    }
  }

  let uidSeq = 1
  const nextUid = (prefix = 'u') => `${prefix}_${Date.now().toString(36)}_${(uidSeq++).toString(36)}`
  const findWeaponTpl = id => WEAPONS_CATALOG.find(w => w.id === id) || WEAPONS_CATALOG[0]
  const findGearTpl = id => GEAR_CATALOG.find(g => g.id === id) || GEAR_CATALOG[0]
  const findMat = id => MATERIALS.find(m => m.id === id) || MATERIALS[0]
  const findItem = id => ITEMS.find(i => i.id === id) || ITEMS[0]
  const findAffix = id => AFFIX_POOL.find(a => a.id === id) || AFFIX_POOL[0]

  function makeWeaponInstance(tplId, level = 0) {
    const tpl = findWeaponTpl(tplId)
    return {uid: nextUid('w'), tplId: tpl.id, level, affix5: null, affix10: null}
  }
  function makeGearInstance(tplId, level = 0) {
    const tpl = findGearTpl(tplId)
    return {uid: nextUid('g'), tplId: tpl.id, slot: tpl.slot, level, affix5: null, affix10: null}
  }

  function ensureProfile(db) {
    if (!db.rpg) {
      const w1 = makeWeaponInstance('w_blade_1', 0)
      const w2 = makeWeaponInstance('w_pistol_1', 0)
      const body = makeGearInstance('g_body_1', 0)
      db.rpg = {
        eddies: 220,
        materials: {scrap: 6, circuit: 3, gel: 1, alloy: 0, neuro: 0, core: 0},
        items: {stim: 3, adreno: 1, emp: 1, antidote: 1, ramen: 0},
        questItems: [],
        weapons: [w1, w2],
        gear: [body],
        chipsOwned: ['edge', 'tempo'],
        equipped: {
          weapon1: w1.uid,
          weapon2: w2.uid,
          activeSlot: 1,
          head: null,
          body: body.uid,
          arms: null,
          legs: null,
          chips: ['edge']
        },
        quickItem: 'stim',
        stims: 3,
        maxStims: 3,
        activeBuff: null, // { name, atkPct, hpPct, poisePct, runsLeft }
        corpse: null,     // { districtId, zoneId, x, y, amount }
        bounties: {},     // { id: { accepted, progress, claimed } }
        openedChests: [],
        clearedBosses: [],
        lastMetro: {districtId: 'ember', zoneId: 'ember_plaza'},
        role: 'ronin',
        skill: 'pulse',
        stats: {kills: 0, parries: 0, executions: 0, scavenge: 0, fish: 0, ramen: 0, casinoWon: 0}
      }
    }
    const p = db.rpg
    p.materials ??= {scrap: 0, circuit: 0, gel: 0, alloy: 0, neuro: 0, core: 0}
    p.items ??= {stim: 3, adreno: 0, emp: 0, antidote: 0, ramen: 0}
    p.questItems ??= []
    p.weapons ??= []
    p.gear ??= []
    p.chipsOwned ??= ['edge']
    p.equipped ??= {weapon1: p.weapons[0]?.uid || null, weapon2: p.weapons[1]?.uid || null, activeSlot: 1, head: null, body: null, arms: null, legs: null, chips: []}
    p.quickItem ??= 'stim'
    p.maxStims ??= 3
    p.stims = Math.min(p.maxStims, p.stims ?? p.maxStims)
    p.bounties ??= {}
    p.openedChests ??= []
    p.clearedBosses ??= []
    p.lastMetro ??= {districtId: 'ember', zoneId: 'ember_plaza'}
    p.role ??= 'ronin'
    p.skill ??= Battle.roles.find(r => r.id === p.role)?.skill || 'pulse'
    p.stats ??= {kills: 0, parries: 0, executions: 0, scavenge: 0, fish: 0, ramen: 0, casinoWon: 0}
    return p
  }

  function activeWeaponInst(profile) {
    const uid = profile.equipped.activeSlot === 2 && profile.equipped.weapon2
      ? profile.equipped.weapon2
      : profile.equipped.weapon1
    return profile.weapons.find(w => w.uid === uid) || profile.weapons[0] || null
  }

  function swapActiveWeapon(profile) {
    if (!profile.equipped.weapon2) return null
    profile.equipped.activeSlot = profile.equipped.activeSlot === 1 ? 2 : 1
    return activeWeaponInst(profile)
  }

  function upgradeCost(inst) {
    const lv = inst.level || 0
    if (lv >= 10) return null
    const eddies = Math.round(55 + lv * lv * 28 + lv * 35)
    const mats = {}
    if (lv < 3) {
      mats.scrap = 2 + lv * 2
      if (lv >= 1) mats.circuit = lv
    } else if (lv < 6) {
      mats.circuit = 2 + (lv - 2)
      mats.alloy = 1 + (lv - 2)
    } else if (lv < 9) {
      mats.alloy = 3 + (lv - 5)
      mats.neuro = 1 + (lv - 6)
    } else {
      mats.alloy = 6
      mats.neuro = 3
      mats.core = 1
    }
    return {eddies, mats}
  }

  function canAfford(profile, cost) {
    if (!cost || profile.eddies < (cost.eddies || 0)) return false
    for (const [m, q] of Object.entries(cost.mats || {})) {
      if ((profile.materials[m] || 0) < q) return false
    }
    return true
  }

  function spend(profile, cost) {
    if (!canAfford(profile, cost)) return false
    profile.eddies -= (cost.eddies || 0)
    for (const [m, q] of Object.entries(cost.mats || {})) {
      profile.materials[m] = (profile.materials[m] || 0) - q
    }
    return true
  }

  function randomAffix(exclude = [], rng = Math.random) {
    const pool = AFFIX_POOL.filter(a => !exclude.includes(a.id))
    return (pool.length ? pool : AFFIX_POOL)[Math.floor(rng() * (pool.length || AFFIX_POOL.length))].id
  }

  function upgradeItem(profile, kind, uid, rng = Math.random) {
    const list = kind === 'weapon' ? profile.weapons : profile.gear
    const inst = list.find(i => i.uid === uid)
    if (!inst || inst.level >= 10) return {ok: false, reason: '已强化至满级 +10'}
    const cost = upgradeCost(inst)
    if (!spend(profile, cost)) return {ok: false, reason: '金币或材料不足'}
    inst.level++
    let unlocked = null
    if (inst.level === 5 && !inst.affix5) {
      inst.affix5 = randomAffix([], rng)
      unlocked = findAffix(inst.affix5)
    } else if (inst.level === 10 && !inst.affix10) {
      inst.affix10 = randomAffix([inst.affix5], rng)
      unlocked = findAffix(inst.affix10)
    }
    return {ok: true, level: inst.level, unlocked}
  }

  function reforgeItem(profile, kind, uid, rng = Math.random) {
    const list = kind === 'weapon' ? profile.weapons : profile.gear
    const inst = list.find(i => i.uid === uid)
    if (!inst || (!inst.affix5 && !inst.affix10)) return {ok: false, reason: '强化至 +5 后才可重铸词条'}
    const cost = {eddies: 90, mats: {circuit: 2, alloy: 1}}
    if (!spend(profile, cost)) return {ok: false, reason: '重铸需要 90 €$、电路板×2、荒坂合金×1'}
    if (inst.affix5) inst.affix5 = randomAffix([inst.affix5], rng)
    if (inst.affix10) inst.affix10 = randomAffix([inst.affix5, inst.affix10], rng)
    return {ok: true, affix5: inst.affix5, affix10: inst.affix10}
  }

  function salvageItem(profile, kind, uid) {
    const list = kind === 'weapon' ? profile.weapons : profile.gear
    const idx = list.findIndex(i => i.uid === uid)
    if (idx < 0) return {ok: false, reason: '未找到物品'}
    const eq = profile.equipped
    if (kind === 'weapon' && (eq.weapon1 === uid || eq.weapon2 === uid)) {
      return {ok: false, reason: '无法拆解已装备的武器'}
    }
    if (kind === 'gear' && [eq.head, eq.body, eq.arms, eq.legs].includes(uid)) {
      return {ok: false, reason: '无法拆解已装备的义体'}
    }
    const inst = list.splice(idx, 1)[0]
    const tpl = kind === 'weapon' ? findWeaponTpl(inst.tplId) : findGearTpl(inst.tplId)
    const t = TIERS[tpl.tier] || TIERS.common
    const eddies = Math.round(t.sell * (1 + inst.level * .25))
    const scrap = 2 + Math.floor(inst.level / 2)
    const alloy = tpl.tier === 'epic' || tpl.tier === 'legend' || inst.level >= 4 ? 1 + Math.floor(inst.level / 3) : 0
    const neuro = tpl.tier === 'legend' || inst.level >= 7 ? 1 : 0
    profile.eddies += eddies
    profile.materials.scrap = (profile.materials.scrap || 0) + scrap
    if (alloy) profile.materials.alloy = (profile.materials.alloy || 0) + alloy
    if (neuro) profile.materials.neuro = (profile.materials.neuro || 0) + neuro
    return {ok: true, eddies, scrap, alloy, neuro}
  }

  function computeStats(profile, roleId) {
    const role = Battle.roles.find(r => r.id === (roleId || profile.role)) || Battle.roles[0]
    let maxHp = role.hp
    let atkFlat = 0, atkPct = 0, def = 0, crit = 0, cd = 0, poiseFlat = 0, poisePct = 0, speed = 0, dash = 0, eddyPct = 0

    const applyAffix = id => {
      if (!id) return
      const a = findAffix(id)
      if (a.stat === 'atkPct') atkPct += a.val
      else if (a.stat === 'crit') crit += a.val
      else if (a.stat === 'poisePct') poisePct += a.val
      else if (a.stat === 'hp') maxHp += a.val
      else if (a.stat === 'def') def += a.val
      else if (a.stat === 'cd') cd += a.val
      else if (a.stat === 'speed') speed += a.val
      else if (a.stat === 'eddyPct') eddyPct += a.val
    }

    const wInst = activeWeaponInst(profile)
    let weaponBase = role.weapon
    if (wInst) {
      const tpl = findWeaponTpl(wInst.tplId)
      weaponBase = tpl.base
      const lv = wInst.level || 0
      atkFlat += (tpl.atk || 0) + lv * 4
      atkPct += lv * .055
      crit += (tpl.crit || 0) + lv * .008
      poiseFlat += (tpl.poise || 0) + lv * 2
      if (tpl.tier === 'legend') atkPct += .08
      applyAffix(wInst.affix5)
      applyAffix(wInst.affix10)
    }

    for (const slot of ['head', 'body', 'arms', 'legs']) {
      const uid = profile.equipped[slot]
      const gInst = profile.gear.find(g => g.uid === uid)
      if (!gInst) continue
      const tpl = findGearTpl(gInst.tplId)
      const lv = gInst.level || 0
      const scale = 1 + lv * .12
      maxHp += Math.round((tpl.hp || 0) * scale)
      atkFlat += Math.round((tpl.atk || 0) * scale)
      def += (tpl.def || 0) * (1 + lv * .05)
      crit += (tpl.crit || 0) * (1 + lv * .05)
      cd += (tpl.cd || 0) * (1 + lv * .04)
      poiseFlat += Math.round((tpl.poise || 0) * scale)
      speed += (tpl.speed || 0) * (1 + lv * .04)
      dash += (tpl.dash || 0) * (1 + lv * .04)
      applyAffix(gInst.affix5)
      applyAffix(gInst.affix10)
    }

    if (profile.activeBuff) {
      atkPct += profile.activeBuff.atkPct || 0
      maxHp += Math.round(role.hp * (profile.activeBuff.hpPct || 0))
      poisePct += profile.activeBuff.poisePct || 0
    }

    return {
      weaponBase,
      weaponName: wInst ? findWeaponTpl(wInst.tplId).name + (wInst.level ? ` +${wInst.level}` : '') : Battle.weapons.find(w => w.id === weaponBase).name,
      maxHp: Math.round(maxHp),
      atkScale: +(1 + atkPct + atkFlat * .012).toFixed(3),
      defScale: +Math.max(.45, 1 - Math.min(.55, def)).toFixed(3),
      critBonus: +Math.min(.65, crit).toFixed(3),
      cdScale: +Math.max(.55, 1 - Math.min(.45, cd)).toFixed(3),
      poiseScale: +(1 + poisePct + poiseFlat * .012).toFixed(3),
      speedScale: +(1 + Math.min(.4, speed)).toFixed(3),
      dashScale: +(1 + Math.min(.4, dash)).toFixed(3),
      eddyScale: +(1 + eddyPct).toFixed(3),
      chips: (profile.equipped.chips || []).slice(0, 2)
    }
  }

  function rollDrop(enemyKind, districtTier = 1, elite = false, eddyScale = 1, rng = Math.random) {
    const baseEddies = enemyKind === 'boss' ? 220 : enemyKind === 'guard' ? 42 : enemyKind === 'drone' ? 34 : 28
    const eddies = Math.round(baseEddies * (1 + (districtTier - 1) * .35) * (elite ? 1.5 : 1) * eddyScale * (.85 + rng() * .3))
    const mats = {}
    const pickMat = () => {
      if (enemyKind === 'boss') { mats.core = 1; mats.alloy = 2 + districtTier; mats.neuro = 1; return }
      const r = rng()
      if (districtTier >= 4 && r < .24) mats.neuro = 1
      else if (districtTier >= 2 && r < .52) mats.alloy = 1 + (elite ? 1 : 0)
      else if (r < .72) mats.gel = 1
      else if (r < .88) mats.circuit = 1 + (elite ? 1 : 0)
      else mats.scrap = 1 + Math.floor(rng() * 2)
    }
    if (enemyKind === 'boss' || elite || rng() < .58) pickMat()

    let gear = null, weapon = null, chip = null
    const gearChance = enemyKind === 'boss' ? .85 : elite ? .38 : .08
    if (rng() < gearChance) {
      const allowedTiers = districtTier >= 4 ? ['rare', 'epic', 'legend']
        : districtTier >= 2 ? ['common', 'rare', 'epic']
        : ['common', 'rare']
      const pool = (rng() < .5 ? WEAPONS_CATALOG : GEAR_CATALOG).filter(x => allowedTiers.includes(x.tier))
      const pick = pool[Math.floor(rng() * pool.length)]
      if (pick) {
        if (pick.base) weapon = makeWeaponInstance(pick.id, 0)
        else gear = makeGearInstance(pick.id, 0)
      }
    }
    if (enemyKind === 'boss' || (elite && rng() < .35)) {
      const allChips = Battle.chips.map(c => c.id)
      chip = allChips[Math.floor(rng() * allChips.length)]
    }
    return {eddies, mats, weapon, gear, chip}
  }

  function applyDrop(profile, drop) {
    const notes = []
    if (drop.eddies) {
      profile.eddies += drop.eddies
      notes.push(`+${drop.eddies} €$`)
    }
    for (const [m, q] of Object.entries(drop.mats || {})) {
      if (!q) continue
      profile.materials[m] = (profile.materials[m] || 0) + q
      notes.push(`${findMat(m).name} ×${q}`)
    }
    if (drop.weapon) {
      profile.weapons.push(drop.weapon)
      notes.push(`武器「${findWeaponTpl(drop.weapon.tplId).name}」`)
    }
    if (drop.gear) {
      profile.gear.push(drop.gear)
      notes.push(`义体「${findGearTpl(drop.gear.tplId).name}」`)
    }
    if (drop.chip && !profile.chipsOwned.includes(drop.chip)) {
      profile.chipsOwned.push(drop.chip)
      const c = Battle.chips.find(x => x.id === drop.chip)
      if (c) notes.push(`永久芯片「${c.name}」`)
    }
    return notes
  }

  function dropCorpseOnDeath(profile, districtId, zoneId, x, y) {
    const lost = Math.floor(profile.eddies * .5)
    if (lost <= 0) return 0
    profile.eddies -= lost
    profile.corpse = {districtId, zoneId, x: Math.round(x), y: Math.round(y), amount: lost}
    return lost
  }

  function reclaimCorpse(profile) {
    if (!profile.corpse) return 0
    const amt = profile.corpse.amount
    profile.eddies += amt
    profile.corpse = null
    return amt
  }

  function recordBountyProgress(profile, kind, delta = 1) {
    profile.stats[kind] = (profile.stats[kind] || 0) + delta
    for (const b of BOUNTIES) {
      const st = profile.bounties[b.id]
      if (st && st.accepted && !st.claimed && b.kind === kind) {
        st.progress = Math.min(b.target, (st.progress || 0) + delta)
      }
    }
  }

  function claimBounty(profile, bountyId) {
    const b = BOUNTIES.find(x => x.id === bountyId)
    const st = profile.bounties[bountyId]
    if (!b || !st || !st.accepted || st.claimed || (st.progress || 0) < b.target) return null
    st.claimed = true
    profile.eddies += b.rewardEddies
    profile.materials[b.rewardMat] = (profile.materials[b.rewardMat] || 0) + b.rewardQty
    return {eddies: b.rewardEddies, mat: findMat(b.rewardMat).name, qty: b.rewardQty}
  }

  function shopStock(shopId, daySeed = 1) {
    if (shopId === 'clinic') return GEAR_CATALOG.filter(g => g.tier !== 'legend')
    if (shopId === 'guns') return WEAPONS_CATALOG.filter(w => w.tier !== 'legend')
    if (shopId === 'gate77') return [...MATERIALS.slice(0, 4), ...ITEMS.filter(i => i.id !== 'ramen')]
    if (shopId === 'blackmarket') {
      const pool = [...WEAPONS_CATALOG.filter(w => w.tier === 'epic' || w.tier === 'legend'),
        ...GEAR_CATALOG.filter(g => g.tier === 'epic' || g.tier === 'legend')]
      const picks = []
      let s = (daySeed * 2654435761) >>> 0
      while (picks.length < 6 && pool.length) {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0
        const idx = s % pool.length
        picks.push(pool.splice(idx, 1)[0])
      }
      return picks
    }
    return []
  }

  globalThis.RPG = {
    TIERS, MATERIALS, ITEMS, QUEST_ITEMS, WEAPONS_CATALOG, GEAR_CATALOG, AFFIX_POOL, BOUNTIES, SHOPS,
    findWeaponTpl, findGearTpl, findMat, findItem, findAffix,
    makeWeaponInstance, makeGearInstance, ensureProfile, activeWeaponInst, swapActiveWeapon,
    upgradeCost, canAfford, spend, upgradeItem, reforgeItem, salvageItem,
    computeStats, rollDrop, applyDrop, dropCorpseOnDeath, reclaimCorpse,
    recordBountyProgress, claimBounty, shopStock
  }
})()
