// Casual side activities in Neon Rift:
// 1. Pacifica Casino: Neon Dice (霓虹骰盅) & Cyber Blackjack (夜城 21 点)
// 2. Watson Ramen Stand (阿婆手工拉面 — real buffs + Nighthawk Bucket List #1)
// 3. Ember Pier Night Fishing (余烬码头夜钓 — timing reel bar for materials/gear/lore)
(() => {
  'use strict'

  const RAMEN_MENU = [
    {id:'ramen_tonkotsu', name:'老汤豚骨拉面', price:55,  desc:'真骨慢熬，绝非合成蛋白：最大生命 +20%，立刻补满回复针剂。', buff:{name:'豚骨拉面', hpPct:.20, atkPct:0,   poisePct:0,   runsLeft:3}},
    {id:'ramen_spicy',    name:'沃森爆辣牛肉面', price:75, desc:'热油花椒直冲神经：攻击力 +16%（持续 3 场探索）。',             buff:{name:'爆辣牛肉面', hpPct:.05, atkPct:.16, poisePct:0,   runsLeft:3}},
    {id:'ramen_special',  name:'阿婆深夜特供面', price:110, desc:'全料加蛋加叉烧：攻击 +12%、削韧 +25%、最大生命 +12%。',      buff:{name:'阿婆特供面', hpPct:.12, atkPct:.12, poisePct:.25, runsLeft:4}}
  ]

  const FISH_LOOT = [
    {tier:'common', name:'生锈义体鱼',     eddies:45,  mat:'scrap',   qty:3, lore:'连鱼都是半机械的，但这年头能咬钩就不错了。'},
    {tier:'common', name:'失落刷票主板',   eddies:65,  mat:'circuit', qty:3, lore:'七号线改造时掉进港口的旧电路板。'},
    {tier:'rare',   name:'荧光水母凝胶',   eddies:110, mat:'gel',     qty:3, lore:'码头深水里泛着蓝光的奇异生物凝胶，白芷最爱收这个。'},
    {tier:'rare',   name:'荒坂沉船合金块', eddies:145, mat:'alloy',   qty:2, lore:'三年前走私船沉没留下的高密度合金。'},
    {tier:'epic',   name:'漂流瓶·47号船票', eddies:220, mat:'neuro',   qty:2, lore:'密封瓶里一张未检票的纸质纪念票，上面写着：“明天见。”'}
  ]

  function rollDiceGame(bet, pick, rng = Math.random) {
    const d1 = 1 + Math.floor(rng() * 6)
    const d2 = 1 + Math.floor(rng() * 6)
    const sum = d1 + d2
    const isBig = sum >= 8
    const isSeven = sum === 7
    let mult = 0
    if (pick === 'seven' && isSeven) mult = 4
    else if (pick === 'big' && isBig) mult = 2
    else if (pick === 'small' && sum <= 6) mult = 2
    const win = bet * mult
    return {d1, d2, sum, mult, win, net: win - bet}
  }

  function drawCard(rng = Math.random) {
    const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
    const suits = ['♠', '♥', '♦', '♣']
    const rank = ranks[Math.floor(rng() * ranks.length)]
    const suit = suits[Math.floor(rng() * suits.length)]
    return {rank, suit, label: suit + rank}
  }

  function handValue(cards) {
    let total = 0, aces = 0
    for (const c of cards) {
      if (c.rank === 'A') { total += 11; aces++ }
      else if (['J', 'Q', 'K'].includes(c.rank)) total += 10
      else total += Number(c.rank)
    }
    while (total > 21 && aces > 0) { total -= 10; aces-- }
    return total
  }

  function rollFishCatch(accuracy, rng = Math.random) {
    // accuracy: 'perfect' | 'good' | 'miss'
    if (accuracy === 'miss') return null
    const r = rng()
    if (accuracy === 'perfect') {
      if (r < .35) return FISH_LOOT[4]
      if (r < .75) return FISH_LOOT[3]
      return FISH_LOOT[2]
    }
    if (r < .35) return FISH_LOOT[2]
    if (r < .70) return FISH_LOOT[1]
    return FISH_LOOT[0]
  }

  globalThis.Casual = {RAMEN_MENU, FISH_LOOT, rollDiceGame, drawCard, handValue, rollFishCatch}
})()
