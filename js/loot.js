(()=>{
  'use strict'
  // The same draw rules run in the browser for solo/couch play, and on the host for online play.
  const tiers=['common','rare','epic','legend']
  const names=['普通','稀有','史诗','传说']
  const fortunes={
    base:{name:'夜班常客',chance:60,tier:'common',desc:'随机芯片 ×1，重抽 1 次',weights:[46,33,17,4]},
    glow:{name:'幸运信标',chance:26,tier:'rare',desc:'稀有起步，重抽 2 次',weights:[32,37,24,7]},
    fever:{name:'过载狂欢',chance:11,tier:'epic',desc:'史诗和稀有各 1 枚，每手保底史诗',weights:[23,34,32,11]},
    jackpot:{name:'天选之夜',chance:3,tier:'legend',desc:'双传说开局，每手保底传说，重抽 3 次',weights:[10,25,44,21]}
  }
  const item=id=>Battle.chips.find(c=>c.id===id)
  const tierName=id=>names[tiers.indexOf(id)]
  const random=(list,rng)=>list[Math.floor(rng()*list.length)]
  function roll(weights,rng){
    let target=rng()*weights.reduce((sum,w)=>sum+w,0)
    for(let i=0;i<weights.length;i++){
      target-=weights[i]
      if(target<0)return i
    }
    return weights.length-1
  }
  function pick(pool,tier,rng){
    // Exhausted tiers fall back to a lower tier before looking higher.
    const order=[tier,...tiers.slice(0,tiers.indexOf(tier)).reverse(),...tiers.slice(tiers.indexOf(tier)+1)]
    for(const t of order){
      const candidates=pool.filter(c=>c.tier===t)
      if(candidates.length)return random(candidates,rng).id
    }
    throw new Error('芯片池为空')
  }
  function start(build,rng=Math.random){
    const rift=build?.difficulty==='rift'||build?.contract==='rift'
    const keys=Object.keys(fortunes).filter(k=>!rift||k!=='jackpot')
    const fortune=keys[roll(keys.map(k=>fortunes[k].chance),rng)]
    const chips=[pick(Battle.chips,fortunes[fortune].tier,rng)]
    const maxHp=Battle.maxHpFor(build?.role)
    const load={...build,chips,fortune,hp:maxHp,maxHp,roll:{base:1,glow:2,fever:2,jackpot:3}[fortune]}
    if(fortune==='fever'||fortune==='jackpot'){
      chips.push(pick(Battle.chips.filter(c=>!chips.includes(c.id)),fortune==='jackpot'?'legend':'rare',rng))
    }
    return load
  }
  function offer(build,omit=[],rng=Math.random){
    const available=Battle.chips.filter(c=>!build.chips.includes(c.id))
    const meter=fortunes[build.fortune]||fortunes.base
    const gold=rng()<.02
    const picks=[]
    for(let i=0;i<3;i++){
      const floor=i===0&&['legend','epic'].includes(meter.tier)?tiers.indexOf(meter.tier):0
      const target=gold?3:Math.max(floor,roll(meter.weights,rng))
      const left=available.filter(c=>!picks.includes(c.id))
      const fresh=left.filter(c=>!omit.includes(c.id))
      // A guaranteed tier takes precedence when a reroll has exhausted all fresh legends.
      const pool=fresh.some(c=>tiers.indexOf(c.tier)>=floor)?fresh:left
      picks.push(pick(pool,tiers[target],rng))
    }
    return picks
  }
  function award(build,id){
    if(!item(id)||build.chips.includes(id))return build
    return {...build,chips:[...build.chips,id]}
  }
  const sets=ids=>(Battle.sets||[]).filter(s=>s.ids.every(id=>ids.includes(id)))
  globalThis.Loot={start,offer,award,sets,fortunes,tierName}
})();
