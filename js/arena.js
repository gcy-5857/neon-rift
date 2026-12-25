(()=>{
  'use strict'
  const TAU=Math.PI*2
  const yellow='#ffec36', cyan='#48fafd', red='#ff3f5e', white='#f3f9ff', shade='#040e1ced'
  const maps={}, stages={
    gate:['01','七号站台','和敌人站在同一条线上，按住攻击打出三连击'],
    rail:['02','货运轨道','货单上，47 个名字旁都写着“供电中”。'],
    lab:['02','紧急维修间','一张检修单上写着“乘客记忆接入电网”。'],
    core:['03','记忆库','站长　“末班车已停运。请勿靠近乘客。”']
  }
  for(const key of [...Object.keys(stages),'watson','pacifica','tower','badlands','portraits']){
    const img=new Image()
    img.src=`assets/${key}.jpg`
    maps[key]=img
  }
  stages.practice=['00','模拟训练场','']
  stages.watson=['W','沃森夜市','霓虹与拉面摊交织的雨夜街巷']
  stages.pacifica=['P','太平洲','废弃海滨与地下霓虹赌场']
  stages.tower=['T','荒坂塔','黑红防火墙与地下 47 层禁区']
  stages.badlands=['B','城郊荒原','夜之城外围的游牧民公路']
  maps.practice=maps.lab
  const heights={hero:110,guard:116,drone:121,hound:75,punk:116,berserker:116,shielder:122,sniper:116,bomber:118,eliteguard:124,boss:196}
  const rnd=(a,b)=>a+Math.random()*(b-a)
  function poly(ctx,points,color){
    ctx.fillStyle=color
    ctx.beginPath();ctx.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
    ctx.closePath();ctx.fill()
  }
  function rect(ctx,x,y,w,h,color){
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h)
  }
  function ellipse(ctx,x,y,rx,ry,color,stroke=0){
    ctx.beginPath()
    ctx.ellipse(x,y,rx,ry,0,0,TAU)
    if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=color;ctx.stroke()}
    else{ctx.fillStyle=color;ctx.fill()}
  }
  function text(ctx,value,x,y,size,color=white,align='left',italic=false){
    ctx.font=`${italic?'italic 900':'bold'} ${size}px Arial, "PingFang SC","Microsoft YaHei",sans-serif`
    ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color
    ctx.fillText(value,x,y)
  }
  function glow(ctx,x,y,r,color){
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    rect(ctx,x-r,y-r,r*2,r*2,g)
  }
  function bar(ctx,x,y,w,h,ratio,color,parts=0){
    rect(ctx,x-2,y-2,w+4,h+4,'#02050d')
    rect(ctx,x,y,w,h,'#273644')
    rect(ctx,x,y,ratio*w,h,color)
    rect(ctx,x,y,ratio*w,2,'#ffffff67')
    for(let i=1;i<parts;i++)rect(ctx,Math.floor(x+w*i/parts),y,2,h,'#030914c8')
  }
  function zone(ctx,z){
    ctx.save()
    ctx.translate(z.x,z.y)
    const shape=(s,color,border=0)=>{
      if(z.kind==='ellipse')ellipse(ctx,0,0,z.rx*s,z.ry*s,color,border)
      else if(border){
        ctx.strokeStyle=color;ctx.lineWidth=border
        ctx.strokeRect(-z.rx*s,-z.ry*s,z.rx*s*2,z.ry*s*2)
      }else rect(ctx,-z.rx*s,-z.ry*s,z.rx*s*2,z.ry*s*2,color)
    }
    const p=z.progress
    shape(1,'#cf003844')
    shape(1,'#3b0819',5)
    shape(1,p>=.75?yellow:red,p>=.75?4:2.6)
    shape(p,'#ff16325c')
    shape(p,'#ff7d7d',1.7)
    if(z.rx>60){
      rect(ctx,-2,-9,4,10,white);rect(ctx,-2,4,4,4,white)
    }
    ctx.restore()
  }
  function beam(ctx,a){
    const act=a.action
    if(!a.windup||!(act?.type==='fan'||act?.type==='shot'))return
    const dir=Math.atan2(act.aimY-a.y,act.aimX-a.x)
    ctx.save()
    ctx.translate(a.x,a.y-53)
    ctx.setLineDash([8,7])
    ctx.strokeStyle=`rgba(255,80,96,${.33+.67*a.windup})`
    ctx.lineWidth=2
    for(const offset of (act.type==='fan'?[-.56,-.28,0,.28,.56]:[0])){
      const alpha=dir+offset
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(alpha)*850,Math.sin(alpha)*850);ctx.stroke()
    }
    ctx.restore()
  }

  const abilityColors={hack:'#36ffc6',overload:'#45eaff',iaido:'#ff4769',snipe:'#ff9c38',ram:'#6f9bff',serum:'#7dffb8',phantom:'#c584ff',minefield:'#ffca4b',royal:'#ff5894',aegis:'#679dff',heal:'#78ffab',dance:'#d390ff',barrage:'#ffb047',dice:'#ff66bb',blast:yellow,storm:yellow,singularity:'#ca70ff',mirror:'#e993ff',knife:'#ffa971',pistol:'#ffaa54',rifle:'#ffdf77',turret:'#ffdb58',slam:'#ffb249',hammer:'#ff8036',disc:'#b688ff'}
  const powerColors={blade:'#6ffff4',spear:'#42dcff',gauntlet:'#ffe746',katana:'#ff407d',
    pistol:'#ff9942',rifle:'#7deaff',hammer:'#ff8036',disc:'#b688ff'}
  const moveColors={air:'#8bfaff',pursuit:'#83aaff',slam:'#ffb249',parry:'#ffec36',execute:'#ff3f5e',poise_break:'#ff9b38'}
  const colorOf=e=>e.color||moveColors[e.move]||powerColors[e.weapon]||cyan
  const moveLabel=e=>e.name||({air:'空袭',slam:'震地坠击',pursuit:'闪步追击',parry:'完美弹反',execute:'处决',poise_break:'破韧'})[e.move]||Battle.moves?.[e.weapon]?.name||'终结技'
  const clamp=x=>Math.max(0,Math.min(1,x))
  const grade={common:'#e1e9ff',rare:'#56ecff',epic:'#d098ff',legend:'#ffd155'}
  const memberColor=id=>id==='p2'?cyan:yellow
  const keyName=id=>id==='p2'?'2P':'1P'
  const skillName=h=>Battle.skills.find(s=>s.id===h.skill)?.name||'技能'
  function portrait(ctx,h,x,y,size){
    const idx=Math.max(0,Battle.roles.findIndex(r=>r.id===h.role))
    const img=maps.portraits
    const w=img.naturalWidth/4
    if(w)ctx.drawImage(img,w*(idx%4)+1,idx>3?w+1:1,w-2,w-2,x,y,size,size)
  }
  function ray(ctx,e,p){
    const c=abilityColors[e.weapon]||powerColors[e.weapon]||cyan,dx=e.tx-e.x,dy=e.ty-e.y+(e.z||0)
    const long=['barrage','storm','rifle','snipe','iaido','ram'].includes(e.weapon)
    ctx.translate(0,-54-(e.z||0))
    ctx.globalCompositeOperation='lighter'
    if(e.weapon==='disc'){
      const x=dx*p,y=dy*p
      glow(ctx,x,y,31,c+'b0')
      ellipse(ctx,x,y,20,7,c,3)
      ellipse(ctx,x,y,15,4,white,2)
    }
    const arc=['storm','chain','hack','overload'].includes(e.weapon)
    for(const thick of [true,false]){
      ctx.beginPath()
      ctx.moveTo(0,0)
      if(arc)for(let j=1;j<12;j++)ctx.lineTo(dx*j/12+12*Math.sin(j*67+p*12),dy*j/12+11*Math.cos(j*25+p*14))
      ctx.lineTo(dx,dy)
      ctx.lineWidth=thick?(long?17:6)*(1-p):long?3:1.4
      ctx.strokeStyle=thick?c+'6a':c
      ctx.stroke()
    }
    glow(ctx,dx,dy,long?37:17,c+'cd')
  }
  function cannon(ctx,a){
    ctx.save();ctx.translate(a.x,a.y)
    const c=memberColor(a.playerId)
    ellipse(ctx,0,1,31,8,'#050519bb')
    poly(ctx,[-28,0,-9,-29,9,-29,28,0,19,0,0,-17,-19,0],'#172539')
    rect(ctx,-4,-42,8,30,'#080d19')
    rect(ctx,-8,-60,41,9,'#070e1f')
    rect(ctx,7,-57,26,3,c)
    rect(ctx,-20,-67,38,27,'#0b1627')
    rect(ctx,-17,-63,31,11,'#657586')
    rect(ctx,-13,-60,15,4,c)
    rect(ctx,-16,-47,32*a.life/4.2,2,c)
    glow(ctx,33,-55,10,c+'bd')
    ctx.restore()
  }
  function arc(ctx,x,y,rx,ry,start,end,color,width=1){
    ctx.beginPath()
    ctx.ellipse(x,y,rx,ry,0,start,end)
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  function chargeAura(ctx,h,t){
    const q=clamp(h.charge||0), c=powerColors[h.weapon]||cyan
    ctx.save()
    const r=42+q*22
    ctx.globalCompositeOperation='lighter'
    glow(ctx,0,-45,r*1.65,c+(q>=1?'7b':'3c'))
    for(let i=0;i<3;i++){
      const start=t*(5+q*3)+i*TAU/3
      arc(ctx,0,-6,r,16,start,start+1.7,c,2+q)
      arc(ctx,0,-4,r*.86,13,-start,-start+1,white,1)
    }
    for(let i=0;i<18;i++){
      const p=(t*1.8+i*.138)%1
      const angle=i*2.4+t*.67
      const distance=29+(1-p)*(65+12*q)
      const x=Math.cos(angle)*distance,y=Math.sin(angle)*distance*.69-51
      ctx.globalAlpha=p*.95
      poly(ctx,[x,y-2,x+Math.cos(angle)*14,y+Math.sin(angle)*15,x+3,y+1],i%4?c:white)
    }
    if(q>=1){
      ctx.globalAlpha=.6+.28*Math.sin(t*14)
      poly(ctx,[-78,-44,-7,-48,0,-80,4,-48,78,-44,6,-41,1,-25,-7,-41],c)
    }
    ctx.restore()
  }
  function drawUnit(ctx,a,t,team,touch=false){
    ctx.save()
    ctx.translate(Math.round(a.x),Math.round(a.y))
    const isHero=a.kind==='hero', isBoss=a.kind==='boss'
    if(isHero&&!a.hp&&team){
      rect(ctx,-39,-36,78,25,shade);text(ctx,keyName(a.id)+' 倒地',0,-23,15,red,'center')
      ctx.restore();return
    }
    const height=Math.max(0,a.z||0)
    if(height>1){
      ellipse(ctx,0,0,26,6,'#6bf7ff62',1)
      for(let j=0;j<height-7;j+=11)rect(ctx,-1,-j,2,4,'#d3feff8a')
      ctx.translate(0,-Math.round(height))
    }
    if(a.charging)chargeAura(ctx,a,t)
    if(isHero&&a.adrenaline>0){
      ctx.save()
      ctx.globalCompositeOperation='lighter'
      glow(ctx,0,-48,58,'#ffd84f55')
      ctx.restore()
    }
    if(isHero&&a.drink>0){
      ctx.save()
      ctx.globalCompositeOperation='lighter'
      glow(ctx,0,-48,54,'#64ffc06b')
      ctx.restore()
    }
    if(a.dash&&a.action){
      for(let i=1;i<5;i++){
        ctx.save();ctx.globalAlpha=(5-i)*.1
        ctx.translate(-a.action.dx*24*i,-a.action.dy*16*i)
        drawActor(ctx,a,t);ctx.restore()
      }
    }
    if(a.move==='pursuit'||a.move==='execute'||((a.move==='heavy'||a.move==='finisher')&&['katana','spear'].includes(a.weapon))){
      for(let i=1;i<=2;i++){
        ctx.save();ctx.globalAlpha=(3-i)*.14
        ctx.translate(-a.dir*26*i,0);drawActor(ctx,a,t);ctx.restore()
      }
    }
    if(a.move==='slam'&&a.airborne){
      glow(ctx,0,-60,82,'#ff8b3c77')
      for(let i=-3;i<=3;i++)poly(ctx,[i*13,-8,i*14,-115-45*Math.cos(t*16+i),i*13+5,-42],'#ffb52c91')
    }
    if(a.invuln&&!a.dash&&Math.sin(t*46)<0)ctx.globalAlpha=.58
    drawActor(ctx,a,t)
    ctx.globalAlpha=1
    if(isHero&&a.guarding){
      const hot=a.parryWindow>0
      const gx=a.dir*36
      ctx.save()
      ctx.globalCompositeOperation='lighter'
      glow(ctx,gx,-52,hot?58:42,hot?'#ffec3690':'#48fafd66')
      ctx.beginPath()
      ctx.ellipse(gx,-52,hot?18:13,hot?54:46,0,a.dir>0?-1.3:Math.PI-1.3,a.dir>0?1.3:Math.PI+1.3)
      ctx.strokeStyle=hot?yellow:cyan;ctx.lineWidth=hot?5:3;ctx.stroke()
      ctx.restore()
    }
    const top=-heights[a.kind]-(isHero?22:14)
    if(isHero){
      poly(ctx,[-10,top-6,10,top-6,0,top+5],'#15140e')
      poly(ctx,[-8,top-5,8,top-5,0,top+3],a.primedFinisher?yellow:memberColor(a.id))
      if(a.shield>0)ellipse(ctx,0,-52,51,69,'#8cdcffae',3)
      if(a.charging){
        const q=clamp(a.charge||0), tone=q>=1?yellow:memberColor(a.id)
        rect(ctx,-55,top-40,110,34,shade)
        text(ctx,(team?keyName(a.id)+'  ':'')+(q>=1?'松开重击':'蓄力 '+Math.floor(q*100)+'%'),0,top-28,14,tone,'center')
        bar(ctx,-48,top-16,96,5,q,tone,4)
      }else if(a.drink>0){
        const q=clamp(a.drink)
        rect(ctx,-55,top-40,110,34,shade)
        text(ctx,'修复中 '+Math.floor(q*100)+'%',0,top-28,14,'#64ffc0','center')
        bar(ctx,-48,top-16,96,5,q,'#64ffc0',3)
      }else if(a.guarding){
        const hot=a.parryWindow>0
        rect(ctx,-32,top-30,64,20,shade)
        text(ctx,hot?'弹反!':'防御',0,top-20,12,hot?yellow:cyan,'center')
      }else if(team){rect(ctx,-18,top-28,36,21,shade);text(ctx,keyName(a.id),0,top-17,15,memberColor(a.id),'center',true)}
      if(a.invuln>0)ellipse(ctx,0,-4,36,11,cyan,2)
    }else if(a.dummy){
      const isParryBot=a.dummy==='parry'
      if(!a.hurt){
        rect(ctx,-40,top-12,80,23,shade)
        text(ctx,isParryBot?'弹反靶':'连段靶',0,top,14,isParryBot?yellow:cyan,'center')
        rect(ctx,-35,top+9,70,2,isParryBot?yellow:cyan)
      }
      if(isParryBot&&a.windup){
        const x=39,y=top+1
        glow(ctx,x,y,28,'#ff072a98')
        poly(ctx,[x-11,y+10,x,y-10,x+11,y+10],a.windup>.7?yellow:red)
        text(ctx,'!',x,y+3,15,white,'center')
      }
    }else{
      if(!isBoss){
        bar(ctx,-28,top,56,5,a.hp/a.maxHp,red)
        if(a.poiseMax>0){
          const pRatio=a.broken>0?0:clamp(a.poise/a.poiseMax)
          rect(ctx,-28,top+7,56,3,'#1a202c')
          rect(ctx,-28,top+7,56*pRatio,3,a.hyper>0?'#ff9044':'#f0c446')
        }
      }
      if(a.broken>0){
        const pulse=.75+.25*Math.sin(t*18)
        ctx.save();ctx.globalAlpha=pulse
        const label=touch?'点攻击 处决':'J 处决'
        const w=label.length*13+22
        rect(ctx,-w/2,top-30,w,22,'#2c0912f2')
        ctx.strokeStyle=yellow;ctx.lineWidth=1.5;ctx.strokeRect(-w/2,top-30,w,22)
        text(ctx,label,0,top-19,13,yellow,'center',true)
        ctx.restore()
      }else if(a.hyper>0){
        rect(ctx,-20,top-19,40,13,'#381a08e6')
        text(ctx,'霸体',0,top-12,10,'#ff9b44','center')
      }else if(a.vuln>0){
        rect(ctx,-22,top-19,44,12,'#061a24e6')
        text(ctx,'漏洞',0,top-13,10,'#45eaff','center')
      }
      if(a.windup){
        const x=isBoss?0:39,y=isBoss?top:top+1
        glow(ctx,x,y,28,'#ff072a98')
        poly(ctx,[x-11,y+10,x,y-10,x+11,y+10],red)
        text(ctx,'!',x,y+3,15,white,'center')
      }
      if(isBoss&&a.invuln>0)ellipse(ctx,0,-94,119,125,'#ffb685bf',4)
    }
    ctx.restore()
  }
  function projectile(ctx,p){
    ctx.save()
    ctx.translate(p.x,p.y)
    ellipse(ctx,0,0,12,4,'#08061199')
    ctx.translate(0,-53);ctx.rotate(Math.atan2(p.vy,p.vx))
    glow(ctx,0,0,27,'#ff063fe3')
    poly(ctx,[-40,-2,4,-8,14,0,4,8,-40,2],red)
    poly(ctx,[-13,-2,5,-4,11,0,5,4,-13,2],'#fff8bd')
    ctx.restore()
  }
  function swing(ctx,e,p){
    ctx.translate(0,-56)
    ctx.scale(e.dir,e.stage===2?-1:1)
    const extent=e.range
    const color=e.weapon==='katana'?'#fe507f':e.weapon==='hammer'?'#ff9752':e.stage===3?yellow:cyan
    const r=extent*(.7+.34*Math.sin(Math.PI*Math.sqrt(p)))
    ctx.globalCompositeOperation='lighter'
    if(e.weapon==='spear'||e.weapon==='gauntlet'){
      const h=e.weapon==='spear'?10:22
      poly(ctx,[15,0,r-25,-h,r+20,0,r-25,h],color+'bc')
      poly(ctx,[22,0,r-18,-h*.35,r+18,0,r-18,h*.35],white)
      for(let i=-1;i<=1;i+=2)rect(ctx,r*.3,i*(h+4),r*.65,2,color)
      return
    }
    ctx.rotate((p-.48)*1.1)
    const y=e.stage===3?85:64
    ctx.fillStyle=color+'5a'
    ctx.beginPath();ctx.moveTo(0,-y*.84);ctx.quadraticCurveTo(r*1.8,-y*.69,r*.74,y*.66)
    ctx.lineTo(26,20);ctx.fill()
    ctx.fillStyle=color
    ctx.beginPath();ctx.moveTo(-21,-y*.85);ctx.bezierCurveTo(r,-y*1.18,r*1.6,0,r*.39,y*.94)
    ctx.bezierCurveTo(r*1.29,-4,r*.82,-y,-21,-y*.85);ctx.fill()
    ctx.fillStyle=white
    ctx.beginPath();ctx.moveTo(r*.45,-y*.78);ctx.quadraticCurveTo(r*1.42,-y*.19,r*.62,y*.7)
    ctx.quadraticCurveTo(r*1.24,-y*.24,r*.45,-y*.78);ctx.fill()
  }
  function pulseRing(ctx,e,p){
    const s=1-(1-p)**3,r=(e.type==='jump'?52:72)*s
    ctx.globalCompositeOperation='lighter'
    ellipse(ctx,0,0,r,r*.28,memberColor(e.playerId),3*(1-p)+1)
    for(let i=-3;i<=3;i++){
      const x=r*i/3
      poly(ctx,[x,-3,x*1.23,-9-20*(1-p),x+3,-3],'#edfaff9e')
    }
  }
  // Event-space effects are replayed from the same payload on the host and remote client.
  function technique(ctx,e,p){
    const c=colorOf(e),q=e.charge||0, v=1-(1-p)**3
    const reach=e.range||150
    const d=e.dir||1
    ctx.globalCompositeOperation='lighter'
    ctx.scale(d,1)
    if(e.move==='slam'||e.weapon==='hammer'&&(e.move==='heavy'||e.move==='finisher')){
      const r=(e.move==='slam'?175:144+54*q)*v
      if(e.move!=='slam')ctx.translate(84,0)
      for(let i=-4;i<=4;i++){
        const x=r*i/4,y=12*Math.sin(i*20)
        const h=(44+66*Math.abs(Math.cos(i*2.4)))*(1-p)
        poly(ctx,[x-19,y,x-11,y-h*.48,x+10*i,y-h,x+9,y-26,x+16,y],c+'85')
        poly(ctx,[x-8,y,x+6*i,y-h*.71,x+6,y],c)
      }
      ellipse(ctx,0,0,r,r*.31,white,3)
      return
    }
    ctx.translate(0,-55-(e.z||0))
    if(e.move==='air'){
      ctx.rotate(.38)
      const r=Math.min(reach,182)*(.78+v*.3)
      arc(ctx,0,4,r,78,-1.55+v,1.2+v,c,11*(1-p)+2)
      arc(ctx,0,4,r-6,70,-1.32+v,1.07+v,white,3)
      for(let i=0;i<4;i++)poly(ctx,[38+i*15,1,70+i*16,73,53+i*16,8],c+'99')
      return
    }
    if(e.move==='pursuit'){
      for(let i=-3;i<=3;i++){
        const r=Math.min(reach,240),y=i*10
        poly(ctx,[-120+Math.cos(i*23)*55,y,24,y-3,r*v,y-6*i,12,y+4],i===0?white:c+'ad')
      }
      return
    }
    switch(e.weapon){
      case 'blade':{
        const r=reach*(.68+.35*v)
        for(let i=0;i<3;i++){
          const a=i*TAU/3+p*TAU
          arc(ctx,0,0,r,55,a,a+1.86,c,12*(1-p)+1)
          arc(ctx,0,0,r+5,61,a+.6,a+1.86,white,3)
          arc(ctx,0,0,r*.89,46,a-.6,a+.8,c+'ad',2)
          glow(ctx,r*Math.cos(a+1.86),55*Math.sin(a+1.86),30,c+'ad')
        }
        break
      }
      case 'gauntlet':
      case 'pistol':{
        const shots=e.weapon==='pistol'?6:3
        const r=Math.min(reach,shots===6?112:134)
        for(let i=0;i<shots;i++){
          const part=(p-i*.62/shots)/.36
          if(part<0||part>=1)continue
          const y=(i%2?-1:1)*(i===2?2:16),x=48+r*part
          if(shots===3){
            ellipse(ctx,x,y,12+part*12,20+part*9,c,6)
            poly(ctx,[18,y-4,x,y-15,x+15,y,x,y+15,18,y+4],c+'a3')
          }else{
            poly(ctx,[47,y,70,y-13,x+40,y,76,y+9],c)
          }
          rect(ctx,35,y-2,x,4,white)
        }
        break
      }
      case 'spear':{
        const r=reach*(.72+.3*v)
        poly(ctx,[-125,-2,65,-24,r+20,0,65,24,-125,2],c+'a6')
        poly(ctx,[-45,0,r*.68,-7,r+20,0,r*.68,7,-45,2],white)
        for(let i=0;i<4;i++){
          const x=(i+v)*r*.23
          ellipse(ctx,x,0,12,38-i*4,c,3)
        }
        break
      }
      case 'katana':{
        const r=Math.min(350,reach)
        ctx.rotate(-.22)
        poly(ctx,[-r,0,15,-11,r*.44,0,-10,9],c+'c8')
        rect(ctx,-r,-1,r*1.44,3,white)
        if(p>.24){
          ctx.rotate(.68)
          poly(ctx,[-r,0,-29,-5,r*.36,0,0,5],c)
          rect(ctx,-r,-1,r*1.35,2,white)
        }
        break
      }
      case 'rifle':{
        const h=(1-p)**2*(28+q*16)
        rect(ctx,56,-h,1280,2*h,c+'95')
        rect(ctx,58,-h*.26,1280,h*.52,white)
        for(let i=0;i<7;i++)ellipse(ctx,120+160*i+p*130,0,13,h*1.45+8,c,2)
        glow(ctx,104,0,81,c+'c4')
        break
      }
      case 'disc':{
        const x=(e.discX??reach)*clamp(p*4),y=(e.discY||0)*clamp(p*4)
        ctx.translate(x,y);ctx.rotate(p*TAU*3)
        for(let i=0;i<3;i++){
          ctx.rotate(TAU/3)
          poly(ctx,[-11,-4,-35,-31,-8,-44,23,-33,6,-20,4,1],c+'c6')
          arc(ctx,0,0,44,44,-2.37,-1,c,3)
          arc(ctx,0,0,36,36,-2.37,-1.4,white,2)
        }
        glow(ctx,0,0,37,cyan+'bb')
        break
      }
    }
  }
  function impact(ctx,e,p){
    const s=1-(1-p)**3
    const {rx,ry}=e
    const bad=e.type==='strike'
    const color=bad?red:e.color||abilityColors[e.effect]||cyan
    ctx.globalCompositeOperation='lighter'
    if(e.kind==='rect'){
      rect(ctx,-rx,-ry,rx*2,ry*2,'#ff18303d')
      for(let i=0;i<7;i++){
        const y=(i-3)*ry*.31
        rect(ctx,-rx*(1-p),y,rx*(1-p)*2,2,color)
      }
      return
    }
    ellipse(ctx,0,0,rx*s,ry*s,color+'3a')
    ellipse(ctx,0,0,rx*s,ry*s,color,7*(1-p)+1)
    ellipse(ctx,0,-10,rx*s*.88,ry*s*.88,white,2)
    for(let i=0;i<24;i++){
      const a=i*TAU/24
      const x=Math.cos(a)*rx*s,y=Math.sin(a)*ry*s
      const len=(1.16+Math.sin(i*12)*.35)*(1-p)*65
      poly(ctx,[x-4,y,x+Math.cos(a)*13,y-len,x+4,y],color+'9e')
    }
  }
  class Arena{
    constructor(canvas,run,db,sound,touch){
      this.ctx=canvas.getContext('2d')
      this.run=run
      this.room=run.room
      this.node=run.node||null
      this.mapRef=run.map||null
      this.worldZone=run.worldZone||null
      this.worldState=run.worldState||null
      this.rlRun=run.rlRun||null
      this.rlNode=run.rlNode||null
      this.rlMap=run.rlMap||null
      this.flashCol=null
      this.flashT=0
      this.nearPrompt=''
      this.camX=0
      this.camInit=false
      this.db=db
      this.touch=touch
      this.sound=sound
      this.fx=[]
      this.time=0
      this.shake=this.shakeX=this.shakeY=this.red=this.deadline=0
      this.tip=''
      this.casts=new Map()
      this.training=new Set()
      this.comboRewarded=run.combo>=12
      this.sky=Array.from({length:124},()=>[Math.random(),Math.random(),rnd(.5,1.5)])
    }
    jolt(mag,dx=0,dy=0){
      this.shake=Math.max(this.shake,mag)
      this.shakeX=(this.shakeX||0)+dx*mag
      this.shakeY=(this.shakeY||0)+dy*mag
    }
    particles(x,y,num,color,dir=0,material='spark'){
      for(let i=0;i<num;i++){
        const speed=rnd(80,material==='parry'?520:420),angle=rnd(0,TAU)
        const shard=material==='mech'&&i%3===0
        this.fx.push({type:'spark',life:rnd(.16,.48),t:0,x,y,shard,
          vx:Math.cos(angle)*speed+dir*115,vy:Math.sin(angle)*speed-(material==='parry'?60:95),
          color:shard?'#7c8ba1':i%4===0?white:color})
      }
    }
    message(title,sub,duration=2,color=yellow){
      this.tip=title;this.sub=sub;this.tipColor=color;this.deadline=this.time+duration
    }
    event(e){
      const {type,x,y,target}=e
      const add=(life,extra)=>this.fx.push({...e,t:0,life,...extra})
      switch(type){
        case 'wave':{
          if(this.room==='practice')break
          if(this.node){
            const sub=this.node.kind==='boss'?'站长　“末班车已停运。请勿靠近乘客。”':
              this.node.elite?'高危精英区 · 清场可挑选 2 枚芯片':
              '消灭区域内敌人以解锁通道门'
            this.message(this.node.name,sub,2.3,this.node.tone||yellow)
            break
          }
          const [,name,story]=stages[this.room]
          const sub=this.room==='gate'&&e.wave===2?'站在红区内，边框变黄时闪避，残影会反击':'留意地面红色预警'
          this.message(e.wave===1?name:`第 ${e.wave} 波`,e.wave===1?story:sub,e.wave===1?2.65:1.95)
          break
        }
        case 'room_clear':
          this.message('区域肃清','发光通道已解锁，前往探索下个房间',2.2,cyan)
          break
        case 'echo':
          add(.52)
          this.particles(x,y-48,18,cyan)
          break
        case 'phase':{
          if(e.bossKind==='smasher'){
            if(e.phase===2) this.message('重锤过载 · II','全义体形态展开！注意震地冲击与扇形火箭',2.6,'#ff5872')
            else if(e.phase===3&&e.redheart) this.message('红桃回归 · 骰子 6！','重锤核心护甲已被炸穿！立刻靠近按攻击处决！',3.2,yellow)
            else this.message('重锤终极过载 · III','孤军死战——躲开全域震波！',2.6,red)
          }else{
            this.message('首领过载','离开震波范围，准备躲避扇形弹幕',2.1,'#ff7284')
          }
          this.shake=10;this.particles(x,y-94,55,red)
          break
        }
        case 'crate_break':
          this.sound('hit',{rate:.82})
          this.particles(x,y-24,18,'#d4a259',e.dir||1,'mech')
          break
        case 'swap':
          this.sound('select',{rate:1.25})
          this.message('切换武器',e.name||'',1.1,cyan)
          break
        case 'reaction':
          this.sound('pulse',{rate:1.3})
          this.jolt(4,0,0)
          this.particles(x,y-48,16,e.color||yellow)
          add(.85,{type:'caption',name:e.name||'元素反应!',color:e.color||yellow,y:y-52,x:Math.max(105,Math.min((this.worldWidth||1280)-105,x))})
          break
        case 'mythic_flash':
          this.flashCol='#ff3b5c'; this.flashT=.55
          this.jolt(9,0,0)
          this.sound('execute')
          this.particles(x,y-42,42,'#ff3b5c'); this.particles(x,y-42,26,'#ffeb38'); this.particles(x,y-42,20,'#45eaff')
          break
        case 'luck':add(.72);break
        case 'beam':{
          const cast=this.casts.get(e.playerId)
          const same=cast&&cast.weapon===e.weapon&&this.time-cast.born<.12
          if(same&&(cast.move==='heavy'||cast.move==='finisher')&&cast.weapon==='disc'){
            cast.discX=(e.tx-e.x)*cast.dir;cast.discY=e.ty-e.y
          }else add(e.weapon==='disc' ? .3 : .18,{z:same?cast.z:0})
          break
        }
        case 'guard_start':
          this.sound('select',{rate:1.35})
          this.particles(x+(e.dir||1)*26,y-52,6,yellow,e.dir||1,'parry')
          break
        case 'parry':
          this.training.add('parry')
          this.jolt(11,e.dir||1,0)
          this.sound('parry')
          this.particles(x+(e.dir||1)*28,y-54,28,yellow,e.dir||1,'parry')
          add(.34,{type:'skill',rx:125,ry:62,color:yellow})
          add(.72,{type:'caption',move:'parry',name:'完美弹反!',color:yellow,y:y-35,x:Math.max(105,Math.min((this.worldWidth||1280)-105,x))})
          break
        case 'block':
          this.jolt(4.5,-(e.dir||1),0)
          this.sound('block')
          this.particles(x+(e.dir||1)*24,y-52,14,cyan,e.dir||1,'mech')
          add(.48,{type:'caption',name:'格挡',color:cyan,y:y-10,x})
          break
        case 'poise_break':
          this.jolt(8.5,e.dir||1,.3)
          this.sound('break')
          this.particles(x,y-58,24,'#ff9b38',e.dir||1,'mech')
          add(.36,{type:'skill',rx:115,ry:56,color:'#ff9b38'})
          add(.7,{type:'caption',move:'poise_break',name:'破韧!',color:'#ff9b38',y:y-30,x:Math.max(105,Math.min((this.worldWidth||1280)-105,x))})
          break
        case 'execute':
          this.jolt(13,e.dir||1,.4)
          this.sound('execute')
          this.particles(x,y-58,42,red,e.dir||1,'parry')
          this.particles(x,y-58,22,yellow,-(e.dir||1),'mech')
          add(.42,{type:'skill',rx:155,ry:78,color:red})
          add(.8,{type:'caption',move:'execute',name:'处决!',color:red,y:y-45,x:Math.max(105,Math.min((this.worldWidth||1280)-105,x))})
          break
        case 'down':this.message(keyName(e.playerId)+' 倒地','继续战斗，清场后复活队友',1.65,red);break
        case 'dash':
          this.sound('dash')
          this.particles(x,y-6,12,cyan,-e.dir)
          break
        case 'jump':
        case 'land':
          add(.25);this.particles(x,y-4,7,memberColor(e.playerId))
          if(type==='jump')this.sound('dash')
          break
        case 'skill':
          if(e.effect==='heavy'||e.effect==='slam'){
            const c=e.effect==='slam'?moveColors.slam:powerColors[this.casts.get(e.playerId)?.weapon]||cyan
            this.shake=Math.max(this.shake,e.effect==='slam'?7:3)
            add(.34,{color:c});this.particles(x,y-8,12,c)
          }else{
            add(.44);this.shake=4;this.sound('pulse');this.particles(x,y-18,22,cyan)
          }
          break
        case 'swing':{
          const special=!!e.move
          const isFin=e.move==='heavy'||e.move==='finisher'
          const life=!special?.19:isFin?({disc:.68,pistol:.51,gauntlet:.36,katana:.44}[e.weapon]||.34):.28
          const cast={...e,life,t:0,born:this.time}
          this.casts.set(e.playerId,cast)
          this.sound(e.move==='slam'?'pulse':isFin?'finisher':'slash',{rate:e.stage===2?1.08:e.stage===3?.94:1})
          if(special||!['rifle','disc','pistol'].includes(e.weapon))this.fx.push(cast)
          if(special){
            if(e.move!=='heavy'||e.charge>=.99)this.training.add(e.move)
            this.jolt(e.move==='slam'?8:isFin?6:3,e.move==='slam'?0:(e.dir||1),e.move==='slam'?1:0)
            this.particles(x,y-(e.z||0)-42,isFin?20:15,colorOf(e),e.dir)
            add(.67,{type:'caption',y:y-Math.min(65,e.z||0),x:Math.max(105,Math.min((this.worldWidth||1280)-105,x))})
          }
          break
        }
        case 'heal': add(.8,{y:y-115});break
        case 'flask':
          if(e.state==='start'){
            this.sound('select');this.particles(x,y-42,10,'#64ffc0')
          }else if(e.state==='done'){
            this.sound('pulse');this.particles(x,y-42,20,'#64ffc0')
            add(.38,{type:'skill',rx:85,ry:42,color:'#64ffc0'})
          }else if(e.state==='broken'){
            this.message('修复中断','饮用期间受击，损失 1 瓶修复剂',1.4,red)
            this.particles(x,y-42,16,red)
          }
          break
        case 'strike': add(.28);this.sound('hit');break
        case 'hit':{
          const hero=target==='hero'
          const Y=y-heights[target]*.54
          if(hero&&e.amount>0&&(!this.run.team||this.run.couch||e.playerId===this.run.id))this.red=.35
          const mag=hero?8.5:e.weight==='execute'?11:e.weight==='finisher'?6.5:e.crit?5:2.8
          this.jolt(mag,e.dir||1,e.weight==='execute'?.4:0)
          this.sound('hit',{rate:e.weight==='execute'?.76:e.weight==='finisher'?.88:e.crit?1.16:rnd(.94,1.08)})
          const mat=hero?'flesh':'mech'
          const sparkCol=hero?red:e.weight==='execute'?red:e.weight==='parry'?yellow:e.weight==='finisher'?cyan:'#ffd253'
          this.particles(x,Y,hero?16:e.weight==='execute'?26:e.weight==='finisher'?18:11,sparkCol,e.dir,mat)
          add(.11,{type:'flash',y:Y})
          if(e.amount>0)add(.72,{y:y-heights[target]-(this.room==='practice'?39:23),x:x+rnd(-16,16)})
          break
        }
        case 'kill':
          this.particles(x,y-heights[target]*.5,target==='boss'?100:30,'#ff8c3f')
          add(.29,{type:'blast',y:y-heights[target]*.5})
          break
        case 'won':
          this.message('区域肃清','',1.3,cyan);break
        case 'lost':
          this.message('连接中断','',1.3,red);break
      }
    }
    drawFX(ctx){
      for(const e of this.fx){
        const p=e.t/e.life
        ctx.save();ctx.translate(e.x,e.y)
        ctx.globalAlpha=Math.min(1,(1-p)*1.85)
        const source=this.roster?.find(p=>p.id===e.playerId)||this.run
        switch(e.type){
          case 'beam':ray(ctx,e,p);break
          case 'luck':
            rect(ctx,-47,-202-23*p,94,28,shade)
            text(ctx,e.label,0,-188-23*p,18,e.amount>=6?yellow:'#ff95d1','center')
            break
          case 'echo':
            ctx.globalCompositeOperation='lighter'
            ctx.globalAlpha=.45*(1-p)
            drawActor(ctx,{kind:'hero',weapon:source.weapon,role:source.role,x:e.x,y:e.y,
              dir:e.dir,attack:Math.min(1,p*1.5),stage:3,hurt:1,windup:0},this.time)
            for(let i=0;i<12;i++){
              rect(ctx,Math.sin(i*4+p*12)*34-24,-10-i*9,54,2,cyan)
            }
            ctx.globalAlpha=Math.min(1,(1-p)*4)
            ctx.globalCompositeOperation='source-over'
            rect(ctx,-51,-167,102,28,shade)
            text(ctx,'断层回声',0,-152,18,cyan,'center')
            break
          case 'jump':
          case 'land':pulseRing(ctx,e,p);break
          case 'swing':
            if(e.move)technique(ctx,e,p)
            else swing(ctx,e,p)
            break
          case 'caption':{
            const label=(this.run.team?keyName(e.playerId)+'  ':'')+moveLabel(e)
            const y=-183-21*p,w=label.length*17+26
            const c=colorOf(e)
            poly(ctx,[-w/2+7,y-14,w/2+7,y-14,w/2,y+14,-w/2,y+14],shade)
            rect(ctx,-w/2,y+13,w,2,c)
            text(ctx,label,1,y,17,c,'center',true)
            break
          }
          case 'strike':
          case 'skill':impact(ctx,e,p);break
          case 'flash':
          case 'blast':{
            const radius=(e.type==='blast'?80:45)*(1-p)
            glow(ctx,0,0,radius*1.5,'#ffc260d6')
            ctx.rotate(e.dir||.4)
            poly(ctx,[-radius,0,-3,-4,0,-radius,3,-4,radius,0,3,4,0,radius,-3,4],white)
            break
          }
          case 'spark':
            ctx.translate(e.vx*e.t,e.vy*e.t+455*e.t*e.t)
            ctx.rotate(Math.atan2(e.vy+910*e.t,e.vx))
            if(e.shard)rect(ctx,-3,-3,6*(1-p)+2,5*(1-p)+2,e.color)
            else rect(ctx,0,0,(1-p)*14+2,3,e.color)
            break
          case 'hit':
          case 'heal':{
            if(!this.db.damage)break
            const heal=e.type==='heal',hit=e.target==='hero'
            const isExec=e.weight==='execute', isParry=e.weight==='parry', isFin=e.weight==='finisher'
            const col=heal?cyan:hit?'#ff7f84':isExec?red:isParry?yellow:isFin?'#7deaff':e.crit?yellow:white
            ctx.shadowColor='#030815';ctx.shadowBlur=6;ctx.shadowOffsetY=2
            const prefix=isExec?'处决 ':isParry?'弹反 ':''
            const value=prefix+(heal?'+':hit?'−':'')+e.amount+(e.crit||isExec?'!':'')
            const baseSz=isExec?44:isParry?38:isFin?34:e.crit?36:27
            text(ctx,value,0,-Math.sin(p*2)*48,baseSz*(1+.24*Math.sin(Math.min(p*9,Math.PI))),col,'center',true)
            break
          }
        }
        ctx.restore()
      }
    }
    background(ctx,b){
      const W=b?.width||1280
      const bgKey=this.rlNode?.bg||this.worldZone?.bg||this.room
      const pic=(maps[bgKey]?.naturalWidth?maps[bgKey]:maps[this.room])||maps.gate
      if(pic.naturalWidth){
        ctx.drawImage(pic,-3,-3,1286,726)
        if(W>1280){
          ctx.save()
          ctx.translate(2560,0);ctx.scale(-1,1)
          ctx.drawImage(pic,-3,-3,1286,726)
          ctx.restore()
          // Subtle subway structural column marking the mirrored span join
          rect(ctx,1270,0,20,408,'#06080ee6')
          rect(ctx,1274,0,2,408,'#f2ede426')
          rect(ctx,1286,0,2,408,'#f2ede418')
        }
      }else rect(ctx,0,0,W,720,'#0d192e')
      const grad=ctx.createLinearGradient(0,0,0,720)
      grad.addColorStop(0,'#020614ae');grad.addColorStop(.33,'#010a1518')
      grad.addColorStop(.53,'#02050b3d');grad.addColorStop(.85,'#02050b22');grad.addColorStop(1,'#010614bb')
      rect(ctx,0,0,W,720,grad)
      if(this.room==='practice'){
        rect(ctx,0,0,1280,720,'#061f33a6')
        const base=370
        rect(ctx,0,base,1280,3,'#41fff984')
        rect(ctx,0,base,1280,350,'#05355144')
        ctx.lineWidth=1
        ctx.strokeStyle='#43f4f644'
        ctx.beginPath()
        for(let i=-10;i<=10;i++){
          ctx.moveTo(640+i*72,base)
          ctx.lineTo(640+i*156,720)
        }
        for(let i=1;i<=7;i++){
          const y=base+23*i+3.5*i*i
          ctx.moveTo(0,y);ctx.lineTo(1280,y)
        }
        ctx.stroke()
        for(const y of [422,640]){
          for(let x=16;x<1280;x+=40)rect(ctx,x,y,18,2,'#56e9fa6a')
        }
        for(let x=0;x<=1280;x+=39)rect(ctx,x,base-6,12,2,'#80fff984')
        return
      }
      if(this.room==='core'){
        glow(ctx,Math.round(W*.5),204,196+14*Math.sin(this.time*3),'#ff19002e')
        return
      }
      if(!this.db.rain||this.room==='lab')return
      for(const [x,y,z] of this.sky){
        const pos=(y+this.time*(.8+z*.4))%1
        const X=this.camX+(x-pos*.08+1)%1*1280,Y=pos*720
        if(Y>399&&pos>.62+x*.36){
          if(pos<.64+x*.36)ellipse(ctx,X,Y,7,2,'#c4faff73',1)
          continue
        }
        ctx.strokeStyle=`rgba(174,220,255,${.15*z})`;ctx.lineWidth=1.2
        ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(X-2*z,Y+16*z);ctx.stroke()
      }
    }
    drawExits(ctx,b){
      const zone=this.worldZone
      if(zone&&typeof OpenWorld!=='undefined'){
        const unlocked=!b.enemies.length
        const posMap=OpenWorld.exitPositions(zone)
        const pulse=.62+.38*Math.sin(this.time*5)
        const arrows={W:'«',E:'»',N:'▲',S:'▼'}
        for(const [dir,targetId] of Object.entries(zone.exits||{})){
          const pos=posMap[dir], target=OpenWorld.getZone(targetId)
          if(!pos||!target)continue
          const tone=unlocked?(target.safe?'#64ffc0':target.bossKind?'#e6394c':'#f0c446'):'#e6394c'
          ctx.save()
          if(dir==='W'||dir==='E'){
            const grad=ctx.createLinearGradient(dir==='W'?0:b.width,0,dir==='W'?110:b.width-110,0)
            grad.addColorStop(0,unlocked?tone+'55':'#e6394c26')
            grad.addColorStop(1,tone+'00')
            rect(ctx,dir==='W'?0:b.width-110,415,110,235,grad)
            ellipse(ctx,pos.x,pos.y,38,84,unlocked?tone+'22':'#e6394c14')
            ellipse(ctx,pos.x,pos.y,38,84,tone+(unlocked?'cc':'55'),unlocked?2.4:1.4)
            text(ctx,arrows[dir],pos.x+(dir==='E'?1:-1)*Math.sin(this.time*6)*6,pos.y-4,34,tone,'center')
            const tagX=dir==='W'?118:b.width-118
            const label=unlocked?target.name:'清场解锁'
            const w=label.length*13+24
            rect(ctx,tagX-w/2,pos.y-88,w,26,'#090a0ee6');rect(ctx,tagX-w/2,pos.y-88,3,26,tone)
            text(ctx,label,tagX+2,pos.y-75,13,unlocked?white:'#ff8496','center')
          }else if(dir==='N'){
            rect(ctx,pos.x-54,322,108,96,'#090a0ee0')
            ctx.strokeStyle=tone+(unlocked?'cc':'66');ctx.lineWidth=unlocked?2.5:1.5
            ctx.strokeRect(pos.x-54,322,108,96)
            if(unlocked){glow(ctx,pos.x,370,68,tone+'36');text(ctx,'▲',pos.x,362-Math.sin(this.time*5)*4,24,tone,'center')}
            else text(ctx,'封锁',pos.x,370,14,'#ff6e84','center')
            const w=target.name.length*13+24
            rect(ctx,pos.x-w/2,292,w,24,'#090a0ee8');rect(ctx,pos.x-w/2,292,3,24,tone)
            text(ctx,target.name,pos.x+2,304,13,unlocked?white:'#a8a39a','center')
            ellipse(ctx,pos.x,pos.y,58,14,tone+(unlocked?'44':'18'))
            if(unlocked)ellipse(ctx,pos.x,pos.y,58*pulse,14*pulse,tone,1.8)
          }else if(dir==='S'){
            ellipse(ctx,pos.x,pos.y,68,15,tone+(unlocked?'38':'16'))
            if(unlocked)ellipse(ctx,pos.x,pos.y,68*pulse,15*pulse,tone,2)
            const label=unlocked?`▼ ${target.name}`:'封锁中'
            const w=label.length*13+24
            rect(ctx,pos.x-w/2,pos.y-36,w,24,'#090a0ee8');rect(ctx,pos.x-w/2,pos.y-36,3,24,tone)
            text(ctx,label,pos.x+2,pos.y-24,13,unlocked?white:'#ff8496','center')
          }
          ctx.restore()
        }
        return
      }
      const activeNode = this.rlNode || this.node
      const activeMap = this.rlMap || this.mapRef
      if(!activeNode||!activeMap||typeof StationMap==='undefined')return
      const unlocked=!b.enemies.length
      const posMap=StationMap.exitPositions(activeNode)
      const pulse=.62+.38*Math.sin(this.time*5)
      const arrows={W:'«',E:'»',N:'▲',S:'▼'}
      const kindColors={start:'#89c2c9',combat:'#f2ede4',elite:'#ff9044',treasure:'#ffb020',merchant:'#4be08a',forge:'#ff6a2b',boss:'#e6394c'}
      for(const [dir,targetId] of Object.entries(activeNode.exits||{})){
        const pos=posMap[dir], target=activeMap.rooms[targetId]
        if(!pos||!target)continue
        const tone=unlocked?(target.tone||kindColors[target.kind]||'#f2ede4'):'#e6394c'
        ctx.save()
        if(dir==='W'||dir==='E'){
          const edgeX=dir==='W'?0:b.width-76
          const grad=ctx.createLinearGradient(dir==='W'?0:b.width,0,dir==='W'?110:b.width-110,0)
          grad.addColorStop(0,unlocked?tone+'55':'#e6394c26')
          grad.addColorStop(1,tone+'00')
          rect(ctx,dir==='W'?0:b.width-110,415,110,235,grad)
          ellipse(ctx,pos.x,pos.y,38,84,unlocked?tone+'22':'#e6394c14')
          ellipse(ctx,pos.x,pos.y,38,84,tone+(unlocked?'cc':'55'),unlocked?2.4:1.4)
          const sway=(dir==='E'?1:-1)*Math.sin(this.time*6)*6
          text(ctx,arrows[dir],pos.x+sway,pos.y-4,34,tone,'center')
          const tagX=dir==='W'?112:b.width-112
          const label=unlocked?`${target.name} · ${target.badge}`:'封锁中'
          const w=label.length*13+24
          rect(ctx,tagX-w/2,pos.y-88,w,26,'#090a0ee6')
          rect(ctx,tagX-w/2,pos.y-88,3,26,tone)
          text(ctx,label,tagX+2,pos.y-75,13,unlocked?white:'#ff8496','center')
        }else if(dir==='N'){
          // Back-wall bulkhead doorway
          rect(ctx,pos.x-54,322,108,96,'#090a0ee0')
          ctx.strokeStyle=tone+(unlocked?'cc':'66');ctx.lineWidth=unlocked?2.5:1.5
          ctx.strokeRect(pos.x-54,322,108,96)
          if(unlocked){
            glow(ctx,pos.x,370,68,tone+'36')
            text(ctx,'▲',pos.x,362-Math.sin(this.time*5)*4,24,tone,'center')
          }else text(ctx,'封锁',pos.x,370,14,'#ff6e84','center')
          const label=unlocked?`${target.name} · ${target.badge}`:target.name
          const w=label.length*13+24
          rect(ctx,pos.x-w/2,292,w,24,'#090a0ee8')
          rect(ctx,pos.x-w/2,292,3,24,tone)
          text(ctx,label,pos.x+2,304,13,unlocked?white:'#a8a39a','center')
          ellipse(ctx,pos.x,pos.y,58,14,tone+(unlocked?'44':'18'))
          if(unlocked)ellipse(ctx,pos.x,pos.y,58*pulse,14*pulse,tone,1.8)
        }else if(dir==='S'){
          ellipse(ctx,pos.x,pos.y,68,15,tone+(unlocked?'38':'16'))
          if(unlocked)ellipse(ctx,pos.x,pos.y,68*pulse,15*pulse,tone,2)
          const label=unlocked?`▼ ${target.name} · ${target.badge}`:'封锁中'
          const w=label.length*13+24
          rect(ctx,pos.x-w/2,pos.y-36,w,24,'#090a0ee8')
          rect(ctx,pos.x-w/2,pos.y-36,3,24,tone)
          text(ctx,label,pos.x+2,pos.y-24,13,unlocked?white:'#ff8496','center')
        }
        ctx.restore()
      }
    }
    drawWorldObjects(ctx,b){
      const zone=this.worldZone, ws=this.worldState
      if(!zone||!ws)return
      // 1. Metro Fast-Travel / Bonfire Terminal
      const mt=OpenWorld.metroTerminalPos(zone)
      if(mt){
        ctx.save();ctx.translate(mt.x,mt.y)
        const p=.84+.16*Math.sin(this.time*4.5)
        glow(ctx,0,-48,74*p,'#45eaff36')
        ellipse(ctx,0,8,52,14,'#45eaff28');ellipse(ctx,0,8,52*p,14*p,'#45eaffaa',1.8)
        rect(ctx,-30,-78,60,78,'#10131d');ctx.strokeStyle='#45eaff';ctx.lineWidth=2;ctx.strokeRect(-30,-78,60,78)
        rect(ctx,-22,-68,44,24,'#0b2130');text(ctx,'M 07',0,-56,14,'#45eaff','center',true)
        rect(ctx,-18,-36,36,4,'#f0c446');rect(ctx,-18,-26,28,3,'#64ffc0')
        const lbl=`${this.touch?'点交互':'E'} 地铁休息/传送`
        const w=lbl.length*13+22
        rect(ctx,-w/2,-108,w,24,'#090a0ee8');rect(ctx,-w/2,-108,3,24,'#45eaff')
        text(ctx,lbl,2,-96,12,white,'center')
        ctx.restore()
      }
      // 2. Chests
      for(const ch of (zone.chests||[])){
        const opened=ws.openedChests?.includes(ch.id)
        const tone=opened?'#505460':(RPG?.TIERS?.[ch.tier]?.color||yellow)
        ctx.save();ctx.translate(ch.x,ch.y)
        ellipse(ctx,0,6,42,12,opened?'#090a0e66':tone+'33')
        if(!opened)glow(ctx,0,-26,54,tone+'38')
        rect(ctx,-26,-38,52,38,'#141722');ctx.strokeStyle=tone;ctx.lineWidth=2;ctx.strokeRect(-26,-38,52,38)
        rect(ctx,-26,-26,52,5,tone);rect(ctx,-6,-29,12,12,opened?'#2a2d3a':yellow)
        const lbl=opened?'已开启':`${this.touch?'点交互':'E'} 物资箱`
        const w=lbl.length*12+20
        rect(ctx,-w/2,-66,w,22,'#090a0ee6');rect(ctx,-w/2,-66,3,22,tone)
        text(ctx,lbl,2,-55,12,opened?'#8c919c':white,'center')
        ctx.restore()
      }
      // 3. Harvest Material Nodes
      for(const nd of (zone.nodes||[])){
        const harvested=ws.harvestedNodes?.includes(nd.id)
        if(harvested)continue
        const mat=RPG?.findMat?.(nd.mat)||{name:'材料',tier:'common'}
        const tone=RPG?.TIERS?.[mat.tier]?.color||cyan
        ctx.save();ctx.translate(nd.x,nd.y)
        glow(ctx,0,-18,40,tone+'44')
        poly(ctx,[-14,0,-6,-32,4,-26,12,-36,16,0],tone)
        const lbl=`${this.touch?'点交互':'E'} 采集·${mat.name}`
        const w=lbl.length*12+18
        rect(ctx,-w/2,-58,w,20,'#090a0ee6');rect(ctx,-w/2,-58,3,20,tone)
        text(ctx,lbl,2,-48,11,white,'center')
        ctx.restore()
      }
      // 4. Breakable Crates
      for(const c of (b.crates||[])){
        if(c.broken)continue
        ctx.save();ctx.translate(c.x,c.y)
        ellipse(ctx,0,4,26,8,'#04060d99')
        rect(ctx,-20,-34,40,34,'#2b221a');ctx.strokeStyle='#b8894f';ctx.lineWidth=2;ctx.strokeRect(-20,-34,40,34)
        rect(ctx,-16,-20,32,4,'#d4a259')
        ctx.restore()
      }
      // 5. Soulslike Corpse Eddy Drop
      const cp=ws.corpse
      if(cp&&cp.zoneId===zone.id){
        ctx.save();ctx.translate(cp.x,cp.y)
        const p=.75+.25*Math.sin(this.time*7)
        glow(ctx,0,-34,64*p,'#f0c44655')
        ellipse(ctx,0,4,36*p,11*p,yellow,2.2)
        poly(ctx,[0,-62,14,-34,0,-14,-14,-34],'#f0c446cc')
        const lbl=`${this.touch?'点交互':'E'} 拾回 ${cp.amount} €$`
        const w=lbl.length*12+22
        rect(ctx,-w/2,-88,w,24,'#221908ee');rect(ctx,-w/2,-88,3,24,yellow)
        text(ctx,lbl,2,-76,12,yellow,'center',true)
        ctx.restore()
      }
      // 6. Interactive NPCs (Shops, Story Timeline, Casual Stations, Story Characters)
      const npcRoles={
        shop_bar:'tank', shop_work:'engineer', shop_clinic:'medic', shop_guns:'gunner',
        shop_bm:'gambler', casual_dice:'gambler', casual_bj:'gambler', casual_ramen:'medic',
        casual_fish:'ninja'
      }
      for(const npc of (zone.npcs||[])){
        const tone=npc.tone||yellow
        const isTerminal=npc.kind==='timeline'||npc.id==='shop_gate77'||npc.id==='npc_zero_note'||npc.id==='npc_moon_view'
        ctx.save();ctx.translate(npc.x,npc.y)
        ellipse(ctx,0,4,36,10,'#04060d99')
        ellipse(ctx,0,4,32,9,tone+'88',1.6)
        if(isTerminal){
          glow(ctx,0,-46,56,tone+'28')
          rect(ctx,-22,-80,44,80,'#11141e');ctx.strokeStyle=tone;ctx.lineWidth=1.8;ctx.strokeRect(-22,-80,44,80)
          rect(ctx,-16,-70,32,26,'#09141d');rect(ctx,-12,-62,24,3,tone);rect(ctx,-12,-54,18,3,'#cfc9bf')
          rect(ctx,-12,-34,24,4,tone+'88')
        }else{
          const roleId=npc.speaker&&Battle.roles.some(r=>r.id===npc.speaker)?npc.speaker:(npcRoles[npc.id]||'ronin')
          const roleObj=Battle.roles.find(r=>r.id===roleId)||Battle.roles[0]
          const actor={kind:'hero',role:roleObj.id,weapon:roleObj.weapon,dir:npc.x>900?-1:1,moving:false,attack:0,windup:0,hurt:0,relaxed:true}
          ctx.save();ctx.scale(.94,.94);drawActor(ctx,actor,this.time+npc.x*.01);ctx.restore()
          const bob=Math.sin(this.time*4.5+npc.x*.02)*3
          poly(ctx,[0,-106+bob,6,-99+bob,0,-92+bob,-6,-99+bob],tone)
        }
        const lbl=`${this.touch?'点交互':'E'} ${npc.name}`
        const w=lbl.length*13+22
        rect(ctx,-w/2,-132,w,25,'#090a0eee');rect(ctx,-w/2,-132,3,25,tone)
        text(ctx,lbl,2,-120,12,white,'center')
        ctx.restore()
      }
    }
    drawProp(ctx){
      if(!this.node||typeof StationMap==='undefined')return
      const prop=StationMap.propPosition(this.node)
      if(!prop)return
      const used=!!this.node.looted
      const tone=prop.kind==='supply'?'#f0c446':'#64ffc0'
      ctx.save()
      ctx.translate(prop.x,prop.y)
      ellipse(ctx,0,6,56,16,used?'#090a0e88':tone+'33')
      if(!used){
        const p=.82+.18*Math.sin(this.time*5)
        glow(ctx,0,-38,76*p,tone+'40')
        ellipse(ctx,0,6,60*p,18*p,tone,2)
      }
      // Matte tactical terminal / supply crate
      rect(ctx,-34,-54,68,54,'#12151f')
      ctx.strokeStyle=used?'#505460':tone;ctx.lineWidth=2
      ctx.strokeRect(-34,-54,68,54)
      rect(ctx,-24,-42,48,14,used?'#222633':tone)
      if(prop.kind==='repair'){
        rect(ctx,-8,-20,16,4,used?'#505460':tone)
        rect(ctx,-2,-26,4,16,used?'#505460':tone)
      }else{
        rect(ctx,-16,-20,32,6,used?'#505460':tone)
      }
      const label=used?(prop.kind==='supply'?'已开启':'已使用'):`${this.touch?'点交互':'E'}  ${prop.label}`
      const w=label.length*13+26
      rect(ctx,-w/2,-88,w,26,'#090a0ee8')
      rect(ctx,-w/2,-88,3,26,used?'#505460':tone)
      text(ctx,label,2,-75,13,used?'#8c919c':white,'center')
      ctx.restore()
    }
    drawRogueliteProps(ctx,b){
      const node=this.rlNode
      // 1. Special room interactive props (Treasure Chest, Merchant, Forge, Boss Portal)
      if(node){
        const midX=Math.round((b.width||1680)*.52), midY=515
        if(node.kind==='treasure'){
          const opened=!!node.looted
          const tone=opened?'#505460':'#ffb020'
          ctx.save();ctx.translate(midX,midY)
          ellipse(ctx,0,8,56,16,opened?'#090a0e66':tone+'33')
          if(!opened)glow(ctx,0,-32,84,tone+'48')
          rect(ctx,-34,-48,68,48,'#151824');ctx.strokeStyle=tone;ctx.lineWidth=2.4;ctx.strokeRect(-34,-48,68,48)
          rect(ctx,-34,-32,68,6,tone);rect(ctx,-8,-36,16,16,opened?'#2a2d3a':'#ffeb38')
          const lbl=opened?'宝箱已开启':`${this.touch?'点开箱':'E'} 开启秘密宝箱`
          const w=lbl.length*13+24
          rect(ctx,-w/2,-82,w,26,'#090a0eee');rect(ctx,-w/2,-82,3,26,tone)
          text(ctx,lbl,2,-69,13,opened?'#8c919c':white,'center')
          ctx.restore()
        }else if(node.kind==='merchant'){
          ctx.save();ctx.translate(midX,midY)
          ellipse(ctx,0,6,56,16,'#4be08a28');ellipse(ctx,0,6,48,13,'#4be08aaa',1.8)
          glow(ctx,0,-52,72,'#4be08a28')
          const npc={kind:'hero',role:'gambler',weapon:'pistol',dir:-1,moving:false,attack:0,windup:0,hurt:0,relaxed:true}
          ctx.save();ctx.scale(.98,.98);drawActor(ctx,npc,this.time);ctx.restore()
          const lbl=`${this.touch?'点商店':'E'} 黑市商人（金币选购）`
          const w=lbl.length*13+24
          rect(ctx,-w/2,-130,w,26,'#090a0eee');rect(ctx,-w/2,-130,3,26,'#4be08a')
          text(ctx,lbl,2,-117,13,white,'center')
          ctx.restore()
        }else if(node.kind==='forge'){
          ctx.save();ctx.translate(midX,midY)
          const p=.82+.18*Math.sin(this.time*5)
          ellipse(ctx,0,8,58,16,'#ff6a2b30');ellipse(ctx,0,8,54*p,14*p,'#ffb020aa',2)
          glow(ctx,0,-46,84*p,'#ff6a2b44')
          rect(ctx,-36,-54,72,54,'#19141d');ctx.strokeStyle='#ff6a2b';ctx.lineWidth=2.2;ctx.strokeRect(-36,-54,72,54)
          rect(ctx,-24,-42,48,18,'#ff6a2b55');rect(ctx,-16,-36,32,6,'#ffeb38')
          const lbl=`${this.touch?'点熔炉':'E'} 义体熔炉（武器升阶 / 芯片熔炼）`
          const w=lbl.length*13+24
          rect(ctx,-w/2,-90,w,26,'#090a0eee');rect(ctx,-w/2,-90,3,26,'#ff6a2b')
          text(ctx,lbl,2,-77,13,white,'center')
          ctx.restore()
        }else if(node.kind==='boss'&&!b.enemies.length){
          const px=Math.round((b.width||1880)*.84), py=525
          const p=.86+.14*Math.sin(this.time*6)
          ctx.save();ctx.translate(px,py)
          glow(ctx,0,-58,108*p,'#45eaff44')
          ellipse(ctx,0,-58,42*p,78*p,'#091426cc')
          ellipse(ctx,0,-58,42*p,78*p,'#45eaff',3)
          ellipse(ctx,0,-58,28*p,56*p,'#ff4fd8cc',2)
          const lbl=this.rlRun?.region>=3?`${this.touch?'点传送':'E'} 终局结算 / 深渊轮回`:`${this.touch?'点传送':'E'} 传送至下一区域`
          const w=lbl.length*13+26
          rect(ctx,-w/2,-162,w,28,'#090a0ef0');rect(ctx,-w/2,-162,3,28,'#45eaff')
          text(ctx,lbl,2,-148,13,yellow,'center',true)
          ctx.restore()
        }
      }
      // 2. Ground Loot Drops (Coins, Health Orbs, Weapons & Skill Cores with 6-tier rarity beams!)
      if(!b.drops?.length)return
      for(const d of b.drops){
        ctx.save();ctx.translate(d.x,d.y)
        const bob=Math.sin(this.time*4.5+d.x*.05)*5
        if(d.kind==='coin'){
          ellipse(ctx,0,3,11,4,'#04060d88')
          glow(ctx,0,-10+bob,18,'#ffb02044')
          ellipse(ctx,0,-10+bob,8,8,'#ffb020');ellipse(ctx,0,-10+bob,5,5,'#fff4b0')
        }else if(d.kind==='heal'){
          ellipse(ctx,0,3,13,5,'#04060d88')
          glow(ctx,0,-12+bob,24,'#64ffc048')
          ellipse(ctx,0,-12+bob,10,10,'#e6394c')
          rect(ctx,-5,-14+bob,10,4,white);rect(ctx,-2,-17+bob,4,10,white)
        }else if(typeof Roguelite!=='undefined'){
          const rar=Roguelite.rarityOf(d.rarity||1)
          const isMythic=rar.tier>=6
          const hue=Math.round((this.time*160)%360)
          const col=isMythic?`hsl(${hue},95%,62%)`:rar.color
          const cA=a=>isMythic?`hsla(${hue},95%,62%,${a})`:rar.color+Math.round(a*255).toString(16).padStart(2,'0')
          // Vertical rarity light beam!
          const bh=rar.beamH||40
          const grad=ctx.createLinearGradient(0,0,0,-bh)
          grad.addColorStop(0,cA(.82));grad.addColorStop(.5,cA(.30));grad.addColorStop(1,cA(0))
          rect(ctx,isMythic?-18:-12,-bh,isMythic?36:24,bh,grad)
          ellipse(ctx,0,4,isMythic?34:24,8,cA(.28))
          ellipse(ctx,0,4,isMythic?32:22,7,col,isMythic?2.4:1.6)
          // Floating crisp pixel icon
          if(typeof ItemIcons!=='undefined'){
            rect(ctx,-22,-54+bob,44,44,'#0b0d14ee')
            ctx.strokeStyle=col;ctx.lineWidth=isMythic?2.8:2;ctx.strokeRect(-22,-54+bob,44,44)
            ItemIcons.drawOnCanvas(ctx,d.kind,d.id,d.rarity||1,-20,-52+bob,40)
          }
          const name=d.kind==='weapon'?Roguelite.weaponOf(d.id).name:Roguelite.skillOf(d.id).name
          const lbl=`[${rar.name}] ${name}`
          const w=lbl.length*11+18
          rect(ctx,-w/2,-82+bob,w,21,'#090a0ee8');rect(ctx,-w/2,-82+bob,3,21,col)
          text(ctx,lbl,2,-71+bob,11,col,'center')
        }
        ctx.restore()
      }
    }
    commandStrip(ctx,h,couch=false,b=null){
      const c=memberColor(h.id), left=h.id!=='p2'
      const hot=h.pursuit>0||h.dash
      const compact=this.touch&&!couch
      if(b?.roguelite&&!couch){
        const rRun=this.rlRun
        const itName=rRun&&typeof Roguelite!=='undefined'?`${Roguelite.itemOf(rRun.item).name.slice(0,2)} ×${rRun.itemQty||0}`:'道具'
        if(compact){
          const tips=[
            ['翻滚',h.dashCd],
            ['技能',h.skillCd],
            [itName,0]
          ]
          rect(ctx,474,661,332,37,shade)
          tips.forEach(([label,cd],i)=>text(ctx,label+(cd?' '+cd.toFixed(1):''),530+i*110,680,17,cd?'#b7c5d9':c,'center'))
          return
        }
        const skName=typeof Roguelite!=='undefined'&&rRun?.skillCore?Roguelite.skillOf(rRun.skillCore.id).name:skillName(h)
        const keys=['WASD','J','L/空格','K','Q']
        const hints=[
          ['移动',0,0,122],
          [h.stage===2&&h.chainTime>0?'终结技':'攻击',0,0,116],
          ['翻滚',h.dashCd,h.dashMax,138],
          [skName,h.skillCd,h.skillMax,148],
          [itName,0,0,124]
        ]
        const widths=hints.map(a=>a[3]), gap=7
        let x=640-(widths.reduce((s,v)=>s+v,0)+gap*(widths.length-1))/2
        hints.forEach(([label,cd,max],i)=>{
          const w=widths[i], kw=i===0?54:i===2?56:29
          const accent=i===4?'#64ffc0':c
          const progress=max?1-(cd||0)/max:0
          poly(ctx,[x,657,x+w,657,x+w,690,x+w-8,698,x,698],shade)
          rect(ctx,x+7,665,kw,24,cd?'#495165':max?accent:'#d9e7ef')
          text(ctx,keys[i],x+7+kw/2,678,i===2?12:15,cd?white:shade,'center')
          text(ctx,cd?Math.max(.1,cd).toFixed(1)+'s':label,x+kw+(w-kw)/2+4,678,15,cd?'#bbcad8':white,'center')
          if(max)rect(ctx,x,696,(w-8)*clamp(progress),2,accent)
          x+=w+gap
        })
        return
      }
      const riftFlask=!couch&&h.maxFlasks>0
      const modern=b?b.modern:!this.run.team
      if(modern&&!couch){
        const nearBroken=b?.enemies?.some(a=>a.broken>0&&!a.dummy&&Math.abs(a.x-h.x)<=145&&Math.abs(a.y-h.y)<=72)
        const atkLabel=nearBroken?'处决!':h.airborne?'空袭/下砸':h.primedFinisher||h.stage===2&&h.chainTime>0?'终结技':hot?'追击':'攻击'
        const guardLabel=h.guarding?(h.parryWindow>0?'弹反!':'防御中'):'闪避/防御'
        const keys=riftFlask?['WASD','J','K','L/空格','I','Q']:['WASD','J','K','L/空格','I']
        const hints=[
          ['移动',0,0,126],
          [atkLabel,0,0,128],
          ['跳跃',h.jumpCd,.94,104],
          [guardLabel,h.dashCd,h.dashMax,156],
          [skillName(h),h.skillCd,h.skillMax,140]
        ]
        if(riftFlask)hints.push([h.drink>0?'修复中':'修复 ×'+h.flasks,0,0,118])
        if(compact){
          const tips=[
            ['跳跃',h.jumpCd],
            [h.guarding?'防御中':'闪防',h.dashCd],
            ['技能',h.skillCd]
          ]
          rect(ctx,474,661,332,37,shade)
          tips.forEach(([label,cd],i)=>text(ctx,label+(cd?' '+cd.toFixed(1):''),530+i*110,680,17,cd?'#b7c5d9':c,'center'))
          return
        }
        const widths=hints.map(a=>a[3]), gap=7
        let x=640-(widths.reduce((s,v)=>s+v,0)+gap*(widths.length-1))/2
        hints.forEach(([label,cd,max],i)=>{
          const isFlask=riftFlask&&i===5
          const emptyFlask=isFlask&&!h.flasks&&!(h.drink>0)
          const w=widths[i], kw=i===0?54:i===3?56:29
          const prompt=(i===1&&(nearBroken||hot||h.airborne||h.primedFinisher))||(i===3&&h.guarding)||(isFlask&&h.drink>0)
          const progress=isFlask&&h.drink>0?h.drink:max?1-(cd||0)/max:0
          const accent=i===1&&nearBroken?red:isFlask?'#64ffc0':i===3&&h.guarding?cyan:c
          poly(ctx,[x,657,x+w,657,x+w,690,x+w-8,698,x,698],prompt?accent:shade)
          rect(ctx,x+7,665,kw,24,(cd||emptyFlask)?'#495165':prompt?shade:(max||isFlask)?accent:'#d9e7ef')
          text(ctx,keys[i],x+7+kw/2,678,i===3?12:15,(cd||emptyFlask||prompt)?white:shade,'center')
          text(ctx,cd&&!(i===3&&h.guarding)?Math.max(.1,cd).toFixed(1)+'s':label,x+kw+(w-kw)/2+4,678,15,prompt?shade:(cd||emptyFlask)?'#bbcad8':white,'center')
          if(max||isFlask&&h.drink>0)rect(ctx,x,696,(w-8)*clamp(progress),2,prompt?white:accent)
          x+=w+gap
        })
        return
      }
      const keys=couch&&left?['WASD','F','G','H','R','T']:riftFlask?['WASD','J','K','L','U','I','Q']:['WASD','J','K','L','U','I']
      if(couch&&!left)keys[0]='方向键'
      const heavy=h.charging?(h.charge>=1?'松开':'蓄力'):h.airborne?'下砸':couch?'重击':'蓄力重击'
      const hints=[
        ['移动',0,0,135], [h.airborne?'空袭':hot?'追击':'连击',0,0,108],
        ['闪避',h.dashCd,h.dashMax,108], [couch?'技能':skillName(h),h.skillCd,h.skillMax,139],
        [heavy,h.heavyCd,h.heavyMax,142],['跳跃',h.jumpCd,.94,108]
      ]
      if(riftFlask)hints.push([h.drink>0?'修复中':'修复 ×'+h.flasks,0,0,118])
      if(!h.hp&&this.run.team){
        const mid=couch?(left?320:960):640
        rect(ctx,mid-160,657,320,42,shade)
        text(ctx,keyName(h.id)+' 已倒地　等待队友清场',mid,678,18,c,'center')
        return
      }
      if(compact){
        const tips=hints.slice(2,6).map(([label,cd],i)=>{
          const name=i===1?'技能':i===2&&!h.charging?'重击':label
          return name+(cd?' '+cd.toFixed(1):'')
        })
        rect(ctx,442,661,396,37,shade)
        tips.forEach((tip,i)=>text(ctx,tip,492+i*98,680,17,hints[i+2][1]?'#b7c5d9':c,'center'))
        return
      }
      const mid=couch?(left?320:960):640
      const widths=couch?[115,85,85,85,85,85]:hints.map(a=>a[3])
      const gap=couch?4:7, badge=couch?37:0
      let x=mid-(widths.reduce((sum,v)=>sum+v,0)+gap*(widths.length-1)+badge)/2
      if(couch){
        rect(ctx,x,657,badge-3,41,c)
        text(ctx,keyName(h.id),x+17,678,16,shade,'center',true)
        x+=badge
      }
      hints.forEach(([label,cd,max],i)=>{
        const isFlask=riftFlask&&i===6
        const emptyFlask=isFlask&&!h.flasks&&!(h.drink>0)
        const w=widths[i],kw=i?couch?23:29:couch?49:57
        const prompt=i===1&&(hot||h.airborne)||i===4&&h.charging||isFlask&&h.drink>0
        const progress=isFlask&&h.drink>0?h.drink:i===4&&h.charging?h.charge:max?1-(cd||0)/max:0
        const accent=isFlask?'#64ffc0':c
        poly(ctx,[x,657,x+w,657,x+w,690,x+w-8,698,x,698],prompt?accent:shade)
        rect(ctx,x+7,665,kw,24,(cd||emptyFlask)?'#495165':prompt?shade:(max||isFlask)?accent:'#d9e7ef')
        text(ctx,keys[i],x+7+kw/2,678,couch?13:15,(cd||emptyFlask||prompt)?white:shade,'center')
        text(ctx,cd?Math.max(.1,cd).toFixed(1)+'s':label,x+kw+(w-kw)/2+4,678,couch?15:16,prompt?shade:(cd||emptyFlask)?'#bbcad8':white,'center')
        if(max||isFlask&&h.drink>0)rect(ctx,x,696,(w-8)*clamp(progress),2,prompt?white:accent)
        x+=w+gap
      })
    }
    practiceHud(ctx,b){
      const h=b.hero, player=b.players[0]
      const move=Battle.moves[h.weapon], tint=powerColors[h.weapon]
      const touch=this.touch
      // Counters are sampled from the simulation; training never computes separate hit results.
      rect(ctx,377,24,526,75,shade)
      const values=[['累计伤害',player.damage],['最强一击',player.maxHit],['当前连击',b.combo],['最高连击',b.bestCombo]]
      values.forEach(([label,n],i)=>{
        const x=443+131*i
        if(i)rect(ctx,x-65,38,1,45,'#32475c')
        text(ctx,label,x,44,15,'#b0c6df','center')
        text(ctx,String(n||0),x,76,27,i===2?yellow:white,'center',true)
      })
      if(b.combo)bar(ctx,655,93,101,3,clamp(b.comboLife/2.5),yellow)
      poly(ctx,[920,24,1136,24,1136,99,934,99,920,85],shade)
      text(ctx,'模拟训练场',1028,47,21,cyan,'center')
      text(ctx,touch?'右上角重置或离开':'R  重置　 /　Esc  离开',1028,77,15,white,'center')
      const base=119
      ctx.save()
      // A jumper passing behind either guide should still have a clear silhouette.
      const floor=h.y-(h.z||0)
      ctx.globalAlpha=1-.91*clamp((455-h.x)/83)*clamp((438-floor)/52)
      rect(ctx,28,base,332,132,'#031021e6')
      rect(ctx,28,base,3,132,tint)
      text(ctx,'三连终结技',45,base+22,15,'#abc0d4')
      text(ctx,move.name,45,base+53,24,tint)
      text(ctx,'第 3 段自动触发',342,base+54,14,'#d3e3f3','right')
      ctx.font='bold 16px Arial, "PingFang SC","Microsoft YaHei",sans-serif'
      if(this.helpText!==move.desc){
        this.helpText=move.desc
        this.helpRows=move.desc.match(/.{1,19}[。，]|.+/g)||[]
        let split=-1, cost=Infinity
        for(let i=1;i<move.desc.length;i++){
          const a=move.desc.slice(0,i), b=move.desc.slice(i)
          const w=ctx.measureText(a).width,v=ctx.measureText(b).width
          const score=Math.abs(w-v)+(/[。，]$/.test(a)?0:180)
          if(w<=292&&v<=292&&score<cost){cost=score;split=i}
        }
        if(split>0)this.helpRows=[move.desc.slice(0,split),move.desc.slice(split)]
      }
      this.helpRows.forEach((part,i)=>text(ctx,part,45,base+86+i*23,16,white))
      const rows=[
        ['finisher','三连终结技',touch?'连点攻击打出第三段':'连按 J 打出第三段'],
        ['parry','精准弹反',touch?'右侧靶出招瞬间点闪防':'右侧靶出招瞬间按 L/空格'],
        ['air','空袭',touch?'跳跃后点攻击':'K 跳起后按 J'],
        ['slam','震地坠击',touch?'跳跃后下拉摇杆+攻击':'K 跳起后按 S+J']
      ]
      const px=920
      ctx.globalAlpha=1-.91*clamp((h.x-825)/83)*clamp((487-floor)/52)
      rect(ctx,px,base,332,179,'#031021e8')
      rect(ctx,px+329,base,3,179,cyan)
      const doneCount=rows.filter(([id])=>this.training.has(id)).length
      text(ctx,'招式练习',px+16,base+22,18)
      text(ctx,doneCount===4?'全部完成':doneCount+'  /  4',px+309,base+22,17,cyan,'right')
      rect(ctx,px+16,base+42,298,1,'#375068')
      rows.forEach(([id,label,hint],i)=>{
        const done=this.training.has(id)
        const y=base+61+i*31
        const current=h.move===id||(id==='parry'&&h.guarding)
        rect(ctx,px+17,y-8,16,16,done?cyan:current?yellow:'#35495d')
        if(done){
          ctx.beginPath();ctx.moveTo(px+20,y);ctx.lineTo(px+23,y+4);ctx.lineTo(px+30,y-4)
          ctx.strokeStyle='#041825';ctx.lineWidth=2;ctx.stroke()
        }
        text(ctx,label,px+43,y,16,done?cyan:current?yellow:white)
        text(ctx,hint,px+309,y,15,'#c8d5e1','right')
      })
      ctx.restore()
    }
    hud(ctx,b){
      const t=this.time
      const [no,name]=stages[this.room]
      if(this.run.team)this.teamHud(ctx,b)
      else {
      const h=b.hero, rift=b.difficulty==='rift'
      // Player plate and segmented vitality bar
      poly(ctx,[28,24,360,24,360,82,343,99,28,99],shade)
      rect(ctx,28,24,4,75,rift?red:yellow)
      ctx.save()
      ctx.beginPath();ctx.rect(37,29,65,65);ctx.clip()
      portrait(ctx,h,37,29,65)
      ctx.restore()
      text(ctx,h.name,118,47,19)
      text(ctx,'/  '+b.weapon.name,168,48,14,'#bac9db')
      const hpMax=h.maxHp||100
      text(ctx,h.hp+' / '+hpMax,340,48,17,h.hp/hpMax<.3?red:white,'right',true)
      bar(ctx,118,68,222,13,h.hp/hpMax,h.hp/hpMax<.3?red:yellow,10)
      if(h.shield>0)bar(ctx,118,86,222,4,Math.min(1,h.shield/60),cyan)
      if(this.room==='practice'){
        this.practiceHud(ctx,b)
      }else{
      if(rift){
        rect(ctx,28,104,218,27,shade)
        rect(ctx,28,104,3,27,'#64ffc0')
        text(ctx,this.touch?'修复剂':'Q 修复剂',40,118,13,'#64ffc0')
        for(let i=0;i<h.maxFlasks;i++){
          const fx=112+i*19
          rect(ctx,fx,110,13,15,i<h.flasks?'#64ffc0':'#233445')
          if(i<h.flasks)rect(ctx,fx+2,112,4,5,'#eafff6')
        }
        text(ctx,h.flasks+' / '+h.maxFlasks,236,118,14,h.flasks?'#e6fff5':red,'right',true)
      }
      if(this.run.chips?.length){
        let x=29, cy=rift?136:105
        for(const id of this.run.chips){
          const entry=Battle.chips.find(c=>c.id===id),label=entry.name,w=label.length*14+20
          rect(ctx,x,cy,w,24,'#041021e0');text(ctx,label,x+w/2,cy+12,13,grade[entry.tier],'center')
          x+=w+5
        }
      }
      if(b.roguelite&&this.rlRun&&typeof Roguelite!=='undefined'){
        const rRun=this.rlRun, build=b.rlBuild||Roguelite.computeBuild(rRun)
        // Compact Weapon + Skill Core pixel icon badges below Hero HP plate
        const wR=Roguelite.rarityOf(rRun.weapon.rarity), sR=Roguelite.rarityOf(rRun.skillCore.rarity)
        const wCol=wR.tier>=6?`hsl(${(t*160)%360},95%,62%)`:wR.color
        const sCol=sR.tier>=6?`hsl(${(t*160)%360},95%,62%)`:sR.color
        rect(ctx,28,104,332,46,'#090b12e8')
        rect(ctx,28,104,3,46,wCol)
        if(typeof ItemIcons!=='undefined'){
          rect(ctx,36,109,36,36,'#10131e');ctx.strokeStyle=wCol;ctx.lineWidth=1.8;ctx.strokeRect(36,109,36,36)
          ItemIcons.drawOnCanvas(ctx,'weapon',rRun.weapon.id,rRun.weapon.rarity,38,111,32)
          rect(ctx,188,109,36,36,'#10131e');ctx.strokeStyle=sCol;ctx.lineWidth=1.8;ctx.strokeRect(188,109,36,36)
          ItemIcons.drawOnCanvas(ctx,'skill',rRun.skillCore.id,rRun.skillCore.rarity,190,111,32)
        }
        text(ctx,Roguelite.weaponOf(rRun.weapon.id).name,79,120,13,wCol)
        text(ctx,wR.name+' · '+'◆'.repeat(wR.pips),79,138,11,'#b5b0a6')
        text(ctx,Roguelite.skillOf(rRun.skillCore.id).name,231,120,13,sCol)
        text(ctx,sR.name+' · 芯片 '+rRun.chips.length+'/6',231,138,11,'#b5b0a6')
        // Gold + Active Combos strip
        rect(ctx,28,154,230,24,'#090b12e4');rect(ctx,28,154,3,24,'#ffb020')
        text(ctx,`🪙 ${rRun.gold||0}`,40,166,13,'#ffb020','left',true)
        const cCnt=build.combos?.length||0
        text(ctx,cCnt?`⚡ ${cCnt} 联动激活`:this.touch?'点右上角查构筑':'按 Esc 查构筑',248,166,12,cCnt?'#4be08a':'#9ea4b2','right')
      }
      if(this.rlNode&&this.rlRun&&typeof Roguelite!=='undefined'){
        const reg=Roguelite.REGIONS[this.rlRun.region]||Roguelite.REGIONS[0]
        const hy=this.touch?78:72
        poly(ctx,[963,hy,1250,hy,1250,hy+56,980,hy+56,963,hy+40],shade)
        rect(ctx,1246,hy,4,56,reg.color)
        const tag=this.rlRun.loop>0?`深渊+${this.rlRun.loop} · ${reg.name}`:`第 ${this.rlRun.region+1} 区 · ${reg.name}`
        text(ctx,tag,978,hy+18,14,reg.color,'left',true)
        text(ctx,this.rlNode.name,1234,hy+18,15,white,'right')
        const sub=b.enemies.length?`剩余 ${b.enemies.length} 名敌人`:this.rlNode.kind==='boss'?'首领已击破 · 走入传送门':'已肃清 · 走发光门探索'
        text(ctx,sub,1234,hy+41,12,b.enemies.length?'#b8d2e8':'#64ffc0','right')
      }else if(this.worldZone&&this.worldState){
        const hy=this.touch?104:86
        const dist=OpenWorld.getDistrict(this.worldZone.district)
        poly(ctx,[963,hy,1250,hy,1250,hy+66,980,hy+66,963,hy+49],shade)
        rect(ctx,1246,hy,4,66,dist.color||yellow)
        text(ctx,dist.name,978,hy+21,15,dist.color||yellow,'left',true)
        text(ctx,this.worldZone.name,1234,hy+21,16,white,'right')
        const sub=b.enemies.length?`剩余 ${b.enemies.length} 名敌人`:this.worldZone.safe?'安全区 · 自由探索与补给':'已肃清 · 走发光通道探索'
        text(ctx,sub,1234,hy+47,13,b.enemies.length?'#b8d2e8':'#64ffc0','right')
        rect(ctx,963,hy+71,287,25,'#0a0c12ea');rect(ctx,963,hy+71,3,25,yellow)
        text(ctx,`€$ ${this.worldState.eddies||0}`,976,hy+84,13,yellow,'left',true)
        text(ctx,`针剂 ${this.worldState.stims||0}/${this.worldState.maxStims||3} · ${this.touch?'右上角背包':'B背包 / M地图'}`,1240,hy+84,12,'#cfc9bf','right')
      }else{
        poly(ctx,[963,24,1189,24,1189,98,980,98,963,81],shade)
        if(rift){
          rect(ctx,1185,24,4,74,red)
          rect(ctx,1115,103,74,23,'#3a0b19eb')
          text(ctx,'断层难度',1152,115,12,'#ff6e84','center')
        }
        if(this.node&&this.mapRef){
          const prog=StationMap.progress(this.mapRef)
          text(ctx,`${prog.visited}/${prog.total}`,980,51,21,rift?red:yellow,'left',true)
          text(ctx,this.node.name,1171,49,19,white,'right')
          const sub=this.node.kind==='boss'?'击败机械站长':
            b.enemies.length?`剩余 ${b.enemies.length} 名敌人`:'已肃清 · 走发光门探索'
          text(ctx,sub,1171,79,14,b.enemies.length?'#b8d2e8':'#64ffc0','right')
        }else{
          text(ctx,no,985,51,26,rift?red:yellow,'left',true)
          text(ctx,name,1169,49,20,white,'right')
          text(ctx,this.room==='core'?'击败机械站长':`第 ${b.wave} / ${b.waves} 波　·　剩余 ${b.enemies.length}`,1169,79,15,'#b8d2e8','right')
        }
      }
      const boss=b.enemies.find(e=>e.kind==='boss')
      if(boss){
        const rawBossName=boss.bossName||'机械站长  /  零点'
        const bossTitle=typeof Story!=='undefined'?Story.text(rawBossName,!!this.db.useAliasNames):rawBossName
        const phLabel=boss.broken>0?'已破韧 · 可处决':boss.invuln?'护盾开启':boss.phase===3?'终极过载 III':boss.phase===2?'过载  II':'阶段  I'
        poly(ctx,[415,24,865,24,865,80,851,94,429,94,415,80],shade)
        text(ctx,bossTitle,435,45,17)
        text(ctx,phLabel,844,45,16,boss.broken>0?yellow:'#ff8296','right')
        bar(ctx,436,64,408,10,boss.hp/boss.maxHp,red,boss.bossKind==='smasher'?3:2)
        if(boss.poiseMax>0){
          const pr=boss.broken>0?0:clamp(boss.poise/boss.poiseMax)
          rect(ctx,436,80,408,4,'#182130')
          rect(ctx,436,80,408*pr,4,'#f0c446')
        }
      }
      if(b.combo>=2){
        ctx.save()
        ctx.shadowColor='#040916';ctx.shadowBlur=5;ctx.shadowOffsetY=3
        text(ctx,`${b.combo}`,61,188,54,yellow,'center',true)
        text(ctx,'连击',108,193,18)
        bar(ctx,33,219,118,4,Math.max(0,b.comboLife/2.5),yellow)
        ctx.restore()
      }
      if(this.room!=='core'&&!this.comboRewarded&&b.bestCombo>=12){
        this.comboRewarded=true
        if(!boss)this.message('支线完成','12 连击达成，解锁一次重抽',1.65,cyan)
      }
      }
      this.commandStrip(ctx,h,false,b)
      }
      if(this.nearPrompt){
        const w=this.nearPrompt.length*15+44
        rect(ctx,640-w/2,568,w,34,'#090a0ef2')
        rect(ctx,640-w/2,568,3,34,yellow)
        text(ctx,this.nearPrompt,640+2,585,15,white,'center')
      }
      if(b.width>1280&&b.enemies.length){
        const leftCount=b.enemies.filter(e=>e.x<this.camX+24).length
        const rightCount=b.enemies.filter(e=>e.x>this.camX+1256).length
        if(leftCount){
          rect(ctx,16,336,78,30,'#2a0b14e6');rect(ctx,16,336,3,30,red)
          text(ctx,`◀ 敌 ×${leftCount}`,56,351,14,'#ff8ea0','center')
        }
        if(rightCount){
          rect(ctx,1186,336,78,30,'#2a0b14e6');rect(ctx,1261,336,3,30,red)
          text(ctx,`敌 ×${rightCount} ▶`,1224,351,14,'#ff8ea0','center')
        }
      }
      const left=this.deadline-t
      if(left>0){
        ctx.save()
        ctx.globalAlpha=Math.min(1,left*3)
        ctx.translate(640,167)
        const fade=ctx.createLinearGradient(-315,0,315,0)
        fade.addColorStop(0,'#06112200');fade.addColorStop(.22,'#020d1aec');fade.addColorStop(.78,'#020d1aec');fade.addColorStop(1,'#06112200')
        rect(ctx,-315,-40,630,this.sub?88:73,fade)
        text(ctx,this.tip,0,this.sub?-11:0,30,this.tipColor,'center')
        if(this.sub)text(ctx,this.sub,0,22,16,white,'center')
        ctx.restore()
      }
    }

    teamHud(ctx,b){
      const crew=this.roster||[]
      const best=Math.max(...crew.map(i=>i.score))
      for(const p of b.players){
        const left=p.id==='p1'
        const x=left?22:888,h=p.hero
        const c=memberColor(p.id)
        const stats=crew.find(r=>r.id===p.id)||{}
        rect(ctx,x,20,315,98,shade)
        rect(ctx,x,20,4,98,c)
        portrait(ctx,h,x+11,28,62)
        text(ctx,keyName(p.id)+'  '+[...p.name].slice(0,5).join(''),x+83,41,16,c)
        text(ctx,(best>0&&stats.score===best?'★ ':'')+(stats.score||0)+' 分',x+303,41,17,white,'right')
        const hpMax=h.maxHp||100
        bar(ctx,x+83,61,159,12,h.hp/hpMax,h.hp/hpMax<.3?red:c,10)
        if(h.shield)bar(ctx,x+83,78,159,4,Math.min(1,h.shield/60),cyan)
        text(ctx,h.hp||'倒地',x+303,68,16,h.hp?white:red,'right')
        text(ctx,skillName(h)+'  '+(h.skillCd?h.skillCd.toFixed(1)+'s':'就绪'),x+12,101,14,white)
        text(ctx,'连击 '+p.combo+'　击破 '+stats.kills,x+302,101,14,c,'right')
        const items=(stats.chips||[]).map(id=>Battle.chips.find(k=>k.id===id))
        if(items.length){
          rect(ctx,x,122,315,24,'#020e19da')
          const chipList=items.map(i=>i.name).join(' · ')
          text(ctx,chipList,x+9,134,chipList.length>28?11:12,c)
        }
        if(this.run.couch||this.run.id===p.id)this.commandStrip(ctx,h,this.run.couch)
        if(h.dashCd)bar(ctx,x,115,315,3,1-h.dashCd/h.dashMax,c)
      }
      const boss=b.enemies.find(a=>a.kind==='boss')
      rect(ctx,404,22,450,68,shade)
      text(ctx,boss?'机械站长 · 零点　/　'+(boss.phase===2?'过载 II':'阶段 I'):stages[this.room][1],629,44,20,white,'center')
      if(boss)bar(ctx,424,65,410,11,boss.hp/boss.maxHp,red,2)
      else text(ctx,'第 '+b.wave+' / '+b.waves+' 波　·　剩余 '+b.enemies.length,629,70,15,'#bad4e5','center')
      if(this.bounty&&crew.length===2){
        const {name,values:{p1,p2}}=this.bounty
        rect(ctx,404,93,450,29,shade)
        text(ctx,(p1>p2?'★ ':'')+'1P  '+p1,421,108,16,yellow)
        text(ctx,'悬赏  ·  '+name+'  +120 分',629,108,15,white,'center')
        text(ctx,'2P  '+p2+(p2>p1?' ★':''),837,108,16,cyan,'right')
      }
    }
    render(b,dt){
      const ctx=this.ctx
      this.time+=dt
      this.worldWidth=b.width||1280
      const maxCam=Math.max(0,this.worldWidth-1280)
      const targetCam=Math.max(0,Math.min(maxCam,(b.hero?.x||640)-640))
      if(!this.camInit){this.camX=targetCam;this.camInit=true}
      else this.camX+=(targetCam-this.camX)*Math.min(1,dt*8.5)
      this.shake=Math.max(0,this.shake-dt*44)
      this.shakeX=(this.shakeX||0)*Math.exp(-26*dt)
      this.shakeY=(this.shakeY||0)*Math.exp(-26*dt)
      this.red=Math.max(0,this.red-dt)
      this.fx=this.fx.filter(e=>(e.t+=dt)<e.life)
      ctx.save()
      if(this.db.shake&&(this.shake>0||Math.abs(this.shakeX)>.3||Math.abs(this.shakeY)>.3)){
        ctx.translate(
          Math.round(this.shakeX+rnd(-1,1)*this.shake*.65),
          Math.round(this.shakeY+rnd(-1,1)*this.shake*.65)
        )
      }
      ctx.translate(-Math.round(this.camX),0)
      this.background(ctx,b)
      this.drawExits(ctx,b)
      this.drawProp(ctx)
      this.drawWorldObjects(ctx,b)
      this.drawRogueliteProps(ctx,b)
      const actors=[...b.enemies,...b.players.map(p=>p.hero)].sort((a,c)=>a.y-c.y)
      for(const a of actors){
        const width=a.kind==='boss'?91:a.kind==='hound'?54:38
        ellipse(ctx,a.x,a.y,width,width*.24,'#02041494')
        if(a.kind==='hero')ellipse(ctx,a.x,a.y,width,10,memberColor(a.id)+'aa',1.6)
      }
      for(const z of b.zones)zone(ctx,z)
      for(const f of (b.fields||[])){
        ctx.save();ctx.translate(f.x,f.y)
        if(f.type==='healField'){
          const pulse=.85+.15*Math.sin(this.time*6)
          ellipse(ctx,0,0,f.rx,f.ry,'#38ffb320')
          ellipse(ctx,0,0,f.rx*pulse,f.ry*pulse,'#64ffc0aa',2)
          rect(ctx,-12,-3,24,6,'#64ffc0cc');rect(ctx,-3,-12,6,24,'#64ffc0cc')
        }else if(f.type==='mine'){
          const armed=!(f.arm>0)
          ellipse(ctx,0,0,f.rx,f.ry,armed?'#ffca4b18':'#8899aa12')
          ellipse(ctx,0,0,f.rx,f.ry,armed?'#ffca4b88':'#8899aa66',1.5)
          ellipse(ctx,0,0,14,7,'#111520')
          ellipse(ctx,0,-2,7,4,armed&&Math.sin(this.time*16)>0?'#ff5368':'#ffca4b')
        }else if(f.type==='fireZone'||f.type==='enemyFire'){
          const p=.85+.15*Math.sin(this.time*10)
          ellipse(ctx,0,0,f.rx,f.ry,f.type==='enemyFire'?'#ff2c4828':'#ff6a2b2e')
          ellipse(ctx,0,0,f.rx*p,f.ry*p,f.type==='enemyFire'?'#ff3b5caa':'#ff9a2eaa',2)
        }else if(f.type==='poisonZone'||f.type==='virusAura'){
          const p=.88+.12*Math.sin(this.time*7)
          ellipse(ctx,0,0,f.rx,f.ry,'#9bff3b1c')
          ellipse(ctx,0,0,f.rx*p,f.ry*p,'#9bff3baa',1.8)
        }else if(f.type==='iceZone'){
          ellipse(ctx,0,0,f.rx,f.ry,'#7fe7ff24')
          ellipse(ctx,0,0,f.rx,f.ry,'#7fe7ffbb',2)
        }else if(f.type==='teslaCoil'){
          const p=.82+.18*Math.sin(this.time*12)
          ellipse(ctx,0,0,f.rx,f.ry,'#ffe23b16')
          ellipse(ctx,0,0,f.rx*p,f.ry*p,'#ffe23b88',1.6)
          rect(ctx,-5,-42,10,42,'#2a3242');ellipse(ctx,0,-46,10,10,'#ffe23b')
        }else if(f.type==='clone'){
          ellipse(ctx,0,0,28,8,'#8a5cff66')
          ctx.globalAlpha=.55
          drawActor(ctx,{kind:'hero',role:'ninja',weapon:'katana',dir:1,moving:false,attack:.4,windup:0,hurt:0},this.time)
        }
        ctx.restore()
      }
      for(const a of b.enemies)beam(ctx,a)
      for(const a of b.turrets)cannon(ctx,a)
      for(const a of actors)drawUnit(ctx,a,b.time,this.run.team,this.touch)
      for(const p of b.projectiles)projectile(ctx,p)
      this.drawFX(ctx)
      ctx.restore()
      if(this.red>0){
        const g=ctx.createRadialGradient(640,360,180,640,360,712)
        g.addColorStop(0,'#ff002000');g.addColorStop(1,`rgba(255,0,25,${this.red*1.8})`)
        rect(ctx,0,0,1280,720,g)
      }
      if(this.flashT>0){
        this.flashT=Math.max(0,this.flashT-dt)
        ctx.save();ctx.globalAlpha=this.flashT*.65
        rect(ctx,0,0,1280,720,this.flashCol||'#ff3b5c')
        ctx.restore()
      }
      this.hud(ctx,b)
    }
  }
  window.Arena=Arena
})();
