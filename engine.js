// 共用同一引擎，浏览器可直接用 file:// 打开，Node 可独立复算。
const River = (() => {
  const clamp = (x,a=0,b=1) => Math.max(a, Math.min(b,x))
  function random(seed) {
    let h = 2166136261
    for (const c of String(seed)) h = Math.imul(h ^ c.codePointAt(0),16777619)
    return () => {
      h = (h + 0x6d2b79f5) | 0
      let t = Math.imul(h ^ h>>>15, 1|h)
      t ^= t + Math.imul(t ^ t>>>7, 61|t)
      return ((t ^ t>>>14)>>>0)/4294967296
    }
  }
  function terrain(seed) {
    const r = random(seed+'/land'), a = r()*6.28, b = r()*6.28, c = r()*6.28
    const {sin, cos} = Math
    function coast(y) {
      return 678-y*.19+18*sin(y/34+c)+8*cos(y/13+a)+3*sin(y/4)
    }
    function river(x) {
      return 105+.325*x+46*sin(x/54+a)+19*cos(x/25+b)+4*sin(x/12+c)
    }
    function soil(x,y) {
      return clamp(.61+.19*sin(x/70+b)+.15*cos(y/36+a)+.14*sin((x+y)/41+c),.2,1)
    }
    const branches = [125+r()*55, 265+r()*58,427+r()*60].map((x,i)=>({
      x, y:river(x), sign:i===1 ? 1 : -1, twist:r()*6.28
    }))
    function channels(shifts) {
      const main = []
      for(let x=-320;x<=795;x+=2) {
        let y=river(x)
        for(const s of shifts) {
          let k=(x-s.x)/s.span
          if(Math.abs(k)<1) y+=s.amp*(1+cos(k*Math.PI))*.5
        }
        main.push({x,y,w:clamp(5+x*.012,4,14)})
      }
      const tribs=branches.map(({x,sign,twist},i)=>{
        let y=main[Math.round((x+320)/2)].y
        return Array.from({length:265},(_,j)=>({
          x:x-j*.58+21*(sin(j/18+twist)-sin(twist))+6*sin(j/7),
          y:y+sign*j*2, w:Math.max(1,4-j*.023)
        }))
      })
      return [main,...tribs]
    }
    return {a,b,c,coast,soil,channels}
  }
  function nearest(lines,x,y) {
    let best=Infinity, point
    for(const line of lines) for(const p of line) {
      if(Math.abs(p.x-x)>best+16 || Math.abs(p.y-y)>best+16)continue
      const d=Math.sqrt((p.x-x)**2+(p.y-y)**2)-p.w
      if(d<best){best=d;point=p}
    }
    return {d:best,point}
  }
  const rank = p => p===0?'遗址':p<2200?'聚落':p<7500?'城镇':'城市'
  const reach = x => x<220?'上游':x<410?'中游':'下游'
  function score(d,soil,trade) {
    if(d<14 || d>52) return 0
    return (.42*soil+.38*Math.exp(-Math.abs(d-27)/21)+.2*trade)*(d<20?.78:1)
  }
  function capacity(s,tech) {
    return Math.floor((260+s.fields*(4+3*s.soil)*tech+s.trade*1050)*s.water*s.damage)
  }
  function simulate(seed, options={}) {
    const land=terrain(seed), rng=random(seed+'/history'), weather=random(seed+'/weather')
    const sites=[], shifts=[], events=[], frames=[], paths=[land.channels([])]
    let lines=paths[0], next=0, dryUntil=-1, wetUntil=-1, floodX=-999, intensity=0
    const names=[...'云青洛安临宁梁沧白金平江石永玉阳风丰海松曲清赤西东新岚柳苍衡澄长锦南昭北灵湖夏渔秋丰'].map((c,i)=>c+'川陵阳津州邑城渡原安都浦关泽平江京口湾野宁溪洛台山河林洲泉谷沙水海淮岸亭源岭桥乡郡港'[i])
    for(let i=names.length-1;i>0;i--) {
      const j=Math.floor(rng()*(i+1)); [names[i],names[j]]=[names[j],names[i]]
    }
    const years={flood:16+Math.floor(weather()*17),dry:41+Math.floor(weather()*14),shift:75+Math.floor(weather()*24)}
    for(let tick=0;tick<=300;tick++) {
      const year=tick*10, tech=1+tick*.0035
      const log=(kind,title,detail,id)=>events.push({year,kind,title,detail,id})
      let hazard=''
      if(options.events) hazard=options.events[year]||''
      else for(const k of ['shift','dry','flood'])if(tick>=years[k] && tick>dryUntil+3 && tick>wetUntil+3){
        hazard=k
        years[k]=tick+({shift:86,dry:51,flood:36}[k])+Math.floor(weather()*18)
        break
      }
      if(hazard==='dry'){
        dryUntil=tick+5+Math.floor(weather()*5)
        intensity=.41+weather()*.21
        log('dry','流域大旱','降水锐减，灌溉供水下降 '+Math.round(intensity*100)+'%')
      }
      if(hazard==='flood'){
        const active=sites.filter(s=>s.pop)
        floodX=active.length ? active[Math.floor(weather()*active.length)].x : 320
        wetUntil=tick+2
        log('flood',reach(floodX)+'洪水','河水漫堤，沿岸农田受损')
      }
      if(hazard==='shift'){
        const x=165+Math.floor(weather()*310), y=lines[0][Math.round((x+320)/2)].y
        shifts.push({x,span:94+weather()*56,amp:(y>195?-1:1)*(70+weather()*40)})
        lines=land.channels(shifts)
        paths.push(lines)
        log('shift',reach(x)+'河道改道','新河床形成，沿岸水源重新分布')
      }
      const dry=tick<=dryUntil, flood=tick<=wetUntil
      if(tick===dryUntil+1 && tick) log('rain','旱情缓解','雨水回归，农田逐步复耕')
      if(tick>=next && !dry && !flood && !hazard && sites.length<25){
        let best=0, choice
        for(let j=0;j<215;j++){
          const x=Math.round(40+rng()*535), y=Math.round(52+rng()*280)
          if(x>land.coast(y)-31)continue
          const gap=Math.min(...sites.map(s=>Math.hypot(s.x-x,s.y-y)))
          if(gap<Math.max(76,125-tick*.23))continue
          const {d}=nearest(lines,x,y)
          const soil=land.soil(x,y), trade=(x/640*.35+(Math.abs(lines[0][Math.round((x+320)/2)].y-y)<61?.45:0)+rng()*.2)
          let value=score(d,soil,trade)
          if(value>best){best=value;choice={x,y,soil,trade}}
        }
        if(choice){
          const id=sites.length, name=names[id]
          const site={...choice,id,name,year,pop:175+Math.floor(210*rng()),damage:1,fields:56,score:best,
            land: Math.round((550+1750*rng())*(.55+choice.soil*.55)), milestones:0}
          sites.push(site)
          log('birth',name+'建村',reach(site.x)+'河岸出现新的聚落',id)
          next=tick+9+Math.floor(9*rng())
        }else next=tick+4
      }
      for(const s of sites){
        if(!s.pop)continue
        const {d,point}=nearest(lines,s.x,s.y)
        const before=s.pop
        s.d=d; s.source=point
        s.water=clamp(1-(d-28)/56,.03,1)*(dry?1-intensity:1)
        s.damage=Math.min(1,s.damage+.065)
        if(hazard==='flood' && Math.abs(s.x-floodX)<133 && d<45){
          const loss=.18+.42*clamp(1-d/45)
          s.fields=Math.floor(s.fields*(1-loss*.85))
          s.pop=Math.floor(s.pop*(1-loss))
          s.damage=.62
        }
        const allowed=s.land*clamp(.26+tick*.004)*s.water
        s.fields=Math.max(0,Math.floor(s.fields+Math.min(10+s.pop*.014,(allowed-s.fields)*.18)))
        s.cap=capacity(s,tech)
        const growth=.12+.072*s.soil+.06*s.trade
        s.pop=Math.min(s.cap,Math.round(s.pop*(1+growth*(1-s.pop/Math.max(1,s.cap)))))
        if(d<2 || d>78 || s.pop<40){s.pop=s.cap=s.fields=0;log('ruin',s.name+'废弃',d<2?'聚落被新河道淹没':'水源不足，居民迁离',s.id)}
        else if(s.pop<before*.74) log('loss',s.name+'人口锐减','人口减少 '+Math.round(100*(1-s.pop/before))+'%',s.id)
        else if(s.pop>=7500 && s.milestones<2){s.milestones=2;log('city',s.name+'兴起','人口突破 7,500，发展为城市',s.id)}
        else if(s.pop>=2200 && !s.milestones){s.milestones=1;log('town',s.name+'扩建','聚落发展为城镇',s.id)}
        if(!s.irrigated && s.fields>=500){s.irrigated=true;log('farm',s.name+'开渠','灌溉农田扩展至 500 公顷',s.id)}
      }
      const active=sites.filter(s=>s.pop>0)
      if(hazard && tick){
        const e=events.find(e=>e.year===year&&e.kind===hazard)
        const losses=sites.filter(s=>s.pop<frames[tick-1].sites[s.id]?.pop)
        if(hazard==='flood') e.detail='河水漫堤，'+losses.length+' 处聚落人口下降'
        if(hazard==='shift') e.detail='水源改变，'+losses.length+' 处聚落人口下降'
      }
      const sum=k=>active.reduce((a,s)=>a+s[k],0)
      frames.push({year,sites:sites.map(s=>({...s})),pop:sum('pop'),fields:sum('fields'),
        cities:active.filter(s=>s.pop>=7500).length,largest:Math.max(0,...active.filter(s=>s.pop>=7500).map(s=>s.pop)),
        course:shifts.length,flood,dry,floodX,eventCount:events.length})
    }
    return {seed,land,paths,frames,events,shifts}
  }
  return {simulate,random,nearest,rank,score,capacity,clamp}
})()
if(typeof module!=='undefined')module.exports=River
