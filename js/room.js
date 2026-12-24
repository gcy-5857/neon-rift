// One authoritative two-player run. The LAN server and the local keyboard mode
// both deliver the same messages to Room. Sockets and rendering stay outside.
;(() => {
  'use strict'
  const seats = ['p1','p2']
  const ballots = {route:['lab','rail'], judgment:['publish','deliver']}
  const fail = (send,message) => { send({type:'error',message}); return null }
  const axis = value => Number.isFinite(value) ? Math.min(1,Math.max(-1,value)) : 0
  const button = value => value===true || value===1
  // A snapshot repeats the latest press counters. A tap arriving together with
  // its release still reaches one simulation step. Repeated packets never
  // re-trigger that same press. Local callers can also send plain booleans.
  function pressed(p,data,key) {
    const n=data[key+'Id']
    const value=button(data[key])
    const numbered=Number.isSafeInteger(n)&&n>=0
    const fresh=numbered ? n>p.count[key] : value&&!p.down[key]
    if (fresh && numbered) p.count[key]=n
    p.down[key]=value
    return fresh
  }
  const challenges = {maxHit:'最强一击',bestCombo:'最高连击',echoes:'完美闪避',crits:'暴击次数'}
  const score = s => Math.round(s.damage + s.kills*40 + s.echoes*70 + s.healing*2 + s.bestCombo*6 + s.bounties*120)
  const byScore = (a,b) => b.score - a.score || a.id.localeCompare(b.id)
  const totals = (previous={}, current={}) => {
    const stats = {bestCombo: Math.max(previous.bestCombo||0,current.bestCombo||0)}
    for (const key of ['damage','kills','echoes','healing','bounties']) stats[key]=(previous[key]||0)+(current[key]||0)
    stats.score=score(stats)
    return stats
  }
  function loadout(data,old,id) {
    const name = typeof data.name==='string' ? data.name.trim().replace(/[^\p{L}\p{N}_ .·-]/gu,'') : ''
    const build = {name:Array.from(name).slice(0,12).join('') || old?.name || '信使 '+id.toUpperCase()}
    const roleChoice = data.role ?? old?.role ?? Battle.roles[0].id
    const role = Battle.roles.find(r=>r.id===roleChoice)
    if (!role) return null
    build.role = role.id
    const weaponChoice = data.weapon ?? old?.weapon ?? role.weapon
    if (!Battle.weapons.some(w=>w.id===weaponChoice)) return null
    build.weapon = weaponChoice
    const skillChoice = data.skill ?? old?.skill ?? role.skill
    if (!Battle.skills.some(s=>s.id===skillChoice)) return null
    // Enforce character-exclusive skill pair; fall back to role default on role switch.
    build.skill = role.skills.includes(skillChoice) ? skillChoice : role.skill
    return build
  }
  function prepare(p,build) {
    const maxHp = Battle.maxHpFor(build.role)
    p.build = {...build,hp:maxHp,maxHp,chips:[],fortune:'base',roll:0}
    p.stats = totals()
    p.ready = false
    p.crowns = 0
    p.input = {}
    p.offer = []
    p.vote = p.picked = ''
  }
  // Actions may hold private simulation state, including sets of actors. Only
  // send the fields the sprite, aiming beam and dash trails need.
  function actor(a) {
    const {action,...data}=a
    if (action) {
      const {type,mode,dx,dy,aimX,aimY,elapsed,duration}=action
      data.action={type,mode,dx,dy,aimX,aimY,elapsed,duration}
    } else data.action=null
    return data
  }

  class Room {
    constructor({code='LOCAL',invite=''}={}) {
      this.code=code
      this.invite=invite
      this.players=[]
      this.reset()
    }
    get host() { return this.players[0]?.id }
    reset() {
      this.phase='lobby'
      this.room='gate'
      this.battle=null
      this.events=[]
      this.time=this.deadline=this.round=this.rounds=0
      this.leader=this.ending=''
      this.remaining=Object.keys(challenges)
      this.bounty=null
      for (const p of this.players) prepare(p,loadout({},p.build,p.id))
    }
    join(data,send) {
      if (this.phase!=='lobby') return fail(send,'行动已经开始，请等下一局。')
      const id=seats.find(seat=>!this.players.some(p=>p.id===seat))
      if (!id) return fail(send,'双人房间已满。')
      const build=loadout(data,null,id)
      if (!build) return fail(send,'请重新选择角色、武器和技能。')
      const p={id,send}
      prepare(p,build)
      this.players.push(p)
      send({type:'joined',id,code:this.code})
      this.state()
      return id
    }
    leave(id) {
      const i=this.players.findIndex(p=>p.id===id)
      if (i<0) return
      const [gone]=this.players.splice(i,1)
      if (!this.players.length) return
      const unit=this.unit(id)
      if (unit) unit.hero.hp=0
      this.broadcast({type:'notice',message:gone.build.name+' 已离开。'+(i===0?'你已成为房主。':'')})
      this.advance()
    }
    unit(id) { return this.battle?.players.find(p=>p.id===id) }
    broadcast(message) {
      for (const p of this.players) p.send(message)
    }
    summary() {
      const players=this.players.map(p=>{
        const unit=this.unit(p.id)
        const {name,role,weapon,skill,chips,fortune,roll,hp,maxHp}=p.build
        const {id,ready,picked,vote,crowns}=p
        return {id,name,role,weapon,skill,chips:[...chips],fortune,roll,hp:unit?.hero.hp??hp,
          maxHp:unit?.hero.maxHp??maxHp??Battle.maxHpFor(role),
          ready,offer:[...p.offer],picked,vote,crowns,...totals(p.stats,unit)}
      })
      const ranking=[...players].sort(byScore).map(p=>p.id)
      return {players,ranking,room:this.room,time:this.time+(this.battle?.time||0)}
    }
    state() {
      const {code,host,invite,phase,leader,ending,round,rounds,deadline}=this
      this.broadcast({type:'state',code,host,invite,phase,leader,ending,round,rounds,deadline,bounty:this.bounty,...this.summary()})
    }
    receive(id,data) {
      const p=this.players.find(p=>p.id===id)
      if (!p || !data || typeof data!=='object') return
      const error=msg=>fail(p.send,msg)
      if (data.type==='input') {
        if (this.phase!=='battle'||(data.room!==undefined&&data.room!==this.room)) return
        if (data.seq!==undefined) {
          if (!Number.isSafeInteger(data.seq)||data.seq<=p.seq) return
          p.seq=data.seq
        }
        const jump=pressed(p,data,'jump')
        const heavy=pressed(p,data,'heavy')
        if (!button(data.heavy)||heavy) p.staleHeavy=false
        // Keep edge-triggered inputs through a network burst until the next tick.
        p.input={x:axis(data.x),y:axis(data.y),attack:button(data.attack),
          jump:!!p.input.jump||jump,heavy:!p.staleHeavy&&button(data.heavy),
          dash:!!p.input.dash||button(data.dash),skill:!!p.input.skill||button(data.skill)}
        p.tap ||= p.input.attack
        p.heavyTap ||= heavy
        p.inputStamp=this.battle.time
        return
      }
      if (data.type==='leave') return this.leave(id)
      if (this.phase==='lobby') {
        if (data.type==='config') {
          const build=loadout(data,p.build,id)
          if (!build) return error('无效的配装。')
          prepare(p,build)
        } else if (data.type==='ready') p.ready=data.ready===true
        else if (data.type==='start') {
          if (this.host!==id) return error('仅房主可以开始行动。')
          if (this.players.length!==2) return error('还需要一名队友。')
          if (!this.players[1].ready) return error('请等待队友准备。')
          for (const q of this.players) q.build=Loot.start({...q.build})
          return this.enter('gate')
        } else return error('大厅中无法进行此操作。')
        return this.state()
      }
      if (this.phase==='loot'&&!p.picked) {
        if (data.type==='pick') {
          if (!p.offer.includes(data.id)) return error('请从本次补给中选择。')
          this.pick(p,data.id)
          return this.advance()
        }
        if (data.type==='reroll') {
          if (!(p.build.roll>0)) return error('重抽次数不足。')
          p.build.roll--
          p.offer=Loot.offer(p.build,p.offer)
          return this.state()
        }
      }
      if (data.type==='vote' && ballots[this.phase]?.includes(data.id)) {
        p.vote=data.id
        return this.advance()
      }
      if (this.phase==='result' && data.type==='again' && id===this.host) {
        this.reset()
        return this.state()
      }
      error('当前阶段无法进行此操作。')
    }
    enter(room) {
      this.room=room
      this.phase='battle'
      this.deadline=0
      this.events=[]
      const [key]=this.remaining.splice(Math.floor(Math.random()*this.remaining.length),1)
      this.bounty={key,name:challenges[key],winner:'',values:{}}
      const players=this.players.map(p=>{
        p.vote=p.picked=''
        p.offer=[]
        p.input={}
        p.count={jump:0,heavy:0}
        p.down={}
        p.seq=-1
        p.tap=p.heavyTap=p.staleHeavy=false
        p.inputStamp=0
        return {...p.build,id:p.id}
      })
      this.battle=new Battle({room,players,seed:Math.floor(Math.random()*4294967296),onEvent:e=>this.events.push(e)})
      this.state()
      this.frame()
    }
    frame() {
      const b=this.battle
      const {key}=this.bounty
      this.bounty={...this.bounty,values:Object.fromEntries(this.players.map(p=>[p.id,this.unit(p.id)[key]]))}
      const players=this.players.map(p=>{
        const {id,hero,combo,comboLife,bestCombo,damage,kills,echoes,healing}=this.unit(p.id)
        return {id,name:p.build.name,hero:actor(hero),combo,comboLife,bestCombo,damage,kills,echoes,healing}
      })
      const {room,time,wave,waves,status,kills,freeze}=b
      const battle={room,time,wave,waves,status,kills,freeze,players,
        hero:players[0].hero,combo:players[0].combo,comboLife:players[0].comboLife,bestCombo:players[0].bestCombo,
        enemies:b.enemies.map(actor),zones:b.zones,projectiles:b.projectiles,turrets:b.turrets||[],fields:b.fields||[]}
      this.broadcast({type:'frame',battle,bounty:this.bounty,events:this.events.splice(0),...this.summary()})
    }
    step(dt) {
      if (this.phase==='battle') {
        const inputs={}
        for (const p of this.players) {
          if (this.battle.time-p.inputStamp>.5) {
            if (p.input.heavy) p.staleHeavy=true
            p.input={}
            p.down.jump=false
            p.tap=p.heavyTap=false
          }
          inputs[p.id]={...p.input,attack:p.input.attack||p.tap,heavy:!!(p.input.heavy||p.heavyTap)}
          p.input.dash=p.input.skill=p.input.jump=p.heavyTap=p.tap=false
        }
        this.battle.step(dt,inputs)
        this.frame()
        if (this.battle.status!=='active') this.finish()
      } else if (this.deadline && Date.now()>=this.deadline) this.advance(true)
    }
    finish() {
      const b=this.battle
      const won=b.status==='won'
      this.time+=b.time
      const scores=[]
      if (won && this.players.length===2) {
        const {p1,p2}=this.bounty.values
        if (p1!==p2) this.bounty={...this.bounty,winner:p1>p2?'p1':'p2'}
      }
      for (const p of this.players) {
        const unit=this.unit(p.id)
        unit.bounties=Number(this.bounty.winner===p.id)
        scores.push({id:p.id,...totals({},unit)})
        p.stats=totals(p.stats,unit)
        const {hp,maxHp}=unit.hero
        p.build.hp=hp
        if (won && this.room!=='core') p.build.hp=Math.min(maxHp,(hp>0?hp+20:45)+(this.room==='lab'?35:0))
      }
      this.battle=null
      if (!won) return this.result('lost')
      this.leader=scores.sort(byScore)[0].id
      const winner=this.players.find(p=>p.id===this.leader)
      winner.crowns++
      if (this.room==='core') return this.ballot('judgment')
      winner.build.roll++
      this.rounds=this.room==='rail'?2:1
      this.loot(1)
    }
    loot(round) {
      this.phase='loot'
      this.round=round
      this.deadline=Date.now()+60000
      for (const p of this.players) {
        p.picked=''
        p.offer=Loot.offer(p.build)
      }
      this.state()
    }
    pick(p,id) {
      p.build=Loot.award(p.build,id)
      p.picked=id
    }
    ballot(phase) {
      this.phase=phase
      this.deadline=Date.now()+60000
      for (const p of this.players) p.vote=''
      this.state()
    }
    advance(expired=false) {
      if (this.phase==='loot') {
        if (expired) for (const p of this.players) if (!p.picked) this.pick(p,p.offer[0])
        if (this.players.every(p=>p.picked)) {
          if (this.round<this.rounds) return this.loot(this.round+1)
          if (this.room==='gate') return this.ballot('route')
          return this.enter('core')
        }
      }
      if (ballots[this.phase] && (expired||this.players.every(p=>p.vote))) {
        // Two seats. First non-empty vote wins, giving the host tie priority.
        const choice=this.players.find(p=>p.vote)?.vote || ballots[this.phase][0]
        if (this.phase==='route') return this.enter(choice)
        return this.result(choice)
      }
      this.state()
    }
    result(ending) {
      this.phase='result'
      this.ending=ending
      this.deadline=0
      this.state()
    }
  }
  globalThis.Room=Room
})()
