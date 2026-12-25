(()=>{
  'use strict'
  const find=(type,id)=>Battle[type+'s'].find(x=>x.id===id)||Battle[type+'s'][0]
  function preset(id){
    const r=find('role',id)
    return {role:r.id,weapon:r.weapon,skill:r.skill}
  }
  function random(){
    const role=Battle.roles[Math.floor(Math.random()*Battle.roles.length)]
    const weapon=Battle.weapons[Math.floor(Math.random()*Battle.weapons.length)].id
    const skill=role.skills[Math.floor(Math.random()*role.skills.length)]
    return {role:role.id,weapon,skill}
  }
  function drawWeapons(omit=[],rng=Math.random){
    const all=Battle.weapons.map(w=>w.id)
    const fresh=all.filter(id=>!omit.includes(id))
    const pool=(fresh.length>=3?fresh:all).slice()
    const picks=[]
    while(picks.length<3&&pool.length){
      const i=Math.floor(rng()*pool.length)
      picks.push(pool.splice(i,1)[0])
    }
    return picks
  }
  const clean=value=>String(value??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))
  function face(id){
    const index=Math.max(0,Battle.roles.findIndex(r=>r.id===id))
    return `<i class="portrait" style="background-position:${index%4*100/3}% ${index<4?0:100}%"></i>`
  }
  const chipName=id=>find('chip',id).name
  function tag(id){
    const chip=find('chip',id)
    return `<span class="grade ${chip.tier}" title="${chip.desc}">${icon(id)}${chip.name}</span>`
  }
  function badges(build){
    return `<div class="loadout"><b>${find('role',build.role).name}</b><span>${icon('sword')}${find('weapon',build.weapon).name}</span><span>${icon(build.skill||'pulse')}${find('skill',build.skill).name}</span>${build.chips.map(tag).join('')}</div>`
  }
  function sets(ids){
    const links=Loot.sets(ids)
    return links.length?`<div class="links">${links.map(s=>`<div>${icon('link')}<b>${s.name}</b>${s.desc}</div>`).join('')}</div>`:''
  }
  function cards(build,offers,key){
    return `<div class="grid">${offers.map(id=>{
      const chip=find('chip',id)
      const pair=Loot.sets([...build.chips,id]).find(s=>s.ids.includes(id))
      const set=Battle.sets.find(s=>s.ids.includes(id))
      return `<button data-nav data-action="${key}:${id}" class="option implant grade ${chip.tier}">
        <span class="index">${Loot.tierName(chip.tier)}　/　${chip.tier.toUpperCase()}</span>
        <i>${icon(id)}</i><strong>${chip.name}${icon('go')}</strong><span class="implant-desc">${chip.desc}</span>
        ${pair?`<small class="bond">${icon('link')}激活${pair.name} · ${pair.desc}</small>`:
        `<small class="pairing">${set?'可联动　'+chipName(set.ids.find(v=>v!==id)):'独立效果'}</small>`}</button>`
    }).join('')}</div>`
  }
  function portraitCards(r,item,type){
    if(type==='role')return face(item.id)
    if(type==='weapon')return `<canvas width="290" height="156" data-gun="${item.id}"></canvas>`
    return `<div class="skill-card-inner" style="--tone:${r.color}"><i class="skill-sign">${icon(item.id)}<small>${item.cd}s</small></i><p class="skill-card-desc">${item.desc}</p></div>`
  }
  function layout(build,type,context,weaponPool=null){
    const r=find('role',build.role)
    const w=find('weapon',build.weapon)
    const roleSkills=Battle.roleSkills(r.id)
    const s=roleSkills.find(x=>x.id===build.skill)||roleSkills[0]
    const cd=+(s.cd*(build.role==='hacker' ? .75 : 1)).toFixed(2)
    const locked=Array.isArray(weaponPool)&&weaponPool.length>0
    const choices=[['role','职业',r],['weapon',locked?`武器 · ${weaponPool.length}选1`:'武器',w],['skill','专属技能 · 2选1',s]]
    const slot=choices.findIndex(v=>v[0]===type)
    const shown=choices[slot][2]
    const items=type==='weapon'&&locked?weaponPool.map(id=>find('weapon',id)):type==='skill'?roleSkills:Battle[type+'s']
    const rosterClass=`roster ${type}-roster${type==='weapon'&&locked?' draft-roster':''}${type==='skill'?' exclusive-skills':''}`
    return `<div class="locker" style="--tone:${r.color}">
      <aside class="operator">
        ${face(r.id)}
        <div class="bio">
          <div class="call">${r.name}<span>/</span> 0${Battle.roles.indexOf(r)+1}</div>
          <h3>${r.alias}</h3>
          <div class="role-stats"><span>生命 <b>${r.hp}</b></span><span>移速 <b>${Math.round(r.speed*100)}%</b></span><span>闪避 <b>${Math.round(r.dashDist*100)}%</b></span></div>
          <p><b>机制</b>${r.desc}</p>
          <p><b>武器</b>${w.name}　${w.desc}</p>
          <p><b>终结</b>${Battle.moves[w.id].name}　${Battle.moves[w.id].desc}</p>
          <p><b>${cd}s</b>${s.name}　${s.desc}</p>
        </div>
      </aside>
      <div class="armory">
        <div class="steps">${choices.map(([id,title,selection],i)=>`<button data-nav data-action="tab:${id}" aria-pressed="${id===type}"><small>0${i+1}　${title}</small><strong>${selection.name}</strong></button>`).join('')}</div>
        <div class="${rosterClass}">${items.map(item=>
          `<button class="member" data-nav data-action="${type}:${item.id}" title="${item.desc}" aria-pressed="${shown.id===item.id}">${portraitCards(r,item,type)}
            <span>${item.name}</span>${shown.id===item.id?icon('check','picked'):''}</button>`).join('')}</div>
        <div class="locker-foot">
          <button class="btn shuffle" data-nav data-action="shuffle">${icon('dice')}随机搭配</button>
          <button class="btn primary" data-nav data-action="launch">${context?'确认配装':'接受委托'}${icon('next')}</button>
        </div>
      </div>
    </div>`
  }
  function paint(build){
    for(const c of document.querySelectorAll('[data-gun]')){
      const ctx=c.getContext('2d')
      ctx.translate(({blade:104,disc:130,pistol:123,hammer:105,rifle:91,katana:97,gauntlet:138,spear:80})[c.dataset.gun],139)
      drawActor(ctx,{kind:'hero',dir:1,role:build.role,weapon:c.dataset.gun,stage:1,attack:.35,windup:0,phase:1,hurt:0,x:0,y:0},0)
    }
  }
  window.Loadout={find,preset,random,drawWeapons,clean,face,badges,sets,tag,cards,layout,paint}
})();
