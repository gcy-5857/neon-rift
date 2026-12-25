// Complete Story Engine for 《霓虹断层 · 下一站，有人》
// 3-layer narrative: 72-hour World Progression (N54 News + Bucket List + Room 48 Archive),
// 6-Chapter Main Story (Prologue + Acts 1-4 + Finale + 5 Endings),
// and 16 Personal Story Chapters (4 protagonists: 柒/红桃/夜隼/零鸦 × 4 chapters)
// with cross-character NPC appearances, forced choices, butterfly effects,
// and toggleable 2077 easter-egg vs original alias names.
(() => {
  'use strict'

  const ALIAS_MAP = [
    ['亚当重锤', '铁锤亚当'],
    ['竹村五郎', '竹井'],
    ['强尼·银手', '银手'],
    ['奥特·坎宁安', '奥丽'],
    ['荒坂', '荒川重工'],
    ['罗格', '老鸨罗'],
    ['维克托', '老维'],
    ['帕南', '帕娜'],
    ['朱迪', '茱蒂'],
    ['米斯蒂', '米雾'],
    ['神舆', '方舟母库'],
    ['竹村', '竹井'],
    ['奥特', '奥丽'],
    ['重锤', '铁锤']
  ]

  function text(str, useAlias = false) {
    if (!useAlias || !str) return str || ''
    let out = String(str)
    for (const [orig, alt] of ALIAS_MAP) out = out.replaceAll(orig, alt)
    return out
  }

  // Speaker metadata: portraits from either 'role' (portraits.png 4x2) or 'npc' (npc-portraits.png 4x2)
  const SPEAKERS = {
    ronin:       {name:'柒',           tag:'赛博武士 · 送货人',    sheet:'role', idx:0, color:'#ffeb38'},
    hacker:      {name:'零鸦',         tag:'深网黑客 · 第46号',    sheet:'role', idx:1, color:'#45eaff'},
    gunner:      {name:'热砂',         tag:'游牧民枪手',           sheet:'role', idx:2, color:'#ff9044'},
    tank:        {name:'铸山',         tag:'前荒坂安保 · 铁卫',    sheet:'role', idx:3, color:'#6f9bff'},
    medic:       {name:'白芷',         tag:'前创伤小组医生',       sheet:'role', idx:4, color:'#64ffc0'},
    ninja:       {name:'夜隼',         tag:'影刃刺客 · 17岁',      sheet:'role', idx:5, color:'#bd89ff'},
    engineer:    {name:'扳手',         tag:'前穹顶闸机工程师',     sheet:'role', idx:6, color:'#e7dfac'},
    gambler:     {name:'红桃',         tag:'霓虹赌徒 · 庄家',      sheet:'role', idx:7, color:'#ff5386'},
    'npc:laocen':      {name:'老岑',       tag:'余烬酒吧调酒师',   sheet:'npc', idx:0, color:'#f0c446'},
    'npc:shiyin':      {name:'拾音',       tag:'第47号乘客 · 妹妹', sheet:'npc', idx:1, color:'#45eaff'},
    'npc:tsurumi':     {name:'鹤见千岁',   tag:'荒坂数据部主管',   sheet:'npc', idx:2, color:'#e6394c'},
    'npc:smasher':     {name:'亚当重锤',   tag:'荒坂全义体清道夫', sheet:'npc', idx:3, color:'#ff2c48'},
    'npc:rogue':       {name:'罗格',       tag:'来生酒吧传奇中间人', sheet:'npc', idx:4, color:'#f0c446'},
    'npc:johnny':      {name:'强尼·银手',  tag:'黑墙残留数据',     sheet:'npc', idx:5, color:'#53ebff'},
    'npc:apo':         {name:'阿婆',       tag:'沃森拉面摊老板',   sheet:'npc', idx:6, color:'#ff9044'},
    'npc:hummingbird': {name:'蜂鸟',       tag:'赛博精神病 · 同期', sheet:'npc', idx:7, color:'#c964ff'},
    'npc:zero':        {name:'机械站长·零点', tag:'末班车司机岑远', sheet:'npc', idx:0, color:'#ff8296'},
    'npc:takemura':    {name:'竹村五郎',   tag:'前荒坂护卫',       sheet:'npc', idx:2, color:'#89c2c9'},
    'npc:alt':         {name:'奥特·坎宁安', tag:'黑墙之后的幽灵',  sheet:'npc', idx:5, color:'#45eaff'},
    'npc:snow':        {name:'鹤见雪',     tag:'拾音的线人',       sheet:'npc', idx:1, color:'#d0c8ff'},
    'npc:refeng':      {name:'热风',       tag:'热砂的哥哥 · 投影', sheet:'role', idx:2, color:'#ff6b44'},
    'npc:misty':       {name:'米斯蒂',     tag:'沃森塔罗占卜师',   sheet:'npc', idx:4, color:'#bd89ff'},
    narrator:          {name:'旁白',       tag:'夜之城 // 2077',   sheet:null,  idx:0, color:'#cfc9bf'}
  }

  const PROTAGONISTS = ['ronin', 'gambler', 'ninja', 'hacker']

  const TAROT = {
    base:    {card:'0 · 愚者',     note:'米斯蒂：“新旅程的起点。别怕回头，路在铁轨尽头。”'},
    glow:    {card:'VII · 战车',   note:'米斯蒂：“意志胜过钢铁。握紧方向，别被速度吞掉。”'},
    spark:   {card:'X · 命运之轮', note:'米斯蒂：“轮盘在转。你以为的偶然，往往是三年前埋下的债。”'},
    jackpot: {card:'XIX · 太阳',   note:'米斯蒂：“极罕见的光。今晚的夜之城，会记住你的名字。”'}
  }

  const BUCKET_LIST = [
    {id:1,  text:'吃一碗不是合成的拉面'},
    {id:2,  text:'有一个自己的名字'},
    {id:3,  text:'坐一次不逃命的车'},
    {id:4,  text:'看一次没有红灯的夜海'},
    {id:5,  text:'帮朋友守一次背（完成弹反）'},
    {id:6,  text:'拥有一把刻着自己名字的刀（强化一次武器）'},
    {id:7,  text:'听完一首不带警报声的歌'},
    {id:8,  text:'在余烬街吃饱一顿热饭'},
    {id:9,  text:'不用跑着穿过一条街'},
    {id:10, text:'在太平洲赢红桃一次赌局'},
    {id:11, text:'记住四十四个以上陌生人的名字'},
    {id:12, text:'拆掉荒坂的补给箱或闸机'},
    {id:13, text:'和大家同桌喝一杯（第一幕）'},
    {id:14, text:'学会做一道热砂教的荒原烤肉'},
    {id:15, text:'在码头钓上一条真鱼（夜钓）'},
    {id:16, text:'正面打碎强敌防御并处决'},
    {id:17, text:'喝一次酒（老岑说不行）'},
    {id:18, text:'有人给我过生日'}
  ]

  const ENDINGS = {
    A: {
      id:'A', tag:'TRUE ENDING · 真结局', name:'下一站，有人',
      summary:'47 名乘客的意识获释。零鸦留下成为新的守门人。铸山、夜隼与红桃倒在了黎明之前。柒活了下来，接手了余烬酒吧——墙上多了三杯没人喝的酒。在夜隼 18 岁生日那天，她在桌前点了一根蜡烛，划掉了清单第 18 条；随后，她带着红桃的骨灰和那枚归还的打火机，登上了去月球的船。舷窗外，地球很蓝。'
    },
    B: {
      id:'B', tag:'HIDDEN PERFECT ENDING · 隐藏完美结局', name:'末班车回家',
      summary:'在奥特的引导与全员羁绊之下，零鸦燃烧自己全部的数据改写了方舟协议，替所有人挡下了最后一刀。47 名乘客归来，铸山被抢回一线生机，红桃被拉出爆炸区，夜隼在 18 岁生日的早晨睁开了眼。代价是第 46 号乘客从世界记忆中被彻底抹除——没人记得她叫林鸢。只有柒的终端里，多了一条发件人空白的未读消息：“你好，柒。”'
    },
    C: {
      id:'C', tag:'TRAGIC ENDING · 悲惨结局', name:'回声',
      summary:'柒选择了自己留下来当守门人。她终于得到了三年来一直在找的“体面的死”，换回了妹妹拾音重返现实。清晨，拾音独自走出七号站。她手里握着姐姐留下的弧光刀，推开了余烬酒吧的门。'
    },
    D: {
      id:'D', tag:'CORPORATE ENDING · 公司结局', name:'签收人是柒',
      summary:'交出记忆匣并接受鹤见招募后，柒被抹去旧档案，成为荒坂最新的清道夫「柒号」。最后一个清晨，她站在亚当重锤曾经站过的高台，终端弹出第一份加急委托——清理余烬酒吧。'
    },
    E: {
      id:'E', tag:'SELFISH ENDING · 自私结局', name:'月亮很冷',
      summary:'无人支援的方舟主机厅在过载中化为火海，七号站与 47 个灵魂被彻底物理销毁。月球基地的落地窗前，红桃独自收到一条延迟的新闻推送：“夜之城七号站发生严重爆炸，无人生还。”她抛起那枚骰子，这一次，落地是 1。'
    }
  }

  // All 22 playable chapters: 6 Main Story + 16 Personal Storylines (4 × 4)
  const CHAPTERS = [
    // ================= MAIN STORY (柒 · 6 Chapters) =================
    {
      id:'m0', track:'main', order:0, act:0, time:'12.24 · 23:57', title:'序章 · 末班车',
      sub:'记忆库与失踪的 47 名乘客', protagonist:'ronin', zoneId:'s07_core',
      requires:[],
      combat:{room:'core', bg:'core', width:1800, wave:['boss'], bossKind:'zero'},
      intro:[
        {who:'narrator', text:'2077 年 12 月 24 日，23:57。穹顶公司发来加急委托：七号站将在午夜断电，进记忆库取回记忆匣。'},
        {who:'ronin', text:'三年前，末班车上 47 个人一起失踪。今晚……拾音的车票又刷了一次。'},
        {who:'npc:zero', text:'警告。末班车已停运。请勿靠近第六节车厢的乘客。'}
      ],
      outro:[
        {who:'npc:zero', text:'外壳裂开……你妹妹……一直在第六节车厢……别让荒坂……进来……'},
        {who:'narrator', text:'机械站长倒下后，记忆匣泛起幽蓝微光。拾音的录音响起：“姐，站长守在这里，是为了不让公司删掉我们……”'},
        {who:'narrator', text:'广播接口与公司回传端口同时亮起。', choices:[
          {label:'接通站台广播，公开 47 个名字', flag:{prologueChoice:'air'}, bond:{hacker:1}, nextText:'整座城听见有人逐个念出 47 个名字。第 47 个名字后，妹妹接过话筒：“姐，别上末班车。我们还在下一站。”'},
          {label:'封存记忆匣，按约交还公司', flag:{prologueChoice:'corp'}, nextText:'穹顶签收了回执。凌晨，你的账户收到三年前妹妹寄出的电子回执，只有两个字——“快逃”。'}
        ]},
        {who:'hacker', text:'记忆匣自己亮了起来。“你好，柒。我是第 46 号乘客。叫我零鸦。站长一死，荒坂的清理倒计时启动了——我们只剩 72 小时。”'}
      ],
      rewards:{eddies:260, mats:{scrap:4, circuit:3}, questItem:'hairpin', unlockDistrict:'watson', bucket:[11]}
    },
    {
      id:'m1', track:'main', order:1, act:1, time:'12.25 · 14:00', title:'第一幕 · 余烬',
      sub:'72 小时倒计时 · 组队与蜂鸟', protagonist:'ronin', zoneId:'w_roof',
      requires:['m0'],
      combat:{room:'lab', bg:'watson', width:1960, wave:['hound','guard','boss'], bossKind:'hummingbird'},
      intro:[
        {who:'npc:laocen', text:'机械站长零点……是我亲弟弟岑远。47 杯酒钱是我替他结的。我不怪你，柒——你欠他一个站台。'},
        {who:'hacker', text:'72 小时后荒坂会物理销毁七号站服务器。我们需要人手：红桃要五百万，夜隼只求别被荒坂抓回去，铸山、白芷、热砂和扳手都在路上了。'},
        {who:'ninja', text:'天台上面那个赛博精神病……是蜂鸟。我从影子计划逃出来时，没敢回头拉他。'},
        {who:'npc:hummingbird', text:'嘻嘻……你也回来了？荒坂说跑不掉的都要拆成零件——留下陪我吧！'}
      ],
      outro:[
        {who:'ninja', text:'……对不起，蜂鸟。这次我不会再逃了。'},
        {who:'narrator', text:'当晚，余烬酒吧第一次坐满了一整张桌子。'},
        {who:'gambler', text:'举杯吧！敬我们这群大概活不过明晚的倒霉蛋。'},
        {who:'ninja', text:'我不会死。我列了 18 件事，我还要活到十八岁呢。'},
        {who:'npc:laocen', text:'行，等你十八岁那天，第一杯我请你。'}
      ],
      rewards:{eddies:380, mats:{circuit:4, gel:3, alloy:2}, questItem:'list', unlockDistrict:'pacifica', bond:{gambler:1, ninja:1, hacker:1}, bucket:[2, 13]}
    },
    {
      id:'m2', track:'main', order:2, act:2, time:'12.26 · 20:30', title:'第二幕 · 方舟七号',
      sub:'穹顶真相 · 强尼残影与黑墙守卫', protagonist:'ronin', zoneId:'d_blackwall',
      requires:['m1'],
      combat:{room:'rail', bg:'tower', width:1960, wave:['drone','guard','boss'], bossKind:'blackwall'},
      intro:[
        {who:'engineer', text:'文件签字人是荒坂数据部的鹤见千岁……等等，闸机扫描头设计者那一栏，写的是我的名字？！我以为那只是刷票机！'},
        {who:'hacker', text:'我也查到了另一份物流签收单。三年前平安夜白天，把最后一批扫描头送进七号站的快递员……是柒。'},
        {who:'medic', text:'难怪你拆掉了体内所有保命义体。你不是在找妹妹，你是在找一个体面的死法。'},
        {who:'npc:johnny', text:'（黑墙深处闪出蓝白残影）荒坂还在玩灵魂杀手？好啊。丫头，替我向那个铁皮罐头问好——他叫亚当重锤。'},
        {who:'gunner', text:'等等，前面那个防火墙核心的声音……是我哥热风？！'},
        {who:'npc:refeng', text:'（失真电子音）弟弟……回家吧……别再往前走了……'}
      ],
      outro:[
        {who:'engineer', text:'那只是荒坂改写过的防御回声，热砂，不是你哥真正的意识。'},
        {who:'gunner', text:'……我知道。但我亲手扣了扳机。'},
        {who:'npc:tsurumi', text:'（加密频道突然切入）柒，你的档案很干净。交出零鸦，荒坂给你清道夫席位，我可以放过你妹妹。', choices:[
          {label:'挂断通讯：“替我留着车票，鹤见。”', flag:{acceptedTsurumi:false}, bond:{hacker:1, ninja:1}, nextText:'柒直接捏碎了加密接收器。'},
          {label:'沉默记下加密坐标（开启公司线可能）', flag:{acceptedTsurumi:true}, nextText:'你没有回复，但留下了鹤见的内部直通码。'}
        ]}
      ],
      rewards:{eddies:520, mats:{alloy:5, neuro:2}, questItem:'tape', unlockDistrict:'dome', bucket:[12]}
    },
    {
      id:'m3', track:'main', order:3, act:3, time:'12.27 · 21:40', title:'第三幕 · 灵魂税',
      sub:'背叛 · 铸山顶门与镜面双子', protagonist:'ronin', zoneId:'a_door',
      requires:['m2'],
      combat:{room:'core', bg:'tower', width:1980, wave:['boss'], bossKind:'twins'},
      intro:[
        {who:'npc:rogue', text:'来生酒吧从来只做活人的生意。地下 47 层是荒坂的死地，竹村五郎给了布防图——记住，别和重锤硬碰硬。'},
        {who:'npc:takemura', text:'荒坂塔的安保已经拉响一级警报。你们之中，有人泄密了。'},
        {who:'narrator', text:'走廊尽头，零鸦被荒坂特工压上运输梯。红桃站在鹤见身旁，手里攥着一张去月球的单程船票，指节发白。'},
        {who:'tank', text:'防爆门在落！快走！三年前那晚，是我按上头命令锁死了第六节车厢的门……这次，我把门开着！'},
        {who:'narrator', text:'沉重的合金门轰然砸下，铸山再也没有走出来。鹤见的私人护卫「镜面双子」挡住了去路！'}
      ],
      outro:[
        {who:'narrator', text:'你在门缝外捡到铸山滚落的头盔。录像画面里，三年前车门关上瞬间，门外砸玻璃的正是你自己——而你恨了三年的人，刚刚替你死了。'},
        {who:'gambler', text:'（来自月球港口登机口的加密来电）……对不起。我赢了。赢的感觉真他妈难受。'},
        {who:'ronin', text:'（电话那头沉默了整整八秒）', choices:[
          {label:'原谅她：“欠我的打火机，自己回来还。”', flag:{forgaveRedheart:true}, bond:{gambler:2}, nextText:'听筒里传来一声极轻的吸气声，随即挂断。'},
          {label:'不原谅：“滚去你的月球，别再回来。”', flag:{forgaveRedheart:false}, nextText:'“……祝你们好运。”通话彻底中断。'}
        ]}
      ],
      rewards:{eddies:680, mats:{alloy:6, neuro:3, core:1}, questItem:'helmet', unlockDistrict:'arasaka'}
    },
    {
      id:'m4', track:'main', order:4, act:4, time:'12.27 · 23:57', title:'第四幕 · 重锤',
      sub:'第六节车厢 · 最终决战亚当重锤', protagonist:'ronin', zoneId:'a_ark',
      requires:['m3'],
      combat:{room:'core', bg:'core', width:2040, wave:['boss'], bossKind:'smasher'},
      intro:[
        {who:'hacker', text:'（临近拆解前的微弱信号）主机不在塔里……在七号站最深层！第六节车厢就在铁轨尽头……'},
        {who:'npc:shiyin', text:'（第六节车厢泛起 47 道淡蓝全息人影）姐……我等了你三年。'},
        {who:'npc:tsurumi', text:'雪，跟我走！其他人我管不了——（一道炮火瞬间轰碎了她的护盾）'},
        {who:'npc:smasher', text:'荒坂不需要有感情的主管，更不需要多余的耗材。荒坂付钱让我清场——你们，就是场。'}
      ],
      outro:[
        {who:'ronin', text:'（红莲居合贯穿核心）……这是三年来，我第一次在战斗时不想死。'},
        {who:'engineer', text:'重锤倒下了！我五年前留在 v7 闸机里的调试后门接通了，方舟主机已经解锁！'}
      ],
      rewards:{eddies:1100, mats:{neuro:4, core:2}, questItem:'v7key'}
    },
    {
      id:'m5', track:'main', order:5, act:5, time:'12.28 · 05:30', title:'终章 · 下一站',
      sub:'守门人的抉择与五大结局', protagonist:'ronin', zoneId:'a_car6',
      requires:['m4'],
      combat:null,
      intro:[
        {who:'medic', text:'你的心跳刚停过三秒。别再说让我放手了，柒——这次我不查会员，也不问你想不想活。'},
        {who:'hacker', text:'方舟的释放协议已经就绪。但要让 47 个人回到现实，必须有人永远留在服务器里当新的守门人。'},
        {who:'hacker', text:'老岑，那 47 杯酒，记得给我留一杯。让我留下来吧。'},
        {who:'npc:shiyin', text:'姐……你想好怎么选了吗？'}
      ],
      outro:[
        {who:'narrator', text:'黎明的光透过七号站坍塌的穹顶照在第六节车厢上。做出最后的决定——', isFinale:true}
      ],
      rewards:{eddies:800, mats:{core:2}, unlockDistrict:'badlands'}
    },

    // ================= PERSONAL LINE 1: 柒《送货人》 =================
    {
      id:'q1', track:'ronin', order:1, act:0, time:'2074.12.24 · 23:10', title:'柒 ① · 最后一单',
      sub:'签收人扳手 · 迟到的 40 秒', protagonist:'ronin', zoneId:'s07_gate',
      requires:['m0'],
      combat:{room:'gate', bg:'gate', width:2040, wave:['hound','guard']},
      intro:[
        {who:'engineer', text:'（三年前的七号站）货我签收了，小姑娘。听老头一句劝，今晚别坐七号线末班车，这批新机器还没调好。'},
        {who:'npc:shiyin', text:'（电话里传来站台广播声）姐，我在第六节车厢占了靠窗的位置，今晚末班车别迟到啊！'},
        {who:'ronin', text:'前面混混堵了闸口，清完立刻冲上站台！'}
      ],
      outro:[
        {who:'narrator', text:'23:57。你冲上站台，却迟到了整整 40 秒。一名沉默的重装安保按下了封锁键，看了你一眼，转身离去。'},
        {who:'npc:shiyin', text:'（隔着反光的车窗微笑挥手）……'}
      ],
      rewards:{eddies:180, mats:{scrap:4}, bond:{ronin:1}}
    },
    {
      id:'q2', track:'ronin', order:2, act:1, time:'12.25 · 18:20', title:'柒 ② · 找死',
      sub:'白芷的体检与夜隼的追问', protagonist:'ronin', zoneId:'w_clinic',
      requires:['q1', 'm1'],
      combat:{room:'lab', bg:'lab', width:2080, wave:['guard','hound','drone']},
      intro:[
        {who:'ninja', text:'喂，柒姐，我一路跟着你呢！刚才那一刀明明能躲，你为什么硬扛？'},
        {who:'ronin', text:'快一点结束，就能早一点回去。'}
      ],
      outro:[
        {who:'medic', text:'坐下缝针。痛觉抑制、心脏起搏、应急止血……你把保命义体拆得一干二净。'},
        {who:'medic', text:'柒，你不是在找妹妹。你是在找一个体面的死法。'},
        {who:'ninja', text:'（小声）那以后……我替你看着背后吧。'}
      ],
      rewards:{eddies:240, mats:{gel:3}, bond:{ronin:1, ninja:1}}
    },
    {
      id:'q3', track:'ronin', order:3, act:3, time:'12.27 · 22:30', title:'柒 ③ · 站台',
      sub:'老岑的坦白与铸山头盔录像', protagonist:'ronin', zoneId:'s07_corridor',
      requires:['q2', 'm3'],
      combat:null,
      intro:[
        {who:'npc:laocen', text:'那晚本来是我的班。我发烧了，弟弟岑远跟我换了班。所以柒，我从来不是在原谅你，我是在试着原谅我自己。'},
        {who:'narrator', text:'你接通了铸山的头盔芯片。画面从六号车厢门内亮起——门外疯狂砸玻璃的你，与门内按下封锁键后低头落泪的铸山。'},
        {who:'tank', text:'（录像里的低语）……对不起。上面有令……我一定把你们的遗物都收好。'}
      ],
      outro:[
        {who:'ronin', text:'我磨了三年的刀，想砍死那个关门的人。可他最后死在了把门撑开的地方。'},
        {who:'narrator', text:'【解锁终章“活下去”关键抉择条件】'}
      ],
      rewards:{eddies:280, mats:{alloy:3}, bond:{ronin:2}}
    },
    {
      id:'q4', track:'ronin', order:4, act:5, time:'12.28 · 08:00', title:'柒 ④ · 活下去',
      sub:'酒吧墙上的三杯酒', protagonist:'ronin', zoneId:'ember_plaza',
      requires:['q3', 'm4'],
      combat:null,
      intro:[
        {who:'medic', text:'新的心脏起搏器排异率不到 2%。别再自己拆了，不然我追到月球也把你缝回来。'},
        {who:'gunner', text:'帕南的车在荒原口等着了。我带铸山和夜隼回去，葬在热风旁边。'},
        {who:'ronin', text:'替我跟他们说……下一站，我会替他们看着的。'}
      ],
      outro:[
        {who:'narrator', text:'余烬酒吧的吧台最深处，并排放着三杯未动过的特调。雨停了。'}
      ],
      rewards:{eddies:360, mats:{core:1}, bond:{ronin:2}}
    },

    // ================= PERSONAL LINE 2: 红桃《最后一把》 =================
    {
      id:'h1', track:'gambler', order:1, act:0, time:'2076.11.08 · 01:15', title:'红桃 ① · 庄家',
      sub:'太平洲赌场 · 客串：无名快递员柒', protagonist:'gambler', zoneId:'p_casino',
      requires:['m0'],
      combat:{room:'rail', bg:'pacifica', width:2040, wave:['hound','guard']},
      intro:[
        {who:'gambler', text:'（一年前的太平洲地下赌场）二十年了，荒坂给我脑子里塞的这枚幸运芯片，还没让我输过一次。'},
        {who:'ronin', text:'（以无名快递员身份推门走进赌场）你的包裹，签收。'},
        {who:'gambler', text:'哟，冷冰冰的酷美女——这单我替你签了！（顺手把柒兜里的黄铜打火机摸进掌心）顺便，借个火不介意吧？'},
        {who:'narrator', text:'赌场打手突然掀翻了赌桌：“抓出千的！把红桃拿下！”'}
      ],
      outro:[
        {who:'gambler', text:'哈，把那群蠢货放倒了。这打火机底部还刻着“07”……有意思，留着当筹码吧。'}
      ],
      rewards:{eddies:260, mats:{circuit:3}, questItem:'lighter', bond:{gambler:1}}
    },
    {
      id:'h2', track:'gambler', order:2, act:1, time:'12.25 · 11:30', title:'红桃 ② · 庄家通吃',
      sub:'客串：柒与热砂前来招募', protagonist:'gambler', zoneId:'p_strip',
      requires:['h1', 'm1'],
      combat:{room:'gate', bg:'pacifica', width:2120, wave:['guard','guard','drone']},
      intro:[
        {who:'gambler', text:'哟？这不是一年前那位丢了打火机的快递姐姐吗？帮我把门口这帮讨债的打发了，我就跟你干。'},
        {who:'ronin', text:'开价。'},
        {who:'gambler', text:'五百万，欧元现金。没有？那先押你的命吧！'},
        {who:'gunner', text:'（在旁抱臂）柒，这女人绝对靠不住。'},
        {who:'gambler', text:'当然靠不住啊。在夜之城，靠得住的人都死了。'}
      ],
      outro:[
        {who:'gambler', text:'成交。先说好，真到要命的时候，我第一个跑。'}
      ],
      rewards:{eddies:320, mats:{alloy:2}, bond:{gambler:1}}
    },
    {
      id:'h3', track:'gambler', order:3, act:2, time:'12.26 · 23:40', title:'红桃 ③ · 月亮',
      sub:'废弃观景台 · 客串：柒与零鸦', protagonist:'gambler', zoneId:'p_pier',
      requires:['h2', 'm2'],
      combat:null,
      intro:[
        {who:'gambler', text:'我七岁那年，我妈把我押在赌桌上输了。荒坂带走我，装了幸运芯片替他们赢了二十年。我从来没输过——因为我从来没真赌过。'},
        {who:'hacker', text:'可你至少有一具能吹海风、能去月球的身体可以浪费呀。'},
        {who:'gambler', text:'……（第一次说不出话）月亮上没有荒坂。我就想去那儿，安安静静当一次输家。'},
        {who:'ronin', text:'（柒把这次行动的预付金推到红桃面前）', choices:[
          {label:'把报酬分给红桃（隐藏羁绊：重锤战提前破甲）', flag:{redheartSplitPay:true}, bond:{gambler:2}, nextText:'红桃愣住：“你傻吗？给一个骗子塞钱？”她转过身，很久没有回头。'},
          {label:'收回信用点：“干完活再算账。”', flag:{redheartSplitPay:false}, nextText:'红桃轻笑一声：“这就对了，这才是夜之城的规矩。”'}
        ]}
      ],
      outro:[
        {who:'gambler', text:'（独自抛起骰子，落地又是 6）……真无聊。'}
      ],
      rewards:{eddies:280, mats:{neuro:1}, bond:{gambler:1}}
    },
    {
      id:'h4', track:'gambler', order:4, act:4, time:'12.27 · 23:55', title:'红桃 ④ · 这一把，押给你们',
      sub:'拔掉芯片的最后一次真赌', protagonist:'gambler', zoneId:'a_hall',
      requires:['h3', 'm3'],
      combat:{room:'rail', bg:'tower', width:2120, wave:['guard','guard','hound','drone'], elite:true},
      intro:[
        {who:'narrator', text:'月球港口登机口。红桃盯着手里永远朝上的 6 点骰子，想起铸山顶住防爆门时的背影，想起零鸦被拖走时看她的眼神。'},
        {who:'gambler', text:'妈的……去月球一个人看石头有什么意思！调头，回七号站！'},
        {who:'narrator', text:'她穿着还没脱下的宇航港制服，一路杀穿荒坂塔外围封锁线。'}
      ],
      outro:[
        {who:'gambler', text:'（她一把扯掉后颈的幸运芯片踩碎）这辈子第一次，不出千——这一把，押给你们。'},
        {who:'narrator', text:'骰子在空中翻了很久，落地是 6。冲天的爆炸撕开了亚当重锤的装甲。'},
        {who:'gambler', text:'（把那枚刻着 07 的打火机塞回柒手里）还你……这辈子，就偷过这一样东西没还。月亮……替我看一眼。'}
      ],
      rewards:{eddies:450, mats:{neuro:2, core:1}, bond:{gambler:2}}
    },

    // ================= PERSONAL LINE 3: 夜隼《十八件事》 =================
    {
      id:'n1', track:'ninja', order:1, act:0, time:'2067.06.12 · 04:00', title:'夜隼 ① · 影子',
      sub:'十年前的废墟 · 白芷与考官亚当重锤', protagonist:'ninja', zoneId:'w_clinic',
      requires:['m0'],
      combat:{room:'gate', bg:'tower', width:2040, wave:['hound','guard']},
      intro:[
        {who:'narrator', text:'十年前。7 岁的孩子被压在坍塌的公寓下。一名穿白大褂的创伤小组医生扫了他的手腕，冷冷念出“无会员”，转身登机离开。'},
        {who:'npc:smasher', text:'（荒坂影子计划结业考场）菜鸟们，听好了——在我手下跑得掉的，才有资格活。'},
        {who:'ninja', text:'只要跑得够快……我就不会死！'}
      ],
      outro:[
        {who:'narrator', text:'你逃过了考核，却在颈后留下一道创伤止血枪的旧疤。从那天起，你在便签上写下了第 1 件事。'}
      ],
      rewards:{eddies:200, mats:{scrap:4, circuit:2}, bond:{ninja:1}}
    },
    {
      id:'n2', track:'ninja', order:2, act:1, time:'12.25 · 15:00', title:'夜隼 ② · 逃',
      sub:'告别蜂鸟 · 客串：柒与红桃起名', protagonist:'ninja', zoneId:'w_market',
      requires:['n1', 'm1'],
      combat:{room:'lab', bg:'watson', width:2120, wave:['hound','hound','guard']},
      intro:[
        {who:'npc:hummingbird', text:'（回忆）快跑！别管我！记住我们说好要活到十八岁——'},
        {who:'ronin', text:'（回到现在）战斗结束了。你叫什么名字？'},
        {who:'ninja', text:'……我只有编号，没有名字。'},
        {who:'gambler', text:'跑这么快，黑漆漆的像只鹰，就叫「夜隼」吧！不收你起名费。'}
      ],
      outro:[
        {who:'ninja', text:'夜隼……好。清单第 2 条，划掉了。'}
      ],
      rewards:{eddies:260, mats:{gel:3}, bond:{ninja:1}, bucket:[2, 7, 9]}
    },
    {
      id:'n3', track:'ninja', order:3, act:2, time:'12.26 · 16:00', title:'夜隼 ③ · 清单',
      sub:'全员陪刷清单 · 白芷认出旧疤', protagonist:'ninja', zoneId:'w_noodle',
      requires:['n2', 'm2'],
      combat:null,
      intro:[
        {who:'npc:apo', text:'小伙子，这碗真骨汤拉面不要钱！吃饱了长个子！'},
        {who:'gunner', text:'烤肉要翻三面才不糊，学会了明天荒原我让你掌勺。'},
        {who:'npc:laocen', text:'想喝酒？还差一天才满十八岁，喝苏打水去！'},
        {who:'medic', text:'（替他处理擦伤时手指骤然一顿——认出了他颈后十年前自己留下的止血枪烧灼疤）……你今年多大了？'},
        {who:'ninja', text:'明天就十八岁了！白芷姐，你怎么手在抖？'},
        {who:'medic', text:'……没事。明天一定给你过生日。'}
      ],
      outro:[
        {who:'narrator', text:'酒吧墙上的清单一条条划满，只剩下最后的第 18 条：有人给我过生日。'}
      ],
      rewards:{eddies:280, mats:{alloy:3}, bond:{ninja:2}, bucket:[1, 4, 8, 14, 17]}
    },
    {
      id:'n4', track:'ninja', order:4, act:4, time:'12.27 · 23:59', title:'夜隼 ④ · 十八',
      sub:'第一次没有逃', protagonist:'ninja', zoneId:'a_ark',
      requires:['n3', 'm3'],
      combat:{room:'core', bg:'core', width:2040, wave:['guard','hound','drone'], elite:true},
      intro:[
        {who:'npc:smasher', text:'哟，这不是当年影子计划里跑得最快的小老鼠吗？怎么不跑了？'},
        {who:'ninja', text:'因为后面……站着要给我过生日的人啊！'},
        {who:'ronin', text:'夜隼！退回来！'}
      ],
      outro:[
        {who:'narrator', text:'残影拉住了重锤的炮口，为小队换来了致命的三秒破绽。'},
        {who:'ninja', text:'柒姐……明天我生日……帮我把第 18 件事做了……'}
      ],
      rewards:{eddies:420, mats:{neuro:2, core:1}, bond:{ninja:2}}
    },

    // ================= PERSONAL LINE 4: 零鸦《第 46 号乘客》 =================
    {
      id:'z1', track:'hacker', order:1, act:0, time:'2074.12.24 · 23:56', title:'零鸦 ① · 面试',
      sub:'第六节车厢内部视角 · 拼齐 40 秒', protagonist:'hacker', zoneId:'s07_cargo',
      requires:['m0'],
      combat:null,
      intro:[
        {who:'hacker', text:'（2074 年平安夜，22 岁的林鸢第一次化了淡妆，包里装着穹顶网络部的面试简历）'},
        {who:'npc:refeng', text:'小姑娘紧张啥？来，尝一块我从荒原带来的风干肉。'},
        {who:'npc:shiyin', text:'（压低声音对身旁的女孩）鹤见雪，闸机扫描的证据都录进去了吗？我姐应该快赶到了！'},
        {who:'npc:snow', text:'录好了。只要熬过七号站，我就把母亲的项目全曝光——'},
        {who:'narrator', text:'刺耳的闭门警报骤然响起！铸山封死了车门，门外一个穿黑黄夹克的女孩拼命拍打车窗。蓝白扫描光瞬间吞没了整节车厢。'}
      ],
      outro:[
        {who:'hacker', text:'……原来那晚在车窗外疯狂砸玻璃的人，就是柒。'}
      ],
      rewards:{eddies:200, mats:{circuit:4}, bond:{hacker:1}, bucket:[7]}
    },
    {
      id:'z2', track:'hacker', order:2, act:1, time:'12.24 · 23:58', title:'零鸦 ② · 醒来',
      sub:'服务器内部视角重看序章', protagonist:'hacker', zoneId:'s07_core',
      requires:['z1', 'm1'],
      combat:{room:'lab', bg:'core', width:2040, wave:['drone','drone','guard']},
      intro:[
        {who:'npc:zero', text:'（在数字空间的护盾内）荒坂的清除进程又来了！林鸢，躲好，我撑得住！'},
        {who:'hacker', text:'外面有人闯进记忆库了！是个拿刀的女人——站长，她听不见我们的声音！'}
      ],
      outro:[
        {who:'narrator', text:'随着零点倒下，你顺着记忆匣的裂缝漏进现实网络。老岑在余烬酒吧后屋为你接通了一具二手义体。'},
        {who:'npc:laocen', text:'醒了？别怕。帮我找到那个拿刀的姑娘，把大家救出来。'}
      ],
      rewards:{eddies:260, mats:{circuit:3, alloy:2}, bond:{hacker:1}}
    },
    {
      id:'z3', track:'hacker', order:3, act:3, time:'12.27 · 22:00', title:'零鸦 ③ · 黑墙',
      sub:'强尼·银手、奥特与鹤见雪的真相', protagonist:'hacker', zoneId:'d_server',
      requires:['z2', 'm2'],
      combat:{room:'rail', bg:'tower', width:2120, wave:['drone','guard','drone','guard']},
      intro:[
        {who:'npc:johnny', text:'小鬼，想在荒坂主机里撒野？抓紧了，老子带你撕开防火墙！'},
        {who:'npc:alt', text:'（黑墙彼端传来冰冷而悠远的声音）第 46 号，你渴望血肉之躯——但你想当一个脆弱的人，还是想当真正自由的意识？'},
        {who:'npc:snow', text:'（荒坂隔离室的意识投影）林鸢，替我告诉拾音……我母亲疯了，她做方舟只是想把我留在身边，但荒坂根本不在乎我们的死活。'}
      ],
      outro:[
        {who:'hacker', text:'我被红桃交出去的那一秒，我看见她的手一直在抖。她自己也在害怕。'},
        {who:'narrator', text:'【已解锁隐藏完美结局的关键共鸣条件】'}
      ],
      rewards:{eddies:340, mats:{neuro:3}, bond:{hacker:2}}
    },
    {
      id:'z4', track:'hacker', order:4, act:5, time:'12.28 · 05:25', title:'零鸦 ④ · 站台',
      sub:'最像人的选择', protagonist:'hacker', zoneId:'a_car6',
      requires:['z3', 'm4'],
      combat:null,
      intro:[
        {who:'hacker', text:'我一直以为，要有一副会呼吸、会流汗的身体，才算真正活着。'},
        {who:'hacker', text:'可直到这一刻我才懂——明知道会失去一切，还是想替别人留住明天，这才是人。'}
      ],
      outro:[
        {who:'npc:laocen', text:'47 杯酒，我给你留第 48 杯。无论什么时候回来，余烬酒吧的灯都亮着。'}
      ],
      rewards:{eddies:380, mats:{core:1}, bond:{hacker:2}}
    }
  ]

  function ensureStory(db) {
    if (!db.story) {
      db.story = {
        completed: [],
        flags: {
          prologueChoice: null,
          savedApo: true,
          wrenchBlewedGates: false,
          acceptedTsurumi: false,
          forgaveRedheart: true,
          redheartSplitPay: false
        },
        bonds: {ronin: 0, gambler: 0, ninja: 0, hacker: 0},
        bucket: [],
        endings: [],
        unlockedDistricts: ['ember', 'station07', 'watson']
      }
    }
    const s = db.story
    s.completed ??= []
    s.flags ??= {}
    s.bonds ??= {ronin: 0, gambler: 0, ninja: 0, hacker: 0}
    s.bucket ??= []
    s.endings ??= []
    s.unlockedDistricts ??= ['ember', 'station07', 'watson']
    return s
  }

  function addBucket(story, ids) {
    const added = []
    for (const id of [].concat(ids || [])) {
      if (!story.bucket.includes(id)) {
        story.bucket.push(id)
        const item = BUCKET_LIST.find(b => b.id === id)
        if (item) added.push(item.text)
      }
    }
    return added
  }

  function currentAct(story) {
    const d = story.completed || []
    if (d.includes('m5')) return 5
    if (d.includes('m4')) return 4
    if (d.includes('m3')) return 3
    if (d.includes('m2')) return 2
    if (d.includes('m1')) return 1
    if (d.includes('m0')) return 1
    return 0
  }

  function isChapterUnlocked(ch, story) {
    if (!ch.requires?.length) return true
    return ch.requires.every(req => story.completed.includes(req))
  }

  function getNews(story, useAlias = false) {
    const act = currentAct(story)
    const f = story.flags || {}
    const items = []
    if (story.endings.includes('A') || story.endings.includes('B')) {
      items.push({time:'12.28 黎明', tag:'突发头条', title:'七号站 47 名失踪者家属同时收到神秘短信：「下一站，有人。」', tone:'#64ffc0'})
    } else if (story.endings.includes('D')) {
      items.push({time:'12.28 黎明', tag:'荒坂简报', title:'荒坂宣布七号站旧线路全面资产清算，神秘代号「柒号」履新。', tone:'#e6394c'})
    } else if (story.endings.includes('E')) {
      items.push({time:'12.28 黎明', tag:'灾难快讯', title:'七号站深层发生剧烈爆炸，救援队确认无人生还。', tone:'#e6394c'})
    }
    if (act >= 4) {
      items.push({time:'12.27 23:57', tag:'电网警报', title:'夜之城七号线电网负荷暴涨，荒坂数据主管鹤见千岁被紧急除名。', tone:'#ff9044'})
    }
    if (act >= 3) {
      items.push({time:'12.27 21:00', tag:'治安警告', title:'来生酒吧周边传出交火声，目击者称荒坂已召回亚当重锤。', tone:'#e6394c'})
    }
    if (act >= 2) {
      items.push({time:'12.26 20:00', tag:'财经快讯', title:f.wrenchBlewedGates ? '七号线全城检票闸机遭连环爆破，穹顶股价暴跌 52%！' : '穹顶公司股价暴跌 38%，荒坂安保全面接管沃森区通道。', tone:'#45eaff'})
    }
    if (act >= 1) {
      items.push({time:'12.25 14:00', tag:'市区快讯', title:'太平洲地下赌场突发枪战；沃森夜市一名赛博精神病在逃。', tone:'#f0c446'})
    }
    items.push({
      time:'12.24 23:57', tag:'地铁播报',
      title: f.prologueChoice === 'air'
        ? '七号站突发断电，全城广播意外播放出 47 名失踪乘客姓名，引发市民热议。'
        : '七号站突发断电，穹顶公司已紧急封锁出入口进行“例行检修”。',
      tone:'#89c2c9'
    })
    return items.map(it => ({...it, title: text(it.title, useAlias)}))
  }

  function availableFinaleChoices(story, db) {
    const f = story.flags || {}
    const bonds = story.bonds || {}
    const allBondsHigh = PROTAGONISTS.every(id => (bonds[id] || 0) >= 2)
    const canPerfect = f.prologueChoice === 'air' && (story.bucket.length >= 12 || allBondsHigh) && story.completed.includes('z3')
    const canCorp = f.prologueChoice === 'corp' && f.acceptedTsurumi
    const canSelfish = f.forgaveRedheart === false
    const choices = []
    if (canPerfect) {
      choices.push({id:'B', label:'【隐藏完美】呼应奥特与零鸦的改写协议（末班车回家）', hint:'以零鸦全部数据换回所有活人'})
    }
    choices.push({id:'A', label:'【真结局】尊重零鸦的决定，活下去（下一站，有人）', hint:'零鸦留守站台，47 人获释，柒接手余烬酒吧'})
    choices.push({id:'C', label:'【悲惨结局】推开零鸦，自己留下来当守门人（回声）', hint:'用自己的死换妹妹独自回到现实'})
    if (canCorp) {
      choices.push({id:'D', label:'【公司结局】接通鹤见的加密专线，接受「柒号」席位', hint:'成为荒坂清道夫'})
    }
    if (canSelfish) {
      choices.push({id:'E', label:'【自私结局】引爆方舟主机，同归于尽（月亮很冷）', hint:'无人支援的终局，红桃独留月球'})
    }
    return choices
  }

  function portraitStyle(speakerId) {
    const key = String(speakerId || '').replace(/^role:/, '')
    const sp = SPEAKERS[key] || SPEAKERS.narrator
    if (!sp.sheet) return null
    const col = sp.idx % 4, row = sp.idx >= 4 ? 1 : 0
    return {
      sheet: sp.sheet === 'npc' ? 'npc-portrait' : 'portrait',
      pos: `${col * 100 / 3}% ${row * 100}%`
    }
  }

  globalThis.Story = {
    ALIAS_MAP, SPEAKERS, PROTAGONISTS, TAROT, BUCKET_LIST, ENDINGS, CHAPTERS,
    text, ensureStory, addBucket, currentAct, isChapterUnlocked, getNews,
    availableFinaleChoices, portraitStyle
  }
})()
