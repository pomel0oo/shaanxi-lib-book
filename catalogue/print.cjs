function layouts(){
const gold='#9E763B',pale='#E1C38D',green='#37695A',red='#A83226',ink='#231E1A',soft='#5B5248',paper='#F5EFE3';
const pos=(x,y,w,h)=>`position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;`;
const box=(x,y,w,h,css,html='')=>`<div style="${pos(x,y,w,h)}${css}">${html}</div>`;
const img=(src,x,y,w,h,css='')=>`<img src="${src.includes('.')?src:'shots/'+src+'.png'}" style="${pos(x,y,w,h)}object-fit:cover;${css}">`;
const txt=(s,x,y,sz,c=ink,css='',w=2180)=>box(x,y,w,sz*1.36,`font-size:${sz}px;line-height:1.36;color:${c};white-space:nowrap;${css}`,s);
const sans="font-family:'Noto Sans CJK SC',sans-serif;";
const center='text-align:center;',right='text-align:right;',bold='font-weight:700;';
const cap=(s,x,y,w,sz=27,c=soft,align='')=>txt(s,x,y,sz,c,sans+'letter-spacing:1.5px;'+align,w);
const rule=(x,y,w,h=1,c=gold)=>box(x,y,w,h,`background:${c};`);
const svg=(html)=>`<svg width="2480" height="1754" style="position:absolute;left:0;top:0;pointer-events:none" xmlns="http://www.w3.org/2000/svg">${html}</svg>`;
const qr=(x,y,size)=>img('qr',x,y,size,size,'image-rendering:pixelated;');
function seal(word,x,y,sz){
 return box(x,y,sz*1.42,sz*word.length*1.15+sz*.55,`background:${red};border-radius:${sz*.12}px;color:#f7e7ca;letter-spacing:.06em;box-shadow:inset 0 0 0 3px ${red},inset 0 0 0 5px #f0d6b0;display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;font-size:${sz}px;${bold}`,word);
}
const titles=['碛砂重光','见纸见墨','匠心四重','案台见真','掌上护卷','纸寿千年'];
const numerals='一二三四五六';
const header=(n,sub,tag)=>{
 const dark=n===4;
 return txt(titles[n-1],118,156,90,dark?paper:ink,bold+'letter-spacing:12px;')+rule(570,186,1.5,71,dark?pale:gold)+txt(sub,611,198,36,dark?pale:green,'letter-spacing:5px;')+cap(tag,1380,207,980,28,dark?pale:soft,right);
};
const wrap=(n,content)=>{
 const dark=n===1||n===4,accent=dark?pale:gold,tc=dark?'#ecdcbe':soft;
 const base=n===1?'#282018':n===4?'#241D17':paper;
 let frame=box(42,42,2396,1670,`border:2px solid ${gold}`)+box(51,51,2378,1652,`border:1px solid ${gold};opacity:.8`);
 for(let a of [0,1])for(let b of [0,1])frame+=box(a?2365:41,b?1639:41,74,74,`border-left:5px solid ${gold};border-top:5px solid ${gold};transform:scale(${a?-1:1},${b?-1:1})`);
 let inner=cap('卷'+numerals[n-1],121,82,135,27,accent,bold+'letter-spacing:8px;')+rule(229,100,98,1.4,accent)+txt('典籍新生',361,80,28,tc,'letter-spacing:7px;')+cap('BOOK思议·创意陕图  2026',1570,80,790,28,tc,right+'letter-spacing:3px;');
 const end=rule(120,1608,2240,1,accent)+txt('碛砂重光 · 陕西省图书馆古籍数字修复工坊',120,1632,27,tc,'letter-spacing:3px;')+cap('数字技术、视频与互动类',1070,1632,1020,24,tc,right)+rule(2131,1633,1.3,34,accent)+txt('0'+n+'   /   06',2160,1620,38,accent,right+'font-family:Georgia,serif;letter-spacing:3px;',200);
 return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;width:2480.5px;height:1754px;overflow:hidden;background:${base};font-family:"Noto Serif CJK SC",serif}body{position:relative}img{display:block}</style><body>${box(0,0,2481,1754,`background-image:url('grain.png');background-size:430px 430px;opacity:${dark?.08:.046};mix-blend-mode:${dark?'screen':'multiply'};`)}${content}${inner}${end}${frame}</body></html>`;
};
const boards=[];
{
let a=box(54,142,1680,1452,`background:radial-gradient(ellipse at 40% 48%,#76532a68,transparent 68%);`);
a+=box(154,1160,1460,360,'background:radial-gradient(ellipse,#0c0806e0,transparent 69%);transform:rotate(-5deg);');
a+=img("macro",55,140,1540,1440,"opacity:.25;mix-blend-mode:luminosity;mask-image:radial-gradient(ellipse at 40% 53%,black 28%,transparent 72%);");
a+=img("back",-43,165,1125,1280,"object-fit:contain;filter:drop-shadow(16px 30px 30px #0c0808b0) brightness(1.3);");
a+=img("hero",262,97,1720,1438,"object-fit:contain;filter:drop-shadow(10px 32px 28px #0d090788) contrast(1.09) saturate(1.1);");
a+=cap('南宋刻元补明递修本',126,1494,600,28,pale,'letter-spacing:6px;')+rule(125,1464,80,3,pale);
a+=box(1760,210,320,1102,`display:flex;flex-direction:column;align-items:center;justify-content:space-between;color:${paper};font-size:229px;line-height:1.12;font-weight:600;`,Array.from('碛砂重光').map(c=>`<div>${c}</div>`).join(''));
a+=seal('善本',2116,232,55);
a+=box(1622,250,70,1020,`font-size:49px;letter-spacing:9px;writing-mode:vertical-rl;line-height:1.4;color:${pale};`,'《碛砂藏》立体古籍数字修复工坊');
a+=rule(1730,248,1.35,1002,gold);
a+=txt('南宋嘉定九年（1216）开雕',1528,1383,31,paper,'letter-spacing:1.2px;',606)+txt('元至治二年（1322）刻竣',1528,1445,32,paper,'letter-spacing:1.2px;',606)+txt('历时 107 年',1528,1507,32,pale,'letter-spacing:6px;',580);
a+=qr(2114,1260,240)+cap('扫码入坊',2114,1519,240,29,paper,center+'letter-spacing:7px;');
boards.push(wrap(1,a));

let b=header(2,'《碛砂藏》的纸、版与装帧','南宋刻元补明递修本  /  数字拟制经叶');
b+=img('leaf',544,310,1392,882,'box-shadow:0 16px 32px #56391233;');
const lens=(cx,cy,targetX,targetY,src,rx,ry,zoom,label,detail,i)=>{
 let left=cx<1200,r=143;
 let j=left?1:-1;
 return svg(`<path d="M ${cx+j*r},${cy} H ${cx+j*192} L ${targetX},${targetY}" fill="none" stroke="${gold}" stroke-width="2.2"/><circle cx="${targetX}" cy="${targetY}" r="10" fill="${red}" stroke="#fff5da" stroke-width="3"/>`)+
 box(cx-r-8,cy-r-8,2*r+16,2*r+16,`border:1.5px solid ${gold};border-radius:50%;background:${paper};`)+box(cx-r,cy-r,2*r,2*r,`background:url('${src}') ${rx}% ${ry}% / ${zoom}% auto no-repeat;border-radius:50%;border:1px solid ${pale};`)+
 txt('0'+i+'   '+label,cx-238,cy+r+20,34,green,bold+center,476)+cap(detail,cx-243,cy+r+77,486,25,soft,center);
};
b+=lens(307,464,598,477,'shots/macro.png',55,47,182,'竹帘纹与链纹','14° 侧光下的纸面起伏',1);
b+=lens(2173,464,1240,499,'shots/leaf.png',50,10,535,'黑口与鱼尾','四周双边，版心题名',2);
b+=lens(307,924,833,829,'shots/leaf.png',80,46,526,'乌丝栏','墨线界行，字分疏密',3);
b+=lens(2173,924,1901,1073,'../assets/textures/brocade_cover.jpg',1,9,160,'宋锦护板','靛青菱格与竖排签条',4);
b+=rule(120,1246,2240,1.5)+txt('陕图馆藏清单  01',122,1281,40,green,bold)+txt('首批《国家珍贵古籍名录》  00841',607,1293,29,soft);
b+=box(124,1364,1065,230,`font-size:34px;line-height:1.82;letter-spacing:.8px;color:${ink};`,'《碛砂藏》因南宋平江府陈湖碛砂延圣院而得名。经叶逐版雕印，长纸正反交替折叠，便于逐折翻阅。陕西省图书馆所藏为南宋刻元补明递修本，2008 年入选首批《国家珍贵古籍名录》。');
b+=rule(1240,1294,1,265)+txt('案台五色',1320,1281,40,green,bold+'letter-spacing:5px;');
['老麻黄','松烟墨','古铜金','青瓷绿','印泥朱砂'].forEach((name,i)=>{
 const col=['#E6D1A8',ink,gold,green,red][i],x=1320+i*210;
 b+=rule(x,1368,188,76,col)+txt(name,x,1463,29,ink,'letter-spacing:3px;',200)+cap(col,x,1521,200,23,soft);
});
boards.push(wrap(2,b));
}{
let c=header(3,'四步数字修复体验','从浮尘遮字，到朱印落纸');
c+=img('before',120,309,2240,300,'object-position:50% 36%;clip-path:polygon(0 0,54% 0,46% 100%,0 100%);');
c+=img('leaf',1145,309,1215,300,'object-position:50% 86%;clip-path:polygon(15.7% 0,100% 0,100% 100%,.9% 100%);');
c+=box(120,309,2240,300,'background:linear-gradient(90deg,#170f09a6,transparent 20%,transparent 80%,#170f0966);');
c+=txt('修复前',167,519,39,paper,bold+'letter-spacing:6px;')+txt('修复后',2000,519,39,paper,right+bold+'letter-spacing:6px;',315);
let wave='';for(let i=0;i<266;i++){
 const t=i%67,amp=4+Math.abs(Math.sin(i*4.22)*Math.cos(i*1.8))*53*Math.exp(-.024*t);
 wave+=`M${125+i*4},${674-amp/2}v${amp} `;
}
c+=svg(`<path d="${wave}" stroke="${gold}" stroke-width="1.8"/>`)+cap('羊毫拂尘　 ·　 细雾润纸　 ·　 落纸溜口　 ·　 古琴礼成',1216,651,1144,29,green,right);
const steps=[['排笔拂尘','羊毫排笔顺纹扫尘，遵循最小干预原则。'],['润湿展卷','铜嘴喷壶逐步增湿，五道折痕渐平。'],['挑纸补缺','竹镊对齐桑皮补纸，排笔溜口抚平。'],['压平钤印','红木镇纸压平，寿山石印钤盖纪念章。']];
steps.forEach(([name,action],i)=>{
 const x=120+i%2*1140,y=730+Math.floor(i/2)*437;
 c+=img('s'+(i+1),x,y,1100,310,'object-position:50% 37%;');
 c+=box(x,y+332,60,55,`color:${paper};background:${green};font-size:32px;line-height:51px;text-align:center;`,numerals[i])+txt(name,x+86,y+329,41,ink,bold+'letter-spacing:4px;')+cap(action,x+310,y+338,790,30,soft);
});
boards.push(wrap(3,c));
let d=header(4,'经折装与侧光鉴纸','拖动环视 360°　 /　 双指缩放　 /　 展卷开合');
d+=img('table',120,307,2240,764,'object-position:50% 55%;');
d+=box(120,307,2240,764,'background:linear-gradient(0deg,#171009c9,transparent 28%);');
d+=txt('14°  侧光鉴帘纹',168,963,46,paper,bold+'letter-spacing:5px;')+cap('光线掠过纸面，细密的帘纹在明暗间浮现。',1035,982,1265,31,paper,right);
[['cover','合册封匣','靛青宋锦护板与竖排签条'],['fan','折扇立展','六折经叶，可从不同角度环视'],['flat','平铺细览','馆藏暖光  /  侧光鉴帘纹  /  清雅柔光']].forEach(([n,name,hint],i)=>{
 const x=120+i*758;
 d+=img(n,x,1110,724,334,'object-position:50% 50%;');
 d+=txt(name,x,1463,40,paper,bold+'letter-spacing:6px;')+cap(hint,x,1534,735,27,pale);
});
boards.push(wrap(4,d));
}{
let e=header(5,'从展厅到手机','馆内触控展台设想  /  手机竖屏实机');
const hall=img('hall.png',0,-110,1122,1402)+img('desk',96,135,931,507);
e+=box(120,310,1212,1118,'overflow:hidden;',box(0,0,1122,1035,'transform-origin:0 0;transform:scale(1.08021);',hall));
e+=txt('展厅触控案台',120,1455,43,green,bold+'letter-spacing:5px;')+cap('建议在长安路馆区、高新馆区布展，免安装，可离线体验。',120,1534,1240,30,soft);
const phone=(x,y,src,name)=>{
 const width=392,height=835;
 return box(x,y,width+32,height+32,'border-radius:64px;background:#211e1a;box-shadow:0 14px 24px #251b142c,inset 0 0 0 4px #8b8173,inset 0 0 0 7px #322d28;',img(src,16,16,width,height,'border-radius:49px;'))+cap(name,x-26,y+898,width+84,27,green,center);
};
e+=phone(1414,310,'phone','单手操作  ·  放大细修')+phone(1915,387,'view','自由观摩  ·  双指缩放');
e+=rule(1414,1365,924,1.25)+qr(1413,1389,192)+txt('扫码即刻体验',1668,1397,49,ink,bold+'letter-spacing:7px;')+txt('全民护卷',1669,1494,35,green,'letter-spacing:10px;');
e+=seal('护卷',2269,1432,38);
boards.push(wrap(5,e));
let f=header(6,'守护纪念笺与文创套组','数字纪念笺 1080 × 1620 像素  /  实体打样示意');
const gift=img('gift.png',0,0,1254,1254)+
 img('bookmark',707,269,515,793,'transform-origin:0 0;transform:rotate(9.5deg);mix-blend-mode:multiply;object-fit:fill;')+
 box(250,300,72,345,`writing-mode:vertical-rl;font-size:55px;font-weight:600;letter-spacing:17px;color:${ink};line-height:1.24;`,'碛砂重光')+rule(251,272,72,1.6)+seal('善本',263,667,34)+qr(92,962,197);
f+=box(120,305,1240,1240,'overflow:hidden',box(0,0,1254,1254,'transform:scale(.98883);transform-origin:0 0;',gift));
f+=cap('流苏书签   ·   典藏明信片   ·   靛青宋锦压纹封套   ·   扫码体验卡',120,1556,1250,24,soft,center);
const lx=1443;
f+=txt('一张笺，四次相遇',lx,307,53,ink,bold+'letter-spacing:3px;');
const steps=[['看展选物','在展厅或文创套组中找到体验卡'],['扫码护卷','进入立体案台，亲手完成四步修复'],['题签留念','写下署名与寄语，保存带编号的纪念笺'],['分享邀约','将纪念笺分享给朋友，相约再次护卷']];
f+=rule(lx+25,456,1.6,348);
steps.forEach(([name,detail],i)=>{
 const y=426+i*114;
 f+=box(lx,y+6,52,52,`border-radius:50%;background:${paper};border:1.6px solid ${green};line-height:49px;color:${green};font: 26px/49px Georgia;text-align:center;`,'0'+(i+1))+txt(name,lx+86,y+3,35,green,bold+'letter-spacing:3px;')+cap(detail,lx+286,y+10,660,28,soft);
});
f+=rule(lx,899,910,1.4)+txt('纸材与工艺',lx,941,43,ink,bold+'letter-spacing:4px;');
f+=cap('300 g/m² 棉柔宣纸　·　明信片 100 × 150 mm',lx,1031,930,31,soft)+cap('四色印刷，局部烫金，朱砂专色点印。',lx,1091,930,31,soft);
f+=txt('1.5–3',lx,1154,74,red,'font-family:Georgia;')+txt('元 / 套',lx+192,1190,34,ink)+cap('量产估算，以打样报价为准',lx+368,1191,558,27,soft);
f+=rule(lx,1291,910,1.4)+txt('「数字修复季」系列构想',lx-16,1330,43,ink,bold);
f+=box(lx,1410,913,180,`${sans}font-size:31px;line-height:1.78;color:${soft};`,'沿用同一张案台，依次推出《考古图》《十竹斋笺谱》《古今图书集成》专题，按各书形制调整书叶、工具与题签。');
boards.push(wrap(6,f));
return boards;

}}
const fs=require('node:fs'),{pathToFileURL}=require('node:url'),sharp=require('sharp'),{chromium}=require('playwright'),cp=require('node:child_process');
(async()=>{
 const mats=layouts();
 const browser=await chromium.launch();
 const page=await browser.newPage({viewport:{width:2481,height:1754},deviceScaleFactor:2,locale:'zh-CN'});
// Prepare the printed detail at triple resolution from the workshop's original drawing routine.
 const model=fs.readFileSync('../js/sutra-renderer.js','utf8')
 .replace('经局南宋绍定年间始刻','经局南宋嘉定年间开雕')
 .replaceAll('Noto Serif SC','Noto Serif CJK SC')
 .replace('canvas.width = W;', 'canvas.width = W*3;').replace('canvas.height = H;','canvas.height = H*3;')
 .replace('const rand = createSeededRandom(1231);','ctx.scale(3,3);const rand = createSeededRandom(1231);')
 .replace('inkCanvas.width = W;','inkCanvas.width = W*3;').replace('inkCanvas.height = H;','inkCanvas.height = H*3;')
 .replace('const inkColor =','ic.scale(3,3);const inkColor =')
 .replace('ctx.drawImage(inkCanvas, 0, 0);','ctx.drawImage(inkCanvas, 0, 0,W,H);');
 await page.addScriptTag({path:'../js/textures-data.js'});await page.addScriptTag({content:model});
 const leaf=await page.evaluate(async()=>{const img=await new Promise(resolve=>{const q=window.QishaSutraRenderer.renderRestoredSutraLeaf(resolve)});
 window.QishaSutraRenderer.drawAntiqueSeal(img.getContext('2d'),86,560,82,'碛砂重光','#A83226',true);
 return img.toDataURL()});
 fs.writeFileSync('shots/leaf.png',Buffer.from(leaf.split(',')[1],'base64'));
  const data=Buffer.alloc(860*860);
 let seed=27;
 for(let i=0;i<data.length;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;data[i]=55+(seed>>>25)}
 await sharp(data,{raw:{width:860,height:860,channels:1}}).png().toFile('grain.png');
 fs.mkdirSync('delivery',{recursive:true});
 for(let i=0;i<6;i++){
   fs.writeFileSync('page.html',mats[i]);await page.goto(pathToFileURL(process.cwd()+'/page.html').href);
   await page.evaluate(async()=>{await Promise.all(Array.from(document.images).map(m=>m.decode()));await document.fonts.ready});
   const overflow=await page.evaluate(()=>[...document.querySelectorAll('div')].filter(a=>a.firstChild?.nodeType===3&&a.scrollWidth>a.offsetWidth+3).map(a=>a.innerText));console.log('Check width',i+1,overflow);
   const raw=await page.screenshot({type:'png',timeout:100000});
   const name='delivery/0'+(i+1)+'-'+['碛砂重光','见纸见墨','匠心四重','案台见真','掌上护卷','纸寿千年'][i]+'.jpg';
   for(const q of [96,94,92,90]){
     await sharp(raw).extract({left:0,top:0,width:4961,height:3508}).toColourspace('srgb').removeAlpha().withMetadata({density:300}).jpeg({quality:q,chromaSubsampling:'4:4:4',mozjpeg:true}).toFile(name);
     if(fs.statSync(name).size<=20000000)break;
   }
   const {space,density,width,height,channels}=await sharp(name).metadata(),bytes=fs.statSync(name).size;
   console.log('PLATE',name,width,height,space,channels,density,bytes);
   if(width!==4961||height!==3508||density!==300||space!=='srgb'||channels!==3||bytes>20000000)throw Error(name);
   if([0,4,5].includes(i)){
     const [x,y,size]=({0:[2114,1260,240],4:[1413,1389,192],5:[211,1256,195]})[i];
     await sharp(name).extract({left:2*x-8,top:2*y-8,width:size*2+16,height:size*2+16}).resize(850,850).png().toFile('scan.png');
     const decoded=cp.spawnSync('zbarimg',['--quiet','--raw','scan.png'],{encoding:'utf8'}).stdout.trim();
     console.log('QR',i+1,decoded||'MISSING');
   }
   await sharp(name).resize(915).jpeg({quality:84}).toFile('review'+(i+1)+'.jpg');
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
