(()=>{
  'use strict'
  const $=selector=>document.querySelector(selector)
  const {find,face,preset}=Loadout
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
  const stations=[
    ['camp:work','武器工坊','sword',9.5,13,'#89c2c9'],
    ['camp:bar','调酒台','cup',36.2,27.5,'#f0c446'],
    ['camp:arcade','训练街机','pad',56.2,23.5,'#e6394c'],
    ['duo','双人组队','duo',74.5,14,'#89c2c9'],
    ['camp:board','委托终端','flag',92.8,14.5,'#f0c446']
  ]
  const drinks={
    soda:{name:'蓝冰苏打',color:'#46edf7',cost:0,desc:'额外获得 1 次芯片重抽。'},
    sunrise:{name:'日出电台',color:'#ff9165',cost:18,desc:'多带一枚随机稀有芯片进站。'},
    nebula:{name:'星云特调',color:'#ed83ff',cost:35,desc:'额外装载一枚史诗芯片，有 25% 概率升为传说。'}
  }
  const rumors=[
    '“末班车？上次打烊时，有人把 47 杯酒钱都结了。签单的是个小姑娘。”',
    '“以前这儿是七号站的候车室。听见那声报站了吗？三年前我就把喇叭拆了。”',
    '“机械犬快扑到脸上时再闪。看到原地那个自己了吧？别回头，它会替你补上一刀。”',
    '“维修间的灯是用人脑点亮的。那姑娘说，要是有天灯灭了，记得替她开窗。”',
    '“我在货运轨道藏了两箱芯片。别只顾着捡，铁卫就在上面巡逻。”'
  ]
  const contracts={
    story:{name:'末班车',category:'01　/　标准委托',icon:'signal',color:'#53ebff',desc:'自选装备，查清七号站 47 名失踪乘客的下落。'},
    fury:{name:'背水一战',category:'02　/　高危委托',icon:'flame',color:'#ff7669',desc:'50 生命进站，携带「血色狂怒」。生命不高于 50 时伤害翻倍，结算信用点翻倍。'},
    wild:{name:'盲盒速递',category:'03　/　随机委托',icon:'dice',color:'#e899ff',desc:'保留职业，出发时随机武器和技能。多送一枚史诗芯片，有 10% 概率升为传说。'},
    rift:{name:'断层',category:'04　/　噩梦委托',icon:'skull',color:'#ff3f5e',desc:'敌人伤害剧增、普攻无僵直、仅限 3 瓶修复剂（Q），首领门前设检查点。通关信用点 ×2.5。推荐先通关一次标准委托。'}
  }
  const glass=(kind,color)=>{
    const cup=kind==='soda'?'M20 19H58L54 69H24Z':kind==='sunrise'?'M14 32H64L59 69H19Z':'M8 16H70L39 48ZM39 48V69M23 69H55'
    const fluid=kind==='soda'?'M24 33H54L51 65H27Z':kind==='sunrise'?'M19 42H59L56 65H22Z':'M24 28H54L39 43Z'
    return `<svg viewBox="0 0 80 80" class="glass" style="color:${color}" aria-hidden="true">
      <path d="${cup}" stroke="currentColor" stroke-width="3" fill="none"/>
      <path d="${fluid}" fill="currentColor" opacity=".85"/>
      <path d="M31 44l7-34 13-5" stroke="#fff" stroke-width="2.4" fill="none"/>
      <circle cx="58" cy="${kind==='soda'?19:kind==='sunrise'?33:16}" r="9" fill="#0d1e32" stroke="#ffdb5f" stroke-width="3"/>
      <path d="M26 24h5v4h-5zM42 50h5v5h-5zM39 37h3v3h-3z" fill="white"/>
    </svg>`
  }
  class Camp {
    constructor(ui){
      Object.assign(this,ui)
      this.x=605; this.y=557; this.dir=1; this.target=null
      this.hint=0
      this.near=-1
      this.db.loadout??=preset('ronin')
      this.db.credits??=40
      this.db.arcadePaid??=0
      this.db.mastered??=[]
      this.db.riftWins??=0
      this.db.riftFastest??=0
      this.db.riftLeastDeaths??=null
      this.sparks=Array.from({length:34},()=>[Math.random(),Math.random(),Math.random()])
    }
    get build(){return this.db.loadout}
    get drink(){return drinks[this.db.drink]}
    home(){
      const {role,weapon,skill}=this.build
      const who=find('role',role)
      const saved=this.db.save
      const mission=saved?'继续行动':'开始冒险'
      this.target=null
      this.near=-1
      const markers=stations.map(([action,name,,x,y,color],i)=>
        `<button class="spot" data-action="${action}" style="--x:${x}%;--y:${y}%;--tone:${color}" title="${i+1} · ${name}" aria-label="${name}">
          <span><em>0${i+1}</em>${name}</span><i></i></button>`).join('')
      this.show('home',`<div class="home camp">
        <div class="taproom">
          <canvas width="1280" height="720" aria-label="余烬酒吧，可点击地面移动" id="walker"></canvas>
          <nav class="menu" aria-label="酒吧设施">${markers}</nav>
        </div>
        <header class="camp-head">
          <button class="brand-back" data-action="title" title="返回标题封面">
            <img src="assets/logotype.svg" alt="霓虹断层" draggable="false">
          </button>
          <div class="camp-loc"><small>EMBER // 07</small><h1>余烬酒吧</h1></div>
        </header>
        <div class="camp-actions"><button data-action="rpg:timeline" title="故事时间轴"><span>剧情</span></button>
          <button data-action="rpg:world:ember_plaza" title="自由探索大地图"><span>大地图</span></button>
          <button data-action="rpg:bag:loadout" title="永久背包与装备"><span>背包</span></button>
          <button data-action="rpg:shop:workshop" title="六家城区商店"><span>商店</span></button>
          <button data-action="camp:bar" class="wallet" title="酒吧信用点"><small>信用点</small><b>${this.db.credits}</b></button>
          <button data-action="archive" title="行动档案" aria-label="行动档案"><span>档案</span></button>
          <button data-action="guide" title="操作指南" aria-label="操作指南"><span>招式</span></button>
        </div>
        <footer class="camp-foot">
          <button class="hero-card" data-action="camp:work" title="更改配装" style="--tone:${who.color}">
            ${face(role)}
            <div><strong>${who.alias}</strong><b>${who.name}</b>${this.db.riftWins?`<em class="rift-title">${icon('skull')}断层行者</em>`:''}<small>${find('weapon',weapon).name}　/　${find('skill',skill).name}</small></div>
            <span class="card-cue">配装 →</span>
          </button>
          <div class="prompt">
            ${this.touch?'<span>轻触地面移动</span>':'<span><kbd>WASD</kbd> 移动</span>'}
            <button id="nearby" data-action="camp:near"></button>
          </div>
          <div class="departure">
            ${this.drink?`<span class="drink-ready"><i style="background:${this.drink.color}"></i>已备好 · ${this.drink.name}</span>`:''}
            <button class="leave-camp" data-action="start">
            <div><small>${saved?'AUTO SAVE　/　'+(saved.map?.rooms?.[saved.map.current]?.name||this.rooms[saved.room]):'CH.01　/　末班车'}</small>${mission}</div><span class="dep-arrow" aria-hidden="true">→</span></button>
          </div>
        </footer>
      </div>`)
      this.canvas=$('#walker')
      this.ctx=this.canvas.getContext('2d')
      this.markers=[...document.querySelectorAll('.spot')]
      this.canvas.onpointerdown=e=>{
        const rect=this.canvas.getBoundingClientRect()
        const x=(e.clientX-rect.left)*1280/rect.width, y=(e.clientY-rect.top)*720/rect.height
        const spot=stations.findIndex(s=>Math.abs(s[3]*12.8-x)<106)
        if(y<405&&spot>=0){this.act(stations[spot][0]);return}
        this.target={x:clamp(x,55,1225),y:clamp(y,452,600)}
      }
      this.draw(0,0,0,performance.now()/1000)
    }
    draw(dx,dy,dt,t){
      const c=this.ctx
      if(dx||dy)this.target=null
      if(this.target){
        dx=this.target.x-this.x;dy=this.target.y-this.y
        if(Math.hypot(dx,dy)<=Math.max(2,350*dt)){
          this.x=this.target.x;this.y=this.target.y;this.target=null;dx=dy=0
        }
      }
      const scale=350*dt/Math.max(1,Math.hypot(dx,dy))
      this.x=clamp(this.x+dx*scale,55,1225)
      this.y=clamp(this.y+dy*scale,452,600)
      if(dx)this.dir=Math.sign(dx)
      const distance=stations.map(s=>Math.abs(s[3]*12.8-this.x))
      const near=distance.indexOf(Math.min(...distance))
      if(near!==this.near){
        this.near=near
        this.markers.forEach((el,i)=>el.classList.toggle('near',i===near))
        $('#nearby').innerHTML=(this.touch?'':'<kbd>E</kbd> ')+stations[near][1]
      }
      c.clearRect(0,0,1280,720)
      if(this.motion){
        for(const [x,y,z] of this.sparks){
          const p=(y+t*(.08+.1*z))%1
          c.fillStyle=`rgba(255,178,80,${Math.sin(p*Math.PI)*.8})`
          c.fillRect(210+x*457+Math.sin(t+z*5)*11,356-p*338,1+z*2,1+z*2)
        }
        if(this.db.rain){
          c.save()
          c.beginPath();c.rect(785,105,296,139);c.clip()
          c.strokeStyle='#bce6ff55'
          c.beginPath()
          for(const [x,y,z] of this.sparks){
            const p=(y+t*(1+z))%1
            c.moveTo(786+x*290-p*12,92+p*170)
            c.lineTo(784+x*290-p*12,101+p*170)
          }
          c.stroke();c.restore()
        }
      }
      if(this.target){
        c.strokeStyle='#ffe641ad';c.lineWidth=2
        c.beginPath();c.ellipse(this.target.x,this.target.y,18,6,0,0,Math.PI*2);c.stroke()
      }
      const {role,weapon}=this.build
      const person={kind:'hero',role,weapon,dir:this.dir,moving:!!(dx||dy),attack:0,windup:0,hurt:0,relaxed:true}
      const size=1.48+(this.y-452)*.001
      c.save()
      c.translate(Math.round(this.x),Math.round(this.y))
      c.fillStyle='#01071ad4';c.beginPath();c.ellipse(0,3,62,12,0,0,Math.PI*2);c.fill()
      c.save();c.globalAlpha=.14;c.scale(size,-.55);drawActor(c,person,t);c.restore()
      c.strokeStyle='#fff29dcc';c.lineWidth=1.6
      c.beginPath();c.ellipse(0,3,57,11,0,0,Math.PI*2);c.stroke()
      c.scale(size,size)
      drawActor(c,person,t)
      c.translate(0,-121+(this.motion?Math.sin(t*4)*2:0))
      c.beginPath();c.moveTo(-7,0);c.lineTo(7,0);c.lineTo(0,7);c.closePath()
      c.lineWidth=3;c.strokeStyle='#141521';c.stroke();c.fillStyle='#ffed39';c.fill()
      c.restore()
    }
    openStation(i){this.act(stations[i][0])}
    work(){
      this.editor(this.build,{title:'余烬酒吧　/　武器工坊',cancel:this.goHome,accept:build=>{
        this.db.loadout=build
        this.persist()
        this.goHome()
        this.notice(find('weapon',build.weapon).name+'　·　'+Battle.moves[build.weapon].name+' 已装备')
      }})
    }
    bar(){
      const {credits,drink}=this.db
      this.panel('bar','EMBER　/　调酒台','老岑的特调',`
        <div class="barkeep"><div><b>调酒师　老岑</b><p>${rumors[this.hint]}</p></div></div>
        <div class="line"><h3>下一次单人冒险</h3><b class="cyan">${credits} 信用点</b></div>
        <div class="grid drink-list">${Object.entries(drinks).map(([id,d])=>`<button data-nav data-action="camp:buy:${id}" class="option" ${drink||credits<d.cost?'disabled':''}>
          ${glass(id,d.color)}<strong>${d.name}</strong><b style="color:${d.color}">${drink===id?'已备好':d.cost?d.cost+' 信用点':'本店招待'}</b><span>${d.desc}</span></button>`).join('')}</div>
        <p class="mini">${this.drink?`「${this.drink.name}」将在下次新接单人委托时生效。`:'点一杯直接备好，下次新开单人冒险时消耗。已接委托和双人行动不受影响。'}</p>
        <div class="footer">${this.btn('camp:talk','打听消息','signal')}${this.btn('home','回到酒吧','back')}</div>`)
    }
    buy(id){
      const d=drinks[id]
      if(!d||this.drink||this.db.credits<d.cost)return
      this.db.credits-=d.cost
      this.db.drink=id
      this.persist()
      this.bar()
      this.notice(d.name+'已备好')
    }
    certify(trained){
      const id=this.build.weapon
      if(this.db.mastered.includes(id)||!['finisher','parry','air','slam'].every(key=>trained.has(key)))return
      this.db.mastered.push(id)
      this.db.credits+=12
      this.persist()
      this.notice(find('weapon',id).name+' 训练完成　·　信用点 +12')
    }
    arcade(){
      const move=Battle.moves[this.build.weapon]
      this.panel('arcade','ARCADE　/　07','训练街机',`
        <div class="practice-info"><b>${find('weapon',this.build.weapon).name}　/　${move.name}</b>
        <p>三连末击自动释放武器终结技。${move.desc}</p></div>
        <div class="grid pair">
          <button data-nav class="option destination" data-action="camp:train"><img src="assets/lab.jpg" alt=""><strong>自由试招 ${icon('go')}</strong><span>左侧连段靶练习连招，右侧弹反靶定时出招练习弹反。</span></button>
          <button data-nav class="option destination" data-action="camp:play"><img src="assets/rail.jpg" alt=""><strong>节拍校准 ${icon('go')}</strong><span>在光标经过靶心时按下按键，三轮最高赢得 18 信用点。</span></button>
        </div>
        <div class="footer"><small>${this.db.mastered.includes(this.build.weapon)?'本武器已完成训练':'完成四项招式练习可得 12 信用点，每种武器限一次'}　·　${this.db.mastered.length} / 8</small>${this.btn('camp:work','更改配装','sword')}</div>`)
    }
    play(){
      this.round=0;this.payout=0;this.hits=[]
      this.panel('calibrate','ARCADE　/　节拍校准','截停光标',`
        <p class="story">三次机会。光标经过青色区按下锁定，命中得 3 点，黄色靶心得 6 点。</p>
        <div class="timing"><div id="goal"></div><div id="needle"></div></div>
        <div class="line"><h3 id="attempt">第 1 / 3 轮</h3><span id="hit-log" class="cyan"></span></div>
        <div class="footer"><small>每次单人冒险之间最多赚 18 点，本次还可赚 ${18-this.db.arcadePaid} 点</small>
        ${this.btn('camp:stop',this.touch?'锁定':'锁定　Space','target','primary')}</div>`)
      this.nextMark()
    }
    nextMark(){
      this.goal=.25+Math.random()*.5
      $('#goal').style.left=(100*this.goal)+'%'
      this.startTime=performance.now()
      this.update(this.startTime)
    }
    update(now){
      const a=(now-this.startTime)/(1100-this.round*200)
      this.marker=1-Math.abs(1-a%2)
      $('#needle').style.left=this.marker*100+'%'
    }
    stop(){
      if(this.round>=3||this.getPage()!=='calibrate')return
      const miss=Math.abs(this.marker-this.goal)
      const cash=miss<=.045?6:miss<=.135?3:0
      this.payout+=cash
      this.hits.push(cash===6?'靶心':cash?'命中':'错过')
      $('#hit-log').textContent=this.hits.join('　/　')
      if(++this.round===3){
        const paid=Math.min(18-this.db.arcadePaid,this.payout)
        this.db.arcadePaid+=paid;this.db.credits+=paid;this.persist()
        $('#attempt').textContent=`本轮 ${this.payout} 分　·　到账 ${paid} 信用点`
        const next=$('[data-action="camp:stop"]')
        next.dataset.action='camp:play'
        next.textContent='再来一局'
      }else{
        $('#attempt').textContent=`第 ${this.round+1} / 3 轮`
        this.nextMark()
      }
    }
    board(){
      const saved=this.db.save
      this.panel('contracts','七号站　/　CHAPTER 01','选择冒险',`
        <div class="brief"><p class="lead">末班车　/　23:57</p>
        <p class="story">七号站将在午夜断电。进记忆库，取回失踪乘客的证词。</p></div>
        ${saved?`<p class="tip">上次行动停在「${this.rooms[saved.room]}」。完成或在暂停菜单放弃这次行动后，可以接新委托。</p>`:
        `<div class="grid contracts-list">${Object.entries(contracts).map(([id,q])=>`<button data-nav data-action="contract:${id}" class="option">
        <span class="index" style="color:${q.color}">${q.category}</span><i style="color:${q.color}">${icon(q.icon)}</i>
        <strong>${q.name}${icon('go')}</strong><span>${q.desc}</span></button>`).join('')}</div>`}
        <div class="footer">${saved?this.btn('start','继续行动','play','primary'):`<small>${this.drink?'已备好　'+this.drink.name:'可在调酒台领取一杯免费苏打'}</small>`}
        ${this.btn('duo','双人行动','duo')}</div>`)
    }
    supply(run,id){
      const quest=contracts[id]||contracts.story
      run.contract=contracts[id]?id:'story'
      run.difficulty=quest===contracts.rift?'rift':'normal'
      run.taken={}
      const sampleTier=tier=>{
        const pool=Battle.chips.filter(c=>c.tier===tier&&!run.chips.includes(c.id))
        if(pool.length)run.chips.push(pool[Math.floor(Math.random()*pool.length)].id)
      }
      if(quest===contracts.fury){
        if(!run.chips.includes('fury'))run.chips.push('fury')
        else sampleTier('epic')
        run.hp=50
      }
      if(quest===contracts.wild){
        const roleSkills=Battle.roleSkills(run.role)
        run.weapon=Battle.weapons[Math.floor(Math.random()*Battle.weapons.length)].id
        run.skill=roleSkills[Math.floor(Math.random()*roleSkills.length)].id
        sampleTier(Math.random()<.1?'legend':'epic')
      }
      if(quest===contracts.rift){
        run.flasks=Battle.rift.flask.start
        run.maxFlasks=Battle.rift.flask.max
        run.revived=false
        run.deaths=0
      }
      if(this.drink){
        run.drink=this.db.drink
        if(run.drink==='soda')run.roll++
        else sampleTier(run.drink==='sunrise'?'rare':Math.random()<.25?'legend':'epic')
        this.db.drink=null
      }
      this.db.arcadePaid=0
    }
    reward(run,win){
      const base=run.kills*2+(win?12:0)
      const mult=run.contract==='fury'?2:(run.contract==='rift'&&win)?Battle.rift.creditScale:1
      const payout=Math.round(base*mult)
      this.db.credits+=payout
      return payout
    }
    handle(action,arg){
      switch(action){
        case 'near':return this.openStation(this.near)
        case 'work':return this.work()
        case 'bar':return this.bar()
        case 'talk':this.hint=(this.hint+1)%rumors.length;return this.bar()
        case 'buy':return this.buy(arg)
        case 'arcade':return this.arcade()
        case 'play':return this.play()
        case 'stop':return this.stop()
        case 'train':return this.train()
        case 'board':return this.board()
      }
    }
  }
  Object.assign(Camp,{drinks,contracts})
  globalThis.Camp=Camp
})();
