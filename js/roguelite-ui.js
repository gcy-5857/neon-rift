// Full Roguelite Controller & UI for 《霓虹断层 · NEON RIFT》
// Lost Castle 2.5D perspective + Soul Knight loop + 6-Tier Rarity & 8-Faction Build Synergies.
(() => {
  'use strict'
  const $ = sel => document.querySelector(sel)
  const clean = Loadout.clean

  class RogueliteUI {
    constructor(ctx) {
      Object.assign(this, ctx)
      this.run = null
      this.codexTab = 'weapons'
      this.pendingReplace = null
      this.entryGrace = 0
      this.doorHold = 0
      this.nearItem = null
      this.mapExpanded = false
    }

    get meta() { return Roguelite.ensureMeta(this.db) }

    handles(page) {
      return ['rl-lobby','rl-battle','rl-chips','rl-merchant','rl-forge','rl-pause','rl-portal','rl-result','rl-codex'].includes(page)
    }

    // ===================== 1. SIMPLIFIED EMBER BAR LOBBY =====================
    openLobby() {
      const m = this.meta
      const selId = m.selectedRole || 'ronin'
      const role = Battle.roles.find(r => r.id === selId) || Battle.roles[0]
      const st = Roguelite.ROLE_STARTERS[role.id]
      const wTpl = Roguelite.weaponOf(st.weapon)
      const sTpl = Roguelite.skillOf(st.skill)
      const unlocked = m.unlockedRoles.includes(role.id)
      const saved = m.save

      const rosterHTML = Battle.roles.map(r => {
        const rs = Roguelite.ROLE_STARTERS[r.id]
        const own = m.unlockedRoles.includes(r.id)
        const active = r.id === role.id
        return `<button class="rl-char${active ? ' is-selected' : ''}${own ? '' : ' is-locked'}" style="--tone:${r.color}" data-nav data-action="rl:pick:${r.id}">
          ${Loadout.face(r.id)}
          <div class="rl-char-info">
            <strong>${r.alias}</strong>
            <small>${own ? r.name : `💎 ${rs.cost}`}</small>
          </div>
        </button>`
      }).join('')

      const cx = m.codex
      const totalDisc = Object.keys(cx.weapons).length + Object.keys(cx.skills).length + Object.keys(cx.chips).length + cx.combos.length

      this.panel('rl-lobby', `EMBER LOUNGE　/　💎 ${m.gems} 宝石`, '选择出战角色', `
        <div class="rl-lobby-grid">
          <div class="rl-hero-preview" style="--tone:${role.color}">
            <div class="rl-hp-head">
              ${Loadout.face(role.id)}
              <div>
                <small style="color:${role.color}">${role.name} · HP ${role.hp}</small>
                <h3>${role.alias}</h3>
                <p>${role.desc}</p>
              </div>
            </div>
            <div class="rl-starter-row">
              <div class="rl-starter-card">
                ${ItemIcons.slotHTML('weapon', wTpl.id, 1, 'sm')}
                <div>
                  <small>初始武器 ${ItemIcons.badgeHTML(wTpl.faction, true)}</small>
                  <b>${wTpl.name}</b>
                  <span>${wTpl.perk}</span>
                </div>
              </div>
              <div class="rl-starter-card">
                ${ItemIcons.slotHTML('skill', sTpl.id, 1, 'sm')}
                <div>
                  <small>初始技能核心 ${sTpl.factions.map(f => ItemIcons.badgeHTML(f, true)).join('')}</small>
                  <b>${sTpl.name}</b>
                  <span>${sTpl.desc}</span>
                </div>
              </div>
            </div>
            <div class="rl-lobby-cta">
              ${unlocked
                ? `${saved ? `<button class="btn" data-action="rl:continue">继续上次冒险 (第 ${saved.region + 1} 区)</button>` : ''}
                   <button class="btn primary" data-nav data-action="rl:start">出发进入七号站 →</button>`
                : `<button class="btn primary" data-nav data-action="rl:unlock:${role.id}" ${m.gems < st.cost ? 'disabled' : ''}>消耗 💎 ${st.cost} 宝石解锁 ${role.alias}</button>`}
            </div>
          </div>
          <div class="rl-roster-col">
            <div class="rl-roster-head">
              <small>4 位初始角色 · 4 位宝石解锁</small>
              <button class="btn sm" data-action="rl:codex:weapons">图鉴 ${totalDisc}/120</button>
            </div>
            <div class="rl-roster-grid">${rosterHTML}</div>
          </div>
        </div>
        <div class="footer">
          <small>操作：WASD 移动 · J 攻击 · L/空格 翻滚 · K 技能 · Q 道具 · E 拾取</small>
          <div>
            ${this.btn('duo', '双人行动', 'team')}
            ${this.btn('title', '返回封面', 'back')}
          </div>
        </div>`, true, 0)
    }

    // ===================== 2. RUN START / CONTINUE / ROOM ENTRY =====================
    startRun() {
      const m = this.meta
      const roleId = m.unlockedRoles.includes(m.selectedRole) ? m.selectedRole : 'ronin'
      this.run = Roguelite.startNewRun(roleId, Date.now())
      const role = Battle.roles.find(r => r.id === roleId) || Battle.roles[0]
      this.run.hp = role.hp
      m.runs = (m.runs || 0) + 1
      Roguelite.recordCodex(m, this.run)
      this.saveRun()
      this.enterRoom('start', null, true)
    }

    continueRun() {
      if (!this.meta.save) return this.startRun()
      this.run = JSON.parse(JSON.stringify(this.meta.save))
      if (this.run.pendingOffers?.length) {
        this.openChipDraft(this.run.pendingOffers)
      } else {
        this.enterRoom(this.run.map.current, null, false)
      }
    }

    saveRun() {
      this.meta.save = this.run ? JSON.parse(JSON.stringify(this.run)) : null
      this.persist()
    }

    enterRoom(roomId, fromDir = null, isNewRegion = false) {
      const run = this.run
      if (!run) return
      const map = run.map
      const node = map.rooms[roomId] || map.rooms.start
      map.current = node.id
      node.visited = true
      this.mapExpanded = false
      this.entryGrace = .55
      this.doorHold = 0
      this.nearItem = null

      const build = Roguelite.computeBuild(run)
      const wave = node.cleared ? [] : (node.wave || []).slice()
      const sp = StationMap.entrySpawn(node, fromDir)

      const runCfg = {
        role: run.role,
        weapon: build.weaponBase,
        skill: build.skillId,
        chips: [],
        hp: run.hp,
        room: node.kind === 'boss' ? 'core' : 'gate',
        rlRun: run,
        rlNode: node,
        rlMap: map
      }
      const opts = {
        width: node.width || 1760,
        customWave: wave,
        elite: !!node.elite,
        explore: true,
        roguelite: true,
        rlBuild: build,
        mobScale: map.mobScale || 1,
        cheatDeathAvail: run.cheatUsedRegion !== run.region,
        bossKind: node.bossKind || 'zero',
        spawnX: sp.x,
        spawnY: sp.y,
        spawnDir: sp.dir
      }
      this.startBattle(runCfg, opts)
      // Restore previously dropped items in this room if any
      const b = this.getBattle()
      if (b && node.floorDrops?.length) b.drops = node.floorDrops.slice()

      const arena = this.getArena()
      if (arena) {
        if (isNewRegion) {
          const reg = Roguelite.REGIONS[run.region] || Roguelite.REGIONS[0]
          const title = run.loop > 0 ? `深渊轮回 +${run.loop} · ${reg.name}` : `第 ${run.region + 1} 区 · ${reg.name}`
          const sub = run.region === 0 && !run.loop
            ? '七号站将在午夜断电。拿起武器，杀穿四区直面亚当重锤。'
            : reg.sub
          arena.message(title, sub, 3.0, reg.color)
        } else if (node.kind === 'boss' && !node.cleared) {
          arena.message(node.name, node.bossLine || '迎战区域首领！', 3.4, '#ff4d6a')
        }
      }
      this.renderMinimap()
      this.saveRun()
    }

    // ===================== 3. IN-BATTLE TICK, LOOT & INTERACTIONS =====================
    onEvent(e, battle, arena) {
      const run = this.run
      if (!run) return
      if (e.type === 'kill') {
        run.kills = (run.kills || 0) + 1
        const build = battle.rlBuild || Roguelite.computeBuild(run)
        // Spawn physical coins & occasional health orb or weapon drop on the ground!
        const coinVal = Math.round((e.target === 'boss' ? 45 : 7 + Math.floor(Math.random() * 6)) * (build.goldScale || 1))
        const coinCount = e.target === 'boss' ? 5 : 2
        for (let i = 0; i < coinCount; i++) {
          battle.drops.push({
            kind:'coin', amount:Math.max(1, Math.round(coinVal / coinCount)),
            x:Math.max(90, Math.min(battle.width - 90, e.x + (Math.random() - .5) * 90)),
            y:Math.max(440, Math.min(620, e.y + (Math.random() - .5) * 50))
          })
        }
        if (e.target === 'boss' || Math.random() < .18) {
          battle.drops.push({
            kind:'heal', amount:Math.round(battle.hero.maxHp * .20),
            x:Math.max(90, Math.min(battle.width - 90, e.x + 28)),
            y:Math.max(440, Math.min(620, e.y + 12))
          })
        }
        // Weapon or skill core drop!
        if (e.target === 'boss') {
          const reg = Roguelite.REGIONS[run.region] || Roguelite.REGIONS[0]
          const bonus = Math.random() < .15 ? 1 : 0
          const wDrop = Roguelite.rollWeaponDrop(run.region, run.loop, Math.random, Math.min(6, reg.bossMinTier + run.loop), Math.min(6, reg.bossMaxTier + bonus + run.loop))
          const sDrop = Roguelite.rollSkillDrop(run.role, run.region, run.loop, Math.random, Math.min(6, reg.bossMinTier + run.loop))
          this.dropOnFloor(battle, arena, e.x - 45, e.y, wDrop)
          this.dropOnFloor(battle, arena, e.x + 45, e.y, sDrop)
        } else if (Math.random() < .17) {
          const drop = Math.random() < .72
            ? Roguelite.rollWeaponDrop(run.region, run.loop, Math.random)
            : Roguelite.rollSkillDrop(run.role, run.region, run.loop, Math.random)
          this.dropOnFloor(battle, arena, e.x, e.y, drop)
        }
      } else if (e.type === 'room_clear' || e.type === 'won') {
        const node = run.map.rooms[run.map.current]
        if (node && !node.cleared) {
          node.cleared = true
          run.roomsCleared = (run.roomsCleared || 0) + 1
          run.hp = Math.max(1, battle.hero.hp)
          run.bestCombo = Math.max(run.bestCombo || 0, battle.bestCombo || 0)
          // Auto-repair chip room heal
          const build = battle.rlBuild || Roguelite.computeBuild(run)
          if (build.mods?.roomHeal) {
            battle.heal(battle.players[0], battle.players[0], Math.round(build.mods.roomHeal))
            run.hp = battle.hero.hp
          }
          if (node.kind === 'boss') {
            node.looted = true
            this.renderMinimap()
            this.saveRun()
            arena?.message('首领击破！', '拾取掉落后，走入右侧传送门前往下一区域', 3.4, '#4be08a')
          } else if ((node.kind === 'combat' || node.kind === 'elite') && !node.looted) {
            node.looted = true
            const offers = Roguelite.offerChips(run)
            run.pendingOffers = offers
            this.saveRun()
            this.openChipDraft(offers)
          }
        }
      } else if (e.type === 'lost') {
        this.finishRun(false)
      }
    }

    dropOnFloor(battle, arena, x, y, item) {
      const fx = Math.max(110, Math.min(battle.width - 110, x))
      const fy = Math.max(445, Math.min(615, y))
      battle.drops.push({...item, x:fx, y:fy})
      if (item.rarity >= 6) {
        arena?.event({type:'mythic_flash', x:fx, y:fy})
        this.triggerSlowMo?.(.30)
      } else if (item.rarity >= 5) {
        arena?.jolt(5, 0, 0)
        this.sfx('pulse', {rate:1.35})
      }
    }

    step(dt, battle, arena, useTap, itemTap) {
      const run = this.run
      if (!run || !battle || !arena) return false
      run.time = (run.time || 0) + dt
      run.hp = Math.max(0, battle.hero.hp)
      if (!battle.cheatDeathAvail && run.cheatUsedRegion !== run.region) run.cheatUsedRegion = run.region

      if (itemTap) this.useConsumable(battle, arena)

      const h = battle.hero
      const node = run.map.rooms[run.map.current]
      if (!node) return false

      // Auto-magnetize nearby coins & health orbs
      for (let i = battle.drops.length - 1; i >= 0; i--) {
        const d = battle.drops[i]
        if (d.kind !== 'coin' && d.kind !== 'heal') continue
        const dist = Math.hypot(h.x - d.x, (h.y - d.y) * 1.4)
        if (dist < 135) {
          d.x += (h.x - d.x) * Math.min(1, dt * 11)
          d.y += (h.y - d.y) * Math.min(1, dt * 11)
        }
        if (dist < 42) {
          if (d.kind === 'coin') {
            run.gold = (run.gold || 0) + (d.amount || 5)
            this.sfx('select', {rate:1.3})
          } else {
            battle.heal(battle.players[0], battle.players[0], d.amount || 20)
            run.hp = battle.hero.hp
          }
          battle.drops.splice(i, 1)
        }
      }

      // Check nearest interactive thing (Ground weapon/skill -> Treasure -> Merchant -> Forge -> Boss Portal)
      let prompt = '', touchLabel = '', action = null
      let bestDist = 115
      for (const d of battle.drops) {
        if (d.kind !== 'weapon' && d.kind !== 'skill') continue
        const dist = Math.hypot(h.x - d.x, (h.y - d.y) * 1.5)
        if (dist < bestDist) {
          bestDist = dist
          const rar = Roguelite.rarityOf(d.rarity)
          const label = d.kind === 'weapon'
            ? `[${rar.name}] ${Roguelite.weaponOf(d.id).name}（${Roguelite.weaponOf(d.id).perk}）`
            : `[${rar.name}] ${Roguelite.skillOf(d.id).name}${run.skillCore?.id === d.id ? ' · 同名升阶 +1!' : ''}`
          prompt = `${this.touch ? '点拾取' : '按 E 拾取'} ${label}`
          touchLabel = '拾取'
          action = () => this.pickupDrop(battle, arena, d)
        }
      }

      if (!action) {
        const midX = Math.round((battle.width || 1680) * .52), midY = 515
        if (node.kind === 'treasure' && !node.looted && Math.hypot(h.x - midX, h.y - midY) < 115) {
          prompt = `${this.touch ? '点开箱' : '按 E'} 开启秘密宝箱`
          touchLabel = '开箱'
          action = () => {
            node.looted = true
            const drop = node.chestDrop || Roguelite.rollWeaponDrop(run.region, run.loop)
            this.dropOnFloor(battle, arena, midX, midY + 42, drop)
            this.sfx('pulse')
            this.saveRun()
          }
        } else if (node.kind === 'merchant' && Math.hypot(h.x - midX, h.y - midY) < 115) {
          prompt = `${this.touch ? '点商店' : '按 E'} 打开黑市商人`
          touchLabel = '商店'
          action = () => this.openMerchant(node)
        } else if (node.kind === 'forge' && Math.hypot(h.x - midX, h.y - midY) < 115) {
          prompt = `${this.touch ? '点熔炉' : '按 E'} 使用义体熔炉`
          touchLabel = '熔炉'
          action = () => this.openForge()
        } else if (node.kind === 'boss' && !battle.enemies.length) {
          const px = Math.round((battle.width || 1880) * .84), py = 525
          if (Math.hypot(h.x - px, h.y - py) < 115) {
            prompt = run.region >= 3
              ? `${this.touch ? '点传送' : '按 E'} 终局结算或进入深渊轮回`
              : `${this.touch ? '点传送' : '按 E'} 进入下一区域`
            touchLabel = '传送'
            action = () => this.enterPortal()
          }
        }
      }

      arena.nearPrompt = prompt
      const useBtn = $('[data-touch=use]')
      if (useBtn) { useBtn.hidden = !touchLabel; if (touchLabel) useBtn.textContent = touchLabel }
      if (useTap && action) { action(); return true }

      // Room doorway transitions (when cleared)
      if (this.entryGrace > 0) this.entryGrace -= dt
      if (!battle.enemies.length && this.entryGrace <= 0) {
        const dir = StationMap.checkExitTrigger(node, h)
        if (dir && node.exits[dir]) {
          this.doorHold += dt
          if (this.doorHold >= .14) {
            node.floorDrops = battle.drops.filter(d => d.kind === 'weapon' || d.kind === 'skill')
            this.enterRoom(node.exits[dir], dir, false)
            return true
          }
        } else this.doorHold = 0
      }
      return false
    }

    pickupDrop(battle, arena, drop) {
      const run = this.run
      const idx = battle.drops.indexOf(drop)
      if (idx >= 0) battle.drops.splice(idx, 1)
      if (drop.kind === 'weapon') {
        const old = Roguelite.equipWeapon(run, drop)
        if (old) battle.drops.push({...old, x:Math.max(100, Math.min(battle.width - 100, battle.hero.x - battle.hero.dir * 52)), y:battle.hero.y + 8})
        this.sfx('select', {rate:1.25})
        this.notice(`装备武器：[${Roguelite.rarityOf(drop.rarity).name}] ${Roguelite.weaponOf(drop.id).name}`)
      } else if (drop.kind === 'skill') {
        const res = Roguelite.equipOrUpgradeSkill(run, drop)
        if (res.dropped) battle.drops.push({...res.dropped, x:Math.max(100, Math.min(battle.width - 100, battle.hero.x - battle.hero.dir * 52)), y:battle.hero.y + 8})
        this.sfx('pulse', {rate:1.2})
        this.notice(res.upgraded
          ? `同名升阶！${Roguelite.skillOf(res.skill.id).name} → ${Roguelite.rarityOf(res.skill.rarity).name}`
          : `装备技能核心：[${Roguelite.rarityOf(drop.rarity).name}] ${Roguelite.skillOf(drop.id).name}`)
      }
      this.syncBuildAfterChange(battle, arena)
    }

    syncBuildAfterChange(battle, arena) {
      const run = this.run
      const build = Roguelite.computeBuild(run)
      if (battle) battle.applyRogueliteBuild(build)
      const {newCombos} = Roguelite.recordCodex(this.meta, run)
      // Announce any newly activated synergy combo in this run!
      for (const cb of build.combos) {
        if (!run.seenCombos.includes(cb.id)) {
          run.seenCombos.push(cb.id)
          arena?.message(`⚡ 联动激活 · ${cb.name}`, cb.desc, 2.8, '#4be08a')
          this.sfx('pulse', {rate:1.35})
        }
      }
      if (newCombos.length) this.notice(`图鉴收录新联动：${newCombos.map(c => c.name).join('、')}`)
      this.saveRun()
    }

    useConsumable(battle, arena) {
      const run = this.run
      if (!run || !battle || battle.status !== 'active') return
      if ((run.itemQty || 0) <= 0) { this.notice('道具已用完，可在商人房补充'); return }
      if (battle.useItem(run.item)) {
        run.itemQty--
        run.hp = battle.hero.hp
        const it = Roguelite.itemOf(run.item)
        this.notice(`使用 ${it.name}（剩余 ${run.itemQty}）`)
        const btn = $('[data-touch=flask]')
        if (btn) btn.textContent = `${it.name.slice(0, 2)} ${run.itemQty}`
        this.saveRun()
      } else this.notice('当前生命已满')
    }

    // ===================== 4. CHIP 3-PICK-1, MERCHANT, FORGE & PORTAL =====================
    openChipDraft(offers) {
      const run = this.run
      const curBuild = Roguelite.computeBuild(run)
      const full = run.chips.length >= 6

      const cardsHTML = offers.map((of, i) => {
        const tpl = Roguelite.chipOf(of.id)
        const rar = Roguelite.rarityOf(of.rarity)
        const owned = run.chips.find(c => c.id === of.id)
        const nextTier = owned ? Math.min(6, Math.max(owned.rarity, of.rarity) + 1) : of.rarity
        // Preview if picking activates new bond or combo
        const simRun = {...run, chips: owned ? run.chips.map(c => c.id === of.id ? {...c, rarity:nextTier} : c) : [...run.chips, {id:of.id, rarity:of.rarity}]}
        const simBuild = Roguelite.computeBuild(simRun)
        const newCombo = simBuild.combos.find(c => !curBuild.comboIds.includes(c.id))
        const hitBond = tpl.factions.find(f => {
          const prev = curBuild.bonds[f] || 0, next = simBuild.bonds[f] || 0
          return (prev < 2 && next >= 2) || (prev < 4 && next >= 4) || (prev < 6 && next >= 6)
        })
        const tagLine = owned
          ? `<span class="rl-upgrade-tag">同名合并 → ${Roguelite.rarityOf(nextTier).name}!</span>`
          : newCombo
            ? `<span class="rl-combo-tag">⚡ 激活联动：${newCombo.name}</span>`
            : hitBond
              ? `<span class="rl-bond-tag">触发 ${Roguelite.factionOf(hitBond).name} 羁绊 (${simBuild.bonds[hitBond]})</span>`
              : `<span class="rl-rar-tag" style="color:${rar.color}">${rar.name} · 效果 ×${rar.chipMult}</span>`

        return `<button class="rl-offer-card r-${rar.id}" style="--rc:${rar.color}" data-nav data-action="rl:pick-chip:${i}">
          <div class="rl-oc-top">
            ${ItemIcons.slotHTML('chip', tpl.id, of.rarity)}
            <div class="rl-oc-factions">${tpl.factions.map(f => ItemIcons.badgeHTML(f, true)).join('')}</div>
          </div>
          <h3>${tpl.name}</h3>
          <p>${tpl.desc}</p>
          ${tagLine}
        </button>`
      }).join('')

      const replaceHTML = this.pendingReplace != null ? `
        <div class="rl-replace-bar">
          <p class="tip">芯片槽已满 (6/6)：点击下方一枚现有芯片将其替换为「${Roguelite.chipOf(offers[this.pendingReplace].id).name}」</p>
          <div class="rl-chip-strip">${run.chips.map((c, idx) => `
            <button class="rl-mini-chip r-${Roguelite.rarityOf(c.rarity).id}" style="--rc:${Roguelite.rarityOf(c.rarity).color}" data-action="rl:replace-chip:${idx}">
              ${ItemIcons.slotHTML('chip', c.id, c.rarity, 'xs')}
              <span>${Roguelite.chipOf(c.id).name}</span>
            </button>`).join('')}
          </div>
        </div>` : ''

      this.panel('rl-chips', `ROOM CLEAR　/　芯片槽 ${run.chips.length} / 6`, '选择一枚芯片', `
        <p class="story">捡到同名芯片会自动合并升阶；凑齐 2 / 4 / 6 同流派自动激活羁绊与组合联动。</p>
        <div class="rl-offers-grid">${cardsHTML}</div>
        ${replaceHTML}
        <div class="footer">
          <small>${full ? '槽位已满：点选新芯片后可替换旧槽，或跳过领取 +25 金币' : '装备后本局持续生效'}</small>
          <button class="btn" data-action="rl:skip-chip">跳过 (+25 金币)</button>
        </div>`, false, 0)
    }

    pickChipOffer(idx, replaceIdx = -1) {
      const run = this.run
      const offers = run?.pendingOffers
      if (!offers || !offers[idx]) return
      const of = offers[idx]
      const owned = run.chips.find(c => c.id === of.id)
      if (!owned && run.chips.length >= 6 && replaceIdx < 0) {
        this.pendingReplace = idx
        this.openChipDraft(offers)
        return
      }
      const res = Roguelite.addOrMergeChip(run, of.id, of.rarity, replaceIdx)
      this.pendingReplace = null
      run.pendingOffers = null
      const battle = this.getBattle(), arena = this.getArena()
      this.syncBuildAfterChange(battle, arena)
      this.show('rl-battle')
      this.notice(res.merged
        ? `芯片升阶：${Roguelite.chipOf(of.id).name} → ${Roguelite.rarityOf(res.chip.rarity).name}!`
        : `装载芯片：[${Roguelite.rarityOf(of.rarity).name}] ${Roguelite.chipOf(of.id).name}`)
    }

    openMerchant(node) {
      const run = this.run
      if (!node.stock) node.stock = Roguelite.rollMerchantStock(run)
      const listHTML = node.stock.map((s, i) => {
        const it = s.item
        let slot = '', name = '', desc = '', rarColor = '#64ffc0'
        if (it.kind === 'weapon') {
          const t = Roguelite.weaponOf(it.id), r = Roguelite.rarityOf(it.rarity)
          slot = ItemIcons.slotHTML('weapon', t.id, it.rarity, 'sm')
          name = `[${r.name}] ${t.name}`; desc = t.perk; rarColor = r.color
        } else if (it.kind === 'skill') {
          const t = Roguelite.skillOf(it.id), r = Roguelite.rarityOf(it.rarity)
          slot = ItemIcons.slotHTML('skill', t.id, it.rarity, 'sm')
          name = `[${r.name}] ${t.name}`; desc = t.desc; rarColor = r.color
        } else if (it.kind === 'chip') {
          const t = Roguelite.chipOf(it.id), r = Roguelite.rarityOf(it.rarity)
          slot = ItemIcons.slotHTML('chip', t.id, it.rarity, 'sm')
          name = `[${r.name}] ${t.name}`; desc = t.desc; rarColor = r.color
        } else {
          const t = Roguelite.itemOf(it.id)
          slot = `<span class="rl-item-pill" style="--rc:${t.color}">${t.name.slice(0, 2)}</span>`
          name = t.name; desc = t.desc; rarColor = t.color
        }
        return `<div class="rl-shop-row" style="--rc:${rarColor}">
          ${slot}
          <div class="rl-sr-info"><strong style="color:${rarColor}">${name}</strong><small>${desc}</small></div>
          <button class="btn primary sm" data-nav data-action="rl:buy:${i}" ${s.bought || run.gold < s.price ? 'disabled' : ''}>${s.bought ? '已售罄' : `🪙 ${s.price}`}</button>
        </div>`
      }).join('')

      this.panel('rl-merchant', `BLACK MARKET　/　🪙 ${run.gold} 金币`, '黑市商人房', `
        <p class="story">“金币带不出地下城，趁活着全花掉。”</p>
        <div class="rl-shop-list">${listHTML}</div>
        <div class="footer">
          <small>当前携带道具：${Roguelite.itemOf(run.item).name} ×${run.itemQty}</small>
          <button class="btn" data-action="rl:resume">返回房间</button>
        </div>`, true, 0)
    }

    buyMerchant(idx) {
      const run = this.run
      const node = run.map.rooms[run.map.current]
      const s = node?.stock?.[idx]
      if (!s || s.bought || run.gold < s.price) return
      const it = s.item
      if (it.kind === 'chip' && !run.chips.some(c => c.id === it.id) && run.chips.length >= 6) {
        this.notice('芯片槽已满 (6/6)，可去熔炉房三合一升阶腾出空位')
        return
      }
      run.gold -= s.price
      s.bought = true
      const battle = this.getBattle(), arena = this.getArena()
      if (it.kind === 'weapon') {
        const old = Roguelite.equipWeapon(run, it)
        if (old && battle) battle.drops.push({...old, x:battle.hero.x - 60, y:battle.hero.y + 12})
      } else if (it.kind === 'skill') {
        Roguelite.equipOrUpgradeSkill(run, it)
      } else if (it.kind === 'chip') {
        Roguelite.addOrMergeChip(run, it.id, it.rarity)
      } else if (it.kind === 'item') {
        if (run.item === it.id) run.itemQty = Math.min(5, (run.itemQty || 0) + 1)
        else { run.item = it.id; run.itemQty = 2 }
      }
      this.sfx('select', {rate:1.25})
      this.syncBuildAfterChange(battle, arena)
      this.openMerchant(node)
    }

    openForge() {
      const run = this.run
      const w = run.weapon, wTpl = Roguelite.weaponOf(w.id), wRar = Roguelite.rarityOf(w.rarity)
      const upCost = 45 + w.rarity * 35
      const canUp = w.rarity < 5 && run.gold >= upCost
      // Check if 3 same-tier chips exist
      let mergeTier = 0
      for (let t = 1; t <= 5; t++) if (run.chips.filter(c => c.rarity === t).length >= 3) { mergeTier = t; break }

      this.panel('rl-forge', `CYBER FORGE　/　🪙 ${run.gold} 金币`, '义体熔炉房', `
        <div class="rl-forge-grid">
          <div class="rl-forge-card">
            <div class="rl-fc-head">
              ${ItemIcons.slotHTML('weapon', w.id, w.rarity)}
              <div>
                <small style="color:${wRar.color}">[${wRar.name}] 品质倍率 ×${wRar.mult.toFixed(2)}</small>
                <h3>${wTpl.name}</h3>
                <p>${wTpl.perk}</p>
              </div>
            </div>
            <button class="btn primary" data-nav data-action="rl:forge-weapon" ${canUp ? '' : 'disabled'}>
              ${w.rarity >= 5 ? '已达熔炉上限（传说）' : `淬炼升阶 → ${Roguelite.rarityOf(w.rarity + 1).name}（🪙 ${upCost}）`}
            </button>
          </div>
          <div class="rl-forge-card">
            <h3>芯片三合一熔炼</h3>
            <p class="story">消耗 3 枚同品质芯片，熔炼出 1 枚高 1 级的随机芯片（并腾出 2 个槽位）。</p>
            <div class="rl-chip-strip">${run.chips.length ? run.chips.map(c => `
              <span class="rl-mini-chip r-${Roguelite.rarityOf(c.rarity).id}" style="--rc:${Roguelite.rarityOf(c.rarity).color}">
                ${ItemIcons.slotHTML('chip', c.id, c.rarity, 'xs')}
                <span>${Roguelite.chipOf(c.id).name}</span>
              </span>`).join('') : '<small>暂无芯片</small>'}</div>
            <button class="btn primary" data-nav data-action="rl:forge-chips" ${mergeTier ? '' : 'disabled'}>
              ${mergeTier ? `熔炼 3 枚「${Roguelite.rarityOf(mergeTier).name}」→ 1 枚「${Roguelite.rarityOf(mergeTier + 1).name}」` : '需要至少 3 枚同品质芯片'}
            </button>
          </div>
        </div>
        <div class="footer">
          <small>神话级武器需在荒坂塔 / 深渊轮回掉落获取</small>
          <button class="btn" data-action="rl:resume">返回房间</button>
        </div>`, true, 0)
    }

    enterPortal() {
      const run = this.run
      if (run.region < 3) {
        Roguelite.advanceToNextRegion(run, Date.now())
        this.enterRoom('start', null, true)
      } else {
        const gemsNow = Roguelite.settleRunGems(run, true)
        this.panel('rl-portal', `ARASAKA TOWER CLEARED　/　亚当重锤已倒下`, '通关还是继续深入？', `
          <p class="lead">你击碎了亚当重锤。电梯井尽头亮起两道信号：</p>
          <div class="grid pair">
            <button class="option decision" data-nav data-action="rl:finish-win">
              <strong>通关结算 · 领取 💎 ${gemsNow} 宝石</strong>
              <span>带着胜利与图鉴收获回到余烬大厅，解锁更多角色。</span>
            </button>
            <button class="option decision" data-nav data-action="rl:abyss">
              <strong>继续深入 · 深渊轮回 +${(run.loop || 0) + 1}</strong>
              <span>回到七号站开启无尽轮回：敌人更强，史诗/传说/神话掉落大幅提高！</span>
            </button>
          </div>`, false, 0)
      }
    }

    // ===================== 5. PAUSE / BUILD SHEET =====================
    openBuildPause() {
      const run = this.run
      if (!run) return
      const build = Roguelite.computeBuild(run)
      const wTpl = Roguelite.weaponOf(run.weapon.id), wRar = Roguelite.rarityOf(run.weapon.rarity)
      const sTpl = Roguelite.skillOf(run.skillCore.id), sRar = Roguelite.rarityOf(run.skillCore.rarity)

      const bondsHTML = Roguelite.FACTIONS.map(f => {
        const n = build.bonds[f.id] || 0
        if (!n) return ''
        const activeTier = n >= 6 ? 6 : n >= 4 ? 4 : n >= 2 ? 2 : 0
        return `<div class="rl-bond-row${activeTier ? ' is-on' : ''}" style="--fc:${f.color}">
          ${ItemIcons.badgeHTML(f.id, true)}
          <b>${n}</b>
          <small>${activeTier ? f.bonds[activeTier] : `凑齐 2 件：${f.bonds[2]}`}</small>
        </div>`
      }).filter(Boolean).join('')

      const combosHTML = build.combos.length
        ? build.combos.map(c => `<div class="rl-combo-row"><strong>⚡ ${c.name}</strong><small>${c.req} · ${c.desc}</small></div>`).join('')
        : '<small class="rl-dim">尚未触发指定联动（如 锤+电击×2=雷神之锤、步枪+燃烧×2=烈焰轨道）</small>'

      this.panel('rl-pause', `BUILD OVERVIEW　/　第 ${run.region + 1} 区${run.loop ? ' · 深渊+' + run.loop : ''}`, '当前构筑与联动', `
        <div class="rl-build-top">
          <div class="rl-b-card">
            ${ItemIcons.slotHTML('weapon', wTpl.id, run.weapon.rarity)}
            <div>
              <small style="color:${wRar.color}">[${wRar.name}] 武器 · 攻击 ×${build.atkScale.toFixed(2)}</small>
              <b>${wTpl.name}</b>
              <p>${wTpl.perk}</p>
              ${run.weapon.affixes?.length ? `<small class="cyan">词条：${run.weapon.affixes.map(id => Roguelite.AFFIXES.find(a => a.id === id)?.desc).join(' · ')}</small>` : ''}
            </div>
          </div>
          <div class="rl-b-card">
            ${ItemIcons.slotHTML('skill', sTpl.id, run.skillCore.rarity)}
            <div>
              <small style="color:${sRar.color}">[${sRar.name}] 技能核心 · 伤害 ×${build.skillDmgScale.toFixed(2)}</small>
              <b>${sTpl.name}</b>
              <p>${sTpl.desc}</p>
              ${run.skillCore.rarity >= 5 ? `<small class="cyan">${run.skillCore.rarity >= 6 ? sTpl.mythic : sTpl.legend}</small>` : ''}
            </div>
          </div>
        </div>
        <div class="line"><h3>已装载芯片 (${run.chips.length} / 6)</h3><small>暴击 ${Math.round(build.critRate * 100)}% · 护盾上限 ${build.shieldMax} · 金币 🪙 ${run.gold}</small></div>
        <div class="rl-chip-grid">${run.chips.length ? run.chips.map(c => {
          const ct = Roguelite.chipOf(c.id), cr = Roguelite.rarityOf(c.rarity)
          return `<div class="rl-chip-box r-${cr.id}" style="--rc:${cr.color}">
            ${ItemIcons.slotHTML('chip', c.id, c.rarity, 'sm')}
            <div><b style="color:${cr.color}">${ct.name}</b><small>${ct.desc}</small></div>
          </div>`
        }).join('') : '<small>清场后 3 选 1 获取芯片</small>'}</div>
        <div class="rl-synergy-cols">
          <div><div class="line"><h3>流派羁绊</h3></div><div class="rl-bond-list">${bondsHTML || '<small>无</small>'}</div></div>
          <div><div class="line"><h3>已激活联动 (${build.combos.length})</h3></div><div class="rl-combo-list">${combosHTML}</div></div>
        </div>
        <div class="footer">
          <button class="btn primary" data-nav data-action="rl:resume">继续战斗</button>
          <div>
            <button class="btn" data-action="rl:codex:combos">查联动表</button>
            <button class="btn" data-action="rl:giveup">放弃本局</button>
          </div>
        </div>`, true, 0)
    }

    // ===================== 6. PERMANENT CODEX (图鉴) =====================
    openCodex(tab = this.codexTab) {
      this.codexTab = tab
      const m = this.meta, cx = m.codex
      const discCount = Object.keys(cx.weapons).length + Object.keys(cx.skills).length + Object.keys(cx.chips).length + cx.combos.length
      const claimable = Math.floor(discCount / 5) - (m.claimedCodex || 0)

      let body = ''
      if (tab === 'weapons') {
        body = `<div class="rl-codex-grid">${Roguelite.WEAPONS.map(w => {
          const best = cx.weapons[w.id] || 0
          const rar = Roguelite.rarityOf(best || 1)
          return `<div class="rl-cx-card${best ? '' : ' is-unseen'}">
            ${ItemIcons.slotHTML('weapon', w.id, best || 1, 'sm')}
            <div>
              <b style="color:${best ? rar.color : '#6d7280'}">${w.name}</b>
              <small>${ItemIcons.badgeHTML(w.faction, true)} ${best ? `最高：${rar.name}` : '未发现'}</small>
              <p>${w.perk}</p>
            </div>
          </div>`
        }).join('')}</div>`
      } else if (tab === 'skills') {
        body = `<div class="rl-codex-grid">${Roguelite.SKILLS.map(s => {
          const best = cx.skills[s.id] || 0
          const rar = Roguelite.rarityOf(best || 1)
          return `<div class="rl-cx-card${best ? '' : ' is-unseen'}">
            ${ItemIcons.slotHTML('skill', s.id, best || 1, 'sm')}
            <div>
              <b style="color:${best ? rar.color : '#6d7280'}">${s.name}</b>
              <small>${s.role ? Battle.roles.find(r => r.id === s.role)?.alias + '专属' : '通用核心'} · ${best ? rar.name : '未发现'}</small>
              <p>${s.desc}</p>
            </div>
          </div>`
        }).join('')}</div>`
      } else if (tab === 'chips') {
        body = `<div class="rl-codex-grid">${Roguelite.CHIPS.map(c => {
          const best = cx.chips[c.id] || 0
          const rar = Roguelite.rarityOf(best || 1)
          return `<div class="rl-cx-card${best ? '' : ' is-unseen'}">
            ${ItemIcons.slotHTML('chip', c.id, best || 1, 'sm')}
            <div>
              <b style="color:${best ? rar.color : '#6d7280'}">${c.name}</b>
              <small>${c.factions.map(f => ItemIcons.badgeHTML(f, true)).join('')} ${best ? rar.name : '未发现'}</small>
              <p>${c.desc}</p>
            </div>
          </div>`
        }).join('')}</div>`
      } else {
        body = `<div class="rl-codex-grid">${Roguelite.COMBOS.map(cb => {
          const got = cx.combos.includes(cb.id)
          return `<div class="rl-cx-card${got ? '' : ' is-unseen'}">
            <div style="flex:1">
              <b style="color:${got ? '#4be08a' : '#8c919c'}">⚡ ${cb.name} ${got ? '✓' : ''}</b>
              <small>条件：${cb.req}</small>
              <p>${cb.desc}</p>
            </div>
          </div>`
        }).join('')}</div>`
      }

      const tabs = [
        ['weapons', `武器 (${Object.keys(cx.weapons).length}/32)`],
        ['skills',  `技能 (${Object.keys(cx.skills).length}/24)`],
        ['chips',   `芯片 (${Object.keys(cx.chips).length}/40)`],
        ['combos',  `联动 (${cx.combos.length}/24)`]
      ]
      this.panel('rl-codex', `CODEX　/　💎 ${m.gems} 宝石 · 发现 ${discCount}/120`, '永久构筑图鉴', `
        <div class="tabs rl-tabs-4">${tabs.map(([id, lbl]) =>
          `<button data-action="rl:codex:${id}" aria-pressed="${id === tab}">${lbl}</button>`).join('')}</div>
        ${claimable > 0 ? `<div class="rl-claim-bar"><span>已达成 ${claimable} 档图鉴收集里程碑！</span><button class="btn primary sm" data-action="rl:claim-codex">领取 +💎 ${claimable * 30}</button></div>` : ''}
        ${body}
        <div class="footer">
          <small>每发现 5 项武器 / 技能 / 芯片 / 联动可领取 30 宝石</small>
          ${this.run ? `<button class="btn" data-action="rl:pause">返回构筑</button>` : `<button class="btn" data-action="rl:lobby">返回大厅</button>`}
        </div>`, true, 0)
    }

    // ===================== 7. RUN SETTLEMENT =====================
    finishRun(victory) {
      const run = this.run
      if (!run) return
      const m = this.meta
      const gems = Roguelite.settleRunGems(run, victory)
      m.gems += gems
      m.bestRegion = Math.max(m.bestRegion || 0, run.region + (victory ? 1 : 0))
      m.bestLoop = Math.max(m.bestLoop || 0, run.loop || 0)
      if (victory) m.clears = (m.clears || 0) + 1
      Roguelite.recordCodex(m, run)
      const snap = {...run}
      this.run = null
      m.save = null
      this.persist()

      const reg = Roguelite.REGIONS[snap.region] || Roguelite.REGIONS[0]
      const build = Roguelite.computeBuild(snap)
      const sec = Math.floor(snap.time || 0)
      const clock = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`

      this.panel('rl-result', victory ? 'RUN VICTORY　/　通关结算' : `SIGNAL LOST　/　止步 ${reg.name}`, victory ? '杀穿夜之城' : '信号中断', `
        <div class="stats">
          <div><small>抵达区域</small><b>${reg.name}${snap.loop ? '+' + snap.loop : ''}</b></div>
          <div><small>击破敌人</small><b>${snap.kills || 0}</b></div>
          <div><small>战斗用时</small><b>${clock}</b></div>
          <div><small>获得宝石</small><b class="cyan">+💎 ${gems}</b></div>
        </div>
        <div class="rl-final-build">
          ${ItemIcons.slotHTML('weapon', snap.weapon.id, snap.weapon.rarity, 'sm')}
          ${ItemIcons.slotHTML('skill', snap.skillCore.id, snap.skillCore.rarity, 'sm')}
          ${snap.chips.map(c => ItemIcons.slotHTML('chip', c.id, c.rarity, 'xs')).join('')}
        </div>
        ${build.combos.length ? `<p class="tip">本局激活联动：${build.combos.map(c => `【${c.name}】`).join(' ')}</p>` : ''}
        <div class="footer">
          <button class="btn primary" data-nav data-action="rl:start">再来一局 →</button>
          <button class="btn" data-action="rl:lobby">回到大厅 (💎 ${m.gems})</button>
        </div>`, false, 0)
    }

    // ===================== 8. INTERACTIVE MINIMAP =====================
    renderMinimap() {
      const box = $('#minimap')
      const run = this.run
      if (!box || !run?.map) return
      const map = run.map
      const nodes = Object.values(map.rooms)
      const xs = nodes.map(n => n.gx), ys = nodes.map(n => n.gy)
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys)
      const spanX = maxX - minX + 1, spanY = maxY - minY + 1
      const exp = this.mapExpanded
      const stepX = exp ? 86 : 32, stepY = exp ? 62 : 24
      const cw = exp ? 58 : 20, ch = exp ? 38 : 14
      const w = (spanX - 1) * stepX + cw + 14, h = (spanY - 1) * stepY + ch + 14
      const pos = n => [(n.gx - minX) * stepX + 7 + cw / 2, (n.gy - minY) * stepY + 7 + ch / 2]

      const seen = new Set()
      let links = ''
      for (const n of nodes) {
        for (const tid of Object.values(n.exits || {})) {
          const key = [n.id, tid].sort().join(':')
          if (seen.has(key)) continue
          seen.add(key)
          const t = map.rooms[tid]
          if (!t) continue
          const [x1, y1] = pos(n), [x2, y2] = pos(t)
          if (Math.abs(x1 - x2) > Math.abs(y1 - y2)) {
            links += `<i class="mm-link" style="left:${Math.min(x1, x2)}px;top:${y1 - 1}px;width:${Math.abs(x2 - x1)}px;height:2px"></i>`
          } else {
            links += `<i class="mm-link" style="left:${x1 - 1}px;top:${Math.min(y1, y2)}px;width:2px;height:${Math.abs(y2 - y1)}px"></i>`
          }
        }
      }
      const kindIcons = {start:'入', combat:'战', elite:'精', treasure:'箱', merchant:'商', forge:'炉', boss:'王'}
      const kindCol = {start:'#89c2c9', combat:'#f2ede4', elite:'#ff9044', treasure:'#ffb020', merchant:'#4be08a', forge:'#ff6a2b', boss:'#e6394c'}
      const cells = nodes.map(n => {
        const [cx, cy] = pos(n)
        const cur = n.id === map.current
        const canGo = n.visited && !cur && !(this.getBattle()?.enemies?.length)
        const cls = `mm-node${cur ? ' current' : ''}${n.cleared ? ' cleared' : ''}${n.visited ? '' : ' unvisited'}${canGo ? ' travelable' : ''}`
        return `<button class="${cls}" style="left:${cx - cw / 2}px;top:${cy - ch / 2}px;width:${cw}px;height:${ch}px;color:${cur ? '#090a0e' : kindCol[n.kind]}" data-action="rl:travel:${n.id}" ${canGo ? '' : 'disabled'} title="${n.name}">
          ${kindIcons[n.kind] || '·'}${exp ? `<span>${n.badge}</span>` : ''}
        </button>`
      }).join('')

      const reg = Roguelite.REGIONS[run.region] || Roguelite.REGIONS[0]
      box.classList.toggle('expanded', exp)
      box.innerHTML = `<div class="mm-head"><small>${reg.name} ${run.region + 1}/4</small><button data-action="rl:toggle-map">${exp ? '收起' : '展开'}</button></div>
        <div class="mm-canvas" style="width:${w}px;height:${h}px">${links}${cells}</div>
        <div class="mm-foot"><span>${map.rooms[map.current].name}</span><span class="mm-key">M 地图</span></div>`
    }

    // ===================== 9. ACTION DISPATCHER =====================
    handle(parts) {
      const [cmd, a] = parts
      switch (cmd) {
        case 'lobby': this.openLobby(); break
        case 'pick': this.meta.selectedRole = a; this.persist(); this.openLobby(); break
        case 'unlock': {
          const res = Roguelite.unlockRole(this.meta, a)
          if (res.ok) { this.meta.selectedRole = a; this.sfx('pulse'); this.persist(); this.openLobby(); this.notice(`已解锁新角色！`) }
          else this.notice(res.reason)
          break
        }
        case 'start': this.startRun(); break
        case 'continue': this.continueRun(); break
        case 'resume': this.show('rl-battle'); this.renderMinimap(); break
        case 'pause': this.openBuildPause(); break
        case 'toggle-map': this.mapExpanded = !this.mapExpanded; this.renderMinimap(); break
        case 'travel': {
          const b = this.getBattle()
          if (!this.run?.map?.rooms?.[a] || b?.enemies?.length) break
          const n = this.run.map.rooms[a]
          if (!n.visited || a === this.run.map.current) break
          this.enterRoom(a, null, false)
          break
        }
        case 'pick-chip': this.pickChipOffer(Number(a)); break
        case 'replace-chip':
          if (this.pendingReplace != null) this.pickChipOffer(this.pendingReplace, Number(a))
          break
        case 'skip-chip':
          if (this.run) {
            this.run.gold = (this.run.gold || 0) + 25
            this.run.pendingOffers = null
            this.pendingReplace = null
            this.saveRun()
            this.show('rl-battle')
            this.notice('跳过芯片选择，获得 +25 金币')
          }
          break
        case 'buy': this.buyMerchant(Number(a)); break
        case 'forge-weapon': {
          const res = Roguelite.forgeUpgradeWeapon(this.run)
          if (res.ok) {
            this.sfx('pulse')
            this.syncBuildAfterChange(this.getBattle(), this.getArena())
            this.openForge()
            this.notice(`淬炼成功！武器升阶至「${Roguelite.rarityOf(res.rarity).name}」`)
          } else this.notice(res.reason)
          break
        }
        case 'forge-chips': {
          const res = Roguelite.forgeMergeChips(this.run)
          if (res.ok) {
            this.sfx('pulse')
            this.syncBuildAfterChange(this.getBattle(), this.getArena())
            this.openForge()
            this.notice(`熔炼出 [${Roguelite.rarityOf(res.created.rarity).name}] ${Roguelite.chipOf(res.created.id).name}!`)
          } else this.notice(res.reason)
          break
        }
        case 'finish-win': this.finishRun(true); break
        case 'abyss':
          Roguelite.advanceToNextRegion(this.run, Date.now())
          this.enterRoom('start', null, true)
          break
        case 'giveup': this.finishRun(false); break
        case 'codex': this.openCodex(a || this.codexTab); break
        case 'claim-codex': {
          const m = this.meta, cx = m.codex
          const total = Object.keys(cx.weapons).length + Object.keys(cx.skills).length + Object.keys(cx.chips).length + cx.combos.length
          const cnt = Math.floor(total / 5) - (m.claimedCodex || 0)
          if (cnt > 0) {
            m.claimedCodex = (m.claimedCodex || 0) + cnt
            m.gems += cnt * 30
            this.sfx('pulse'); this.persist(); this.openCodex(this.codexTab)
            this.notice(`领取图鉴里程碑奖励：+💎 ${cnt * 30} 宝石！`)
          }
          break
        }
      }
    }
  }

  globalThis.RogueliteUI = RogueliteUI
})()
