// Moteur d'images PROMET : stories, posts, bannières et versions image des mails.
export const WHITE="#ffffff",INK="#0a0a0a",RED="#d6301f";
const SANS='-apple-system,BlinkMacSystemFont,"Helvetica Neue",Helvetica,Arial,sans-serif';
export const FORMATS=[
  {id:"story",label:"Story",sub:"1080 × 1920",w:1080,h:1920},
  {id:"portrait",label:"Post vertical",sub:"1080 × 1350",w:1080,h:1350},
  {id:"carre",label:"Post carré",sub:"1080 × 1080",w:1080,h:1080},
  {id:"banniere",label:"Bannière",sub:"1200 × 628",w:1200,h:628}
];
export const BACKGROUNDS=[["noir","Noir"],["blanc","Blanc"],["marbre-noir","Marbre noir"],["marbre-blanc","Marbre blanc"],["temple","Temple"],["couverture","Couverture"]];

// ---------- Outils ----------
const images=new Map();
export function loadImage(src){
  if(!images.has(src))images.set(src,new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>{images.delete(src);ko(new Error("Image introuvable : "+src))};i.src=src}));
  return images.get(src);
}
export async function fontsReady(){try{await document.fonts.load("80px Anton","ÉAé")}catch{}}
export const disp=s=>`${s}px Anton, Impact, sans-serif`;
export const sans=(s,w=600)=>`${w} ${s}px ${SANS}`;
const upper=t=>String(t||"").replace(/…/g,"...").toLocaleUpperCase("fr-FR");
const hasAccent=t=>/[ÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ]/.test(t);
export function makeCanvas(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return c}

export function wrapText(c,text,maxW){
  const out=[];
  String(text||"").split("\n").forEach(par=>{
    let line="";
    // Les signes doubles et le signe € restent collés au mot d'avant.
    par.replace(/ ([:;!?»€%])/g," $1").replace(/« /g,"« ").split(/ +/).forEach(w=>{const t=line?line+" "+w:w;if(line&&c.measureText(t).width>maxW){out.push(line);line=w}else line=t});
    out.push(line);
  });
  return out;
}
// Cherche la plus grande taille qui tient dans le cadre.
export function fitText(c,text,{font,maxW,maxH=1e9,max,min=12,lh=1.2,lines:maxLines=99}){
  let size=max,lines=[];
  for(;;){
    c.font=font(size);lines=wrapText(c,text,maxW);
    const wide=Math.max(...lines.map(l=>c.measureText(l).width));
    const h=(lines.length-1)*size*lh+size;
    if((wide<=maxW&&h<=maxH&&lines.length<=maxLines)||size<=min)break;
    size=Math.max(min,size*.965);
  }
  return {size,lines,lh,font:font(size)};
}
// Bloc de texte posé par le haut ; renvoie le bas du bloc.
export function drawText(c,f,x,y,{align="left",color=WHITE,display=false}={}){
  c.font=f.font;c.fillStyle=color;c.textAlign=align;c.textBaseline="alphabetic";
  const m=c.measureText("H"),cap=m.actualBoundingBoxAscent||f.size*.73,step=f.size*f.lh,top=y+(display&&hasAccent(f.lines[0])?f.size*.17:0);
  f.lines.forEach((l,i)=>c.fillText(l,x,top+cap+i*step));
  return top+cap+(f.lines.length-1)*step;
}
export function titleFit(c,text,o){const t=upper(text);return fitText(c,t,{font:disp,lh:hasAccent(t)?1.24:1.08,...o})}
export function textHeight(c,f,display=false){c.font=f.font;const cap=c.measureText("H").actualBoundingBoxAscent||f.size*.73;return cap+(f.lines.length-1)*f.size*f.lh+(display&&hasAccent(f.lines[0])?f.size*.17:0)}

