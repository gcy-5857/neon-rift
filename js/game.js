(()=>{
  'use strict'
  const $ = sel=>document.querySelector(sel)
  const screen = $('#screen'), world = $('#world'), utilities = $('#utilities')
  const storeKey = 'neon-rift:chapter1:v1'
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
  const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0
  const rooms = {gate:'七号站台',lab:'紧急维修间',rail:'货运轨道',core:'记忆库'}
  const {chips,weapons} = Battle
  const chip = id=>chips.find(c=>c.id===id)
  const weapon = id=>weapons.find(w=>w.id===id)
  const {find,sets,tag,cards,badges}=Loadout
  const sample = list=>list[Math.floor(Math.random()*list.length)]
  const clock = seconds=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>('0'+n).slice(-2)).join(':')
  const defaults = {runs:0,wins:0,record:0,fastest:0,seen:[],endings:[],routes:[],save:null,
    riftWins:0,riftFastest:0,riftLeastDeaths:null,useAliasNames:false,
    music:40,fx:75,muted:false,shake:motion,rain:motion,damage:true}
  let db = {...defaults}, local = true, toastTimer
  try { db = {...defaults, ...JSON.parse(localStorage.getItem(storeKey))} }
  catch { local=false }
  function notice(msg) {
    $('#notice').textContent=msg
    clearTimeout(toastTimer)
    toastTimer=setTimeout(()=>$('#notice').textContent='',2300)
  }
  function persist(){
    try {localStorage.setItem(storeKey,JSON.stringify(db))}
    catch {if(local) notice('存档不可写，进度仅在本次打开期间保留'); local=false}
  }
  function addOnce(list,val){ if(!list.includes(val)) list.push(val) }
  let run=db.save, page='', previous='home', battle, arena, cursor=0, choices=[], finished=0
  let duo, camp, rpgUI, draft=Loadout.preset('ronin'), editing, tab='role', contract='story'
  let weaponPool=null, weaponRerolls=0
  let mapExpanded=false, entryGrace=0, doorHold=0, clearDelay=0, battleSync=null, slowMo=0
  const maxHp = b => Battle.maxHpFor(b?.role)
  const currentNode = () => run?.map?.rooms?.[run.map.current] || null
  const roomLabel = r => r?.map?.rooms?.[r.map.current]?.name || rooms[r?.room] || '七号站台'
  if(run){
    run.role??='ronin'
    const role=find('role',run.role)
    run.skill=role.skills.includes(run.skill)?run.skill:role.skill
    run.maxHp=role.hp
    run.hp=Math.min(run.hp??role.hp,role.hp)
    run.fortune??='base'
    run.difficulty??=run.contract==='rift'?'rift':'normal'
  }
  let last=performance.now()
  const held=new Set(), taps=new Set()
  let joyX=0, joyY=0, stickID=null
  const music = new Audio('assets/audio/night.mp3')
  music.loop=true
  let hasGesture=false
  const sounds={}, played={}
  for(const name of ['slash','dash','hit','pulse','select']){
    const clip=new Audio('assets/audio/'+name+'.mp3')
    sounds[name]=[clip,clip.cloneNode(),clip.cloneNode()]
  }
  function mix(){
    music.volume=db.music*.006*(page==='pause' ? .52 : 1)
    if(!db.music||db.muted||document.hidden) music.pause()
    else if(hasGesture&&music.paused) music.play().catch(()=>{})
  }
  function playTone(base,vol=1,rate=1){
    const pool=sounds[base]
    if(!pool) return
    const a=pool.find(item=>item.paused)||pool[0]
    a.volume=Math.max(0,Math.min(1,db.fx*.01*vol))
    try{a.playbackRate=rate}catch{}
    a.currentTime=0
    a.play().catch(()=>{})
  }
  function sfx(name,opts={}){
    if(!hasGesture||db.muted||!db.fx||document.hidden) return
    const now=performance.now()
    if(now-(played[name]||0)<45) return
    played[name]=now
    switch(name){
      case 'parry': playTone('select',.95,1.55); playTone('pulse',.8,1.35); return
      case 'block': playTone('hit',.65,.72); playTone('select',.5,.95); return
      case 'break': playTone('pulse',.95,1.25); playTone('hit',.85,.85); return
      case 'execute': playTone('slash',1,.78); playTone('pulse',1,.92); playTone('hit',1,.72); return
      case 'finisher': playTone('slash',.95,.86); playTone('pulse',.62,1.15); return
      default: playTone(name,name==='select'?.6:1,opts.rate||1)
    }
  }
  function gesture(){if(!hasGesture){hasGesture=true;mix()}}
  window.addEventListener('pointerdown',gesture)
  document.body.classList.toggle('touch',touch)
  function util(action,label,shape){
    return `<button class="utility" title="${label}" aria-label="${label}" data-action="${action}">${icon(shape)}</button>`
  }
  const titleDrops=Array.from({length:76},()=>[Math.random(),Math.random(),.55+Math.random()*1.1])
  let titleCanvas=null, titleCtx=null
  function drawTitleRain(t){
    if(!titleCtx) return
    titleCtx.clearRect(0,0,1280,720)
    if(!motion||!db.rain) return
    titleCtx.strokeStyle='rgba(225,232,240,.13)'
    titleCtx.lineWidth=1
    titleCtx.beginPath()
    for(const [x,y,z] of titleDrops){
      const p=(y+t*(.55+z*.35))%1
      const X=((x-p*.11)+1)%1*1280, Y=p*720
      titleCtx.moveTo(X,Y)
      titleCtx.lineTo(X-3*z,Y+24*z)
    }
    titleCtx.stroke()
  }
  function toolsUI(){
    const fs=!!document.fullscreenElement
    const toggleFS=document.fullscreenEnabled?util('full',fs?'退出全屏':'全屏',fs?'exit':'full'):''
    utilities.innerHTML=page==='practice'?util('retry-practice','重置训练','reload')+util('back','返回街机','close')
      :page==='coop'?util('match-menu','对局菜单','pause')
      :page==='rpg-world'?util('rpg:bag:loadout','背包与装备 (B)','folder')+util('rpg:metro','大地图与地铁 (M)','signal')+util('rpg-swap','切换武器 (X)','sword')+util('home','返回酒吧','close')
      :page==='battle'?util('pause','暂停','pause')
      :page==='title'?util('mute',db.muted?'开启声音':'静音',db.muted?'mute':'sound')+toggleFS
      :page==='home'?util('settings','系统设置','gear')+util('mute',db.muted?'开启声音':'静音',db.muted?'mute':'sound')+toggleFS:''
  }
  document.addEventListener('fullscreenchange',toolsUI)
  function choose(i){
    if(!choices.length) return
    choices[cursor]?.classList.remove('active')
    cursor=(i+choices.length)%choices.length
    choices[cursor].classList.add('active')
  }
  function resetInput(){
    held.clear();taps.clear();joyX=joyY=0;stickID=null
    $('#stick i').style.transform=''
    document.querySelectorAll('[data-touch]').forEach(el=>el.classList.remove('pressed'))
  }
  function show(id,markup='',focus=0){
    resetInput()
    page=id
    $('#notice').textContent=''
    document.body.dataset.page=id
    const inWorld=['practice','coop','match-menu','match-choices','match-result','pause','battle','rpg-world','abandon','loot','route','judgment','result'].includes(id)||
      (['settings','guide'].includes(id)&&previous==='pause')
    world.hidden=!inWorld
    $('#cover').hidden=inWorld
    $('#touch').hidden=page!=='practice'&&page!=='battle'&&page!=='rpg-world'&&(page!=='coop'||duo.local)
    const flaskBtn=$('[data-touch=flask]')
    if(flaskBtn){
      flaskBtn.hidden=!((page==='battle'&&run?.contract==='rift')||page==='rpg-world')
      if(page==='rpg-world'&&rpgUI){
        const p=rpgUI.profile, qid=p.quickItem||'stim'
        flaskBtn.textContent=qid==='stim'?`针剂 ${p.stims}`:`${RPG.findItem(qid).name.slice(0,2)} ${p.items[qid]||0}`
      }
    }
    const useBtn=$('[data-touch=use]')
    if(useBtn)useBtn.hidden=true
    const heavyBtn=$('[data-touch=heavy]')
    if(heavyBtn)heavyBtn.hidden=page!=='coop'
    const dashBtn=$('[data-touch=dash]')
    if(dashBtn)dashBtn.textContent=page==='coop'?'闪避':'闪防'
    document.body.classList.toggle('modern-touch',page==='battle'||page==='practice'||page==='rpg-world')
    if(page!=='battle'&&page!=='practice'&&page!=='rpg-world')slowMo=0
    if(page==='battle'||page==='coop'||page==='practice'||page==='rpg-world')$('[data-touch=skill]').textContent='技能'
    const mm=$('#minimap')
    const showMap=page==='battle'&&!!run?.map
    if(mm){
      mm.hidden=!showMap
      if(!showMap){mapExpanded=false;mm.classList.remove('expanded')}
      else renderMinimap()
    }
    screen.innerHTML=markup
    choices=[...screen.querySelectorAll('[data-nav]:not(:disabled)')]
    cursor=0
    choose(focus)
    toolsUI(); mix()
    last=performance.now()
  }
  function title(){
    previous='title'
    arena=battle=null
    run=db.save
    const saved=db.save
    const storyProg=Story.ensureStory(db)
    const items=saved?[
      ['start','继续行动','自动存档 · '+roomLabel(saved),true],
      ['rpg:timeline','故事主线',`下一站，有人 · 已完成 ${storyProg.completed.length}/22 章`,false],
      ['rpg:world:ember_plaza','自由探索大地图','7 大城区 · 商店强化 · 休闲玩法',false],
      ['enter-camp','进入余烬酒吧','挑战委托 · 工坊 · 街机',false],
      ['duo','双人行动','同屏双人 / 局域网联机',false],
      ['archive','行动档案',`通关 ${db.wins} · 欧元 ${RPG.ensureProfile(db).eddies}`,false]
    ]:[
      ['rpg:timeline','故事主线',`下一站，有人 · 22 章 / 5 结局`,true],
      ['rpg:world:ember_plaza','自由探索大地图','7 大城区 · 商店强化 · 赌场夜钓',false],
      ['enter-camp','进入余烬酒吧','挑战委托 · 训练街机 · 调酒台',false],
      ['duo','双人行动','同屏双人 / 局域网联机',false],
      ['archive','行动档案',`通关 ${db.wins} · 欧元 ${RPG.ensureProfile(db).eddies}`,false],
      ['settings','系统设置','音效 · 画面 · 联动名称',false]
    ]
    show('title',`<div class="title-screen">
      <div class="title-art" aria-hidden="true"></div>
      <canvas id="title-rain" width="1280" height="720" aria-hidden="true"></canvas>
      <header class="title-top">
        <span class="title-meta">LINE 07<i></i>LAST TRAIN<i></i>23:57</span>
        <span class="title-ver">${db.riftWins?'<em class="rift-stamp">断层行者</em>':''}v0.3</span>
      </header>
      <div class="title-body">
        <div class="title-tag"><span>CHAPTER 01</span><b>末班车</b></div>
        <h1 class="title-mark">
          <img src="assets/logotype.svg" alt="霓虹断层" draggable="false">
          <small>NEON RIFT</small>
        </h1>
        <p class="title-epigraph">七号站将在午夜断电。四十七名乘客的回声，仍在轨道尽头。</p>
        <nav class="title-nav" aria-label="主菜单">${items.map(([action,label,sub,primary],i)=>`
          <button data-nav data-action="${action}" class="title-item${primary?' is-primary':''}">
            <span class="t-idx">0${i+1}</span>
            <span class="t-label">${label}</span>
            <span class="t-sub">${sub}</span>
            <span class="t-arrow" aria-hidden="true">→</span>
          </button>`).join('')}
        </nav>
      </div>
      <footer class="title-foot">
        <span>${touch?'轻触选项进入':'↑ ↓ 选择　·　ENTER 确认'}</span>
        <span>EMBER DISTRICT // 07</span>
      </footer>
    </div>`,0)
    titleCanvas=$('#title-rain')
    titleCtx=titleCanvas?.getContext('2d')||null
    drawTitleRain(performance.now()*.001)
  }
  function home(){
    previous='home'
    arena=battle=null
    run=db.save
    titleCanvas=titleCtx=null
    if(rpgUI){rpgUI.mode=null;rpgUI.chapter=null;rpgUI.fishActive=false}
    camp.home()
  }
  function practice(){
    const build={...camp.build,room:'practice',chips:[],hp:maxHp(camp.build)}
    arena=new Arena($('#field'),build,db,sfx,touch)
    battle=new Battle({...build,onEvent:e=>{
      arena.event(e)
      if(e.type==='parry')slowMo=Math.max(slowMo,.24)
      else if(e.type==='execute')slowMo=Math.max(slowMo,.32)
      else if(e.type==='echo')slowMo=Math.max(slowMo,.2)
    }})
    finished=0; slowMo=0
    show('practice')
    arena.render(battle,0)
  }
  function weaponDraft(fresh=true){
    if(fresh||!weaponPool){
      weaponPool=Loadout.drawWeapons()
      weaponRerolls=1
    }
    const rangeTag=r=>r<=160?'近战':r<=360?'中距':'远距'
    const cardsMarkup=weaponPool.map((id,i)=>{
      const w=weapon(id), move=Battle.moves[id]
      const mastered=db.mastered?.includes(id)
      return `<button data-nav data-action="pick-weapon:${id}" class="option weapon-card">
        <div class="w-head"><span class="index">0${i+1}　/　${rangeTag(w.range)}</span>${mastered?'<em class="w-badge">已精通</em>':''}</div>
        <canvas width="290" height="156" data-gun="${id}"></canvas>
        <strong>${w.name}${icon('go')}</strong>
        <span class="w-desc">${w.desc}</span>
        <div class="w-specs">
          <div><small>三连伤害</small><b>${w.damage.join(' / ')}</b></div>
          <div><small>三连终结技</small><b>${move.name} · ${move.hits>1?move.hits+' 段':'高破韧'}</b></div>
        </div>
      </button>`
    }).join('')
    panel('weapon-draft','ARMORY ISSUE　/　'+Camp.contracts[contract].name,'开局武器配发',`
      <p class="story">从本次随机配发的三件武器中择一携带，随后选择出战职业与主动技能。</p>
      <div class="grid weapon-draft-grid">${cardsMarkup}</div>
      <div class="footer">
        <small>${weaponRerolls?'可免费换一批（配发 3 件全新武器）':'已更换批次，请从当前三件中选择'}</small>
        <div class="draft-actions">${weaponRerolls?btn('reroll-weapons','换一批 × '+weaponRerolls,'reload'):''}${btn('back','返回委托','back')}</div>
      </div>`,true,0)
    Loadout.paint(camp.build)
  }
  function quest(id){
    if(db.save)return resume()
    contract=Camp.contracts[id]?id:'story'
    if(contract==='wild'){
      weaponPool=null; weaponRerolls=0
      return editor(camp.build)
    }
    weaponDraft(!weaponPool)
  }
  function btn(id,label,ic='',cls=''){
    return `<button class="btn ${cls}" data-nav data-action="${id}">${ic?icon(ic):''}${label}</button>`
  }
  function panel(id,tag,title,body,back=true,focus=0){
    show(id,`<div class="veil"><section class="panel ${id}" aria-label="${title}">
      <div class="panel-head"><div><div class="eyebrow">${tag}</div><h2>${title}</h2></div>
      ${back?`<button data-action="back" class="close" aria-label="返回" title="返回 (Esc)">${icon('close')}</button>`:''}</div>
      ${body}</section></div>`,focus)
  }
  const briefing = `<p class="lead">23:57　穹顶公司发来加急委托。</p><p class="story">“柒，七号站将在午夜断电。进记忆库，拿回末班车的记忆匣。”</p>
    <p class="story">三年前，那趟车上的 47 名乘客同时失踪。今晚，妹妹的车票又刷了一次。</p>`

  function editor(build,context=null){
    const r=find('role',build.role)
    draft={role:r.id,weapon:build.weapon,skill:r.skills.includes(build.skill)?build.skill:r.skill}
    editing=context
    mission('role',true)
  }
  function mission(section='role',first=false){
    tab=section
    const pool=editing?null:weaponPool
    const items=tab==='weapon'&&pool?pool:tab==='skill'?Battle.roleSkills(draft.role).map(s=>s.id):Battle[tab+'s'].map(i=>i.id)
    const index=Math.max(0,items.indexOf(draft[tab]))
    const stamp=editing?.title||'单人冒险　/　'+Camp.contracts[contract].name+(contract==='wild'?'　·　出发时随机换武器和技能':pool?'　·　已锁定本局配发武器':'')
    panel('mission',stamp,editing?.title.includes('工坊')?'更改常用配装':'选择出战配置', Loadout.layout(draft,tab,editing,pool),true,first?3+items.length+1:3+index)
    Loadout.paint(draft)
  }
  function changeBuild(id,val){
    if(id==='tab')return mission(val)
    const pool=editing?null:weaponPool
    if(id==='role'){
      const next=Loadout.preset(val)
      draft=pool?{...next,weapon:draft.weapon}:next
    }else if(id==='shuffle'){
      const next=Loadout.random()
      draft=pool?{...next,weapon:pool[Math.floor(Math.random()*pool.length)]}:next
      tab='role'
    }else draft[id]=val
    mission(tab)
  }
  function newRun(){
    db.loadout={...draft}
    db.runs++
    weaponPool=null; weaponRerolls=0
    const difficulty=contract==='rift'?'rift':'normal'
    const seed=Math.floor(Math.random()*4294967296)
    const map=StationMap.generate(seed,difficulty)
    run=Loot.start({...draft,contract,difficulty,room:map.rooms[map.current].bg,map,kills:0,echoes:0,time:0,combo:0,route:'',seed})
    camp.supply(run,contract)
    if(db.wins)install(sample(chips.filter(c=>['common','rare'].includes(c.tier)&&!run.chips.includes(c.id))).id)
    run.chips.forEach(id=>addOnce(db.seen,id))
    checkpoint('fortune')
    fortune()
  }
  function fortune(){
    const f=Loot.fortunes[run.fortune]
    const tarot=Story.TAROT[run.fortune]||Story.TAROT.base
    const r=find('role',run.role)
    const isRift=run.contract==='rift'
    panel('fortune','CHAPTER 01　/　'+Camp.contracts[run.contract||'story'].name,'米斯蒂塔罗占卜 · 开局运势',`
      <div class="brief">${briefing.replace('柒，','信使，')}</div>
      <div class="reveal grade ${f.tier}">
        <span>${icon(run.fortune==='jackpot'?'trophy':'dice')}<strong>${tarot.card} · ${f.name}</strong></span>
        <b>出现概率 ${f.chance}%　·　${f.desc}</b>
      </div>
      <p class="story">${Story.text(tarot.note,!!db.useAliasNames)}</p>
      <div class="drops">${run.chips.map(id=>`<article>${tag(id)}<small>${chip(id).desc}</small></article>`).join('')}</div>
      ${sets(run.chips)}
      ${isRift?'<p class="tip rift-tip">断层规则：敌人伤害剧增且普攻无法打断，通关不自动回血，部分传说与回复芯片已收紧；进入记忆库前自动激活检查点。</p>':''}
      <p class="supply-line">生命 ${run.hp} / ${maxHp(run)}${isRift?`　·　修复剂 ${run.flasks} / ${run.maxFlasks}（Q）`:''}　·　重抽 ${run.roll} 次${run.drink?'　·　'+Camp.drinks[run.drink].name+' 生效':''}　·　终结技「${Battle.moves[run.weapon].name}」</p>
      <div class="footer"><small>${r.alias}　/　${weapon(run.weapon).name}　/　${find('skill',run.skill).name}<br>${db.wins?'含首次通关奖励　·　额外芯片 ×1':'进入记忆库前打出 12 连击，可额外重抽一次'}</small>
      ${btn('deploy','进入七号站台','go','primary')}</div>
      <p class="mini">${touch?'摇杆移动　·　右侧四键攻击、跳跃、闪防、技能'+(isRift?'和修复':'')+'　·　小地图可传送':'WASD 移动　J 攻击/处决　K 跳跃　L/空格 闪避/防御　I 技能'+(isRift?'　Q 修复剂':'')+'　E 交互　M 小地图'}</p>`)
  }
  function stats(rows){
    return `<div class="stats">${rows.map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>`
  }
  const endings={
    air:['那一站有人','你按下广播键。整座城听见有人逐个念出 47 个名字。第 47 个名字后，妹妹接过了话筒。“姐，别上末班车。我们还在下一站。”'],
    corp:['签收人是柒','穹顶签收了记忆匣。凌晨，信使账户里多了一张三年前的电子回执。收件人是你，寄件人是妹妹。包裹只写着两个字——“快逃”。']
  }
  function archive(){
    panel('archive','LOCAL RECORDS　/　07','行动档案',`
      ${stats([['出发',db.runs],['通关',db.wins],['最高连击',db.record],['最快战斗',db.fastest?clock(db.fastest):'--:--']])}
      ${db.duos?`<p class="mini">双人行动　${db.duos} 局　/　个人最高贡献　${db.bestScore} 分</p>`:''}
      <div class="line"><h3>断层记录</h3><small>${db.riftWins?'已解锁酒吧称号「断层行者」':'通关断层委托解锁徽章与称号'}</small></div>
      <div class="rift-record">
        ${stats([['断层通关',db.riftWins||0],['最快通关',db.riftFastest?clock(db.riftFastest):'--:--'],['最少倒地',db.riftLeastDeaths!=null?db.riftLeastDeaths+' 次':'--'],['专属徽章',db.riftWins?'断层行者':'未解锁']])}
        <div class="badges"><span class="${db.riftWins?'earned rift-badge':''}">${icon(db.riftWins?'skull':'lock')}断层行者</span></div>
      </div>
      <div class="line"><h3>训练徽章</h3><small>已掌握　${db.mastered.length} / 8</small></div>
      <div class="badges">${weapons.map(w=>`<span class="${db.mastered.includes(w.id)?'earned':''}">${icon(db.mastered.includes(w.id)?'trophy':'lock')}${w.name}</span>`).join('')}</div>
      <div class="line"><h3>记忆碎片</h3><small>结局　${db.endings.length} / 2</small></div>
      <div class="files">${['air','corp'].map((id,i)=>`<article>${db.endings.includes(id)?
        `<b>${icon('signal')}${endings[id][0]}</b><p>${endings[id][1]}</p>`:
        `<b>${icon('lock')}未解密　/　0${i+1}</b><p>${['接通站台广播','完成公司的委托'][i]}后解锁</p>`}</article>`).join('')}</div>
      <div class="line"><h3>第 48 节车厢 · 主线五结局</h3><small>已解锁　${Story.ensureStory(db).endings.length} / 5　·　夜隼清单 ${Story.ensureStory(db).bucket.length} / 18</small></div>
      <div class="files">${Object.values(Story.ENDINGS).map(end=>{
        const ok=Story.ensureStory(db).endings.includes(end.id)
        return `<article>${ok?`<b>${icon('signal')}${Story.text(end.name,!!db.useAliasNames)}</b><p>${Story.text(end.summary,!!db.useAliasNames)}</p>`
          :`<b>${icon('lock')}未解锁结局 · ${end.id}</b><p>${Story.text(end.tag,!!db.useAliasNames)}</p>`}</article>`
      }).join('')}</div>
      <div class="line"><h3>芯片图鉴</h3><small>已装载　${db.seen.length} / ${chips.length}</small></div>
      <div class="catalog">${chips.map(c=>`<div class="grade ${c.tier} ${db.seen.includes(c.id)?'known':''}">${icon(c.id)}<span>${c.name}<small>${c.desc}</small></span></div>`).join('')}</div>
      <div class="line"><h3>联动套装</h3><small>同一人持有两枚时激活</small></div>
      <div class="set-catalog">${Battle.sets.map(set=>`<article><b>${set.name}</b>　${set.ids.map(id=>chip(id).name).join(' ＋ ')}<small>${set.desc}</small></article>`).join('')}</div>
      <div class="footer">${btn('back',previous==='title'?'返回标题':'回到酒吧','back')}</div>`)
  }
  function guide(){
    panel('guide','FIELD MANUAL　/　07','操作指南',`
      <div class="keys">${[
        ['W A S D','移动','也可用方向键。上下走位，和敌人对齐再出招。'],
        ['J','攻击','连按打出三连，第三击自动释放武器终结技；靠近破韧敌人按 J 触发处决并回血。'],
        ['K','跳跃','腾空越过地面攻击或飞弹。空中按 J 空袭，空中按 S + J 震地坠击。'],
        ['L / 空格','闪防','推方向按为闪避（精准闪避留残影）；原地按住防御减伤 70%，受击瞬间按下触发弹反！'],
        ['I','技能','释放该角色的专属主动技能，冷却结束后可再次使用。'],
        ['Q','修复剂','断层模式专用。消耗 1 瓶恢复 45 生命，饮用 0.9 秒内无法移动且受击中断。'],
        ['E','交互','走近补给箱、维修舱或上下通道门时按 E 使用；左右发光通道走进自动切换。'],
        ['M','小地图','展开或收起站区探索图，清空当前房间后点击已探索房间快速传送。'],
        ['Esc','菜单','单人和同屏暂停，联机查看比分。训练场按 R 重置，Esc 退出。']
      ].map(([k,title,desc])=>`<div><kbd>${k}</kbd><b>${title}</b><span>${desc}</span></div>`).join('')}</div>
      <p class="tip"><b class="cyan">节奏与破韧</b>　杂兵连吃 2 刀后会进入短暂霸体反击——砍二走一，善用弹反或终结技打空敌方黄色韧性条，靠近按 J 处决！</p>
      <p class="mini">双人合作沿用经典五键　1P：WASD + F G H R T　　2P：方向键 + J K L U I</p>
      <details class="move-list" open><summary>八种武器三连终结技</summary>${weapons.map(w=>`<p><b>${w.name} · ${Battle.moves[w.id].name}</b>${Battle.moves[w.id].desc}</p>`).join('')}</details>
      ${touch?'<p class="mini">触屏右侧四键：推摇杆点「闪防」闪避，原地按住防御、受击瞬间触发弹反。</p>':''}
      <div class="footer">${btn('back','返回','back')}</div>`)
  }
  function settings(focus=0){
    const labels={music:'背景音乐',fx:'动作音效',muted:'全局静音',shake:'战斗震动',rain:'雨幕特效',damage:'伤害数字',useAliasNames:'联动改用原创替换名（关闭为2077原名）'}
    panel('settings','SYSTEM CONFIG　/　07','系统设置',
      `<div class="setting-list">${Object.entries(labels).map(([key,label])=>`<div><b>${label}</b>${
        typeof db[key]==='boolean'?
        `<button class="switch" role="switch" aria-checked="${db[key]}" data-nav data-action="toggle:${key}">${db[key]?'开启':'关闭'}<i></i></button>`:
        `<input type="range" data-nav aria-label="${label}" data-range="${key}" value="${db[key]}" min="0" max="100" step="5"><output>${db[key]}%</output>`}</div>`).join('')}</div>
      <div class="footer"><small>${local?'设置与房间进度自动保存在本机':'浏览器存储不可用，仅本次打开有效'}</small>${btn('back','返回','back')}</div>`,true,focus)
  }


  // A checkpoint contains room entry state, never an unfinished combat simulation.
  function checkpoint(stage){
    run.stage=stage
    db.save=run
    persist()
  }
  function install(id){
    addOnce(run.chips,id)
    addOnce(db.seen,id)
  }
  function syncBattleToRun(){
    if(!battle||!run||!battleSync) return
    const dt=Math.max(0,battle.time-battleSync.time)
    const dk=Math.max(0,battle.kills-battleSync.kills)
    const de=Math.max(0,battle.echoes-battleSync.echoes)
    run.time+=dt; battleSync.time=battle.time
    run.kills+=dk; battleSync.kills=battle.kills
    run.echoes=(run.echoes||0)+de; battleSync.echoes=battle.echoes
    run.hp=battle.hero.hp
    if(run.contract==='rift'){
      run.flasks=battle.hero.flasks
      run.revived=battle.players[0].revived
    }
    const attemptTaken=battle.players[0].taken||{}
    run.taken=run.taken||{}
    if(run.contract==='rift'&&run.room==='core'){
      run.attemptTaken={...attemptTaken}
    }else{
      for(const [k,v] of Object.entries(attemptTaken)){
        const prev=battleSync.taken[k]||0
        const diff=Math.max(0,v-prev)
        if(diff) run.taken[k]=(run.taken[k]||0)+diff
        battleSync.taken[k]=v
      }
      run.attemptTaken=run.taken
    }
    run.killedBy=battle.players[0].killedBy||null
    if(run.room!=='core'&&run.combo<12&&battle.bestCombo>=12) run.roll++
    run.combo=Math.max(run.combo,battle.bestCombo)
    db.record=Math.max(db.record,run.combo)
  }
  function renderMinimap(){
    const mm=$('#minimap')
    if(!mm||!run?.map||page!=='battle'){
      if(mm) mm.hidden=true
      return
    }
    mm.hidden=false
    mm.classList.toggle('expanded',mapExpanded)
    const map=run.map
    const allRooms=Object.values(map.rooms)
    const visibleIds=new Set()
    for(const r of allRooms){
      if(r.visited){
        visibleIds.add(r.id)
        for(const tid of Object.values(r.exits||{})) visibleIds.add(tid)
      }
    }
    const visible=allRooms.filter(r=>visibleIds.has(r.id))
    let minX=Infinity, maxX=-Infinity, minY=Infinity, maxY=-Infinity
    for(const r of visible){
      minX=Math.min(minX,r.gx); maxX=Math.max(maxX,r.gx)
      minY=Math.min(minY,r.gy); maxY=Math.max(maxY,r.gy)
    }
    const cellW=mapExpanded?96:34, cellH=mapExpanded?48:26
    const gapX=mapExpanded?24:12, gapY=mapExpanded?20:10
    const stepX=cellW+gapX, stepY=cellH+gapY
    const w=(maxX-minX)*stepX+cellW, h=(maxY-minY)*stepY+cellH
    const posOf=r=>[(r.gx-minX)*stepX,(r.gy-minY)*stepY]
    const links=[]
    const seen=new Set()
    for(const a of visible){
      for(const tid of Object.values(a.exits||{})){
        if(!visibleIds.has(tid)) continue
        const key=a.id<tid?`${a.id}-${tid}`:`${tid}-${a.id}`
        if(seen.has(key)) continue
        seen.add(key)
        const b=map.rooms[tid]
        const [ax,ay]=posOf(a), [bx,by]=posOf(b)
        if(a.gy===b.gy){
          const lx=Math.min(ax,bx)+cellW, ly=ay+Math.round(cellH/2)-1
          links.push(`<div class="mm-link" style="left:${lx}px;top:${ly}px;width:${gapX}px;height:2px"></div>`)
        }else if(a.gx===b.gx){
          const lx=ax+Math.round(cellW/2)-1, ly=Math.min(ay,by)+cellH
          links.push(`<div class="mm-link" style="left:${lx}px;top:${ly}px;width:2px;height:${gapY}px"></div>`)
        }
      }
    }
    const canTravel=!battle?.enemies?.length&&clearDelay<=0
    const nodes=visible.map(r=>{
      const [x,y]=posOf(r)
      const isCur=r.id===map.current
      const cls=['mm-node',
        isCur?'current':'',
        !r.visited?'unvisited':r.cleared?'cleared':'',
        r.visited&&!isCur&&canTravel?'travelable':''
      ].filter(Boolean).join(' ')
      const actAttr=r.visited&&!isCur?`data-action="travel:${r.id}"`:'disabled'
      const tip=`${r.name} · ${r.badge}${isCur?' (当前位置)':r.visited?(canTravel?' (点击快速传送)':' (清场后可传送)'):' (未探索)'}`
      const inner=mapExpanded
        ? `<span>${r.name}</span><small style="color:${isCur?'#090a0e':r.tone}">${r.badge}${r.visited&&r.looted&&['supply','repair'].includes(r.kind)?'·已领':''}</small>`
        : `${r.badge.slice(0,2)}<i style="background:${r.tone}"></i>`
      return `<button type="button" class="${cls}" ${actAttr} data-room-id="${r.id}" data-room-kind="${r.kind}" title="${tip}" style="left:${x}px;top:${y}px;width:${cellW}px;height:${cellH}px">${inner}</button>`
    }).join('')
    const prog=StationMap.progress(map)
    mm.innerHTML=`
      <div class="mm-head">
        <small>站区图 ${prog.visited}/${prog.total}</small>
        <button type="button" data-action="toggle-map" title="展开/收起地图 (M)">${mapExpanded?'收起':'放大'}</button>
      </div>
      <div class="mm-canvas" style="width:${w}px;height:${h}px">${links.join('')}${nodes}</div>
      ${mapExpanded?`<div class="mm-legend">
        <span><i style="background:#f2ede4"></i>当前位置</span>
        <span><i style="background:#89c2c9"></i>交战区</span>
        <span><i style="background:#f0c446"></i>芯片补给</span>
        <span><i style="background:#64ffc0"></i>紧急维修</span>
        <span><i style="background:#ff9044"></i>精英双芯片</span>
        <span><i style="background:#e6394c"></i>记忆库首领</span>
      </div>`:`<div class="mm-foot"><span>${canTravel?'点已探索房传送':'清场解锁门'}</span><span class="mm-key">M</span></div>`}`
  }
  function handleBattleEvent(e){
    arena.event(e)
    if(e.type==='parry') slowMo=Math.max(slowMo,.24)
    else if(e.type==='execute') slowMo=Math.max(slowMo,.32)
    else if(e.type==='echo') slowMo=Math.max(slowMo,.2)
    else if(e.type==='kill'&&e.target==='boss') slowMo=Math.max(slowMo,.55)
    if(e.type==='room_clear'){
      const node=currentNode()
      if(node&&!node.cleared){
        node.cleared=true
        syncBattleToRun()
        if(run.contract!=='rift'&&node.wave.length>0&&node.kind!=='boss'){
          const heal=Math.min(maxHp(run)-battle.hero.hp,15)
          run.heal=heal
          if(heal>0){battle.hero.hp+=heal;run.hp=battle.hero.hp}
        }else run.heal=0
        run.flaskRefill=false
        checkpoint('battle')
        renderMinimap()
        if(!node.looted&&node.rewards>0) clearDelay=.65
      }
    }
  }
  function loadRoom(fromDir=null){
    const node=currentNode()
    if(node){
      run.room=node.bg
      const sp=StationMap.entrySpawn(node,fromDir)
      arena=new Arena($('#field'),{...run,node,map:run.map},db,sfx,touch)
      battle=new Battle({...run,room:node.bg,width:node.width,customWave:node.cleared?[]:node.wave,elite:node.elite,explore:true,spawnX:sp.x,spawnY:sp.y,spawnDir:sp.dir,onEvent:handleBattleEvent})
      entryGrace=.55; doorHold=0; clearDelay=0
    }else{
      arena=new Arena($('#field'),run,db,sfx,touch)
      battle=new Battle({...run,onEvent:e=>arena.event(e)})
    }
    battleSync={time:0,kills:0,echoes:0,taken:{}}
    finished=0
    if(run.stage==='battle') arena.render(battle,0)
    else arena.background(arena.ctx,battle)
  }
  function enterNode(nodeId,fromDir=null){
    if(!run?.map?.rooms?.[nodeId]) return
    if(page==='battle'&&battle) syncBattleToRun()
    run.map.current=nodeId
    const node=run.map.rooms[nodeId]
    node.visited=true
    run.room=node.bg
    if(node.kind==='repair'||node.kind==='elite') addOnce(db.routes,node.bg)
    if(run.contract==='rift'&&node.kind==='boss'){
      if(!run.bossSnap) run.bossSnap={revived:!!run.revived}
      run.hp=maxHp(run)
      run.flasks=run.maxFlasks??Battle.rift.flask.max
      run.revived=run.bossSnap.revived
      run.bossCheckpoint=true
    }
    mapExpanded=false
    checkpoint('battle')
    loadRoom(fromDir)
    show('battle')
    if(run.contract==='rift'&&node.kind==='boss') notice('记忆库检查点已激活　·　生命与修复剂已补满')
    else if(node.kind==='boss'&&Loot.sets(run.chips).length) notice('套装激活　/　'+Loot.sets(run.chips).map(set=>set.name).join('、'))
    else if(node.kind==='supply'&&!node.looted) notice('废弃补给舱 · 走近芯片箱'+(touch?'点击开启':'按 E 领取芯片'))
    else if(node.kind==='repair'&&!node.looted) notice(run.contract==='rift'?'紧急维修间 · 走近维修舱扩充并补满修复剂':'紧急维修间 · 走近维修舱恢复生命')
  }
  function enter(room){
    run.room=room
    if(room==='rail'||room==='lab') run.route=room
    if(run.contract==='rift'&&room==='core'){
      if(!run.bossSnap) run.bossSnap={revived:!!run.revived}
      run.hp=maxHp(run)
      run.flasks=run.maxFlasks??Battle.rift.flask.max
      run.revived=run.bossSnap.revived
      run.bossCheckpoint=true
    }
    checkpoint('battle')
    loadRoom()
    show('battle')
    if(run.contract==='rift'&&room==='core') notice('记忆库检查点已激活　·　生命与修复剂已补满')
    else if(run.room==='core'&&Loot.sets(run.chips).length) notice('套装激活　/　'+Loot.sets(run.chips).map(set=>set.name).join('、'))
  }
  function resume(){
    if(!run){camp.board();return}
    if(run.stage==='fortune')return fortune()
    loadRoom()
    if(run.stage==='battle') show('battle')
    else ({loot,route,judgment})[run.stage]()
  }
  function endRoom(){
    syncBattleToRun()
    if(battle.status==='lost'){
      if(run.contract==='rift') run.deaths=(run.deaths||0)+1
      return result()
    }
    if(run.room==='core') return judgment()
    if(run.route) addOnce(db.routes,run.route)
    if(run.contract==='rift'){
      run.heal=0
      if(run.room==='lab'){
        run.maxFlasks=Math.min(4,(run.maxFlasks||Battle.rift.flask.max)+Battle.rift.flask.labBonus)
        run.flasks=run.maxFlasks
        run.flaskRefill=true
      }else run.flaskRefill=false
    }else{
      const heal=run.room==='lab'?55:20
      run.heal=Math.min(maxHp(run)-run.hp,heal)
      run.hp+=run.heal
    }
    run.rewards=run.room==='rail'?2:1
    deal()
  }

  function deal(omit=[]){
    run.offers=Loot.offer(run,omit)
    loot()
  }
  function loadout(){return badges(run)+sets(run.chips)}
  function loot(){
    checkpoint('loot')
    const node=currentNode()
    const extra=(node?node.rewards===2:run.room==='rail')&&run.rewards===1
    const clueByNode={
      start:'闸机吐出半截旧车票。四周有多条站台连廊，可随时查看右上角小地图自由探索。',
      combat1:'换乘通道的广播屏闪过残影，清场后发光闸门已解除封锁。',
      combat2:'装运清单的收件人是穹顶公司。记忆库与机械站长就在前方。',
      supply:'撬开封存已久的补给舱，里面完好地保存着一批站台改装芯片。',
      elite:extra?'安保隔离区的第二层保险柜弹开，还可再装载一枚芯片。':'清除了隔离区的精英防卫队，缴获双份芯片补给。'
    }
    const clue={
      gate:'闸机吐出半截旧车票。磨损的磁条里，竟然还藏着一段录音。',
      lab:'维修日志　“第 47 号乘客记忆稳定。有人调用广播时，请勿断电。”',
      rail:extra?'集装箱深处响起报站声。下一站，记忆库。':'装运清单的收件人是穹顶公司。货物栏里，妹妹的名字排在最后。'
    }
    const cap=maxHp(run)
    const statusLine=run.contract==='rift'
      ? (extra?`额外改装机会　·　生命 ${run.hp} / ${cap}　·　修复剂 ${run.flasks} / ${run.maxFlasks}`
        :run.flaskRefill?`修复剂上限 +1 并补满 (${run.flasks} / ${run.maxFlasks})　·　生命 ${run.hp} / ${cap}`
        :`断层无自动修复　·　生命 ${run.hp} / ${cap}　·　修复剂 ${run.flasks} / ${run.maxFlasks}`)
      : `${extra?'额外改装机会':run.heal?`生命修复 +${run.heal}`:'生命已满'}　${run.hp} / ${cap}`
    const title=extra?'额外芯片补给':node?.kind==='supply'?'补给舱芯片':'选择一枚芯片'
    panel('loot',`AREA CLEAR　/　${roomLabel(run)}`,title,`
      <p class="story">${node?clueByNode[node.kind]||clue[run.room]:clue[run.room]}</p>
      <div class="line"><b class="cyan">${statusLine}</b><small>${run.rewards>1?'本次可选 2 枚，分两次装载':'装载后，本局持续生效'}</small></div>
      ${cards(run,run.offers,'chip')}
      ${loadout()}
      <div class="footer"><small>${run.combo>=12?'支线完成　·　达成 12 连击':'支线　·　达成 12 连击额外重抽一次'}</small>
      ${run.roll?btn('roll','重抽 × '+run.roll,'reload'):'<small>选择芯片继续</small>'}</div>`,false)
  }
  function route(){
    checkpoint('route')
    const isRift=run.contract==='rift'
    panel('route','ROUTE SELECT　/　02','前往记忆库',`
      <p class="story">车票里传来妹妹久违的声音。“姐，如果你还能听见我，去找站长。”</p>
      <div class="grid pair">${['lab','rail'].map((id,i)=>`<button data-nav data-action="room:${id}" class="option destination">
        <img src="assets/${id}.jpg" alt="">
        <span class="index">${i?'高危　/　3 波敌人':'常规　/　2 波敌人'}</span>
        <strong>${rooms[id]}${icon('go')}</strong>
        <span>${isRift?(i?'不补充修复剂，清场装载两枚芯片。':'清场补满修复剂且上限 +1，装载一枚芯片。'):(i?'清场修复 20 点生命，装载两枚芯片。':'清场修复 55 点生命，装载一枚芯片。')}</span>
        </button>`).join('')}</div>
      ${loadout()}<p class="mini">当前生命 ${run.hp} / ${maxHp(run)}${isRift?`　·　修复剂 ${run.flasks} / ${run.maxFlasks}`:''}　·　两条路线均通往站长所在的记忆库</p>`,false)
  }
  function judgment(){
    checkpoint('judgment')
    panel('judgment','MEMORY 47　/　最后一条录音','谁来签收？',`
      <p class="lead">站长的外壳裂开。记忆匣里传来妹妹的声音。</p>
      <p class="story">“他们把整车人的记忆接进了电网。站长守在这里，是为了不让公司删掉我们。姐，帮我把名字念出来。”</p>
      <div class="grid pair">${['air','corp'].map((id,i)=>`<button class="option decision" data-nav data-action="end:${id}">
        ${icon(i?'lock':'signal')}<strong>${i?'交还公司':'接通广播'}${icon('go')}</strong>
        <span>${i?'封存原件，追查委托的发件人。':'公开 47 名乘客的证词，放弃佣金。'}</span></button>`).join('')}</div>`,false)
  }
  function damageReport(taken){
    const entries=Object.entries(taken||{}).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,3)
    if(!entries.length) return ''
    const total=entries.reduce((s,[,v])=>s+v,0)||1
    return `<div class="damage-sources"><h3>主要承伤来源</h3>${entries.map(([key,val])=>{
      const meta=Battle.attackMeta[key]||{name:key,icon:'target'}
      return `<div class="dmg-row">${icon(meta.icon)}<span>${meta.name}</span><i style="--p:${Math.round(val/total*100)}%"></i><b>-${val}</b></div>`
    }).join('')}</div>`
  }
  function result(id){
    const win=!!id
    const isRift=run.contract==='rift'
    const bossRetry=!win&&isRift&&run.room==='core'
    const killMeta=!win&&run.killedBy?Battle.attackMeta[run.killedBy]:null
    const failTip=killMeta?.tip||(run.room==='core'?'站长冲锋时，向上或向下闪避。它半血时会释放震波，先退到圈外。':'贴近无人机，看准时机释放技能。机械犬扑来时，朝红色预警的侧面闪避。')
    const causeBanner=killMeta?`<div class="death-cause">${icon(killMeta.icon)}<span>被 <strong>${killMeta.name}</strong> 击倒</span></div>`:''
    const sources=!win?damageReport(run.attemptTaken||run.taken):''
    if(bossRetry){
      run.hp=maxHp(run)
      run.flasks=run.maxFlasks??Battle.rift.flask.max
      run.revived=run.bossSnap?.revived??false
      checkpoint('battle')
      panel('result',`SIGNAL LOST　/　记忆库 · 第 ${run.deaths} 次倒地`,'信号中断',`
        ${causeBanner}
        <p class="story">${failTip}</p>
        ${sources}
        ${stats([['累计用时',clock(run.time)],['击破',run.kills],['最高连击',run.combo],['倒地次数',run.deaths]])}
        ${loadout()}
        <p class="tip rift-tip">检查点已保留在记忆库门前，生命与修复剂已补满。按 Enter 立即重试，信用点将在通关或放弃时结算。</p>
        <div class="footer">${btn('retry-boss','从记忆库门口重试','reload','primary')}${btn('giveup-boss','放弃本局','close')}</div>`,false,0)
      return
    }
    let firstRift=false
    if(win){
      db.wins++
      db.fastest=db.fastest?Math.min(run.time,db.fastest):run.time
      addOnce(db.endings,id)
      if(isRift){
        firstRift=!db.riftWins
        db.riftWins=(db.riftWins||0)+1
        db.riftFastest=db.riftFastest?Math.min(run.time,db.riftFastest):run.time
        const d=run.deaths||0
        db.riftLeastDeaths=db.riftLeastDeaths==null?d:Math.min(d,db.riftLeastDeaths)
      }
    }
    const earnings=camp.reward(run,win)
    db.save=null
    persist()
    const statRows=isRift
      ? [['战斗用时',clock(run.time)],['击破',run.kills],['最高连击',run.combo],['倒地次数',run.deaths||0]]
      : [['战斗用时',clock(run.time)],['击破',run.kills],['最高连击',run.combo],['断层回声',run.echoes]]
    const winNote=firstRift
      ? '首次通关断层委托！已解锁徽章与酒吧称号「断层行者」。'
      : `结局收集 ${db.endings.length} / 2　·　${db.wins===1?'首次通关，今后出发时随机继承一枚芯片。':'再次出发时会随机继承一枚芯片。'}`
    panel('result',win?'MISSION COMPLETE　/　委托完成':`SIGNAL LOST　/　${roomLabel(run)}`,win?endings[id][0]:'信号中断',`
      ${causeBanner}
      <p class="story">${win?endings[id][1]:failTip}</p>
      ${sources}
      ${stats(statRows)}
      ${loadout()}
      <p class="supply-line">${Camp.contracts[run.contract||'story'].name}　·　信用点 +${earnings}${isRift&&win?' (×2.5)':''}　/　余额 ${db.credits}</p>
      <p class="tip">${win?winNote:'已记录本次行动。再试一次会从七号站台重新开始。'}</p>
      <div class="footer">${btn('again',win?'再次出发':'重新挑战','reload')}${btn('home','回到酒吧','back')}</div>`,false)
  }
  function pause(focus=0){
    if(!battle||battle.status!=='active') return
    previous='pause'
    const goal=run.room==='core'?'击败机械站长，取回记忆匣':'消灭所有守卫，前往记忆库'
    const side=run.room==='core' ? (run.combo>=12?'支线完成　·　12 连击':'支线未完成　·　12 连击') :
      Math.max(run.combo,battle.bestCombo)>=12?'支线完成　·　12 连击':'支线　达成 12 连击，获得一次芯片重抽'
    panel('pause',`PAUSED　/　${roomLabel(run)}`,'行动暂停',`
      <p class="lead">${goal}</p>
      <p class="story">${side}</p>
      ${loadout()}
      ${run.chips.length?`<div class="equipped">${run.chips.map(id=>`<p><b>${chip(id).name}</b>　${chip(id).desc}</p>`).join('')}</div>`:''}
      <div class="pause-buttons">${btn('resume','继续行动','play')}${btn('guide','操作指南','pad')}${btn('settings','系统设置','gear')}${btn('home','保存并回到酒吧','folder')}${btn('abandon','放弃本局','close')}</div>
      <small>自动存档保留至本房间入口，回到酒吧后可从这里继续。</small>`,true,focus)
  }
  function back(){
    if(page==='title')return
    if(page==='weapon-draft')return camp.board()
    if(page==='mission')return editing?editing.cancel():weaponPool?weaponDraft(false):camp.board()
    if(['contracts','arcade','bar'].includes(page))return home()
    if(page==='practice'||page==='calibrate'){arena=battle=null;return camp.arcade()}
    if(page==='fortune')return home()
    if(rpgUI?.handles(page)){
      if(page==='rpg-world') return home()
      if(page==='rpg-dialogue') return rpgUI.openTimeline()
      if(rpgUI.mode==='world') return rpgUI.enterWorldZone(rpgUI.zoneId,null,battle?.hero?.hp??null)
      return home()
    }
    if(duo.handles(page))return duo.back()
    if(page==='battle'){if(mapExpanded){mapExpanded=false;renderMinimap()}else pause()}
    else if(page==='pause') show('battle')
    else if(page==='abandon') pause(4)
    else if(page==='guide'||page==='settings') previous==='pause'?pause(page==='guide'?1:2):previous==='title'?title():home()
    else if(page==='archive') previous==='title'?title():home()
    else if(page==='result') home()
  }
  function act(action){
    const [id,val]=action.split(':')
    if(id==='mute'||id==='toggle'){
      const key=val||'muted'
      db[key]=!db[key];persist();mix()
      if(id==='toggle') settings(cursor)
      else toolsUI()
    }
    sfx('select')
    switch(id){
      case 'full':
        (document.fullscreenElement?document.exitFullscreen():$('#game').requestFullscreen()).catch(()=>notice('当前浏览器不支持全屏'))
        break
      case 'title':title();break
      case 'enter-camp':home();break
      case 'start':resume();break
      case 'camp':camp.handle(val,action.split(':')[2]);break
      case 'rpg':rpgUI.handle(action.split(':').slice(1));break
      case 'rpg-swap':if(page==='rpg-world'&&battle)rpgUI.swapWorldWeapon(battle);break
      case 'contract':quest(val);break
      case 'pick-weapon':{
        const r=find('role',camp.build.role)
        draft={role:r.id,weapon:val,skill:r.skills.includes(camp.build.skill)?camp.build.skill:r.skill}
        editing=null
        mission('role',true)
        break
      }
      case 'reroll-weapons':
        if(weaponRerolls>0){
          weaponRerolls--
          weaponPool=Loadout.drawWeapons(weaponPool||[])
          weaponDraft(false)
        }
        break
      case 'retry-practice':practice();break
      case 'home':home();break
      case 'back':back();break
      case 'pause':pause();break
      case 'resume':show('battle');break
      case 'archive':archive();break
      case 'guide':guide();break
      case 'settings':settings();break
      case 'tab':case 'role':case 'weapon':case 'skill':case 'shuffle':changeBuild(id,val);break
      case 'launch':if(editing)editing.accept({...draft});else newRun();break
      case 'deploy':if(run.map)enterNode(run.map.current);else enter('gate');break
      case 'toggle-map':mapExpanded=!mapExpanded;renderMinimap();break
      case 'travel':{
        if(!run?.map?.rooms?.[val])break
        const dest=run.map.rooms[val]
        if(!dest.visited||val===run.map.current)break
        if(battle?.enemies?.length||clearDelay>0){notice('请先清空当前房间的敌人再传送');break}
        enterNode(val)
        notice('已切换至 '+dest.name)
        break
      }
      case 'duo':duo.hall();break
      case 'match-menu':duo.back();break
      case 'team':duo.action(val,action.split(':')[2]);break
      case 'room':enter(val);break
      case 'roll':run.roll--;deal(run.offers);break
      case 'chip':
        install(val)
        if(battle?.players?.[0]){battle.players[0].chips.add(val);if(arena)arena.run=run}
        if(run.map){
          if(--run.rewards>0) deal()
          else{
            const node=currentNode()
            if(node)node.looted=true
            checkpoint('battle')
            show('battle')
            notice('芯片已装载 · 穿过发光通道门或点击小地图探索下个房间')
          }
        }else if(--run.rewards) deal()
        else if(run.room==='gate') route()
        else enter('core')
        break
      case 'end':result(val);break
      case 'retry-boss':
        run.hp=maxHp(run)
        run.flasks=run.maxFlasks??Battle.rift.flask.max
        run.revived=run.bossSnap?.revived??false
        run.killedBy=null
        run.attemptTaken=null
        if(run.map){
          const bossNode=Object.values(run.map.rooms).find(r=>r.kind==='boss')
          enterNode(bossNode?bossNode.id:run.map.current)
        }else enter('core')
        break
      case 'giveup-boss':{
        const earnings=camp.reward(run,false)
        db.save=null
        persist()
        home()
        notice(`断层委托已结束　·　信用点 +${earnings}`)
        break
      }
      case 'again':weaponPool=null;weaponRerolls=0;quest(run.contract||'story');break
      case 'abandon':
        panel('abandon','ABORT　/　07','放弃本局？',`<p class="story">本局的房间进度与装备将丢失，行动档案保留。</p><div class="footer">${btn('back','继续本局','back')}${btn('drop','确认放弃','close')}</div>`)
        break
      case 'drop':db.save=null;persist();home();break
    }
  }


  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]')
    if(el&&!el.disabled) act(el.dataset.action)
  })
  function highlight(e){
    const node=e.target.closest('[data-nav]')
    if(node&&choices.includes(node)) choose(choices.indexOf(node))
  }
  screen.addEventListener('pointermove',highlight)
  screen.addEventListener('focusin',highlight)
  screen.addEventListener('input',e=>{
    if(!e.target.dataset.range)return
    const n=+e.target.value
    db[e.target.dataset.range]=n
    e.target.nextElementSibling.value=n+'%'
    persist();mix()
  })
  function pauseOnBlur(){
    resetInput()
    if(page==='battle'){if(mapExpanded){mapExpanded=false;renderMinimap()}else pause()}
    if(page==='coop')duo.blur()
  }
  window.addEventListener('blur',pauseOnBlur)
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pauseOnBlur();mix()})
  const soloKeys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',
    KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',KeyJ:'attack',KeyK:'jump',KeyL:'guard',Space:'guard',KeyI:'skill',KeyQ:'flask',KeyE:'use'}
  const coopKeys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',
    KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',KeyJ:'attack',Space:'dash',KeyK:'dash',KeyL:'skill',KeyU:'heavy',KeyI:'jump'}
  const keys=soloKeys
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing) return
    gesture()
    const k=e.code
    if(e.target.matches('input:not([type=range])')&&k!=='Escape'){
      if(k==='Enter')e.target.closest('section')?.querySelector('.primary')?.click()
      return
    }
    if(page==='home'){
      if(k==='Tab')return
      if((k==='Enter'||k==='Space')&&e.target.closest('button:focus-visible'))return
      e.preventDefault()
      if(e.repeat)return
      if(['up','down','left','right'].includes(keys[k]))held.add(k)
      else if(k==='KeyE'||k==='Space')camp.openStation(camp.near)
      else if(k==='Enter'||k==='NumpadEnter')act('start')
      else if(k==='Escape')act('settings')
      else if(/^Digit[1-5]$/.test(k))camp.openStation(Number(k.slice(-1))-1)
      return
    }
    if(page==='practice'&&k==='KeyR'){if(!e.repeat)practice();e.preventDefault();return}
    if(page==='coop'&&duo.local&&duo.localKey(e))return
    if(k==='Escape'||(k==='KeyP'&&['battle','pause'].includes(page))){
      if(!e.repeat) back()
      e.preventDefault();return
    }
    if(page==='rpg-casual'&&rpgUI.fishActive&&k==='Space'){
      if(!e.repeat)rpgUI.reelFish()
      e.preventDefault();return
    }
    if(page==='rpg-world'){
      if(k==='KeyB'&&!e.repeat){rpgUI.openBag();e.preventDefault();return}
      if(k==='KeyM'&&!e.repeat){rpgUI.openMetroMap();e.preventDefault();return}
      if(k==='KeyX'&&!e.repeat&&battle){rpgUI.swapWorldWeapon(battle);e.preventDefault();return}
      if(k==='KeyQ'&&!e.repeat&&battle){rpgUI.useQuickItem(battle,arena);e.preventDefault();return}
    }
    if(page==='battle'&&k==='KeyM'&&run?.map){
      if(!e.repeat){mapExpanded=!mapExpanded;renderMinimap()}
      e.preventDefault();return
    }
    if(page==='battle'||page==='rpg-world'||page==='coop'||page==='practice'){
      if(page==='coop'&&duo.local)return
      const map=page==='coop'?coopKeys:soloKeys
      if(!map[k])return
      e.preventDefault()
      if(!e.repeat){
        held.add(k)
        taps.add(map[k])
      }
      return
    }
    if(!choices.length) return
    const current=choices[cursor]
    if(current.type==='range'&&['ArrowLeft','ArrowRight'].includes(k)){
      e.preventDefault()
      current.value=+current.value+(k==='ArrowLeft'?-5:5)
      current.dispatchEvent(new Event('input',{bubbles:true}))
    }else if(['up','down','left','right'].includes(keys[k])){
      e.preventDefault()
      if(!e.repeat){
        const dy=page==='mission'&&current.classList.contains('member')&&['up','down'].includes(keys[k])?4:1
        choose(cursor+(['left','up'].includes(keys[k])?-dy:dy))
        choices[cursor].focus({preventScroll:true})
        choices[cursor].scrollIntoView({block:"nearest"})
      }
    }else if(k==='Enter'||k==='NumpadEnter'||k==='Space'){
      e.preventDefault()
      if(e.repeat)return
      const focus=document.activeElement
      if(focus.matches('[data-action]:focus-visible:not([data-nav])')) focus.click()
      else if(current.type==='range'){choose(cursor+1);choices[cursor].focus()}
      else current.click()
    }
  })
  window.addEventListener('keyup',e=>{held.delete(e.code);duo.held.delete(e.code)})
  const stick=$('#stick')
  function steer(e){
    if(e.pointerId!==stickID)return
    const r=stick.getBoundingClientRect()
    let x=(e.clientX-r.left-r.width/2)/r.width*2, y=(e.clientY-r.top-r.height/2)/r.width*2
    const length=Math.max(1,Math.hypot(x,y))
    x/=length;y/=length
    joyX=Math.abs(x)>.18?x:0
    joyY=Math.abs(y)>.18?y:0
    stick.firstElementChild.style.transform=`translate(${x*68}%,${y*68}%)`
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stickID=e.pointerId;steer(e)}
  stick.onpointermove=steer
  stick.onlostpointercapture=e=>{
    if(e.pointerId!==stickID)return
    joyX=joyY=0;stickID=null;stick.firstElementChild.style.transform=''
  }
  for(const el of document.querySelectorAll('[data-touch]')){
    const name=el.dataset.touch
    el.onpointerdown=e=>{
      el.setPointerCapture(e.pointerId)
      taps.add(name);held.add(name)
      el.classList.add('pressed')
    }
    el.onlostpointercapture=()=>{held.delete(name);el.classList.remove('pressed')}
  }
  function frame(now){
    requestAnimationFrame(frame)
    const dt=Math.max(0,Math.min(.06,(now-last)/1000))
    last=now
    const keyMap=page==='coop'?coopKeys:soloKeys
    const down=name=>+[...held].some(k=>(keyMap[k]||k)===name)
    if(page==='title'){
      drawTitleRain(now*.001)
      return
    }
    if(page==='home'){
      camp.draw(down('right')-down('left'),down('down')-down('up'),dt,now*.001)
      return
    }
    if(page==='calibrate'&&camp.round<3)camp.update(now)
    if(page==='rpg-casual')rpgUI.tickCasual(dt)
    if(duo.handles(page)&&page!=='coop')duo.tick(dt)
    if(!['battle','rpg-world','coop','practice'].includes(page)||dt===0)return
    if(page==='battle'&&mapExpanded){
      arena.render(battle,0)
      return
    }
    const simDt=(page==='battle'||page==='rpg-world'||page==='practice')&&slowMo>0?dt*.28:dt
    if(slowMo>0) slowMo=Math.max(0,slowMo-dt)
    if(page==='coop'||battle.status==='active'){
      const useTap=taps.has('use')
      const flaskTap=taps.has('flask')
      const controls=page==='coop'?{
        x:down('right')-down('left')+joyX,y:down('down')-down('up')+joyY,
        attack:!!down('attack')||taps.has('attack'),dash:taps.has('dash'),skill:taps.has('skill'),
        heavy:!!down('heavy')||taps.has('heavy'),jump:taps.has('jump'),flask:taps.has('flask')
      }:{
        x:down('right')-down('left')+joyX,
        y:(down('down')||taps.has('down')?1:0)-(down('up')||taps.has('up')?1:0)+joyY,
        attack:!!down('attack')||taps.has('attack'),
        jump:!!down('jump')||taps.has('jump'),
        guard:!!down('guard')||!!down('dash')||taps.has('guard')||taps.has('dash'),
        skill:taps.has('skill'),
        flask:page==='rpg-world'?false:flaskTap
      }
      taps.clear()
      if(page==='coop')return duo.tick(dt,controls)
      if(page==='rpg-world'&&flaskTap){
        rpgUI.useQuickItem(battle,arena)
        const fb=$('[data-touch=flask]')
        if(fb){const p=rpgUI.profile, qid=p.quickItem||'stim'; fb.textContent=qid==='stim'?`针剂 ${p.stims}`:`${RPG.findItem(qid).name.slice(0,2)} ${p.items[qid]||0}`}
      }
      battle.step(simDt,controls)
      if(page==='rpg-world'){
        if(rpgUI.tickWorld(dt,controls,useTap,battle,arena)) return
        arena.render(battle,simDt)
        return
      }
      if(page==='battle'&&battle.difficulty==='rift'){
        const fb=$('[data-touch=flask]')
        if(fb)fb.textContent='修复 '+battle.hero.flasks
      }
      if(page==='battle'&&clearDelay>0){
        clearDelay-=dt
        if(clearDelay<=0){
          const node=currentNode()
          if(node&&!node.looted&&node.rewards>0){
            run.rewards=node.rewards
            deal()
            return
          }
        }
      }
      if(page==='battle'&&run?.map&&battle.status==='active'){
        entryGrace=Math.max(0,entryGrace-dt)
        const node=currentNode(), h=battle.hero, useBtn=$('[data-touch=use]')
        let prompt='', useLabel=''
        const prop=StationMap.propPosition(node)
        if(prop&&!node.looted&&Math.abs(h.x-prop.x)<=prop.rx&&Math.abs(h.y-prop.y)<=prop.ry){
          prompt=(touch?'点交互':'按 E')+' 使用'+prop.label
          useLabel=prop.kind==='supply'?'开启':'维修'
          if(useTap){
            if(prop.kind==='supply'){
              syncBattleToRun()
              run.roll++
              run.heal=0; run.flaskRefill=false
              run.rewards=1
              node.looted=true
              sfx('pulse')
              deal()
              return
            }else if(prop.kind==='repair'){
              node.looted=true
              sfx('pulse')
              if(run.contract==='rift'){
                run.maxFlasks=Math.min(4,(run.maxFlasks||Battle.rift.flask.max)+Battle.rift.flask.labBonus)
                run.flasks=run.maxFlasks
                battle.hero.maxFlasks=run.maxFlasks
                battle.hero.flasks=run.flasks
                notice(`应急维修舱已启用 · 修复剂上限 +1 并补满 (${run.flasks}/${run.maxFlasks})`)
              }else{
                const heal=Math.min(maxHp(run)-battle.hero.hp,60)
                battle.hero.hp+=heal
                run.hp=battle.hero.hp
                if(heal>0) arena.event({type:'heal',x:h.x,y:h.y,amount:heal})
                notice(heal>0?`应急维修舱已启用 · 生命恢复 +${heal}`:'应急维修舱已启用 · 生命已满')
              }
              syncBattleToRun()
              checkpoint('battle')
              renderMinimap()
            }
          }
        }
        if(!prompt&&!battle.enemies.length&&entryGrace<=0&&clearDelay<=0){
          const posMap=StationMap.exitPositions(node)
          let nearNS=false
          for(const [dir,targetId] of Object.entries(node.exits||{})){
            const pos=posMap[dir], target=run.map.rooms[targetId]
            if(!pos||!target) continue
            if(dir==='W'&&h.x<=118&&Math.abs(h.y-pos.y)<=pos.ry){
              enterNode(targetId,'W'); return
            }
            if(dir==='E'&&h.x>=node.width-118&&Math.abs(h.y-pos.y)<=pos.ry){
              enterNode(targetId,'E'); return
            }
            if((dir==='N'||dir==='S')&&Math.abs(h.x-pos.x)<=pos.rx&&Math.abs(h.y-pos.y)<=pos.ry){
              nearNS=true
              prompt=(touch?'点进门前往 ':'按 E 或推方向进入 ')+target.name+' · '+target.badge
              useLabel='进门'
              const pushing=(dir==='N'&&controls.y<-.25)||(dir==='S'&&controls.y>.25)
              doorHold=pushing?doorHold+dt:0
              if(useTap||doorHold>=.22){
                enterNode(targetId,dir); return
              }
            }
          }
          if(!nearNS) doorHold=0
        }
        arena.nearPrompt=prompt
        if(useBtn){
          useBtn.hidden=!useLabel
          if(useLabel) useBtn.textContent=useLabel
        }
      }
    }else finished+=dt
    if(page==='practice')camp.certify(arena.training)
    arena.render(battle,simDt)
    if(finished>.75){
      if(page==='rpg-world'){ rpgUI.tickWorld(dt,{},false,battle,arena); return }
      endRoom()
    }
  }
  function startRpgBattle(runCfg,battleOpts){
    arena=new Arena($('#field'),runCfg,db,sfx,touch)
    battle=new Battle({...runCfg,...battleOpts,onEvent:e=>{
      arena.event(e)
      if(e.type==='parry') slowMo=Math.max(slowMo,.24)
      else if(e.type==='execute') slowMo=Math.max(slowMo,.32)
      else if(e.type==='echo') slowMo=Math.max(slowMo,.2)
      else if(e.type==='kill'&&e.target==='boss') slowMo=Math.max(slowMo,.55)
      rpgUI.onBattleEvent(e,battle,arena)
    }})
    finished=0; slowMo=0
    show('rpg-world')
    arena.render(battle,0)
  }
  rpgUI=new RpgUI({db,persist,show,panel,btn,notice,sfx,touch,startBattle:startRpgBattle,getHeroHp:()=>battle?.hero?.hp??null})
  camp=new Camp({show,panel,btn,editor,goHome:home,act,train:practice,db,persist,touch,motion,rooms,notice,getPage:()=>page})
  duo=new Duo({panel,show,btn,editor,home:()=>previous==='title'?title():home(),notice,sfx,db,persist,rooms,endings,clock,touch,screen,addOnce,getPage:()=>page})
  const invite=new URLSearchParams(location.search).get('room')
  if(invite)duo.hall('join',invite)
  else if(['join','create'].includes(new URLSearchParams(location.search).get('mode')))duo.hall(new URLSearchParams(location.search).get('mode'))
  else title()
  if(!local)notice('无法写入存档，进度仅在本次打开期间保留')
  requestAnimationFrame(frame)

})();
