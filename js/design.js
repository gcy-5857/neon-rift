(()=>{
  'use strict'
  const $=s=>document.querySelector(s)
  function tabs(sel,initial,change){
    const list=[...document.querySelectorAll(sel+' button:not(#replay)')]
    const select=n=>{
      list.forEach((btn,i)=>btn.setAttribute('aria-pressed',i===n))
      change(n)
    }
    list.forEach((btn,i)=>btn.onclick=()=>select(i))
    select(initial)
  }
  const areas=[
    ['gate','七号站台','2 波　/　5 名敌人','前两只机械犬迫使玩家和敌人对齐。第二波加入卫兵和无人机，尝试用主动技能解围，再绕到卫兵背后。','修复 20 点生命，获得 1 枚芯片。'],
    ['lab','紧急维修间','2 波　/　7 名敌人','检修单记载了一次反常的供电切换。先向一侧移动引开卫兵，再从另一侧绕过去解决无人机。','修复 55 点生命，获得 1 枚芯片。'],
    ['rail','货运轨道','3 波　/　11 名敌人','货单上的 47 个名字都标着“供电中”。这里的增援密集，先等机械犬靠近，再用第三段攻击同时命中多个目标。','修复 20 点生命，连续挑选 2 枚芯片。'],
    ['core','记忆库','首领　/　机械站长 · 零点','乘车广播仍在播放。站长切断了回收通道，要求信使远离乘客。等护盾解除，再用技能和三连击抢出伤害。','取回记忆匣，选择一位收件人。']
  ]
  tabs('#maps',0,n=>{
    const [key,name,tag,goal,gain]=areas[n]
    $('#map').src=`assets/${key}.jpg`
    $('#map').alt=name
    $('#brief').innerHTML=`<small>${tag}</small><h3>${name}</h3><p>${goal}</p><strong>${gain}</strong>`
  })
  // Keep examples tied to the actual combat data and draw rules. The book has no save slot.
  const {find,preset,random}=Loadout
  let kit=preset('ronin')
  const installed=new Set(['charge','burst'])
  function timers(){
    const sample=new Battle({...kit,chips:[...installed],seed:94})
    sample.step(1/120,{skill:true})
    const {skillCd,dashMax}=sample.hero
    const caption='技能冷却 '+Number(skillCd.toFixed(2))+' 秒　 /　闪避冷却 '+Number(dashMax.toFixed(2))+' 秒'
    $('#timers').textContent=caption
    if($('#chipTimers'))$('#chipTimers').textContent=caption
    return caption
  }
  const choices={role:$('#roles'),weapon:$('#weapons'),skill:$('#skills')}
  for(const [type,box] of Object.entries(choices)){
    box.innerHTML=Battle[type+'s'].map((entry,i)=>{
      const image=type==='role'?'<i style="background-position:'+i%4*100/3+'% '+(i<4?0:100)+'%"></i>':type==='skill'?icon(entry.id):''
      return '<button data-id="'+entry.id+'">'+image+entry.name+'</button>'
    }).join('')
    box.onclick=e=>{
      const id=e.target.closest('button')?.dataset.id
      if(!id)return
      kit=type==='role'?preset(id):{...kit,[type]:id}
      renderKit()
    }
  }
  function renderKit(){
    for(const [type,box] of Object.entries(choices)){
      for(const btn of box.children)btn.setAttribute('aria-pressed',btn.dataset.id===kit[type])
    }
    const r=find('role',kit.role),w=find('weapon',kit.weapon),s=find('skill',kit.skill)
    $('#passive').innerHTML='<small style="color:'+r.color+'">被动能力　/　'+r.name+'</small><h3>'+r.alias+'</h3><p>'+r.desc+'</p>'
    $('#weaponInfo').innerHTML='<p>'+w.desc+'</p><small>三段基础伤害　'+w.damage.join(' / ')+'　　射程　'+w.range+'</small>'
    const heavy=Battle.moves[w.id]
    $('#weaponInfo').innerHTML+='<p><strong>重击 · '+heavy.name+'</strong>　'+heavy.desc+'</p><small>蓄满 '+Battle.chargeTime+' 秒　 /　冷却 '+heavy.cd+' 秒</small>'
    $('#skillInfo').innerHTML=s.desc+'<br><small>基础冷却　'+s.cd+' 秒</small>'
    const canvas=$('#model'),ctx=canvas.getContext('2d')
    canvas.setAttribute('aria-label',r.alias+'使用'+w.name+'的出招预览')
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.save()
    ctx.translate(({blade:102,disc:128,pistol:121,hammer:103,rifle:89,katana:95,gauntlet:136,spear:78})[w.id],140)
    drawActor(ctx,{kind:'hero',role:r.id,weapon:w.id,stage:1,dir:1,attack:.35},0)
    ctx.restore()
    timers()
  }
  $('#shuffle').onclick=()=>{kit=random();renderKit()}
  renderKit()

  const chip=id=>find('chip',id)
  const titles=ids=>ids.map(id=>chip(id).name).join(' ＋ ')
  $('#chips').innerHTML=['common','rare','epic','legend'].map(tier=>
    '<div class="group '+tier+'"><b>'+Loot.tierName(tier)+'</b><div class="pool">'+
    Battle.chips.filter(c=>c.tier===tier).map(c=>
      '<button data-id="'+c.id+'" title="'+c.desc+'">'+icon(c.id)+c.name+'</button>').join('')+'</div></div>'
  ).join('')
  $('#sets').innerHTML=Battle.sets.map((set,i)=>
    '<button data-index="'+i+'">'+icon('link')+set.name+'<span>'+titles(set.ids)+'</span><span>'+set.desc+'</span></button>'
  ).join('')
  function showChips(){
    const active=Loot.sets([...installed])
    for(const btn of document.querySelectorAll('#chips button'))btn.setAttribute('aria-pressed',installed.has(btn.dataset.id))
    for(const [i,btn] of [...$('#sets').children].entries())btn.setAttribute('aria-pressed',active.includes(Battle.sets[i]))
    $('#preview').innerHTML='<p><strong>已装载 '+installed.size+' 枚　 /　联动 '+active.length+' 套</strong>　'+active.map(v=>v.name).join('、')+'</p><p id="chipTimers">'+timers()+'</p>'+
      [...installed].reverse().map(chip).map(c=>'<p><b class="'+c.tier+'">'+c.name+'</b>　'+c.desc+'</p>').join('')
    $('#resetChips').disabled=!installed.size
  }
  $('#chips').onclick=e=>{
    const id=e.target.closest('button')?.dataset.id
    if(!id)return
    if(installed.has(id))installed.delete(id)
    else installed.add(id)
    showChips()
  }
  $('#sets').onclick=e=>{
    const set=Battle.sets[e.target.closest('button')?.dataset.index]
    if(!set)return
    const remove=set.ids.every(id=>installed.has(id))
    for(const id of set.ids)remove?installed.delete(id):installed.add(id)
    showChips()
  }
  $('#resetChips').onclick=()=>{installed.clear();showChips()}
  showChips()

  let threshold=0
  $('#fortuneRows').innerHTML=Object.values(Loot.fortunes).map(f=>{
    const midpoint=(threshold+f.chance/2)/100
    threshold+=f.chance
    const sample=Loot.start(kit,()=>midpoint)
    const counts=new Map()
    for(const id of sample.chips){
      const tier=chip(id).tier
      counts.set(tier,(counts.get(tier)||0)+1)
    }
    const initial=[...counts].map(([tier,count])=>Loot.tierName(tier)+' ×'+count).join('、')
    return '<tr class="'+f.tier+'"><td>'+f.name+'</td><td>'+f.chance+'%</td><td>'+initial+'</td><td>'+sample.roll+' 次</td><td>'+f.weights.join('　/　')+'</td></tr>'
  }).join('')
  let trial,round,offer
  function deal(omit=[]){
    const done=round===3
    const events=['站台补给','轨道补给 1 / 2','轨道补给 2 / 2','已到达记忆库']
    const bonds=Loot.sets(trial.chips)
    $('#drawTitle').textContent=Loot.fortunes[trial.fortune].name+'　/　'+events[round]
    $('#reroll').textContent='重抽 × '+trial.roll
    $('#reroll').disabled=done||!trial.roll
    $('#collection').innerHTML='<p>当前装载　'+titles(trial.chips)+'</p><p><strong>联动　'+(bonds.map(v=>v.name).join('、')||'尚未达成')+'</strong></p>'
    offer=done?[]:Loot.offer(trial,omit)
    $('#offers').innerHTML=offer.map(chip).map(c=>
      '<button class="'+c.tier+'" data-id="'+c.id+'"><small>'+Loot.tierName(c.tier)+'</small><b>'+icon(c.id)+c.name+'</b><span>'+c.desc+'</span></button>'
    ).join('')
  }
  function restart(){trial=Loot.start(kit);round=0;deal()}
  $('#rollStart').onclick=restart
  $('#reroll').onclick=()=>{if(trial.roll>0&&round<3){trial.roll--;deal(offer)}}
  $('#offers').onclick=e=>{
    const id=e.target.closest('button')?.dataset.id
    if(!offer.includes(id))return
    trial=Loot.award(trial,id)
    round++
    deal()
  }
  restart()

  const fields=[['伤害',1260,1],['击杀数',5,40],['完美闪避',2,70],['治疗量',30,2],['最高连击',17,6],['悬赏胜场',0,120,3]]
  $('#score').innerHTML=fields.map(([name,value,,limit])=>
    '<label>'+name+'<input type="number" min="0" step="1" inputmode="numeric" '+(limit?'max="'+limit+'" ':'')+'value="'+value+'"></label>'
  ).join('')+'<div>贡献分<output aria-live="polite"></output></div>'
  const inputs=[...document.querySelectorAll('#score input')]
  const total=()=>{$('#score output').value=Math.round(inputs.reduce((sum,input,i)=>
    sum+Math.max(0,input.valueAsNumber||0)*fields[i][2],0))}
  $('#score').oninput=e=>{
    const input=e.target
    if(input.max && input.value!=='')input.value=Math.max(0,Math.min(+input.max,Math.trunc(input.valueAsNumber)))
    total()
  }
  $('#scoreReset').onclick=()=>{inputs.forEach((input,i)=>input.value=fields[i][1]);total()}
  total()
  const enemies=[
    ['hound','巡逻机械犬','先蹲伏，再沿直线扑咬。横向退容易被追上，向上或向下错一条线更稳。'],
    ['guard','企业卫兵','举起电棍时能抗住打断。预警覆盖身前一片区域，闪到它背后。'],
    ['drone','巡检无人机','悬停时锁定旧位置。离开瞄准线，向它脚下的投影靠近，普通攻击就能击落。'],
    ['boss','机械站长 · 零点','它有整座车站的调度权限。冲锋、重砸、地雷与弹幕分别考验反应和走位。']
  ]
  const hp=(key,count)=>new Battle({room:key==='boss'?'core':'rail',seed:1,players:Array.from({length:count},()=>({}))}).enemies.find(a=>a.kind===key).hp
  $('#foes').innerHTML=enemies.map(([key,name,info])=>`<article><canvas width="240" height="210"></canvas>
    <div><div class="num">生命　单人 ${hp(key,1)} / 双人 ${hp(key,2)}</div><h3>${name}</h3><p>${info}</p></div></article>`).join('')
  function sampleActor(canvas,x,y,kind,weapon='blade'){
    const ctx=canvas.getContext('2d')
    ctx.translate(x,y)
    if(kind==='boss')ctx.scale(.9,.9)
    drawActor(ctx,{kind,weapon,phase:1,dir:1,x:0,y:0,hurt:0,windup:0,attack:0},1)
  }
  document.querySelectorAll('#foes canvas').forEach((c,i)=>sampleActor(c,120,i===3?199:164,enemies[i][0]))
  const explanations=[
    ['开得太早','冲锋的红框还未变黄。向右穿过站长以后，你还在冲锋覆盖的长条里，短暂的无敌时间已经结束。'],
    ['把最后一步留给残影','等红框变黄，向右穿过站长。闪避抵消这次冲锋，留下的残影正好击中冲到身后的站长。'],
    ['被冲锋命中','站在预警区域内，冲锋生效时会受伤并被击退。受伤后，正在进行的攻击和连击计数都会中断。']
  ]
  let mode,raf,active=false
  const canvas=$('#demo')
  function replay(){
    cancelAnimationFrame(raf)
    $('#timingTitle').textContent=explanations[mode][0]
    $('#explain').textContent=explanations[mode][1]
    $('#outcome').textContent='正在演示…'
    const render=new Arena(canvas,{room:'core',chips:[],weapon:'blade'},{damage:true},()=>{},false)
    const battle=new Battle({room:'core',seed:94,onEvent:e=>{if(e.type!=='wave')render.event(e)}})
    const boss=battle.enemies[0]
    const h=battle.hero
    h.x=540;boss.x=780;boss.y=h.y
    let elapsed=0,moved=false,last=performance.now()
    function frame(t){
      if(!active)return
      elapsed+=Math.min(.08,(t-last)/1000)*.58
      last=t
      let delta=0
      while(battle.time<elapsed){
        const dash=!moved&&battle.zones[0]?.progress>=[.32,.81,2][mode]
        battle.step(1/120,{dash,x:dash?1:0})
        moved=moved||dash
        delta+=1/120
      }
      render.render(battle,delta)
      if(battle.time<2.2)raf=requestAnimationFrame(frame)
      else $('#outcome').textContent=`生命 ${h.hp} / 100　·　反击伤害 ${boss.maxHp-boss.hp}`
    }
    if(active)raf=requestAnimationFrame(frame)
  }
  tabs('#timing',1,n=>{mode=n;replay()})
  $('#replay').onclick=replay
  new IntersectionObserver(([e])=>{
    active=e.isIntersecting
    if(active)replay()
  },{threshold:.14}).observe(canvas)
})();
