(()=>{
  'use strict'
  const shapes = {
    coin:'M12 2L21 7V17L12 22L3 17V7Z M15 9H9V15H15',
    cup:'M3 5H21L12 15Z M12 15V21M7 21H17M6 9H17M17 2L13 9',
    duo:'M13 21H2V18C2 12 13 12 13 18ZM11 7A3.5 3.5 0 1 1 4 7A3.5 3.5 0 1 1 11 7ZM15 4A3.5 3.5 0 1 1 15 11M16 14Q22 14 22 19V21H17',
    dice:'M3 3H21V21H3Z M7 7H8M16 7H17M12 12H12.5M7 17H8M16 17H17',
    hack:'M7 6L2 12L7 18M17 6L22 12L17 18M14 3L10 21',
    link:'M10 13A5 5 0 0 1 10 6L13 3A5 5 0 0 1 20 10L17 13M14 11A5 5 0 0 1 14 18L11 21A5 5 0 0 1 4 14L7 11',
    trophy:'M6 3H18V9A6 6 0 0 1 6 9ZM6 5H2V7A5 5 0 0 0 7 12M18 5H22V7A5 5 0 0 1 17 12M12 15V21M7 21H17',
    heart:'M12 21L3 12Q-1 6 5 4Q9 2 12 7Q15 2 19 4Q25 6 21 12Z',
    star:'M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z',
    flame:'M14 2Q6 8 10 13L6 9Q0 20 12 22Q22 21 19 11L16 14Q17 9 14 2Z',
    play:'M4 2L22 12 4 22Z M8 9V15L13 12Z',
    folder:'M2 6V4H10L12 7H22V10 M2 9H23L20 20H2Z',
    pad:'M8 6H16Q20 6 21 11L23 18Q22 22 18 19L15 16H9L6 19Q2 22 1 18L3 10Q4 6 8 6Z M5 11H10 M7.5 8.5V13.5 M15 12H15.5 M18 10H18.5',
    gear:'M9.6 2H14.4L15 5L17 6L20 5L22 9L20 11V13L22 15L20 19L17 18L15 19L14.4 22H9.6L9 19L7 18L4 19L2 15L4 13V11L2 9L4 5L7 6L9 5Z M15.5 12A3.5 3.5 0 1 1 8.5 12A3.5 3.5 0 1 1 15.5 12Z',
    sound:'M2 9H6L12 4V20L6 15H2Z M16 8Q20 12 16 16M19 5Q26 12 19 19',
    mute:'M2 9H6L12 4V20L6 15H2Z M16 9L22 15M16 15L22 9',
    full:'M3 9V3H9 M15 3H21V9 M21 15V21H15 M9 21H3V15',
    exit:'M9 3V9H3M15 3V9H21M3 15H9V21M15 21V15H21',
    pause:'M6 3H10V21H6ZM14 3H18V21H14Z',
    next:'M4 5L11 12 4 19M13 5L20 12 13 19',
    go:'M3 12H21L14 5M21 12L14 19',
    back:'M21 12H3L10 5M3 12L10 19',
    close:'M5 5L19 19M5 19L19 5',
    sword:'M20 2L16 11L7 18L5 16L14 5Z M3 13L10 20M2 21L6 17',
    chip:'M5 5H19V19H5ZM9 9H15V15H9ZM9 2V5M15 2V5M9 19V22M15 19V22M2 9H5M2 15H5M19 9H22M19 15H22',
    sharp:'M2 21L21 2M8 3L21 2L20 15M5 12L2 21L12 18',
    speed:'M1 5H14L21 12L14 19H1M7 5L14 12 7 19M2 9L5 12 2 15',
    target:'M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12ZM1 12H8M12 1V8M16 12H23M12 16V23',
    heal:'M9 3H15V9H21V15H15V21H9V15H3V9H9Z',
    armor:'M12 2L21 5V11Q21 18 12 22Q3 18 3 11V5Z M12 7V17',
    shock:'M14 2L4 14H11L9 22L20 9H13Z',
    burst:'M12 2V7M12 17V22M2 12H7M17 12H22M5 5L8 8M16 16L19 19M5 19L8 16M16 8L19 5',
    pulse:'M1 12H6L10 4L14 20L17 12H23M4 8Q12 -3 20 8M4 16Q12 27 20 16',
    reload:'M3 12A9 9 0 1 0 6 5L3 8M3 2V8H9',
    check:'M3 12L9 18L21 5',
    signal:'M12 18V23M12 10V14M8 6Q2 12 8 18M16 6Q22 12 16 18M5 3Q-4 12 5 21M19 3Q28 12 19 21',
    lock:'M5 10H19V21H5ZM8 10V6A4 4 0 0 1 16 6V10M12 15V17',
    flag:'M5 22V3H20L17 8L20 13H5',
    skull:'M12 2C7 2 4 5.5 4 10C4 12.8 5.4 14.8 7 16V20H17V16C18.6 14.8 20 12.8 20 10C20 5.5 17 2 12 2ZM9 10.5A1.2 1.2 0 1 1 9 10.51M15 10.5A1.2 1.2 0 1 1 15 10.51M10 17V20M14 17V20',
    flask:'M9 2H15M10 2V7L4.5 17A3 3 0 0 0 7.1 21H16.9A3 3 0 0 0 19.5 17L14 7V2M7.5 14H16.5'
  }
  const alias = {barrage:'target',aegis:'armor',dance:'sword',turret:'signal',iaido:'sharp',overload:'shock',snipe:'target',ram:'armor',serum:'flask',phantom:'sword',minefield:'burst',royal:'star',chain:'link',fury:'flame',harvest:'heart',mirror:'duo',orbital:'target',blink:'shock',lucky:'star',fortune:'dice',jackpot:'trophy',phoenix:'flame',singularity:'target',storm:'shock',infinite:'reload',edge:'sword',tempo:'speed',crit:'target',drain:'heal',dash:'speed',charge:'reload',nova:'signal',blast:'burst',combo:'sharp'}
  window.icon = (name,cls='') => {
    const kind = alias[name] || name
    const solid = ['play','pause'].includes(kind)
    return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="${solid?'currentColor':'none'}" fill-rule="evenodd" stroke="currentColor" stroke-width="${solid?0:1.9}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${shapes[kind] || shapes.chip}"/></svg>`
  }
})();