// Contour taillé à la main, comme dans l'application.
export function cutPath(c,x,y,w,h,k=1){
  const j=Math.min(w,h)*.045*k,P=[[0,j*.9],[w*.31,0],[w*.67,j*.7],[w-j*.5,0],[w,h*.38],[w-j*.6,h*.74],[w,h-j*.5],[w*.6,h],[w*.27,h-j*.7],[j*.6,h],[0,h*.62],[j*.5,h*.3]];
  c.beginPath();P.forEach(([a,b],i)=>i?c.lineTo(x+a,y+b):c.moveTo(x+a,y+b));c.closePath();
}
export function button(c,label,x,y,{align="left",size=34,fill=WHITE,ink=INK,maxW=1e9}={}){
  c.font=sans(size,750);let tw=c.measureText(label).width;while(tw>maxW-size*2&&size>14){size-=1;c.font=sans(size,750);tw=c.measureText(label).width}
  const w=tw+size*2.2,h=size*2.5,x0=align==="center"?x-w/2:align==="right"?x-w:x;
  cutPath(c,x0,y,w,h);c.fillStyle=fill;c.fill();c.fillStyle=ink;c.textAlign="center";c.textBaseline="middle";c.fillText(label,x0+w/2,y+h/2+size*.03);
  return {w,h};
}
export function coverFit(c,img,x,y,w,h,fx=.5,fy=.5){
  const s=Math.max(w/img.width,h/img.height),sw=w/s,sh=h/s;c.drawImage(img,(img.width-sw)*fx,(img.height-sh)*fy,sw,sh,x,y,w,h);
}
function toGray(canvas){const c=canvas.getContext("2d");c.globalCompositeOperation="saturation";c.fillStyle="hsl(0,0%,50%)";c.fillRect(0,0,canvas.width,canvas.height);c.globalCompositeOperation="source-over";return canvas}
const grays=new Map();
async function grayCover(src){
  if(!grays.has(src)){const i=await loadImage(src),k=makeCanvas(i.width,i.height);k.getContext("2d").drawImage(i,0,0);grays.set(src,toGray(k));if(grays.size>24)grays.delete(grays.keys().next().value)}
  return grays.get(src);
}
let grainTile=null;
function grain(c,W,H,a=.05){
  if(!grainTile){grainTile=makeCanvas(220,220);const g=grainTile.getContext("2d"),d=g.createImageData(220,220);let s=7;for(let i=0;i<d.data.length;i+=4){s=(s*16807)%2147483647;const v=s%256;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0)}
  c.save();c.globalAlpha=a;c.globalCompositeOperation="overlay";c.fillStyle=c.createPattern(grainTile,"repeat");c.fillRect(0,0,W,H);c.restore();
}
export async function drawCover(c,src,x,y,w,{rot=0,shadow=.55}={}){
  const img=await grayCover(src),h=w*1.5;
  c.save();c.translate(x+w/2,y+h/2);c.rotate(rot*Math.PI/180);
  c.shadowColor=`rgba(0,0,0,${shadow})`;c.shadowBlur=w*.14;c.shadowOffsetY=w*.07;c.fillStyle="#000";c.fillRect(-w/2,-h/2,w,h);c.shadowColor="transparent";
  c.drawImage(img,-w/2,-h/2,w,h);
  const g=c.createLinearGradient(-w/2,0,-w/2+w*.075,0);g.addColorStop(0,"rgba(255,255,255,.2)");g.addColorStop(.3,"rgba(0,0,0,.28)");g.addColorStop(.5,"rgba(255,255,255,.12)");g.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=g;c.fillRect(-w/2,-h/2,w*.075,h);
  c.strokeStyle="rgba(255,255,255,.2)";c.lineWidth=Math.max(1,w*.003);c.strokeRect(-w/2,-h/2,w,h);c.restore();
  return h;
}
// Fond ; renvoie la couleur du texte à poser dessus.
export async function background(c,W,H,kind,base,coverSrc){
  if(kind==="blanc"){c.fillStyle=WHITE;c.fillRect(0,0,W,H);return INK}
  if(kind==="marbre-blanc"){coverFit(c,await loadImage(base+"assets/carte-pro.jpg"),0,0,W,H);c.fillStyle="rgba(255,255,255,.34)";c.fillRect(0,0,W,H);return INK}
  c.fillStyle=INK;c.fillRect(0,0,W,H);
  if(kind==="marbre-noir"){coverFit(c,await loadImage(base+"assets/marbre2.png"),0,0,W,H)}
  else if(kind==="temple"){
    const tall=H>W*1.05;coverFit(c,await loadImage(base+(tall?"assets/carte-plus.jpg":"assets/boutique.jpg")),0,0,W,H,.5,tall?1:.5);
    const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,"rgba(5,5,5,.62)");g.addColorStop(.55,"rgba(5,5,5,.48)");g.addColorStop(1,"rgba(5,5,5,.72)");c.fillStyle=g;c.fillRect(0,0,W,H);
  }else if(kind==="couverture"&&coverSrc){
    // Flou : image réduite puis agrandie par étapes (Safari n'a pas de filtre de flou sur les canvas).
    const img=await grayCover(coverSrc);let k=makeCanvas(14,Math.max(8,Math.round(14*H/W)));
    {const q=k.getContext("2d"),m=makeCanvas(112,Math.round(112*H/W)),r=m.getContext("2d");r.imageSmoothingQuality="high";const sh=img.height*.56,s0=Math.max(m.width/img.width,m.height/sh),sw=m.width/s0,sy=m.height/s0;r.drawImage(img,(img.width-sw)/2,0,sw,sy,0,0,m.width,m.height);q.imageSmoothingQuality="high";q.drawImage(m,0,0,k.width,k.height)}
    while(k.width<W/3){const n=makeCanvas(k.width*2,k.height*2),q=n.getContext("2d");q.imageSmoothingEnabled=true;q.imageSmoothingQuality="high";q.drawImage(k,0,0,n.width,n.height);k=n}
    c.drawImage(k,-W*.06,-H*.06,W*1.12,H*1.12);
    const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,"rgba(5,5,5,.6)");g.addColorStop(.5,"rgba(5,5,5,.5)");g.addColorStop(1,"rgba(5,5,5,.86)");c.fillStyle=g;c.fillRect(0,0,W,H);grain(c,W,H,.12);
  }
  return WHITE;
}
export async function drawLogo(c,base,x,y,w,ink,align="left"){const i=await loadImage(base+`assets/mail/logo-${ink===WHITE?"blanc":"noir"}.png`),h=w*i.height/i.width;c.drawImage(i,align==="center"?x-w/2:align==="right"?x-w:x,y,w,h);return h}
const soft=(ink,a)=>ink===WHITE?`rgba(255,255,255,${a})`:`rgba(10,10,10,${a})`;
// Prix : ancien barré, nouveau, réduction en rouge. Renvoie la largeur dessinée.
export function drawPrice(c,p,x,y,size,ink,align="left"){
  const parts=[];c.textBaseline="alphabetic";
  if(p.old){c.font=sans(size*.5,600);parts.push(["old",p.old,c.measureText(p.old).width])}
  c.font=sans(size,800);parts.push(["now",p.now,c.measureText(p.now).width]);
  if(p.off){c.font=sans(size*.42,800);parts.push(["off",p.off,c.measureText(p.off).width+size*.42])}
  const gap=size*.26,total=parts.reduce((s,q)=>s+q[2],0)+gap*(parts.length-1);let X=align==="center"?x-total/2:align==="right"?x-total:x;
  const by=y+size*.74;
  parts.forEach(([k,t,w])=>{c.textAlign="left";
    if(k==="old"){c.font=sans(size*.5,600);c.fillStyle=soft(ink,.62);c.fillText(t,X,by);c.fillRect(X,by-size*.2,w,Math.max(2,size*.035))}
    else if(k==="now"){c.font=sans(size,800);c.fillStyle=ink;c.fillText(t,X,by)}
    else{c.fillStyle=RED;c.fillRect(X,by-size*.66,w,size*.72);c.font=sans(size*.42,800);c.fillStyle=WHITE;c.textAlign="center";c.fillText(t,X+w/2,by-size*.15)}
    X+=w+gap});
  return total;
}
export function ribbon(c,x,y,w,h,color){ // ruban et nœud, centré en x
  const t=w*.1;c.fillStyle=color;c.fillRect(x-t/2,y,t,h);
  const by=y+h*.3,r=w*.17;c.strokeStyle=color;c.lineWidth=t*.5;c.lineJoin="miter";
  [-1,1].forEach(d=>{c.beginPath();c.moveTo(x,by);c.bezierCurveTo(x+d*r*.6,by-r*1.1,x+d*r*1.7,by-r*.9,x+d*r*1.55,by-r*.1);c.bezierCurveTo(x+d*r*1.4,by+r*.35,x+d*r*.6,by+r*.2,x,by);c.stroke();
    c.beginPath();c.moveTo(x,by);c.lineTo(x+d*r*.95,by+r*1.15);c.lineTo(x+d*r*.5,by+r*.98);c.lineTo(x+d*r*.2,by+r*1.35);c.closePath();c.fill()});
  c.fillRect(x-t*.62,by-t*.5,t*1.24,t);
}

