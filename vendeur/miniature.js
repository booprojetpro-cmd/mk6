// Générateur de miniatures de livres audio (1920 x 1080), en neuf langues. Le dessin du livre vient du générateur d'Oscar.
import {TITRES,AUTEURS,RUSSE} from "./titres.js?v=1";
const LG=window.PROMET_LANGUE;await LG.pret;const {T}=LG;
// Le nom de chaque langue vient du navigateur, dans la langue du vendeur.
const noms=new Intl.DisplayNames([LG.format,"en"],{type:"language"}),nomme=k=>{const n=noms.of(k);return n.charAt(0).toLocaleUpperCase(LG.format)+n.slice(1)};
const LANGUES=[["fr","LIVRE AUDIO"],["en","AUDIOBOOK"],["es","AUDIOLIBRO"],["de","HÖRBUCH"],["it","AUDIOLIBRO"],["pt","AUDIOLIVRO"],["nl","LUISTERBOEK"],["pl","AUDIOBOOK"],["ru","АУДИОКНИГА"]].map(([k,t])=>[k,nomme(k),t]);
const W=1920,H=1080,MAX_BYTES=2*1024*1024-16*1024,$=s=>document.querySelector(s),cv=$("canvas"),ctx=cv.getContext("2d"),logo=new Image();
let CATALOG=[],AUDIO=new Set(),ANGLAIS=new Set(),filtre="audio",current=null,original=null,perso=null,coverImg=null,jeton=0,langue="fr";
const police=()=>langue==="ru"?"PrometOswald":"PrometAnton",index=()=>LANGUES.findIndex(l=>l[0]===langue);
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[’']/g," ");
const esc=t=>String(t??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const mini=b=>`/couverture/mail/${encodeURIComponent(String(b.cover).replace(/\.[a-z]+$/i,""))}.jpg`;
const dire=(t,k="")=>{const e=$(".etat");e.textContent=t;e.className=`etat ${k}`};
const majuscules=t=>t.toLocaleUpperCase(langue).replace(/'/g,"’");

// ---------- Catalogue, lu dans l'app ----------
async function charger(){
  const s=await (await fetch("/app.html")).text(),k=s.indexOf("[",s.indexOf("const BOOKS ="));let n=0,d=false,e=false;
  for(let j=k;j<s.length;j++){const x=s[j];if(d){if(e)e=false;else if(x==="\\")e=true;else if(x==='"')d=false;continue}if(x==='"')d=true;else if(x==="[")n++;else if(x==="]"&&!--n){CATALOG=JSON.parse(s.slice(k,j+1)).filter(b=>b.id!==830);break}}
  const i=s.indexOf("const AUDIO_BOOKS");AUDIO=new Set([...s.slice(i,s.indexOf("};",i)).matchAll(/(\d+)\s*:\s*["']/g)].map(m=>+m[1]));
  const m=s.match(/ENGLISH_BOOK_IDS\s*=\s*new Set\(\[([\d,\s]+)\]/);if(m)ANGLAIS=new Set(m[1].split(",").map(Number));
}
function liste(){
  const q=norm($("#q").value).split(/\s+/).filter(Boolean),l=CATALOG.filter(b=>filtre==="tout"||AUDIO.has(b.id)).filter(b=>{const h=norm(`${b.title} ${b.author}`);return q.every(w=>h.includes(w))}).sort((a,b)=>a.title.localeCompare(b.title,"fr")).slice(0,120);
  $("#liste").innerHTML=l.map(b=>`<li><button type="button" data-l="${b.id}" class="${current?.id===b.id?"on":""}"><img src="${mini(b)}" alt="" loading="lazy"><span><strong>${esc(b.title)}</strong>${esc(b.author)}</span></button></li>`).join("")||`<li><p>${T("Aucun livre trouvé.")}</p></li>`;
}
const image=u=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=u});
async function choisir(b){
  const t=++jeton;current=b;perso=null;$("#couv").value="";liste();dire(T("Chargement de la couverture…"));$("#go").disabled=true;
  if(ANGLAIS.has(b.id)&&langue==="fr"){langue="en";peindreLangues()}
  let img;try{img=await image(`/couverture/${encodeURIComponent(b.cover)}`)}catch{if(t===jeton)dire(T("La couverture ne s’est pas chargée. Vérifiez votre connexion."),"non");return}
  if(t!==jeton)return;original=img;textes();await rendre();$("#go").disabled=false;
}
function textes(){
  const i=index()-1,b=current;if(!b)return;const t=TITRES[b.id],a=AUTEURS[b.author],propre=ANGLAIS.has(b.id)&&langue==="en";
  $("#titre").value=langue==="fr"||propre?b.title:t?.[i]||b.title;
  $("#auteur").value=langue==="fr"||propre?b.author:a?.[i]||(langue==="ru"&&RUSSE[b.author])||b.author;
  const manque=langue!=="fr"&&!propre&&!t;$("#aide").hidden=!manque;
}
// La couverture porte le titre français : dans une autre langue, le bas est refait avec le titre choisi.
function couverture(){
  if(perso)return perso;if(!original)return null;
  if(langue==="fr"||(langue==="en"&&ANGLAIS.has(current.id)))return original;
  const w=1024,h=1536,c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.drawImage(original,0,0,w,h);
  const titre=majuscules($("#titre").value||current.title),auteur=majuscules($("#auteur").value||"");
  const f=document.createElement("canvas");f.width=w;f.height=h;const y=f.getContext("2d");
  // Flou très fort : réduire puis agrandir marche dans tous les navigateurs.
  const p=document.createElement("canvas");p.width=16;p.height=24;p.getContext("2d").drawImage(original,0,0,16,24);y.imageSmoothingQuality="high";y.drawImage(p,0,0,w,h);
  const d=y.createLinearGradient(0,h*.5,0,h*.66);d.addColorStop(0,"rgba(5,5,5,.1)");d.addColorStop(.7,"rgba(5,5,5,.86)");d.addColorStop(1,"rgba(5,5,5,.96)");y.fillStyle=d;y.fillRect(0,0,w,h);
  y.globalCompositeOperation="destination-in";const m=y.createLinearGradient(0,h*.5,0,h*.6);m.addColorStop(0,"rgba(0,0,0,0)");m.addColorStop(1,"#000");y.fillStyle=m;y.fillRect(0,0,w,h);
  x.drawImage(f,0,0);
  x.strokeStyle="rgba(243,239,227,.34)";x.lineWidth=2;x.beginPath();x.moveTo(33,h*.5);x.lineTo(33,h-50);x.lineTo(w-33,h-50);x.lineTo(w-33,h*.5);x.stroke();
  x.textAlign="center";x.fillStyle="#f3efe3";let s=150,L;
  for(;s>=60;s-=3){L=wrap(x,titre,s,w-190);x.font=`${s}px ${police()}`;if(L.length<=4&&L.every(l=>x.measureText(l).width<=w-190)&&L.length*s*1.02<=400)break}
  let by=h-190;x.font=`${s}px ${police()}`;[...L].reverse().forEach(l=>{x.fillText(l,w/2,by);by-=s*1.02});
  x.font="600 25px Inter,-apple-system,'Segoe UI',Arial,sans-serif";x.letterSpacing="5px";x.fillStyle="rgba(243,239,227,.8)";x.fillText(auteur,w/2,by+s*.02-6);
  x.fillStyle="rgba(243,239,227,.4)";x.fillRect(w/2-62,h-160,124,2);x.fillStyle="rgba(243,239,227,.86)";x.font="600 24px Inter,-apple-system,'Segoe UI',Arial,sans-serif";x.fillText("ÉDITIONS PROMET",w/2,h-112);x.letterSpacing="0px";
  return c;
}
// ---------- Drapeaux ----------
function drapeau(c,x,y,w,h){
  const R=(k,a,b,l,t)=>{c.fillStyle=k;c.fillRect(x+a*w,y+b*h,l*w+.6,t*h+.6)},V=(...k)=>k.forEach((q,i)=>R(q,i/k.length,0,1/k.length,1)),Z=(...k)=>k.forEach((q,i)=>R(q,0,i/k.length,1,1/k.length));
  c.save();roundRect(c,x,y,w,h,12);c.clip();
  if(langue==="fr")V("#1f3a93","#fff","#e1352b");if(langue==="it")V("#1c8c4a","#fff","#cf2e36");if(langue==="de")Z("#161616","#d7261e","#f6c700");if(langue==="nl")Z("#b3202c","#fff","#21468b");if(langue==="ru")Z("#fff","#1f45a5","#d6281f");if(langue==="pl")Z("#fff","#d8203c");
  if(langue==="es"){R("#b9151f",0,0,1,1);R("#f8c300",0,.25,1,.5)}
  if(langue==="pt"){R("#0a6b34",0,0,.4,1);R("#d8201b",.4,0,.6,1);c.fillStyle="#f7d117";c.beginPath();c.arc(x+w*.4,y+h/2,h*.25,0,7);c.fill();c.fillStyle="#d8201b";c.fillRect(x+w*.4-h*.13,y+h*.36,h*.26,h*.28);c.fillStyle="#fff";c.fillRect(x+w*.4-h*.075,y+h*.41,h*.15,h*.17)}
  if(langue==="en"){R("#1b2f74",0,0,1,1);const D=(k,l)=>{c.strokeStyle=k;c.lineWidth=h*l;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y+h);c.moveTo(x+w,y);c.lineTo(x,y+h);c.stroke()};D("#fff",.2);D("#cf142b",.075);R("#fff",.5-.17*h/w,0,.34*h/w,1);R("#fff",0,.33,1,.34);R("#cf142b",.5-.1*h/w,0,.2*h/w,1);R("#cf142b",0,.4,1,.2)}
  c.restore();c.save();roundRect(c,x,y,w,h,12);c.strokeStyle="rgba(255,255,255,.28)";c.lineWidth=2;c.stroke();c.restore();
}
/* ---------- Le livre en volume ---------- */
function hash(n){let x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
function sampleEdge(img){
  const c=document.createElement("canvas");c.width=8;c.height=32;const x=c.getContext("2d");
  x.drawImage(img,0,0,(img.naturalWidth||img.width)*.04,(img.naturalHeight||img.height),0,0,8,32);
  const d=x.getImageData(0,0,8,32).data;let r=0,g=0,b=0;
  for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}
  const n=d.length/4;return [r/n,g/n,b/n];
}

function drawBook(c,img,cx,cy,Hb){
  const Wb=Hb*(img.naturalWidth||img.width)/(img.naturalHeight||img.height),T=Hb*.085;
  const th=-30*Math.PI/180,cs=Math.cos(th),sn=Math.sin(th),f=2300,Zc=2300;
  const P=(x,y,z)=>{const xr=x*cs+z*sn,zr=-x*sn+z*cs,d=Zc+zr;return [cx+f*xr/d,cy+f*y/d]};
  const L=-Wb/2,R=Wb/2,top=-Hb/2,bot=Hb/2;
  const cTL=P(L,top,0),cBL=P(L,bot,0),cTR=P(R,top,0),cBR=P(R,bot,0);
  const sTL=P(L,top,T),sBL=P(L,bot,T);
  const sil=[sTL,cTL,cTR,cBR,cBL,sBL];

  // ombre au sol + ombre portée
  c.save();
  c.filter="blur(28px)";c.fillStyle="rgba(0,0,0,.85)";
  c.beginPath();c.ellipse((cBL[0]+cBR[0])/2+30,Math.max(cBL[1],cBR[1])+6,(cBR[0]-sBL[0])*.62,26,0,0,Math.PI*2);c.fill();
  c.filter="none";
  c.shadowColor="rgba(0,0,0,.9)";c.shadowBlur=90;c.shadowOffsetX=38;c.shadowOffsetY=34;
  c.fillStyle="#000";poly(c,sil);c.fill();
  c.restore();

  // tranche (dos du livre)
  const [er,eg,eb]=sampleEdge(img);
  const dk=k=>`rgb(${er*k|0},${eg*k|0},${eb*k|0})`;
  c.save();poly(c,[sTL,cTL,cBL,sBL]);
  const gs=c.createLinearGradient(sTL[0],0,cTL[0],0);
  gs.addColorStop(0,dk(.38));gs.addColorStop(.55,dk(.62));gs.addColorStop(1,dk(.5));
  c.fillStyle=gs;c.fill();
  c.clip();c.strokeStyle="rgba(255,255,255,.10)";c.lineWidth=2;
  for(const t of [.22,.8]){const a=lerp2(sTL,cTL,t),b=lerp2(sBL,cBL,t);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
  c.restore();

  // couverture : une colonne écran à la fois (projection exacte autour de l'axe vertical)
  const iw=(img.naturalWidth||img.width),ih=(img.naturalHeight||img.height);
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";
  const x0=Math.floor(cTL[0]),x1=Math.ceil(cTR[0]);
  for(let X=x0;X<x1;X++){
    const sOf=Xs=>{const dx=Xs-cx;return dx*Zc/(f*cs+dx*sn)};
    const s0=Math.max(L,sOf(X)),s1=Math.min(R,sOf(X+1));if(s1<=s0)continue;
    const u0=(s0-L)/Wb,u1=(s1-L)/Wb,sm=(s0+s1)/2;
    const d=Zc+(-sm*sn),yt=cy+f*top/d,yb=cy+f*bot/d;
    const sx=u0*iw,sw=Math.max(.5,(u1-u0)*iw);
    c.drawImage(img,sx,0,sw,ih,X,yt,1.6,yb-yt);
  }
  c.restore();

  // lumière : charnière + reflet + assombrissement côté fuyant
  c.save();poly(c,[cTL,cTR,cBR,cBL]);c.clip();
  const gl=c.createLinearGradient(cTL[0],0,cTR[0],0);
  gl.addColorStop(0,"rgba(255,255,255,.22)");gl.addColorStop(.018,"rgba(0,0,0,.45)");gl.addColorStop(.04,"rgba(0,0,0,.05)");
  gl.addColorStop(.065,"rgba(255,255,255,.16)");gl.addColorStop(.12,"rgba(255,255,255,0)");
  gl.addColorStop(.7,"rgba(0,0,0,0)");gl.addColorStop(1,"rgba(0,0,0,.22)");
  c.fillStyle=gl;c.fillRect(cTL[0]-2,cTR[1]-60,cTR[0]-cTL[0]+4,cBL[1]-cTL[1]+120);
  const gv=c.createLinearGradient(0,cTL[1],0,cBL[1]);
  gv.addColorStop(0,"rgba(255,255,255,.06)");gv.addColorStop(.5,"rgba(255,255,255,0)");gv.addColorStop(1,"rgba(0,0,0,.12)");
  c.fillStyle=gv;c.fillRect(cTL[0]-2,cTL[1]-60,cTR[0]-cTL[0]+4,cBL[1]-cTL[1]+120);
  c.restore();
  // liseré
  c.save();c.strokeStyle="rgba(255,255,255,.35)";c.lineWidth=1.5;c.beginPath();c.moveTo(...sTL);c.lineTo(...cTL);c.lineTo(...cTR);c.stroke();c.restore();
  return {left:sTL[0],right:cTR[0],top:cTL[1],bottom:cBL[1]};
}
function poly(c,pts){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath()}
function lerp2(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}


/* ---------- Mise en page du titre ---------- */
function wrap(c,text,size,maxW){
  c.font=`${size}px ${police()}`;
  const paras=text.split(/\n/),out=[];
  for(const p of paras){
    const words=p.trim().split(/\s+/).filter(Boolean);let line="";
    for(const w of words){const t=line?line+" "+w:w;if(c.measureText(t).width<=maxW||!line)line=t;else{out.push(line);line=w}}
    if(line)out.push(line);
  }
  return out;
}
function balanced(c,text,size,maxW){
  let best=wrap(c,text,size,maxW);const n=best.length;if(n<2||/\n/.test(text))return best;
  for(let w=maxW-10;w>maxW*.45;w-=10){const t=wrap(c,text,size,w);if(t.length!==n)break;best=t}
  return best;
}
function fitTitle(c,text,maxW,maxH){
  const LH=1.0;
  for(let s=220;s>=64;s-=2){
    const lines=balanced(c,text,s,maxW);c.font=`${s}px ${police()}`;
    const widest=Math.max(...lines.map(l=>c.measureText(l).width));
    if(widest<=maxW&&lines.length<=4&&lines.length*s*LH<=maxH)return {size:s,lines,lh:s*LH};
  }
  const s=64;return {size:s,lines:balanced(c,text,s,maxW),lh:s*LH};
}

function draw(c,scale){
  if(!current||!coverImg)return;
  c.save();c.setTransform(scale,0,0,scale,0,0);
  // fond
  c.fillStyle="#0b0b0b";c.fillRect(0,0,W,H);
  const BX=500,BY=548;
  let g=c.createRadialGradient(BX,BY-40,40,BX,BY,760);
  g.addColorStop(0,"#3a3a3a");g.addColorStop(.45,"#1b1b1b");g.addColorStop(1,"#0b0b0b");
  c.fillStyle=g;c.fillRect(0,0,W,H);

  // motion design : anneaux, arc épais, points
  c.save();
  c.strokeStyle="rgba(255,255,255,.10)";c.lineWidth=3;
  c.beginPath();c.arc(BX,BY,455,0,Math.PI*2);c.stroke();
  c.strokeStyle="rgba(255,255,255,.05)";c.lineWidth=2;
  c.beginPath();c.arc(BX,BY,540,0,Math.PI*2);c.stroke();
  c.strokeStyle="#f2ede3";c.lineWidth=16;c.lineCap="round";
  c.beginPath();c.arc(BX,BY,455,-Math.PI*.62,-Math.PI*.30);c.stroke();
  c.beginPath();c.arc(BX,BY,455,Math.PI*.38,Math.PI*.52);c.stroke();
  c.fillStyle="rgba(255,255,255,.22)";
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){c.beginPath();c.arc(70+i*26,72+j*26,3.2,0,Math.PI*2);c.fill()}
  c.restore();

  drawBook(c,coverImg,BX,BY,800);

  // ---- colonne texte ----
  const X0=1000,MAXW=W-X0-90;
  const title=majuscules($("#titre").value||current.title);
  const author=majuscules($("#auteur").value||"");
  const tag=LANGUES[index()][2];

  // pastille LIVRE AUDIO
  const ICON=74,padX=34,tagH=138,place=W-60-24-181-X0-padX*2-ICON-24;let TAGS=100;c.letterSpacing="3px";
  while(c.font=`${TAGS}px ${police()}`,c.measureText(tag).width>place&&TAGS>60)TAGS-=2; // le drapeau tient toujours à côté
  const tw=c.measureText(tag).width,tagW=padX+ICON+24+tw+padX;
  const ft=fitTitle(c,title,MAXW,470);
  c.letterSpacing="0px";
  const AUTH=author?62:0;
  const blockH=tagH+46+ft.lines.length*ft.lh+(author?34+AUTH:0);
  let y=Math.max(70,(940-blockH)/2+10);

  c.fillStyle="#f2ede3";roundRect(c,X0,y,tagW,tagH,18);c.fill();
  // icône casque
  drawHeadphones(c,X0+padX,y+(tagH-ICON)/2,ICON,"#0b0b0b");
  c.fillStyle="#0b0b0b";c.font=`${TAGS}px ${police()}`;c.letterSpacing="3px";c.textBaseline="alphabetic";
  c.fillText(tag,X0+padX+ICON+24,y+tagH/2+TAGS*(langue==="ru"?.35:.37));
  c.letterSpacing="0px";
  if(X0+tagW+24+tagH*1.3<W-60)drapeau(c,X0+tagW+24,y+(tagH-118)/2,172,118);
  y+=tagH+46;

  // titre
  c.fillStyle="#ffffff";c.font=`${ft.size}px ${police()}`;c.textBaseline="alphabetic";
  for(const l of ft.lines){y+=ft.lh;c.fillText(l,X0-ft.size*.02,y-ft.lh*.1)}

  // auteur
  if(author){
    y+=34;c.font=`${AUTH}px ${police()}`;c.letterSpacing="2px";
    let a=author;while(c.measureText(a).width>MAXW&&a.length>4)a=a.slice(0,-2).trim()+"…";
    c.fillStyle="#9b9b9b";c.fillText(a,X0,y+AUTH*.82);c.letterSpacing="0px";
  }

  // pied : logo + ÉDITIONS PROMET + onde sonore
  const FY=1000;
  const LH=72,LW=LH*logo.naturalWidth/logo.naturalHeight;
  c.drawImage(logo,X0,FY-LH+6,LW,LH);
  c.font="48px PrometAnton";c.letterSpacing="6px";c.fillStyle="#f2ede3";
  c.fillText("ÉDITIONS PROMET",X0+LW+22,FY);
  const ew=c.measureText("ÉDITIONS PROMET").width;c.letterSpacing="0px";
  const wx0=X0+LW+22+ew+40,wx1=W-90,mid=FY-LH/2+6;
  c.fillStyle="#f2ede3";
  const n=Math.floor((wx1-wx0)/14);
  for(let i=0;i<n;i++){
    const t=i/n,env=Math.sin(Math.PI*Math.min(1,t*1.05))**.6;
    const h=8+env*(10+46*Math.abs(Math.sin(i*.9+current.id)*.6+hash(i+current.id*7)*.4));
    roundRect(c,wx0+i*14,mid-h/2,7,h,3.5);c.fill();
  }
  c.restore();
}
function roundRect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function drawHeadphones(c,x,y,s,col){
  c.save();c.translate(x,y);c.scale(s/100,s/100);c.strokeStyle=col;c.fillStyle=col;c.lineCap="round";
  c.lineWidth=11;c.beginPath();c.arc(50,56,38,Math.PI*1.02,Math.PI*1.98);c.stroke();
  roundRect(c,6,52,22,40,8);c.fill();roundRect(c,72,52,22,40,8);c.fill();
  c.restore();
}


/* ---------- Export PNG de moins de 2 Mo ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(buf){let c=0xffffffff;for(let i=0;i<buf.length;i++)c=CRC[(c^buf[i])&255]^(c>>>8);return(c^0xffffffff)>>>0}
function chunk(type,data){
  const out=new Uint8Array(12+data.length),dv=new DataView(out.buffer);
  dv.setUint32(0,data.length);for(let i=0;i<4;i++)out[4+i]=type.charCodeAt(i);out.set(data,8);
  dv.setUint32(8+data.length,crc32(out.subarray(4,8+data.length)));return out;
}
// PNG RVB 8 bits (sans couche alpha), filtre adaptatif par ligne : bien plus léger que l'export natif du navigateur
async function encodePNG(canvas){
  const w=canvas.width,h=canvas.height,src=canvas.getContext("2d").getImageData(0,0,w,h).data;
  const stride=w*3,raw=new Uint8Array((stride+1)*h),prev=new Uint8Array(stride),cur=new Uint8Array(stride),cand=new Uint8Array(stride);
  for(let y=0;y<h;y++){
    for(let x=0,i=y*w*4,j=0;x<w;x++,i+=4){cur[j++]=src[i];cur[j++]=src[i+1];cur[j++]=src[i+2]}
    let bestF=0,bestS=Infinity,best=null;
    for(let f=0;f<5;f++){
      let sum=0;
      for(let i=0;i<stride;i++){
        const a=i>=3?cur[i-3]:0,b=prev[i],cc=i>=3?prev[i-3]:0;let p;
        if(f===0)p=0;else if(f===1)p=a;else if(f===2)p=b;else if(f===3)p=(a+b)>>1;
        else{const pp=a+b-cc,pa=Math.abs(pp-a),pb=Math.abs(pp-b),pc=Math.abs(pp-cc);p=pa<=pb&&pa<=pc?a:pb<=pc?b:cc}
        const v=(cur[i]-p)&255;cand[i]=v;sum+=v<128?v:256-v;
      }
      if(sum<bestS){bestS=sum;bestF=f;best=cand.slice()}
    }
    const o=y*(stride+1);raw[o]=bestF;raw.set(best,o+1);prev.set(cur);
  }
  const z=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  const ihdr=new Uint8Array(13),dv=new DataView(ihdr.buffer);dv.setUint32(0,w);dv.setUint32(4,h);ihdr[8]=8;ihdr[9]=2;
  const srgb=new Uint8Array([0]);
  return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("sRGB",srgb),chunk("IDAT",z),chunk("IEND",new Uint8Array(0))],{type:"image/png"});
}

async function rendre(){
  await Promise.all([document.fonts.load("48px PrometAnton","É"),document.fonts.load(`100px ${police()}`,langue==="ru"?"Ж":"É"),logo.complete?null:new Promise(r=>{logo.onload=logo.onerror=r})]);
  coverImg=couverture();if(!coverImg)return;draw(ctx,1);$(".vide").hidden=true;dire("");
}
async function generer(){
  const b=$("#go");b.disabled=true;dire(T("Préparation de l’image…"));
  try{
    await rendre();let blob,w;
    for(w of [1920,1600,1280]){const c=document.createElement("canvas");c.width=w;c.height=Math.round(w*9/16);draw(c.getContext("2d"),w/W);blob=await new Promise(r=>c.toBlob(r,"image/png"));if(blob.size>MAX_BYTES&&window.CompressionStream)blob=await encodePNG(c);if(blob.size<=MAX_BYTES)break}
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`miniature-${norm(current.title).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60)}-${langue}.png`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    dire(T("Téléchargée : {0} × {1}, {2} Mo.",w,Math.round(w*9/16),new Intl.NumberFormat(LG.format,{minimumFractionDigits:1,maximumFractionDigits:1}).format(blob.size/1048576)));
  }catch(e){console.error(e);dire(T("L’image n’a pas pu être créée. Réessayez."),"non")}b.disabled=false;
}
function peindreLangues(){$("#langues").innerHTML=LANGUES.map(([k,l])=>`<button type="button" data-k="${k}" class="${k===langue?"on":""}" aria-pressed="${k===langue}"><canvas width="60" height="40"></canvas>${l}</button>`).join("");const garde=langue;document.querySelectorAll("#langues [data-k]").forEach(b=>{langue=b.dataset.k;drapeau(b.querySelector("canvas").getContext("2d"),0,0,60,40)});langue=garde}
$("#langues").onclick=e=>{const b=e.target.closest("[data-k]");if(!b)return;langue=b.dataset.k;peindreLangues();if(current){textes();void rendre()}};
$("#liste").onclick=e=>{const b=e.target.closest("[data-l]");if(b){void choisir(CATALOG.find(x=>x.id===+b.dataset.l));if(innerWidth<900)$(".scene").scrollIntoView({behavior:"smooth",block:"center"})}};
$("#filtres").onclick=e=>{const b=e.target.closest("button");if(!b)return;filtre=b.dataset.f;$("#filtres").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));liste()};
let m;const bouge=()=>{clearTimeout(m);m=setTimeout(()=>{if(current)void rendre()},90)};$("#titre").oninput=bouge;$("#auteur").oninput=bouge;$("#q").oninput=liste;$("#go").onclick=generer;
$("#couv").onchange=async e=>{const f=e.target.files[0];if(!f||!current)return;try{perso=await image(URL.createObjectURL(f));await rendre()}catch{dire(T("Cette image ne s’ouvre pas."),"non")}};
logo.src="logo-miniature.png";peindreLangues();
charger().then(()=>{liste();const b=CATALOG.find(x=>x.id===31);if(b)void choisir(b)}).catch(e=>{console.error(e);dire(T("Le catalogue ne s’est pas chargé. Rechargez la page."),"non")});
