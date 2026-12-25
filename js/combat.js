// All combat coordinates are foot positions on a 1280 × 720 plane. No DOM or wall clock.
(() => {
  'use strict'

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
  const norm = (dx, dy) => {
    const len = Math.hypot(dx, dy) || 1
    return [dx / len, dy / len]
  }
  const limit = (a, w = 1280) => {
    a.x = clamp(a.x, 62, w - 62)
    a.y = clamp(a.y, 422, 640)
  }
  const rect = (x, y, rx, ry) => ({kind:'rect', x, y, rx, ry, progress:0})
  const ellipse = (x, y, rx, ry) => ({kind:'ellipse', x, y, rx, ry, progress:0})
  const within = (a, z) => {
    const dx = Math.abs(a.x - z.x) / z.rx
    const dy = Math.abs(a.y - z.y) / z.ry
    return z.kind === 'ellipse' ? dx*dx + dy*dy <= 1 : dx <= 1 && dy <= 1
  }
  const weapons = [
    {id:'blade', name:'弧光刀', desc:'攻守均衡，第三刀横扫身前大片区域。', range:132, width:50, damage:[20,24,36], period:[.30,.31,.49]},
    {id:'gauntlet', name:'雷鸣拳套', desc:'贴身快打，连续出拳迅速叠加连击。', range:88, width:46, damage:[17,20,26], period:[.22,.20,.34]},
    {id:'spear', name:'贯星枪', desc:'长距离穿刺，能同时击中一排敌人。', range:183, width:39, damage:[25,29,40], period:[.38,.39,.56]},
    {id:'katana',name:'赤月太刀',desc:'两记快斩后蓄势拔刀，第三击斩向前后两侧。',range:119,width:43,damage:[18,21,56],period:[.24,.25,.70]},
    {id:'pistol',name:'双枪',desc:'锁定前方单个目标，交替速射，第三击双发。',range:415,width:67,damage:[13,14,12],period:[.18,.18,.29]},
    {id:'rifle',name:'磁轨狙击枪',desc:'远距贯穿一整排敌人，第三发超载。',range:790,width:33,damage:[42,50,76],period:[.64,.68,.91]},
    {id:'hammer',name:'动力锤',desc:'重击地面震伤一片敌人，末击击晕普通目标。',range:147,width:72,damage:[33,41,67],period:[.52,.55,.73]},
    {id:'disc',name:'回旋飞盘',desc:'沿途穿过敌人，折返时再命中一次。',range:320,width:50,damage:[13,15,20],period:[.38,.41,.49]}
  ]
  // min/max describe one hit, before critical strikes and chip multipliers.
  const moves = {
    blade:    {name:'圆月回旋',cd:1.8,min:70,max:156,hits:1,desc:'回身横扫四周大片区域，高破韧并击退周围敌人。'},
    gauntlet: {name:'雷鸣三式',cd:1.7,min:25,max:56,hits:3,desc:'紧贴目标突进连打三拳，持续削韧并由末拳击退。'},
    spear:    {name:'破阵贯刺',cd:1.9,min:78,max:174,hits:1,desc:'向前突进并贯穿一整排敌人，兼具长距突袭与破韧。'},
    katana:   {name:'刹那居合',cd:2,min:44,max:91,hits:2,desc:'短暂无敌并穿越敌阵，残影延迟补斩一次，高额破韧。'},
    pistol:   {name:'乱舞弹幕',cd:1.95,min:12,max:27,hits:6,desc:'六连高速点射，目标倒下后自动转向下一名敌人。'},
    rifle:    {name:'过载轨炮',cd:2.4,min:105,max:230,hits:1,desc:'全场直线穿透轨炮，借后坐力自动后移拉开身位。'},
    hammer:   {name:'震地断层',cd:2.25,min:90,max:180,hits:1,desc:'重砸身前大片区域，高额破韧并震晕普通敌人。'},
    disc:     {name:'悬停绞盘',cd:2.1,min:19,max:44,hits:4,desc:'投出悬停飞盘定点切割四次，持续压制与削韧。'}
  }
  const chargeTime=.8, gravity=1944, jumpSpeed=648
  const roles = [
    {id:'ronin',name:'赛博武士',alias:'柒',hp:100,speed:1,dashDist:1,dashCd:1,weapon:'blade',skill:'pulse',skills:['pulse','iaido'],color:'#ffeb38',tag:'拔刀强攻 · 完闪/弹反强斩',desc:'三连终结技伤害 +35%；完美闪避或弹反成功缩减技能冷却 1.8 秒，并令下次攻击直接释放终结技。'},
    {id:'hacker',name:'深网黑客',alias:'零鸦',hp:90,speed:1.06,dashDist:1,dashCd:1,weapon:'disc',skill:'hack',skills:['hack','overload'],color:'#45eaff',tag:'全域控场 · 漏洞增伤',desc:'主动技能冷却 -25%；技能命中给目标挂 4 秒漏洞（受击伤害 +25%）。'},
    {id:'gunner',name:'枪手',alias:'热砂',hp:90,speed:1.05,dashDist:1.2,dashCd:1,weapon:'rifle',skill:'barrage',skills:['barrage','snipe'],color:'#ff9044',tag:'远距狙杀 · 闪避补射',desc:'普攻暴击 +15%（远距 +30%）；每次闪避自动补射 24 伤点射。'},
    {id:'tank',name:'重装铁卫',alias:'铸山',hp:145,speed:.86,dashDist:.85,dashCd:1.1,weapon:'hammer',skill:'aegis',skills:['aegis','ram'],color:'#6f9bff',tag:'重甲霸体 · 护盾冲撞',desc:'减伤 30%，持护盾时免受击打断；闪避冲撞沿途敌人造成 26 伤。'},
    {id:'medic',name:'战地医生',alias:'白芷',hp:105,speed:1,dashDist:1,dashCd:1,weapon:'pistol',skill:'heal',skills:['heal','serum'],color:'#64ffc0',tag:'阵地续航 · 溢出转盾',desc:'普攻每 4 击治疗残血队友；治疗溢出自动转化为纳米护盾。'},
    {id:'ninja',name:'影刃刺客',alias:'夜隼',hp:85,speed:1.18,dashDist:1.22,dashCd:.7,weapon:'katana',skill:'dance',skills:['dance','phantom'],color:'#bd89ff',tag:'极速背刺 · 残影翻倍',desc:'移速极快、闪避冷却 -30%、残影伤害翻倍；背后攻击必定暴击。'},
    {id:'engineer',name:'机械师',alias:'扳手',hp:115,speed:.94,dashDist:.95,dashCd:1,weapon:'gauntlet',skill:'turret',skills:['turret','minefield'],color:'#e7dfac',tag:'阵地召唤 · 双联炮台',desc:'普攻每 4 击发 36 伤追踪弹；可同场 2 座炮台，重击命中触发炮台齐射。'},
    {id:'gambler',name:'赌徒',alias:'红桃',hp:95,speed:1.08,dashDist:1.06,dashCd:1,weapon:'pistol',skill:'dice',skills:['dice','royal'],color:'#ff5386',tag:'高危幸运 · 连击加筹',desc:'20% 基础幸运，每 5 连击再 +5%；触发幸运时自动回复护盾。'}
  ]
  const skills = [
    {id:'pulse',role:'ronin',name:'断层斩',desc:'近身电磁震退造成 70 点范围伤，0.38 秒后原地引爆二次断层斩（50 伤）。',cd:4.5},
    {id:'iaido',role:'ronin',name:'红莲居合',desc:'短暂无敌并高速穿刺前方直线造成 95 伤，终点延迟引爆红莲剑气（45 伤）。',cd:5.2},
    {id:'hack',role:'hacker',name:'全域破解',desc:'清除敌弹，全场造成 48 伤、短暂瘫痪敌人并挂上 4 秒过载漏洞。',cd:6},
    {id:'overload',role:'hacker',name:'数据虹吸',desc:'向最多 4 名目标拉出 3 段连锁电弧（每次 26 伤）并挂漏洞，重置闪避且加速 1.5 秒。',cd:5.4},
    {id:'barrage',role:'gunner',name:'轨道轰炸',desc:'向后撤步拉开身位，连续召唤 3 次追踪高爆轰炸（每次 45 点范围伤）。',cd:6.2},
    {id:'snipe',role:'gunner',name:'超导贯杀',desc:'蓄能 0.14 秒后发射贯穿全场的必暴超导激光（145 伤），借后坐力后跃脱身。',cd:5.5},
    {id:'aegis',role:'tank',name:'堡垒震击',desc:'全队获得 24 点护盾（断层 15），重砸地面造成 60 伤并震晕周围杂兵。',cd:7.5},
    {id:'ram',role:'tank',name:'铁壁冲锋',desc:'获得 16 护盾（断层 10）并无敌架盾强突 280 距离，清弹并撞飞沿途敌人造成 115 伤。',cd:6.2},
    {id:'heal',role:'medic',name:'生命力场',desc:'清弹并立刻恢复 18 血，在脚下展开 4.5 秒医疗力场，持续治疗队友并腐蚀敌人。',cd:9},
    {id:'serum',role:'medic',name:'肾上腺注射',desc:'清弹并赋予全队 12 护盾与 4.5 秒狂飙（攻速 +35%、伤害 +25%），震伤近身敌人。',cd:7.2},
    {id:'dance',role:'ninja',name:'瞬影剑舞',desc:'无敌 0.8 秒，在敌阵间高速追斩附近目标 5 次（每次 30 伤）。',cd:6.5},
    {id:'phantom',role:'ninja',name:'影爆苦无',desc:'后跃瞬闪并扇形掷出 5 枚苦无（每枚 24 伤），命中敌人 0.55 秒后引爆影印（38 伤）。',cd:5},
    {id:'turret',role:'engineer',name:'双联哨戒',desc:'部署 5.5 秒自动炮台（8 发 22 伤，最多 2 座）；若已有炮台则令全部炮台超载齐射。',cd:7.2},
    {id:'minefield',role:'engineer',name:'磁暴地雷阵',desc:'在前方布设 3 枚感应磁暴雷（存在 7 秒），敌人靠近引爆造成 72 伤并击晕杂兵。',cd:6},
    {id:'dice',role:'gambler',name:'命运轮盘',desc:'1–2 小爆返 60% 冷却；3–4 追踪扑克 4 连射；5 巨爆加护盾；6 超级大奖 260 伤并重置冷却！',cd:5.8},
    {id:'royal',role:'gambler',name:'同花顺',desc:'扇形甩出 5 张穿透霓虹扑克（每张 32 伤），触发 2 次以上幸运额外降下 110 伤金筹码轰炸。',cd:5.6}
  ]
  const chips = [
    {id:'edge',name:'超频刃',tier:'common',desc:'普通攻击伤害提高 25%。'},
    {id:'tempo',name:'加速器',tier:'common',desc:'普通攻击速度提高 25%。'},
    {id:'crit',name:'鹰眼',tier:'common',desc:'暴击率提高 25 个百分点。'},
    {id:'drain',name:'生物虹吸',tier:'common',desc:'普通攻击每命中 5 次，恢复 4 点生命。'},
    {id:'armor',name:'陶瓷甲',tier:'common',desc:'受到的伤害降低 25%。'},
    {id:'dash',name:'相位靴',tier:'common',desc:'闪避冷却时间缩短 50%。'},
    {id:'shock',name:'电弧尾迹',tier:'rare',desc:'闪避时对擦过的敌人造成 28 点伤害。'},
    {id:'burst',name:'聚能环',tier:'rare',desc:'主动技能范围扩大 25%，伤害、治疗与护盾提高 40%。'},
    {id:'charge',name:'回流线圈',tier:'rare',desc:'每次普攻命中使技能冷却缩短 0.25 秒。'},
    {id:'nova',name:'余震',tier:'rare',desc:'主动技能在原地追加一次 70% 强度的释放。'},
    {id:'blast',name:'终端爆破',tier:'rare',desc:'三连击末击触发爆炸，额外造成 26 点范围伤害。'},
    {id:'combo',name:'热机',tier:'rare',desc:'每连击提高 4% 伤害，最高提高 40%。'},
    {id:'chain',name:'闪电链',tier:'epic',desc:'每次普攻命中向另一名敌人弹射 25 点电弧。'},
    {id:'fury',name:'血色狂怒',tier:'epic',desc:'生命不高于 50 点时，所有伤害翻倍。'},
    {id:'harvest',name:'掠夺协议',tier:'epic',desc:'每次击破恢复 8 点生命，每 7 次普攻命中再恢复 6 点。'},
    {id:'mirror',name:'幻影分身',tier:'epic',desc:'普攻命中 0.18 秒后，幻影追加 55% 威力的打击。'},
    {id:'orbital',name:'卫星打击',tier:'epic',desc:'普攻每命中 6 次，触发 88 点范围轰炸。'},
    {id:'blink',name:'闪击风暴',tier:'epic',desc:'每次闪避自动追斩最近的敌人，造成 54 点伤害。'},
    {id:'lucky',name:'四叶草',tier:'epic',desc:'增加 20 个百分点的幸运率，触发时伤害翻倍。'},
    {id:'fortune',name:'时来运转',tier:'epic',desc:'连续 4 次未触发幸运后，下一击必定触发双倍幸运。'},
    {id:'jackpot',name:'超级大奖',tier:'legend',desc:'幸运率提高 10 个百分点，幸运伤害变为 3 倍，另有 25% 概率升至 7 倍。'},
    {id:'phoenix',name:'不死鸟',tier:'legend',desc:'每个房间一次，倒地时恢复 55 点生命并无敌 2 秒。'},
    {id:'singularity',name:'奇点引擎',tier:'legend',desc:'释放技能时聚拢全场杂兵，并对所有敌人造成 90 点伤害。'},
    {id:'storm',name:'雷神降临',tier:'legend',desc:'每达成 8 连击，全场降下 95 点伤害的雷击。'},
    {id:'infinite',name:'无限火力',tier:'legend',desc:'技能冷却减半，普通攻击速度提高 35%。'}
  ]
  const hpByKind = {
    hound:97, guard:166, drone:108, boss:1850,
    punk:122, berserker:148, shielder:210, sniper:112, bomber:106, eliteguard:245
  }
  const RIFT = {
    hp: {hound:120, guard:220, drone:108, boss:2600},
    damage: {
      hound:22, guard:32, drone:18,
      bossRush:38, bossSlam:45, bossMines:30, bossFan:22, bossQuake:40
    },
    warn: {hound:.48, guard:.55, drone:.6, bossSlam1:.7, bossSlam2:.55},
    cooldown: {drone:1.3},
    bossMines2: 5,
    waveExtra: 1,
    waveMax: 5,
    player: {invuln:.45, stun:.28, dashCd:1, dashInvuln:.29},
    flask: {start:3, max:3, labBonus:1, heal:45, duration:.9},
    chips: {
      harvestKill:3, harvestHits:0, medicHeal:2, healScale:.5,
      phoenixHp:30, infiniteVuln:1.3, jackpotMax:4, bossSkillScale:.5
    },
    creditScale: 2.5
  }
  const attackMeta = {
    'hound:rush':  {name:'机械犬 · 扑咬', icon:'sharp',  tip:'机械犬扑击预警很短，向其上下侧面闪避，不要迎面硬拼。'},
    'guard:cleave':{name:'守卫 · 劈砍',   icon:'sword',  tip:'守卫在断层模式下不会被普攻或重击打断，先闪避劈砍再绕后反击。'},
    'drone:shot':  {name:'无人机 · 射击', icon:'target', tip:'留意激光瞄准线，起跳或在预警转黄瞬间闪避躲弹，优先贴近击破。'},
    'boss:rush':   {name:'机械站长 · 冲锋', icon:'speed', tip:'站长冲锋覆盖整条直线，向上或向下错开身位，或看准变黄瞬间闪避。'},
    'boss:slam':   {name:'机械站长 · 重砸', icon:'burst', tip:'重砸伤害极高，贴身输出别贪第三刀，看到预警立刻拉出红圈或闪避。'},
    'boss:mines':  {name:'机械站长 · 地雷', icon:'target', tip:'地雷会同时封锁脚下与两侧，二阶段共五枚，保持移动寻找安全空隙。'},
    'boss:fan':    {name:'机械站长 · 扇形弹', icon:'signal', tip:'二阶段五连扇形弹飞行速度较快，拉开距离穿缝或直接跳跃躲避。'},
    'boss:quake':  {name:'机械站长 · 半血震波', icon:'pulse', tip:'站长半血转阶段时会开启无敌并释放震波，提前收刀退到圈外，趁机喝修复剂。'},
    'punk:molotov':{name:'混混 · 燃烧瓶', icon:'flame', tip:'避开落点红圈，别踩在残留的火焰地上。'},
    'berserker:rush':{name:'改造狂 · 狂暴突斩', icon:'sharp', tip:'上下走位或翻滚绕背打断他的节奏。'},
    'shielder:cleave':{name:'盾兵 · 盾击', icon:'shield', tip:'正面减伤 70%，翻滚绕到背后攻击或用元素穿透。'},
    'sniper:shot': {name:'狙击手 · 贯通激光', icon:'target', tip:'瞄准预警结束前翻滚错开直线即可。'},
    'bomber:boom': {name:'自爆机 · 殉爆', icon:'burst', tip:'听到红圈预警立刻翻滚拉出范围，它会自己炸毁。'},
    'eliteguard:fan':{name:'精英安保 · 三连爆射', icon:'signal', tip:'用刀类武器可以劈碎飞弹，或直接翻滚穿过。'}
  }
  const rooms = {
    practice: [['guard','guard']],
    gate: [['hound','hound'], ['guard','hound','drone']],
    lab:  [['drone','guard','hound'], ['guard','drone','hound','?']],
    rail: [['guard','hound','drone'], ['hound','drone','guard','?'], ['guard','guard','drone','?']],
    core: [['boss']]
  }

  function actor(kind, x, y, rift=false) {
    const maxHp = (rift && RIFT.hp[kind]) || hpByKind[kind] || 100
    const poiseBase = {hero:100,hound:45,drone:40,guard:75,punk:50,berserker:60,shielder:100,sniper:40,bomber:35,eliteguard:110,boss:160}
    const poiseMax = Math.round((poiseBase[kind]||60)*(rift?1.2:1))
    return {
      kind, x, y, maxHp, hp:maxHp, dir:kind === 'hero' ? 1 : -1, phase:1,
      poise:poiseMax, poiseMax, poiseDelay:0, broken:0, hyper:0, hitStreak:0, streakTimer:0, react:'',
      moving:false, attack:0, windup:0, dash:false, hurt:0, invuln:0,
      action:null, cooldown:0, stun:0, recoil:0, pattern:0, vuln:0,
      statuses:{fire:0, elec:0, ice:0, toxic:0, bleed:0},
      freezeT:0, supercondT:0, brittleT:0, statusTick:0, lastX:x
    }
  }


  const sets = [
    {name:'双核超频',ids:['edge','tempo'],desc:'普通攻击的第三击必定暴击。'},
    {name:'活体装甲',ids:['armor','drain'],desc:'普攻每命中 5 次额外获得 6 点护盾。'},
    {name:'雷霆穿梭',ids:['shock','dash'],desc:'闪避无敌时间延长 0.15 秒。'},
    {name:'能量循环',ids:['burst','charge'],desc:'施放技能时立刻返还 30% 冷却。'},
    {name:'天选之人',ids:['lucky','fortune'],desc:'触发幸运时伤害再翻倍。'},
    {name:'双生电网',ids:['mirror','chain'],desc:'闪电链的电弧也会触发幻影追击。'}
  ]

  const maxHpFor = roleId => (roles.find(r => r.id===roleId) || roles[0]).hp
  const roleSkills = roleId => {
    const role = roles.find(r => r.id===roleId) || roles[0]
    return skills.filter(s => role.skills.includes(s.id))
  }

  function makePlayer(config,index,party,rift=false) {
    const role = roles.find(r => r.id===config.role) || roles[0]
    const weapon = weapons.find(w => w.id===config.weapon) || weapons.find(w => w.id===role.weapon)
    // In roguelite mode, any of the 24 skill cores (16 exclusive + 8 universal) can be equipped!
    let skill = skills.find(s => s.id===config.skill && (config.roguelite || role.skills.includes(s.id)))
    if (!skill && config.roguelite && typeof Roguelite !== 'undefined') {
      const rlSk = Roguelite.skillOf(config.skill)
      if (rlSk) skill = {id:rlSk.id, role:rlSk.role, name:rlSk.name, desc:rlSk.desc, cd:rlSk.cd}
    }
    if (!skill) skill = skills.find(s => s.id===role.skill)
    const chips = new Set(config.chips || [])
    const id = config.id || 'p'+(index+1)
    const name = config.name || role.alias
    const rl = config.rlBuild || null
    const maxHp = (config.rpgStats?.maxHp || role.hp) + (rl?.hpBonus || 0)
    const skillMax = skill.cd * (role.id==='hacker' ? .75 : 1) * (chips.has('infinite') ? .5 : 1) * (rl?.cdrScale || 1)
    const dashMax = (config.roguelite ? .58 : rift ? RIFT.player.dashCd : .85) * role.dashCd * (chips.has('dash') ? .5 : 1) * (rl?.rollCdr || 1)
    const maxFlasks = rift ? (config.maxFlasks ?? RIFT.flask.max) : 0
    const flasks = rift ? clamp(config.flasks ?? RIFT.flask.start, 0, maxFlasks) : 0
    const hero = Object.assign(actor('hero',224+index*55,party?473+index*108:540),{
      id,name,role:role.id,weapon:weapon.id,skill:skill.id,maxHp,hp:clamp(config.hp??maxHp,0,maxHp),
      speed:role.speed*(config.rpgStats?.speedScale||1)*(rl?.speedScale||1),dashDist:role.dashDist*(config.rpgStats?.dashScale||1),adrenaline:0,haste:0,
      atkScale:(config.rpgStats?.atkScale||1)*(rl?.atkScale||1),defScale:config.rpgStats?.defScale||1,
      critBonus:(config.rpgStats?.critBonus||0)+(rl?.critRate||0),poiseScale:config.rpgStats?.poiseScale||1,
      stage:0,chainTime:0,shield:rl?.shieldMax||0,shieldMax:rl?.shieldMax||0,shieldRegenDelay:0,
      skillCd:0,skillMax:skillMax*(config.rpgStats?.cdScale||1),dashCd:0,dashMax,
      guarding:false,parryWindow:0,parryCd:0,primedFinisher:false,
      momentum:0,momentumT:0,stealth:0,reflectT:0,rollCritT:0,rollElecReady:false,rollCounterT:0,bloodPactT:0,luckyCritLeft:0,
      shotCount:0,elecStormT:5,
      z:0,vz:0,airborne:false,airUsed:false,jumpCd:0,charge:0,charging:false,
      heavyCd:0,heavyMax:moves[weapon.id].cd,move:'',pursuit:0,flasks,maxFlasks,drink:0
    })
    return {
      id,name,role:role.id,weapon,skill,chips,hero,combo:0,bestCombo:0,comboLife:0,
      damage:0,healing:0,kills:0,hits:0,echoes:0,parries:0,executions:0,misses:0,revived:rift?!!config.revived:false,
      maxHit:0,crits:0,taken:{},killedBy:null,
      queue:{attack:0,dash:0,guard:0,slam:0,skill:0,jump:0,heavy:0,flask:0}, delayed:[],
      luck:(role.id==='gambler' ? .2 : 0)+(chips.has('lucky') ? .2 : 0)+(chips.has('jackpot') ? .1 : 0)
    }
  }

  // Lookup and all combat effects are scoped to an explicit player, including
  // delayed strikes. The host may snapshot players without any circular links.
  const nearest = (origin,targets,eligible=()=>true) => {
    let result, best=Infinity
    for (const a of targets) {
      if (a.hp<=0 || !eligible(a)) continue
      const dist = (a.x-origin.x)**2 + ((a.y-origin.y)*1.55)**2
      if (dist<best) { best=dist; result=a }
    }
    return result
  }

  class Battle {
    static moves = moves
    static chargeTime = chargeTime
    static chips = chips
    static weapons = weapons
    static roles = roles
    static skills = skills
    static sets = sets
    static rift = RIFT
    static attackMeta = attackMeta
    static maxHpFor = maxHpFor
    static roleSkills = roleSkills

    constructor(options={}) {
      const {room='gate',seed=Date.now(),onEvent=()=>{},players,difficulty='normal',width=1280,customWave=null,elite=false,explore=false,spawnX=null,spawnY=null,spawnDir=null,modern,bossKind='zero',crates=null,rpgTier=1,forgaveRedheart=true,roguelite=false,rlBuild=null,mobScale=1,cheatDeathAvail=true} = options
      this.room = Object.hasOwn(rooms,room) ? room : 'gate'
      this.difficulty = difficulty==='rift' ? 'rift' : 'normal'
      this.rift = this.difficulty==='rift'
      this.roguelite = !!roguelite
      this.rlBuild = rlBuild || null
      this.mobScale = Math.max(0.5, mobScale || 1)
      this.cheatDeathAvail = !!cheatDeathAvail
      this.modern = modern ?? !(players?.length > 1)
      this.width = Math.max(1280, width || 1280)
      this.explore = !!explore
      this.elite = !!elite
      this.bossKind = bossKind || 'zero'
      this.rpgTier = Math.max(1, rpgTier || 1)
      this.forgaveRedheart = forgaveRedheart !== false
      this.crates = Array.isArray(crates) ? crates.map((c,i)=>({id:i,x:c.x,y:c.y,hp:1,broken:false})) : []
      this.drops = []
      this.customWave = Array.isArray(customWave) ? customWave : null
      this.roomCleared = false
      this.players = (players?.length ? players : [options]).map((cfg,i)=>makePlayer(cfg,i,players?.length>1,this.rift))
      if (spawnX != null) {
        for (const p of this.players) {
          p.hero.x = clamp(spawnX, 62, this.width - 62)
          if (spawnY != null) p.hero.y = clamp(spawnY, 422, 640)
          if (spawnDir != null) p.hero.dir = spawnDir
        }
      }
      this.seed = seed >>> 0
      this.onEvent = onEvent
      this.status = this.players.some(p=>p.hero.hp>0) ? 'active' : 'lost'
      this.time = this.kills = this.freeze = this.breakTime = 0
      this.zones = []
      this.projectiles = []
      this.turrets = []
      this.fields = []
      this.enemies = []
      this.wave = 0
      this.waves = this.customWave ? 1 : rooms[this.room].length
      this.spawn()
    }

    // Preserve the single-player API. Kills on Battle are the team's total.
    get hero() { return this.players[0].hero }
    get weapon() { return this.players[0].weapon }
    get chips() { return this.players[0].chips }
    get combo() { return this.players[0].combo }
    get comboLife() { return this.players[0].comboLife }
    get bestCombo() { return this.players[0].bestCombo }
    get hits() { return this.players[0].hits }
    get echoes() { return this.players[0].echoes }
    get echo() { return this.players[0].delayed.find(d=>d.type==='echo') || null }

    random() {
      this.seed = (Math.imul(this.seed,1664525) + 1013904223) >>> 0
      return this.seed / 4294967296
    }

    emit(type,pos,info,owner) {
      this.onEvent({type, x:pos.x, y:pos.y, playerId:owner?.id ?? pos.id ?? null, ...info})
    }

    spawn() {
      if (this.room==='practice') {
        this.status='active'
        this.wave=1
        this.enemies=[actor('guard',458,535),actor('guard',850,520)]
        this.enemies[0].dummy='target'
        this.enemies[1].dummy=this.modern ? 'parry' : 'target'
        this.enemies[1].cooldown=1.1
        for (const p of this.players) p.hero.hp=p.hero.maxHp
        Object.assign(this.hero,{x:365,y:535})
        return
      }
      const living = this.players.filter(p=>p.hero.hp>0)
      const center = living.reduce((sum,p)=>sum+p.hero.x,0) / (living.length || 1)
      const half = this.width * .5
      const side = center < half ? 1 : -1
      const lanes = [462,542,610,503]
      const offset = Math.floor(this.random()*3)
      let wave = this.customWave ? (this.wave++ === 0 ? this.customWave.slice() : []) : rooms[this.room][this.wave++]
      if (this.rift && this.room!=='core' && wave.length>0 && wave.length<RIFT.waveMax) {
        wave = [...wave, ...Array(Math.min(RIFT.waveExtra, RIFT.waveMax - wave.length)).fill('?')]
      }
      if (!wave.length) {
        this.enemies = []
        this.roomCleared = true
        this.waveStart = false
        return
      }
      const span = this.width > 1280 ? Math.min(340, (this.width - 700) / Math.max(1, wave.length)) : 141
      const front = this.width > 1280
        ? clamp(center + side * 460, 220, this.width - 220)
        : half - side * 58
      this.enemies = []
      const tierScale = (1 + (this.rpgTier - 1) * .22) * this.mobScale
      for (let i = 0; i < wave.length; i++) {
        const id = wave[i]
        const kind = id==='?' ? (this.random()<.5?'hound':'guard') : id
        const x = front + side*(i*span+this.random()*68)
        const y = lanes[(i+offset)%4]+this.random()*36-18
        const bossX = this.width > 1280 ? Math.round(this.width * .74) : 985
        if (kind==='boss' && this.bossKind==='twins') {
          for (let k = 0; k < 2; k++) {
            const twin = actor('boss', bossX - 120 + k*240, 495 + k*70, this.rift)
            twin.bossKind = 'twins'
            twin.bossName = k ? '镜面双子 · 右' : '镜面双子 · 左'
            twin.hp = twin.maxHp = Math.round(1150 * this.mobScale * (this.rift ? 1.35 : 1) * (1 + .65*(this.players.length-1)))
            twin.poise = twin.poiseMax = 110
            twin.dir = Math.sign(center - twin.x) || -1
            twin.cooldown = .55 + k * .5
            limit(twin, this.width)
            this.enemies.push(twin)
          }
          continue
        }
        const a = kind==='boss'?actor(kind,bossX,527,this.rift):actor(kind,x,y,this.rift)
        if (kind==='boss') {
          a.bossKind = this.bossKind
          const cfg = {
            zero:        {name:'机械站长 · 零点', hp:this.roguelite?1250:a.hp, poise:160},
            hummingbird: {name:'蜂鸟 · 赛博精神病', hp:1550, poise:115},
            blackwall:   {name:'黑墙守卫 · 热风', hp:1950, poise:150},
            smasher:     {name:'亚当重锤', hp:2500, poise:220}
          }[this.bossKind] || {name:'机械站长 · 零点', hp:a.hp, poise:160}
          a.bossName = cfg.name
          a.hp = a.maxHp = Math.round((this.bossKind==='zero' && !this.roguelite ? a.hp : cfg.hp*(this.rift?1.35:1)) * this.mobScale * (1 + .78*(this.players.length-1)))
          a.poise = a.poiseMax = Math.round(cfg.poise * (this.rift ? 1.2 : 1))
        } else {
          if (Math.abs(center-a.x)<280) a.x+=320*side
          limit(a,this.width)
          const eliteScale = this.elite ? 1.25 : 1
          a.hp = a.maxHp = Math.round(a.hp*(1 + .78*(this.players.length-1))*eliteScale*tierScale)
        }
        a.dir = Math.sign(center - a.x) || -side
        a.cooldown = .55+.23*i
        this.enemies.push(a)
      }
      this.waveStart = true
    }

    step(dt,input={}) {
      if (this.status!=='active' || !(dt>0)) return
      for (const p of this.players) {
        const keys = input[p.id] || (this.players.length===1 ? input : {})
        const ix = clamp(+keys.x||0,-1,1), iy = clamp(+keys.y||0,-1,1)
        const attackTap = !!keys.attack && !p.input?.attack
        const guardTap = !!keys.guard && !p.input?.guard
        if (!this.roguelite && keys.jump && !p.input?.jump) p.queue.jump=.16
        if (!this.modern && !this.roguelite && keys.heavy && !p.input?.heavy) p.queue.heavy=.24
        if (keys.flask && !p.input?.flask) p.queue.flask=.16
        if (this.roguelite && guardTap) {
          // Pure Lost-Castle / Soul-Knight 4-key roll: always rolls immediately!
          p.queue.dash=.18
        } else if (this.modern && guardTap) {
          if (Math.hypot(ix,iy)>.15) p.queue.dash=.18
          else p.queue.guard=.16
        }
        if (this.modern && !this.roguelite && attackTap && p.hero.airborne && iy>.35) p.queue.slam=.18
        p.input = {x:ix, y:iy, attack:!!keys.attack, guard:!!keys.guard, jump:!!keys.jump, heavy:!!keys.heavy, flask:!!keys.flask}
        if (keys.attack) p.queue.attack=p.hero.dash||keys.dash||p.queue.dash>0 ? .24 : .12
        if (keys.dash) p.queue.dash=.18
        if (keys.skill) p.queue.skill=.18
      }
      let left=Math.min(.25,dt)
      while (left>1e-8 && this.status==='active') {
        const t=Math.min(1/120,left)
        left-=t
        this.time+=t
        if (this.freeze>0) this.freeze=Math.max(0,this.freeze-t)
        else this.update(t)
      }
    }

    update(t) {
      if (this.waveStart) {
        this.waveStart=false
        this.emit('wave',this.hero,{wave:this.wave})
      }
      for (const p of this.players) {
        if (p.hero.hp<=0) continue
        if ((p.comboLife-=t)<=0) p.combo=p.comboLife=0
        this.advance(p.hero,t)
        this.player(p,t)
        for (const key in p.queue) p.queue[key]=Math.max(0,p.queue[key]-t)
        for (let i=p.delayed.length-1; i>=0; i--) {
          const pending=p.delayed[i]
          if ((pending.delay-=t)>0) continue
          p.delayed.splice(i,1)
          this.trigger(p,pending)
        }
      }
      this.updateTurrets(t)
      this.updateFields(t)
      this.zones.length=0
      const heroes=this.players.map(p=>p.hero)
      for (const a of this.enemies) {
        if (a.hp<=0) continue
        const target=nearest(a,heroes)
        if (!target) break
        this.advance(a,t)
        if (!a.dummy || a.dummy==='parry') this.enemy(a,t,target)
      }
      this.bullets(t)
      this.enemies=this.enemies.filter(a=>a.hp>0)
      if (this.room==='practice') return
      if (heroes.every(h=>h.hp<=0)) this.end('lost')
      else if (!this.enemies.length) {
        this.projectiles.length=0
        if (this.wave>=this.waves) {
          if (this.explore && (this.roguelite || this.room!=='core')) {
            if (!this.roomCleared) {
              this.roomCleared=true
              this.emit('room_clear',this.hero)
            }
          } else this.end('won')
        }
        else if (this.breakTime<=0) this.breakTime=.92
        else if ((this.breakTime-=t)<=0) this.spawn()
      }
    }

    end(status) {
      this.status = status
      this.emit(status, this.hero)
    }

    advance(a,t) {
      a.moving = false
      a.hurt = Math.max(0, a.hurt - t*6.8)
      a.invuln = Math.max(0, a.invuln - t)
      a.cooldown = Math.max(0, a.cooldown - t)
      a.stun = Math.max(0, a.stun - t)
      if (a.vuln>0) a.vuln = Math.max(0, a.vuln - t)
      if (a.freezeT>0) { a.freezeT = Math.max(0, a.freezeT - t); a.stun = Math.max(a.stun, a.freezeT) }
      if (a.supercondT>0) a.supercondT = Math.max(0, a.supercondT - t)
      if (a.brittleT>0) a.brittleT = Math.max(0, a.brittleT - t)
      if (this.roguelite && a.kind!=='hero' && a.hp>0 && a.statuses) this.tickStatuses(a, t)
      if (a.hyper>0) a.hyper = Math.max(0, a.hyper - t)
      if (a.streakTimer>0) {
        a.streakTimer = Math.max(0, a.streakTimer - t)
        if (!a.streakTimer) a.hitStreak = 0
      }
      if (a.broken>0) {
        a.broken = Math.max(0, a.broken - t)
        if (!a.broken) { a.poise = a.poiseMax; a.react = '' }
      } else if (a.kind!=='hero' && a.poise<a.poiseMax) {
        if (a.poiseDelay>0) a.poiseDelay = Math.max(0, a.poiseDelay - t)
        else a.poise = Math.min(a.poiseMax, a.poise + a.poiseMax*.22*t)
      }
      if (!a.stun && !a.broken && a.hurt<=0) a.react = ''
      a.x += a.recoil*t
      a.recoil *= Math.exp(-13*t)
      limit(a,this.width)
    }


    // Vertical movement is independent of the belt-scroller's depth coordinate.
    // Keep the shadow and all attack geometry in the ground plane.
    vertical(p,t) {
      const h=p.hero
      if (!h.airborne) return
      const slam=h.move==='slam'
      if (slam && h.action.elapsed>=.06) h.vz=Math.min(h.vz,-860)
      h.z+=h.vz*t-.5*gravity*t*t
      h.vz-=gravity*t
      if (h.z>0) return
      h.airborne=false
      h.z=h.vz=0
      // Even an immediate jump attack leaves time to continue after landing.
      if (h.airUsed && h.stage===2 && !slam) h.chainTime=Math.max(h.chainTime,.36)
      this.emit('land',h,{dir:h.dir})
      if (slam) {
        const power=82+Math.round(32*h.action.height/108)
        this.swingEvent(p,175,'震地坠击')
        this.area(p,h,175,89,power,'slam',true)
        h.action.duration=h.action.elapsed+.24
      }
    }

    clearMove(h) {
      h.move=''
      h.charging=false
      h.charge=0
      h.drink=0
      h.guarding=false
      h.parryWindow=0
    }

    player(p,t) {
      const h=p.hero
      h.skillCd=Math.max(0,h.skillCd-t)
      h.dashCd=Math.max(0,h.dashCd-t)
      h.heavyCd=Math.max(0,h.heavyCd-t)
      h.jumpCd=Math.max(0,h.jumpCd-t)
      h.pursuit=Math.max(0,h.pursuit-t)
      h.chainTime=Math.max(0,h.chainTime-t)
      h.parryWindow=Math.max(0,h.parryWindow-t)
      h.parryCd=Math.max(0,h.parryCd-t)
      if (h.adrenaline>0) h.adrenaline=Math.max(0,h.adrenaline-t)
      if (h.haste>0) h.haste=Math.max(0,h.haste-t)
      if (h.momentumT>0) { h.momentumT=Math.max(0,h.momentumT-t); if (!h.momentumT) h.momentum=0 }
      if (h.stealth>0) h.stealth=Math.max(0,h.stealth-t)
      if (h.reflectT>0) h.reflectT=Math.max(0,h.reflectT-t)
      if (h.rollCritT>0) h.rollCritT=Math.max(0,h.rollCritT-t)
      if (h.rollCounterT>0) h.rollCounterT=Math.max(0,h.rollCounterT-t)
      if (h.bloodPactT>0) h.bloodPactT=Math.max(0,h.bloodPactT-t)
      if (this.roguelite && h.shieldMax>0) {
        if (h.shieldRegenDelay>0) h.shieldRegenDelay=Math.max(0,h.shieldRegenDelay-t)
        else if (h.shield<h.shieldMax) h.shield=Math.min(h.shieldMax, h.shield + 14*t)
      }
      // Elec 6-bond: periodic room-wide lightning strike every 5s
      if (this.roguelite && this.rlBuild?.bonds?.elec>=6 && this.enemies.length) {
        if ((h.elecStormT-=t)<=0) {
          h.elecStormT=5
          for (const e of this.enemies) if (e.hp>0) {
            this.beam(p,{x:e.x,y:60},e,'storm')
            this.damage(p,e,Math.round(52*(this.rlBuild.atkScale||1)),false,'storm')
            this.applyElement(p,e,'elec',1)
          }
        }
      }
      // Aegis Heart combo: when shield is full, auto shockwave every 4s
      if (this.roguelite && this.hasCombo('aegisheart') && h.shieldMax>0 && h.shield>=h.shieldMax && this.enemies.length) {
        h._aegisPulse=(h._aegisPulse||0)-t
        if (h._aegisPulse<=0) {
          h._aegisPulse=3.8
          this.area(p,h,190,105,Math.round(55*(this.rlBuild.atkScale||1)),'aegis',true,'skill')
        }
      }
      this.vertical(p,t)
      if (h.stun>0) return

      const drinking=h.action?.type==='flask'
      let {x:dx,y:dy}=p.input
      if (dx*dx+dy*dy>1) [dx,dy]=norm(dx,dy)
      if (this.modern && p.queue.guard && !h.dash && !h.airborne && !drinking && (!h.action || (h.action.type==='slash' && h.attack<.36))) {
        if (h.action?.type==='slash') { h.action=null; h.attack=0; this.clearMove(h) }
        p.queue.guard=0
        h.guarding=true
        const threat=nearest(h,this.enemies,a=>Math.abs(a.x-h.x)<420)
        if (threat) h.dir=Math.sign(threat.x-h.x)||h.dir
        if (h.parryCd<=0) {
          h.parryWindow=this.rift ? .16 : .18
          h.parryCd=.32
          this.emit('guard_start',h,{dir:h.dir,parry:true},p)
        }
      }
      if (h.guarding && (!p.input.guard || h.dash || h.airborne || drinking || h.action)) {
        h.guarding=false
        h.parryWindow=0
      }
      if (p.queue.jump && !h.jumpCd && !h.airborne && !h.dash && (!h.action || h.action.type==='slash')) {
        this.clearMove(h)
        h.action=null
        h.attack=h.pursuit=p.queue.jump=0
        h.airborne=true
        h.airUsed=false
        h.vz=jumpSpeed
        h.jumpCd=.94
        this.emit('jump',h,{dir:h.dir})
      }
      if (p.queue.dash && !h.dashCd && !h.dash && !drinking) {
        this.clearMove(h)
        if (this.zones.some(z=>z.progress>=.75 && within(h,z))) {
          p.delayed.push({...ellipse(h.x,h.y,195,105),type:'echo',delay:.32})
          p.echoes++
          if (p.role==='ronin') {
            h.heavyCd=0
            h.skillCd=Math.max(0,h.skillCd-1.8)
            h.primedFinisher=true
          }
          this.emit('echo',h,{dir:h.dir})
        }
        if (!dx && !dy) dx=h.dir
        if (dx) h.dir=Math.sign(dx)
        ;[dx,dy]=norm(dx,dy)
        h.action={type:'dash', dx, dy, elapsed:0, duration:.17, grazed:new Set(), rammed:new Set()}
        h.invuln=Math.max(h.invuln,p.chips.has('shock') && p.chips.has('dash') ? .44 : (this.rift ? RIFT.player.dashInvuln : .29))
        h.dash=true
        h.attack=p.queue.dash=0
        h.dashCd=h.dashMax
        this.emit('dash',h,{dir:h.dir,dx,dy})
        if (p.role==='gunner') this.fire(p,h,'pistol',24,560)
        if (p.chips.has('blink')) this.fire(p,h,'blink',54)
        if (this.roguelite && this.rlBuild) this.onRogueliteRoll(p, h)
      } else if (p.queue.skill && !h.skillCd && !h.dash && !drinking) {
        this.clearMove(h)
        h.action={type:h.skill,elapsed:0,duration:.32}
        h.skillCd=h.skillMax*(p.chips.has('burst') && p.chips.has('charge') ? .7 :1)
        const invulnMap={dance:.8,ram:.45,iaido:.38,phantom:.26}
        h.invuln=Math.max(h.invuln,invulnMap[h.skill]??.29)
        p.queue.skill=0
        if (p.chips.has('singularity')) {
          for (const a of this.enemies) {
            if (a.kind!=='boss' && !a.dummy) {
              a.x=h.x+h.dir*70
              a.y=h.y
              limit(a,this.width)
              a.action=null
              a.attack=a.windup=0
            }
            this.beam(p,a,h,'singularity')
            this.damage(p,a,this.rift && a.kind==='boss' ? 90*RIFT.chips.bossSkillScale : 90,true,'skill')
          }
        }
        this.cast(p,h,1)
        if (p.chips.has('nova')) p.delayed.push({type:'nova',x:h.x,y:h.y,delay:.36})
      } else if (this.rift && p.queue.flask && h.flasks>0 && h.hp>0 && h.hp<h.maxHp && !h.airborne && !h.dash && !h.charging && !drinking && (!h.action || h.action.type==='slash')) {
        this.clearMove(h)
        h.flasks--
        h.action={type:'flask',elapsed:0,duration:RIFT.flask.duration}
        h.move='flask'
        h.drink=.001
        h.attack=h.chainTime=h.pursuit=p.queue.flask=0
        this.emit('flask',h,{state:'start',flasks:h.flasks,maxFlasks:h.maxFlasks},p)
      } else if (this.modern && p.queue.slam && h.airborne && !h.action) {
        h.move='slam'
        h.airUsed=true
        p.queue.slam=p.queue.attack=0
        h.action={type:'slam',elapsed:0,duration:.46,height:h.z}
      } else if (!this.modern && p.queue.heavy && !h.heavyCd && (!h.action || h.action.type==='slash')) {
        h.action=null
        h.attack=h.chainTime=h.pursuit=p.queue.heavy=0
        if (h.airborne) {
          h.move='slam'
          h.heavyCd=h.heavyMax
          h.action={type:'slam',elapsed:0,duration:.46,height:h.z}
        } else {
          h.charging=true
          h.move='charge'
          h.charge=0
        }
      } else if (p.queue.attack && !h.action && !h.charging && !h.guarding && !(h.airborne && h.airUsed)) {
        const execTarget = this.modern && !this.roguelite && !h.airborne
          ? nearest(h,this.enemies,a=>a.broken>0 && !a.dummy && Math.abs(a.x-h.x)<=145 && Math.abs(a.y-h.y)<=72)
          : null
        if (execTarget) this.startExecute(p,execTarget)
        else this.startSwing(p,dx)
      }

      if (!this.modern && h.charging) {
        if (p.input.heavy) h.charge=Math.min(1,h.charge+t/chargeTime)
        else this.releaseHeavy(p,dx)
      }

      const act=h.action
      if (!act && !h.guarding) {
        if (dx) h.dir=Math.sign(dx)
        h.moving=!!(dx||dy)
      } else if (h.guarding) {
        const threat=nearest(h,this.enemies,a=>Math.abs(a.x-h.x)<420)
        if (threat) h.dir=Math.sign(threat.x-h.x)||h.dir
        h.moving=false
      }
      if (h.dash) {
        const part=Math.min(t,act.duration-act.elapsed)/act.duration
        h.x+=act.dx*174*h.dashDist*part
        h.y+=act.dy*130*h.dashDist*part
        limit(h,this.width)
        if (p.chips.has('shock')) for (const a of this.enemies) {
          if (act.grazed.has(a)||Math.abs(a.x-h.x)>65||Math.abs(a.y-h.y)>45) continue
          act.grazed.add(a)
          this.damage(p,a,28)
        }
        if (p.role==='tank') for (const a of this.enemies) {
          if (act.rammed.has(a)||Math.abs(a.x-h.x)>72||Math.abs(a.y-h.y)>48) continue
          act.rammed.add(a)
          this.damage(p,a,26,true)
        }
      } else {
        const speed=(act?.type==='flask' ? 0 : h.guarding ? .16 : h.charging ? .38 : h.airborne ? .94 : act ? .44 : 1)*h.speed*(h.haste>0 ? 1.3 : 1)
        h.x+=dx*330*t*speed
        h.y+=dy*224*t*speed
        if (act?.lunge) {
          const progress=Math.min(1,(act.elapsed+t)/act.travel)
          const stride=progress-Math.min(1,act.elapsed/act.travel)
          h.x+=act.lunge*stride
          h.y+=(act.align||0)*stride
        }
        limit(h,this.width)
      }
      if (!act) return
      act.elapsed+=t
      if (act.type==='flask') {
        h.attack=0
        h.drink=clamp(act.elapsed/act.duration,0,1)
      } else {
        h.attack=h.dash?0:clamp(act.elapsed/act.duration,0,1)
      }
      if (act.type==='slash' && !act.sent && h.attack>=.28) {
        act.sent=true
        this.swing(p)
      }
      if (act.type==='heavy' && !act.sent && h.attack>=.26) {
        act.sent=true
        this.heavyStrike(p)
      }
      if (act.type==='finisher' && !act.sent && h.attack>=.26) {
        act.sent=true
        this.finisherStrike(p)
      }
      if (act.type==='execute' && !act.sent && h.attack>=.26) {
        act.sent=true
        this.executeStrike(p,act.target)
      }
      if (act.elapsed>=act.duration) {
        if (act.type==='flask') {
          this.heal(p,p,RIFT.flask.heal)
          this.emit('flask',h,{state:'done',flasks:h.flasks,maxFlasks:h.maxFlasks},p)
        }
        if (h.dash) h.pursuit=.32
        h.attack=0
        h.dash=false
        h.action=null
        this.clearMove(h)
      }
    }

    startExecute(p,a) {
      const h=p.hero
      h.dir=Math.sign(a.x-h.x)||h.dir
      h.move='execute'
      h.pursuit=0
      h.chainTime=0
      p.queue.attack=0
      h.invuln=Math.max(h.invuln,.46)
      const act=h.action={type:'execute',elapsed:0,duration:.42,sent:false,target:a,travel:.12}
      act.lunge=clamp(a.x-h.dir*52-h.x,-130,130)
      act.align=clamp(a.y-h.y,-55,55)
    }

    executeStrike(p,a) {
      const h=p.hero
      if (!a || a.hp<=0) return
      const power=a.kind==='boss' ? Math.round(a.maxHp*.13) : Math.max(125,Math.round(a.maxHp*.55))
      a.broken=0
      a.poise=a.poiseMax
      a.stun=Math.max(a.stun,.45)
      a.react='down'
      this.damage(p,a,power,true,'execute',true,0)
      this.heal(p,p,this.rift ? 6 : 10)
      p.executions++
      this.freeze=.125/this.players.length
      this.emit('execute',a,{dir:h.dir,target:a.kind},p)
    }

    startFinisher(p,dx) {
      const h=p.hero, weapon=h.weapon
      const target=nearest(h,this.enemies,a=>Math.abs(a.y-h.y)<115)
      if (dx) h.dir=Math.sign(dx)
      if (target) h.dir=Math.sign(target.x-h.x)||h.dir
      h.primedFinisher=false
      h.stage=3
      h.move='finisher'
      h.pursuit=0
      h.chainTime=0
      p.queue.attack=0
      const speed=(p.chips.has('tempo')?1.25:1)*(p.chips.has('infinite')?1.35:1)*(h.adrenaline>0?1.35:1)*(1+(h.momentum||0)*.04)
      const baseDur=weapon==='hammer'||weapon==='rifle' ? .52 : .42
      const duration=baseDur/speed
      const act=h.action={type:'finisher',elapsed:0,duration,sent:false,x:h.x,y:h.y,travel:duration*.25}
      if (weapon==='katana') {
        act.lunge=h.dir*190
        h.invuln=Math.max(h.invuln,.18)
      } else if (weapon==='gauntlet' || weapon==='spear') {
        const distance=weapon==='spear'?120:95
        act.lunge=h.dir*(target?clamp(Math.abs(target.x-h.x)-58,0,distance):distance)
        if (target) act.align=clamp(target.y-h.y,-32,32)
      }
    }

    finisherStrike(p) {
      const h=p.hero, act=h.action, move=moves[h.weapon]
      const mult=(p.chips.has('edge')?1.25:1)*(p.role==='ronin'?1.35:1)
      const power=Math.round(move.min*.85*mult)
      const range={
        blade:198,gauntlet:134,spear:340,
        katana:Math.max(165,Math.abs(act.lunge)),pistol:556,rifle:1250,hammer:215,disc:447
      }[h.weapon]
      this.emit('swing',h,{dir:h.dir,stage:3,range,weapon:h.weapon,move:'finisher',charge:.65,z:h.z,name:move.name})
      let firstHit=null
      switch (h.weapon) {
        case 'blade': {
          const z=ellipse(h.x,h.y,range,98)
          this.ring(p,z,'heavy')
          for (const a of this.enemies) if (within(a,z)) {
            if (!firstHit) firstHit=a
            this.basic(p,a,power,true,'finisher')
          }
          break
        }
        case 'spear':
        case 'rifle': {
          const rifle=h.weapon==='rifle'
          const end={x:h.x+h.dir*range,y:h.y}
          this.beam(p,h,end,h.weapon)
          if (rifle) h.recoil=-h.dir*420
          for (const a of this.enemies) {
            const dx=(a.x-h.x)*h.dir
            if (dx>=-35 && dx<=range && Math.abs(a.y-h.y)<(rifle?50:66)) {
              if (!firstHit) firstHit=a
              this.basic(p,a,power,true,'finisher')
            }
          }
          break
        }
        case 'katana':
          this.beam(p,act,h,'katana')
          for (const a of this.enemies) {
            const dx=(a.x-act.x)*h.dir
            if (dx>=-40 && dx<=range+55 && Math.abs(a.y-h.y)<78) {
              if (!firstHit) firstHit=a
              this.basic(p,a,power,true,'finisher')
              p.delayed.push({type:'aftercut',delay:.21,target:a,power})
            }
          }
          break
        case 'hammer': {
          const z=ellipse(h.x+h.dir*103,h.y,range,108)
          this.ring(p,z,'heavy')
          for (const a of this.enemies) if (within(a,z)) {
            if (!firstHit) firstHit=a
            this.basic(p,a,power,true,'finisher')
            if (a.kind!=='boss' && !a.dummy && (!this.rift || a.kind!=='guard') && !(a.hyper>0)) this.stun(a,.65)
          }
          break
        }
        case 'gauntlet':
        case 'pistol':
        case 'disc': {
          const target=nearest(h,this.enemies,a=>Math.hypot(a.x-h.x,a.y-h.y)<=range)
          firstHit=target
          const anchor=target||{x:h.x+h.dir*240,y:h.y}
          if (h.weapon==='disc') this.beam(p,h,anchor,'disc')
          const delay=h.weapon==='disc' ? .17 : h.weapon==='pistol' ? .065 : .095
          for (let i=0;i<move.hits;i++) p.delayed.push({
            type:h.weapon,delay:i*delay,x:anchor.x,y:anchor.y,dir:h.dir,power,range,last:i===move.hits-1,finisher:true
          })
          break
        }
      }
      if (p.chips.has('blast')) {
        const center=firstHit||{x:h.x+h.dir*Math.min(range,220)*.6,y:h.y}
        this.area(p,center,124,71,26,'blast')
      }
      if (p.role==='engineer') {
        for (const turret of this.turrets) if (turret.playerId===p.id && turret.life>0) {
          this.fire(p,turret,'turret',turret.power,turret.range)
        }
      }
    }

    startSwing(p,dx) {
      const h=p.hero,w=p.weapon
      if (this.modern && !h.airborne && !h.pursuit && (h.primedFinisher || (h.chainTime>0 && h.stage===2))) {
        return this.startFinisher(p,dx)
      }
      if (dx) h.dir=Math.sign(dx)
      const a=nearest(h,this.enemies,a=>Math.abs(a.y-h.y)<w.width+55 && Math.abs(a.x-h.x)<w.range+105)
      if (a) h.dir=Math.sign(a.x-h.x)||h.dir
      h.move=h.airborne?'air':h.pursuit?'pursuit':''
      if (h.airborne) h.airUsed=true
      h.pursuit=0
      h.stage=h.move?2:h.chainTime?h.stage%3+1:1
      const speed=(p.chips.has('tempo')?1.25:1)*(p.chips.has('infinite')?1.35:1)*(h.adrenaline>0?1.35:1)*(1+(h.momentum||0)*.04)
      const duration=(h.move ? .32 : w.period[h.stage-1])/speed
      h.chainTime=duration+.44
      p.queue.attack=0
      h.action={type:'slash',elapsed:0,duration,sent:false}
      if (h.move==='pursuit' && a) {
        h.action.lunge=h.dir*clamp(Math.abs(a.x-h.x)-w.range*.55,0,105)
        h.action.align=clamp(a.y-h.y,-36,36)
        h.action.travel=duration*.26
      }
    }

    swingEvent(p,range,name='') {
      const h=p.hero
      this.emit('swing',h,{dir:h.dir,stage:h.move?3:h.stage,range,weapon:h.weapon,
        move:h.move,charge:h.charge,z:h.z,name})
    }

    releaseHeavy(p,dx) {
      const h=p.hero,weapon=h.weapon
      const target=nearest(h,this.enemies,a=>Math.abs(a.y-h.y)<105)
      if (dx) h.dir=Math.sign(dx)
      if (target) h.dir=Math.sign(target.x-h.x)||h.dir
      h.move='heavy'
      h.charging=false
      h.heavyCd=h.heavyMax
      const duration=weapon==='hammer'||weapon==='rifle' ? .58 : .44
      const act=h.action={type:'heavy',elapsed:0,duration,sent:false,x:h.x,y:h.y}
      act.travel=duration*.25
      if (weapon==='katana') {
        act.lunge=h.dir*(185+135*h.charge)
        h.invuln=Math.max(h.invuln,.19)
      } else if (weapon==='gauntlet' || weapon==='spear') {
        const distance=weapon==='spear'?128:103
        act.lunge=h.dir*(target?clamp(Math.abs(target.x-h.x)-59,0,distance):distance)
        if (target) act.align=clamp(target.y-h.y,-32,32)
      }
    }

    heavyStrike(p) {
      const h=p.hero,act=h.action,move=moves[h.weapon]
      const power=Math.round(move.min+(move.max-move.min)*h.charge)
      const range={
        blade:176+66*h.charge,gauntlet:129,spear:298+155*h.charge,
        katana:Math.abs(act.lunge),pistol:556,rifle:1250,hammer:215,disc:447
      }[h.weapon]
      this.swingEvent(p,range,move.name)
      switch (h.weapon) {
        case 'blade':
          this.area(p,h,range,89+35*h.charge,power,'heavy',true)
          break
        case 'spear':
        case 'rifle': {
          const rifle=h.weapon==='rifle'
          const end={x:h.x+h.dir*range,y:h.y}
          this.beam(p,h,end,h.weapon)
          if (rifle) h.recoil=-h.dir*(410+390*h.charge)
          for (const a of this.enemies) {
            const dx=(a.x-h.x)*h.dir
            if (dx>=-35 && dx<=range && Math.abs(a.y-h.y)<(rifle?48:63)) this.damage(p,a,power,true)
          }
          break
        }
        case 'katana':
          this.beam(p,act,h,'katana')
          for (const a of this.enemies) {
            const dx=(a.x-act.x)*h.dir
            if (dx>=-40 && dx<=range+55 && Math.abs(a.y-h.y)<76) {
              this.damage(p,a,power,true)
              p.delayed.push({type:'aftercut',delay:.23,target:a,power})
            }
          }
          break
        case 'hammer': {
          const z=ellipse(h.x+h.dir*103,h.y,range,105+25*h.charge)
          this.ring(p,z,'heavy')
          for (const a of this.enemies) if (within(a,z)) {
            this.damage(p,a,power,true)
            if (a.kind!=='boss' && (!this.rift || a.kind!=='guard')) this.stun(a,.7+h.charge*.65)
          }
          break
        }
        case 'gauntlet':
        case 'pistol':
        case 'disc': {
          const target=nearest(h,this.enemies,a=>Math.hypot(a.x-h.x,a.y-h.y)<=range)
          const anchor=target||{x:h.x+h.dir*240,y:h.y}
          if (h.weapon==='disc') this.beam(p,h,anchor,'disc')
          const delay=h.weapon==='disc' ? .18 : h.weapon==='pistol' ? .07 : .10
          for (let i=0;i<move.hits;i++) p.delayed.push({
            type:h.weapon,delay:i*delay,x:anchor.x,y:anchor.y,dir:h.dir,power,range,last:i===move.hits-1
          })
          break
        }
      }
      if (p.role==='engineer') {
        for (const turret of this.turrets) if (turret.playerId===p.id && turret.life>0) {
          this.fire(p,turret,'turret',turret.power,turret.range)
        }
      }
    }

    swapWeapon(weaponId) {
      const w = weapons.find(x => x.id === weaponId)
      if (!w || !this.players[0]) return false
      const p = this.players[0], h = p.hero
      p.weapon = w
      h.weapon = w.id
      h.heavyMax = moves[w.id].cd
      h.stage = 0; h.chainTime = 0
      this.emit('swap', h, {weapon: w.id, name: w.name}, p)
      return true
    }

    useItem(itemId) {
      const p = this.players[0]
      if (!p || p.hero.hp <= 0 || this.status !== 'active') return false
      const h = p.hero
      if (itemId === 'potion' || itemId === 'stim') {
        if (h.hp >= h.maxHp) return false
        this.heal(p, p, Math.round(h.maxHp * .45))
        this.ring(p, ellipse(h.x, h.y, 96, 52), 'heal')
        this.emit('flask', h, {state:'done', flasks:h.flasks, maxFlasks:h.maxFlasks}, p)
        return true
      }
      if (itemId === 'grenade') {
        const tx = clamp(h.x + h.dir * 230, 80, this.width - 80), ty = h.y
        this.beam(p, h, {x:tx, y:ty}, 'barrage')
        const z = ellipse(tx, ty, 165, 92)
        this.ring(p, z, 'barrage')
        for (const a of this.enemies) if (a.hp > 0 && within(a, z)) {
          this.damage(p, a, Math.round(95 * (this.rlBuild?.atkScale || 1)), true, 'skill')
          this.applyElement(p, a, 'fire', 2)
          if (a.kind !== 'boss') this.stun(a, 1.0)
        }
        this.fields.push({type:'fireZone', playerId:p.id, x:tx, y:ty, rx:120, ry:64, life:3.5, maxLife:3.5, tick:.5, power:18*(this.rlBuild?.atkScale||1)})
        return true
      }
      if (itemId === 'elixir') {
        h.skillCd = 0
        h.dashCd = 0
        this.shield(p, 24)
        this.ring(p, ellipse(h.x, h.y, 120, 68), 'aegis')
        return true
      }
      if (itemId === 'adreno') {
        h.adrenaline = Math.max(h.adrenaline, 12)
        h.haste = Math.max(h.haste, 12)
        this.shield(p, 18)
        this.ring(p, ellipse(h.x, h.y, 130, 72), 'serum')
        return true
      }
      if (itemId === 'emp') {
        this.projectiles.length = 0
        const z = ellipse(h.x, h.y, 310, 155)
        this.ring(p, z, 'hack')
        for (const a of this.enemies) if (a.hp > 0 && within(a, z)) {
          this.damage(p, a, 70, true, 'skill', false, 65)
          if (a.kind !== 'boss' && !(a.broken > 0)) this.stun(a, 1.1)
        }
        return true
      }
      if (itemId === 'antidote') {
        h.stun = 0
        h.haste = Math.max(h.haste, 5)
        this.shield(p, 40)
        this.ring(p, ellipse(h.x, h.y, 110, 62), 'aegis')
        return true
      }
      if (itemId === 'ramen') {
        this.heal(p, p, 40)
        h.adrenaline = Math.max(h.adrenaline, 15)
        return true
      }
      return false
    }

    smashCrates(h, range) {
      if (!this.crates.length) return
      for (const c of this.crates) {
        if (c.broken) continue
        if (Math.abs(c.x - h.x) <= range + 55 && Math.abs(c.y - h.y) <= 72) {
          c.broken = true
          this.emit('crate_break', c, {id: c.id, dir: h.dir}, this.players[0])
        }
      }
    }

    swing(p) {
      const h=p.hero,w=p.weapon
      const last=h.stage===3
      const range=w.range+(h.move?45:last?(w.id==='katana'?75:20):0)
      this.smashCrates(h, range)
      // Weapon Class Trait: Blade cuts incoming enemy projectiles!
      if (this.roguelite && w.id==='blade' && this.projectiles.length) {
        for (let i=this.projectiles.length-1; i>=0; i--) {
          const b=this.projectiles[i]
          if (Math.abs(b.x-h.x)<=range+30 && Math.abs(b.y-h.y)<=widthOr(w.width)+35) {
            this.projectiles.splice(i,1)
            this.emit('parry',h,{dir:h.dir,source:'cut'},p)
          }
        }
      }
      const width=w.width+(h.move?20:last && w.id==='blade'?30:0)
      const base=h.move?Math.max(39,w.damage[1]*1.6):w.damage[h.stage-1]
      const power=base*(p.chips.has('edge')?1.25:1)*(last && p.role==='ronin'?1.35:1)
      const end={x:h.x+h.dir*range,y:h.y}
      this.swingEvent(p,range,h.move==='air'?'空袭':h.move==='pursuit'?'闪步追击':'')
      const targets=this.enemies.filter(a=>{
        const dx=(a.x-h.x)*h.dir,extra=a.kind==='boss'?34:10
        const behind=last&&w.id==='katana'?range:35
        return a.hp>0 && dx>=-behind-extra && dx<=range+extra && Math.abs(a.y-h.y)<=width+extra/2
      })
      const first=nearest(h,targets)
      if (w.id==='pistol') {
        this.beam(p,h,first||end,w.id)
        if (first) {
          this.basic(p,first,power,last)
          if (last) p.delayed.push({type:'double',delay:.088,target:first,power})
        }
      } else {
        if (w.id==='disc'||w.id==='rifle') this.beam(p,h,end,w.id)
        if (w.id==='disc') p.delayed.push({type:'return',delay:.21,x:end.x,y:end.y,power,last})
        if (w.id==='hammer') this.ring(p,ellipse(h.x+h.dir*75,h.y,110,width),'hammer')
        for (const a of targets) {
          this.basic(p,a,power,last)
          if (last && w.id==='hammer' && a.kind!=='boss' && !this.rift) this.stun(a,.68)
        }
      }
      if (last && p.chips.has('blast')) {
        const center=first||{x:h.x+h.dir*range*.58,y:h.y}
        this.area(p,center,124,71,26,'blast')
      }
    }

    basic(p,a,power,last,source='basic') {
      if (!this.damage(p,a,power,last,source)) return
      const chips=p.chips,h=p.hero
      p.hits++
      if (chips.has('charge')) h.skillCd=Math.max(0,h.skillCd-.25)
      if (chips.has('drain') && p.hits%5===0) {
        this.heal(p,p,4)
        if (chips.has('armor')) this.shield(p,6)
      }
      if (chips.has('harvest') && p.hits%7===0 && (!this.rift || RIFT.chips.harvestHits>0)) {
        this.heal(p,p,this.rift ? RIFT.chips.harvestHits : 6)
      }
      if (chips.has('mirror')) p.delayed.push({type:'mirror',delay:.18,target:a,power:power*.55})
      if (chips.has('chain')) {
        const other=nearest(a,this.enemies,t=>t!==a)
        if (other) {
          this.beam(p,a,other,'chain')
          this.damage(p,other,25)
          if (chips.has('mirror')) p.delayed.push({type:'mirror',delay:.18,target:other,power:25*.55})
        }
      }
      if (chips.has('orbital') && p.hits%6===0) this.bomb(p,a,88,1)
      if (this.roguelite && this.rlBuild) this.onRogueliteBasicHit(p, a, power, last, source)
      if (p.hits%4===0) {
        if (p.role==='engineer') this.fire(p,h,'turret',36)
        if (p.role==='medic') {
          const low=this.players.filter(q=>q.hero.hp>0).sort((a,b)=>a.hero.hp-b.hero.hp)[0]
          if (low) this.heal(p,low,this.rift ? RIFT.chips.medicHeal : 5)
        }
      }
    }

    heal(p,target,points) {
      const h=target.hero
      if (!h.hp) return
      const raw=Math.round(points)
      const amount=Math.min(h.maxHp-h.hp,raw)
      if (amount>0) {
        h.hp+=amount
        p.healing+=amount
        this.emit('heal',h,{targetId:target.id,amount},p)
      }
      const overflow=raw-amount
      if (p.role==='medic' && overflow>0) {
        const cap=this.rift ? 20 : 35
        const bonus=Math.min(Math.max(0,cap-h.shield),overflow)
        if (bonus>0) h.shield+=bonus
      }
    }

    shield(target,points) {
      const cap = Math.max(60, target.hero.shieldMax || 0)
      target.hero.shield=Math.min(cap,target.hero.shield+Math.round(points))
    }

    stun(a,time) {
      if (a.hp<=0 || a.invuln) return
      a.action=null
      a.windup=a.attack=0
      a.stun=Math.max(a.stun,time)
    }

    beam(p,origin,target,weapon) {
      this.emit('beam',origin,{tx:target.x,ty:target.y,weapon},p)
    }

    fire(p,origin,weapon,power,range=Infinity,source='effect') {
      const target=nearest(origin,this.enemies,a=>Math.hypot(a.x-origin.x,a.y-origin.y)<=range)
      if (!target) return false
      this.beam(p,origin,target,weapon)
      this.damage(p,target,power,false,source)
      return true
    }

    ring(p,z,effect) {
      this.emit('skill',z,{rx:z.rx,ry:z.ry,effect},p)
    }

    area(p,pos,rx,ry,power,effect,heavy=false,source='effect') {
      const z=ellipse(pos.x,pos.y,rx,ry)
      this.ring(p,z,effect)
      for (const a of this.enemies) if (within(a,z)) this.damage(p,a,power,heavy,source)
    }

    bomb(p,target,power,radius,source='effect') {
      this.beam(p,{x:target.x,y:70},target,'barrage')
      this.area(p,target,132*radius,85*radius,power,'barrage',false,source)
    }

    cast(p,pos,scale) {
      const h=p.hero
      const boost=p.chips.has('burst')
      const rl=this.roguelite ? this.rlBuild : null
      const skTier=rl?.skillRarity||1
      const power=scale*(boost?1.4:1)*(rl?.skillDmgScale||1)
      const radius=(boost?1.25:1)*(skTier>=5?1.2:1)
      switch (h.skill) {
        case 'molotov': {
          const count = skTier>=5 ? 3 : 1
          for (let i=0;i<count;i++) {
            const tx=clamp(pos.x+h.dir*(180+i*95),80,this.width-80)
            const ty=clamp(pos.y+(i-Math.floor(count/2))*42,435,625)
            this.beam(p,pos,{x:tx,y:ty},'barrage')
            this.area(p,{x:tx,y:ty},120*radius,68*radius,48*power,'barrage',false,'skill')
            this.fields.push({type:'fireZone',playerId:p.id,x:tx,y:ty,rx:115*radius,ry:64*radius,life:skTier>=6?6:4,maxLife:skTier>=6?6:4,tick:.55,power:22*power})
          }
          break
        }
        case 'tesla': {
          const count = skTier>=5 ? 2 : 1
          for (let i=0;i<count;i++) {
            const tx=clamp(pos.x+h.dir*(110+i*150),80,this.width-80)
            this.ring(p,ellipse(tx,pos.y,110*radius,64*radius),'overload')
            this.fields.push({type:'teslaCoil',playerId:p.id,x:tx,y:pos.y,rx:195*radius,ry:110*radius,life:5,maxLife:5,tick:.75,power:34*power})
          }
          break
        }
        case 'frostnova': {
          const z=ellipse(pos.x,pos.y,230*radius,128*radius)
          this.ring(p,z,'hack')
          for (const a of this.enemies) if (a.hp>0 && within(a,z)) {
            this.damage(p,a,65*power,true,'skill')
            this.applyElement(p,a,'ice',5)
          }
          break
        }
        case 'viruscloud': {
          const dur=skTier>=5?10:6
          this.ring(p,ellipse(pos.x,pos.y,150*radius,88*radius),'heal')
          this.fields.push({type:'virusAura',playerId:p.id,x:pos.x,y:pos.y,rx:165*radius,ry:95*radius,life:dur,maxLife:dur,tick:.65,power:24*power,vamp:skTier>=6})
          break
        }
        case 'bloodpact': {
          if (skTier<5 && h.hp>12) h.hp=Math.max(1,h.hp-Math.round(h.maxHp*.10))
          h.bloodPactT=Math.max(h.bloodPactT||0,5)
          h.adrenaline=Math.max(h.adrenaline||0,5)
          this.ring(p,ellipse(pos.x,pos.y,140*radius,80*radius),'serum')
          this.area(p,pos,140*radius,80*radius,45*power,'serum',false,'skill')
          break
        }
        case 'luckycoin': {
          const heads=skTier>=5 || this.random()<.5
          const tails=skTier>=5 || !heads
          if (heads) h.luckyCritLeft=(h.luckyCritLeft||0)+(skTier>=6?6:3)
          if (tails) this.shield(p,Math.max(30,h.shieldMax||30))
          this.emit('luck',pos,{amount:heads&&tails?7:heads?6:3,label:heads&&tails?'双面硬币!':heads?'正面·必暴':'反面·满盾'},p)
          this.ring(p,ellipse(pos.x,pos.y,120,66),'dice')
          break
        }
        case 'smokebomb': {
          h.stealth=Math.max(h.stealth||0,skTier>=5?5:3)
          h.invuln=Math.max(h.invuln,1.2)
          this.ring(p,ellipse(pos.x,pos.y,150*radius,84*radius),'phantom')
          if (skTier>=6) this.fields.push({type:'clone',playerId:p.id,x:pos.x,y:pos.y,rx:135,ry:78,life:4,maxLife:4,tick:.7,power:36*power})
          break
        }
        case 'reflectshield': {
          this.shield(p,Math.max(32,Math.round((h.shieldMax||24)*1.2)))
          h.reflectT=Math.max(h.reflectT||0,skTier>=5?4:2)
          this.ring(p,ellipse(pos.x,pos.y,130*radius,74*radius),'aegis')
          break
        }
        case 'pulse':
          this.area(p,pos,210*radius,100*radius,70*power,scale<1?'nova':'pulse',true,'skill')
          p.delayed.push({type:'riftcut',x:pos.x,y:pos.y,power:50*power,radius,delay:.38})
          break
        case 'iaido': {
          const target=nearest(pos,this.enemies,a=>Math.abs(a.y-pos.y)<120)
          if (target) h.dir=Math.sign(target.x-pos.x)||h.dir
          const dist=300*radius
          const start={x:pos.x,y:pos.y}
          const endX=clamp(pos.x+h.dir*dist,62,this.width-62)
          if (scale>=1 && h.action) { h.action.lunge=endX-h.x; h.action.travel=.14 }
          const end={x:endX,y:pos.y}
          this.beam(p,start,end,'iaido')
          this.ring(p,ellipse(end.x,end.y,110*radius,60*radius),'iaido')
          for (const a of this.enemies) {
            const dx=(a.x-start.x)*h.dir
            if (dx>=-40 && dx<=Math.abs(endX-start.x)+55 && Math.abs(a.y-start.y)<68*radius) {
              this.damage(p,a,95*power,true,'skill')
            }
          }
          p.delayed.push({type:'iaido_burst',x:end.x,y:end.y,power:45*power,radius,delay:.42})
          break
        }
        case 'hack':
          this.ring(p,ellipse(pos.x,pos.y,340*radius,135*radius),'hack')
          this.projectiles.length=0
          for (const a of this.enemies) {
            this.beam(p,pos,a,'hack')
            this.damage(p,a,48*power,false,'skill')
            this.stun(a,(a.kind==='boss' ? .55 :1.6)*scale)
          }
          break
        case 'overload': {
          this.ring(p,ellipse(pos.x,pos.y,210*radius,115*radius),'overload')
          if (scale>=1) { h.dashCd=0; h.haste=Math.max(h.haste||0,1.5) }
          for (let i=0;i<3;i++) p.delayed.push({type:'overload_arc',x:pos.x,y:pos.y,power:26*power,delay:i*.16})
          break
        }
        case 'barrage':
        case 'dance': {
          const dance=h.skill==='dance'
          if (!dance && scale>=1) h.recoil=-h.dir*260
          this.ring(p,ellipse(pos.x,pos.y,155*radius,95*radius),h.skill)
          for (let i=0;i<(dance?5:3);i++) p.delayed.push({
            type:h.skill,x:pos.x,y:pos.y,power,radius,delay:i*(dance ? .13 :.26)
          })
          break
        }
        case 'snipe': {
          const target=nearest(pos,this.enemies,a=>Math.abs(a.y-pos.y)<140)
          if (target) h.dir=Math.sign(target.x-pos.x)||h.dir
          if (scale>=1) h.recoil=-h.dir*420
          this.ring(p,ellipse(pos.x,pos.y,85,48),'snipe')
          p.delayed.push({type:'snipe_shot',x:pos.x,y:pos.y,dir:h.dir,power:145*power,radius,delay:.14})
          break
        }
        case 'aegis': {
          const sh=(this.rift ? 15 : 24)*power
          for (const q of this.players) if (q.hero.hp>0) this.shield(q,sh)
          const z=ellipse(pos.x,pos.y,205*radius,115*radius)
          this.ring(p,z,'aegis')
          for (const a of this.enemies) if (within(a,z)) {
            this.damage(p,a,60*power,true,'skill')
            if (a.kind!=='boss') this.stun(a,.9*scale)
          }
          break
        }
        case 'ram': {
          this.shield(p,(this.rift ? 10 : 16)*power)
          this.projectiles.length=0
          const dist=280*radius
          const start={x:pos.x,y:pos.y}
          const endX=clamp(pos.x+h.dir*dist,62,this.width-62)
          if (scale>=1 && h.action) { h.action.lunge=endX-h.x; h.action.travel=.22 }
          this.beam(p,start,{x:endX,y:pos.y},'ram')
          this.ring(p,ellipse(endX,pos.y,130*radius,74*radius),'ram')
          for (const a of this.enemies) {
            const dx=(a.x-start.x)*h.dir
            if (dx>=-35 && dx<=Math.abs(endX-start.x)+65 && Math.abs(a.y-start.y)<72*radius) {
              this.damage(p,a,115*power,true,'skill')
              if (a.kind!=='boss') a.recoil=h.dir*420
            }
          }
          break
        }
        case 'heal':
          this.projectiles.length=0
          for (const q of this.players) if (q.hero.hp>0) {
            this.ring(p,ellipse(q.hero.x,q.hero.y,105,58),'heal')
            this.heal(p,q,18*power*(this.rift ? RIFT.chips.healScale : 1))
          }
          this.fields.push({
            type:'healField',playerId:p.id,x:pos.x,y:pos.y,
            rx:145*radius,ry:82*radius,life:4.5,maxLife:4.5,tick:.9,power
          })
          break
        case 'serum': {
          this.projectiles.length=0
          const sh=(this.rift ? 8 : 12)*power
          for (const q of this.players) if (q.hero.hp>0) {
            this.shield(q,sh)
            q.hero.adrenaline=Math.max(q.hero.adrenaline||0,4.5)
            this.ring(p,ellipse(q.hero.x,q.hero.y,110,60),'serum')
          }
          this.area(p,pos,185*radius,96*radius,42*power,'serum',true,'skill')
          break
        }
        case 'phantom': {
          const target=nearest(pos,this.enemies)
          if (target) h.dir=Math.sign(target.x-pos.x)||h.dir
          if (scale>=1) h.recoil=-h.dir*320
          this.ring(p,ellipse(pos.x,pos.y,90,50),'phantom')
          const angles=[-.36,-.18,0,.18,.36]
          const hitSet=new Set()
          for (const ang of angles) {
            const ex=clamp(pos.x+Math.cos(ang)*h.dir*420*radius,62,this.width-62)
            const ey=clamp(pos.y+Math.sin(ang)*240*radius,422,640)
            this.beam(p,pos,{x:ex,y:ey},'phantom')
            for (const a of this.enemies) {
              if (a.hp<=0) continue
              const dx=ex-pos.x, dy=ey-pos.y
              const u=clamp(((a.x-pos.x)*dx+(a.y-pos.y)*dy)/(dx*dx+dy*dy||1),0,1)
              if (Math.hypot(a.x-pos.x-dx*u,a.y-pos.y-dy*u)<44) {
                this.damage(p,a,24*power,false,'skill')
                hitSet.add(a)
              }
            }
          }
          for (const a of hitSet) if (a.hp>0) p.delayed.push({type:'shadow_mark',target:a,power:38*power,radius,delay:.55})
          break
        }
        case 'turret': {
          const own=this.turrets.filter(t=>t.playerId===p.id && t.life>0)
          const cap=2 + (rl?.turretCap||0) + (skTier>=5?1:0)
          if (own.length) {
            for (const turret of own) {
              this.ring(p,ellipse(turret.x,turret.y,95,52),'turret')
              this.fire(p,turret,'barrage',38*power,turret.range,'skill')
            }
          }
          if (own.length>=cap) own[0].life=0
          this.ring(p,ellipse(pos.x,pos.y,66,36),'turret')
          this.turrets.push({playerId:p.id,x:pos.x,y:pos.y,life:6.5,next:0,power:22*power,range:690*radius,shots:10,elem:(skTier>=6||rl?.bonds?.mech>=6||rl?.mods?.turretElem)?rl?.weaponFaction:null})
          break
        }
        case 'minefield': {
          this.ring(p,ellipse(pos.x,pos.y,90,48),'minefield')
          const offsets=[[135,0],[225,-58],[225,58]]
          for (const [ox,oy] of offsets) {
            const mx=clamp(pos.x+h.dir*ox,80,this.width-80), my=clamp(pos.y+oy,430,630)
            this.beam(p,pos,{x:mx,y:my},'minefield')
            this.fields.push({
              type:'mine',playerId:p.id,x:mx,y:my,rx:82*radius,ry:48*radius,
              life:7,maxLife:7,arm:.35,power:72*power,radius
            })
          }
          break
        }
        case 'dice': {
          const roll=()=>1+Math.floor(this.random()*6)
          let number=(p.luck || p.chips.has('fortune') || skTier>=5)?Math.max(roll(),roll()):roll()
          if (this.hasCombo('allin')) number = 4 + Math.floor(this.random()*3)
          const target=nearest(pos,this.enemies)||pos
          const tag=number<=2?' · 返冷却':number<=4?' · 扑克连射':number===5?' · 护盾巨爆':' · 重置冷却!'
          this.emit('luck',pos,{amount:number,label:'骰点 '+number+tag},p)
          if (number<=2) {
            this.area(p,target,175*radius,98*radius,65*power,'dice',true,'skill')
            if (scale>=1) h.skillCd*=.4
          } else if (number<=4) {
            for (let i=0;i<4;i++) p.delayed.push({type:'card_shot',x:pos.x,y:pos.y,power:36*power,delay:i*.09})
          } else if (number===5) {
            this.shield(p,(this.rift ? 12 : 18)*power)
            this.area(p,target,210*radius,118*radius,155*power,'dice',true,'skill')
          } else {
            this.area(p,target,240*radius,135*radius,260*power,'dice',true,'skill')
            if (skTier>=6) p.delayed.push({type:'royal_drop',x:target.x,y:target.y,power:180*power,radius,delay:.3})
            if (scale>=1) h.skillCd=Math.min(h.skillCd,.3)
          }
          break
        }
        case 'royal': {
          const target=nearest(pos,this.enemies)
          if (target) h.dir=Math.sign(target.x-pos.x)||h.dir
          this.ring(p,ellipse(pos.x,pos.y,110,62),'royal')
          const angles=[-.34,-.17,0,.17,.34]
          let luckyCount=0
          const beforeLuck=p.luckyProcs||0
          for (const ang of angles) {
            const ex=clamp(pos.x+Math.cos(ang)*h.dir*520*radius,62,this.width-62)
            const ey=clamp(pos.y+Math.sin(ang)*260*radius,422,640)
            this.beam(p,pos,{x:ex,y:ey},'royal')
            for (const a of this.enemies) {
              if (a.hp<=0) continue
              const dx=ex-pos.x, dy=ey-pos.y
              const u=clamp(((a.x-pos.x)*dx+(a.y-pos.y)*dy)/(dx*dx+dy*dy||1),0,1)
              if (Math.hypot(a.x-pos.x-dx*u,a.y-pos.y-dy*u)<46) {
                this.damage(p,a,32*power,false,'skill')
              }
            }
          }
          luckyCount=(p.luckyProcs||0)-beforeLuck
          if (luckyCount>=2) {
            const target=nearest(pos,this.enemies)||pos
            this.emit('luck',pos,{amount:6,label:'同花顺大奖!'},p)
            p.delayed.push({type:'royal_drop',x:target.x,y:target.y,power:110*power,radius,delay:.25})
          }
          break
        }
      }
    }

    updateFields(t) {
      for (const f of this.fields) {
        f.life-=t
        const p=this.players.find(q=>q.id===f.playerId)
        if (!p || p.hero.hp<=0) { f.life=0; continue }
        if (f.type==='healField') {
          if ((f.tick-=t)<=0) {
            f.tick+=.9
            this.ring(p,ellipse(f.x,f.y,f.rx,f.ry),'heal')
            for (const q of this.players) if (q.hero.hp>0 && within(q.hero,f)) {
              this.heal(p,q,(this.rift ? 2.5 : 5)*f.power)
            }
            for (const a of this.enemies) if (a.hp>0 && within(a,f)) {
              this.damage(p,a,18*f.power,false,'skill')
            }
          }
        } else if (f.type==='mine') {
          if (f.arm>0) { f.arm-=t; continue }
          const triggered=f.life<=0 || this.enemies.some(a=>a.hp>0 && within(a,f))
          if (triggered) {
            f.life=0
            const blast=ellipse(f.x,f.y,130*f.radius,74*f.radius)
            this.ring(p,blast,'minefield')
            for (const a of this.enemies) if (a.hp>0 && within(a,blast)) {
              this.damage(p,a,f.power,true,'skill')
              if (a.kind!=='boss') this.stun(a,.7)
            }
          }
        } else if (f.type==='fireZone' || f.type==='poisonZone' || f.type==='iceZone') {
          if ((f.tick-=t)<=0) {
            f.tick+=.55
            const elem=f.type==='fireZone'?'fire':f.type==='poisonZone'?'toxic':'ice'
            for (const a of this.enemies) if (a.hp>0 && within(a,f)) {
              this.damage(p,a,f.power,false,'effect')
              this.applyElement(p,a,elem,1)
            }
          }
        } else if (f.type==='enemyFire') {
          if ((f.tick-=t)<=0) {
            f.tick+=.65
            for (const q of this.players) if (q.hero.hp>0 && within(q.hero,f)) {
              this.wound(q,f.power,0,'punk:molotov')
            }
          }
        } else if (f.type==='teslaCoil') {
          if ((f.tick-=t)<=0) {
            f.tick+=.75
            const tgs=this.enemies.filter(a=>a.hp>0 && within(a,f)).slice(0,3)
            for (const a of tgs) {
              this.beam(p,f,a,'overload')
              this.damage(p,a,f.power,false,'skill')
              this.applyElement(p,a,'elec',1)
            }
          }
        } else if (f.type==='virusAura') {
          f.x=p.hero.x; f.y=p.hero.y
          if ((f.tick-=t)<=0) {
            f.tick+=.65
            for (const a of this.enemies) if (a.hp>0 && within(a,f)) {
              this.damage(p,a,f.power,false,'skill')
              this.applyElement(p,a,'toxic',1)
              if (f.vamp) this.heal(p,p,2)
            }
          }
        } else if (f.type==='clone') {
          if ((f.tick-=t)<=0) {
            f.tick+=.65
            const tg=nearest(f,this.enemies,a=>Math.hypot(a.x-f.x,a.y-f.y)<=(f.shoot?460:180))
            if (tg) {
              this.beam(p,f,tg,f.shoot?'pistol':'katana')
              this.damage(p,tg,f.power,false,'effect')
            }
          }
        }
      }
      this.fields=this.fields.filter(f=>f.life>0)
    }

    updateTurrets(t) {
      for (const turret of this.turrets) {
        turret.life-=t
        const p=this.players.find(p=>p.id===turret.playerId)
        if (p.hero.hp<=0) turret.life=0
        if (turret.life>0 && turret.shots && (turret.next-=t)<=0) {
          this.fire(p,turret,'turret',turret.power,turret.range)
          turret.next+=.62
          turret.shots--
        }
      }
      this.turrets=this.turrets.filter(t=>t.life>0)
    }

    trigger(p,d) {
      switch (d.type) {
        case 'gauntlet':
          for (const a of this.enemies) {
            const dx=(a.x-p.hero.x)*d.dir
            if (dx>=-35 && dx<=d.range && Math.abs(a.y-p.hero.y)<62) {
              this.beam(p,p.hero,a,'gauntlet')
              if (d.finisher) this.basic(p,a,d.power,d.last,'finisher')
              else this.damage(p,a,d.power,d.last)
            }
          }
          break
        case 'pistol': {
          const a=nearest(p.hero,this.enemies,t=>Math.hypot(t.x-p.hero.x,t.y-p.hero.y)<=d.range)
          if (d.finisher && a) {
            this.beam(p,p.hero,a,'pistol')
            this.basic(p,a,d.power,d.last,'finisher')
          } else this.fire(p,p.hero,'pistol',d.power,d.range)
          break
        }
        case 'disc': {
          const z=ellipse(d.x,d.y,124,79)
          this.ring(p,z,'heavy')
          for (const a of this.enemies) if (within(a,z)) {
            if (d.finisher) this.basic(p,a,d.power,d.last,'finisher')
            else this.damage(p,a,d.power,d.last)
          }
          break
        }
        case 'aftercut':
          if (d.target.hp>0) {
            this.beam(p,p.hero,d.target,'katana')
            this.damage(p,d.target,d.power,true)
          }
          break
        case 'riftcut':
          this.area(p,d,230*d.radius,110*d.radius,d.power,'pulse',true,'skill')
          break
        case 'iaido_burst':
          this.area(p,d,145*d.radius,82*d.radius,d.power,'iaido',true,'skill')
          break
        case 'overload_arc': {
          const targets=this.enemies.filter(a=>a.hp>0)
            .sort((a,b)=>Math.hypot(a.x-p.hero.x,a.y-p.hero.y)-Math.hypot(b.x-p.hero.x,b.y-p.hero.y))
            .slice(0,4)
          let prev=p.hero
          for (const a of targets) {
            this.beam(p,prev,a,'overload')
            this.damage(p,a,d.power,false,'skill')
            prev=a
          }
          break
        }
        case 'snipe_shot': {
          const end={x:clamp(d.x+d.dir*1220,62,this.width-62),y:d.y}
          this.beam(p,d,end,'snipe')
          for (const a of this.enemies) {
            const dx=(a.x-d.x)*d.dir
            if (dx>=-30 && Math.abs(a.y-d.y)<58*d.radius) this.damage(p,a,d.power,true,'skill',true)
          }
          break
        }
        case 'shadow_mark':
          if (d.target.hp>0) this.area(p,d.target,115*d.radius,66*d.radius,d.power,'phantom',true,'skill')
          break
        case 'card_shot':
          this.fire(p,p.hero,'dice',d.power,620,'skill')
          break
        case 'royal_drop':
          this.bomb(p,d,d.power,d.radius,'skill')
          break
        case 'nova': this.cast(p,d,.7); break
        case 'echo': this.area(p,d,d.rx,d.ry,p.role==='ninja'?96:48,'echo'); break
        case 'barrage': {
          const a=nearest(d,this.enemies)
          if (a) this.bomb(p,a,45*d.power,d.radius,'skill')
          break
        }
        case 'dance': this.fire(p,d,'dance',30*d.power,330*d.radius,'skill'); break
        case 'mirror':
        case 'double': {
          if (d.target.hp<=0) break
          this.beam(p,p.hero,d.target,d.type==='double'?'pistol':'mirror')
          if (d.type==='double') this.basic(p,d.target,d.power,true)
          else this.damage(p,d.target,d.power)
          break
        }
        case 'return': {
          // The moving catch point lets the player sweep a second lane.
          const h=p.hero,dx=h.x-d.x,dy=h.y-d.y
          this.beam(p,d,h,'disc')
          for (const a of this.enemies) {
            const u=clamp(((a.x-d.x)*dx+(a.y-d.y)*dy)/(dx*dx+dy*dy||1),0,1)
            if (Math.hypot(a.x-d.x-dx*u,a.y-d.y-dy*u)<57) this.basic(p,a,d.power,d.last)
          }
          break
        }
      }
    }

    luckyMultiplier(p) {
      const rate=p.luck+(p.role==='gambler' ? Math.min(.2,Math.floor(p.combo/5)*.05) : 0)
      if (!rate && !p.chips.has('fortune')) return 1
      if (!(p.misses>=4 && p.chips.has('fortune')) && this.random()>=rate) {
        p.misses++
        return 1
      }
      p.misses=0
      p.luckyProcs=(p.luckyProcs||0)+1
      if (p.role==='gambler') this.shield(p,this.rift ? 2 : 4)
      const top=this.rift ? RIFT.chips.jackpotMax : 7
      let bonus=p.chips.has('jackpot')?(this.random()<.25?top:3):2
      if (p.chips.has('lucky') && p.chips.has('fortune')) bonus*=2
      this.emit('luck',p.hero,{amount:bonus,label:'幸运 ×'+bonus},p)
      return bonus
    }

    damage(p,a,power,heavy=false,source='effect',forceCrit=false,poiseDmg=null) {
      if (a.invuln || a.hp<=0) return false
      const h=p.hero,chips=p.chips
      let rate=(chips.has('crit') ? .35 :.1) + (h.critBonus||0)
      if (source==='basic' || source==='finisher') {
        if (p.role==='gunner') rate+=Math.abs(a.x-h.x)>240 ? .3 :.15
        if (heavy && chips.has('edge') && chips.has('tempo')) rate=1
      }
      const backstab=(p.role==='ninja' || this.rlBuild?.bonds?.shadow>=4 || this.rlBuild?.mods?.backstab) && (h.x-a.x)*a.dir<0
      let crit=forceCrit || (p.role==='ninja' && (h.x-a.x)*a.dir<0) || (h.rollCritT>0 && (this.rlBuild?.bonds?.shadow>=2 || this.random()<(this.rlBuild?.mods?.rollCrit||0))) || a.brittleT>0 || (h.luckyCritLeft>0) || this.random()<rate
      if (this.roguelite && this.rlBuild) {
        if (this.rlBuild.weaponId==='w_rifle_shadow' && (backstab || Math.abs(a.x-h.x)>460)) crit=true
        if (this.rlBuild.mods?.bleedCrit && (a.statuses?.bleed||0)>=4 && this.random()<this.rlBuild.mods.bleedCrit) crit=true
        if (a.brittleT>0) a.brittleT=0
        if (h.luckyCritLeft>0 && (source==='basic'||source==='finisher')) h.luckyCritLeft--
        if (h.rollCritT>0 && this.rlBuild.bonds?.shadow>=2 && (source==='basic'||source==='finisher')) h.rollCritT=0
      }
      if (h.atkScale && h.atkScale!==1) power*=h.atkScale
      if (a.vuln>0) power*=1.25
      if (h.adrenaline>0) power*=1.25
      if (h.bloodPactT>0) power*=1.4
      if (h.stealth>0 && (source==='basic'||source==='finisher'||source==='skill')) { h.stealth=0; power*=3 }
      if (this.roguelite && this.rlBuild) {
        const b=this.rlBuild.bonds||{}, m=this.rlBuild.mods||{}
        // Weapon class trait: Rifle deals up to +40% distance bonus
        if (h.weapon==='rifle' && (source==='basic'||source==='finisher')) {
          power*=1 + Math.min(.40, Math.abs(a.x-h.x)/900)
        }
        // Shielder frontal 70% damage reduction (roll behind to bypass!)
        if (a.kind==='shielder' && (source==='basic'||source==='finisher') && (h.x-a.x)*a.dir>0 && !(a.stun>0) && !(a.freezeT>0)) {
          power*=.30
        }
        if (backstab && (b.shadow>=4 || m.backstab)) power*=1 + (b.shadow>=4?.60:0) + (m.backstab||0)
        if (a.freezeT>0 && (b.ice>=6 || m.shatterDmg || this.rlBuild.weaponId==='w_rifle_ice')) {
          power*=1 + (b.ice>=6?.50:0) + (m.shatterDmg||0) + (this.rlBuild.weaponId==='w_rifle_ice'?.50:0)
        }
        if (a.supercondT>0) power*=1.40
        if (a.statuses?.toxic>0) power*=1 + a.statuses.toxic * (0.04 + (m.acidShred||0))
        if (m.lowTargetDmg && a.hp<=a.maxHp*.30) power*=1 + m.lowTargetDmg
        if (m.lowHpAtk && h.hp<h.maxHp) power*=1 + m.lowHpAtk*(1-h.hp/h.maxHp)
      }
      if (p.role==='hacker' && source==='skill') a.vuln=Math.max(a.vuln||0,4)
      if (chips.has('combo')) power*=1+.04*Math.min(10,p.combo)
      if (chips.has('fury') && h.hp<=50) power*=2
      let critMult = this.rlBuild?.critDmg || 1.75
      if (crit && this.roguelite && this.rlBuild?.bonds?.luck>=6 && this.random()<.07) {
        critMult = 3.0
        this.emit('luck',a,{amount:3,label:'三倍暴击!'},p)
      }
      const raw=Math.round(power*(crit?critMult:1)*this.luckyMultiplier(p))
      const amount=a.dummy?raw:Math.min(a.hp,raw)
      const dir=Math.sign(a.x-h.x)||h.dir
      if (!a.dummy) a.hp-=amount
      a.hurt=1
      p.damage+=amount
      p.maxHit=Math.max(p.maxHit,amount)
      if (crit) {
        p.crits++
        if (this.roguelite && this.rlBuild) {
          if (this.rlBuild.bonds?.luck>=4) this.heal(p,p,1)
          if (this.rlBuild.mods?.critBleed) this.applyElement(p,a,'bleed',Math.round(this.rlBuild.mods.critBleed))
          if (this.rlBuild.weaponId==='w_katana_ice') this.applyElement(p,a,'ice',5)
          if (this.rlBuild.weaponId==='w_blade_luck') this.fire(p,h,'dice',Math.round(28*(this.rlBuild.atkScale||1)),520,'effect')
        }
      }
      if (h.bloodPactT>0 && amount>0) this.heal(p,p,Math.max(1,Math.round(amount*.08)))
      p.comboLife=2.5
      p.bestCombo=Math.max(p.bestCombo,++p.combo)
      const weight=source==='execute'?'execute':source==='parry'?'parry':source==='finisher'?'finisher':heavy?'heavy':crit?'crit':'light'
      const freezeTable={execute:.125,parry:.105,finisher:.082,heavy:.062,crit:.052,light:.042}
      this.freeze=Math.max(this.freeze,(freezeTable[weight]||.042)/this.players.length)
      this.emit('hit',a,{target:a.kind,amount,crit,dir,weight,source},p)
      if (!a.hp) {
        p.kills++
        this.kills++
        this.emit('kill',a,{target:a.kind,dir},p)
        if (chips.has('harvest')) this.heal(p,p,this.rift ? RIFT.chips.harvestKill : 8)
        if (this.roguelite) this.onRogueliteKill(p, a)
      } else {
        // Poise damage & Poise Break (破韧)
        const rawPoise=poiseDmg!=null ? poiseDmg : (source==='execute'?0:source==='finisher'?36:source==='skill'?24:heavy?28:13)
        const pDmg=Math.round(rawPoise*(h.poiseScale||1))
        let justBroke=false
        if (!a.dummy && pDmg>0 && !(a.broken>0)) {
          a.poise=Math.max(0,a.poise-pDmg)
          a.poiseDelay=2.6
          if (a.poise<=0) {
            justBroke=true
            a.broken=a.kind==='boss' ? 2.1 : 2.8
            a.stun=a.broken
            a.action=null; a.windup=0; a.attack=0; a.hyper=0; a.react='down'
            this.emit('poise_break',a,{target:a.kind,dir},p)
          }
        }
        if (a.kind==='boss') {
          if (a.bossKind==='smasher') {
            if (a.phase===1 && a.hp<=a.maxHp*.65) {
              a.phase=2; a.invuln=.9; a.broken=0; a.poise=a.poiseMax
              a.attack=a.windup=a.pattern=a.stun=0; this.projectiles.length=0
              this.warn(a,'quake',.95,[ellipse(a.x,a.y,230,126)],this.rift ? RIFT.damage.bossQuake : 18,h)
              this.emit('phase',a,{phase:2,bossKind:'smasher'},p)
            } else if (a.phase===2 && a.hp<=a.maxHp*.32) {
              a.phase=3; a.attack=a.windup=a.pattern=0; this.projectiles.length=0
              if (this.forgaveRedheart) {
                const diceBlast=Math.round(a.maxHp*.14)
                a.hp=Math.max(1,a.hp-diceBlast)
                a.poise=0; a.broken=4.2; a.stun=4.2; a.react='down'
                this.emit('phase',a,{phase:3,bossKind:'smasher',redheart:true,blast:diceBlast},p)
              } else {
                a.invuln=.8; a.poise=a.poiseMax
                this.warn(a,'quake',.85,[ellipse(a.x,a.y,240,130)],this.rift ? RIFT.damage.bossQuake : 20,h)
                this.emit('phase',a,{phase:3,bossKind:'smasher',redheart:false},p)
              }
            }
          } else if (a.phase===1 && a.hp<=a.maxHp/2) {
            a.phase=2
            a.invuln=.82
            a.broken=0; a.poise=a.poiseMax
            a.attack=a.windup=a.pattern=a.stun=0
            this.projectiles.length=0
            this.warn(a,'quake',.98,[ellipse(a.x,a.y,216,119)],this.rift ? RIFT.damage.bossQuake : 17,h)
            this.emit('phase',a,{phase:2,bossKind:a.bossKind||'zero'},p)
          }
        } else if (!a.dummy && !justBroke && !(a.broken>0)) {
          a.hitStreak=(a.streakTimer>0 ? a.hitStreak : 0)+1
          a.streakTimer=1.05
          if (a.hyper>0) {
            a.recoil=dir*28
            a.react='armor'
          } else if (this.rift) {
            if (source==='basic') {
              if (!a.action) a.recoil=dir*(heavy?110:52)
              a.react='light'
            } else if ((heavy || source==='finisher') && a.kind!=='guard' && (!a.action || a.action.mode==='warn')) {
              this.stun(a,.34)
              a.recoil=dir*360
              a.react='heavy'
            } else if (!a.action) {
              a.recoil=dir*(heavy?120:52)
              a.react='light'
            }
          } else if (this.modern && source==='basic' && a.hitStreak>=3) {
            // "砍二走一" rhythm: after 2 staggers, mob triggers brief hyperarmor & counter window
            a.hyper=.72
            a.stun=0
            a.cooldown=Math.min(a.cooldown,.22)
            a.recoil=dir*36
            a.react='armor'
          } else if (!a.action || ((heavy || source==='finisher') && a.action.mode==='warn' && a.kind!=='guard')) {
            this.stun(a,heavy ? .34 :.125)
            a.recoil=dir*(heavy?340:78)
            a.react=heavy?'heavy':'light'
            if (this.modern && source==='finisher') {
              a.hyper=.65
              a.cooldown=Math.min(a.cooldown,.28)
            }
          }
        }
      }
      if (source!=='storm' && chips.has('storm') && p.combo%8===0) {
        for (const target of this.enemies) if (target.hp>0) {
          this.beam(p,{x:target.x,y:70},target,'storm')
          this.damage(p,target,this.rift && target.kind==='boss' ? 95*RIFT.chips.bossSkillScale : 95,false,'storm')
        }
      }
      return true
    }

    wound(p,amount,dir,source=null,attacker=null) {
      const h=p.hero
      if (h.invuln>0 || h.hp<=0) return
      // 1. Perfect Parry check (first ~0.18s of Guard)
      if (this.modern && h.parryWindow>0) {
        h.parryWindow=0
        h.invuln=Math.max(h.invuln,.35)
        p.parries++
        p.comboLife=2.5
        p.bestCombo=Math.max(p.bestCombo,++p.combo)
        if (p.role==='ronin') {
          h.skillCd=Math.max(0,h.skillCd-1.8)
          h.primedFinisher=true
          h.heavyCd=0
        }
        this.freeze=.105/this.players.length
        this.emit('parry',h,{dir:-dir,source,target:attacker?.kind||null},p)
        if (attacker && attacker.hp>0) {
          const isShot=source && (source.endsWith(':shot') || source.endsWith(':fan'))
          if (isShot) {
            this.beam(p,h,attacker,'snipe')
            this.damage(p,attacker,38,true,'parry',true,48)
          } else {
            if (!attacker.dummy) {
              this.damage(p,attacker,22,true,'parry',false,76)
              if (attacker.kind!=='boss' && !(attacker.broken>0)) this.stun(attacker,.65)
            } else {
              attacker.hurt=1
              attacker.stun=.85
              attacker.action=null; attacker.windup=0; attacker.attack=0
            }
          }
        }
        return
      }
      // 2. Active Guard Block (70% damage reduction, no hitstun, no combo loss)
      if (this.modern && h.guarding) {
        const reduced=amount>0 ? Math.max(1,Math.round(amount*.3)) : 0
        const absorbed=Math.min(reduced,h.shield)
        h.shield-=absorbed
        const dealt=Math.min(h.hp,reduced-absorbed)
        h.hp-=dealt
        const key=source||'unknown'
        if (dealt>0) p.taken[key]=(p.taken[key]||0)+dealt
        h.recoil=dir*165
        h.invuln=.24
        this.freeze=.045/this.players.length
        this.emit('block',h,{dir:-dir,amount:dealt,blocked:Math.max(0,amount-reduced),source:key},p)
        if (h.hp===0) {
          h.z=h.vz=0; h.airborne=false; h.guarding=false
          p.killedBy=key; p.delayed.length=0
          this.emit('down',h,{source:key})
        }
        return
      }
      // 3. Practice Parry Dummy does 0 real HP loss if missed
      if (amount<=0 && attacker?.dummy==='parry') {
        h.hurt=.7
        this.emit('hit',h,{target:'hero',amount:0,absorbed:0,crit:false,dir,source:'practice',weight:'light'})
        return
      }
      const hadShield=h.shield>0
      const wasDrinking=h.action?.type==='flask'
      if (this.roguelite) h.shieldRegenDelay=2.0
      if (this.roguelite && h.rollCounterT>0 && this.hasCombo('ironcounter') && attacker && attacker.hp>0) {
        h.rollCounterT=0
        this.damage(p,attacker,Math.max(60,amount*3),true,'parry',true)
        this.emit('parry',h,{dir:-dir,source:'ironcounter'},p)
        return
      }
      amount=Math.round(amount*(h.defScale||1)*(p.chips.has('armor') ? .75 :1)*(p.role==='tank' ? .7 :1)*(this.rift && p.chips.has('infinite') ? RIFT.chips.infiniteVuln :1))
      const absorbed=Math.min(amount,h.shield)
      h.shield-=absorbed
      if (this.roguelite && hadShield && h.shield<=0 && this.rlBuild?.mods?.shieldBurst) {
        this.area(p,h,165,92,Math.round(this.rlBuild.mods.shieldBurst),'aegis',true,'effect')
      }
      if (this.roguelite && this.rlBuild?.mods?.hurtElec) {
        this.area(p,h,145,82,Math.round(this.rlBuild.mods.hurtElec),'overload',false,'effect')
      }
      amount=Math.min(h.hp,amount-absorbed)
      h.hp-=amount
      const key=source||'unknown'
      if (amount>0) p.taken[key]=(p.taken[key]||0)+amount
      h.invuln=this.rift ? RIFT.player.invuln : .83
      h.hurt=1
      const poise=(p.role==='tank' && hadShield && h.hp>0 && !wasDrinking) || (this.roguelite && h.weapon==='hammer' && h.action?.type==='slash')
      if (!poise) {
        h.stun=this.rift ? RIFT.player.stun : .16
        h.action=null
        this.clearMove(h)
        h.pursuit=0
        h.moving=h.dash=false
        h.recoil=dir*410
        h.attack=h.chainTime=p.combo=p.comboLife=0
      }
      this.freeze=.075/this.players.length
      if (wasDrinking) this.emit('flask',h,{state:'broken',flasks:h.flasks,maxFlasks:h.maxFlasks},p)
      this.emit('hit',h,{target:'hero',amount,absorbed,crit:false,dir,source:key,weight:'heavy'})
      if (h.hp===0) {
        h.z=h.vz=0
        h.airborne=false
        if (this.roguelite && this.rlBuild?.mods?.cheatDeath && this.cheatDeathAvail) {
          this.cheatDeathAvail=false
          h.hp=Math.max(1,Math.round(h.maxHp*.25))
          h.invuln=2.2
          this.ring(p,ellipse(h.x,h.y,170,95),'phoenix')
          this.emit('luck',h,{amount:1,label:'最后一搏!'},p)
        } else if (p.chips.has('phoenix') && !p.revived) {
          const revHp=this.rift ? RIFT.chips.phoenixHp : 55
          p.revived=true
          h.hp=revHp
          p.healing+=revHp
          h.invuln=2
          this.emit('heal',h,{targetId:p.id,amount:revHp})
          this.ring(p,ellipse(h.x,h.y,160,90),'phoenix')
        } else {
          p.killedBy=key
          p.delayed.length=0
          this.emit('down',h,{source:key})
        }
      }
    }

    enemy(a,t,h) {
      if (a.stun > 0) return
      const act = a.action
      if (act) {
        act.elapsed += t
        const progress = clamp(act.elapsed/act.duration,0,1)
        if (act.mode === 'warn') {
          a.windup = progress
          if (progress === 1) this.resolve(a,act)
          else for (const z of act.zones) {
            z.progress = progress
            this.zones.push(z)
          }
        } else {
          a.attack = progress
          if (act.endX != null) a.x = act.x + (act.endX-act.x)*(1-(1-progress)**2)
          if (progress === 1) {
            a.action = null
            a.attack = 0
          }
        }
        return
      }

      const dx = h.x-a.x, dy = h.y-a.y
      const x = Math.abs(dx), y = Math.abs(dy)
      if (a.dummy === 'parry') {
        a.dir = Math.sign(dx) || -1
        if (!a.cooldown && x < 185 && y < 72) {
          this.warn(a,'cleave',.7,[rect(a.x+a.dir*62,a.y,110,66)],0,h)
        }
        return
      }
      a.dir = Math.sign(dx) || a.dir
      if (a.kind === 'boss') {
        this.stationMaster(a,t,x,y,h)
      } else if (a.kind === 'drone') {
        // A brief stationary aim and recovery window lets short weapons close the gap.
        if (x > 530 || y > 145) this.seek(a,h,t,134,390)
        else if (!a.cooldown) this.warn(a,'shot',this.rift ? RIFT.warn.drone : .77,[ellipse(h.x,h.y,34,25)],this.rift ? RIFT.damage.drone : 8,h)
      } else if (a.kind === 'punk') {
        if (x > 460 || y > 130) this.seek(a,h,t,140,320)
        else if (!a.cooldown) this.warn(a,'molotov',.85,[ellipse(h.x,h.y,86,48)],11,h)
      } else if (a.kind === 'berserker') {
        if (!a.cooldown && x < 240 && y < 56) this.rush(a,h,260,54,.52,13)
        else this.seek(a,h,t,225,110)
      } else if (a.kind === 'shielder') {
        if (!a.cooldown && x < 118 && y < 54) this.warn(a,'cleave',.74,[rect(a.x+a.dir*62,a.y,106,62)],14,h)
        else this.seek(a,h,t,104,72)
      } else if (a.kind === 'sniper') {
        if (x > 680 || y > 130) this.seek(a,h,t,120,480)
        else if (!a.cooldown) this.warn(a,'snipe',.92,[rect((a.x+h.x)/2,a.y,Math.abs(h.x-a.x)/2+40,26)],15,h)
      } else if (a.kind === 'bomber') {
        if (!a.cooldown && x < 120 && y < 60) this.warn(a,'boom',.75,[ellipse(a.x,a.y,138,78)],22,h)
        else this.seek(a,h,t,215,65)
      } else if (a.kind === 'eliteguard') {
        if (!a.cooldown && x < 115 && y < 54) this.warn(a,'cleave',.64,[rect(a.x+a.dir*62,a.y,108,64)],16,h)
        else if (!a.cooldown && x < 480 && y < 120) this.warn(a,'fan',.76,[ellipse(h.x,h.y,55,34)],11,h)
        else this.seek(a,h,t,135,90)
      } else {
        const dog = a.kind === 'hound'
        if (!a.cooldown && x < (dog?176:108) && y < (dog?44:52)) {
          if (dog) this.rush(a,h,207,49,this.rift ? RIFT.warn.hound : .62,this.rift ? RIFT.damage.hound : 8)
          else this.warn(a,'cleave',this.rift ? RIFT.warn.guard : .68,[rect(a.x+a.dir*57,a.y,100,62)],this.rift ? RIFT.damage.guard : 13,h)
        } else if (x > (dog?121:80) || y > 36) this.seek(a,h,t,dog?189:126,dog?95:60)
      }
    }

    seek(a,h,t,speed,stop) {
      let dx = h.x-a.x, dy = h.y-a.y
      dx = Math.sign(dx)*Math.max(0,Math.abs(dx)-stop)
      dy *= 1.7
      // Keep the silhouettes separate when several pursuers approach in one lane.
      for (const other of this.enemies) {
        if (other === a || other.hp <= 0) continue
        const gapX = a.x-other.x, gapY = a.y-other.y
        if (Math.abs(gapX)<68 && Math.abs(gapY)<32) {
          dx += (Math.sign(gapX)||1)*(68-Math.abs(gapX))*.8
          dy += (Math.sign(gapY)||1)*(32-Math.abs(gapY))
        }
      }
      const distance = Math.hypot(dx,dy)
      if (distance < 3) return
      const slowed = this.fields.some(f=>f.type==='healField' && within(a,f))
      const pace = slowed ? speed*.65 : speed
      a.moving = true
      a.x += pace * t * dx/distance
      a.y += pace * t * dy/distance * .73
      limit(a,this.width)
    }

    stationMaster(a,t,x,y,h) {
      const hot = a.phase >= 2
      const bk = a.bossKind || 'zero'
      const speedMult = bk==='hummingbird' ? 1.38 : bk==='twins' ? 1.18 : bk==='smasher' && a.phase>=2 ? 1.24 : 1
      if (a.cooldown > 0) {
        if (a.cooldown < .38 && (x>160 || y>60)) this.seek(a,h,t,(hot?210:156)*speedMult,90)
        return
      }
      const pattern = a.pattern++ % 4
      if (bk==='hummingbird') {
        if (pattern===1 || pattern===3) {
          this.rush(a,h,clamp(x+190,320,620),56,hot?.56:.68,this.rift?RIFT.damage.bossRush:14)
        } else {
          this.warn(a,'fan',hot?.64:.78,[ellipse(h.x,h.y,62,38)],this.rift?RIFT.damage.bossFan:9,h)
        }
        return
      }
      if (bk==='blackwall' && (pattern===1 || pattern===2)) {
        const marks=[ellipse(h.x,h.y,95,60), ellipse(clamp(h.x+210,120,this.width-120),h.y-35,90,56), ellipse(clamp(h.x-210,120,this.width-120),h.y+35,90,56)]
        if (hot) marks.push(ellipse(clamp(a.x+a.dir*360,120,this.width-120),h.y,94,64))
        this.warn(a,'mines',hot?.72:.92,marks,this.rift?RIFT.damage.bossMines:14,h)
        return
      }
      if (pattern === 2) {
        const marks = [ellipse(h.x,h.y,93,60)]
        const side = h.x < this.width*.5 ? 1 : -1
        for (const i of [-1,1]) marks.push(ellipse(h.x+i*235,h.y+i*50,92,64))
        if (hot) marks.push(ellipse(h.x+side*440,h.y,92,76))
        if (hot && this.rift && marks.length<RIFT.bossMines2) {
          marks.push(ellipse(clamp(h.x+side*220,120,this.width-120),clamp(h.y-side*75,435,625),90,62))
        }
        this.warn(a,'mines',hot ? .78 : .98,marks,this.rift ? RIFT.damage.bossMines : 15,h)
      } else if (hot && pattern === 0) {
        this.warn(a,'fan',.81,[ellipse(h.x,h.y,67,42)],this.rift ? RIFT.damage.bossFan : 10,h)
      } else if (x > 193 || y > 80 || pattern === 0) {
        if (y > 61) {
          a.pattern--
          this.seek(a,h,t,hot?247:190,135)
        } else {
          this.rush(a,h,clamp(x+136,290,945),hot?78:72,hot ? .72 : .94,this.rift ? RIFT.damage.bossRush : 16)
        }
      } else {
        const slamTime = this.rift ? (hot ? RIFT.warn.bossSlam2 : RIFT.warn.bossSlam1) : (hot ? .69 : .9)
        this.warn(a,'slam',slamTime,[ellipse(a.x+a.dir*96,a.y,169,97)],this.rift ? RIFT.damage.bossSlam : 19,h)
      }
    }

    rush(a,h,distance,width,time,damage) {
      const endX = clamp(a.x+a.dir*distance,62,this.width-62)
      const mid = (endX+a.x)*.5
      this.warn(a,'rush',time,[rect(mid,a.y,Math.abs(endX-a.x)*.5+32,width)],damage,h)
      a.action.endX = endX
    }

    warn(a,type,duration,zones,amount,h) {
      a.action = {type,mode:'warn',elapsed:0,duration,zones,amount,targetId:h.id,aimX:h.x,aimY:h.y}
      a.windup = .001
      this.zones.push(...zones)
    }

    resolve(a,act) {
      a.windup = 0
      a.attack = .001
      const boss = a.kind === 'boss'
      const source = a.kind + ':' + act.type
      if (act.type === 'shot' || act.type === 'fan' || act.type === 'snipe') {
        const angle = Math.atan2(act.aimY-a.y, act.aimX-a.x)
        const offsets = act.type==='fan' ? (boss ? [-.56,-.28,0,.28,.56] : [-.25,0,.25]) : [0]
        const spd = act.type==='snipe' ? 560 : boss ? 436 : 329
        for (const offset of offsets) {
          const vx = Math.cos(angle+offset)*spd
          const vy = Math.sin(angle+offset)*spd
          const p = {x:a.x,y:a.y,vx,vy,amount:act.amount,source,owner:a}
          this.projectiles.push(p)
          this.emit('shot',p,{vx,vy,playerId:act.targetId})
        }
      } else {
        for (const z of act.zones) {
          this.emit('strike',z,{kind:z.kind,rx:z.rx,ry:z.ry,playerId:act.targetId})
          for (const p of this.players) if (p.hero.z<36 && within(p.hero,z)) this.wound(p,act.amount,a.dir,source,a)
          if (act.type === 'molotov') {
            this.fields.push({type:'enemyFire',playerId:'enemy',x:z.x,y:z.y,rx:z.rx*.9,ry:z.ry*.9,life:3.2,maxLife:3.2,tick:.5,power:6})
          }
        }
        if (act.type === 'boom') { a.hp = 0; this.emit('kill',a,{target:a.kind,dir:a.dir}) }
      }
      a.action = {type:act.type,mode:'strike',elapsed:0,duration:boss ? .34 : .23,x:a.x,endX:act.endX}
      a.cooldown = a.dummy==='parry' ? 1.65 : boss ? (a.phase === 2 ? .87 : 1.17) : a.kind === 'drone' ? (this.rift ? RIFT.cooldown.drone : 1.79) : 1.16
    }

    bullets(t) {
      for (let i=this.projectiles.length-1;i>=0;i--) {
        const shot=this.projectiles[i]
        shot.x+=shot.vx*t
        shot.y+=shot.vy*t
        const victim=this.players.find(p=>p.hero.hp>0 && p.hero.z<62 && Math.abs(shot.x-p.hero.x)<28 && Math.abs(shot.y-p.hero.y)<25)
        if (victim) {
          if (this.roguelite && victim.hero.reflectT>0) {
            // Energy Shield reflects projectile back at enemies!
            const target=nearest(victim.hero,this.enemies)
            if (target) {
              this.beam(victim,victim.hero,target,'snipe')
              this.damage(victim,target,shot.amount*3,true,'skill')
              if ((this.rlBuild?.skillRarity||1)>=6) this.applyElement(victim,target,this.rlBuild.weaponFaction,2)
            }
            this.projectiles.splice(i,1)
            continue
          }
          this.wound(victim,shot.amount,Math.sign(shot.vx),shot.source,shot.owner||null)
        }
        else if (shot.x>-18 && shot.x<this.width+18 && shot.y>370 && shot.y<697) continue
        this.projectiles.splice(i,1)
      }
    }

    // ===================== ROGUELITE SYNERGY, STATUS & REACTION ENGINE =====================
    hasCombo(id) { return !!this.rlBuild?.comboIds?.includes(id) }

    applyRogueliteBuild(build) {
      if (!build || !this.players[0]) return
      this.rlBuild = build
      const p = this.players[0], h = p.hero
      const w = weapons.find(x => x.id === build.weaponBase) || p.weapon
      p.weapon = w; h.weapon = w.id; h.heavyMax = moves[w.id].cd
      const skObj = skills.find(s => s.id === build.skillId) || (typeof Roguelite !== 'undefined' ? Roguelite.skillOf(build.skillId) : null)
      if (skObj) {
        p.skill = skObj; h.skill = skObj.id
        const role = roles.find(r => r.id === p.role) || roles[0]
        h.skillMax = skObj.cd * (role.id==='hacker' ? .75 : 1) * (build.cdrScale || 1)
      }
      const role = roles.find(r => r.id === p.role) || roles[0]
      const prevMax = h.maxHp
      h.maxHp = role.hp + (build.hpBonus || 0)
      if (h.maxHp > prevMax) h.hp += (h.maxHp - prevMax)
      h.hp = Math.min(h.maxHp, h.hp)
      h.atkScale = build.atkScale || 1
      h.critBonus = build.critRate || 0
      h.speed = role.speed * (build.speedScale || 1)
      h.dashMax = .58 * role.dashCd * (build.rollCdr || 1)
      h.shieldMax = build.shieldMax || 0
      if (h.shield < h.shieldMax) h.shield = Math.min(h.shieldMax, h.shield + Math.max(0, h.shieldMax - (h.shield || 0)))
    }

    onRogueliteRoll(p, h) {
      const b = this.rlBuild.bonds || {}, m = this.rlBuild.mods || {}
      if (b.shadow >= 2 || m.rollCrit) h.rollCritT = 2.0
      if (m.rollElec) h.rollElecReady = true
      if (this.hasCombo('ironcounter')) h.rollCounterT = 0.65
      if (m.rollFire) {
        this.fields.push({type:'fireZone',playerId:p.id,x:h.x,y:h.y,rx:76,ry:42,life:2.5,maxLife:2.5,tick:.5,power:m.rollFire*(this.rlBuild.atkScale||1)})
      }
      if (b.shadow >= 6 || m.rollClone || m.cloneShoot) {
        this.fields.push({type:'clone',playerId:p.id,x:h.x,y:h.y,rx:135,ry:78,life:3.2,maxLife:3.2,tick:.55,power:Math.round(32*(this.rlBuild.atkScale||1)),shoot:!!m.cloneShoot})
      }
    }

    onRogueliteBasicHit(p, a, power, last, source) {
      const h = p.hero, rl = this.rlBuild, m = rl.mods || {}
      // Weapon Class Trait: Gauntlet builds momentum speed
      if (h.weapon === 'gauntlet') {
        h.momentum = Math.min(10, (h.momentum || 0) + 1)
        h.momentumT = 3.0
        if (h.momentum >= 10 && (rl.weaponId === 'w_gaunt_fire' || this.hasCombo('kof'))) {
          this.area(p, a, 125, 68, Math.round(34 * rl.atkScale), 'barrage', false, 'effect')
          this.applyElement(p, a, 'fire', 1)
          if (this.hasCombo('kof')) this.applyElement(p, a, 'elec', 1)
        }
      }
      if (rl.weaponId === 'w_gaunt_mech') this.shield(p, 2)
      if (h.weapon === 'pistol') {
        h.shotCount = (h.shotCount || 0) + 1
        if (h.shotCount % 6 === 0 && (rl.weaponId === 'w_pistol_luck' || this.hasCombo('sunset'))) {
          const other = nearest(a, this.enemies, e => e !== a)
          if (other) { this.beam(p, a, other, 'pistol'); this.damage(p, other, Math.round(power * 1.4), true, 'effect', true) }
        }
      }
      // Weapon inherent element application
      const procBase = (source === 'finisher' || last) ? 0.9 : 0.42
      const procRate = Math.min(1, procBase * (1 + (rl.procBonus || 0)))
      if (['fire','elec','ice','toxic','bleed'].includes(rl.weaponFaction) && this.random() < procRate) {
        this.applyElement(p, a, rl.weaponFaction, source === 'finisher' ? 2 : 1)
      }
      // Chip elemental procs
      if (m.procFire && this.random() < m.procFire) this.applyElement(p, a, 'fire', 1)
      if (m.lowHpFire && h.hp <= h.maxHp * .4) this.applyElement(p, a, 'fire', 1)
      if ((m.procElec && this.random() < m.procElec) || h.rollElecReady) {
        h.rollElecReady = false
        this.applyElement(p, a, 'elec', 1)
      }
      if (m.procIce) this.applyElement(p, a, 'ice', 1)
      if (m.procToxic) this.applyElement(p, a, 'toxic', 1)
      if (m.procBleed) this.applyElement(p, a, 'bleed', 1)
      // Combo triggers on finisher / weapon strikes
      if (source === 'finisher') {
        if (rl.weaponId === 'w_blade_fire' || this.hasCombo('firewheel')) {
          this.fields.push({type:'fireZone',playerId:p.id,x:h.x,y:h.y,rx:150,ry:84,life:this.hasCombo('firewheel')?2.2:2.0,maxLife:2.2,tick:.45,power:Math.round(24*rl.atkScale)})
        }
        if (rl.weaponId === 'w_hammer_mech') this.shield(p, 8)
        if (rl.weaponId === 'w_hammer_ice' && a.freezeT > 0) this.area(p, a, 195, 110, Math.round(72 * rl.atkScale), 'hack', true, 'effect')
        if (this.hasCombo('mjolnir')) {
          for (let i = 0; i < 4; i++) this.applyElement(p, a, 'elec', 1)
        }
        if (this.hasCombo('flamerail') && h.weapon === 'rifle') {
          this.fields.push({type:'fireZone',playerId:p.id,x:a.x,y:a.y,rx:140,ry:56,life:3,maxLife:3,tick:.5,power:Math.round(26*rl.atkScale)})
        }
        if (this.hasCombo('frostdisc') && h.weapon === 'disc') {
          this.fields.push({type:'iceZone',playerId:p.id,x:a.x,y:a.y,rx:135,ry:72,life:3,maxLife:3,tick:.5,power:Math.round(20*rl.atkScale)})
        }
        if (this.hasCombo('piercecity') && h.weapon === 'spear') {
          this.applyElement(p, a, 'ice', 1); this.applyElement(p, a, 'elec', 1)
        }
      }
    }

    applyElement(p, a, elem, stacks = 1) {
      if (!this.roguelite || !a || a.hp <= 0 || !a.statuses) return
      const rl = this.rlBuild || {}, b = rl.bonds || {}, m = rl.mods || {}
      // Check Elemental Reaction against active orthogonal element!
      if (typeof Roguelite !== 'undefined' && ['fire','elec','ice','toxic'].includes(elem)) {
        for (const other of ['fire','elec','ice','toxic']) {
          if (other !== elem && (a.statuses[other] || 0) > 0) {
            const rx = Roguelite.matchReaction(elem, other)
            if (rx) {
              a.statuses[other] = Math.max(0, a.statuses[other] - 1)
              this.triggerReaction(p, a, rx)
              return
            }
          }
        }
      }
      if (elem === 'elec') {
        a.statuses.elec = Math.min(5, (a.statuses.elec || 0) + stacks)
        const jumps = 1 + (b.elec >= 4 ? 2 : b.elec >= 2 ? 1 : 0) + Math.round(m.elecChain || 0)
        const visited = new Set([a])
        let cur = a
        for (let i = 0; i < jumps; i++) {
          const next = nearest(cur, this.enemies, e => !visited.has(e) && Math.hypot(e.x - cur.x, e.y - cur.y) < 340)
          if (!next) break
          visited.add(next)
          this.beam(p, cur, next, 'chain')
          const eDmg = Math.round(24 * (rl.atkScale || 1) * (m.fireElec && next.statuses?.fire > 0 ? 1 + m.fireElec : 1))
          this.damage(p, next, eDmg, false, 'effect')
          if (b.elec >= 4 && next.kind !== 'boss' && this.random() < .35) this.stun(next, .6)
          cur = next
        }
      } else if (elem === 'fire') {
        a.statuses.fire = Math.min(5, (a.statuses.fire || 0) + stacks)
        if (b.fire >= 4) {
          const near = nearest(a, this.enemies, e => e !== a && Math.hypot(e.x - a.x, e.y - a.y) < 180)
          if (near) near.statuses.fire = Math.min(5, (near.statuses.fire || 0) + 1)
        }
      } else if (elem === 'ice') {
        const bonus = (m.elecIce && (a.statuses.elec > 0 || a.supercondT > 0)) ? 1 : 0
        a.statuses.ice = Math.min(5, (a.statuses.ice || 0) + stacks + bonus)
        if (a.statuses.ice >= 5 && !(a.freezeT > 0)) {
          a.statuses.ice = 0
          a.freezeT = (a.kind === 'boss' ? 1.1 : 2.1) + (b.ice >= 4 ? 1.0 : 0) + (m.freezeDur || 0)
          if (m.freezeShield) this.shield(p, m.freezeShield)
          this.emit('reaction', a, {name:'冰冻!', color:'#7fe7ff'}, p)
        }
      } else if (elem === 'toxic') {
        const cap = 5 + (b.toxic >= 2 ? 3 : 0)
        a.statuses.toxic = Math.min(cap, (a.statuses.toxic || 0) + stacks)
        if (m.toxicHeal) this.heal(p, p, m.toxicHeal)
        if (b.toxic >= 6 && a.statuses.toxic >= cap) {
          a.statuses.toxic = 0
          this.area(p, a, 155, 88, Math.round(68 * (rl.atkScale || 1)), 'heal', true, 'effect')
          this.emit('reaction', a, {name:'满毒爆破!', color:'#9bff3b'}, p)
        }
      } else if (elem === 'bleed') {
        a.statuses.bleed = Math.min(6, (a.statuses.bleed || 0) + stacks)
        if (b.bleed >= 6 && a.statuses.bleed >= 6) {
          a.statuses.bleed = 0
          const rup = Math.min(360, Math.round(a.maxHp * .10))
          this.damage(p, a, rup, true, 'effect')
          this.emit('reaction', a, {name:'撕裂重创!', color:'#e0243f'}, p)
        }
      }
    }

    triggerReaction(p, a, rx) {
      const rl = this.rlBuild || {}, scale = rl.atkScale || 1
      this.emit('reaction', a, {name:rx.name + '!', color:rx.color}, p)
      if (rx.id === 'steam') {
        this.area(p, a, 165, 92, Math.round(64 * scale), 'barrage', true, 'effect')
      } else if (rx.id === 'overload') {
        const mult = rl.mods?.fireElec ? 1 + rl.mods.fireElec : 1
        this.area(p, a, 175, 96, Math.round(74 * scale * mult), 'barrage', true, 'effect')
        if (a.kind !== 'boss') a.recoil = (p.hero.dir || 1) * 460
      } else if (rx.id === 'supercond') {
        a.supercondT = 5.0
        this.ring(p, ellipse(a.x, a.y, 130, 72), 'hack')
      } else if (rx.id === 'toxburst') {
        this.fields.push({type:'poisonZone',playerId:p.id,x:a.x,y:a.y,rx:135,ry:76,life:4,maxLife:4,tick:.55,power:Math.round(24*scale)})
        this.area(p, a, 145, 82, Math.round(56 * scale), 'heal', true, 'effect')
      } else if (rx.id === 'brittle') {
        a.brittleT = 6.0
        this.ring(p, ellipse(a.x, a.y, 110, 62), 'hack')
      } else if (rx.id === 'paralyze') {
        this.stun(a, a.kind === 'boss' ? .7 : 1.5)
        this.ring(p, ellipse(a.x, a.y, 115, 66), 'overload')
      }
    }

    tickStatuses(a, t) {
      const p = this.players[0]
      if (!p || !this.rlBuild) return
      const b = this.rlBuild.bonds || {}, m = this.rlBuild.mods || {}, scale = this.rlBuild.atkScale || 1
      if ((a.statusTick -= t) > 0) return
      a.statusTick = .75
      if (a.statuses.fire > 0) {
        const fd = Math.round((8 + a.statuses.fire * 5) * scale * (1 + (b.fire >= 2 ? .3 : 0) + (m.fireDmg || 0)))
        this.damage(p, a, fd, false, 'effect')
        a.statuses.fire = Math.max(0, a.statuses.fire - .5)
      }
      if (a.statuses.bleed > 0 && a.hp > 0) {
        const moved = Math.abs(a.x - (a.lastX ?? a.x)) > 12
        a.lastX = a.x
        let bd = Math.round((6 + a.statuses.bleed * 4) * scale * (moved ? 1.45 : 1) * (1 + (b.bleed >= 2 ? .3 : 0) + (m.toxicBleed && a.statuses.toxic > 0 ? m.toxicBleed : 0)))
        if (b.bleed >= 4 && this.random() < .25) bd = Math.round(bd * 1.6)
        this.damage(p, a, bd, false, 'effect')
        a.statuses.bleed = Math.max(0, a.statuses.bleed - .4)
      }
      if (a.freezeT > 0 && m.iceToxic && a.hp > 0) {
        this.applyElement(p, a, 'toxic', 1)
      }
    }

    onRogueliteKill(p, a) {
      const rl = this.rlBuild || {}, b = rl.bonds || {}, m = rl.mods || {}
      if (b.fire >= 6 && a.statuses?.fire > 0) {
        this.area(p, a, 165, 92, Math.round(70 * (rl.atkScale || 1)), 'barrage', true, 'effect')
      }
      if ((b.toxic >= 4 || m.toxicSpread) && a.statuses?.toxic > 0) {
        for (const e of this.enemies) if (e !== a && e.hp > 0 && Math.hypot(e.x - a.x, e.y - a.y) < 220) {
          e.statuses.toxic = Math.min(8, (e.statuses.toxic || 0) + Math.ceil(a.statuses.toxic))
        }
      }
      if (m.bleedKillHp && a.statuses?.bleed > 0) this.heal(p, p, m.bleedKillHp)
      if (p.hero.bloodPactT > 0 && (rl.skillRarity || 1) >= 6) p.hero.bloodPactT = 5
    }
  }

  function widthOr(w) { return w || 50 }

  globalThis.Battle=Battle
})()