// ---------- Modèles ----------
export const MODELS=[
  {id:"couverture",name:"Couverture",need:1,bg:"couverture"},
  {id:"affiche",name:"Affiche",need:1,bg:"marbre-noir"},
  {id:"phrase",name:"Phrase",need:1,bg:"blanc"},
  {id:"promo",name:"Promo",need:1,bg:"noir"},
  {id:"selection",name:"Sélection",need:3,bg:"temple"},
  {id:"plus",name:"PLUS",need:0,bg:"temple"},
  {id:"pro",name:"PRO",need:0,bg:"marbre-blanc"},
  {id:"code",name:"Code promo",need:0,bg:"marbre-noir"},
  {id:"cadeau",name:"Cadeau",need:0,bg:"temple"},
  {id:"audio",name:"Livre audio",need:1,bg:"noir"}
];
/* o : {model,format,bg,base,covers:[src],kicker,title,text,price:{now,old,off}|null,code,cta,lines:[..],footer:true} */
export async function renderImage(o,scale=1){
  await fontsReady();
  const F=FORMATS.find(f=>f.id===o.format)||FORMATS[0],W=F.w,H=F.h,cv=makeCanvas(Math.round(W*scale),Math.round(H*scale)),c=cv.getContext("2d");c.scale(scale,scale);c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";
  const tall=H>W*1.6,wide=W>H*1.4,ink=await background(c,W,H,o.bg,o.base,o.covers[0]),rev=ink===WHITE?INK:WHITE;
  const px=wide?56:76,top=tall?236:wide?50:70,bottom=tall?1920-250:H-(wide?46:64);
  // Signature : logo à gauche, adresse du site à droite.
  let end=bottom;
  const lw=wide?150:196,lh=lw*112/520;
  await drawLogo(c,o.base,px,bottom-lh,lw,ink);
  c.font=sans(wide?21:27,700);c.textAlign="right";c.textBaseline="alphabetic";c.fillStyle=ink;c.fillText("editionspromet.fr",W-px,bottom-lh*.16);
  end=bottom-lh-(wide?26:tall?62:40);
  const box={x:px,y:top,w:W-px*2,h:end-top};
  await (DRAW[o.model]||DRAW.couverture)(c,{...o,W,H,tall,wide,ink,rev,box});
  return cv;
}
function kicker(c,o,x,y,align="left",size){const s=size||(o.wide?24:36);if(!o.kicker)return y;c.font=sans(s,750);c.fillStyle=o.ink;c.textAlign=align;c.textBaseline="alphabetic";c.fillText(o.kicker,x,y+s*.76);return y+s*1.75}
// Bas de page commun : texte court puis prix et bouton. Dessiné depuis le bas, renvoie le haut occupé.
function closing(c,o,x,w,yBottom,align="left"){
  let y=yBottom;const ax=align==="center"?x+w/2:x;
  if(o.cta){const s=o.wide?22:32,h=s*2.5;y-=h;button(c,o.cta,ax,y,{align,size:s,fill:o.ink,ink:o.rev,maxW:w});y-=o.wide?18:30}
  if(o.price){const s=o.wide?50:o.tall?92:76;y-=s*.8;drawPrice(c,o.price,ax,y,s,o.ink,align);y-=o.wide?14:26}
  return y;
}
const DRAW={
  async couverture(c,o){
    const b=o.box;
    if(o.wide){
      const cw=Math.min(b.h/1.5*1.02,330),ch=cw*1.5;await drawCover(c,o.covers[0],b.x,b.y+(b.h-ch)/2,cw);
      const x=b.x+cw+54,w=b.w-cw-54;let y=kicker(c,o,x,b.y+8);const low=closing(c,o,x,w,b.y+b.h);
      const f=titleFit(c,o.title,{maxW:w,maxH:(low-y)*(o.text?.6:.95),max:96,min:30});y=drawText(c,f,x,y+4,{color:o.ink,display:true})+20;
      if(o.text){const t=fitText(c,o.text,{font:s=>sans(s,600),maxW:w,maxH:low-y-10,max:23,min:15,lh:1.35});drawText(c,t,x,y,{color:soft(o.ink,.8)})}
      return;
    }
    let y=o.kicker?kicker(c,o,o.W/2,b.y,"center")+(o.tall?26:6):b.y;
    let low=closing(c,o,b.x,b.w,b.y+b.h,"center"),after=()=>{};
    if(o.text){const t=fitText(c,o.text,{font:s=>sans(s,600),maxW:b.w*.94,maxH:o.tall?170:96,max:o.tall?42:33,min:20,lh:1.36}),h=textHeight(c,t);const ty=low-h-6;after=()=>drawText(c,t,o.W/2,ty,{align:"center",color:soft(o.ink,.9)});low-=h+(o.tall?52:32)}
    const ch=Math.min(low-y,b.w*(o.tall?1.02:.9)*1.5),cw=ch/1.5;await drawCover(c,o.covers[0],(o.W-cw)/2,y+(low-y-ch)/2,cw); // le texte passe au-dessus de l'ombre du livre
    after();
  },
  async affiche(c,o){
    const b=o.box,w=o.wide?b.w*.56:b.w;
    if(o.wide){const cw=310;await drawCover(c,o.covers[0],o.W-cw-96,70,cw,{rot:7})}
    let y=kicker(c,o,b.x,b.y);
    const f=titleFit(c,o.title,{maxW:w,maxH:b.h*(o.wide?.56:o.tall?.4:.38),max:o.wide?120:o.tall?250:200,min:34});y=drawText(c,f,b.x,y+6,{color:o.ink,display:true});
    if(o.wide){const low=closing(c,o,b.x,w,b.y+b.h);if(o.text&&low-y>50){const t=fitText(c,o.text,{font:s=>sans(s,600),maxW:w*.94,maxH:low-y-34,max:23,min:15,lh:1.35});drawText(c,t,b.x,y+24,{color:soft(o.ink,.8)})}return}
    y+=o.tall?50:34;const left=b.w*.4,room=b.y+b.h-y,cw=Math.min(b.w*.56,room/1.5*1.04);
    await drawCover(c,o.covers[0],b.x+b.w-cw-8,y+(room-cw*1.5)/2,cw,{rot:4});
    const lw=b.w-cw-44;let low=closing(c,o,b.x,lw,b.y+b.h);
    if(o.text){const t=fitText(c,o.text,{font:s=>sans(s,600),maxW:Math.min(left+60,lw),maxH:low-y-30,max:o.tall?42:32,min:19,lh:1.38});drawText(c,t,b.x,y+22,{color:soft(o.ink,.86)})}
  },
  async phrase(c,o){
    const b=o.box,cw=o.wide?118:o.tall?220:150,ch=cw*1.5,fy=b.y+b.h-ch;let y=kicker(c,o,b.x,b.y);
    const f=titleFit(c,o.text||o.title,{maxW:b.w,maxH:fy-y-(o.wide?34:70),max:o.wide?84:o.tall?168:124,min:26});drawText(c,f,b.x,y+6,{color:o.ink,display:true});
    c.fillStyle=o.ink;c.fillRect(b.x,fy-(o.wide?20:38),b.w,o.wide?2:3);await drawCover(c,o.covers[0],b.x,fy,cw,{shadow:.3});
    const x=b.x+cw+(o.wide?26:40),w=b.x+b.w-x;let ty=fy+4;
    const t=titleFit(c,o.title,{maxW:w,maxH:ch*.46,max:o.wide?42:64,min:20});ty=drawText(c,t,x,ty,{color:o.ink,display:true})+(o.wide?14:24);
    if(o.author){const a=fitText(c,o.author,{font:s=>sans(s,650),maxW:w,max:o.wide?20:30,min:14,lines:1});ty=drawText(c,a,x,ty,{color:soft(o.ink,.7)})+(o.wide?12:24)}
    if(o.price)drawPrice(c,o.price,x,fy+ch-(o.wide?34:o.tall?60:50),o.wide?34:o.tall?62:50,o.ink);
  },
  async promo(c,o){
    const b=o.box,big=o.big||o.price?.off||"PROMO",rw=o.wide?b.w*.6:o.W*1.06,rx=o.wide?-20:-o.W*.03;let y=b.y;
    const f=titleFit(c,big,{maxW:o.wide?b.w*.5:b.w,maxH:o.wide?230:o.tall?470:300,max:700,lines:1}),th=textHeight(c,f,true),pad=o.wide?34:56;
    if(o.wide){const cw=Math.min(300,b.h/1.5);await drawCover(c,o.covers[0],b.x+b.w-cw-30,b.y+(b.h-cw*1.5)/2,cw,{rot:4})}
    y=kicker(c,o,b.x,y)+(o.kicker?(o.wide?4:18):0);
    cutPath(c,rx,y,rw,th+pad*2,.8);c.fillStyle=RED;c.fill();drawText(c,f,b.x,y+pad,{color:WHITE,display:true});y+=th+pad*2+(o.wide?24:46);
    if(o.wide){const w=b.w*.56,low=closing(c,{...o,price:o.price?{...o.price,off:""}:null,cta:""},b.x,w,b.y+b.h);const t=titleFit(c,o.title,{maxW:w,maxH:low-y-6,max:54,min:20});drawText(c,t,b.x,y,{color:o.ink,display:true});return}
    const room=b.y+b.h-y,cw=Math.min(b.w*.47,room/1.5),x=b.x+cw+48,w=b.w-cw-48;await drawCover(c,o.covers[0],b.x,y+(room-cw*1.5)/2,cw,{rot:-2});
    let low=y+(room+cw*1.5)/2;low=closing(c,{...o,price:null},x,w,low);
    if(o.price){const s=o.tall?104:80;c.font=sans(s,800);const k=Math.min(1,w/c.measureText(o.price.now).width);drawPrice(c,{now:o.price.now},x,low-s*k*.8,s*k,o.ink);low-=s*k+16;if(o.price.old){drawPrice(c,{now:"",old:o.price.old},x,low-s*k*.62,s*k*.9,o.ink);low-=s*k*.6}}
    const t=titleFit(c,o.title,{maxW:w,maxH:Math.max(60,low-y-(o.text?110:40)),max:o.tall?92:66,min:24});let ty=drawText(c,t,x,y+(room-cw*1.5)/2,{color:o.ink,display:true})+34;
    if(o.text&&low-ty>50){const q=fitText(c,o.text,{font:s=>sans(s,600),maxW:w,maxH:low-ty-20,max:o.tall?38:32,min:18,lh:1.36});if(q.size>=26)drawText(c,q,x,ty,{color:soft(o.ink,.8)})}
  },
  async selection(c,o){
    const b=o.box,n=Math.min(5,o.covers.length),list=o.covers.slice(0,n);let y=kicker(c,o,b.x,b.y);
    const tw=o.wide?b.w*.46:b.w,f=titleFit(c,o.title,{maxW:tw,maxH:b.h*(o.wide?.5:o.tall?.3:.28),max:o.wide?92:o.tall?190:132,min:30});y=drawText(c,f,b.x,y+6,{color:o.ink,display:true});
    const low=closing(c,o,b.x,o.wide?tw:b.w,b.y+b.h);
    if(o.text&&low-y>60){const t=fitText(c,o.text,{font:s=>sans(s,600),maxW:tw,maxH:o.wide?low-y-30:130,max:o.wide?24:40,min:16,lh:1.35});const yy=drawText(c,t,b.x,y+(o.wide?26:46),{color:soft(o.ink,.84)});if(!o.wide)y=yy}
    const area=o.wide?{x:b.x+b.w*.5,y:b.y,w:b.w*.5,h:b.h}:{x:b.x,y:y+(o.tall?70:44),w:b.w,h:low-y-(o.tall?110:70)};
    const spread=n<=1?0:1,cw=Math.min(area.h/1.5*.94,area.w/(1+spread*.46*(n-1))*(n>3?1:.98)),step=n>1?(area.w-cw)/(n-1):0,x0=n>1?area.x:area.x+(area.w-cw)/2;
    const order=[...Array(n).keys()].sort((p,q)=>Math.abs(q-(n-1)/2)-Math.abs(p-(n-1)/2));
    for(const i of order){const d=i-(n-1)/2;await drawCover(c,list[i],x0+step*i,area.y+(area.h-cw*1.5)/2+Math.abs(d)*cw*.045,cw,{rot:d*3.2})}
  },
  async plus(c,o){return DRAW.formule(c,o,"PLUS")},
  async pro(c,o){return DRAW.formule(c,o,"PRO")},
  async formule(c,o,name){
    const b=o.box,lines=(o.lines||[]).slice(0,4);
    if(o.wide){
      let y=kicker(c,o,b.x,b.y);const f=titleFit(c,name,{maxW:b.w*.46,maxH:250,max:400,lines:1});drawText(c,f,b.x,y+8,{color:o.ink});
      closing(c,o,b.x,b.w*.46,b.y+b.h);const x=b.x+b.w*.54,w=b.w*.46,h=Math.min(76,b.h/Math.max(1,lines.length)),y0=b.y+(b.h-h*lines.length)/2;
      lines.forEach((l,i)=>{c.fillStyle=soft(o.ink,.35);c.fillRect(x,y0+i*h,w,1.5);const t=fitText(c,l,{font:s=>sans(s,650),maxW:w,max:25,min:15,lines:1});drawText(c,t,x,y0+i*h+h/2-t.size*.36,{color:o.ink})});return;
    }
    let y=kicker(c,o,b.x,b.y)+6;const f=titleFit(c,name,{maxW:b.w,maxH:b.h*(o.tall?.4:.36),max:900,lines:1});y=drawText(c,f,b.x,y,{color:o.ink});
    let low=closing(c,o,b.x,b.w,b.y+b.h);
    if(o.text){const t=fitText(c,o.text,{font:s=>sans(s,600),maxW:b.w,max:o.tall?32:27,min:18,lines:1}),h=textHeight(c,t);low-=h;drawText(c,t,b.x,low,{color:soft(o.ink,.78)});low-=o.tall?34:22}
    const h=Math.min(o.tall?112:74,(low-y-40)/Math.max(1,lines.length)),y0=low-h*lines.length-(o.tall?30:8);
    lines.forEach((l,i)=>{c.fillStyle=soft(o.ink,.4);c.fillRect(b.x,y0+i*h,b.w,2);const t=fitText(c,l,{font:s=>sans(s,650),maxW:b.w,max:o.tall?42:32,min:18,lines:1});drawText(c,t,b.x,y0+i*h+h/2-t.size*.36,{color:o.ink})});
  },
  async code(c,o){
    const b=o.box;let y=kicker(c,o,b.x,b.y);const tw=o.wide?b.w*.48:b.w;
    const f=titleFit(c,o.title,{maxW:tw,maxH:b.h*(o.wide?.62:o.tall?.42:.4),max:o.wide?170:420,min:34});y=drawText(c,f,b.x,y+6,{color:o.ink,display:true});
    const card=o.wide?{x:b.x+b.w*.53,w:b.w*.47,h:230}:{x:b.x,w:b.w,h:o.tall?390:250};card.y=o.wide?b.y+(b.h-card.h)/2:b.y+b.h-card.h;
    cutPath(c,card.x,card.y,card.w,card.h,.7);c.fillStyle=o.ink;c.fill();
    const s1=o.wide?21:30;c.font=sans(s1,700);c.textAlign="center";c.fillStyle=soft(o.rev,.7);c.fillText("Votre code",card.x+card.w/2,card.y+card.h*.24);
    const k=titleFit(c,o.code||"VOTRE-CODE",{maxW:card.w*.86,maxH:card.h*.36,max:200,lines:1}),kh=textHeight(c,k);drawText(c,k,card.x+card.w/2,card.y+card.h*.55-kh/2,{align:"center",color:o.rev});
    c.font=sans(s1,700);c.textAlign="center";c.fillStyle=o.rev;c.fillText(o.cta||"À entrer au moment de payer",card.x+card.w/2,card.y+card.h*(o.tall?.86:.9));
    const low=o.wide?b.y+b.h:card.y-40;if(o.text&&low-y>50){const t=fitText(c,o.text,{font:s=>sans(s,600),maxW:tw,maxH:low-y-30,max:o.wide?24:o.tall?42:32,min:16,lh:1.36});drawText(c,t,b.x,y+(o.wide?24:44),{color:soft(o.ink,.86)})}
  },
  async cadeau(c,o){
    const b=o.box;const tw=o.wide?b.w*.46:b.w;let y=kicker(c,o,b.x,b.y);
    const f=titleFit(c,o.title,{maxW:tw,maxH:b.h*(o.wide?.5:.3),max:o.wide?92:o.tall?190:130,min:30});y=drawText(c,f,b.x,y+6,{color:o.ink,display:true});
    const low=closing(c,o,b.x,tw,b.y+b.h);
    if(o.text&&low-y>60){const t=fitText(c,o.text,{font:s=>sans(s,600),maxW:tw,maxH:o.wide?low-y-30:130,max:o.wide?24:40,min:16,lh:1.35});const yy=drawText(c,t,b.x,y+(o.wide?26:46),{color:soft(o.ink,.86)});if(!o.wide)y=yy}
    const A=o.wide?{x:b.x+b.w*.52,y:b.y,w:b.w*.48,h:b.h}:{x:b.x,y:y+50,w:b.w,h:low-y-90},r=1.5,w=Math.min(A.w*.96,A.h*r),h=w/r,x=A.x+(A.w-w)/2,yy=A.y+(A.h-h)/2;
    c.save();c.translate(x+w/2,yy+h/2);c.rotate(-3*Math.PI/180);c.translate(-w/2,-h/2);c.shadowColor="rgba(0,0,0,.5)";c.shadowBlur=50;c.shadowOffsetY=24;cutPath(c,0,0,w,h,.5);c.fillStyle=o.ink;c.fill();c.shadowColor="transparent";
    const n=titleFit(c,o.plan||"PLUS",{maxW:w*.5,maxH:h*.44,max:400,lines:1});drawText(c,n,w*.07,h*.12,{color:o.rev});c.font=sans(h*.07,700);c.textAlign="left";c.fillStyle=o.rev;c.fillText("1 an de lecture",w*.07,h*.88);
    c.save();cutPath(c,0,0,w,h,.5);c.clip();ribbon(c,w*.78,0,w*.62,h,o.rev);c.restore();c.restore();
  },
  async audio(c,o){
    const b=o.box;
    const wave=(x,y,w,h)=>{const n=Math.floor(w/(o.wide?11:16)),s=w/n;let r=11;for(let i=0;i<n;i++){r=(r*16807)%2147483647;const e=.28+.72*Math.abs(Math.sin(i*.31)*Math.cos(i*.083))*(.55+.45*(r%100)/100),bh=h*Math.max(.07,e);c.fillStyle=i<n*.38?o.ink:soft(o.ink,.34);c.fillRect(x+i*s,y+(h-bh)/2,s*.52,bh)}};
    if(o.wide){const cw=b.h/1.5;await drawCover(c,o.covers[0],b.x,b.y,cw);const x=b.x+cw+50,w=b.w-cw-50;let y=kicker(c,o,x,b.y);const low=closing(c,o,x,w,b.y+b.h);wave(x,low-92,w,80);const f=titleFit(c,o.title,{maxW:w,maxH:low-y-120,max:90,min:26});drawText(c,f,x,y+4,{color:o.ink,display:true});return}
    let y=kicker(c,o,b.x,b.y);const f=titleFit(c,o.title,{maxW:b.w,maxH:b.h*.24,max:o.tall?170:120,min:34});y=drawText(c,f,b.x,y+6,{color:o.ink,display:true})+(o.tall?60:36);
    let low=closing(c,o,b.x,b.w,b.y+b.h)-(o.price||o.cta?20:0);const wh=o.tall?170:110;wave(b.x,low-wh,b.w,wh);low-=wh+(o.tall?60:36);
    const ch=Math.min(low-y,b.w*1.2),cw=ch/1.5;await drawCover(c,o.covers[0],b.x,y+(low-y-ch)/2,cw);
    if(o.text){const x=b.x+cw+46,w=b.w-cw-46,t=fitText(c,o.text,{font:s=>sans(s,600),maxW:w,maxH:ch*.8,max:o.tall?44:33,min:18,lh:1.4});drawText(c,t,x,y+(low-y-ch)/2+6,{color:soft(o.ink,.86)})}
  }
};

