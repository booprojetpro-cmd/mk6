// Affiches PROMET : un tableau ancien, un grand titre, le prix. Et l'enregistrement des fichiers.
const WHITE="#ffffff",INK="#0a0a0a",RED="#d6301f";
const SANS='-apple-system,BlinkMacSystemFont,"Helvetica Neue",Helvetica,Arial,sans-serif';
export const FORMATS=[{id:"story",label:"Story",w:1080,h:1920},{id:"portrait",label:"Post",w:1080,h:1350},{id:"carre",label:"Carré",w:1080,h:1080}];

// ---------- Outils ----------
const images=new Map();
function loadImage(src){
  if(!images.has(src))images.set(src,new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>{images.delete(src);ko(new Error("Image introuvable : "+src))};i.src=src}));
  return images.get(src);
}
async function fontsReady(){try{await document.fonts.load("80px Anton","ÉAé")}catch{}}
const disp=s=>`${s}px Anton, Impact, sans-serif`;
const sans=(s,w=600)=>`${w} ${s}px ${SANS}`;
const upper=t=>String(t||"").replace(/…/g,"...").toLocaleUpperCase("fr-FR");
const hasAccent=t=>/[ÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ]/.test(t);
function makeCanvas(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return c}

function wrapText(c,text,maxW){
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
function fitText(c,text,{font,maxW,maxH=1e9,max,min=12,lh=1.2,lines:maxLines=99}){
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
function drawText(c,f,x,y,{align="left",color=WHITE,display=false}={}){
  c.font=f.font;c.fillStyle=color;c.textAlign=align;c.textBaseline="alphabetic";
  const m=c.measureText("H"),cap=m.actualBoundingBoxAscent||f.size*.73,step=f.size*f.lh,top=y+(display&&hasAccent(f.lines[0])?f.size*.17:0);
  f.lines.forEach((l,i)=>c.fillText(l,x,top+cap+i*step));
  return top+cap+(f.lines.length-1)*step;
}
function titleFit(c,text,o){const t=upper(text);return fitText(c,t,{font:disp,lh:hasAccent(t)?1.24:1.08,...o})}
function textHeight(c,f,display=false){c.font=f.font;const cap=c.measureText("H").actualBoundingBoxAscent||f.size*.73;return cap+(f.lines.length-1)*f.size*f.lh+(display&&hasAccent(f.lines[0])?f.size*.17:0)}

function coverFit(c,img,x,y,w,h,fx=.5,fy=.5){
  const s=Math.max(w/img.width,h/img.height),sw=w/s,sh=h/s;c.drawImage(img,(img.width-sw)*fx,(img.height-sh)*fy,sw,sh,x,y,w,h);
}
async function drawLogo(c,base,x,y,w,ink,align="left"){const i=await loadImage(base+`assets/mail/logo-${ink===WHITE?"blanc":"noir"}.png`),h=w*i.height/i.width;c.drawImage(i,align==="center"?x-w/2:align==="right"?x-w:x,y,w,h);return h}

// ---------- Affiche ----------
// Un passe-partout noir ou blanc, le tableau en couleurs dessus, le texte en dessous. Comme une affiche de musée.
/* o : {image, fond:"noir"|"blanc", titre, texte, prix:{label,now,old,off}|null, code, auteur, format} */
export async function affiche(o,echelle=1){
  await fontsReady();
  const F=FORMATS.find(f=>f.id===o.format)||FORMATS[0],W=F.w,H=F.h,cv=makeCanvas(Math.round(W*echelle),Math.round(H*echelle)),c=cv.getContext("2d");c.scale(echelle,echelle);c.imageSmoothingQuality="high";
  const haut=H>W*1.6,noir=o.fond!=="blanc",fond=noir?INK:WHITE,ink=noir?WHITE:INK,gris=noir?"rgba(255,255,255,.72)":"rgba(10,10,10,.66)";
  c.fillStyle=fond;c.fillRect(0,0,W,H);
  const m=haut?64:56,top=haut?210:m,bas=H-(haut?230:m),w=W-m*2;
  // Pied : logo et adresse
  const lh=170*112/520;await drawLogo(c,"",m,bas-lh,170,ink);c.font=sans(27,650);c.textAlign="right";c.textBaseline="alphabetic";c.fillStyle=ink;c.fillText("editionspromet.fr",W-m,bas-lh*.18);
  let y=bas-lh-(haut?56:38);const poses=[];
  // Le texte se mesure de bas en haut, le tableau prend toute la place qui reste.
  if(o.code){const s=haut?36:30,h=s*2.3;y-=h;const yy=y;poses.push(()=>{c.font=sans(s,600);c.textBaseline="middle";c.textAlign="left";const t="Code ",a=c.measureText(t).width;c.fillStyle=gris;c.fillText(t,m,yy+h/2);c.font=sans(s,800);const l=c.measureText(o.code).width;c.fillStyle=ink;c.fillRect(m+a+6,yy+h*.12,l+34,h*.76);c.fillStyle=fond;c.fillText(o.code,m+a+23,yy+h/2+1);c.font=sans(s,600);c.fillStyle=gris;c.fillText("−10 % en plus",m+a+62+l,yy+h/2)});y-=haut?26:16}
  if(o.prix){
    const s=haut?92:o.format==="carre"?64:78;y-=s;const by=y+s*.86;poses.push(()=>{c.textBaseline="alphabetic";c.textAlign="left";let x=m;c.font=sans(s,800);c.fillStyle=ink;c.fillText(o.prix.now,x,by);x+=c.measureText(o.prix.now).width+s*.28;
      if(o.prix.old){c.font=sans(s*.46,600);c.fillStyle=gris;c.fillText(o.prix.old,x,by);const l=c.measureText(o.prix.old).width;c.fillRect(x,by-s*.17,l,3);x+=l+s*.26}
      if(o.prix.off){c.font=sans(s*.42,800);const l=c.measureText(o.prix.off).width+s*.4;c.fillStyle=RED;c.fillRect(x,by-s*.56,l,s*.64);c.fillStyle=WHITE;c.textAlign="center";c.fillText(o.prix.off,x+l/2,by-s*.1);x+=l+s*.26;c.textAlign="left"}
      c.font=sans(s*.38,650);c.fillStyle=gris;if(x+c.measureText(o.prix.label).width<W-m)c.fillText(o.prix.label,x,by)});y-=haut?34:20;
  }
  if(o.texte){const f=fitText(c,o.texte,{font:s=>sans(s,600),maxW:w,maxH:haut?150:96,max:haut?40:31,min:20,lh:1.36}),h=textHeight(c,f);y-=h;const yy=y;poses.push(()=>drawText(c,f,m,yy,{color:gris}));y-=haut?44:32}
  const t=titleFit(c,o.titre,{maxW:w,maxH:haut?430:o.format==="carre"?190:290,max:haut?190:o.format==="carre"?120:160,min:46,lines:4}),th=textHeight(c,t,true);y-=th;const ty=y;poses.push(()=>drawText(c,t,m,ty,{color:ink,display:true}));y-=haut?52:36;
  const img=await loadImage(o.image);c.save();c.beginPath();c.rect(m,top,w,y-top);c.clip();coverFit(c,img,m,top,w,y-top,.5,.42);c.restore();
  poses.forEach(p=>p());return cv;
}

// ---------- Fichiers ----------
export const toBlob=(cv,type="image/png",q=.93)=>new Promise(r=>cv.toBlob(r,type,q));
export function saveBlob(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
