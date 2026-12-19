'use strict'
const $=id=>document.getElementById(id), fmt=n=>n.toLocaleString('en-US')
const icons={
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',focus:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
 layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
 right:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',chart:'M4 20V4m0 16h16M9 16v-5m5 5V5m5 11V8',
 link:'m10 13 4-4M8 10l-3 3a4.3 4.3 0 0 0 6 6l3-3m-4-8 3-3a4.3 4.3 0 0 1 6 6l-3 3',
 dice:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M8 8h.5M16 8h.5M8 16h.5M16 16h.5M12 12h.5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2.2Q12 12.5 12 14m0 3v.1',
 reset:'M3 4v6h6m-6 0a9 9 0 1 1 1 7',step:'M6 5v14l10-7zM19 5v14',play:'M6 4v16l13-8z',pause:'M6 4h4v16H6zM15 4h4v16h-4z',close:'M6 6l12 12M6 18 18 6'
}
function icon(name){return '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="'+(['play','pause','step'].includes(name)?'currentColor':'none')+'"><path d="'+icons[name]+'"/></svg>'}
function pixel(n){
 const c=Art.canvas(24,24),b=(...a)=>Art.box(c,...a)
 const tan='#fcdb88',orange='#ed9340',ink='#382622',mint='#69d8b2',blue='#5ab6ea'
 if(['town','city','village','birth','ruin'].includes(n)){
   const k= n==='city'?.51:n==='town'?.68:1
   c.scale(k,k);Art.city(c,12/k,15/k,n==='city'?8500:n==='town'?4500:n==='ruin'?0:800,n==='city')
 }else if(n==='logo'){
   for(let j=0;j<3;j++){
     let y=15+j*3
     for(let i=0;i<23;i++)b(i,y+Math.round(Math.sin(i*.44+j*.6)),1,2,['#f9d272','#6dcfbf','#3e9ead'][j])
   }
   for(let x=7;x<=16;x++)b(x,3-Math.round(2*Math.sin((x-7)*.36)),1,10,'#ffc24f')
   for(let i=0;i<2;i++)for(let x=0;x<16;x++){
     let h=Math.max(0,7-Math.abs(x-7))+i*3
     b(x+i*8,16-h,1,h,i?'#629664':'#72b283')
     b(x+i*8,16-h,1,1,'#e2d888')
   }
   for(let j=0;j<8;j++)b(10+Math.round(3*Math.sin(j*.8)),10+j,2+Math.floor(j*.5),1,'#9bebdc')
 }else if(n==='people'||n==='loss'){
   for(let [x,y,color] of [[3,10,blue],[15,10,'#e59b4c'],[9,12,mint]]){
     b(x-2,y,10,7,ink);b(x-1,y,8,6,color);b(x,y-6,6,6,'#bb6c3c');b(x+1,y-5,5,5,tan);b(x,y-7,6,2,ink);b(x-1,y-6,3,4,ink);b(x+4,y-4,1,1,ink)
   }
 }else if(n==='graph'){
   for(let i=0;i<3;i++){b(2+i*7,13-i*5,5,8+i*5,[mint,tan,blue][i]);b(2+i*7,13-i*5,5,2,'#fff7c7')}
 }else if(n==='scroll'){
   b(5,3,15,18,'#c27e3e');b(6,3,12,16,tan);b(4,2,17,4,orange);b(5,2,15,2,'#ffefa3');b(2,18,15,4,orange);b(3,18,13,2,tan)
   for(let j=0;j<3;j++)b(8,8+j*3,8-j,1,'#99532b')
 }else if(n==='farm'){
   for(let j=0;j<7;j++){
     let w=1+j*1.6
     b(12-w,10-j,Math.round(w*2),12,'#9b5e2c')
   }
   for(let j=0;j<10;j++)for(let i=0;i<10;i++)b(11+i-j,2+Math.floor((i+j)*.75),3,2,[tan,'#f3b33e','#91b73a','#bce054'][Math.floor(i/3)%4])
 }else if(n==='dry'){
   b(8,7,9,10,orange);b(7,8,11,8,tan)
   for(let j=0;j<8;j++)b(11+9*Math.cos(j*.785),11+9*Math.sin(j*.785),3,3,orange)
 }else{
   for(let j=0;j<3;j++)for(let i=2;i<22;i++)b(i,7+j*5+Math.round(1.4*Math.sin(i*.68+j)),1,3,[mint,blue,'#478ed6'][j])
 }
 return c.canvas
}
document.querySelectorAll('[data-art]').forEach(el=>el.append(pixel(el.dataset.art)))
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const render=Art.renderer($('world')), flags={label:true,farm:true,road:true}, cam={}
let world,tick=0,playing=false,speed=1,timer,selected=-1,filter=0,lastLog='',pinned=false
const frame=()=>world.frames[tick],mobile=()=>innerWidth<=900
function fit(){
 const c=$('world'), w=c.clientWidth,h=c.clientHeight
 const right=pinned||mobile()?0:document.querySelector('aside').offsetWidth+25
 const bottom=mobile()?20:$('controls').closest('footer').offsetHeight+26
 const scale=Math.min((w-right)/630,(h-bottom)/388)
 cam.scale=Math.max(.53,scale);cam.zoom=1;cam.x=mobile()?292:305;cam.y=198;cam.right=right;cam.bottom=bottom
 c.width=w*2;c.height=h*2;map()
}
function map(){
 const f=frame(), c=$('world'),z=cam.scale*cam.zoom
 const cx=River.clamp(cam.x+cam.right/2/z,-280+c.clientWidth/2/z,1020-c.clientWidth/2/z)
 const cy=River.clamp(cam.y+cam.bottom/2/z,-200+c.clientHeight/2/z,640-c.clientHeight/2/z)
 const points=render(world,f,{z:z*2,cx,cy},flags,selected)
 const labels=$('labels');labels.replaceChildren()
 for(let s of points){
   const btn=document.createElement('button')
   btn.className='place '+(!s.pop?'ruin':s.pop===f.largest&&s.pop>=7500?'chief':s.pop<2200?'small':'')
   btn.textContent=s.name+(s.pop?'':'遗址')
   btn.setAttribute('aria-label',s.name+'兴衰史')
   const h=(s.pop>=2200?10:6)*z
   btn.style.left=s.left/2+'px';btn.style.top=(s.top/2+h)+'px'
   btn.style.setProperty('--hit',h+Math.max(18,z*(s.pop>=7500?27:15))+'px')
   if(!flags.label){btn.style.opacity=0;btn.style.width=36*z+'px';btn.style.height='3px'}
   btn.onclick=()=>historyOf(s.id)
   labels.append(btn)
 }
 const w=$('weather')
 w.hidden=!f.dry&&!f.flood&&!world.events.some(e=>e.kind==='shift'&&e.year===f.year)
 w.textContent=f.dry?'大旱 · 灌溉不足':f.flood?'洪水 · 沿岸受灾':'改道 · 新河床形成'
}
const teal='#5ee3bc',gold='#ffcb70'
function chart(c,data,keys){
 const w=c.clientWidth,h=c.clientHeight
 if(!w||!h)return
 c.width=w*2;c.height=h*2
 const g=c.getContext('2d'), left=36,top=10,dx=w-72,dy=h-34
 g.scale(2,2);g.font='11px Arial,sans-serif';g.lineJoin='round'
 let caps=keys.map(k=>{
   let peak=Math.max(100,...data.map(a=>a[k])),u=peak>3000?1000:100
   return Math.ceil(peak/(4*u))*4*u
 })
 const short=v=>v>=1000?+(v/1000).toFixed(1)+'k':String(v)
 for(let j=0;j<=4;j++){
   let y=top+dy*j/4
   g.setLineDash([3,4]);g.strokeStyle='#425264';g.beginPath();g.moveTo(left,y);g.lineTo(left+dx,y);g.stroke()
   for(let i=0;i<2;i++){
     g.textAlign=i?'left':'right';g.fillStyle=i?'#e4c58b':'#98cfc4'
     g.fillText(short(caps[i]*(4-j)/4),i?w-31:30,y+4)
   }
   g.textAlign='center';g.fillStyle='#afbdcc'
   g.fillText(Math.round((data[0].year+(data.at(-1).year-data[0].year)*j/4)/10)*10,left+dx*j/4,h-5)
 }
 g.setLineDash([])
 keys.forEach((k,i)=>{
   const color=i?gold:teal
   g.beginPath()
   let x,y
   data.forEach((a,j)=>{
     x=left+dx*j/Math.max(1,data.length-1);y=top+dy*(1-a[k]/caps[i]);g.lineTo(x,y)
   })
   g.strokeStyle=color;g.lineWidth=2;g.stroke()
   const grad=g.createLinearGradient(0,top,0,top+dy)
   grad.addColorStop(0,color+'38');grad.addColorStop(1,color+'02')
   g.lineTo(x,top+dy);g.lineTo(left,top+dy);g.closePath();g.fillStyle=grad;g.fill()
   g.beginPath();g.arc(x,y,3,0,7);g.fillStyle=color;g.fill()
 })
}
const disasters=['dry','shift','flood']
function eventRow(e,click=true){
 let row=document.createElement(click?'button':'div');row.className='event'
 row.innerHTML='<i></i><div><b>'+e.year+' 年</b>'+e.title+'<p>'+e.detail+'</p></div>'
 row.firstChild.append(pixel(e.kind))
 if(click)row.onclick=()=>{pause();seek(e.year/10);if(e.id!=null)historyOf(e.id);else $('map').scrollIntoView({block:'nearest'})}
 return row
}
function journal(){
 const count=frame().eventCount, key=count+'-'+filter
 if(lastLog===key)return
 lastLog=key
 const events=world.events.slice(0,count).reverse().sort((a,b)=>b.year-a.year||Number(a.id!=null)-Number(b.id!=null)).filter(e=>filter===0||(filter===1?e.id==null:e.id!=null))
 $('events').replaceChildren(...events.map(e=>eventRow(e)))
 if(!events.length)$('events').textContent='此时尚无相关记录'
 $('events').scrollTop=0
}
function seek(t){
 tick=River.clamp(Math.round(t),0,300)
 let f=frame()
 $('population').textContent=fmt(f.pop);$('cities').textContent=f.cities
 $('farms').innerHTML=fmt(f.fields)+'<em>公顷</em>'
 $('year').textContent=fmt(tick*10)
 $('scrub').value=tick;$('scrub').style.setProperty('--p',tick/3+'%')
 $('scrub').setAttribute('aria-valuetext',f.year+'年')
 $('marks').querySelectorAll('button').forEach(el=>el.style.opacity=el.value<=tick?1:.38)
 map();chart($('chart'),world.frames.slice(0,tick+1),['pop','largest']);journal()
 if(tick>=300)pause()
}
function pause(){
 clearInterval(timer);playing=false
 $('play').innerHTML=icon('play');$('play').ariaLabel='播放'
}
function play(){
 pause();if(tick===300)seek(0)
 playing=true;$('play').innerHTML=icon('pause');$('play').ariaLabel='暂停'
 timer=setInterval(()=>seek(tick+1),500/speed)
}
function generate(seed,t){
 pause();lastLog='';filter=0;setFilter()
 world=River.simulate(seed);$('seed').value=seed;selected=-1
 const url=new URL(location.href);url.searchParams.set('seed',seed);url.searchParams.delete('year')
 if(t!==150)url.searchParams.set('year',t*10)
 try{history.replaceState(null,'',url)}catch{}
 $('marks').replaceChildren()
 for(let e of world.events.filter(e=>disasters.includes(e.kind))){
   let m=document.createElement('button')
   m.className=e.kind;m.title=e.year+' 年 · '+e.title;m.ariaLabel=m.title;m.value=e.year/10
   m.style.left=e.year/30+'%';m.onclick=()=>{pause();seek(m.value)}
   $('marks').append(m)
 }
 tick=t;fit();seek(t)
}
function dialog(html){
 pause()
 const d=$('details');d.innerHTML=html
 d.querySelector('.heading').insertAdjacentHTML('beforeend','<button aria-label="关闭">'+icon('close')+'</button>')
 d.querySelector('button').onclick=()=>d.close()
 d.showModal()
 return d
}
function historyOf(id){
 selected=id;map()
 const s=frame().sites[id],data=world.frames.slice(s.year/10,tick+1).map(f=>({...f.sites[id],year:f.year}))
 const peak=data.reduce((a,b)=>a.pop>=b.pop?a:b)
 const d=dialog('<div class="heading"><i></i><h2>'+s.name+' · '+River.rank(s.pop)+'</h2></div>'+
 '<p>始建于 '+s.year+' 年　选址评分 '+Math.round(s.score*100)+' / 100<br>第 '+frame().year+' 年人口 <b>'+fmt(s.pop)+'</b>　灌溉农田 '+fmt(s.fields)+' 公顷<br>历史峰值 <b>'+fmt(peak.pop)+'</b> 人（'+peak.year+' 年）<br>当前承载上限 '+fmt(s.cap)+' 人</p>'+
 '<div class="keys"><span>人口</span><span>承载上限</span></div><canvas class="plot"></canvas><div id="history"></div>')
 d.querySelector('i').append(pixel(s.pop>=7500?'city':s.pop?'town':'ruin'))
 const end=data.find(a=>!a.pop)?.year??Infinity
 const ev=world.events.slice(0,frame().eventCount).filter(e=>e.id===id||(
   e.year>=s.year&&e.id==null&&e.year<=end&&
   (e.kind!=='flood'||Math.abs(world.frames[e.year/10].floodX-s.x)<133)))
 $('history').append(...ev.reverse().map(e=>eventRow(e,false)))
 chart(d.querySelector('canvas.plot'),data,['pop','cap'])
}
$('details').onclose=()=>{selected=-1;map()}
$('details').onclick=e=>{if(e.target===$('details')){
 const r=e.target.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()
}}
$('help').onclick=()=>dialog('<div class="heading"><h2>大河文明 · 模拟说明</h2></div><p>每步推进十年，共三千年。按空格播放或暂停，方向键逐步查看。点击地名或建筑查看兴衰史。拖动地图平移，用滚轮或 ＋／－ 缩放。</p><p><b>聚落与资源</b><br>居民按水源、肥力和交通选址。开渠扩田可提高承载上限。人口达到 2,200 成为城镇，达到 7,500 成为城市。星标表示人口最多的城市。</p><p><b>读图</b><br>趋势图左轴为总人口，右轴为最大城市人口（尚未形成城市时为零），k 代表千人。点击曲线、日志或时间轴上的菱形可回看年份。蓝色为洪水，橙色为干旱，紫色为改道。</p><p>输入种子并回车生成流域。链接按钮复制当前年份与种子。此模型用于探索虚构文明。</p>')
$('scrub').oninput=e=>{pause();seek(+e.target.value)}
$('play').onclick=()=>playing?pause():play()
$('step').onclick=()=>{pause();seek(tick+1)}
$('reset').onclick=()=>{pause();seek(0)}
$('speed').onclick=()=>{speed=speed===8?1:speed*2;$('speed').textContent=speed+'×';if(playing)play()}
$('seedForm').onsubmit=e=>{e.preventDefault();const s=$('seed').value.trim();if(s){generate(s,0);$('seed').blur();play()}}
$('dice').onclick=()=>{generate(String(Math.floor(100000+Math.random()*900000)),0);play()}
$('share').onclick=async()=>{
 const u=new URL(location.href);u.searchParams.set('seed',world.seed);u.searchParams.set('year',frame().year)
 try{history.replaceState(null,'',u)}catch{}
 try{await navigator.clipboard.writeText(u.href);$('toast').textContent='已复制种子与年份链接';$('toast').hidden=false;setTimeout(()=>$('toast').hidden=true,2300)}
 catch{prompt('复制种子与年份链接',u.href)}
}
function setFilter(){$('filter').innerHTML=['全部','自然','聚落'][filter]+icon('down')}
$('filter').onclick=()=>{filter=(filter+1)%3;setFilter();journal()}
$('collapse').onclick=()=>{pinned=true;document.querySelector('aside').hidden=true;$('expand').hidden=false;fit()}
$('expand').onclick=()=>{pinned=false;document.querySelector('aside').hidden=false;$('expand').hidden=true;fit();seek(tick)}
$('layers').onclick=()=>$('options').hidden=!$('options').hidden
$('options').onchange=e=>{flags[e.target.value]=e.target.checked;map()}
$('home').onclick=fit
function zoom(k){cam.zoom=River.clamp(cam.zoom*k,1,3);map()}
$('plus').onclick=()=>zoom(1.25);$('minus').onclick=()=>zoom(.8)
const c=$('world')
let drag
c.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.12:1/1.12)}
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,cam.x,cam.y]}
c.onpointermove=e=>{
 if(!drag)return
 let z=cam.scale*cam.zoom
 cam.x=River.clamp(drag[2]-(e.clientX-drag[0])/z,40,580)
 cam.y=River.clamp(drag[3]-(e.clientY-drag[1])/z,30,370);map()
}
c.onlostpointercapture=()=>drag=null
const indexAt=e=>Math.round(tick*River.clamp((e.offsetX-36)/($('chart').clientWidth-72)))
$('chart').onclick=e=>{pause();seek(indexAt(e));$('tip').hidden=true}
$('chart').onmousemove=e=>{
 const f=world.frames[indexAt(e)],tip=$('tip')
 tip.hidden=false;tip.style.left=e.offsetX>150?'5px':'48%'
 tip.innerHTML=f.year+' 年<br>总人口 '+fmt(f.pop)+'<br>最大城市 '+fmt(f.largest)
}
$('chart').onmouseleave=()=>$('tip').hidden=true
window.onkeydown=e=>{
 if($('details').open||e.target.matches('input')||e.target.matches('button')&&e.code==='Space')return
 if(e.code==='Space'){e.preventDefault();$('play').click()}
 if(['ArrowRight','ArrowLeft'].includes(e.key)){pause();seek(tick+(e.key==='ArrowLeft'?-1:1))}
}
window.onresize=()=>{
 if(mobile()&&pinned){pinned=false;document.querySelector('aside').hidden=false;$('expand').hidden=true}
 fit();seek(tick)
 if(selected>=0&&$('details').open)historyOf(selected)
}
$('ticks').innerHTML=Array.from({length:7},(_,j)=>'<span>'+j*500+'</span>').join('')
const params=new URLSearchParams(location.search)
generate(params.get('seed')?.trim().slice(0,40)||'142857',params.has('year')?River.clamp(Math.round(Number(params.get('year'))/10)||0,0,300):150)