// ---------- Fichiers ----------
export const toBlob=(cv,type="image/png",q=.93)=>new Promise(r=>cv.toBlob(r,type,q));
export function saveBlob(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
let crcTable=null;
function crc32(d){if(!crcTable)crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0});let c=0xFFFFFFFF;for(let i=0;i<d.length;i++)c=crcTable[(c^d[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
export async function makeZip(files){ // [{name,data:Blob|string}]
  const enc=new TextEncoder(),parts=[],dir=[];let off=0;const now=new Date(),dt=((now.getFullYear()-1980)<<25|(now.getMonth()+1)<<21|now.getDate()<<16|now.getHours()<<11|now.getMinutes()<<5)>>>0;
  for(const f of files){
    const d=typeof f.data==="string"?enc.encode(f.data):new Uint8Array(await f.data.arrayBuffer()),n=enc.encode(f.name),crc=crc32(d);
    const head=(sig,extra)=>{const v=new DataView(new ArrayBuffer(extra?46:30));let p=0;const u2=x=>{v.setUint16(p,x,true);p+=2},u4=x=>{v.setUint32(p,x>>>0,true);p+=4};u4(sig);if(extra)u2(20);u2(20);u2(0x800);u2(0);u4(dt);u4(crc);u4(d.length);u4(d.length);u2(n.length);u2(0);if(extra){u2(0);u2(0);u2(0);u4(0);u4(off)}return new Uint8Array(v.buffer)};
    dir.push(head(0x02014b50,true),n);const h=head(0x04034b50,false);parts.push(h,n,d);off+=h.length+n.length+d.length;
  }
  const size=dir.reduce((s,x)=>s+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,size,true);e.setUint32(16,off,true);
  return new Blob([...parts,...dir,new Uint8Array(e.buffer)],{type:"application/zip"});
}
