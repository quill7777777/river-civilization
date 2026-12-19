// 原生像素图。地形按种子缓存，水道、农田和建筑随快照重绘。
const Art=(()=>{
 const {sin,cos,floor,round,abs,hypot}=Math, {clamp}=River
 function canvas(w,h){
   const c=document.createElement('canvas');c.width=w;c.height=h
   const g=c.getContext('2d');g.imageSmoothingEnabled=false
   return g
 }
 const box=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(round(x),round(y),w,h)}
 function stroke(g,pts,width,col,dash=[]){
   g.beginPath(); for(const p of pts)g.lineTo(round(p.x),round(p.y))
   g.lineWidth=width;g.lineJoin='round';g.lineCap='round';g.strokeStyle=col
   g.setLineDash(dash);g.stroke();g.setLineDash([])
 }
 function noise(seed){
   const rand=River.random(seed), n=Float32Array.from({length:65536},rand)
   const v=(x,y)=>n[(x+y*257)&65535]
   return (x,y,s)=>{
     x/=s;y/=s
     let i=floor(x),j=floor(y),a=x-i,b=y-j
     a*=a*(3-2*a);b*=b*(3-2*b)
     return (v(i,j)*(1-a)+v(i+1,j)*a)*(1-b)+(v(i,j+1)*(1-a)+v(i+1,j+1)*a)*b
   }
 }
 function tree(g,x,y,r,pine){
   const p=r()<.48?['#284e3c','#376739','#53893a','#88ad3e','#bacc56']:['#244e3b','#2c6a48','#438746','#78aa45','#a7c751']
   const h=6+floor(r()*6)
   box(g,x-3,y,9,2,'#33583480');box(g,x-1,y-4,2,5,'#664525')
   for(let i=0;i<h;i++){
     let w=pine?floor(i*.39)+[0,0,1,-1][i%4]:floor(Math.sqrt((h-i)*(i+1))*.82)
     w=Math.max(0,w+(r()<.24?1:0))
     box(g,x-w,y-h-2+i,2*w+1,1,p[0])
     if(i<h-1){
       box(g,x-w,y-h-2+i,Math.max(1,2*w-1),1,p[1])
       box(g,x-w,y-h-2+i,w+1,1,p[(i%4===0&&pine)?1:2])
       if(r()<.83)box(g,x-w,y-h-2+i,1+floor(r()*w),1,p[i<3?4:3])
     }
   }
 }
 function mountain(g,x,y,h,r,n){
   const warm=['#56554d','#79694e','#99835f','#bba077','#d9bc86','#f0d99c']
   for(let u=-h;u<=h;u++){
     let top=h-abs(u)*.98+(n(x+u,y,7)-.5)*h*.31+(n(x+u,y,2)-.5)*4
     for(let j=0;j<top;j++){
       let py=round(y-j), px=x+u
       if(j<abs(u)*.1+n(px,py,6)*7)continue
       let ridge=u+.26*j+sin(j*.21)*1.7
       let v=n(px+py*.45,py*.23,5)*.6+n(px,py,3)*.3+r()*.15
       let k=clamp(floor((ridge<5?1.65:-.65)+v*4.6-j%6*.035),0,5)
       let color=warm[k]
       if(j>h*(.67+.22*n(px,py,6)) && h>40)color=['#828997','#a6b3b1','#c9cdc1','#edeadc','#fff6db','#fffbea'][k]
       if(j<h*.33 && n(px,py,10)>j/h+.4)color=['#485739','#61713e','#829144','#9ca447','#bcc05a','#cacc62'][k]
       box(g,px,py,1,1,color)
     }
   }
 }
 const ox=280,oy=200,W=1300,H=840
 function background(world){
   const g=canvas(W,H), seed=world.seed, land=world.land
   const r=River.random(seed+'/map'), n=noise(seed)
   const palette=['#619349','#78a34a','#8ab24d','#9ebf52','#afc959','#bdd361','#c8d966','#d4dc70','#dedf7e','#e4d378']
   const img=g.createImageData(W,H)
   const colors=palette.map(c=>[1,3,5].map(j=>parseInt(c.slice(j,j+2),16)))
   for(let i=0;i<W*H;i++){
     const x=i%W,y=floor(i/W)
     let v=n(x,y,75)*.33+n(x,y,28)*.29+n(x,y,9)*.16+n(x,y,4)*.11+r()*.11
     let col=colors[clamp(floor(v*16-3),0,9)]
     let d=(r()-.5)*11
     for(let k=0;k<3;k++)img.data[i*4+k]=col[k]+d
     img.data[i*4+3]=255
   }
   g.putImageData(img,0,0);g.translate(ox,oy)
   for(let i=0;i<19000;i++){
     let x=r()*1000-ox,y=r()*H-oy
     const color=r()<.6?'#68893860':'#fff79790'
     box(g,x,y,2,1,color);box(g,x+2,y-2,1,2,color)
     if(r()<.18)box(g,x-1,y-1,1,1,r()<.4?'#ffedac':'#e9953f')
   }
   const objects=[]
   for(let i=0;i<14000;i++){
     let x=round(r()*1000)-ox,y=round(r()*H)-oy
     if(x>land.coast(y)-9)continue
     const density=.64*n(x,y,50)+.36*n(x,y,15)
     if(density<.58 && r()<.92)continue
     objects.push({x,y})
   }
   for(let [xc,yc,size] of [[65,58,70],[210,5,49],[414,24,52],[552,44,40],[49,326,79],[174,397,55],[447,425,75],[-95,200,58],[-100,465,74],[300,-83,65]]){
     xc+=r()*66-33;yc+=r()*32-16
     for(let i=0;i<21;i++){
       let x=round(xc+(r()-.5)*size*2.8),y=round(yc+(r()-.5)*size)
       let h=round(size*(.35+r()*.66)*(1-.38*abs(x-xc)/size))
       objects.push({x,y,h})
     }
   }
   objects.sort((a,b)=>a.y-b.y)
   for(let {x,y,h} of objects){
     if(h) mountain(g,x,y,h,r,n)
     else tree(g,x,y,r,n(x,y,65)>.5)
   }
   for(let y=-oy;y<H-oy;y++){
     let x=round(land.coast(y)+3*n(y,1,3))
     box(g,x-6,y,11,1,'#877438');box(g,x-5,y,11,1,'#dfb968');box(g,x-3,y,11,1,'#f9e69b')
     box(g,x,y,W,1,'#318cba');box(g,x,y,55+round(28*n(y,1,30)),1,'#299fbe')
     box(g,x,y,20+floor(n(y,1,12)*18),1,'#40bac6');box(g,x,y,8+floor(r()*3),1,'#6dd5cc')
     box(g,x,y,2+floor(r()*3),1,'#def6cf')
     for(let i=0;i<6;i++)box(g,x+r()*488,y,1+floor(r()*6),1,'#90e2dc70')
   }
   return g.canvas
 }
 function disk(g,x,y,r,c){
   for(let i=-r;i<=r;i++){
     const w=round(Math.sqrt(r*r-i*i));box(g,x-w,y+i,w*2+1,1,c)
   }
 }
 function water(world,base,frame){
   let g=canvas(W,H), r=River.random(world.seed+'water')
   g.drawImage(base,0,0);g.translate(ox,oy)
   if(frame.course){
     stroke(g,world.paths[frame.course-1][0].filter(p=>p.x<world.land.coast(p.y)),7,'#84744e88')
     stroke(g,world.paths[frame.course-1][0].filter(p=>p.x<world.land.coast(p.y)),3,'#afd3a080')
   }
   const lines=world.paths[frame.course].map(line=>line.filter(p=>p.x<world.land.coast(p.y)+2))
   const flow=(p)=>frame.dry?-.42*p.w:frame.flood?Math.max(0,1-abs(p.x-frame.floodX)/145)*16:0
   for(let [size,color] of [[6,'#86ac47'],[4,'#879040'],[3,'#ac823e'],[2,'#e2b55c'],[1,'#fae69b'],[0,'#97e5d0'],[-1,'#4ac8cc'],[-3,'#299ec9'],[-5,'#2587ba']]){
     for(let line of lines)for(let p of line){
       let w=round(p.w+size+flow(p)+(r()-.5)*1.4)
       if(w<1||p.x>world.land.coast(p.y)-size-3&&size>0)continue
       disk(g,p.x,p.y,w,color)
     }
   }
   for(let line of lines)for(let p of line){
     for(let i=0;i<p.w*.32;i++){
       let u=r()*6.28, d=(p.w+flow(p))*.92*r()
       box(g,p.x+cos(u)*d,p.y+sin(u)*d,1+floor(r()*4),1,r()>.8?'#b4eee0':'#6fd8e29c')
     }
   }
   if(frame.dry)box(g,-ox,-oy,W,H,'#ff99343d')
   return g.canvas
 }
 const parcelsByCourse=new WeakMap()
 function field(g,s,seed,lines,land){
   let r=River.random(seed+s.name)
   const dx=s.source.x-s.x,dy=s.source.y-s.y
   if(!parcelsByCourse.has(lines))parcelsByCourse.set(lines,new Map())
   const cache=parcelsByCourse.get(lines)
   let parcels=cache.get(s.id)
   if(!parcels){
   parcels=[]
   for(let i=-4;i<=4;i++)for(let j=-5;j<=5;j++){
     const x=i*10,y=j*7
     if(hypot(x,y)<10 || s.x+x>=land.coast(s.y+y)-7 || River.nearest(lines,s.x+x,s.y+y).d<6)continue
     parcels.push({x,y,d:hypot(x,y)+r()*17})
   }
   parcels.sort((a,b)=>a.d-b.d)
   for(let p of parcels)p.k=floor(r()*4)
   cache.set(s.id,parcels)
   }
   g.save();g.translate(s.x,s.y)
   for(let {x,y,k} of parcels.slice(0,Math.ceil(s.fields/46))){
     
     box(g,x-5,y-4,10,7,'#967036');box(g,x-5,y-4,9,6,['#ecb13c','#acc035','#ce942d','#81ab36'][k])
     for(let j=0;j<3;j++)box(g,x-5,y-4+2*j,9,1,['#ffdf60','#d9df4d','#fcbd45','#b8d648'][k])
     box(g,x-5,y-4,1,6,'#f8dc75')
   }
   if(s.irrigated){
     let p=[{x:0,y:0},{x:dx*.58,y:0},{x:dx*.58,y:dy},{x:dx,y:dy}]
     stroke(g,p,3,'#997437');stroke(g,p,1,'#63dbeb')
   }
   g.restore()
 }
 function house(g,x,y,h=5,w=5,blue=false){
   const b=(u,v,a,d,c)=>box(g,x+u,y+v,a,d,c)
   const ink='#482f27'
   b(-w,-h,w*2+1,h+1,ink);b(1-w,-h,w*2-1,h,'#c48447')
   b(1-w,1-h,w+1,h-1,'#ffe3a2');b(-1,2-h,2,h-1,ink)
   for(let i=3;i<w-1;i+=3)b(i,2-h,1,2,'#60372b')
   for(let j=4;j>=0;j--){
     let t=w+2-j
     b(-t,-h-j-1,2*t+1,2,ink)
     b(1-t,-h-j-1,2*t-1,1,blue?'#304e69':'#a23921')
     b(1-t,-h-j-1,t+1,1,blue?'#5984a0':'#ed6e32')
   }
   for(let i=-w;i<=w;i+=3)b(i,-h-2,1,2,blue?'#a5bec4':'#ffa33f')
   b(-w+2,-h-5,w*2-3,1,blue?'#bdc8b4':'#ffb94e')
   b(-w-2,-h-2,1,2,ink);b(w+2,-h-2,1,2,ink)
 }
 function city(g,x,y,pop,chief){
   const b=(u,v,a,d,c)=>box(g,u,v,a,d,c)
   const ink='#44332a'
   g.save();g.translate(round(x),round(y))
   if(!pop){
     for(let i=-6;i<8;i+=4){b(i,-abs(i),3,abs(i)+2,'#79644e');b(i,-abs(i),2,2,'#bfa685')}
   }else if(pop<2200){
     b(-9,0,21,4,'#69573090');house(g,-4,0,4,4);house(g,5,3,3,3)
   }else{
     let large=pop>=7500,w=large?18:13
     b(-w,-6,w*2+2,14,ink);b(-w+2,8,w*2,2,'#58402498')
     if(large){house(g,-11,-5,4,5,true);house(g,11,-5,4,5,true)}
     if(chief){
       b(0,-35,1,14,ink);b(1,-35,10,6,'#a2291d');b(1,-35,8,4,'#ff5025');b(1,-35,8,1,'#ffbf55')
     }
     house(g,0,large?-14:-7,large?7:5,large?7:6,large&&!chief)
     if(large)house(g,0,-7,5,9, !chief)
     house(g,-w+5,1,5,5);house(g,w-5,1,5,5)
     b(-w+1,0,w*2-1,7,'#967754');b(-w+1,0,w*2-1,5,'#dfc594')
     for(let i=1-w;i<w;i+=4){b(i,-2,3,3,ink);b(i,-1,2,2,'#ffe5ac');b(i+1,3,2,1,'#a98a6c')}
     house(g,0,7,7,6,chief);b(-2,3,5,5,ink);b(-1,2,3,2,ink)
     for(let i of [-w+1,w-1])house(g,i,6,5,3,!chief)
   }
   g.restore()
 }
 function boat(g,x,y){
   box(g,x-6,y+2,14,1,'#adeae4');box(g,x-6,y-1,13,2,'#543128');box(g,x-4,y,9,1,'#b1602d')
   box(g,x,y-11,1,11,'#65442d')
   for(let i=0;i<8;i++){box(g,x-1-floor(i*.54),y-10+i,1+floor(i*.54),1,'#fff4c2');box(g,x+1,y-9+i,1+floor(i*.45),1,'#f9cf81')}
 }
 function renderer(c){
   let base,world,cache=new Map()
   function draw(w,f,cam,flags,selected){
     if(world!==w){cache.clear();world=w;base=background(w)}
     const key=[f.course,f.dry,f.flood?f.floodX:''].join('-')
     if(!cache.has(key)){
       if(cache.size>=5)cache.delete(cache.keys().next().value)
       cache.set(key,water(w,base,f))
     }
     let g=c.getContext('2d')
     const z=cam.z, X=round(cam.cx-c.width/(2*z)),Y=round(cam.cy-c.height/(2*z))
     const layer=canvas(Math.ceil(c.width/z)+1,Math.ceil(c.height/z)+1)
     layer.translate(-X,-Y); layer.drawImage(cache.get(key),-ox,-oy)
     const live=f.sites.filter(s=>s.pop)
     if(flags.farm)for(let s of live)field(layer,s,w.seed,w.paths[f.course],w.land)
     if(flags.road)for(let s of live.slice(1)){
       let t=live.filter(a=>a.id<s.id).sort((a,b)=>hypot(s.x-a.x,s.y-a.y)-hypot(s.x-b.x,s.y-b.y))[0]
       if(!t||hypot(s.x-t.x,s.y-t.y)>192)continue
       const route=Array.from({length:45},(_,i)=>{
         let k=i/44,q=sin(k*Math.PI)*10
         return {x:s.x+(t.x-s.x)*k+q*cos(k*10+s.id),y:s.y+(t.y-s.y)*k+q*sin(k*7)}
       })
       stroke(layer,route,3,'#9c723b');stroke(layer,route,2,'#efc275');stroke(layer,route,1,'#fff097',[2,4])
     }
     if(!f.dry&&!f.flood)for(let i of [197,289,361,435]){
       let p=w.paths[f.course][0][i+floor(f.year/40)%41]
       if(!live.some(s=>hypot(s.x-p.x,s.y-p.y)<29))boat(layer,round(p.x),round(p.y))
     }
     for(let s of f.sites){
       if(s.id===selected){
         layer.strokeStyle='#fffaad';layer.lineWidth=2;layer.beginPath();layer.ellipse(s.x,s.y,26,14,0,0,7);layer.stroke()
       }
       city(layer,s.x,s.y,s.pop,s.pop===f.largest && s.pop>=7500)
     }
     g.imageSmoothingEnabled=false;g.drawImage(layer.canvas,0,0,layer.canvas.width*z,layer.canvas.height*z)
     return f.sites.map(s=>({...s,left:(s.x-X)*z,top:(s.y-Y)*z}))
   }
   return draw
 }
 return {renderer,city,canvas,box}
})()
