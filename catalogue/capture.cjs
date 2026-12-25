const fs=require('node:fs'),{pathToFileURL}=require('node:url'), sharp=require('sharp'),{chromium}=require('playwright');
const read=p=>fs.readFileSync(p,'utf8'),write=(p,x)=>fs.writeFileSync(p,x);
const patch=(p,fn)=>write(p,fn(read(p)));
const shot='shots/';
(async()=>{
fs.mkdirSync(shot,{recursive:true});fs.mkdirSync('public',{recursive:true});
for(const folder of ['js','css'])fs.cpSync('../'+folder,'public/'+folder,{recursive:true});

patch('public/js/main.js',s=>s.replace('const foldSlider =','window.film={scene3d,workbench,exporter}; const foldSlider ='));
patch('public/js/viewer-3d.js',s=>s.replaceAll('this.rafId = requestAnimationFrame(this.animate);','').replace('antialias: true','preserveDrawingBuffer:true, antialias:true').replace('alpha: false','alpha:true').replaceAll('new Image();','window.trackImage();').replace('Math.min(window.devicePixelRatio || 1, 1.5)','1'));
write('public/index.html',read('../index.html').replace('</head>',`<script>
 window.pending=[];window.trackImage=()=>{const img=new Image();pending.push(img);return img};
 let seed=1977; Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 </script><style>
 *{animation:none!important;transition:none!important}
 body.cinema .app-shell,body.cinema .scroll-frame,body.cinema .desk-grain{display:none!important}
 body.cinema>#viewer-3d-mount{position:fixed!important;inset:0!important;width:1920px!important;height:1080px!important;z-index:10}
 #pulse{position:fixed;pointer-events:none;z-index:99999;width:95px;height:95px;border-radius:50%;border:4px solid #fff3ce;opacity:0}
 .curtain-inner{opacity:1!important;transform:none!important}
 </style></head>`).replace('</body>','<div id="pulse"></div><script src="director.js"></script></body>'));

write('public/director.js',"// Frame-accurate adapter for the original Three.js workbench.\nwindow.direct = (frame) => {\n const {scene3d:s,workbench:w,exporter:ex}=window.film;\n if(!s || s.failed) throw Error('WebGL initialization failed');\n const b=frame*96/1800, D=document, el=x=>D.getElementById(x);\n const clamp=x=>Math.max(0,Math.min(x,1)), phase=(start,len=1)=>clamp((b-start)/len);\n const ease=t=>t*t*(3-2*t), ramp=(a,len=1)=>ease(phase(a,len));\n const ui=(b>=32&&b<40)||(b>=104&&b<108)||(b>=120&&b<128);\n const inspect=b<32||(b>=104&&b<120)||b>=136;\n const souvenir=b>=120&&b<136, hero=b<8||b>=136;\n const node=el('viewer-3d-mount');\n if(ui && node.parentNode===D.body)el('viewer-3d-stage').prepend(node);\n if(!ui && node.parentNode!==D.body)D.body.appendChild(node);\n D.body.classList.toggle('cinema',!ui);\n D.body.classList.toggle('mode-inspect',inspect);\n el('opening-curtain').style.display=b>=32&&b<35?'flex':'none';\n el('bookmark-modal').classList.toggle('open',souvenir&&b<128);\n el('repair-overlay').classList.toggle('hidden',inspect);\n el('inspect-overlay').classList.toggle('hidden',!inspect);\n el('mode-repair-btn').classList.toggle('active',!inspect);\n el('mode-inspect-btn').classList.toggle('active',inspect);\n el('toast').style.display='none';\n if(b>=34&&b<35){\n const c=el('curtain-enter-btn').getBoundingClientRect();\n const p=el('pulse');p.style.left=(c.x+c.width/2)+'px';p.style.top=(c.y+c.height/2)+'px';p.style.opacity=1-phase(34,1);p.style.transform='translate(-50%,-50%) scale('+(.3+ramp(34,1))+')';\n }else el('pulse').style.opacity=0;\n if(souvenir) {\n   const sig=b<122?'长安书生':'长安护卷人'.slice(0,Math.min(5,1+Math.floor((b-122)*4)));\n   const seal=b<124?'护卷留芳':'惜纸如金';\n   el('bm-signature').value=sig; el('bm-seal').value=seal;\n   ex.state.signature=sig; ex.state.sealText=seal;\n   const chip=el('bm-blessing-chips').children[b<126?0:1];\n   if(ex.state.blessing!==chip.textContent)chip.click();\n   ex.render();\n   if(b>=128)return;\n }\n const ready=b<32||b>=100;\n const step=ready?3:b<56?0:b<72?1:b<88?2:3;\n w.step=step; w.completed=[0,1,2,3].map(i=>ready||i<step);\n w.showGuides=!inspect&&b<100; w.textureDirty=true;\n w.sealStamped=ready&&b>=100; w.sealStampAnim=ramp(100,.3);\n w.revealSweep=b>=100&&b<104?(b-100)*.36:-1;\n w.pressProgress=ready?1:phase(89,6);\n w.creaseHealth=[0,1,2,3,4].map(i=>ready?0:1-ramp(57+2.5*(4-i),2));\n w.dampSpots=[];\n w.holes.forEach((h,i)=>{\n   let t=b-73-i*4;\n   h.state=ready||t>=2.5?'pasted':t>=0?'placed':'open';\n   h.anim=ready?1:clamp(t*2.7);h.paste=clamp((t-1)/1.5);\n });\n let x=600,y=380,press=true;\n if(step===0){\n   const t=phase(41,12.5)*10, i=Math.min(9,Math.floor(t)), u=t-i;\n   const path=(n,r)=>[60+120*n,70+620*(n%2?1-ease(r):ease(r))];\n   [x,y]=path(i,u); x+=120*ease(clamp((u-.84)/.16))*(i<9?1:0);\n   if(!w.savedDust){w.savedDust=D.createElement('canvas');w.savedDust.width=1200;w.savedDust.height=760;w.savedDust.getContext('2d').drawImage(w.dustCanvas,0,0)}\n   const c=w.dustCtx;c.clearRect(0,0,1200,760);c.drawImage(w.savedDust,0,0);\n   c.save();c.globalCompositeOperation='destination-out';c.lineWidth=146;c.lineCap='round';c.strokeStyle='#000';\n   if(t>0){for(let j=0;j<=i;j++){\n     c.beginPath();c.moveTo(60+j*120,j%2?760:0);\n     c.lineTo(60+j*120,j<i?(j%2?0:760):y);c.stroke();\n   }}c.restore();\n   w.dustGrid.fill(0);w.dustGrid.fill(1,0,Math.round(t*24));\n }else if(step===1){\n   const t=phase(57,12.5)*5,i=Math.min(4,Math.floor(t)),u=t-i;\n   x=200*(5-i)-(i<4?200:0)*ease(clamp((u-.78)/.22));y=90+580*(i%2?1-ease(u):ease(u));\n   for(let n=0;n<24;n++){\n     let k=t-n*.025;if(k<0)break;\n     const j=Math.min(4,Math.floor(k));w.dampSpots.push({x:200*(5-j),y:90+580*(j%2?1-ease(k-j):ease(k-j)),r:60+n,life:(1-n/24)*.65})\n   }\n }else if(step===2){\n   const i=Math.min(3,Math.floor((b-72)/4)),h=w.holes[i],p=w.holes[Math.max(i-1,0)],u=b-72-4*i;\n   x=h.x+((i?p.x:120)-h.x)*(1-ease(clamp(u)))+Math.sin(clamp((u-1)/2.5)*Math.PI*2)*40;\n   y=h.y+((i?p.y:115)-h.y)*(1-ease(clamp(u)))+Math.sin(clamp((u-1)/2.5)*Math.PI)*24;\n   press=u>=1&&u<3.5;\n }else{\n   x=b<95?160+880*ramp(89,6):127+913*(1-ramp(95,4));\n   y=b<95?360:360+241*ramp(95,4);press=b<95||b>=100;\n }\n w.demoCursor={x,y,pressing:press,active:b>=40&&b<100.5};\n w.getActiveToolType=()=>b<56?'brush':b<72?'sprayer':b<88?((b-72)%4<1.6?'tweezers':'pasteBrush'):b<95?'weight':'seal';\n if(ui)w.emitState();\n s.mode=inspect?'inspect':'repair';\n s.setLightingMode(b>=16&&b<24||b>=116&&b<120?'raking':'warm');\n let fold=1,theta=0,phi=.43,r=7.4,ty=-.22;\n if(inspect){\n   if(hero){fold=.59+.12*ramp(b<8?0:136,8);theta=-.43+.56*ramp(b<8?0:136,8);r=7.9}\n   else if(b<16){fold=.83;theta=.58-.75*ramp(8,8);r=6.9}\n   else if(b<24){fold=.67;theta=-.48+.74*ramp(16,8);r=4.1+.65*ramp(16,8)}\n   else if(b<32){fold=.42+.39*ramp(24,8);theta=.42-.5*ramp(24,8);r=7.6}\n   else{fold=.62-.57*ramp(105,4)+.78*ramp(109,6);theta=.46-.94*ramp(104,14);r=8.2-1.8*ramp(108,3)+ramp(111,4)-2.6*ramp(116,4)}\n   phi=1.19+.12*Math.sin(b*.23);ty=1.56;\n   el('fold-slider').value=Math.round(fold*100);\n }else if(!ui){\n   phi=.26+.17*Math.cos((b-40)*Math.PI/16);\n   r=7.35-.8*ramp(40,14)+.8*ramp(54,2)-.62*ramp(57,10)+.62*ramp(69,3);\n   if(b>=72&&b<88){r=5.1+1.6*ramp(84,4);phi=.24}\n   if(b>=96){r=7.35-4*ramp(96,3.9)+3.4*ramp(101,3);phi=.27}\n }\n const mount=el('viewer-3d-mount');\n if(s.renderer.domElement.width!==mount.clientWidth||s.renderer.domElement.height!==mount.clientHeight)s.resize();\n s.camera.clearViewOffset();\n if(hero)s.camera.setViewOffset(1920,1080,-360,0,1920,1080);\n s.camera.fov=36;s.camera.updateProjectionMatrix();\n s.bookPose.rx=inspect?-.05:-Math.PI/2;s.bookPose.y=inspect?1.69:.08;\n s.applyFoldAndBuckle(fold);s.updateToolVisual();\n if(b>=95&&b<100)s.toolAnchor.position.y+=.62*(1-ramp(99.4,.6));\n w.updateFrame(frame*1000/30);s.liveTexture.needsUpdate=true;\n let tx=0,tz=0;\n if(b>=72&&b<88){tx=(x-600)*.0032*(1-ramp(84,4));tz=(y-380)*.002*(1-ramp(84,4))}\n if(b>=96&&b<104){const z=ramp(96,3.9)-ramp(101,3);tx=-2.12*z;tz=.85*z}\n s.camera.position.set(tx+r*Math.sin(phi)*Math.sin(theta),r*Math.cos(phi)+ty,tz+r*Math.sin(phi)*Math.cos(theta));\n s.camera.lookAt(tx,ty,tz);\n s.renderer.render(s.scene,s.camera);\n};");

for(const p of ['public/js/sutra-renderer.js','public/js/bookmark-export.js','public/js/restoration.js','public/css/style.css'])patch(p,s=>s.replaceAll('Noto Serif SC','Noto Serif CJK SC').replaceAll('PingFang SC','Noto Sans CJK SC'));
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
const page=await browser.newPage({viewport:{width:1920,height:1080},locale:'zh-CN'});
page.on('pageerror',e=>console.error(e.message));
await page.goto(pathToFileURL(process.cwd()+'/public/index.html').href);
await page.evaluate(async()=>{await Promise.all(window.pending.map(im=>im.decode()));await document.fonts.ready;window.direct(150);});
async function grab(name,options){
 const data=await page.evaluate(o=>{
 const {workbench:w,scene3d:s,exporter:e}=window.film;
 const {b=14,size=[2200,1300],p=1.28,t=.3,r=7,f=.62,y=1.64,x=0,z=0,light='warm',isolated=false,flat=false}=o;
 window.direct(b*18.75);
 if(o.get==='bookmark'){e.render();return e.canvas.toDataURL()}
 if(o.get==='leaf')return w.cleanCanvas.toDataURL();
 if(o.get==='base')return w.baseSutra.toDataURL();
 if(o.get==='dust')return w.dustCanvas.toDataURL();
 if(o.clean){w.completed=[true,true,true,true];w.creaseHealth.fill(0);w.holes.forEach(h=>{h.state='smoothed';h.anim=1});w.sealStamped=true;w.sealStampAnim=1;w.textureDirty=true;w.updateFrame(0);s.liveTexture.needsUpdate=true}
 s.setLightingMode(light);
 s.mode=flat?'repair':'inspect';s.bookPose.rx=flat?-Math.PI/2:-.04;s.bookPose.y=flat?.085:1.69;
 s.applyFoldAndBuckle(flat?1:f);
 if(o.tool){Object.assign(w.demoCursor,{x:o.tool[0],y:o.tool[1],pressing:true,active:true});w.getActiveToolType=()=>o.tool[2];}
 s.updateToolVisual();if(!o.tool)s.toolAnchor.visible=false;
 if(o.tool){s.toolAnchor.rotation.z=-.33;s.toolAnchor.rotation.x=-.42}
 if(o.tool?.[2]==='seal')s.toolAnchor.position.y+=.32;
 s.scene.background=isolated?null:new THREE.Color(0x282018);
 s.renderer.setClearColor(0x282018,isolated?0:1);
 s.scene.children.filter(m=>m.isMesh&&m.geometry.type==='BoxGeometry').forEach(m=>m.visible=!isolated);
 s.propsGroup.visible=!isolated;s.renderer.setSize(...size,false);
 s.camera.clearViewOffset();s.camera.aspect=size[0]/size[1];s.camera.fov=o.fov||36;s.camera.updateProjectionMatrix();
 s.camera.position.set(x+r*Math.sin(p)*Math.sin(t),r*Math.cos(p)+y,z+r*Math.sin(p)*Math.cos(t));s.camera.lookAt(x,y,z);
 s.renderer.toneMappingExposure=o.exp||1.12;
 s.renderer.render(s.scene,s.camera);return s.renderer.domElement.toDataURL();
 },options);const buf=Buffer.from(data.split(',')[1],'base64');write(shot+name+'.png',buf);console.log(name,buf.length);
}
await grab('bookmark',{get:'bookmark',b:122});
await grab('leaf',{get:'leaf',b:115});
await grab('before',{get:'leaf',b:40});
await grab('hero',{isolated:true,size:[3250,2950],t:-.43,p:1.26,r:8.55,f:.47,light:'raking',exp:1.45});
await grab('back',{isolated:true,size:[1700,2300],t:2.88,p:1.35,r:6.9,f:.065,light:'day'});
await grab('cover',{size:[1800,980],t:2.65,p:1.30,r:6.75,f:.03,light:'day'});
await grab('fan',{size:[1800,980],t:-.49,p:1.21,r:7.55,f:.56});
await grab('table',{size:[4100,1480],p:.92,t:-.25,r:6.35,y:.03,z:-.4,flat:true,clean:true,light:'raking',exp:1.42});
await grab('macro',{size:[1800,1300],p:1.12,t:.8,r:2.1,y:.04,x:-.85,z:.35,flat:true,light:'raking',exp:1.35});
await grab('flat',{size:[1800,980],p:.3,t:.01,r:7.05,flat:true,clean:true,y:.03,light:'day'});
for(const [i,b,tool] of [[1,46,[502,397,'brush']],[2,62,[620,405,'sprayer']],[3,76.86,[472,505,'tweezers']],[4,99.7,[127,600,'seal']]]){
 const x=(tool[0]/1200-.5)*6.24,z=(tool[1]/760-.5)*3.2;
 await grab('s'+i,{b,tool,flat:true,t:-.34,p:.84,r:i===4?3.35:4.5,x:x*.82,z:z-.1,y:.38,size:[1930,825],light:'warm',exp:1.18});
}
await page.close();
for(const [name,width,height,scale,inspect] of [['desk',1600,875,1.5,false],['phone',412,878,3,false],['view',412,878,3,true]]){
 const v=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale,locale:'zh-CN'});
 await v.goto(pathToFileURL(process.cwd()+'/public/index.html').href);
 await v.evaluate(async inspect=>{
   await Promise.all(window.pending.map(im=>im.decode()));await document.fonts.ready;
   const {workbench:w,scene3d:s}=window.film;
   if(inspect)document.querySelector('#mode-inspect-btn').click();
   window.direct((inspect?105:37)*18.75);s.resize();
   if(!inspect){window.direct(47*18.75);document.body.classList.remove('cinema');document.getElementById('viewer-3d-stage').prepend(document.getElementById('viewer-3d-mount'));w.emitState();}
   s.resize();s.applyModeCamera();
   s.renderer.setPixelRatio(window.devicePixelRatio);
   s.orbit.tTheta=inspect?-.35:0;s.targetFoldOpen=inspect?.61:1;
   for(const q of ['theta','phi','targetY','radius'])s.orbit[q]=s.orbit['t'+q.charAt(0).toUpperCase()+q.slice(1)];
   s.foldOpen=s.targetFoldOpen;s.bookPose.rx=s.bookPose.tRx;s.bookPose.y=s.bookPose.tY;
   s.animate(3000);
   document.querySelector('#toast').style.display='none';
 },inspect);
 await v.screenshot({path:shot+name+'.png'});await v.close();
}
await browser.close();
await sharp('../assets/qr-card.png').extract({left:200,top:342,width:500,height:500}).png().toFile(shot+'qr.png');
const files=['hero','back','cover','fan','table','macro','flat','s1','s2','s3','s4','leaf','desk','phone','view','bookmark'];
const mini=await Promise.all(files.map(async(n,i)=>({input:await sharp(shot+n+'.png').resize(340,240,{fit:'contain',background:'#423b34'}).flatten({background:'#423b34'}).jpeg().toBuffer(),left:i%4*340,top:Math.floor(i/4)*240})));
await sharp({create:{width:1360,height:960,channels:3,background:'white'}}).composite(mini).jpeg({quality:78}).toFile('captures.jpg');
})().catch(e=>{console.error(e);process.exit(1)});