// Generates a connected 7-room branching metro station network on a 2D grid.
// Each combat room holds one encounter (no in-place multi-wave spawns); new enemies
// appear only when entering an unexplored room. Pure data, safe for JSON save/load.
(() => {
  'use strict'

  const DIRS = [
    {key:'E', dx:1, dy:0, opp:'W'},
    {key:'W', dx:-1, dy:0, opp:'E'},
    {key:'N', dx:0, dy:-1, opp:'S'},
    {key:'S', dx:0, dy:1, opp:'N'}
  ]

  const TEMPLATES = {
    start:   {name:'七号入口',   bg:'gate', width:2240, rewards:1, wave:['hound','hound'], badge:'入口', tone:'#f2ede4'},
    combat1: {name:'换乘连廊',   bg:'gate', width:2240, rewards:1, wave:['guard','hound','drone'], badge:'交战', tone:'#89c2c9'},
    combat2: {name:'货运东线',   bg:'rail', width:2240, rewards:1, wave:['guard','guard','hound','drone'], badge:'交战', tone:'#89c2c9'},
    supply:  {name:'废弃补给舱', bg:'rail', width:1760, rewards:1, wave:[], badge:'芯片', tone:'#f0c446'},
    repair:  {name:'紧急维修间', bg:'lab',  width:1760, rewards:0, wave:[], badge:'休整', tone:'#64ffc0'},
    elite:   {name:'安保隔离区', bg:'lab',  width:2240, rewards:2, wave:['guard','guard','hound','drone'], elite:true, badge:'精英', tone:'#ff9044'},
    boss:    {name:'记忆库',     bg:'core', width:1800, rewards:0, wave:['boss'], badge:'首领', tone:'#e6394c'}
  }

  function makeRng(seed) {
    let s = (seed >>> 0) || 1
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0
      return s / 4294967296
    }
  }

  function shuffle(arr, rng) {
    const out = arr.slice()
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
  }

  function generate(seed = Date.now(), difficulty = 'normal') {
    const rng = makeRng(seed)
    const occupied = new Map()
    const rooms = {}
    const coordKey = (x, y) => `${x},${y}`

    function addRoom(id, gx, gy, kind) {
      const t = TEMPLATES[kind]
      const room = {
        id, gx, gy, kind,
        name: t.name,
        bg: t.bg,
        width: t.width,
        rewards: t.rewards,
        elite: !!t.elite,
        badge: t.badge,
        tone: t.tone,
        wave: t.wave.slice(),
        exits: {},
        visited: kind === 'start',
        cleared: t.wave.length === 0,
        looted: false
      }
      rooms[id] = room
      occupied.set(coordKey(gx, gy), id)
      return room
    }

    function connect(a, b) {
      const dx = b.gx - a.gx, dy = b.gy - a.gy
      const dir = DIRS.find(d => d.dx === dx && d.dy === dy)
      if (!dir) return
      a.exits[dir.key] = b.id
      b.exits[dir.opp] = a.id
    }

    // 1. Main 4-room spine: start -> combat1 -> combat2 -> boss (generally eastward with turns)
    const spineKinds = ['start', 'combat1', 'combat2', 'boss']
    const spine = []
    let cx = 0, cy = 0
    spine.push(addRoom('r0', cx, cy, spineKinds[0]))

    for (let step = 1; step < spineKinds.length; step++) {
      // Favor Eastward progression so the station reads cleanly left-to-right, while allowing N/S turns.
      const preferred = step === 3
        ? ['E', 'N', 'S']
        : shuffle(['E', 'E', 'N', 'S'], rng)
      let placed = null
      for (const k of [...preferred, 'E', 'N', 'S', 'W']) {
        const d = DIRS.find(item => item.key === k)
        const nx = cx + d.dx, ny = cy + d.dy
        if (Math.abs(ny) > 1) continue
        if (occupied.has(coordKey(nx, ny))) continue
        // Avoid placing boss adjacent to start
        if (step === 3 && Math.abs(nx) + Math.abs(ny) <= 1) continue
        placed = addRoom('r' + step, nx, ny, spineKinds[step])
        connect(spine[step - 1], placed)
        cx = nx; cy = ny
        break
      }
      if (!placed) {
        // Guaranteed fallback strictly to the right
        while (occupied.has(coordKey(cx + 1, cy))) cx++
        placed = addRoom('r' + step, cx + 1, cy, spineKinds[step])
        connect(spine[step - 1], placed)
        cx = placed.gx; cy = placed.gy
      }
      spine.push(placed)
    }

    // 2. Attach 3 side branches (supply, repair, elite) off the first 3 spine rooms (never directly off boss).
    const branchKinds = shuffle(['supply', 'repair', 'elite'], rng)
    const anchors = shuffle([spine[0], spine[1], spine[2]], rng)
    let nextId = spine.length
    for (let i = 0; i < branchKinds.length; i++) {
      const kind = branchKinds[i]
      const hostCandidates = [anchors[i], spine[1], spine[2], spine[0]]
      let added = null
      for (const host of hostCandidates) {
        for (const d of shuffle(DIRS, rng)) {
          const nx = host.gx + d.dx, ny = host.gy + d.dy
          if (Math.abs(ny) > 2 || occupied.has(coordKey(nx, ny))) continue
          // Don't accidentally connect a branch adjacent to boss unless it's not linked
          added = addRoom('r' + nextId++, nx, ny, kind)
          connect(host, added)
          break
        }
        if (added) break
      }
    }

    return {
      seed,
      difficulty,
      current: 'r0',
      rooms
    }
  }

  function exitPositions(room) {
    const W = room.width || 2240
    return {
      W: {x: 84, y: 532, rx: 56, ry: 96, auto: true, label: '左通道'},
      E: {x: W - 84, y: 532, rx: 56, ry: 96, auto: true, label: '右通道'},
      N: {x: Math.round(W * .5), y: 432, rx: 74, ry: 34, auto: false, label: '上层闸门'},
      S: {x: Math.round(W * .5), y: 632, rx: 74, ry: 30, auto: false, label: '下层通道'}
    }
  }

  function entrySpawn(room, fromDir) {
    const W = room.width || 2240
    // fromDir is the direction the player walked (e.g. 'E' -> enters from 'W' side of the new room!)
    if (fromDir === 'E') return {x: 185, y: 536, dir: 1}
    if (fromDir === 'W') return {x: W - 185, y: 536, dir: -1}
    if (fromDir === 'N') return {x: Math.round(W * .5), y: 586, dir: 1}
    if (fromDir === 'S') return {x: Math.round(W * .5), y: 472, dir: 1}
    return {x: 240, y: 536, dir: 1}
  }

  function propPosition(room) {
    if (room.kind !== 'supply' && room.kind !== 'repair') return null
    const W = room.width || 1760
    const center = Math.round(W * .5)
    const hasNS = !!(room.exits?.N || room.exits?.S)
    return {
      x: hasNS ? center + 190 : center,
      y: 532,
      rx: 82,
      ry: 56,
      kind: room.kind,
      label: room.kind === 'supply' ? '芯片补给箱' : '应急维修舱'
    }
  }

  function progress(map) {
    const list = Object.values(map.rooms)
    return {
      total: list.length,
      visited: list.filter(r => r.visited).length,
      cleared: list.filter(r => r.cleared).length
    }
  }

  function checkExitTrigger(room, hero) {
    if (!room?.exits || !hero) return null
    const posMap = exitPositions(room)
    const W = room.width || 2240
    for (const dir of Object.keys(room.exits)) {
      const pos = posMap[dir]
      if (!pos) continue
      if (dir === 'W' && hero.x <= 118 && Math.abs(hero.y - pos.y) <= pos.ry) return 'W'
      if (dir === 'E' && hero.x >= W - 118 && Math.abs(hero.y - pos.y) <= pos.ry) return 'E'
      if ((dir === 'N' || dir === 'S') && Math.abs(hero.x - pos.x) <= pos.rx && Math.abs(hero.y - pos.y) <= pos.ry) return dir
    }
    return null
  }

  globalThis.StationMap = {generate, exitPositions, entrySpawn, propPosition, progress, checkExitTrigger, DIRS, TEMPLATES}
})()
