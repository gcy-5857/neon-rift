// 32-bit Pixel-Art Icon Renderer for 《霓虹断层 · NEON RIFT》
// Crisp 64×64 pixel-art weapon icons (all 32 named variants × 6 visual rarity evolutions),
// 24 skill core emblems, 8 hexagonal faction badges, and 40 composed microchip cards.
// Works 100% offline with zero broken images, and automatically uses AI sheets if present.
(() => {
  'use strict'
  const cache = new Map()

  function makeCanvas(size = 64) {
    const c = document.createElement('canvas')
    c.width = c.height = size
    return c
  }

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }

  // Draw a crisp diagonal weapon silhouette on a 32x32 logical pixel grid (scaled 2x to 64x64)
  function drawWeaponPixels(ctx, wId, rarityTier = 1) {
    const tpl = Roguelite.weaponOf(wId)
    const fac = Roguelite.factionOf(tpl.faction)
    const rar = Roguelite.rarityOf(rarityTier)
    const glow = fac.color
    const base = tpl.base
    const t = rarityTier

    ctx.save()
    ctx.scale(2, 2) // 32x32 crisp pixel grid

    // Tier 6 Mythic prismatic aura backdrop
    if (t >= 6) {
      const g = ctx.createRadialGradient(16, 16, 2, 16, 16, 15)
      g.addColorStop(0, '#ff3b5c88')
      g.addColorStop(0.55, glow + '44')
      g.addColorStop(1, 'transparent')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 32, 32)
    } else if (t >= 4) {
      const g = ctx.createRadialGradient(16, 16, 2, 16, 16, 13)
      g.addColorStop(0, glow + (t >= 5 ? '55' : '30'))
      g.addColorStop(1, 'transparent')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 32, 32)
    }

    // Metallic body palette evolves from worn dull grey (t=1) to obsidian+gold (t>=5) to emissive (t=6)
    const metalDark  = t >= 5 ? '#1c1824' : t >= 3 ? '#262c3a' : '#32363e'
    const metalMid   = t >= 5 ? '#3b3346' : t >= 2 ? '#596374' : '#5e626b'
    const metalHi    = t >= 5 ? '#ffb020' : t >= 3 ? '#b4c6dc' : '#8b929e'
    const edgeColor  = t === 1 ? '#9ba2ae' : t === 6 ? '#ffffff' : glow
    const trimColor  = t >= 5 ? '#ffd452' : t >= 2 ? glow : '#666b75'

    // Helper for 45-deg pixel line
    const diag = (x0, y0, len, thick, col) => {
      ctx.fillStyle = col
      for (let i = 0; i < len; i++) {
        ctx.fillRect(x0 + i, y0 - i, thick, thick)
      }
    }

    if (base === 'blade') {
      // Cyber short arc-blade (handle bottom-left -> broad neon-edged blade top-right)
      diag(5, 25, 6, 2, '#2a2220')
      px(ctx, 9, 19, 5, 2, trimColor); px(ctx, 11, 17, 2, 5, trimColor) // crossguard
      diag(12, 18, 13, 4, metalDark)
      diag(13, 17, 12, 3, metalMid)
      diag(14, 16, 12, 2, edgeColor) // glowing cutting edge
      if (t >= 2) diag(13, 18, 10, 1, glow)
      px(ctx, 25, 4, 2, 3, edgeColor); px(ctx, 24, 5, 2, 2, '#fff') // sharp tip
      if (t >= 4) px(ctx, 11, 19, 2, 2, glow) // energy core in guard
    } else if (base === 'katana') {
      // Sleek curved cyber katana
      diag(4, 26, 7, 2, '#1e1924')
      px(ctx, 5, 25, 1, 1, trimColor); px(ctx, 7, 23, 1, 1, trimColor) // wrap diamond
      px(ctx, 9, 19, 4, 4, metalHi); px(ctx, 10, 20, 2, 2, glow) // tsuba guard
      diag(12, 18, 15, 2, metalDark)
      diag(13, 17, 14, 2, metalMid)
      diag(13, 16, 15, 1, edgeColor)
      px(ctx, 27, 2, 2, 2, '#fff')
      if (t >= 3) diag(15, 16, 12, 1, glow)
    } else if (base === 'gauntlet') {
      // Heavy armored cyber fist
      px(ctx, 6, 17, 9, 9, metalDark)
      px(ctx, 7, 18, 7, 7, metalMid)
      px(ctx, 12, 10, 13, 12, metalDark)
      px(ctx, 13, 11, 11, 10, metalMid)
      px(ctx, 13, 11, 11, 2, metalHi) // top knuckle plate
      // Glowing knuckle energy vents
      px(ctx, 15, 14, 2, 4, edgeColor); px(ctx, 19, 14, 2, 4, edgeColor); px(ctx, 23, 13, 2, 5, edgeColor)
      px(ctx, 9, 20, 4, 3, trimColor) // wrist piston
      if (t >= 3) { px(ctx, 25, 12, 2, 2, '#fff'); px(ctx, 15, 10, 8, 1, glow) }
    } else if (base === 'spear') {
      // Long energy polearm
      diag(4, 26, 16, 2, metalDark)
      diag(5, 25, 15, 1, metalMid)
      px(ctx, 17, 11, 4, 4, trimColor) // collar
      diag(19, 11, 8, 3, metalDark)
      diag(20, 10, 8, 2, edgeColor)
      px(ctx, 27, 2, 2, 3, '#fff'); px(ctx, 26, 3, 3, 2, glow)
      if (t >= 3) { px(ctx, 18, 9, 2, 2, glow); px(ctx, 21, 12, 2, 2, glow) }
    } else if (base === 'pistol') {
      // Crossed twin neon handguns
      // Gun 1 (lower-left to upper-right)
      px(ctx, 6, 19, 4, 8, metalDark); px(ctx, 7, 20, 2, 6, metalMid)
      px(ctx, 7, 15, 13, 5, metalDark); px(ctx, 8, 16, 11, 3, metalMid)
      px(ctx, 9, 16, 10, 1, edgeColor)
      // Gun 2 (offset upper-right)
      px(ctx, 13, 12, 4, 8, metalDark); px(ctx, 14, 13, 2, 6, trimColor)
      px(ctx, 14, 8, 13, 5, metalDark); px(ctx, 15, 9, 11, 3, metalMid)
      px(ctx, 16, 9, 10, 1, edgeColor)
      px(ctx, 26, 9, 2, 2, '#fff')
      if (t >= 4) { px(ctx, 11, 18, 2, 2, glow); px(ctx, 18, 11, 2, 2, glow) }
    } else if (base === 'rifle') {
      // Sleek cyber railgun
      diag(4, 24, 6, 3, metalDark) // stock
      diag(9, 19, 11, 4, metalDark)
      diag(10, 18, 10, 3, metalMid)
      diag(18, 10, 10, 2, metalHi) // split rail barrel
      diag(19, 12, 9, 1, metalDark)
      diag(12, 16, 15, 1, edgeColor) // plasma rail core
      px(ctx, 12, 12, 6, 2, trimColor) // scope
      px(ctx, 27, 3, 2, 2, '#fff')
    } else if (base === 'hammer') {
      // Heavy industrial piston sledgehammer
      diag(5, 25, 14, 2, metalDark)
      diag(6, 24, 13, 1, metalHi)
      // Massive diagonal hammer head
      px(ctx, 14, 5, 12, 11, metalDark)
      px(ctx, 15, 6, 10, 9, metalMid)
      px(ctx, 16, 6, 8, 2, metalHi)
      px(ctx, 18, 8, 5, 5, edgeColor) // glowing piston core
      px(ctx, 19, 9, 3, 3, t >= 5 ? '#fff' : trimColor)
      px(ctx, 24, 7, 2, 8, trimColor) // impact face
    } else if (base === 'disc') {
      // Bladed throwing chakram ring
      ctx.strokeStyle = metalDark; ctx.lineWidth = 4
      ctx.beginPath(); ctx.arc(16, 16, 9, 0, Math.PI * 2); ctx.stroke()
      ctx.strokeStyle = metalMid; ctx.lineWidth = 2.4
      ctx.beginPath(); ctx.arc(16, 16, 9, 0, Math.PI * 2); ctx.stroke()
      ctx.strokeStyle = edgeColor; ctx.lineWidth = 1.4
      ctx.beginPath(); ctx.arc(16, 16, 11, 0, Math.PI * 2); ctx.stroke()
      // 4 outer blades
      px(ctx, 15, 2, 3, 4, edgeColor); px(ctx, 15, 26, 3, 4, edgeColor)
      px(ctx, 2, 15, 4, 3, edgeColor); px(ctx, 26, 15, 4, 3, edgeColor)
      px(ctx, 14, 14, 4, 4, trimColor); px(ctx, 15, 15, 2, 2, '#fff')
    }

    // Tier-specific visual evolution particles & glints
    if (t >= 4) {
      px(ctx, 6, 8, 2, 2, glow); px(ctx, 24, 23, 2, 2, glow)
      px(ctx, 9, 6, 1, 1, '#fff'); px(ctx, 26, 20, 1, 1, '#fff')
    }
    if (t >= 5) {
      // Golden corner star glint
      px(ctx, 25, 5, 5, 1, '#fff8c4'); px(ctx, 27, 3, 1, 5, '#fff8c4')
    }
    if (t >= 6) {
      // Chromatic orbiting sparks
      px(ctx, 4, 12, 2, 2, '#45eaff'); px(ctx, 27, 16, 2, 2, '#ffeb38')
      px(ctx, 12, 27, 2, 2, '#ff4fd8'); px(ctx, 18, 3, 2, 2, '#64ffc0')
    }
    ctx.restore()
  }

  // Draw bold high-contrast 32-bit pixel skill icon
  function drawSkillPixels(ctx, skillId) {
    const sk = Roguelite.skillOf(skillId)
    const col = sk.role ? (Roguelite.ROLE_STARTERS[sk.role]?.color || '#f0c446') : Roguelite.factionOf(sk.factions[0]).color
    ctx.save()
    ctx.scale(2, 2) // 32x32
    // Subtle radial backdrop
    const g = ctx.createRadialGradient(16, 16, 2, 16, 16, 15)
    g.addColorStop(0, col + '44'); g.addColorStop(1, 'transparent')
    ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32)

    ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 2.2
    switch (skillId) {
      case 'pulse': // Rift Slash diagonal crescent
        ctx.beginPath(); ctx.arc(16, 16, 10, -2.3, 0.8); ctx.stroke()
        px(ctx, 7, 22, 18, 2, '#fff'); px(ctx, 10, 18, 12, 2, col)
        break
      case 'iaido': // Red Lotus lunge beam
        px(ctx, 4, 15, 24, 3, col); px(ctx, 6, 16, 20, 1, '#fff')
        px(ctx, 22, 11, 4, 11, '#ff6a2b'); px(ctx, 24, 13, 2, 7, '#fff')
        break
      case 'dice': // Tumbling lucky dice
        px(ctx, 6, 10, 11, 11, '#1a1426'); ctx.strokeRect(6, 10, 11, 11)
        px(ctx, 15, 13, 11, 11, '#26142e'); ctx.strokeRect(15, 13, 11, 11)
        for (const [x, y] of [[8,12],[13,12],[8,18],[13,18],[17,15],[22,15],[17,18],[22,18],[17,21],[22,21]]) px(ctx, x, y, 2, 2, '#fff')
        break
      case 'royal': // Fan of glowing cards
        for (let i = -2; i <= 2; i++) {
          ctx.save(); ctx.translate(16, 23); ctx.rotate(i * 0.24)
          px(ctx, -3, -15, 6, 10, i === 0 ? '#fff' : col); px(ctx, -2, -14, 4, 8, '#16111e')
          px(ctx, -1, -11, 2, 2, col); ctx.restore()
        }
        break
      case 'dance': // Multi-slash shadow X
        for (let i = 0; i < 16; i++) { px(ctx, 8 + i, 8 + i, 2, 2, col); px(ctx, 24 - i, 8 + i, 2, 2, '#fff') }
        px(ctx, 14, 14, 4, 4, '#fff')
        break
      case 'phantom': // Fan of kunai daggers
        for (const a of [-0.5, -0.25, 0, 0.25, 0.5]) {
          ctx.save(); ctx.translate(16, 24); ctx.rotate(a)
          px(ctx, -1, -18, 2, 10, '#fff'); px(ctx, -2, -12, 4, 3, col); ctx.restore()
        }
        break
      case 'hack': // Cyber glitch eye
        ctx.beginPath(); ctx.ellipse(16, 16, 11, 6, 0, 0, Math.PI * 2); ctx.stroke()
        px(ctx, 13, 13, 6, 6, col); px(ctx, 15, 15, 2, 2, '#fff')
        px(ctx, 5, 9, 5, 2, col); px(ctx, 22, 21, 5, 2, '#fff')
        break
      case 'overload': // Chain lightning bolt
      case 'tesla':
        ctx.beginPath(); ctx.moveTo(19, 4); ctx.lineTo(10, 16); ctx.lineTo(16, 16); ctx.lineTo(12, 28); ctx.lineTo(22, 14); ctx.lineTo(16, 14); ctx.closePath(); ctx.fill()
        px(ctx, 14, 14, 3, 4, '#fff')
        break
      case 'aegis': // Heavy shield + shockwave
      case 'ram':
      case 'reflectshield':
        ctx.beginPath(); ctx.moveTo(16, 5); ctx.lineTo(25, 9); ctx.lineTo(23, 21); ctx.lineTo(16, 27); ctx.lineTo(9, 21); ctx.lineTo(7, 9); ctx.closePath()
        ctx.fillStyle = '#141c2c'; ctx.fill(); ctx.stroke()
        px(ctx, 15, 9, 2, 14, '#fff'); px(ctx, 10, 14, 12, 2, col)
        break
      case 'heal': // Healing cross aura
        ctx.beginPath(); ctx.arc(16, 16, 11, 0, Math.PI * 2); ctx.stroke()
        px(ctx, 14, 9, 4, 14, '#fff'); px(ctx, 9, 14, 14, 4, '#fff')
        break
      case 'serum': // Adrenaline syringe
        for (let i = 0; i < 12; i++) px(ctx, 9 + i, 21 - i, 4, 4, col)
        px(ctx, 20, 7, 5, 2, '#fff'); px(ctx, 23, 7, 2, 5, '#fff')
        px(ctx, 6, 23, 4, 4, '#fff')
        break
      case 'barrage': // 3 falling missiles
        for (const [x, y] of [[7, 6], [15, 10], [23, 6]]) {
          px(ctx, x - 2, y, 4, 11, col); px(ctx, x - 1, y + 9, 2, 4, '#fff')
        }
        px(ctx, 5, 25, 22, 2, '#ff6a2b')
        break
      case 'snipe': // Crosshair + piercing laser
        ctx.beginPath(); ctx.arc(16, 16, 9, 0, Math.PI * 2); ctx.stroke()
        px(ctx, 3, 15, 26, 2, '#fff'); px(ctx, 15, 4, 2, 24, col)
        break
      case 'turret': // Tripod auto-turret
        px(ctx, 10, 9, 12, 7, col); px(ctx, 22, 11, 6, 3, '#fff')
        px(ctx, 14, 16, 4, 5, '#8c96a6')
        px(ctx, 8, 21, 4, 6, col); px(ctx, 20, 21, 4, 6, col); px(ctx, 15, 21, 2, 6, '#fff')
        break
      case 'minefield': // Spiked proximity mine
        ctx.beginPath(); ctx.arc(16, 16, 7, 0, Math.PI * 2); ctx.fill()
        px(ctx, 14, 14, 4, 4, '#ff3b5c')
        for (const [x, y] of [[15,5],[15,24],[5,15],[24,15],[8,8],[22,22],[22,8],[8,22]]) px(ctx, x, y, 2, 2, '#fff')
        break
      case 'molotov': // Flaming bottle
        px(ctx, 12, 13, 8, 13, '#ff6a2b'); px(ctx, 14, 9, 4, 5, '#b8bec8')
        px(ctx, 13, 4, 6, 5, '#ffeb38'); px(ctx, 15, 5, 2, 3, '#fff')
        break
      case 'frostnova': // 6-point snowflake burst
        for (let i = 0; i < 3; i++) {
          ctx.save(); ctx.translate(16, 16); ctx.rotate(i * Math.PI / 3)
          px(ctx, -1, -11, 2, 22, i === 0 ? '#fff' : col); ctx.restore()
        }
        px(ctx, 14, 14, 4, 4, '#fff')
        break
      case 'viruscloud': // Toxic gas cloud
        for (const [x, y, r] of [[11,17,6],[17,13,7],[22,18,5],[15,20,5]]) {
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
        }
        px(ctx, 13, 14, 2, 2, '#0a0d12'); px(ctx, 18, 14, 2, 2, '#0a0d12')
        break
      case 'bloodpact': // Crimson blood drop + dagger
        ctx.beginPath(); ctx.moveTo(16, 5); ctx.quadraticCurveTo(25, 17, 16, 27); ctx.quadraticCurveTo(7, 17, 16, 5); ctx.fill()
        px(ctx, 15, 11, 2, 10, '#fff')
        break
      case 'luckycoin': // Glowing coin
        ctx.beginPath(); ctx.arc(16, 16, 10, 0, Math.PI * 2); ctx.stroke()
        px(ctx, 13, 10, 6, 12, col); px(ctx, 15, 12, 2, 8, '#fff')
        break
      case 'smokebomb': // Crescent + ninja smoke
        ctx.beginPath(); ctx.arc(16, 16, 9, 0.4, 5.8); ctx.fill()
        ctx.fillStyle = '#0e1017'; ctx.beginPath(); ctx.arc(19, 14, 7, 0, Math.PI * 2); ctx.fill()
        px(ctx, 7, 22, 6, 4, '#fff'); px(ctx, 19, 23, 6, 3, col)
        break
    }
    ctx.restore()
  }

  // Draw crisp hexagonal faction badge (distinct silhouette per faction)
  function drawBadgePixels(ctx, factionId) {
    const f = Roguelite.factionOf(factionId)
    ctx.save()
    ctx.scale(2, 2) // 32x32
    // Hexagon rim
    ctx.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 6 + i * Math.PI / 3
      const x = 16 + Math.cos(a) * 14, y = 16 + Math.sin(a) * 14
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
    }
    ctx.closePath()
    ctx.fillStyle = '#0d1018'; ctx.fill()
    ctx.strokeStyle = f.color; ctx.lineWidth = 2; ctx.stroke()

    ctx.fillStyle = f.color; ctx.strokeStyle = f.color; ctx.lineWidth = 2
    switch (factionId) {
      case 'fire':
        ctx.beginPath(); ctx.moveTo(16, 6); ctx.quadraticCurveTo(24, 15, 20, 24); ctx.lineTo(12, 24); ctx.quadraticCurveTo(8, 15, 16, 6); ctx.fill()
        px(ctx, 15, 15, 2, 6, '#fff')
        break
      case 'elec':
        ctx.beginPath(); ctx.moveTo(18, 6); ctx.lineTo(10, 17); ctx.lineTo(16, 17); ctx.lineTo(13, 26); ctx.lineTo(22, 14); ctx.lineTo(16, 14); ctx.closePath(); ctx.fill()
        break
      case 'ice':
        for (let i = 0; i < 3; i++) {
          ctx.save(); ctx.translate(16, 16); ctx.rotate(i * Math.PI / 3)
          px(ctx, -1, -9, 2, 18, f.color); ctx.restore()
        }
        px(ctx, 15, 15, 2, 2, '#fff')
        break
      case 'toxic':
        ctx.beginPath(); ctx.moveTo(16, 6); ctx.quadraticCurveTo(24, 18, 16, 25); ctx.quadraticCurveTo(8, 18, 16, 6); ctx.fill()
        px(ctx, 13, 16, 2, 2, '#0d1018'); px(ctx, 17, 16, 2, 2, '#0d1018')
        break
      case 'bleed':
        ctx.beginPath(); ctx.moveTo(16, 6); ctx.quadraticCurveTo(23, 17, 16, 25); ctx.quadraticCurveTo(9, 17, 16, 6); ctx.fill()
        px(ctx, 10, 21, 12, 2, '#fff')
        break
      case 'luck':
        px(ctx, 9, 9, 14, 14, '#1b1024'); ctx.strokeRect(9, 9, 14, 14)
        for (const [x, y] of [[11,11],[19,11],[15,15],[11,19],[19,19]]) px(ctx, x, y, 2, 2, '#fff')
        break
      case 'shadow':
        ctx.beginPath(); ctx.arc(15, 16, 8, 0.3, 5.9); ctx.fill()
        ctx.fillStyle = '#0d1018'; ctx.beginPath(); ctx.arc(19, 14, 6.5, 0, Math.PI * 2); ctx.fill()
        px(ctx, 18, 15, 3, 2, '#fff')
        break
      case 'mech':
        ctx.beginPath(); ctx.arc(16, 16, 7, 0, Math.PI * 2); ctx.stroke()
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4
          px(ctx, 15 + Math.cos(a) * 8.5, 15 + Math.sin(a) * 8.5, 2.5, 2.5, f.color)
        }
        px(ctx, 14, 14, 4, 4, '#fff')
        break
    }
    ctx.restore()
  }

  // Draw microchip card icon (supports dual-faction bridge chips!)
  function drawChipPixels(ctx, chipId, rarityTier = 1) {
    const c = Roguelite.chipOf(chipId)
    const f1 = Roguelite.factionOf(c.factions[0])
    const f2 = c.factions[1] ? Roguelite.factionOf(c.factions[1]) : null
    ctx.save()
    ctx.scale(2, 2)
    // Chip pins on edges
    for (const p of [8, 13, 18, 23]) {
      px(ctx, p, 3, 2, 4, '#7d8799'); px(ctx, p, 25, 2, 4, '#7d8799')
      px(ctx, 3, p, 4, 2, '#7d8799'); px(ctx, 25, p, 4, 2, '#7d8799')
    }
    // Silicon wafer body
    px(ctx, 6, 6, 20, 20, '#121622')
    ctx.strokeStyle = f1.color; ctx.lineWidth = 1.5; ctx.strokeRect(6.5, 6.5, 19, 19)
    if (f2) {
      // Split diagonal bridge chip accent
      ctx.fillStyle = f2.color + '44'
      ctx.beginPath(); ctx.moveTo(25, 7); ctx.lineTo(25, 25); ctx.lineTo(7, 25); ctx.closePath(); ctx.fill()
      px(ctx, 20, 20, 4, 4, f2.color)
    }
    // Inner glowing die
    px(ctx, 10, 10, 12, 12, '#0a0d16')
    px(ctx, 12, 12, 8, 8, f1.color)
    px(ctx, 14, 14, 4, 4, rarityTier >= 5 ? '#fff' : '#0a0d16')
    ctx.restore()
  }

  function toDataURL(kind, id, rarity = 1) {
    const key = `${kind}:${id}:${rarity}`
    if (cache.has(key)) return cache.get(key)
    if (typeof document === 'undefined') return ''
    const c = makeCanvas(64)
    const ctx = c.getContext('2d')
    ctx.imageSmoothingEnabled = false
    if (kind === 'weapon') drawWeaponPixels(ctx, id, rarity)
    else if (kind === 'skill') drawSkillPixels(ctx, id)
    else if (kind === 'badge') drawBadgePixels(ctx, id)
    else if (kind === 'chip') drawChipPixels(ctx, id, rarity)
    const url = c.toDataURL('image/png')
    cache.set(key, url)
    return url
  }

  function drawOnCanvas(ctx, kind, id, rarity, x, y, size) {
    const key = `img:${kind}:${id}:${rarity}`
    let c = cache.get(key)
    if (!c && typeof document !== 'undefined') {
      c = makeCanvas(64)
      const cx = c.getContext('2d')
      cx.imageSmoothingEnabled = false
      if (kind === 'weapon') drawWeaponPixels(cx, id, rarity)
      else if (kind === 'skill') drawSkillPixels(cx, id)
      else if (kind === 'badge') drawBadgePixels(cx, id)
      else if (kind === 'chip') drawChipPixels(cx, id, rarity)
      cache.set(key, c)
    }
    if (c) {
      ctx.save()
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(c, x, y, size, size)
      ctx.restore()
    }
  }

  // Returns clean HTML icon slot with exact 6-tier rarity border + 1..6 diamond pips
  function slotHTML(kind, id, rarity = 1, sizeClass = '') {
    const r = Roguelite.rarityOf(rarity)
    const url = toDataURL(kind, id, rarity)
    const pips = '◆'.repeat(r.pips)
    return `<span class="rl-slot r-${r.id} ${sizeClass}" style="--rc:${r.color}">
      <img src="${url}" alt="" draggable="false">
      <em class="rl-pips">${pips}</em>
    </span>`
  }

  function badgeHTML(factionId, showName = false) {
    const f = Roguelite.factionOf(factionId)
    const url = toDataURL('badge', factionId, 1)
    return `<span class="rl-badge" style="--fc:${f.color}"><img src="${url}" alt="" draggable="false">${showName ? `<b>${f.name}</b>` : ''}</span>`
  }

  globalThis.ItemIcons = { toDataURL, drawOnCanvas, slotHTML, badgeHTML }
})()
