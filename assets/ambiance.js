// Ambiance légère de la page Tarifs pendant une fête : neige, pétales, feuilles… Chargé seulement quand une offre est en cours (ou en aperçu).
(()=>{
  const R=Math.random,T=Math.PI*2;
  // n : un élément pour n pixels carrés ; max : plafond. pose : un élément neuf ; dessin : dans un repère déjà placé et tourné.
  const flocon=(c,s)=>{c.lineWidth=Math.max(.8,s*.09);c.beginPath();for(let i=0;i<6;i++){c.save();c.rotate(i*T/6);c.moveTo(0,0);c.lineTo(0,s);c.moveTo(0,s*.6);c.lineTo(s*.24,s*.84);c.moveTo(0,s*.6);c.lineTo(-s*.24,s*.84);c.restore()}c.stroke()};
  const rond=(c,s)=>{c.beginPath();c.arc(0,0,s,0,T);c.fill()};
  const M={
    neige:{n:15000,max:110,pose:()=>{const s=1+R()**2*3.6;return {s,vy:14+s*11,vx:5,osc:14,a:.45+R()*.5}},dessin:(c,p)=>{c.fillStyle="#fff";rond(c,p.s)}},
    givre:{n:42000,max:44,pose:()=>{const s=4+R()*8;return {s,vy:9+s*1.6,vx:4,osc:16,vr:.25,a:.35+R()*.45}},dessin:(c,p)=>{c.strokeStyle="#eaf4ff";flocon(c,p.s)}},
    coeurs:{n:62000,max:24,pose:()=>({s:6+R()*9,vy:-(13+R()*15),vx:0,osc:22,a:.5+R()*.4,k:R()<.5?"#ff8fa6":"#ffd3dc"}),dessin:(c,p)=>{const s=p.s;c.rotate(Math.sin(p.t)*.22);c.fillStyle=p.k;c.beginPath();c.moveTo(0,s*.9);c.bezierCurveTo(-s*1.5,-s*.1,-s*.8,-s*1.1,0,-s*.35);c.bezierCurveTo(s*.8,-s*1.1,s*1.5,-s*.1,0,s*.9);c.fill()}},
    petales:{n:36000,max:44,pose:()=>({s:4+R()*5,vy:18+R()*16,vx:13,osc:26,vr:.9,a:.6+R()*.35,k:["#ffe1ea","#fff","#ffc4d6"][R()*3|0]}),dessin:(c,p)=>{c.scale(1,.45+.5*Math.abs(Math.cos(p.t*1.3)));c.fillStyle=p.k;c.beginPath();c.moveTo(0,-p.s);c.quadraticCurveTo(p.s*1.15,-p.s*.2,0,p.s);c.quadraticCurveTo(-p.s*1.15,-p.s*.2,0,-p.s);c.fill()}},
    pages:{n:95000,max:16,pose:()=>({s:9+R()*8,vy:15+R()*10,vx:7,osc:34,vr:.45,a:.65+R()*.3}),dessin:(c,p)=>{const s=p.s;c.scale(.45+.55*Math.abs(Math.cos(p.t*.9)),1);c.fillStyle="#fbf6e9";c.fillRect(-s*.7,-s,s*1.4,s*2);c.fillStyle="rgba(60,50,40,.42)";for(let i=0;i<5;i++)c.fillRect(-s*.48,-s*.66+i*s*.3,s*(i===4?.5:.96),Math.max(.8,s*.06))}},
    lucioles:{n:34000,max:46,pose:()=>({s:1.6+R()*2,vy:-(3+R()*7),vx:3,osc:30,a:1,lueur:R()*T}),dessin:(c,p)=>{const f=.25+.75*Math.abs(Math.sin(p.t*.8+p.lueur)),g=c.createRadialGradient(0,0,0,0,0,p.s*6);g.addColorStop(0,`rgba(255,226,140,${.85*f})`);g.addColorStop(.25,`rgba(255,206,96,${.32*f})`);g.addColorStop(1,"rgba(255,200,80,0)");c.fillStyle=g;rond(c,p.s*6)}},
    feuilles:{n:52000,max:30,pose:()=>({s:7+R()*7,vy:22+R()*16,vx:14,osc:36,vr:.8,a:.8+R()*.2,k:["#e58a2b","#c9561e","#f0b548","#a8431b"][R()*4|0]}),dessin:(c,p)=>{const s=p.s;c.scale(.5+.5*Math.abs(Math.cos(p.t)),1);c.fillStyle=p.k;c.beginPath();c.moveTo(0,-s);c.bezierCurveTo(s*.95,-s*.5,s*.75,s*.55,0,s*.85);c.bezierCurveTo(-s*.75,s*.55,-s*.95,-s*.5,0,-s);c.fill();c.strokeStyle="rgba(70,28,8,.5)";c.lineWidth=.9;c.beginPath();c.moveTo(0,-s*.7);c.lineTo(0,s*1.3);c.stroke()}},
    chauves:{n:120000,max:11,cote:true,pose:()=>({s:9+R()*12,vy:(R()-.5)*5,vx:34+R()*30,osc:0,a:.9}),dessin:(c,p)=>{const s=p.s,b=Math.sin(p.t*7)*.55;c.translate(0,Math.sin(p.t*1.4)*12);c.fillStyle="#070812";[-1,1].forEach(d=>{c.beginPath();c.moveTo(0,-s*.12);c.quadraticCurveTo(d*s*.55,-s*(.5+b),d*s*1.35,-s*(.1+b*.7));c.quadraticCurveTo(d*s*1.02,s*.02,d*s*.88,s*.22);c.quadraticCurveTo(d*s*.62,s*.02,d*s*.42,s*.26);c.quadraticCurveTo(d*s*.2,s*.08,0,s*.34);c.fill()});rond(c,s*.17)}},
    etincelles:{n:30000,max:48,pose:()=>({s:.9+R()*1.7,vy:26+R()*44,vx:0,osc:5,a:.5+R()*.5}),dessin:(c,p)=>{const h=p.s*9,g=c.createLinearGradient(0,-h,0,p.s);g.addColorStop(0,"rgba(255,190,90,0)");g.addColorStop(1,"rgba(255,226,170,.95)");c.fillStyle=g;c.fillRect(-p.s*.4,-h,p.s*.8,h);c.fillStyle="#fff3d6";rond(c,p.s*.75)}}
  };
  let boucle=0,taille=null;
  function stop(){cancelAnimationFrame(boucle);boucle=0;if(taille){removeEventListener("resize",taille);taille=null}}
  function start(cv,nom,anime=true){
    stop();const m=M[nom],c=cv.getContext("2d");let W=0,H=0,l=[],avant=0;if(!m)return c.clearRect(0,0,cv.width,cv.height);
    const neuf=partout=>{const p={t:R()*T,r:R()*T,vr:0,...m.pose()};p.x=R()*W;p.y=R()*H;if(!partout){if(m.cote){p.x=-40;p.y=R()*H*.7}else p.y=p.vy<0?H+30:-30}return p};
    const trace=()=>{c.clearRect(0,0,W,H);for(const p of l){c.save();c.globalAlpha=p.a;c.translate(p.x+Math.sin(p.t*.7)*p.osc,p.y);if(p.vr)c.rotate(p.r);m.dessin(c,p);c.restore()}};
    taille=()=>{const k=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*k;cv.height=H*k;c.setTransform(k,0,0,k,0,0);const n=Math.min(m.max,Math.round(W*H/m.n)+3);while(l.length<n)l.push(neuf(true));l.length=n;if(!anime)trace()};
    addEventListener("resize",taille);taille();if(!anime)return;
    const pas=t=>{boucle=requestAnimationFrame(pas);const d=Math.min(.05,(t-avant)/1000||0);avant=t;if(document.hidden)return;
      for(let i=0;i<l.length;i++){const p=l[i];p.t+=d;p.r+=p.vr*d;p.x+=p.vx*d;p.y+=p.vy*d;if(p.y>H+40||p.y<-50||p.x>W+60)l[i]=neuf(false)}trace()};
    boucle=requestAnimationFrame(pas);
  }
  window.PROMET_AMBIANCE={start,stop};
})();
