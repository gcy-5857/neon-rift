// Core Roguelite Engine for 《霓虹断层 · NEON RIFT》
// Lost Castle 2.5D perspective + Soul Knight lightweight loop + 6-tier Rarity & Deep Build Synergies.
// Includes: 6 rarities, 8 factions/elements, 32 named weapons, 24 skill cores (16 exclusive + 8 universal),
// 40 chips (incl. 8 dual-faction bridge chips), 6 elemental reactions, 24 named synergy combos,
// 4 regions + Abyss Loop room generator, merchant & forge logic, gems & permanent Codex.
(() => {
  'use strict'

  // ===================== 1. SIX RARITY TIERS =====================
  const RARITIES = [
    {tier:1, id:'common',   name:'普通', en:'Common',    color:'#B8BEC8', mult:1.00, chipMult:1.0, skillDmg:1.00, skillCd:1.00, affixes:0, procBonus:0,   pips:1, price:45,  beamH:34,  note:'基础效果'},
    {tier:2, id:'uncommon', name:'精良', en:'Uncommon',  color:'#4BE08A', mult:1.20, chipMult:1.3, skillDmg:1.20, skillCd:0.94, affixes:1, procBonus:0.2, pips:2, price:80,  beamH:52,  note:'+1 词条 · 效果+20%'},
    {tier:3, id:'rare',     name:'稀有', en:'Rare',      color:'#3FA9FF', mult:1.45, chipMult:1.6, skillDmg:1.40, skillCd:0.88, affixes:1, procBonus:0.5, pips:3, price:130, beamH:78,  note:'触发率+50% · 刃口发光'},
    {tier:4, id:'epic',     name:'史诗', en:'Epic',      color:'#B266FF', mult:1.75, chipMult:2.0, skillDmg:1.65, skillCd:0.82, affixes:2, procBonus:0.75,pips:4, price:200, beamH:112, note:'+2 词条 · 能量粒子'},
    {tier:5, id:'legend',   name:'传说', en:'Legendary', color:'#FFB020', mult:2.10, chipMult:2.5, skillDmg:1.95, skillCd:0.76, affixes:2, procBonus:1.0, pips:5, price:310, beamH:160, note:'进化形态 · 效果范围翻倍'},
    {tier:6, id:'mythic',   name:'神话', en:'Mythic',    color:'#FF3B5C', mult:2.50, chipMult:3.0, skillDmg:2.35, skillCd:0.70, affixes:3, procBonus:1.4, pips:6, price:480, beamH:240, note:'觉醒形态 · 彩虹流光'}
  ]

  const rarityOf = t => RARITIES[Math.max(0, Math.min(RARITIES.length - 1, (Number(t) || 1) - 1))]

  const AFFIXES = [
    {id:'atk',    name:'锋锐',   desc:'攻击 +10%',       atk:0.10},
    {id:'crit',   name:'精准',   desc:'暴击率 +8%',      crit:0.08},
    {id:'cdmg',   name:'致命',   desc:'暴伤 +22%',       critDmg:0.22},
    {id:'spd',    name:'迅捷',   desc:'移速 +8%',        speed:0.08},
    {id:'hp',     name:'坚韧',   desc:'生命上限 +14',    hp:14},
    {id:'cdr',    name:'超频',   desc:'技能冷却 -10%',   cdr:0.10},
    {id:'shield', name:'护盾',   desc:'护盾上限 +12',    shield:12},
    {id:'gold',   name:'贪婪',   desc:'金币掉落 +20%',   gold:0.20}
  ]

  // ===================== 2. EIGHT FACTIONS / ELEMENTS =====================
  const FACTIONS = [
    {id:'fire',   name:'燃烧', icon:'flame',    color:'#FF6A2B', desc:'命中点燃，持续灼烧',
      bonds:{2:'燃烧伤害 +30%', 4:'燃烧会扩散至附近敌人', 6:'燃烧敌人死亡时引爆火环'}},
    {id:'elec',   name:'电击', icon:'bolt',     color:'#FFE23B', desc:'伤害在敌人间连锁弹跳',
      bonds:{2:'连锁弹跳 +1', 4:'连锁 +2 并概率麻痹', 6:'每 5 秒全场随机落雷'}},
    {id:'ice',    name:'冰冻', icon:'snow',     color:'#7FE7FF', desc:'叠 5 层冻结目标',
      bonds:{2:'减速 +20%', 4:'冻结时间 +1 秒', 6:'冻结敌人受击伤害 +50%'}},
    {id:'toxic',  name:'毒蚀', icon:'toxic',    color:'#9BFF3B', desc:'叠层降低敌人防御',
      bonds:{2:'毒层上限 +3', 4:'毒素自动传染', 6:'满层触发剧毒爆炸'}},
    {id:'bleed',  name:'流血', icon:'bleed',    color:'#E0243F', desc:'持续掉血，移动时加深',
      bonds:{2:'流血伤害 +30%', 4:'流血可暴击', 6:'满层撕裂：额外造成 10% 最大生命伤'}},
    {id:'luck',   name:'赌运', icon:'dice',     color:'#FF4FD8', desc:'暴击、幸运与随机红利',
      bonds:{2:'暴击率 +10%', 4:'暴击回复 1 点生命', 6:'暴击有 7% 概率造成三倍伤害'}},
    {id:'shadow', name:'暗影', icon:'crescent', color:'#8A5CFF', desc:'翻滚、背刺与残影分身',
      bonds:{2:'翻滚后下一击必暴', 4:'背刺伤害 +60%', 6:'翻滚留下自动协同攻击的残影'}},
    {id:'mech',   name:'机械', icon:'gear',     color:'#4FD1C5', desc:'护盾、炮台与重甲支援',
      bonds:{2:'开局与清房获得 +20 护盾', 4:'炮台上限 +1', 6:'炮台与召唤物继承武器元素'}}
  ]
  const factionOf = id => FACTIONS.find(f => f.id === id) || FACTIONS[0]

  // ===================== 3. SIX ELEMENTAL REACTIONS =====================
  const REACTIONS = [
    {id:'steam',     pair:['fire','ice'],   name:'蒸汽爆破', color:'#c4f4ff', desc:'大范围高温蒸汽爆炸'},
    {id:'overload',  pair:['fire','elec'],  name:'过载',     color:'#ffaa3b', desc:'高额爆炸并强力击退'},
    {id:'supercond', pair:['ice','elec'],   name:'超导',     color:'#7fe7ff', desc:'目标防御 -40%，持续 5 秒'},
    {id:'toxburst',  pair:['toxic','fire'], name:'毒爆',     color:'#b8ff3b', desc:'引爆毒素并留下持续毒云'},
    {id:'brittle',   pair:['toxic','ice'],  name:'脆化',     color:'#72ffd4', desc:'目标下次受击必定暴击'},
    {id:'paralyze',  pair:['toxic','elec'], name:'神经麻痹', color:'#e7ff55', desc:'麻痹眩晕 1.5 秒'}
  ]

  function matchReaction(a, b) {
    if (!a || !b || a === b) return null
    return REACTIONS.find(r => (r.pair[0] === a && r.pair[1] === b) || (r.pair[0] === b && r.pair[1] === a)) || null
  }

  // ===================== 4. EIGHT WEAPON CLASSES & 32 NAMED WEAPONS =====================
  const WEAPON_CLASSES = {
    blade:    {id:'blade',    name:'刀',     role:'均衡近战', speed:'快',   range:'短',   trait:'挥砍可劈碎敌方飞行子弹',   finisher:'圆月回旋'},
    gauntlet: {id:'gauntlet', name:'拳套',   role:'贴身快打', speed:'极快', range:'极短', trait:'连击叠势能，越打攻速越快', finisher:'雷鸣三式'},
    spear:    {id:'spear',    name:'矛',     role:'中距穿刺', speed:'中',   range:'中长', trait:'攻击天然贯穿整排敌人',     finisher:'破阵贯刺'},
    katana:   {id:'katana',   name:'武士刀', role:'高暴击',   speed:'中',   range:'中短', trait:'自带 +15% 暴击率',         finisher:'刹那居合'},
    pistol:   {id:'pistol',   name:'双枪',   role:'远程速射', speed:'快',   range:'远',   trait:'自动锁定最近敌人点射',     finisher:'乱舞弹幕'},
    rifle:    {id:'rifle',    name:'步枪',   role:'远程重击', speed:'慢',   range:'全屏', trait:'距离越远伤害越高(最高+40%)',finisher:'过载轨炮'},
    hammer:   {id:'hammer',   name:'锤',     role:'范围重击', speed:'慢',   range:'中',   trait:'挥锤自带霸体，不易被打断', finisher:'震地断层'},
    disc:     {id:'disc',     name:'回旋盘', role:'中距多段', speed:'中',   range:'中远', trait:'去程与回程各穿透命中一次', finisher:'悬停绞盘'}
  }

  // 8 classes × 4 unique factions = 32 weapons (each faction appears exactly 4 times)
  const WEAPONS = [
    // 刀 (blade)
    {id:'w_blade_fire',   base:'blade',    faction:'fire',   name:'街区弧光刀',   perk:'圆月回旋留下一圈 2 秒火环',         mythic:'觉醒：圆月回旋化为 1.5 秒火焰龙卷'},
    {id:'w_blade_bleed',  base:'blade',    faction:'bleed',  name:'血月短刃',     perk:'每刀叠 1 层流血，三连全中额外 +2 层', mythic:'觉醒：三连斩引爆目标全部流血'},
    {id:'w_blade_shadow', base:'blade',    faction:'shadow', name:'影缝刀',       perk:'翻滚后首刀化为瞬移背刺斩',           mythic:'觉醒：每次瞬移斩留下影分身补刀'},
    {id:'w_blade_luck',   base:'blade',    faction:'luck',   name:'黑桃切牌刀',   perk:'暴击时甩出 1 张追踪霓虹扑克',       mythic:'觉醒：暴击连甩 3 张金边穿透扑克'},
    // 拳套 (gauntlet)
    {id:'w_gaunt_elec',   base:'gauntlet', faction:'elec',   name:'雷鸣指虎',     perk:'每第 3 拳放出连锁闪电',             mythic:'觉醒：雷鸣三式召唤落雷矩阵'},
    {id:'w_gaunt_mech',   base:'gauntlet', faction:'mech',   name:'液压臂铠',     perk:'连击每拳获得 2 点纳米护盾',         mythic:'觉醒：满盾时雷鸣三式轰出冲击波'},
    {id:'w_gaunt_fire',   base:'gauntlet', faction:'fire',   name:'熔炉拳',       perk:'势能叠满后每拳附带爆燃爆炸',         mythic:'觉醒：持续喷涌炽焰拳风'},
    {id:'w_gaunt_toxic',  base:'gauntlet', faction:'toxic',  name:'毒针义拳',     perk:'每拳注射 1 层剧毒，满层触发毒爆',   mythic:'觉醒：毒爆额外生成腐蚀毒雾'},
    // 矛 (spear)
    {id:'w_spear_ice',    base:'spear',    faction:'ice',    name:'霜牙长矛',     perk:'贯刺路径结冰并叠加冰霜层数',         mythic:'觉醒：破阵贯刺冻结整条路径'},
    {id:'w_spear_elec',   base:'spear',    faction:'elec',   name:'磁轨长枪',     perk:'贯刺吸附路径敌人并感电连锁',         mythic:'觉醒：终点降下高压电磁柱'},
    {id:'w_spear_bleed',  base:'spear',    faction:'bleed',  name:'荒坂仪仗枪',   perk:'单次贯穿敌人越多，叠血层数越高',     mythic:'觉醒：贯穿全员立刻触发撕裂'},
    {id:'w_spear_mech',   base:'spear',    faction:'mech',   name:'工程钻矛',     perk:'终结技终点钉下一座 3 秒迷你炮台',   mythic:'觉醒：终点同时部署双联激光哨'},
    // 武士刀 (katana)
    {id:'w_katana_bleed', base:'katana',   faction:'bleed',  name:'赤红觉刀',     perk:'居合穿过的敌人直接叠满流血',         mythic:'觉醒：居合路径绽放赤月血刃'},
    {id:'w_katana_shadow',base:'katana',   faction:'shadow', name:'夜鸦太刀',     perk:'居合后 0.5 秒残留影分身补斩',       mythic:'觉醒：连续生成双重居合影斩'},
    {id:'w_katana_ice',   base:'katana',   faction:'ice',    name:'冰川·雪月',    perk:'暴击直接冻结敌人 0.6 秒',           mythic:'觉醒：冻结瞬间碎裂冰晶溅射'},
    {id:'w_katana_fire',  base:'katana',   faction:'fire',   name:'热能觉刀',     perk:'居合留下一道炙热燃烧刀痕',           mythic:'觉醒：刀痕引爆整条烈焰墙'},
    // 双枪 (pistol)
    {id:'w_pistol_luck',  base:'pistol',   faction:'luck',   name:'黑桃左轮',     perk:'每第 6 发必暴并向周围弹射',         mythic:'觉醒：暴击概率触发双发金弹'},
    {id:'w_pistol_fire',  base:'pistol',   faction:'fire',   name:'燃烧弹双枪',   perk:'高热子弹持续点燃敌人',               mythic:'觉醒：乱舞弹幕末发引爆火海'},
    {id:'w_pistol_toxic', base:'pistol',   faction:'toxic',  name:'腐蚀针枪',     perk:'穿透毒针持续叠加降防毒素',           mythic:'觉醒：乱舞弹幕化为毒针暴雨'},
    {id:'w_pistol_elec',  base:'pistol',   faction:'elec',   name:'电弧双枪',     perk:'子弹命中后在敌人间弹跳感电',         mythic:'觉醒：弹幕连成高压电网'},
    // 步枪 (rifle)
    {id:'w_rifle_toxic',  base:'rifle',    faction:'toxic',  name:'酸蚀狙击',     perk:'轨炮贯穿路径留下持续毒雾带',         mythic:'觉醒：毒雾带持续腐蚀并引爆'},
    {id:'w_rifle_ice',    base:'rifle',    faction:'ice',    name:'零度轨道炮',   perk:'命中叠 2 层冰，对冻结目标伤 +50%',   mythic:'觉醒：轨炮冻结路径并引爆碎冰'},
    {id:'w_rifle_elec',   base:'rifle',    faction:'elec',   name:'超导轨炮',     perk:'贯穿后在每名命中敌人身上引爆电击',   mythic:'觉醒：全屏双轨超导雷射'},
    {id:'w_rifle_shadow', base:'rifle',    faction:'shadow', name:'幽灵消音枪',   perk:'背射或远距(>460)射击必定暴击',       mythic:'觉醒：暴击后自动进入短瞬潜行'},
    // 锤 (hammer)
    {id:'w_hammer_mech',  base:'hammer',   faction:'mech',   name:'铸山之誓',     perk:'每次砸地获得 8 点护盾',             mythic:'觉醒：护盾溢流化为环形震波'},
    {id:'w_hammer_ice',   base:'hammer',   faction:'ice',    name:'冰川破碎锤',   perk:'重砸冻结目标触发大范围碎冰爆炸',     mythic:'觉醒：震地断层掀起万里冰棱'},
    {id:'w_hammer_luck',  base:'hammer',   faction:'luck',   name:'老虎机重锤',   perk:'砸地随机蹦出金币、血球或大爆炸',     mythic:'觉醒：必出 777 金色大奖震波'},
    {id:'w_hammer_bleed', base:'hammer',   faction:'bleed',  name:'屠宰锤',       perk:'震晕同时强力撕裂，叠 3 层流血',     mythic:'觉醒：震地处决重伤流血敌人'},
    // 回旋盘 (disc)
    {id:'w_disc_shadow',  base:'disc',     faction:'shadow', name:'第四十六号光环',perk:'高速回旋并留下暗影残像伤害',       mythic:'觉醒：悬停绞盘化为双生影环'},
    {id:'w_disc_toxic',   base:'disc',     faction:'toxic',  name:'剧毒切割盘',   perk:'飞行轨迹留下 2 秒剧毒切线',         mythic:'觉醒：毒线尽头炸出大毒云'},
    {id:'w_disc_mech',    base:'disc',     faction:'mech',   name:'无人机刃盘',   perk:'盘在终点自动悬停多段切割',           mythic:'觉醒：悬停刃盘附带追踪激光'},
    {id:'w_disc_luck',    base:'disc',     faction:'luck',   name:'轮盘赌飞盘',   perk:'每次投掷随机飞出 1～4 枚飞盘',       mythic:'觉醒：必出 3～5 枚暴击金盘'}
  ]
  const weaponOf = id => WEAPONS.find(w => w.id === id) || WEAPONS[0]

  // ===================== 5. 24 SKILL CORES (16 EXCLUSIVE + 8 UNIVERSAL) =====================
  const SKILLS = [
    // 16 Exclusive cores (reusing & supercharging existing 8 roles × 2 skills)
    {id:'pulse',     role:'ronin',    factions:['elec'],           name:'断层斩',     cd:4.5, desc:'近身电磁震退，0.38秒后二次断层',        legend:'传说：断层连发 3 段',       mythic:'觉醒：每段留下 2 秒电场'},
    {id:'iaido',     role:'ronin',    factions:['fire'],           name:'红莲居合',   cd:5.2, desc:'无敌穿刺直线，终点红莲剑气爆燃',        legend:'传说：折返穿刺 2 次',       mythic:'觉醒：路径化为烈焰走廊'},
    {id:'dice',      role:'gambler',  factions:['luck'],           name:'命运轮盘',   cd:5.8, desc:'掷出 1-6 点触发不同强力随机效果',       legend:'传说：掷 2 颗取高点',       mythic:'觉醒：6 点连爆 2 次'},
    {id:'royal',     role:'gambler',  factions:['luck'],           name:'同花顺',     cd:5.6, desc:'扇形甩出 5 张穿透霓虹扑克',             legend:'传说：扑克增至 8 张',       mythic:'觉醒：必暴 + 金筹码轰炸'},
    {id:'dance',     role:'ninja',    factions:['shadow'],         name:'瞬影剑舞',   cd:6.5, desc:'无敌 0.8 秒高速追斩 5 次',              legend:'传说：追斩增至 8 次',       mythic:'觉醒：每斩留分身补刀'},
    {id:'phantom',   role:'ninja',    factions:['shadow','bleed'], name:'影爆苦无',   cd:5.0, desc:'后跃扇形苦无，命中后延迟引爆',          legend:'传说：苦无增至 8 枚',       mythic:'觉醒：爆炸直接叠满流血'},
    {id:'hack',      role:'hacker',   factions:['toxic'],          name:'全域破解',   cd:6.0, desc:'清弹 + 全场伤害 + 4 秒增伤漏洞',        legend:'传说：漏洞持续翻倍',        mythic:'觉醒：漏洞传染附近敌人'},
    {id:'overload',  role:'hacker',   factions:['elec'],           name:'数据虹吸',   cd:5.4, desc:'连锁电弧攻击 4 目标并重置翻滚',         legend:'传说：连锁增至 7 目标',     mythic:'觉醒：电弧同时回复护盾'},
    {id:'aegis',     role:'tank',     factions:['mech'],           name:'堡垒震击',   cd:7.2, desc:'获得护盾并重砸震晕周围敌人',            legend:'传说：连续震击 2 次',       mythic:'觉醒：护盾破裂自动震击'},
    {id:'ram',       role:'tank',     factions:['mech'],           name:'铁壁冲锋',   cd:6.0, desc:'无敌架盾强突清弹并撞飞沿途敌人',        legend:'传说：冲锋距离 +60%',       mythic:'觉醒：终点产生巨型冲击波'},
    {id:'heal',      role:'medic',    factions:['toxic','mech'],   name:'生命力场',   cd:8.5, desc:'清弹回血，展开 4.5 秒治疗腐蚀力场',     legend:'传说：力场范围 +50%',       mythic:'觉醒：力场敌人每秒叠毒'},
    {id:'serum',     role:'medic',    factions:['bleed'],          name:'肾上腺注射', cd:7.0, desc:'获得护盾与 4.5 秒攻速/伤害狂飙',        legend:'传说：狂飙时间 +3 秒',      mythic:'觉醒：狂飙期间攻击吸血'},
    {id:'barrage',   role:'gunner',   factions:['fire'],           name:'轨道轰炸',   cd:6.2, desc:'后撤召唤 3 次追踪高爆轰炸',             legend:'传说：轰炸增至 5 次',       mythic:'觉醒：落点留下燃烧火海'},
    {id:'snipe',     role:'gunner',   factions:['ice','elec'],     name:'超导贯杀',   cd:5.5, desc:'贯穿全场的必暴超导激光',                legend:'传说：连发 2 道激光',       mythic:'觉醒：激光整条路径冻结'},
    {id:'turret',    role:'engineer', factions:['mech'],           name:'双联哨戒',   cd:7.0, desc:'部署自动炮台，已有则超载齐射',          legend:'传说：炮台上限 +1',         mythic:'觉醒：炮台继承武器元素'},
    {id:'minefield', role:'engineer', factions:['elec'],           name:'磁暴地雷阵', cd:6.0, desc:'前方布设 3 枚感应磁暴地雷',             legend:'传说：地雷增至 6 枚',       mythic:'觉醒：爆炸触发连锁闪电'},
    // 8 Universal cores (equippable by any character)
    {id:'molotov',       role:null, factions:['fire'],   name:'燃烧瓶',     cd:5.2, desc:'投掷烈焰瓶，留下 4 秒燃烧火海',       legend:'传说：一次连扔 3 瓶',       mythic:'觉醒：火海持续向外蔓延'},
    {id:'tesla',         role:null, factions:['elec'],   name:'特斯拉线圈', cd:6.2, desc:'部署电弧线圈，电击周围 5 秒',         legend:'传说：同时立起 2 座线圈',   mythic:'觉醒：线圈间连成高压电网'},
    {id:'frostnova',     role:null, factions:['ice'],    name:'冰霜新星',   cd:5.8, desc:'以自身为中心寒霜爆发并冻结敌人',       legend:'传说：爆发范围 +50%',       mythic:'觉醒：冻结目标受击伤害翻倍'},
    {id:'viruscloud',    role:null, factions:['toxic'],  name:'病毒云',     cd:6.5, desc:'释放跟随自身的剧毒腐蚀云 6 秒',       legend:'传说：持续延长至 10 秒',    mythic:'觉醒：毒云伤害转化为回复'},
    {id:'bloodpact',     role:null, factions:['bleed'],  name:'血祭',       cd:6.8, desc:'献祭 10% 生命，5 秒内吸血且伤+40%',   legend:'传说：释放不再扣除生命',    mythic:'觉醒：击杀刷新狂血时间'},
    {id:'luckycoin',     role:null, factions:['luck'],   name:'幸运硬币',   cd:5.5, desc:'正面下 3 击必暴；反面回满护盾',       legend:'传说：正反双收益全拿',      mythic:'觉醒：正面暴击增至 6 次'},
    {id:'smokebomb',     role:null, factions:['shadow'], name:'烟雾弹',     cd:6.0, desc:'潜行 3 秒，破隐首击三倍伤害',         legend:'传说：潜行延长至 5 秒',     mythic:'觉醒：烟雾内留下攻击分身'},
    {id:'reflectshield', role:null, factions:['mech'],   name:'能量护盾',   cd:6.4, desc:'获得高额护盾并反弹敌方飞行子弹',       legend:'传说：反弹时间翻倍',        mythic:'觉醒：反弹子弹继承武器元素'}
  ]
  const skillOf = id => SKILLS.find(s => s.id === id) || SKILLS[0]

  // ===================== 6. 40 CHIPS (8 FACTIONS × 5, INCL. 8 BRIDGE CHIPS) =====================
  const CHIPS = [
    // 🔥 Fire
    {id:'c_ember',     factions:['fire'],           name:'余烬弹头',   desc:'攻击有概率点燃敌人（随品质提升）',       kind:'procFire',    val:0.15},
    {id:'c_fuel',      factions:['fire'],           name:'助燃剂',     desc:'燃烧伤害提升 +25%（随品质放大）',         kind:'fireDmg',     val:0.25},
    {id:'c_firestep',  factions:['fire'],           name:'火痕步',     desc:'翻滚路径留下炙热燃烧火痕',               kind:'rollFire',    val:18},
    {id:'c_immolate',  factions:['fire'],           name:'焚身',       desc:'生命低于 40% 时每次攻击必定点燃并增伤',   kind:'lowHpFire',   val:0.22},
    {id:'c_plasma',    factions:['fire','elec'],    name:'等离子过载', desc:'【双流派】燃烧目标受到电击与过载伤 +30%', kind:'fireElec',    val:0.30},
    // ⚡ Electric
    {id:'c_capacitor', factions:['elec'],           name:'电容器',     desc:'攻击有概率放出连锁闪电',                 kind:'procElec',    val:0.15},
    {id:'c_conductor', factions:['elec'],           name:'导体',       desc:'连锁闪电弹跳次数额外 +1',                kind:'elecChain',   val:1},
    {id:'c_static',    factions:['elec'],           name:'静电护甲',   desc:'受击时向外释放高压反击电环',             kind:'hurtElec',    val:28},
    {id:'c_chargeroll',factions:['elec'],           name:'充能翻滚',   desc:'翻滚后下一击必定触发连锁闪电',           kind:'rollElec',    val:1},
    {id:'c_cryoarc',   factions:['elec','ice'],     name:'冷凝超导',   desc:'【双流派】感电或超导目标冰霜叠层加速',   kind:'elecIce',     val:0.50},
    // ❄️ Ice
    {id:'c_frostcore', factions:['ice'],            name:'霜之核',     desc:'攻击额外叠加冰霜寒气层数',               kind:'procIce',     val:1},
    {id:'c_deepcold',  factions:['ice'],            name:'深寒',       desc:'冻结持续时间 +0.6 秒',                   kind:'freezeDur',   val:0.6},
    {id:'c_shatter',   factions:['ice'],            name:'碎冰者',     desc:'对冻结目标伤害 +40%',                    kind:'shatterDmg',  val:0.40},
    {id:'c_iceguard',  factions:['ice'],            name:'寒气护盾',   desc:'每冻结 1 名敌人获得 6 点护盾',           kind:'freezeShield',val:6},
    {id:'c_frostrot',  factions:['ice','toxic'],    name:'冰毒共生',   desc:'【双流派】被冻结的敌人每秒自动叠毒',     kind:'iceToxic',    val:1},
    // ☠️ Toxic
    {id:'c_venom',     factions:['toxic'],          name:'毒囊',       desc:'攻击附加持续降防剧毒层数',               kind:'procToxic',   val:1},
    {id:'c_acid',      factions:['toxic'],          name:'强酸',       desc:'每层剧毒额外降低敌人防御 3%',            kind:'acidShred',   val:0.03},
    {id:'c_plague',    factions:['toxic'],          name:'瘟疫',       desc:'中毒敌人死亡时将毒层传染给周围',         kind:'toxicSpread', val:1},
    {id:'c_antitox',   factions:['toxic'],          name:'抗毒体',     desc:'毒素触发时回复微量生命并增强减伤',       kind:'toxicHeal',   val:2},
    {id:'c_rotbleed',  factions:['toxic','bleed'],  name:'毒刃放血',   desc:'【双流派】中毒敌人受到流血伤害 +40%',    kind:'toxicBleed',  val:0.40},
    // 🩸 Bleed
    {id:'c_serrated',  factions:['bleed'],          name:'锯齿刃',     desc:'攻击叠加撕裂流血层数',                   kind:'procBleed',   val:1},
    {id:'c_vamp',      factions:['bleed'],          name:'嗜血',       desc:'击杀流血敌人回复 3 点生命',              kind:'bleedKillHp', val:3},
    {id:'c_artery',    factions:['bleed'],          name:'动脉切割',   desc:'暴击瞬间额外叠加 3 层流血',              kind:'critBleed',   val:3},
    {id:'c_frenzy',    factions:['bleed'],          name:'狂暴',       desc:'生命越低攻击伤害与攻速越高',             kind:'lowHpAtk',    val:0.35},
    {id:'c_bloodbet',  factions:['bleed','luck'],   name:'血赌',       desc:'【双流派】流血高层目标受暴击率 +25%',    kind:'bleedCrit',   val:0.25},
    // 🎲 Luck
    {id:'c_luckcore',  factions:['luck'],           name:'幸运芯',     desc:'暴击率 +10%',                            kind:'critRate',    val:0.10},
    {id:'c_double',    factions:['luck'],           name:'双倍下注',   desc:'暴击伤害倍率 +35%',                      kind:'critDmg',     val:0.35},
    {id:'c_goldrain',  factions:['luck'],           name:'金币雨',     desc:'金币掉落 +35%',                          kind:'goldBonus',   val:0.35},
    {id:'c_laststand', factions:['luck'],           name:'最后一搏',   desc:'致命一击保底留 1 血并无敌（每区 1 次）', kind:'cheatDeath',  val:1},
    {id:'c_shadowbet', factions:['luck','shadow'],  name:'影子赌局',   desc:'【双流派】翻滚后 2 秒内暴击率 +30%',     kind:'rollCrit',    val:0.30},
    // 👤 Shadow
    {id:'c_nightwalk', factions:['shadow'],         name:'夜行者',     desc:'背刺伤害 +40%',                          kind:'backstab',    val:0.40},
    {id:'c_clone',     factions:['shadow'],         name:'残影',       desc:'翻滚原地留下自动斩击的影分身',           kind:'rollClone',   val:1},
    {id:'c_swift',     factions:['shadow'],         name:'疾影',       desc:'翻滚冷却 -25%，移速 +10%',               kind:'rollCdr',     val:0.25},
    {id:'c_exec',      factions:['shadow'],         name:'处刑人',     desc:'对生命低于 30% 的敌人伤害 +45%',         kind:'lowTargetDmg',val:0.45},
    {id:'c_shadowgun', factions:['shadow','mech'],  name:'暗影机关',   desc:'【双流派】翻滚残影发射追踪激光弹',       kind:'cloneShoot',  val:1},
    // 🛡️ Mech
    {id:'c_shield',    factions:['mech'],           name:'能量护盾',   desc:'护盾上限 +20，脱战 2 秒自动回复',        kind:'maxShield',   val:20},
    {id:'c_turretcap', factions:['mech'],           name:'炮台扩容',   desc:'炮台数量上限 +1，伤害 +20%',             kind:'turretCap',   val:1},
    {id:'c_reactive',  factions:['mech'],           name:'反应装甲',   desc:'护盾破碎时释放范围震荡反击',             kind:'shieldBurst', val:45},
    {id:'c_autorep',   factions:['mech'],           name:'自修复',     desc:'每清空 1 个房间自动回复 12 点生命',      kind:'roomHeal',    val:12},
    {id:'c_elembarrel',factions:['mech','fire'],    name:'元素炮管',   desc:'【双流派】炮台与召唤物继承武器元素与燃烧',kind:'turretElem',  val:1}
  ]
  const chipOf = id => CHIPS.find(c => c.id === id) || CHIPS[0]

  // ===================== 7. 24 NAMED SYNERGY COMBOS =====================
  const COMBOS = [
    {id:'mjolnir',     name:'雷神之锤',   req:'锤 + 电击×2',             desc:'震地断层砸出 8 道连锁闪电',         check:(w,s,b)=>w.base==='hammer' && b.elec>=2},
    {id:'senbon',      name:'千本樱',     req:'武士刀 + 瞬影剑舞 + 流血×2',desc:'剑舞每一斩直接叠满流血',           check:(w,s,b)=>w.base==='katana' && s.id==='dance' && b.bleed>=2},
    {id:'allin',       name:'全押',       req:'命运轮盘 + 赌运×3',        desc:'命运轮盘只会掷出 4～6 点大奖',      check:(w,s,b)=>s.id==='dice' && b.luck>=3},
    {id:'frostdisc',   name:'冰封回旋',   req:'回旋盘 + 冰冻×2',          desc:'回旋盘路径冻结并降下冰霜带',        check:(w,s,b)=>w.base==='disc' && b.ice>=2},
    {id:'turretarmy',  name:'炮台军团',   req:'双联哨戒 + 机械×4',        desc:'最多部署 4 座炮台并继承武器元素',   check:(w,s,b)=>s.id==='turret' && b.mech>=4},
    {id:'zerovirus',   name:'零号病毒',   req:'全域破解 + 毒蚀×2',        desc:'漏洞化为自动传染的剧毒病毒',        check:(w,s,b)=>s.id==='hack' && b.toxic>=2},
    {id:'flamerail',   name:'烈焰轨道',   req:'步枪 + 燃烧×2',            desc:'贯穿射线沿途点燃持续火墙',          check:(w,s,b)=>w.base==='rifle' && b.fire>=2},
    {id:'ironcounter', name:'铁壁反击',   req:'铁壁冲锋 + 暗影×1',        desc:'翻滚或冲锋后受击反弹 300% 伤害',    check:(w,s,b)=>s.id==='ram' && b.shadow>=1},
    {id:'sunset',      name:'双枪日落',   req:'双枪 + 超导贯杀 + 赌运×2', desc:'每第 6 发必暴并触发连环弹射',       check:(w,s,b)=>w.base==='pistol' && s.id==='snipe' && b.luck>=2},
    {id:'lotusfire',   name:'红莲业火',   req:'红莲居合 + 燃烧×3',        desc:'居合终点炸裂为超大范围火海',        check:(w,s,b)=>s.id==='iaido' && b.fire>=3},
    {id:'riftstorm',   name:'断层雷暴',   req:'断层斩 + 电击×3',          desc:'二次断层化为持续 2 秒的连锁雷暴',   check:(w,s,b)=>s.id==='pulse' && b.elec>=3},
    {id:'dataplague',  name:'数据瘟疫',   req:'数据虹吸 + 毒蚀 + 电击',   desc:'电弧叠毒且毒爆自动再触发电链',      check:(w,s,b)=>s.id==='overload' && b.toxic>=1 && b.elec>=1},
    {id:'carpetbomb',  name:'地毯轰炸',   req:'轨道轰炸 + 燃烧×2',        desc:'轨道轰炸次数翻倍并铺满燃烧区',      check:(w,s,b)=>s.id==='barrage' && b.fire>=2},
    {id:'frostsnipe',  name:'霜之贯杀',   req:'超导贯杀 + 冰冻×2',        desc:'超导激光直接冻结整条直线敌人',      check:(w,s,b)=>s.id==='snipe' && b.ice>=2},
    {id:'aegisheart',  name:'堡垒之心',   req:'堡垒震击 + 机械×3',        desc:'护盾蓄满时自动震击周围敌人',        check:(w,s,b)=>s.id==='aegis' && b.mech>=3},
    {id:'toxicfield',  name:'圣疗领域',   req:'生命力场 + 毒蚀×2',        desc:'医疗力场对敌剧毒叠层速度翻倍',      check:(w,s,b)=>s.id==='heal' && b.toxic>=2},
    {id:'bloodrush',   name:'狂血注射',   req:'肾上腺注射 + 流血×2',      desc:'狂飙期间流血伤害翻倍且附带吸血',    check:(w,s,b)=>s.id==='serum' && b.bleed>=2},
    {id:'shadowclone', name:'影分身之术', req:'影爆苦无 + 暗影×3',        desc:'每枚苦无落地生成影分身斩击',        check:(w,s,b)=>s.id==='phantom' && b.shadow>=3},
    {id:'magmine',     name:'磁暴雷区',   req:'磁暴地雷阵 + 电击×2',      desc:'布雷数量翻倍且引爆互相连锁闪电',    check:(w,s,b)=>s.id==='minefield' && b.elec>=2},
    {id:'royalblood',  name:'皇家同花顺', req:'同花顺 + 赌运 + 流血',     desc:'霓虹扑克暴击瞬间叠满流血',          check:(w,s,b)=>s.id==='royal' && b.luck>=1 && b.bleed>=1},
    {id:'iceshatter',  name:'碎冰重击',   req:'锤 + 冰冻×4',              desc:'重锤砸碎冻结敌人引发全场碎冰爆',    check:(w,s,b)=>w.base==='hammer' && b.ice>=4},
    {id:'firewheel',   name:'圆月火轮',   req:'刀 + 燃烧 + 暗影',         desc:'圆月回旋化为 1.5 秒烈焰影旋风',     check:(w,s,b)=>w.base==='blade' && b.fire>=1 && b.shadow>=1},
    {id:'kof',         name:'拳皇',       req:'拳套 + 燃烧 + 电击',       desc:'势能叠满后每拳触发过载爆炸',        check:(w,s,b)=>w.base==='gauntlet' && b.fire>=1 && b.elec>=1},
    {id:'piercecity',  name:'一枪穿城',   req:'矛 + 冰冻 + 电击',         desc:'贯刺命中必定瞬间触发超导降防',      check:(w,s,b)=>w.base==='spear' && b.ice>=1 && b.elec>=1}
  ]

  // ===================== 8. CONSUMABLES, ROLES & 4 REGIONS =====================
  const ITEMS = [
    {id:'potion',  name:'治疗药水', color:'#64ffc0', price:35, desc:'立刻回复 45% 最大生命'},
    {id:'grenade', name:'高爆手雷', color:'#ff6a2b', price:30, desc:'前方投掷爆燃手雷，高伤并震晕杂兵'},
    {id:'elixir',  name:'能量药剂', color:'#45eaff', price:40, desc:'立刻重置技能冷却并获得 24 护盾'}
  ]
  const itemOf = id => ITEMS.find(i => i.id === id) || ITEMS[0]

  const ROLE_STARTERS = {
    ronin:    {cost:0,   weapon:'w_blade_fire',   skill:'pulse',   color:'#ffeb38'},
    gambler:  {cost:0,   weapon:'w_pistol_luck',  skill:'dice',    color:'#ff5386'},
    ninja:    {cost:0,   weapon:'w_katana_shadow',skill:'dance',   color:'#bd89ff'},
    hacker:   {cost:0,   weapon:'w_disc_shadow',  skill:'hack',    color:'#45eaff'},
    tank:     {cost:80,  weapon:'w_hammer_mech',  skill:'aegis',   color:'#6f9bff'},
    medic:    {cost:100, weapon:'w_pistol_toxic', skill:'heal',    color:'#64ffc0'},
    gunner:   {cost:120, weapon:'w_rifle_elec',   skill:'barrage', color:'#ff9044'},
    engineer: {cost:150, weapon:'w_gaunt_mech',   skill:'turret',  color:'#e7dfac'}
  }

  const REGIONS = [
    {
      index:0, id:'station07', name:'七号站', sub:'午夜断电 · 末班车地下城', color:'#89c2c9',
      bgs:['gate','lab','rail'], bossBg:'core',
      bossKind:'zero', bossName:'机械站长 · 零点',
      bossLine:'“七号站将在午夜断电——没有车票的人，谁也别想离开。”',
      mobs:['hound','guard','drone'],
      dropWeights:[55, 35, 10, 0, 0, 0], bossMinTier:2, bossMaxTier:3,
      gems:25
    },
    {
      index:1, id:'watson', name:'沃森夜市', sub:'霓虹雨巷 · 赛博精神病领地', color:'#ff9044',
      bgs:['watson','lab'], bossBg:'watson',
      bossKind:'hummingbird', bossName:'赛博精神病 · 蜂鸟',
      bossLine:'“听见雨声了吗？那是我义体过载的心跳——快跑吧！”',
      mobs:['hound','guard','punk','berserker','drone'],
      dropWeights:[25, 40, 28, 7, 0, 0], bossMinTier:3, bossMaxTier:4,
      gems:40
    },
    {
      index:2, id:'pacifica', name:'太平洲', sub:'霓虹赌城 · 荒坂雇佣防线', color:'#ff5386',
      bgs:['pacifica','rail'], bossBg:'pacifica',
      bossKind:'twins', bossName:'镜面双子 · 红黑',
      bossLine:'“两把枪、两张底牌——能活着走出长廊的人，才有资格见重锤。”',
      mobs:['guard','shielder','sniper','punk','berserker'],
      dropWeights:[0, 30, 40, 25, 5, 0], bossMinTier:4, bossMaxTier:5,
      gems:60
    },
    {
      index:3, id:'arasaka', name:'荒坂塔', sub:'地下 47 层 · 终极清道夫', color:'#e6394c',
      bgs:['tower','core'], bossBg:'tower',
      bossKind:'smasher', bossName:'亚当重锤',
      bossLine:'“又一块会动的肉块？让我看看你这身破烂，能挨我几发重炮。”',
      mobs:['eliteguard','shielder','sniper','bomber','berserker'],
      dropWeights:[0, 0, 35, 45, 18, 2], bossMinTier:5, bossMaxTier:6,
      gems:100
    }
  ]

  // ===================== 9. RNG, DROPS, INSTANCES & BUILD CALC =====================
  function mulberry32(seed) {
    let a = (seed >>> 0) || 1
    return () => {
      a = (a + 0x6D2B79F5) >>> 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  function rollRarity(regionIdx = 0, loop = 0, rng = Math.random, bonusTier = 0) {
    const weights = loop > 0
      ? [0, 0, 0, 40, 45, 15]
      : (REGIONS[regionIdx] || REGIONS[0]).dropWeights
    const total = weights.reduce((s, v) => s + v, 0) || 1
    let r = rng() * total
    let tier = 1
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i]
      if (r <= 0) { tier = i + 1; break }
    }
    return Math.max(1, Math.min(6, tier + bonusTier))
  }

  function rollAffixes(tier, rng = Math.random) {
    const count = rarityOf(tier).affixes
    const pool = AFFIXES.slice()
    const picked = []
    for (let i = 0; i < count && pool.length; i++) {
      const idx = Math.floor(rng() * pool.length)
      picked.push(pool.splice(idx, 1)[0].id)
    }
    return picked
  }

  function makeWeapon(id, rarity = 1, rng = Math.random) {
    const tpl = weaponOf(id)
    const r = Math.max(1, Math.min(6, rarity))
    return {kind:'weapon', id:tpl.id, rarity:r, affixes:rollAffixes(r, rng)}
  }

  function makeSkill(id, rarity = 1) {
    const tpl = skillOf(id)
    return {kind:'skill', id:tpl.id, rarity:Math.max(1, Math.min(6, rarity))}
  }

  function makeChip(id, rarity = 1) {
    const tpl = chipOf(id)
    return {kind:'chip', id:tpl.id, rarity:Math.max(1, Math.min(6, rarity))}
  }

  function rollWeaponDrop(regionIdx = 0, loop = 0, rng = Math.random, minTier = 1, maxTier = 6) {
    let tier = rollRarity(regionIdx, loop, rng)
    tier = Math.max(minTier, Math.min(maxTier, tier))
    const tpl = WEAPONS[Math.floor(rng() * WEAPONS.length)]
    return makeWeapon(tpl.id, tier, rng)
  }

  function rollSkillDrop(roleId, regionIdx = 0, loop = 0, rng = Math.random, minTier = 1) {
    let tier = Math.max(minTier, rollRarity(regionIdx, loop, rng))
    const pool = SKILLS.filter(s => !s.role || s.role === roleId)
    const tpl = pool[Math.floor(rng() * pool.length)]
    return makeSkill(tpl.id, tier)
  }

  function computeBuild(run) {
    const wInst = run.weapon || makeWeapon('w_blade_fire', 1)
    const sInst = run.skillCore || makeSkill('pulse', 1)
    const wTpl = weaponOf(wInst.id)
    const sTpl = skillOf(sInst.id)
    const wRar = rarityOf(wInst.rarity)
    const sRar = rarityOf(sInst.rarity)
    const chips = run.chips || []

    // Count faction tags across weapon (1) + skill core (1) + chips (up to 6)
    const bonds = {}
    for (const f of FACTIONS) bonds[f.id] = 0
    const addTag = f => { if (f && bonds[f] != null) bonds[f]++ }
    addTag(wTpl.faction)
    for (const f of (sTpl.factions || [])) addTag(f)
    for (const c of chips) {
      const ct = chipOf(c.id)
      for (const f of (ct.factions || [])) addTag(f)
    }

    // Aggregate numeric stats
    const stats = {
      weaponBase: wTpl.base,
      weaponId: wTpl.id,
      weaponFaction: wTpl.faction,
      weaponRarity: wInst.rarity,
      skillId: sTpl.id,
      skillRarity: sInst.rarity,
      atkScale: wRar.mult,
      critRate: (wTpl.base === 'katana' ? 0.15 : 0),
      critDmg: 1.65,
      speedScale: 1.0,
      hpBonus: 0,
      shieldMax: 0,
      cdrScale: sRar.skillCd,
      skillDmgScale: sRar.skillDmg,
      goldScale: 1.0,
      procBonus: wRar.procBonus,
      rollCdr: 1.0,
      turretCap: 0,
      mods: {}
    }

    // Weapon affixes
    for (const aid of (wInst.affixes || [])) {
      const a = AFFIXES.find(x => x.id === aid)
      if (!a) continue
      if (a.atk) stats.atkScale *= (1 + a.atk)
      if (a.crit) stats.critRate += a.crit
      if (a.critDmg) stats.critDmg += a.critDmg
      if (a.speed) stats.speedScale += a.speed
      if (a.hp) stats.hpBonus += a.hp
      if (a.cdr) stats.cdrScale *= (1 - a.cdr)
      if (a.shield) stats.shieldMax += a.shield
      if (a.gold) stats.goldScale += a.gold
    }

    // Chips (scaled by chipMult!)
    for (const c of chips) {
      const ct = chipOf(c.id)
      const m = rarityOf(c.rarity).chipMult
      const v = ct.val * m
      stats.mods[ct.kind] = (stats.mods[ct.kind] || 0) + v
      if (ct.kind === 'critRate') stats.critRate += v
      else if (ct.kind === 'critDmg') stats.critDmg += v
      else if (ct.kind === 'goldBonus') stats.goldScale += v
      else if (ct.kind === 'maxShield') stats.shieldMax += Math.round(v)
      else if (ct.kind === 'turretCap') stats.turretCap += Math.max(1, Math.round(v))
      else if (ct.kind === 'rollCdr') {
        stats.rollCdr *= Math.max(0.45, 1 - Math.min(0.45, v * 0.7))
        stats.speedScale += 0.08
      }
    }

    // Faction bond bonuses
    if (bonds.luck >= 2) stats.critRate += 0.10
    if (bonds.mech >= 2) stats.shieldMax += 20
    if (bonds.mech >= 4) stats.turretCap += 1

    // Evaluate all 24 combos
    const combos = COMBOS.filter(cb => cb.check(wTpl, sTpl, bonds))
    if (combos.some(c => c.id === 'turretarmy')) stats.turretCap = Math.max(stats.turretCap, 4)

    stats.bonds = bonds
    stats.combos = combos
    stats.comboIds = combos.map(c => c.id)
    return stats
  }

  // ===================== 10. BUILD MUTATIONS (PICKUP / MERGE / FORGE) =====================
  function equipWeapon(run, drop) {
    const old = run.weapon || null
    run.weapon = {kind:'weapon', id:drop.id, rarity:drop.rarity, affixes:[...(drop.affixes || [])]}
    return old
  }

  function equipOrUpgradeSkill(run, drop) {
    if (run.skillCore && run.skillCore.id === drop.id) {
      if (run.skillCore.rarity < 6) {
        run.skillCore.rarity = Math.min(6, Math.max(run.skillCore.rarity, drop.rarity) + 1)
        return {upgraded:true, skill:run.skillCore, dropped:null}
      }
      return {upgraded:false, maxed:true, skill:run.skillCore, dropped:null}
    }
    const old = run.skillCore || null
    run.skillCore = {kind:'skill', id:drop.id, rarity:drop.rarity}
    return {upgraded:false, skill:run.skillCore, dropped:old}
  }

  function addOrMergeChip(run, chipId, rarity = 1, replaceIndex = -1) {
    run.chips ||= []
    const existing = run.chips.find(c => c.id === chipId)
    if (existing) {
      const next = Math.min(6, Math.max(existing.rarity, rarity) + 1)
      const upgraded = next > existing.rarity
      existing.rarity = next
      return {merged:true, upgraded, chip:existing}
    }
    const entry = makeChip(chipId, rarity)
    if (run.chips.length < 6) {
      run.chips.push(entry)
      return {merged:false, added:true, chip:entry}
    }
    if (replaceIndex >= 0 && replaceIndex < run.chips.length) {
      const replaced = run.chips[replaceIndex]
      run.chips[replaceIndex] = entry
      return {merged:false, replaced, chip:entry}
    }
    return {merged:false, full:true, chip:entry}
  }

  function forgeUpgradeWeapon(run, rng = Math.random) {
    const w = run.weapon
    if (!w || w.rarity >= 5) return {ok:false, reason:w?.rarity >= 5 ? '熔炉最高可将武器升至传说（神话需掉落或轮回）' : '无武器'}
    const cost = 45 + w.rarity * 35
    if ((run.gold || 0) < cost) return {ok:false, reason:`金币不足（需 ${cost} 金币）`}
    run.gold -= cost
    w.rarity++
    const targetAffixes = rarityOf(w.rarity).affixes
    while ((w.affixes?.length || 0) < targetAffixes) {
      const pool = AFFIXES.filter(a => !(w.affixes || []).includes(a.id))
      if (!pool.length) break
      w.affixes = [...(w.affixes || []), pool[Math.floor(rng() * pool.length)].id]
    }
    return {ok:true, rarity:w.rarity, cost}
  }

  function forgeMergeChips(run, rng = Math.random) {
    const chips = run.chips || []
    // Find lowest tier that has >= 3 chips (< 6)
    for (let t = 1; t <= 5; t++) {
      const group = chips.filter(c => c.rarity === t)
      if (group.length >= 3) {
        const toRemove = group.slice(0, 3)
        run.chips = chips.filter(c => !toRemove.includes(c))
        const pool = CHIPS.filter(c => !run.chips.some(x => x.id === c.id))
        const pick = (pool.length ? pool : CHIPS)[Math.floor(rng() * (pool.length || CHIPS.length))]
        const res = addOrMergeChip(run, pick.id, t + 1)
        return {ok:true, consumedTier:t, created:res.chip}
      }
    }
    return {ok:false, reason:'需要至少 3 枚同品质芯片才能熔炼升阶'}
  }

  function offerChips(run, rng = Math.random) {
    const rIdx = run.region || 0, loop = run.loop || 0
    const build = computeBuild(run)
    const owned = (run.chips || []).map(c => c.id)
    // Favor chips that synergize with player's weapon/skill or upgrade owned chips!
    const preferredFactions = new Set([build.weaponFaction, ...(skillOf(build.skillId).factions || [])])
    const picks = []
    const used = new Set()
    for (let i = 0; i < 3; i++) {
      let pool
      if (i === 0 && owned.length && rng() < 0.45) {
        pool = CHIPS.filter(c => owned.includes(c.id) && !used.has(c.id))
      }
      if (!pool?.length && i < 2 && rng() < 0.65) {
        pool = CHIPS.filter(c => !used.has(c.id) && c.factions.some(f => preferredFactions.has(f)))
      }
      if (!pool?.length) pool = CHIPS.filter(c => !used.has(c.id))
      const ch = pool[Math.floor(rng() * pool.length)]
      used.add(ch.id)
      const tier = rollRarity(rIdx, loop, rng)
      picks.push({id:ch.id, rarity:tier})
    }
    return picks
  }

  function rollMerchantStock(run, rng = Math.random) {
    const rIdx = run.region || 0, loop = run.loop || 0
    const w = rollWeaponDrop(rIdx, loop, rng, Math.min(5, rIdx + 1 + loop), Math.min(6, rIdx + 3 + loop))
    const s = rollSkillDrop(run.role || 'ronin', rIdx, loop, rng, Math.min(5, rIdx + 1 + loop))
    const ch = offerChips(run, rng)[0]
    return [
      {slot:'weapon',  item:w, price:Math.round(rarityOf(w.rarity).price * 0.85), bought:false},
      {slot:'skill',   item:s, price:Math.round(rarityOf(s.rarity).price * 0.80), bought:false},
      {slot:'chip',    item:makeChip(ch.id, ch.rarity), price:Math.round(rarityOf(ch.rarity).price * 0.72), bought:false},
      {slot:'potion',  item:{kind:'item', id:'potion'},  price:ITEMS[0].price, bought:false},
      {slot:'grenade', item:{kind:'item', id:'grenade'}, price:ITEMS[1].price, bought:false},
      {slot:'elixir',  item:{kind:'item', id:'elixir'},  price:ITEMS[2].price, bought:false}
    ]
  }

  // ===================== 11. 4-REGION ROOM GRAPH GENERATOR =====================
  // Generates 7 rooms per region:
  //   start -> combat1 -> combat2 -> combat3 -> boss
  //            |            |
  //          treasure    merchant / forge
  function generateRegionMap(regionIdx = 0, seed = Date.now(), loop = 0) {
    const reg = REGIONS[regionIdx] || REGIONS[0]
    const rng = mulberry32((seed ^ ((regionIdx + 1) * 7919) ^ (loop * 104729)) >>> 0)
    const pickBg = () => reg.bgs[Math.floor(rng() * reg.bgs.length)]
    const pickWave = (count) => {
      const list = []
      for (let i = 0; i < count; i++) list.push(reg.mobs[Math.floor(rng() * reg.mobs.length)])
      return list
    }
    const mobScale = 1 + regionIdx * 0.28 + loop * 0.65
    const rooms = {
      start: {
        id:'start', gx:0, gy:0, kind:'start', name:`${reg.name} · 入口`, badge:'起点',
        bg:pickBg(), width:1760, wave:[], visited:true, cleared:true, looted:true,
        exits:{E:'c1'}
      },
      c1: {
        id:'c1', gx:1, gy:0, kind:'combat', name:`${reg.name} · 前哨廊`, badge:'战斗',
        bg:pickBg(), width:2120, wave:pickWave(3 + Math.min(2, regionIdx)),
        visited:false, cleared:false, looted:false,
        exits:{W:'start', E:'c2', N:'treasure'}
      },
      treasure: {
        id:'treasure', gx:1, gy:-1, kind:'treasure', name:'秘密宝箱房', badge:'宝箱',
        bg:pickBg(), width:1680, wave:[], visited:false, cleared:true, looted:false,
        chestDrop: rng() < 0.72
          ? rollWeaponDrop(regionIdx, loop, rng, Math.min(5, regionIdx + 1 + loop), Math.min(6, regionIdx + 3 + loop))
          : rollSkillDrop('ronin', regionIdx, loop, rng, Math.min(5, regionIdx + 1 + loop)),
        exits:{S:'c1'}
      },
      c2: {
        id:'c2', gx:2, gy:0, kind:'combat', name:`${reg.name} · 交火区`, badge:'战斗',
        bg:pickBg(), width:2200, wave:pickWave(4 + Math.min(2, regionIdx)),
        visited:false, cleared:false, looted:false,
        exits:{W:'c1', E:'c3', S:'merchant', N:'forge'}
      },
      merchant: {
        id:'merchant', gx:2, gy:1, kind:'merchant', name:'黑市商人房', badge:'商人',
        bg:pickBg(), width:1680, wave:[], visited:false, cleared:true, looted:false,
        stock:null,
        exits:{N:'c2'}
      },
      forge: {
        id:'forge', gx:2, gy:-1, kind:'forge', name:'义体熔炉房', badge:'熔炉',
        bg:'lab', width:1680, wave:[], visited:false, cleared:true, looted:false,
        exits:{S:'c2'}
      },
      c3: {
        id:'c3', gx:3, gy:0, kind:'elite', name:`${reg.name} · 警戒区`, badge:'精英',
        bg:pickBg(), width:2240, wave:pickWave(4 + Math.min(2, regionIdx)), elite:true,
        visited:false, cleared:false, looted:false,
        exits:{W:'c2', E:'boss'}
      },
      boss: {
        id:'boss', gx:4, gy:0, kind:'boss', name:reg.bossName, badge:'首领',
        bg:reg.bossBg, width:1880, wave:['boss'], bossKind:reg.bossKind, bossLine:reg.bossLine,
        visited:false, cleared:false, looted:false,
        exits:{W:'c3'}
      }
    }
    return {
      regionIdx, regionId:reg.id, loop, seed, mobScale,
      current:'start', rooms
    }
  }

  // ===================== 12. PERMANENT META PROGRESSION (GEMS & CODEX) =====================
  function ensureMeta(db) {
    if (!db.rl) {
      db.rl = {
        gems: 60,
        unlockedRoles: ['ronin', 'gambler', 'ninja', 'hacker'],
        selectedRole: 'ronin',
        codex: { weapons:{}, skills:{}, chips:{}, combos:[] },
        claimedCodex: 0,
        bestRegion: 0,
        bestLoop: 0,
        runs: 0,
        clears: 0,
        save: null
      }
    }
    const m = db.rl
    m.codex ||= {weapons:{}, skills:{}, chips:{}, combos:[]}
    m.codex.weapons ||= {}
    m.codex.skills ||= {}
    m.codex.chips ||= {}
    m.codex.combos ||= []
    m.unlockedRoles ||= ['ronin', 'gambler', 'ninja', 'hacker']
    return m
  }

  function recordCodex(meta, run) {
    const cx = meta.codex
    let newly = 0
    if (run.weapon) {
      const prev = cx.weapons[run.weapon.id] || 0
      if (run.weapon.rarity > prev) { if (!prev) newly++; cx.weapons[run.weapon.id] = run.weapon.rarity }
    }
    if (run.skillCore) {
      const prev = cx.skills[run.skillCore.id] || 0
      if (run.skillCore.rarity > prev) { if (!prev) newly++; cx.skills[run.skillCore.id] = run.skillCore.rarity }
    }
    for (const c of (run.chips || [])) {
      const prev = cx.chips[c.id] || 0
      if (c.rarity > prev) { if (!prev) newly++; cx.chips[c.id] = c.rarity }
    }
    const build = computeBuild(run)
    const newCombos = []
    for (const cb of build.combos) {
      if (!cx.combos.includes(cb.id)) {
        cx.combos.push(cb.id)
        newCombos.push(cb)
        newly++
      }
    }
    return {newly, newCombos}
  }

  function unlockRole(meta, roleId) {
    const st = ROLE_STARTERS[roleId]
    if (!st) return {ok:false, reason:'未知角色'}
    if (meta.unlockedRoles.includes(roleId)) return {ok:false, reason:'已解锁'}
    if (meta.gems < st.cost) return {ok:false, reason:`需要 ${st.cost} 宝石（当前 ${meta.gems}）`}
    meta.gems -= st.cost
    meta.unlockedRoles.push(roleId)
    return {ok:true, roleId}
  }

  function startNewRun(roleId = 'ronin', seed = Date.now()) {
    const st = ROLE_STARTERS[roleId] || ROLE_STARTERS.ronin
    const rng = mulberry32(seed)
    const weapon = makeWeapon(st.weapon, 1, rng)
    const skillCore = makeSkill(st.skill, 1)
    const map = generateRegionMap(0, seed, 0)
    const run = {
      id: seed,
      role: roleId,
      region: 0,
      loop: 0,
      hp: null, // initialized from Battle role base HP
      gold: 40,
      item: 'potion',
      itemQty: 2,
      weapon,
      skillCore,
      chips: [],
      seenCombos: [],
      kills: 0,
      roomsCleared: 0,
      time: 0,
      bestCombo: 0,
      cheatUsedRegion: -1,
      map,
      pendingOffers: null
    }
    return run
  }

  function advanceToNextRegion(run, seed = Date.now()) {
    const nextIdx = run.region + 1
    if (nextIdx < REGIONS.length) {
      run.region = nextIdx
    } else {
      run.region = 0
      run.loop = (run.loop || 0) + 1
    }
    run.cheatUsedRegion = -1
    run.map = generateRegionMap(run.region, seed, run.loop || 0)
    return run
  }

  function settleRunGems(run, victory = false) {
    let gems = 10 + (run.roomsCleared || 0) * 5 + (run.region || 0) * 20 + (run.loop || 0) * 90
    if (victory) gems += 55
    return gems
  }

  globalThis.Roguelite = {
    RARITIES, AFFIXES, FACTIONS, REACTIONS, WEAPON_CLASSES, WEAPONS, SKILLS, CHIPS, COMBOS,
    ITEMS, ROLE_STARTERS, REGIONS,
    rarityOf, factionOf, weaponOf, skillOf, chipOf, itemOf, matchReaction,
    mulberry32, rollRarity, rollAffixes, makeWeapon, makeSkill, makeChip,
    rollWeaponDrop, rollSkillDrop, computeBuild,
    equipWeapon, equipOrUpgradeSkill, addOrMergeChip, forgeUpgradeWeapon, forgeMergeChips,
    offerChips, rollMerchantStock, generateRegionMap,
    ensureMeta, recordCodex, unlockRole, startNewRun, advanceToNextRegion, settleRunGems
  }
})()
