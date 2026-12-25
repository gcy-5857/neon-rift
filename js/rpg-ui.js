// Full UI & Runtime Controller for Open-World ARPG + 22-Chapter Storyline +
// 6 NPC Shops + Permanent Inventory/Enhancement + Metro Fast-Travel + Casual Mini-Games.
(() => {
  'use strict'
  const $ = sel => document.querySelector(sel)
  const clean = Loadout.clean

  class RpgUI {
    constructor(ctx) {
      Object.assign(this, ctx)
      this.mode = null // null | 'world' | 'chapter'
      this.zoneId = 'ember_plaza'
      this.chapter = null
      this.dlgQueue = []
      this.dlgIndex = 0
      this.dlgDone = null
      this.timelineTrack = 'main'
      this.bagTab = 'loadout'
      this.shopId = 'bar'
      this.shopTab = ''
      this.mapTab = 'metro'
      this.marketSeed = 1
      this.harvestedNodes = []
      this.entryGrace = 0
      this.doorHold = 0
      this.smasherP2Shown = false
      this.smasherP3Shown = false
      // Casual state
      this.bj = null
      this.fishActive = false
      this.fishPos = .5
      this.fishDir = 1
      this.fishGoal = .5
      this.fishLast = null
    }

    get profile() { return RPG.ensureProfile(this.db) }
    get story() { return Story.ensureStory(this.db) }
    get alias() { return !!this.db.useAliasNames }
    t(str) { return Story.text(str, this.alias) }

    handles(page) {
      return ['story-timeline','story-news','story-ending','rpg-bag','rpg-shop','rpg-metro',
        'rpg-world','rpg-dialogue','rpg-casual','rpg-death'].includes(page)
    }

    portraitHTML(speakerId) {
      const p = Story.portraitStyle(speakerId)
      if (!p) return ''
      return `<i class="${p.sheet}" style="background-position:${p.pos}"></i>`
    }

    // ===================== 1. STORY TIMELINE & N54 NEWS =====================
    openTimeline(track = this.timelineTrack) {
      this.timelineTrack = track
      const s = this.story, act = Story.currentAct(s)
      const tracks = [
        ['main',    '主线 · 柒',     6],
        ['ronin',   '柒 · 送货人',   4],
        ['gambler', '红桃 · 最后一把', 4],
        ['ninja',   '夜隼 · 十八件事', 4],
        ['hacker',  '零鸦 · 第46号',  4]
      ]
      const list = Story.CHAPTERS.filter(c => c.track === track).sort((a, b) => a.order - b.order)
      const cards = list.map(ch => {
        const unlocked = Story.isChapterUnlocked(ch, s)
        const done = s.completed.includes(ch.id)
        const role = Battle.roles.find(r => r.id === ch.protagonist)
        return `<article class="story-card${done ? ' is-done' : ''}${unlocked ? '' : ' is-locked'}">
          <div class="sc-top">
            <span class="sc-time">${ch.time}</span>
            <span class="sc-badge" style="color:${role.color}">${role.alias} 视角</span>
          </div>
          <h3>${clean(this.t(ch.title))}</h3>
          <p>${clean(this.t(ch.sub))}</p>
          <div class="sc-foot">
            <small>${done ? '已完成' : unlocked ? (ch.combat ? '剧情 + 战斗' : '纯剧情演出') : '需先完成前置章节'}</small>
            <button class="btn${done ? '' : ' primary'}" data-nav data-action="rpg:chapter:${ch.id}" ${unlocked ? '' : 'disabled'}>${done ? '重温' : '开始'}</button>
          </div>
        </article>`
      }).join('')

      const bondsHTML = Story.PROTAGONISTS.map(id => {
        const r = Battle.roles.find(x => x.id === id)
        return `<span><i style="background:${r.color}"></i>${r.alias} 羁绊 ${s.bonds[id] || 0}</span>`
      }).join('')

      this.panel('story-timeline', `72H TIMELINE　/　第 ${act} 幕`, '下一站，有人 · 故事时间轴', `
        <div class="story-meta">
          <div class="bond-strip">${bondsHTML}</div>
          <div class="story-quick">
            <button class="btn" data-action="rpg:news">N54 城市新闻</button>
            <button class="btn" data-action="rpg:bag:quest">夜隼清单 ${s.bucket.length}/18</button>
            <button class="btn" data-action="rpg:world:ember_plaza">自由探索大地图</button>
          </div>
        </div>
        <div class="tabs story-tabs">${tracks.map(([id, label]) =>
          `<button data-action="rpg:track:${id}" aria-pressed="${id === track}">${label}</button>`).join('')}</div>
        <div class="story-grid">${cards}</div>
        <div class="footer">
          <small>已解锁结局 ${s.endings.length} / 5　·　个人线其他主角以 NPC 身份登场，选择影响主线与结局</small>
          ${this.btn('home', '回到酒吧', 'back')}
        </div>`, true, 0)
    }

    openNews() {
      const items = Story.getNews(this.story, this.alias)
      this.panel('story-news', 'N54 NIGHT CITY NEWS　/　实时播报', '夜之城 72 小时进程', `
        <p class="story">城市新闻随主线幕数与你的抉择实时演进。</p>
        <div class="news-list">${items.map(it => `
          <article class="news-item" style="--tone:${it.tone}">
            <div class="news-meta"><b>${it.tag}</b><span>${it.time}</span></div>
            <p>${clean(it.title)}</p>
          </article>`).join('')}</div>
        <div class="footer">
          <small>设置中可随时切换「2077 彩蛋原名 / 原创替换名」</small>
          ${this.btn('rpg:timeline', '返回时间轴', 'back')}
        </div>`, true, 0)
    }

    // ===================== 2. DIALOGUE & CHAPTER ENGINE =====================
    startChapter(chapterId) {
      const ch = Story.CHAPTERS.find(c => c.id === chapterId)
      if (!ch) return
      if (!Story.isChapterUnlocked(ch, this.story)) {
        this.notice('请先完成前置剧情章节')
        return
      }
      this.chapter = ch
      this.mode = 'chapter'
      this.smasherP2Shown = false
      this.smasherP3Shown = false
      this.runDialogue(ch.intro, () => {
        if (ch.combat) this.launchChapterBattle(ch)
        else this.finishChapterOutro(ch)
      })
    }

    runDialogue(lines, onDone) {
      if (!lines || !lines.length) { onDone(); return }
      this.dlgQueue = lines.slice()
      this.dlgIndex = 0
      this.dlgDone = onDone
      this.renderDialogue()
    }

    renderDialogue() {
      const line = this.dlgQueue[this.dlgIndex]
      if (!line) {
        const cb = this.dlgDone
        this.dlgDone = null
        if (cb) cb()
        return
      }
      const sp = Story.SPEAKERS[line.who] || Story.SPEAKERS.narrator
      const name = this.t(sp.name), tag = this.t(sp.tag)
      const bodyText = this.t(line.text)
      const portrait = this.portraitHTML(line.who)

      let choicesHTML = ''
      if (line.isFinale) {
        const opts = Story.availableFinaleChoices(this.story, this.db)
        choicesHTML = `<div class="dlg-choices">${opts.map(o => `
          <button class="dlg-choice" data-nav data-action="rpg:ending:${o.id}">
            <strong>${clean(this.t(o.label))}</strong>
            <small>${clean(this.t(o.hint))}</small>
          </button>`).join('')}</div>`
      } else if (line.choices?.length) {
        choicesHTML = `<div class="dlg-choices">${line.choices.map((c, i) => `
          <button class="dlg-choice" data-nav data-action="rpg:dlg-choice:${i}">
            <strong>${clean(this.t(c.label))}</strong>
          </button>`).join('')}</div>`
      } else {
        choicesHTML = `<div class="dlg-next-row">
          <small>${this.dlgIndex + 1} / ${this.dlgQueue.length}</small>
          <button class="btn primary" data-nav data-action="rpg:dlg-next">${this.dlgIndex + 1 < this.dlgQueue.length ? '继续 →' : '确认 →'}</button>
        </div>`
      }

      const bgKey = this.chapter?.combat?.bg || OpenWorld.getZone(this.chapter?.zoneId || this.zoneId)?.bg || 'gate'
      this.show('rpg-dialogue', `
        <div class="dlg-backdrop" style="--stage:url(assets/${bgKey}.jpg)">
          <div class="dlg-stage-tint"></div>
          <section class="dlg-box" aria-label="剧情对话">
            <div class="dlg-head">
              ${portrait ? `<div class="dlg-avatar" style="--tone:${sp.color}">${portrait}</div>` : ''}
              <div class="dlg-speaker">
                <small style="color:${sp.color}">${clean(tag)}</small>
                <h2>${clean(name)}</h2>
              </div>
              <button class="close" data-action="rpg:dlg-skip" title="跳过本段对话" aria-label="跳过">${icon('next')}</button>
            </div>
            <p class="dlg-text">${clean(bodyText)}</p>
            ${choicesHTML}
          </section>
        </div>`, 0)
    }

    advanceDialogue() {
      this.dlgIndex++
      this.renderDialogue()
    }

    pickDialogueChoice(idx) {
      const line = this.dlgQueue[this.dlgIndex]
      const choice = line?.choices?.[Number(idx)]
      if (!choice) return
      const s = this.story
      if (choice.flag) Object.assign(s.flags, choice.flag)
      if (choice.bond) {
        for (const [k, v] of Object.entries(choice.bond)) s.bonds[k] = (s.bonds[k] || 0) + v
      }
      this.persist()
      if (choice.nextText) {
        this.dlgQueue.splice(this.dlgIndex + 1, 0, {who: 'narrator', text: choice.nextText})
      }
      this.dlgIndex++
      this.renderDialogue()
    }

    skipDialogue() {
      // Stop at any pending choice/finale line so player never skips a real decision
      while (this.dlgIndex < this.dlgQueue.length) {
        const line = this.dlgQueue[this.dlgIndex]
        if (line.choices?.length || line.isFinale) { this.renderDialogue(); return }
        this.dlgIndex++
      }
      this.renderDialogue()
    }

    launchChapterBattle(ch) {
      const p = this.profile
      const role = Battle.roles.find(r => r.id === ch.protagonist) || Battle.roles[0]
      const stats = RPG.computeStats(p, role.id)
      const skill = role.skills.includes(p.skill) ? p.skill : role.skill
      const zone = OpenWorld.getZone(ch.zoneId || 's07_core')
      const c = ch.combat
      const wave = c.wave.slice()
      // Butterfly effect: Wrench blew up Line 07 turnstiles -> remove 1 mob in Act 4/m4 if present
      if (ch.id === 'm4' && this.story.flags.wrenchBlewedGates && wave.length > 1) wave.shift()

      const worldZone = {
        id: ch.id, district: zone.district, name: this.t(ch.title), bg: c.bg || zone.bg,
        width: c.width || 1960, safe: false, metro: false, exits: {}, npcs: [], chests: [], nodes: []
      }
      const runCfg = {
        role: role.id, weapon: stats.weaponBase, skill,
        chips: stats.chips, hp: stats.maxHp, room: c.room || 'core',
        worldZone, worldState: this.makeWorldHudState(), rpgStats: stats,
        bossKind: c.bossKind || 'zero', forgaveRedheart: this.story.flags.forgaveRedheart !== false
      }
      this.startBattle(runCfg, {
        width: worldZone.width, customWave: wave, elite: !!c.elite,
        explore: false, bossKind: c.bossKind || 'zero', rpgTier: OpenWorld.getDistrict(zone.district).tier,
        rpgStats: stats, forgaveRedheart: this.story.flags.forgaveRedheart !== false
      })
    }

    finishChapterOutro(ch) {
      this.runDialogue(ch.outro, () => this.completeChapter(ch))
    }

    completeChapter(ch) {
      const s = this.story, p = this.profile
      const firstTime = !s.completed.includes(ch.id)
      if (firstTime) s.completed.push(ch.id)
      const rw = ch.rewards || {}
      const notes = []
      if (firstTime) {
        if (rw.eddies) { p.eddies += rw.eddies; notes.push(`+${rw.eddies} €$`) }
        for (const [m, q] of Object.entries(rw.mats || {})) {
          p.materials[m] = (p.materials[m] || 0) + q
          notes.push(`${RPG.findMat(m).name} ×${q}`)
        }
        if (rw.questItem && !p.questItems.includes(rw.questItem)) {
          p.questItems.push(rw.questItem)
          notes.push(`获得「${RPG.QUEST_ITEMS[rw.questItem].name}」`)
        }
        if (rw.bond) {
          for (const [k, v] of Object.entries(rw.bond)) s.bonds[k] = (s.bonds[k] || 0) + v
        }
        if (rw.bucket) Story.addBucket(s, rw.bucket)
        if (rw.unlockDistrict && !s.unlockedDistricts.includes(rw.unlockDistrict)) {
          s.unlockedDistricts.push(rw.unlockDistrict)
          notes.push(`解锁城区「${OpenWorld.getDistrict(rw.unlockDistrict).name}」`)
        }
        if (ch.id === 'm2') s.flags.wrenchBlewedGates = true
      }
      this.persist()
      this.chapter = null
      this.mode = null
      this.openTimeline(ch.track)
      if (notes.length) this.notice(`章节完成 · ${notes.slice(0, 3).join(' · ')}`)
    }

    triggerEnding(endingId) {
      const end = Story.ENDINGS[endingId] || Story.ENDINGS.A
      const s = this.story, p = this.profile
      if (!s.completed.includes('m5')) s.completed.push('m5')
      if (!s.endings.includes(end.id)) s.endings.push(end.id)
      if (!s.unlockedDistricts.includes('badlands')) s.unlockedDistricts.push('badlands')
      if (end.id === 'A' || end.id === 'B') Story.addBucket(s, [18])
      p.eddies += 800
      p.materials.core = (p.materials.core || 0) + 2
      this.persist()
      this.chapter = null
      this.mode = null
      this.panel('story-ending', this.t(end.tag), this.t(end.name), `
        <div class="ending-card">
          <p class="story">${clean(this.t(end.summary))}</p>
        </div>
        <div class="stats">
          <div><small>已解锁结局</small><b>${s.endings.length} / 5</b></div>
          <div><small>夜隼清单</small><b>${s.bucket.length} / 18</b></div>
          <div><small>已完成章节</small><b>${s.completed.length} / 22</b></div>
          <div><small>奖励欧元</small><b>+800</b></div>
        </div>
        <p class="tip">通关奖励：已解锁终局隐藏城区「城郊荒原」，可在地铁大地图前往挑战！</p>
        <div class="footer">
          ${this.btn('rpg:world:b_metro', '前往城郊荒原', 'go', 'primary')}
          ${this.btn('rpg:timeline', '返回剧情时间轴', 'folder')}
          ${this.btn('home', '回到余烬酒吧', 'back')}
        </div>`, false, 0)
    }

    // ===================== 3. OPEN-WORLD FREE EXPLORATION =====================
    makeWorldHudState() {
      const p = this.profile
      return {
        eddies: p.eddies,
        stims: p.stims,
        maxStims: p.maxStims,
        openedChests: p.openedChests,
        harvestedNodes: this.harvestedNodes,
        corpse: p.corpse
      }
    }

    enterWorldZone(zoneId = this.zoneId, fromDir = null, carryHp = null) {
      const zone = OpenWorld.getZone(zoneId)
      const dist = OpenWorld.getDistrict(zone.district)
      if (!OpenWorld.isDistrictUnlocked(dist.id, this.story)) {
        this.notice(`${dist.name} 尚未解锁：${dist.unlockNote}`)
        return
      }
      this.mode = 'world'
      this.chapter = null
      this.zoneId = zone.id
      const p = this.profile
      if (zone.metro) p.lastMetro = {districtId: dist.id, zoneId: zone.id}
      if (zone.id === 'ember_plaza') Story.addBucket(this.story, [9])
      if (zone.id === 'ember_pier' || zone.id === 'p_pier') Story.addBucket(this.story, [4])

      const role = Battle.roles.find(r => r.id === p.role) || Battle.roles[0]
      const skill = role.skills.includes(p.skill) ? p.skill : role.skill
      const stats = RPG.computeStats(p, role.id)
      const sp = OpenWorld.entrySpawn(zone, fromDir)
      const hp = carryHp != null ? Math.min(stats.maxHp, Math.max(1, carryHp)) : stats.maxHp
      const bossAlreadyCleared = zone.bossKind && p.clearedBosses.includes(zone.id)
      const wave = zone.safe || bossAlreadyCleared ? [] : (zone.wave || []).slice()
      const worldState = this.makeWorldHudState()
      const runCfg = {
        role: role.id, weapon: stats.weaponBase, skill,
        chips: stats.chips, hp, room: zone.bossKind ? 'core' : 'gate',
        worldZone: zone, worldState, rpgStats: stats,
        bossKind: zone.bossKind || 'zero', forgaveRedheart: this.story.flags.forgaveRedheart !== false
      }
      this.entryGrace = .55
      this.doorHold = 0
      this.persist()
      this.startBattle(runCfg, {
        width: zone.width, customWave: wave, elite: !!zone.elite, explore: true,
        spawnX: sp.x, spawnY: sp.y, spawnDir: sp.dir,
        bossKind: zone.bossKind || 'zero', crates: zone.crates || [],
        rpgTier: dist.tier, rpgStats: stats, forgaveRedheart: this.story.flags.forgaveRedheart !== false
      })
    }

    onBattleEvent(e, battle, arena) {
      const p = this.profile
      if (e.type === 'parry') {
        RPG.recordBountyProgress(p, 'parries', 1)
        Story.addBucket(this.story, [5])
      }
      if (e.type === 'execute') {
        RPG.recordBountyProgress(p, 'executions', 1)
        Story.addBucket(this.story, [16])
      }
      if (e.type === 'kill') {
        RPG.recordBountyProgress(p, 'kills', 1)
        const zone = OpenWorld.getZone(this.zoneId)
        const dist = OpenWorld.getDistrict(zone.district)
        const stats = RPG.computeStats(p, p.role)
        const drop = RPG.rollDrop(e.target, dist.tier, !!zone.elite, stats.eddyScale)
        const notes = RPG.applyDrop(p, drop)
        if (arena?.worldState) arena.worldState.eddies = p.eddies
        if (notes.length) this.notice(`战利品：${notes.slice(0, 3).join(' · ')}`)
        if (e.target === 'boss' && this.mode === 'world' && !p.clearedBosses.includes(zone.id)) {
          p.clearedBosses.push(zone.id)
        }
        this.persist()
      }
      if (e.type === 'crate_break') {
        const eddies = 24 + Math.floor(Math.random() * 28)
        p.eddies += eddies
        p.materials.scrap = (p.materials.scrap || 0) + 1
        RPG.recordBountyProgress(p, 'scavenge', 1)
        Story.addBucket(this.story, [12])
        if (arena?.worldState) arena.worldState.eddies = p.eddies
        this.notice(`击碎补给箱：+${eddies} €$, 废铁 ×1`)
        this.persist()
      }
      if (e.type === 'phase' && e.bossKind === 'smasher') {
        if (e.phase === 2 && !this.smasherP2Shown) {
          this.smasherP2Shown = true
          this.notice(this.t('夜隼：“柒姐……明天我生日……帮我把第 18 件事做了！”'))
        } else if (e.phase === 3 && !this.smasherP3Shown) {
          this.smasherP3Shown = true
          if (e.redheart) this.notice(this.t('红桃拔掉芯片掷出 6 点！“这一把，押给你们！”——重锤护甲已碎！'))
          else this.notice(this.t('重锤进入终极过载！孤军迎战！'))
        }
      }
    }

    tickWorld(dt, controls, useTap, battle, arena) {
      if (this.mode === 'chapter') {
        if (battle.status === 'won') {
          const ch = this.chapter
          this.finishChapterOutro(ch)
          return true
        }
        if (battle.status === 'lost') {
          this.panel('rpg-death', 'SIGNAL LOST　/　剧情章节', '战斗中断', `
            <p class="story">在「${clean(this.t(this.chapter.title))}」中信号中断。你可以立即重试，或回城强化装备后再挑战。</p>
            <div class="footer">
              ${this.btn('rpg:chapter:' + this.chapter.id, '立即重试本章', 'reload', 'primary')}
              ${this.btn('rpg:bag:loadout', '整备背包与装备', 'sword')}
              ${this.btn('rpg:timeline', '返回时间轴', 'back')}
            </div>`, false, 0)
          return true
        }
        return false
      }
      if (this.mode !== 'world') return false

      // Handle World Death (Soulslike 50% eddy corpse drop + Metro Respawn)
      if (battle.status === 'lost') {
        const p = this.profile
        const zone = OpenWorld.getZone(this.zoneId)
        const lost = RPG.dropCorpseOnDeath(p, zone.district, zone.id, battle.hero.x, battle.hero.y)
        p.stims = p.maxStims
        this.harvestedNodes = []
        this.persist()
        const dest = p.lastMetro?.zoneId || 'ember_plaza'
        this.panel('rpg-death', 'SIGNAL LOST　/　地铁复苏', '连接中断', `
          <p class="lead">你在「${clean(zone.name)}」失去意识。</p>
          <p class="story">${lost > 0 ? `遗落了一半欧元（<b class="cyan">${lost} €$</b>）在阵亡地点。回到「${clean(zone.name)}」拾取金色残影即可全额拿回；若中途再次倒地将永久丢失。` : '身上暂无欧元损失。'}</p>
          <p class="tip">将在最近休息过的地铁站「${clean(OpenWorld.getZone(dest).name)}」复苏，生命与回复针剂已补满。</p>
          <div class="footer">
            ${this.btn('rpg:world:' + dest, '在地铁站复苏', 'reload', 'primary')}
            ${this.btn('home', '返回余烬酒吧', 'back')}
          </div>`, false, 0)
        return true
      }

      const zone = OpenWorld.getZone(this.zoneId), h = battle.hero, p = this.profile
      this.entryGrace = Math.max(0, this.entryGrace - dt)
      let prompt = '', useLabel = ''

      // 1. Corpse Recovery
      if (p.corpse && p.corpse.zoneId === zone.id && Math.abs(h.x - p.corpse.x) <= 75 && Math.abs(h.y - p.corpse.y) <= 58) {
        prompt = `${this.touch ? '点交互' : '按 E'} 拾回 ${p.corpse.amount} €$`
        useLabel = '拾回'
        if (useTap) {
          const got = RPG.reclaimCorpse(p)
          if (arena.worldState) { arena.worldState.eddies = p.eddies; arena.worldState.corpse = null }
          this.sfx('pulse')
          this.notice(`已拾回死亡掉落：+${got} €$` )
          this.persist()
        }
      }

      // 2. Metro Terminal (Rest + Fast Travel)
      const mt = OpenWorld.metroTerminalPos(zone)
      if (!prompt && mt && Math.abs(h.x - mt.x) <= mt.rx && Math.abs(h.y - mt.y) <= mt.ry) {
        prompt = `${this.touch ? '点交互' : '按 E'} 使用地铁站（休息回血 / 快速旅行）`
        useLabel = '地铁'
        if (useTap) {
          this.openMetroMenu(zone, battle)
          return true
        }
      }

      // 3. Chests
      if (!prompt) for (const ch of (zone.chests || [])) {
        if (p.openedChests.includes(ch.id)) continue
        if (Math.abs(h.x - ch.x) <= 72 && Math.abs(h.y - ch.y) <= 56) {
          prompt = `${this.touch ? '点交互' : '按 E'} 开启物资宝箱`
          useLabel = '开箱'
          if (useTap) {
            p.openedChests.push(ch.id)
            const drop = {
              eddies: ch.eddies || 100,
              mats: ch.mat ? {[ch.mat]: ch.qty || 2} : {},
              weapon: ch.weaponTpl ? RPG.makeWeaponInstance(ch.weaponTpl, 0) : null,
              gear: ch.gearTpl ? RPG.makeGearInstance(ch.gearTpl, 0) : null
            }
            const notes = RPG.applyDrop(p, drop)
            RPG.recordBountyProgress(p, 'scavenge', 2)
            if (arena.worldState) arena.worldState.eddies = p.eddies
            this.sfx('pulse')
            this.notice(`宝箱开启：${notes.join(' · ')}`)
            this.persist()
          }
          break
        }
      }

      // 4. Material Harvest Nodes
      if (!prompt) for (const nd of (zone.nodes || [])) {
        if (this.harvestedNodes.includes(nd.id)) continue
        if (Math.abs(h.x - nd.x) <= 68 && Math.abs(h.y - nd.y) <= 54) {
          const mat = RPG.findMat(nd.mat)
          prompt = `${this.touch ? '点交互' : '按 E'} 采集 ${mat.name} ×${nd.qty}`
          useLabel = '采集'
          if (useTap) {
            this.harvestedNodes.push(nd.id)
            p.materials[nd.mat] = (p.materials[nd.mat] || 0) + nd.qty
            this.sfx('select')
            this.notice(`已采集：${mat.name} ×${nd.qty}`)
            this.persist()
          }
          break
        }
      }

      // 5. Interactive NPCs (Shops, Casual, Timeline, Talk)
      if (!prompt && !battle.enemies.length) for (const npc of (zone.npcs || [])) {
        if (Math.abs(h.x - npc.x) <= 76 && Math.abs(h.y - npc.y) <= 58) {
          prompt = `${this.touch ? '点交互' : '按 E'} ${npc.name}`
          useLabel = '对话'
          if (useTap) {
            if (npc.kind === 'shop') this.openShop(npc.target)
            else if (npc.kind === 'casual') this.openCasual(npc.target)
            else if (npc.kind === 'timeline') this.openTimeline()
            else if (npc.kind === 'talk') {
              this.runDialogue([{who: npc.speaker || 'narrator', text: npc.line}], () => this.enterWorldZone(this.zoneId, null, battle.hero.hp))
            }
            return true
          }
          break
        }
      }

      // 6. Glowing Exits to Adjacent Zones
      if (!prompt && !battle.enemies.length && this.entryGrace <= 0) {
        const posMap = OpenWorld.exitPositions(zone)
        let nearNS = false
        for (const [dir, targetId] of Object.entries(zone.exits || {})) {
          const pos = posMap[dir], target = OpenWorld.getZone(targetId)
          if (!pos || !target) continue
          if (dir === 'W' && h.x <= 118 && Math.abs(h.y - pos.y) <= pos.ry) {
            this.enterWorldZone(targetId, 'W', h.hp); return true
          }
          if (dir === 'E' && h.x >= zone.width - 118 && Math.abs(h.y - pos.y) <= pos.ry) {
            this.enterWorldZone(targetId, 'E', h.hp); return true
          }
          if ((dir === 'N' || dir === 'S') && Math.abs(h.x - pos.x) <= pos.rx && Math.abs(h.y - pos.y) <= pos.ry) {
            nearNS = true
            prompt = `${this.touch ? '点进门前往 ' : '按 E 或推方向前往 '}${target.name}`
            useLabel = '进门'
            const pushing = (dir === 'N' && controls.y < -.25) || (dir === 'S' && controls.y > .25)
            this.doorHold = pushing ? this.doorHold + dt : 0
            if (useTap || this.doorHold >= .22) {
              this.enterWorldZone(targetId, dir, h.hp); return true
            }
          }
        }
        if (!nearNS) this.doorHold = 0
      }

      arena.nearPrompt = prompt
      const useBtn = $('[data-touch=use]')
      if (useBtn) { useBtn.hidden = !useLabel; if (useLabel) useBtn.textContent = useLabel }
      return false
    }

    useQuickItem(battle, arena) {
      const p = this.profile, id = p.quickItem || 'stim'
      if (id === 'stim') {
        if (p.stims <= 0) { this.notice('回复针剂已耗尽，去地铁站休息可免费补满'); return }
        if (battle.useItem('stim')) {
          p.stims--
          if (arena?.worldState) arena.worldState.stims = p.stims
          this.notice(`使用回复针剂（剩余 ${p.stims}/${p.maxStims}）`)
          this.persist()
        } else this.notice('生命已满')
        return
      }
      if ((p.items[id] || 0) <= 0) { this.notice(`${RPG.findItem(id).name} 已用完`); return }
      if (battle.useItem(id)) {
        p.items[id]--
        this.notice(`已使用 ${RPG.findItem(id).name}（余 ${p.items[id]}）`)
        this.persist()
      }
    }

    swapWorldWeapon(battle) {
      const wInst = RPG.swapActiveWeapon(this.profile)
      if (!wInst) { this.notice('请先在背包装备第二把武器'); return }
      const tpl = RPG.findWeaponTpl(wInst.tplId)
      const stats = RPG.computeStats(this.profile, this.profile.role)
      battle.swapWeapon(tpl.base)
      battle.hero.atkScale = stats.atkScale
      battle.hero.critBonus = stats.critBonus
      battle.hero.poiseScale = stats.poiseScale
      this.persist()
    }

    // ===================== 4. METRO FAST TRAVEL & WORLD MAP =====================
    openMetroMenu(zone, battle) {
      this.openMetroMap('metro', true)
    }

    openMetroMap(tab = 'metro', atMetro = false) {
      this.mapTab = tab
      const p = this.profile, s = this.story
      const curZone = OpenWorld.getZone(this.zoneId)
      const curDist = OpenWorld.getDistrict(curZone.district)

      const metroBody = `
        <div class="metro-board">
          ${OpenWorld.DISTRICTS.map(d => {
            const open = OpenWorld.isDistrictUnlocked(d.id, s)
            const isHere = d.id === curDist.id
            const hasCorpse = p.corpse && p.corpse.districtId === d.id
            return `<button class="metro-pin${isHere ? ' is-here' : ''}${open ? '' : ' is-locked'}" style="--x:${d.mapX}%;--y:${d.mapY}%;--tone:${d.color}" data-action="rpg:travel:${d.metroZone}" ${open ? '' : 'disabled'}>
              <span class="mp-dot"></span>
              <strong>${clean(this.t(d.name))}</strong>
              <small>${open ? (hasCorpse ? `遗落 ${p.corpse.amount}€$` : `Lv.${d.tier}`) : '未解锁'}</small>
            </button>`
          }).join('')}
        </div>
        <div class="metro-list">
          ${OpenWorld.DISTRICTS.map(d => {
            const open = OpenWorld.isDistrictUnlocked(d.id, s)
            return `<div class="ml-row${open ? '' : ' is-locked'}">
              <div><b style="color:${d.color}">${clean(this.t(d.name))}</b><small>${clean(this.t(d.sub))}</small></div>
              ${open ? `<button class="btn" data-nav data-action="rpg:travel:${d.metroZone}">${d.id === curDist.id ? '本区地铁站' : '乘车前往 →'}</button>`
                : `<small>${clean(d.unlockNote)}</small>`}
            </div>`
          }).join('')}
        </div>`

      const zones = OpenWorld.districtZones(curDist.id)
      const districtBody = `
        <p class="story">当前所在城区：<b style="color:${curDist.color}">${clean(this.t(curDist.name))}</b>（${clean(this.t(curDist.sub))}）</p>
        <div class="zone-list">${zones.map(z => `
          <div class="zl-card${z.id === curZone.id ? ' is-here' : ''}">
            <div>
              <strong>${clean(this.t(z.name))}</strong>
              <small>${z.safe ? '安全区' : z.bossKind ? '首领区域' : z.elite ? '精英区域' : '探索区域'}${z.metro ? ' · 地铁休息点' : ''}</small>
            </div>
            ${z.id === curZone.id ? '<span class="zl-tag">当前位置</span>'
              : `<button class="btn" data-action="rpg:world:${z.id}">前往</button>`}
          </div>`).join('')}</div>`

      this.panel('rpg-metro', 'NIGHT CITY METRO　/　七号线交通网', '自由探索大地图', `
        <div class="tabs">
          <button data-action="rpg:maptab:metro" aria-pressed="${tab === 'metro'}">夜之城七城区地铁图</button>
          <button data-action="rpg:maptab:district" aria-pressed="${tab === 'district'}">当前城区区域 (${zones.length})</button>
        </div>
        ${tab === 'metro' ? metroBody : districtBody}
        <div class="footer">
          <button class="btn primary" data-action="rpg:rest">地铁站休息（回满血 / 补满针剂 / 刷新资源）</button>
          ${this.mode === 'world' ? this.btn('rpg:resume-world', '返回探索', 'play') : this.btn('home', '回到酒吧', 'back')}
        </div>`, true, 0)
    }

    restAtMetro() {
      const p = this.profile
      p.stims = p.maxStims
      this.harvestedNodes = []
      this.marketSeed++
      Story.addBucket(this.story, [3])
      this.persist()
      this.enterWorldZone(this.zoneId, null, null)
      this.notice(`已在地铁站休整：生命与回复针剂 (${p.stims}/${p.maxStims}) 已补满，城区资源已刷新`)
    }

    // ===================== 5. PERMANENT INVENTORY & LOADOUT =====================
    openBag(tab = this.bagTab) {
      this.bagTab = tab
      const p = this.profile, s = this.story
      const stats = RPG.computeStats(p, p.role)
      const role = Battle.roles.find(r => r.id === p.role) || Battle.roles[0]
      const tabs = [['loadout','角色与配装'],['weapons','武器库'],['gear','义体库'],['items','材料与道具'],['quest','任务与清单']]

      let body = ''
      if (tab === 'loadout') {
        const w1 = p.weapons.find(w => w.uid === p.equipped.weapon1)
        const w2 = p.weapons.find(w => w.uid === p.equipped.weapon2)
        body = `
          <div class="bag-hero-row">
            <div class="bag-roles">
              <small>出战主角（四位故事主角）</small>
              <div class="role-pills">${Story.PROTAGONISTS.map(id => {
                const r = Battle.roles.find(x => x.id === id)
                return `<button class="pill${p.role === id ? ' active' : ''}" style="--tone:${r.color}" data-action="rpg:set-role:${id}">${r.alias} · ${r.name}</button>`
              }).join('')}</div>
              <div class="role-pills">${Battle.roleSkills(p.role).map(sk =>
                `<button class="pill${p.skill === sk.id ? ' active' : ''}" data-action="rpg:set-skill:${sk.id}">技能：${sk.name}</button>`).join('')}</div>
            </div>
            <div class="bag-stats">
              <div><small>最大生命</small><b>${stats.maxHp}</b></div>
              <div><small>攻击倍率</small><b>${Math.round(stats.atkScale * 100)}%</b></div>
              <div><small>减伤</small><b>${Math.round((1 - stats.defScale) * 100)}%</b></div>
              <div><small>额外暴击</small><b>+${Math.round(stats.critBonus * 100)}%</b></div>
              <div><small>削韧倍率</small><b>${Math.round(stats.poiseScale * 100)}%</b></div>
              <div><small>持有欧元</small><b class="cyan">€$ ${p.eddies}</b></div>
            </div>
          </div>
          <div class="equip-grid">
            <div class="eq-slot"><small>主武器 (按 X 切换)</small><b>${w1 ? RPG.findWeaponTpl(w1.tplId).name + ' +' + w1.level : '未装备'}</b></div>
            <div class="eq-slot"><small>副武器</small><b>${w2 ? RPG.findWeaponTpl(w2.tplId).name + ' +' + w2.level : '未装备'}</b></div>
            ${[['head','头部义体'],['body','躯干护甲'],['arms','手臂义体'],['legs','腿部义体']].map(([sl, lbl]) => {
              const g = p.gear.find(x => x.uid === p.equipped[sl])
              return `<div class="eq-slot"><small>${lbl}</small><b>${g ? RPG.findGearTpl(g.tplId).name + ' +' + g.level : '空槽'}</b></div>`
            }).join('')}
          </div>
          <div class="line"><h3>永久芯片槽（最多装备 2 枚）</h3><small>已收集 ${p.chipsOwned.length} / ${Battle.chips.length}</small></div>
          <div class="chip-pills">${p.chipsOwned.map(id => {
            const c = Battle.chips.find(x => x.id === id)
            const on = p.equipped.chips.includes(id)
            return `<button class="pill${on ? ' active' : ''}" data-action="rpg:toggle-chip:${id}" title="${c.desc}">${on ? '✓ ' : ''}${c.name}</button>`
          }).join('')}</div>`
      } else if (tab === 'weapons') {
        body = `<div class="inv-list">${p.weapons.map(w => {
          const tpl = RPG.findWeaponTpl(w.tplId), t = RPG.TIERS[tpl.tier]
          const is1 = p.equipped.weapon1 === w.uid, is2 = p.equipped.weapon2 === w.uid
          const afs = [w.affix5, w.affix10].filter(Boolean).map(id => RPG.findAffix(id).name).join(' · ')
          return `<div class="inv-row" style="--tone:${t.color}">
            <div>
              <strong style="color:${t.color}">[${t.name}] ${clean(this.t(tpl.name))} +${w.level}</strong>
              <small>${Battle.weapons.find(x => x.id === tpl.base).name} · 攻+${tpl.atk + w.level * 4} · 削韧+${tpl.poise + w.level * 2}${afs ? ' · 词条：' + afs : ''}${tpl.perk ? ' · ' + tpl.perk : ''}</small>
            </div>
            <div class="inv-acts">
              <button class="btn${is1 ? ' primary' : ''}" data-action="rpg:eq-w1:${w.uid}">${is1 ? '主手已装' : '装主手'}</button>
              <button class="btn${is2 ? ' primary' : ''}" data-action="rpg:eq-w2:${w.uid}">${is2 ? '副手已装' : '装副手'}</button>
            </div>
          </div>`
        }).join('')}</div>`
      } else if (tab === 'gear') {
        const slotNames = {head:'头部', body:'躯干', arms:'手臂', legs:'腿部'}
        body = `<div class="inv-list">${p.gear.length ? p.gear.map(g => {
          const tpl = RPG.findGearTpl(g.tplId), t = RPG.TIERS[tpl.tier]
          const on = p.equipped[g.slot] === g.uid
          const afs = [g.affix5, g.affix10].filter(Boolean).map(id => RPG.findAffix(id).name).join(' · ')
          return `<div class="inv-row" style="--tone:${t.color}">
            <div>
              <strong style="color:${t.color}">[${t.name}·${slotNames[g.slot]}] ${clean(this.t(tpl.name))} +${g.level}</strong>
              <small>${tpl.hp ? `生命+${Math.round(tpl.hp * (1 + g.level * .12))} ` : ''}${tpl.atk ? `攻+${Math.round(tpl.atk * (1 + g.level * .12))} ` : ''}${tpl.def ? `减伤+${Math.round(tpl.def * 100)}% ` : ''}${tpl.crit ? `暴击+${Math.round(tpl.crit * 100)}% ` : ''}${afs ? ' · ' + afs : ''}</small>
            </div>
            <div class="inv-acts">
              <button class="btn${on ? ' primary' : ''}" data-action="rpg:eq-gear:${g.uid}">${on ? '已装备' : '装备'}</button>
            </div>
          </div>`
        }).join('') : '<p class="story">暂无义体，可在白芷义体诊所购买或打怪掉落。</p>'}</div>`
      } else if (tab === 'items') {
        body = `
          <div class="line"><h3>消耗道具（战斗按 Q 使用快捷栏）</h3><small>当前快捷：${RPG.findItem(p.quickItem).name}</small></div>
          <div class="inv-list">${RPG.ITEMS.map(it => {
            const qty = it.id === 'stim' ? `${p.stims}/${p.maxStims}` : (p.items[it.id] || 0)
            const isQ = p.quickItem === it.id
            return `<div class="inv-row">
              <div><strong>${it.name}　<span class="cyan">×${qty}</span></strong><small>${it.desc}</small></div>
              <button class="btn${isQ ? ' primary' : ''}" data-action="rpg:quick:${it.id}">${isQ ? '快捷已选' : '设为快捷(Q)'}</button>
            </div>`
          }).join('')}</div>
          <div class="line"><h3>强化材料</h3><small>用于扳手工坊强化与合成</small></div>
          <div class="mat-grid">${RPG.MATERIALS.map(m => `
            <div class="mat-card" style="--tone:${RPG.TIERS[m.tier].color}">
              <b>${clean(this.t(m.name))}</b><strong>×${p.materials[m.id] || 0}</strong><small>${m.desc}</small>
            </div>`).join('')}</div>`
      } else {
        body = `
          <div class="line"><h3>剧情遗物</h3><small>${p.questItems.length} / ${Object.keys(RPG.QUEST_ITEMS).length}</small></div>
          <div class="inv-list">${p.questItems.length ? p.questItems.map(id => {
            const q = RPG.QUEST_ITEMS[id]
            return `<div class="inv-row"><div><strong>${clean(this.t(q.name))}</strong><small>${clean(this.t(q.desc))}</small></div></div>`
          }).join('') : '<p class="story">推进主线与个人线收集关键遗物。</p>'}</div>
          <div class="line"><h3>夜隼的十八岁清单</h3><small>已完成 ${s.bucket.length} / 18</small></div>
          <div class="bucket-grid">${Story.BUCKET_LIST.map(b => {
            const done = s.bucket.includes(b.id)
            return `<div class="bucket-item${done ? ' is-done' : ''}"><span>${String(b.id).padStart(2, '0')}</span><p>${clean(this.t(b.text))}</p></div>`
          }).join('')}</div>`
      }

      this.panel('rpg-bag', `INVENTORY　/　€$ ${p.eddies}`, '永久背包与装备', `
        <div class="tabs">${tabs.map(([id, lbl]) =>
          `<button data-action="rpg:bag:${id}" aria-pressed="${id === tab}">${lbl}</button>`).join('')}</div>
        ${body}
        <div class="footer">
          ${p.activeBuff ? `<small class="cyan">生效餐饮/调酒：${p.activeBuff.name}</small>` : '<small>所有欧元、装备与强化等级永久保留</small>'}
          ${this.mode === 'world' ? this.btn('rpg:resume-world', '返回探索', 'play') : this.btn('home', '回到酒吧', 'back')}
        </div>`, true, 0)
    }

    // ===================== 6. SIX STORY-CHARACTER NPC SHOPS =====================
    openShop(shopId = this.shopId, tab = '') {
      const shop = RPG.SHOPS[shopId] || RPG.SHOPS.bar
      this.shopId = shop.id
      this.shopTab = tab && shop.tabs.includes(tab) ? tab : shop.tabs[0]
      const p = this.profile

      const tabNames = {
        drinks:'特调加成', bounties:'委托悬赏板', upgrade:'装备强化 (+10)', craft:'道具合成',
        salvage:'拆解与重铸', gear:'义体改装', stims:'针剂扩容', weapons:'武器军火',
        ammo:'战术手雷', materials:'基础材料', supplies:'杂货补给', rare:'黑市稀货'
      }

      let body = ''
      if (this.shopTab === 'drinks') {
        const menu = [
          {id:'d_soda', name:'蓝冰苏打', price:40, desc:'攻击 +8%，削韧 +10%（持续 3 场）。', buff:{name:'蓝冰苏打', atkPct:.08, hpPct:0, poisePct:.10, runsLeft:3}},
          {id:'d_sun',  name:'日出电台', price:85, desc:'最大生命 +15%，攻击 +12%（持续 3 场）。', buff:{name:'日出电台', atkPct:.12, hpPct:.15, poisePct:0, runsLeft:3}},
          {id:'d_neb',  name:'星云特调', price:150, desc:'全属性强效：生命 +20%、攻击 +18%、削韧 +20%。', buff:{name:'星云特调', atkPct:.18, hpPct:.20, poisePct:.20, runsLeft:4}}
        ]
        body = `<div class="inv-list">${menu.map(d => `
          <div class="inv-row">
            <div><strong>${d.name}</strong><small>${d.desc}</small></div>
            <button class="btn primary" data-action="rpg:buy-drink:${d.id}" ${p.eddies < d.price ? 'disabled' : ''}>${d.price} €$</button>
          </div>`).join('')}</div>`
      } else if (this.shopTab === 'bounties') {
        body = `<div class="inv-list">${RPG.BOUNTIES.map(b => {
          const st = p.bounties[b.id] || {}
          const prog = st.progress || 0
          const ready = st.accepted && !st.claimed && prog >= b.target
          return `<div class="inv-row">
            <div>
              <strong>${clean(b.name)} ${st.claimed ? '（已完成）' : st.accepted ? `(${prog}/${b.target})` : ''}</strong>
              <small>${clean(b.desc)} · 奖励 ${b.rewardEddies} €$ + ${RPG.findMat(b.rewardMat).name} ×${b.rewardQty}</small>
            </div>
            ${st.claimed ? '<small>已领奖</small>'
              : ready ? `<button class="btn primary" data-action="rpg:bounty-claim:${b.id}">领取悬赏</button>`
              : st.accepted ? '<small class="cyan">进行中</small>'
              : `<button class="btn" data-action="rpg:bounty-accept:${b.id}">接取</button>`}
          </div>`
        }).join('')}</div>`
      } else if (this.shopTab === 'upgrade') {
        const all = [
          ...p.weapons.map(w => ({kind:'weapon', inst:w, tpl:RPG.findWeaponTpl(w.tplId)})),
          ...p.gear.map(g => ({kind:'gear', inst:g, tpl:RPG.findGearTpl(g.tplId)}))
        ]
        body = `<p class="tip">强化 100% 成功不掉级；+5 与 +10 自动解锁额外词条！</p>
        <div class="inv-list">${all.map(({kind, inst, tpl}) => {
          const cost = RPG.upgradeCost(inst)
          const ok = cost && RPG.canAfford(p, cost)
          const costStr = cost ? `${cost.eddies} €$ + ` + Object.entries(cost.mats).map(([m, q]) => `${RPG.findMat(m).name}×${q}`).join(' ') : '已满级 +10'
          const afs = [inst.affix5, inst.affix10].filter(Boolean).map(id => RPG.findAffix(id).name).join(' · ')
          return `<div class="inv-row" style="--tone:${RPG.TIERS[tpl.tier].color}">
            <div>
              <strong style="color:${RPG.TIERS[tpl.tier].color}">${clean(this.t(tpl.name))} +${inst.level}</strong>
              <small>${costStr}${afs ? ' · 词条：' + afs : ''}</small>
            </div>
            <button class="btn primary" data-action="rpg:upgrade:${kind}:${inst.uid}" ${ok ? '' : 'disabled'}>${cost ? `强化 → +${inst.level + 1}` : 'MAX'}</button>
          </div>`
        }).join('')}</div>`
      } else if (this.shopTab === 'craft') {
        const recipes = [
          {id:'adreno',   eddies:30, mats:{gel:1, circuit:1}},
          {id:'emp',      eddies:35, mats:{circuit:2, scrap:2}},
          {id:'antidote', eddies:25, mats:{gel:1, scrap:1}}
        ]
        body = `<div class="inv-list">${recipes.map(r => {
          const it = RPG.findItem(r.id), ok = RPG.canAfford(p, r)
          const costStr = `${r.eddies} €$ + ` + Object.entries(r.mats).map(([m, q]) => `${RPG.findMat(m).name}×${q}`).join(' ')
          return `<div class="inv-row">
            <div><strong>${it.name}（持有 ${p.items[r.id] || 0}）</strong><small>${it.desc} · 消耗：${costStr}</small></div>
            <button class="btn primary" data-action="rpg:craft:${r.id}" ${ok ? '' : 'disabled'}>合成 ×1</button>
          </div>`
        }).join('')}</div>`
      } else if (this.shopTab === 'salvage') {
        const all = [
          ...p.weapons.map(w => ({kind:'weapon', inst:w, tpl:RPG.findWeaponTpl(w.tplId)})),
          ...p.gear.map(g => ({kind:'gear', inst:g, tpl:RPG.findGearTpl(g.tplId)}))
        ]
        body = `<div class="inv-list">${all.map(({kind, inst, tpl}) => {
          const hasAffix = !!(inst.affix5 || inst.affix10)
          const eq = p.equipped
          const equipped = kind === 'weapon' ? (eq.weapon1 === inst.uid || eq.weapon2 === inst.uid) : [eq.head, eq.body, eq.arms, eq.legs].includes(inst.uid)
          return `<div class="inv-row">
            <div><strong>${clean(this.t(tpl.name))} +${inst.level} ${equipped ? '(已装备)' : ''}</strong>
            <small>${hasAffix ? '词条：' + [inst.affix5, inst.affix10].filter(Boolean).map(id => RPG.findAffix(id).name).join(' · ') : '强化至 +5 解锁重铸词条'}</small></div>
            <div class="inv-acts">
              <button class="btn" data-action="rpg:reforge:${kind}:${inst.uid}" ${hasAffix ? '' : 'disabled'}>重铸 (90€$)</button>
              <button class="btn" data-action="rpg:salvage:${kind}:${inst.uid}" ${equipped ? 'disabled' : ''}>拆解</button>
            </div>
          </div>`
        }).join('')}</div>`
      } else if (this.shopTab === 'stims') {
        const nextCap = p.maxStims < 6 ? 180 + (p.maxStims - 3) * 160 : null
        body = `<div class="inv-list">
          <div class="inv-row">
            <div><strong>扩容回复针剂槽（当前上限 ${p.maxStims} / 6）</strong><small>永久提升携带上限，在地铁站免费补满。</small></div>
            <button class="btn primary" data-action="rpg:expand-stim" ${nextCap && p.eddies >= nextCap ? '' : 'disabled'}>${nextCap ? `${nextCap} €$` : '已满级'}</button>
          </div>
          <div class="inv-row">
            <div><strong>白芷紧急补针</strong><small>立刻补满全部回复针剂。</small></div>
            <button class="btn" data-action="rpg:refill-stim" ${p.stims < p.maxStims && p.eddies >= 30 ? '' : 'disabled'}>30 €$</button>
          </div>
        </div>`
      } else {
        let stock = RPG.shopStock(shop.id, this.marketSeed)
        if (this.shopTab === 'ammo' || this.shopTab === 'supplies') stock = RPG.ITEMS.filter(i => i.id !== 'stim' && i.id !== 'ramen')
        if (this.shopTab === 'materials') stock = RPG.MATERIALS.slice(0, 4)
        body = `<div class="inv-list">${stock.map(entry => {
          const isWeapon = !!entry.base, isGear = !!entry.slot, isItem = !!entry.usable
          const kind = isWeapon ? 'weapon' : isGear ? 'gear' : isItem ? 'item' : 'mat'
          const t = RPG.TIERS[entry.tier] || RPG.TIERS.common
          const price = this.shopTab === 'rare' ? Math.round(entry.price * .88) : entry.price
          return `<div class="inv-row" style="--tone:${t.color}">
            <div>
              <strong style="color:${t.color}">[${t.name}] ${clean(this.t(entry.name))}</strong>
              <small>${clean(this.t(entry.desc || entry.perk || (isWeapon ? `基础攻+${entry.atk} · 削韧+${entry.poise}` : `生命+${entry.hp} · 攻+${entry.atk} · 减伤+${Math.round((entry.def || 0) * 100)}%`)))}</small>
            </div>
            <button class="btn primary" data-action="rpg:buy:${kind}:${entry.id}:${price}" ${p.eddies < price ? 'disabled' : ''}>${price} €$</button>
          </div>`
        }).join('')}</div>`
      }

      this.panel('rpg-shop', `${clean(this.t(shop.name))}　/　€$ ${p.eddies}`, clean(this.t(shop.owner)), `
        <div class="shop-quote">${this.portraitHTML(shop.portrait)}<p>${clean(this.t(shop.quote))}</p></div>
        <div class="tabs">${shop.tabs.map(t =>
          `<button data-action="rpg:shop:${shop.id}:${t}" aria-pressed="${t === this.shopTab}">${tabNames[t] || t}</button>`).join('')}</div>
        ${body}
        <div class="footer">
          <div class="shop-nav">
            ${Object.values(RPG.SHOPS).map(sh => `<button class="pill${sh.id === shop.id ? ' active' : ''}" data-action="rpg:shop:${sh.id}">${clean(this.t(sh.owner))}</button>`).join('')}
          </div>
          ${this.mode === 'world' ? this.btn('rpg:resume-world', '返回街道', 'play') : this.btn('home', '回到酒吧', 'back')}
        </div>`, true, 0)
    }

    // ===================== 7. CASUAL MINI-GAMES =====================
    openCasual(kind) {
      this.fishActive = false
      const p = this.profile
      if (kind === 'ramen') {
        this.panel('rpg-casual', 'WATSON NOODLES　/　阿婆拉面摊', '手工真骨拉面', `
          <div class="shop-quote">${this.portraitHTML('npc:apo')}<p>“小姑娘，夜之城到处都是合成蛋白，来阿婆这儿吃碗真汤面，打架才有力气！”</p></div>
          <div class="inv-list">${Casual.RAMEN_MENU.map(r => `
            <div class="inv-row">
              <div><strong>${r.name}</strong><small>${r.desc}</small></div>
              <button class="btn primary" data-action="rpg:eat-ramen:${r.id}" ${p.eddies < r.price ? 'disabled' : ''}>${r.price} €$</button>
            </div>`).join('')}</div>
          <div class="footer"><small>余额：€$ ${p.eddies}</small>${this.mode === 'world' ? this.btn('rpg:resume-world', '返回夜市', 'play') : this.btn('home', '回到酒吧', 'back')}</div>`, true, 0)
      } else if (kind === 'dice') {
        const last = this.lastDice ? `<p class="tip">上局结果：骰子 <b>${this.lastDice.d1} + ${this.lastDice.d2} = ${this.lastDice.sum}</b> · ${this.lastDice.win ? `赢得 <b class="cyan">+${this.lastDice.win} €$</b>！` : '本局未中'}</p>` : ''
        this.panel('rpg-casual', 'PACIFICA CASINO　/　红桃的霓虹骰盅', '霓虹骰盅', `
          <div class="shop-quote">${this.portraitHTML('gambler')}<p>“压小 (2–6) 或压大 (8–12) 赔率 2 倍，压幸运七 (7) 赔率 4 倍！敢赌一把吗？”</p></div>
          ${last}
          <div class="casino-bets">
            ${[50, 150, 300].map(bet => `
              <div class="cb-row">
                <b>下注 ${bet} €$</b>
                <button class="btn" data-action="rpg:dice:${bet}:small" ${p.eddies < bet ? 'disabled' : ''}>压小 (×2)</button>
                <button class="btn primary" data-action="rpg:dice:${bet}:seven" ${p.eddies < bet ? 'disabled' : ''}>压七 (×4)</button>
                <button class="btn" data-action="rpg:dice:${bet}:big" ${p.eddies < bet ? 'disabled' : ''}>压大 (×2)</button>
              </div>`).join('')}
          </div>
          <div class="footer"><small>余额：€$ ${p.eddies}</small>
            <button class="btn" data-action="rpg:casual:blackjack">切换 21 点</button>
            ${this.mode === 'world' ? this.btn('rpg:resume-world', '返回赌场', 'play') : this.btn('home', '回到酒吧', 'back')}
          </div>`, true, 0)
      } else if (kind === 'blackjack') {
        const bj = this.bj
        const body = !bj ? `
          <p class="story">凑近 21 点但不爆牌即可赢得 2 倍下注欧元。</p>
          <div class="casino-bets"><div class="cb-row"><b>开局下注</b>
            ${[50, 150, 300].map(bet => `<button class="btn primary" data-action="rpg:bj-start:${bet}" ${p.eddies < bet ? 'disabled' : ''}>下注 ${bet} €$</button>`).join('')}
          </div></div>`
        : `<div class="bj-table">
            <div><small>庄家手牌 (${bj.done ? Casual.handValue(bj.dealer) : '?'})</small>
              <div class="bj-cards">${bj.dealer.map((c, i) => `<span>${bj.done || i === 0 ? c.label : '??'}</span>`).join('')}</div></div>
            <div><small>你的手牌 (${Casual.handValue(bj.player)}) · 下注 ${bj.bet} €$</small>
              <div class="bj-cards">${bj.player.map(c => `<span>${c.label}</span>`).join('')}</div></div>
          </div>
          ${bj.done ? `<p class="tip">${bj.msg}</p><div class="footer"><button class="btn primary" data-action="rpg:bj-reset">再来一局</button></div>`
            : `<div class="footer"><button class="btn primary" data-action="rpg:bj-hit">要牌</button><button class="btn" data-action="rpg:bj-stand">停牌结算</button></div>`}`
        this.panel('rpg-casual', 'PACIFICA CASINO　/　夜城 21 点', '霓虹 21 点', `
          ${body}
          <div class="footer"><small>余额：€$ ${p.eddies}</small>
            <button class="btn" data-action="rpg:casual:dice">切换骰盅</button>
            ${this.mode === 'world' ? this.btn('rpg:resume-world', '返回赌场', 'play') : this.btn('home', '回到酒吧', 'back')}
          </div>`, true, 0)
      } else if (kind === 'fish') {
        this.fishActive = true
        this.fishPos = .15
        this.fishDir = 1
        this.fishGoal = .3 + Math.random() * .4
        this.panel('rpg-casual', 'EMBER PIER　/　余烬码头夜钓', '雨夜夜钓', `
          <p class="story">在浮标滑过黄金咬钩区时点击「提竿」（或按空格），可钓出材料、欧元与隐藏漂流瓶！</p>
          <div class="timing"><div id="fish-goal" style="left:${this.fishGoal * 100}%"></div><div id="fish-needle" style="left:15%"></div></div>
          ${this.fishLast ? `<p class="tip">${clean(this.fishLast)}</p>` : ''}
          <div class="footer">
            <button class="btn primary" data-action="rpg:fish-reel">提竿！（Space）</button>
            <small>累计夜钓 ${p.stats.fish || 0} 次 · 余额 €$ ${p.eddies}</small>
            ${this.mode === 'world' ? this.btn('rpg:resume-world', '返回码头', 'play') : this.btn('home', '回到酒吧', 'back')}
          </div>`, true, 0)
      }
    }

    tickCasual(dt) {
      if (!this.fishActive) return
      this.fishPos += this.fishDir * dt * 1.15
      if (this.fishPos >= 1) { this.fishPos = 1; this.fishDir = -1 }
      if (this.fishPos <= 0) { this.fishPos = 0; this.fishDir = 1 }
      const needle = $('#fish-needle')
      if (needle) needle.style.left = (this.fishPos * 100) + '%'
    }

    reelFish() {
      const miss = Math.abs(this.fishPos - this.fishGoal)
      const acc = miss <= .055 ? 'perfect' : miss <= .145 ? 'good' : 'miss'
      const loot = Casual.rollFishCatch(acc)
      const p = this.profile
      if (!loot) {
        this.fishLast = '脱钩了！再试一次，盯紧黄色中心区。'
        this.sfx('hit')
      } else {
        p.eddies += loot.eddies
        p.materials[loot.mat] = (p.materials[loot.mat] || 0) + loot.qty
        RPG.recordBountyProgress(p, 'fish', 1)
        Story.addBucket(this.story, [4, 15])
        this.sfx('pulse')
        this.fishLast = `${acc === 'perfect' ? '【完美提竿！】' : '钓到了：'}「${loot.name}」 · +${loot.eddies} €$, ${RPG.findMat(loot.mat).name} ×${loot.qty} — ${loot.lore}`
        this.persist()
      }
      this.openCasual('fish')
    }

    // ===================== 8. ACTION DISPATCHER =====================
    handle(parts) {
      const [cmd, a, b, c] = parts
      const p = this.profile
      switch (cmd) {
        case 'timeline': this.openTimeline(); break
        case 'track': this.openTimeline(a); break
        case 'news': this.openNews(); break
        case 'chapter': this.startChapter(a); break
        case 'dlg-next': this.advanceDialogue(); break
        case 'dlg-choice': this.pickDialogueChoice(a); break
        case 'dlg-skip': this.skipDialogue(); break
        case 'ending': this.triggerEnding(a); break
        case 'world': this.enterWorldZone(a || this.zoneId); break
        case 'resume-world': this.enterWorldZone(this.zoneId, null, this.getHeroHp?.() ?? null); break
        case 'metro': this.openMetroMap('metro'); break
        case 'maptab': this.openMetroMap(a); break
        case 'travel':
          Story.addBucket(this.story, [3])
          this.enterWorldZone(a)
          this.notice(`已搭乘七号线抵达「${OpenWorld.getZone(a).name}」`)
          break
        case 'rest': this.restAtMetro(); break
        case 'bag': this.openBag(a || this.bagTab); break
        case 'set-role': {
          const r = Battle.roles.find(x => x.id === a)
          if (r) { p.role = r.id; p.skill = r.skill; this.persist(); this.openBag('loadout') }
          break
        }
        case 'set-skill': p.skill = a; this.persist(); this.openBag('loadout'); break
        case 'toggle-chip': {
          const arr = p.equipped.chips
          const idx = arr.indexOf(a)
          if (idx >= 0) arr.splice(idx, 1)
          else { if (arr.length >= 2) arr.shift(); arr.push(a) }
          this.persist(); this.openBag('loadout'); break
        }
        case 'eq-w1':
          if (p.equipped.weapon2 === a) p.equipped.weapon2 = p.equipped.weapon1
          p.equipped.weapon1 = a; this.persist(); this.openBag('weapons'); break
        case 'eq-w2':
          if (p.equipped.weapon1 === a) p.equipped.weapon1 = p.equipped.weapon2
          p.equipped.weapon2 = a; this.persist(); this.openBag('weapons'); break
        case 'eq-gear': {
          const g = p.gear.find(x => x.uid === a)
          if (g) { p.equipped[g.slot] = g.uid; this.persist(); this.openBag('gear') }
          break
        }
        case 'quick': p.quickItem = a; this.persist(); this.openBag('items'); break
        case 'shop': this.openShop(a, b); break
        case 'buy-drink': {
          const prices = {d_soda:40, d_sun:85, d_neb:150}
          const buffs = {
            d_soda:{name:'蓝冰苏打', atkPct:.08, hpPct:0, poisePct:.10, runsLeft:3},
            d_sun: {name:'日出电台', atkPct:.12, hpPct:.15, poisePct:0, runsLeft:3},
            d_neb: {name:'星云特调', atkPct:.18, hpPct:.20, poisePct:.20, runsLeft:4}
          }
          const cost = prices[a]
          if (cost && p.eddies >= cost) {
            p.eddies -= cost; p.activeBuff = buffs[a]
            Story.addBucket(this.story, [8])
            this.persist(); this.openShop('bar', 'drinks'); this.notice(`已享用「${buffs[a].name}」`)
          }
          break
        }
        case 'bounty-accept':
          p.bounties[a] = {accepted: true, progress: 0, claimed: false}
          this.persist(); this.openShop('bar', 'bounties'); this.notice('已接取委托悬赏'); break
        case 'bounty-claim': {
          const res = RPG.claimBounty(p, a)
          if (res) { this.persist(); this.openShop('bar', 'bounties'); this.notice(`悬赏结算：+${res.eddies} €$, ${res.mat} ×${res.qty}`) }
          break
        }
        case 'upgrade': {
          const res = RPG.upgradeItem(p, a, b)
          if (res.ok) {
            Story.addBucket(this.story, [6])
            this.sfx('pulse'); this.persist(); this.openShop('workshop', 'upgrade')
            this.notice(`强化成功 → +${res.level}${res.unlocked ? ` · 解锁词条「${res.unlocked.name}」!` : ''}`)
          } else this.notice(res.reason)
          break
        }
        case 'craft': {
          const recipes = {adreno:{eddies:30,mats:{gel:1,circuit:1}}, emp:{eddies:35,mats:{circuit:2,scrap:2}}, antidote:{eddies:25,mats:{gel:1,scrap:1}}}
          if (RPG.spend(p, recipes[a])) {
            p.items[a] = (p.items[a] || 0) + 1
            this.sfx('pulse'); this.persist(); this.openShop('workshop', 'craft')
            this.notice(`合成成功：${RPG.findItem(a).name} ×1`)
          }
          break
        }
        case 'reforge': {
          const res = RPG.reforgeItem(p, a, b)
          if (res.ok) { this.sfx('pulse'); this.persist(); this.openShop('workshop', 'salvage'); this.notice('词条重铸完成！') }
          else this.notice(res.reason)
          break
        }
        case 'salvage': {
          const res = RPG.salvageItem(p, a, b)
          if (res.ok) {
            this.sfx('select'); this.persist(); this.openShop('workshop', 'salvage')
            this.notice(`拆解获得：+${res.eddies} €$, 废铁×${res.scrap}${res.alloy ? `, 合金×${res.alloy}` : ''}`)
          } else this.notice(res.reason)
          break
        }
        case 'expand-stim': {
          const cost = 180 + (p.maxStims - 3) * 160
          if (p.maxStims < 6 && p.eddies >= cost) {
            p.eddies -= cost; p.maxStims++; p.stims = p.maxStims
            this.sfx('pulse'); this.persist(); this.openShop('clinic', 'stims')
            this.notice(`回复针剂上限提升至 ${p.maxStims}`)
          }
          break
        }
        case 'refill-stim':
          if (p.eddies >= 30 && p.stims < p.maxStims) {
            p.eddies -= 30; p.stims = p.maxStims
            this.persist(); this.openShop('clinic', 'stims'); this.notice('回复针剂已补满')
          }
          break
        case 'buy': {
          const kind = a, id = b, price = Number(c)
          if (p.eddies < price) { this.notice('欧元不足'); break }
          p.eddies -= price
          if (kind === 'weapon') p.weapons.push(RPG.makeWeaponInstance(id, 0))
          else if (kind === 'gear') p.gear.push(RPG.makeGearInstance(id, 0))
          else if (kind === 'item') p.items[id] = (p.items[id] || 0) + 1
          else if (kind === 'mat') p.materials[id] = (p.materials[id] || 0) + 1
          this.sfx('select'); this.persist(); this.openShop(this.shopId, this.shopTab)
          this.notice('购买成功，已存入永久背包')
          break
        }
        case 'casual': this.openCasual(a); break
        case 'eat-ramen': {
          const r = Casual.RAMEN_MENU.find(x => x.id === a)
          if (r && p.eddies >= r.price) {
            p.eddies -= r.price; p.activeBuff = {...r.buff}; p.stims = p.maxStims
            p.stats.ramen = (p.stats.ramen || 0) + 1
            Story.addBucket(this.story, [1, 8])
            this.sfx('pulse'); this.persist(); this.openCasual('ramen')
            this.notice(`已享用「${r.name}」· 针剂已补满！`)
          }
          break
        }
        case 'dice': {
          const bet = Number(a), pick = b
          if (p.eddies < bet) break
          p.eddies -= bet
          const res = Casual.rollDiceGame(bet, pick)
          p.eddies += res.win
          if (res.win > 0) { p.stats.casinoWon = (p.stats.casinoWon || 0) + res.win; Story.addBucket(this.story, [10]) }
          this.lastDice = res
          this.sfx(res.win ? 'pulse' : 'hit'); this.persist(); this.openCasual('dice')
          break
        }
        case 'bj-start': {
          const bet = Number(a)
          if (p.eddies < bet) break
          p.eddies -= bet
          this.bj = {bet, player: [Casual.drawCard(), Casual.drawCard()], dealer: [Casual.drawCard(), Casual.drawCard()], done: false, msg: ''}
          this.persist(); this.openCasual('blackjack'); break
        }
        case 'bj-hit': {
          if (!this.bj || this.bj.done) break
          this.bj.player.push(Casual.drawCard())
          if (Casual.handValue(this.bj.player) > 21) {
            this.bj.done = true; this.bj.msg = '爆牌了！庄家通吃。'
          }
          this.openCasual('blackjack'); break
        }
        case 'bj-stand': {
          if (!this.bj || this.bj.done) break
          while (Casual.handValue(this.bj.dealer) < 17) this.bj.dealer.push(Casual.drawCard())
          const pv = Casual.handValue(this.bj.player), dv = Casual.handValue(this.bj.dealer)
          this.bj.done = true
          if (dv > 21 || pv > dv) {
            const win = this.bj.bet * 2; p.eddies += win
            p.stats.casinoWon = (p.stats.casinoWon || 0) + win
            Story.addBucket(this.story, [10])
            this.bj.msg = `你赢了！获得 +${win} €$`
            this.sfx('pulse')
          } else if (pv === dv) {
            p.eddies += this.bj.bet; this.bj.msg = '平局，退还下注欧元。'
          } else {
            this.bj.msg = '庄家点数更大，本局落败。'
          }
          this.persist(); this.openCasual('blackjack'); break
        }
        case 'bj-reset': this.bj = null; this.openCasual('blackjack'); break
        case 'fish-reel': this.reelFish(); break
      }
    }
  }

  globalThis.RpgUI = RpgUI
})()
