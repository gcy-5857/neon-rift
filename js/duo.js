(()=>{
  'use strict'
  const {preset,clean,find,face,tag,cards,badges,sets}=Loadout
  const $=s=>document.querySelector(s)
  const bindings={
    p1:['KeyA','KeyD','KeyW','KeyS','KeyF','KeyG','KeyH','KeyR','KeyT'],
    p2:['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK','KeyL','KeyU','KeyI']
  }
  const seat=id=>id==='p1'?'1P':'2P'
  const overNet=/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname)
  const fortune=p=>Loot.fortunes[p.fortune]||Loot.fortunes.base
  function campLoadout(saved){
    // Only carry the three public loadout choices. Drinks, chips and other
    // solo bonuses must never enter a shared run.
    const base=preset(saved?.role||'ronin')
    const role=find('role',base.role)
    const skill=role.skills.includes(saved?.skill)?saved.skill:role.skill
    return {role:base.role,weapon:find('weapon',saved?.weapon||base.weapon).id,skill}
  }
  const points='伤害 + 击破 ×40 + 完美闪避 ×70 + 治疗 ×2 + 最高连击 ×6 + 悬赏胜场 ×120。'
  const squadBrief='一起击败机械站长，找回末班车的记忆匣。倒地后，队友清场即可复活。清场拿第一，额外重抽一次。'
  class Duo{
    constructor(ui){
      Object.assign(this,ui)
      this.held=new Set()
      this.tap=new Set()
      this.name=ui.db.nickname||''
      this.local=false
      this.state=null
      this.room=null
      this.ws=null
      this.id='p1'
      this.timer=0
    }
    handles(id){return ['hall','lobby','coop','match-menu','match-choices','match-result'].includes(id)}
    clearKeys(){this.held.clear();this.tap.clear()}
    dispose(){
      this.clearKeys()
      const ws=this.ws
      this.ws=null
      if(ws){
        if(ws.readyState===1)ws.send(JSON.stringify({type:'leave'}))
        ws.close()
      }
      clearTimeout(this.connectionTimer)
      this.state=this.room=this.arena=this.frame=null
      this.local=this.connecting=false
      this.id='p1'
      if(location.search&&overNet)history.replaceState(null,'',location.pathname)
    }
    back(){
      const page=this.getPage()
      if(page==='hall'||page==='lobby'||page==='match-result'){
        this.dispose()
        this.home()
      }else if(page==='coop'){
        this.clearKeys()
        this.menu()
      }else if(page==='match-menu')this.show('coop')
    }
    blur(){
      this.clearKeys()
      if(this.local)this.menu()
      else this.networkInput({})
    }
    localKey(e){
      if(!Object.values(bindings).some(keys=>keys.includes(e.code)))return false
      e.preventDefault()
      if(!e.repeat&&!this.held.has(e.code)){this.held.add(e.code);this.tap.add(e.code)}
      return true
    }
    controls(id){
      const [left,right,up,down,hit,dodge,skill,heavy,jump]=bindings[id]
      return {type:'input',x:+this.held.has(right)-this.held.has(left),y:+this.held.has(down)-this.held.has(up),
        heavy:this.held.has(heavy)||this.tap.has(heavy),jump:this.tap.has(jump),
        attack:this.held.has(hit)||this.tap.has(hit),dash:this.tap.has(dodge),skill:this.tap.has(skill)}
    }
    networkInput(input){
      if(input.jump&&!this.jumpHeld)this.jumpId++
      if(input.heavy&&!this.charging)this.heavyId++
      this.jumpHeld=!!input.jump
      this.charging=!!input.heavy
      this.firing=!!input.attack
      this.timer=0
      this.send({type:'input',...input,room:this.state.room,seq:++this.seq,heavyId:this.heavyId,jumpId:this.jumpId})
    }
    send(data,id=this.id){
      if(this.room)this.room.receive(id,data)
      else if(this.ws?.readyState===1)this.ws.send(JSON.stringify(data))
    }
    hall(mode=this.touch?'create':'couch',code=this.code||''){
      this.mode=mode
      this.code=code.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6)
      const local=mode==='couch', join=mode==='join'
      const tabs=[['couch','同屏双人','pad'],['create','创建房间','signal'],['join','加入房间','link']]
      const how=local?'一副键盘，两名信使。进入准备室后，双方都可以单独选择职业、武器与技能。':
        '用两台设备打开同一个联机服务，输入同一房间码即可组队。'
      this.panel('hall','DUO　/　CHAPTER 01','双人行动',`
        <div class="tabs">${tabs.map(([id,label,ic])=>`<button data-nav data-action="team:mode:${id}" aria-pressed="${id===mode}">${icon(ic)}${label}</button>`).join('')}</div>
        <div class="team-banner"><h3>末班车</h3><p>${squadBrief}</p></div>
        <p class="story">${how}</p>
        ${local?`<div class="team-keys"><b>1P　WASD　/　F G H　R T</b><b>2P　方向键　/　J K L　U I</b><small>移动后依次为攻击、闪避、技能、蓄力重击和跳跃。松开重击键出招，Esc 暂停。</small></div>`:
          overNet?`<div class="entry"><label>你的代号<input id="nick" value="${clean(this.name)}" maxlength="12" placeholder="信使昵称（选填）" autocomplete="off"></label>
          ${join?`<label>房间码<input id="pass" maxlength="6" value="${this.code}" placeholder="6 位房间码" autocapitalize="characters" autocomplete="off"></label>`:''}</div>`:
          '<p class="tip">联机需要一台电脑作为主机。双击文件夹中的「启动双人联机.command」，或在项目目录运行 <code>node server.cjs</code>。加入者直接打开房主发来的邀请链接。</p>'}
        <div class="footer"><small>${local?'同屏模式需要实体键盘':'联机进度独立，不覆盖单人存档'}</small>
        ${!local&&!overNet?`<a class="btn primary" href="http://127.0.0.1:8787/?mode=${mode}">打开本机联机入口 ${icon('go')}</a>`:
          this.btn('team:open',local?'进入准备室':join?'加入房间':'创建房间','go','primary')}</div>`,true,!local&&!overNet?1:3)
    }
    open(){
      if(this.connecting)return
      const build=campLoadout(this.db.loadout)
      if(this.mode==='couch'){
        this.local=true
        this.room=new Room()
        this.room.join({name:'一号信使',...build},data=>this.handle(data))
        this.room.join({name:'二号信使',...preset('hacker')},data=>{
          if(data.type==='error')this.notice(data.message)
        })
        this.send({type:'ready',ready:true},'p2')
        return
      }
      if(!overNet)return
      this.name=$('#nick').value.trim()
      this.code=$('#pass')?.value.trim().toUpperCase()||''
      if(this.mode==='join'&&!/^[A-Z0-9]{6}$/.test(this.code)){
        this.notice('请输入 6 位房间码');$('#pass').focus();return
      }
      this.db.nickname=this.name;this.persist()
      const ws=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}/ws`)
      this.ws=ws
      this.connecting=true
      this.notice('正在连接房间…')
      this.connectionTimer=setTimeout(()=>{
        if(this.ws===ws&&this.connecting){this.dispose();this.notice('连接超时，请检查联机服务')}
      },8000)
      ws.onopen=()=>{
        if(ws===this.ws)this.send({type:this.mode,name:this.name,code:this.code,...build})
      }
      ws.onmessage=e=>{
        if(ws!==this.ws)return
        this.handle(JSON.parse(e.data))
      }
      ws.onclose=()=>{
        if(ws!==this.ws)return
        this.dispose()
        this.hall(this.mode)
        this.notice('连接已断开，请检查服务后重新进房')
      }
    }
    handle(packet){
      if(packet.type==='notice'){this.notice(packet.message);return}
      if(packet.type==='error'){
        if(this.connecting)this.dispose()
        this.notice(packet.message)
        return
      }
      if(packet.type==='joined'){
        this.id=packet.id;this.connecting=false
        clearTimeout(this.connectionTimer)
        return
      }
      if(packet.type==='frame'){
        this.frame=packet
        if(this.getPage()==='coop'&&!document.hidden){
          for(const event of packet.events)this.arena.event(event)
        }else if(this.getPage()==='match-menu'&&Math.floor(packet.time*4)!==this.menuStamp){
          this.menuStamp=Math.floor(packet.time*4)
          const board=$('.match-menu .score-board')
          if(board)board.outerHTML=this.scores()
        }
        return
      }
      if(packet.type!=='state')return
      const old=this.state
      this.state=packet
      if(packet.phase!=='lobby'){
        const owned=packet.players.filter(p=>this.local||p.id===this.id).flatMap(p=>p.chips)
        const count=this.db.seen.length
        owned.forEach(id=>this.addOnce(this.db.seen,id))
        if(count!==this.db.seen.length)this.persist()
      }
      if(packet.phase==='lobby'){
        const left=old?.players.some(p=>!packet.players.some(q=>q.id===p.id))
        if(this.getPage()!=='mission'||left)this.lobby()
        return
      }
      if(packet.phase==='battle'){
        if(old?.phase==='battle'&&packet.room===old.room)return
        this.clearKeys()
        this.frame=null
        this.timer=this.seq=this.heavyId=this.jumpId=0
        this.charging=this.jumpHeld=this.firing=false
        const me=this.me()
        this.arena=new Arena($('#field'),{...me,room:packet.room,team:true,couch:this.local},this.db,this.sfx,!this.local&&this.touch)
        this.arena.background(this.arena.ctx)
        this.show('coop')
        if(packet.room==='gate'){
          this.notice(this.local?packet.players.map(p=>seat(p.id)+' '+fortune(p).name).join('　/　'):
            fortune(me).name+'　·　'+me.chips.map(id=>find('chip',id).name).join(' + '))
        }
        return
      }
      if(packet.phase==='result'){
        if(old?.phase!=='result'){
          this.db.duos=(this.db.duos||0)+1
          this.db.bestScore=Math.max(this.db.bestScore||0,this.me().score)
          if(packet.ending!=='lost')this.addOnce(this.db.endings,packet.ending==='publish'?'air':'corp')
          this.persist()
        }
        this.results();return
      }
      this.decide()
    }
    me(){return this.state.players.find(p=>p.id===this.id)}
    person(p){
      const editable=this.local||p.id===this.id
      const host=this.state.host===p.id
      const role=find('role',p.role)
      const caption=this.local?(p.id==='p1'?'WASD　·　F G H R T':'方向键　·　J K L U I'):
        host?'房主':p.ready?'已准备':'未准备'
      return `<article class="squad-card" style="--tone:${role.color}">${face(p.role)}
        <div><small>${seat(p.id)}　${caption}</small>
        <h3>${clean(p.name)}${!this.local&&editable?' · 我':''}</h3>
        <b>${role.name}　/　${role.alias}</b>
        <p>${find('weapon',p.weapon).name} · ${find('skill',p.skill).name}</p>
        ${editable?this.btn('team:edit:'+p.id,'更改配装','gear'):''}</div></article>`
    }
    lobby(){
      const {code,players,host,invite}=this.state
      const canStart=players.length===2&&players[1].ready
      const owner=this.id===host
      const label=this.local?'开始双人行动':owner?'开始行动':this.me().ready?'取消准备':'准备就绪'
      this.panel('lobby',this.local?'LOCAL CO-OP　/　同屏':'ONLINE　/　房间码 '+code,'行动准备',`
        ${!this.local?`<div class="invite"><span>邀请链接</span><input id="invite" readonly aria-label="邀请链接" value="${clean(invite)}"><button data-action="team:copy">${icon('link')}复制</button></div>`:''}
        <div class="squad">${players.map(p=>this.person(p)).join('')}
          ${players.length<2?`<article class="empty-seat">${icon('duo')}等待队友加入<small>房间码　${clean(code)}</small></article>`:''}</div>
        <p class="tip">${points}<br>每关随机悬赏，清场时单独领先得 120 分。贡献第一可额外重抽一次。芯片各自掉落。</p>
        <div class="footer">${this.btn('team:exit','离开房间','back')}
        ${owner&&!canStart?`<small>${players.length===2?'等待队友准备':'把上方链接发给队友'}</small>`:this.btn('team:go',label,'play','primary')}</div>`,true,this.local?3:owner&&!canStart?0:2)
    }
    scores(){
      const {players,ranking}=this.state.phase==='battle'&&this.frame?this.frame:this.state
      return `<div class="score-board">${ranking.map((id,i)=>{
        const p=players.find(x=>x.id===id)
        return `<div class="score-line">${face(p.role)}<div><b>${i===0?'★ ':''}${seat(id)} ${clean(p.name)}</b>
          <small>伤害 ${p.damage}　击破 ${p.kills}　回声 ${p.echoes}　治疗 ${p.healing}　连击 ${p.bestCombo}</small></div>
          <div><strong>${p.score} 分</strong><small>王冠 ${p.crowns} · 悬赏 ${p.bounties}</small></div></div>`
      }).join('')}</div>`
    }
    menu(){
      if(this.getPage()==='match-menu')return
      if(!this.local)this.networkInput({})
      this.panel('match-menu',this.local?'LOCAL　/　暂停':'ONLINE　/　战斗仍在继续',this.local?'行动暂停':'实时战况',`
        ${this.scores()}
        ${this.state.players.filter(p=>this.local||p.id===this.id).map(p=>badges(p)+sets(p.chips)).join('')}
        <p class="tip">${this.local?'1P　WASD 和 F G H R T　　2P　方向键和 J K L U I':'U 蓄力重击，I 跳跃。联机战斗无法暂停。离开后队友可以继续，本局无法重新加入。'}</p>
        <div class="footer">${this.btn('team:resume','继续行动','play','primary')}${this.btn('team:quit','退出行动','close')}</div>`)
    }
    decide(){
      const state=this.state
      const {players,phase,leader,round,rounds}=state
      const loot=phase==='loot'
      const waiting=p=>loot?p.picked:p.vote
      const p=this.local?players.find(x=>!waiting(x)):this.me()
      if(!p)return
      this.turn=p.id
      const who=`${seat(p.id)}　${clean(p.name)}`
      const tag=loot?`补给 ${round} / ${rounds}`:phase==='route'?'路线投票':'结局投票'
      const champ=players.find(x=>x.id===leader)
      const {name,values,winner}=state.bounty
      const challenge=Object.keys(values).length===2?
        `<span class="bounty">${name}　${values.p1} ∶ ${values.p2}　${winner?seat(winner)+' +120 分':'平手'}</span>`:''
      const board=`<div class="mini-rank">${icon('trophy')}<b>${champ?'本关第一　'+clean(champ.name):'组队行动'}</b>
        <span>${players.map(x=>seat(x.id)+' '+x.score+' 分').join('　·　')}</span>${challenge}<time></time></div>`
      let body=''
      if(waiting(p)){
        body=`${this.scores()}<p class="tip">已确认，等待队友选择…</p>`
      }else if(loot){
        body=`<div class="line"><b class="cyan">生命 ${p.hp} / ${p.maxHp||Battle.maxHpFor(p.role)}</b><small>${fortune(p).name}　·　${leader===p.id?'本关领先，重抽 +1':'芯片独立掉落'}</small></div>
          ${cards(p,p.offer,'team:pick')}${badges(p)}${sets(p.chips)}
          <div class="footer"><small>超时默认装载第一枚</small>${p.roll?this.btn('team:reroll','重抽 × '+p.roll,'reload'):''}</div>`
      }else{
        const branch=phase==='route'
        const choices=branch?[['lab','紧急维修间','2 波敌人，修复 55 点，获得 1 枚芯片。'],['rail','货运轨道','3 波敌人，修复 20 点，获得 2 枚芯片。']]:
          [['publish','接通广播','向全城公开 47 名乘客的证词。'],['deliver','交还公司','用原件换取一张三年前的回执。']]
        body=`<p class="story">${branch?'“姐，如果你还能听见我，去找站长。” 请选择通往记忆库的路线。':'站长倒下后，妹妹的声音从记忆匣里传来。“他们把整车人的记忆接进了电网。帮我把名字念出来。”'}</p>
          <div class="grid pair">${choices.map(([id,name,desc])=>`<button data-nav class="option ${branch?'destination':'decision'}" data-action="team:vote:${id}">
          ${branch?`<img src="assets/${id}.jpg" alt="">`:icon(id==='publish'?'signal':'lock')}<strong>${name}${icon('go')}</strong><span>${desc}</span></button>`).join('')}</div>
          <small class="mini">每人一票，平票时听${this.local?' 1P':'房主'}的。超时未选视作弃权。</small>`
      }
      this.panel('match-choices',`${tag}　/　${this.rooms[state.room]}`,who+(waiting(p)?' 已确认':loot?' 选择芯片':' 请投票'),board+body,false)
      this.countdown()
    }
    countdown(){
      const time=$('.mini-rank time')
      if(time)time.textContent=Math.max(0,Math.ceil((this.state.deadline-Date.now())/1000))+' s'
    }
    results(){
      const {ending,host,time}=this.state
      const story=ending==='lost'?['信号中断','两名信使均已倒地。换一组配装，再试一次。']:this.endings[ending==='publish'?'air':'corp']
      this.panel('match-result',`双人结算　/　${this.clock(time)}`,story[0],`
        <p class="story">${story[1]}</p>${this.scores()}
        <small>${points}</small>
        <div class="footer">${host===this.id?this.btn('team:again','再来一局','reload','primary'):'<small>等待房主发起下一局</small>'}
        ${this.btn('team:exit','退出房间','back')}</div>`,false)
    }
    action(name,val){
      if(name==='mode'){
        this.name=$('#nick')?.value??this.name
        this.code=$('#pass')?.value??this.code
        if(this.connecting)this.dispose()
        this.hall(val)
      }else if(name==='open')this.open()
      else if(name==='copy'){
        const input=$('#invite')
        input.select()
        if(navigator.clipboard?.writeText)navigator.clipboard.writeText(input.value).then(()=>this.notice('邀请链接已复制'),()=>this.notice('已选中链接，请手动复制'))
        else this.notice(document.execCommand('copy')?'邀请链接已复制':'已选中链接，请手动复制')
      }else if(name==='edit'){
        const p=this.state.players.find(p=>p.id===val)
        if(!p||(!this.local&&p.id!==this.id))return
        if(!this.local&&p.ready)this.send({type:'ready',ready:false})
        this.editor(p,{title:`${seat(val)}　/　${clean(p.name)}`,cancel:()=>this.lobby(),accept:build=>{
          if(this.state?.phase!=='lobby')return
          this.lobby()
          this.send({type:'config',...build},val)
          if(this.local)this.send({type:'ready',ready:true},'p2')
        }})
      }else if(name==='go'){
        if(this.state.host===this.id)this.send({type:'start'})
        else this.send({type:'ready',ready:!this.me().ready})
      }else if(name==='pick'||name==='vote'||name==='reroll'){
        this.send({type:name,id:val},this.turn)
      }else if(name==='again'){
        this.send({type:'again'})
        if(this.local)this.send({type:'ready',ready:true},'p2')
      }else if(name==='quit'){
        this.panel('match-menu','LEAVE　/　双人行动','确定退出本局？',`<p class="story">双人行动不保存进度。${this.local?'两人将一起返回酒吧。':'队友仍可继续作战。'}</p><div class="footer">${this.btn('team:resume','继续行动','play')}${this.btn('team:exit','确认退出','close')}</div>`)
      }else if(name==='exit'){this.dispose();this.home()}
      else if(name==='resume')this.show('coop')
    }
    tick(dt,input){
      if(this.getPage()==='match-choices'){
        this.countdown()
        if(this.local)this.room.step(dt)
        return
      }
      if(!input)return
      if(this.local){
        for(const id of ['p1','p2'])this.send(this.controls(id),id)
        this.tap.clear()
        this.room.step(dt)
      }else{
        this.timer+=dt
        if(this.timer>=1/30||input.dash||input.skill||!!input.attack!==this.firing||
          !!input.jump!==this.jumpHeld||!!input.heavy!==this.charging)this.networkInput(input)
      }
      if(this.frame){
        this.arena.roster=this.frame.players
        this.arena.bounty=this.frame.bounty
        this.arena.render(this.frame.battle,dt)
      }
    }
  }
  window.Duo=Duo
})();
