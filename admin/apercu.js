// Aperçu : tout le site d'un coup d'œil, avec l'an dernier à côté quand on le demande.
import {JOUR,jour0,plus,cle,lundi,fr,maj,nb,mot,court,ecart,ecartPct,signe,duAu} from "./outils.js";
import {graphe,tableau} from "./graphe.js";
import {TYPES} from "./donnees.js";
const PERIODES=[["jour","Aujourd’hui"],["semaine","Semaine"],["derniere","Semaine dernière"],["mois","Mois"],["annee","Année"]];
const GARDE="promet.admin.apercu";
export class Apercu{
  id="apercu";nom="Aperçu";
  constructor(s){this.s=s;this.ctx=s.ctx;this.p="semaine";this.n1=false;this.m="ca";this.chiffres=false;try{Object.assign(this,JSON.parse(localStorage.getItem(GARDE)||"{}"))}catch{}}
  // Une période : ses bornes, ses barres, et les mêmes un an plus tôt (les semaines commencent un lundi, comme l'an dernier).
  periode(n=0,now=new Date()){
    const id=this.p,an=d=>id==="semaine"||id==="derniere"?plus(d,-364*n):new Date(d.getFullYear()-n,d.getMonth(),d.getDate()),auj=an(jour0(now)),B=[];
    let de,a;
    if(id==="jour"){de=auj;a=plus(auj,1);for(let i=13;i>=0;i--){const d=plus(auj,-i);B.push({a:d,z:plus(d,1),tick:i?String(d.getDate()):"Auj.",nom:maj(fr(d,{weekday:"long",day:"numeric",month:"long"})),fort:!i})}}
    else if(id==="semaine"||id==="derniere"){de=plus(an(lundi(now)),id==="derniere"?-7:0);a=plus(de,7);for(let i=0;i<7;i++){const d=plus(de,i);B.push({a:d,z:plus(d,1),tick:maj(fr(d,{weekday:"short"}).replace(".","")),nom:maj(fr(d,{weekday:"long",day:"numeric",month:"long"}))})}}
    else if(id==="mois"){de=new Date(auj.getFullYear(),now.getMonth(),1);a=new Date(de.getFullYear(),de.getMonth()+1,1);for(let d=de;d<a;d=plus(d,1))B.push({a:d,z:plus(d,1),tick:d.getDate()===1||d.getDate()%5===0?String(d.getDate()):"",nom:maj(fr(d,{weekday:"long",day:"numeric",month:"long"}))})}
    else{de=new Date(auj.getFullYear(),0,1);a=new Date(de.getFullYear()+1,0,1);for(let m=0;m<12;m++){const d=new Date(de.getFullYear(),m,1);B.push({a:d,z:new Date(de.getFullYear(),m+1,1),tick:fr(d,{month:"short"}).replace(".",""),nom:maj(fr(d,{month:"long",year:"numeric"}))})}}
    // Pour comparer une période en cours, l'an dernier s'arrête au même moment.
    const fini=id==="derniere"||+now>=+a,coupe=n?(fini||id==="derniere"?+a:Math.min(+a,+auj+(+now-+jour0(now)))):Math.min(+a,+now);
    return {de,a,coupe,B};
  }
  titre(p){return this.p==="jour"?maj(fr(p.de,{weekday:"long",day:"numeric",month:"long"})):this.p==="mois"?maj(fr(p.de,{month:"long",year:"numeric"})):this.p==="annee"?String(p.de.getFullYear()):maj(duAu(p.de,plus(p.a,-1)))}
  visites(a,z,champ){const D=this.s.donnees,deb=D.premierJour();let t=0,vu=false;for(let d=jour0(a);d<z;d=plus(d,1)){const k=cle(d);if(deb&&k>=deb&&+d<=Date.now())vu=true;t+=D.visites(k)?.[champ]||0}return vu?t:null}
  mesures(){
    const {ctx}=this,D=this.s.donnees,euro=v=>ctx.money(v),somme=l=>l.reduce((t,p)=>t+D.montant(p),0);
    return [
      {id:"ca",nom:"Encaissé",fmt:euro,axe:v=>`${nb(v)} €`,v:(a,z)=>somme(D.ventes(a,z)),sous:(a,z)=>{const l=D.ventes(a,z);return l.length?`${euro(somme(l)/l.length)} par vente`:"Aucune vente"}},
      {id:"visites",nom:"Visites",fmt:v=>nb(v),axe:court,v:(a,z)=>this.visites(a,z,"visites"),sous:(a,z)=>mot(this.visites(a,z,"visiteurs")||0,"visiteur")},
      {id:"ventes",nom:"Ventes",fmt:v=>nb(v),axe:nb,v:(a,z)=>D.ventes(a,z).length,sous:(a,z)=>mot(new Set(D.ventes(a,z).map(p=>p.uid||p.email)).size,"client")},
      {id:"comptes",nom:"Comptes créés",fmt:v=>nb(v),axe:nb,v:(a,z)=>D.comptes(a,z).length,sous:()=>`${nb(D.comptes().length)} au total`},
      {id:"abos",nom:"PLUS et PRO vendus",fmt:v=>nb(v),axe:nb,v:(a,z)=>D.ventes(a,z).filter(p=>p.kind==="pass").length,sous:(a,z)=>{const l=D.ventes(a,z);return `${l.filter(p=>D.type(p)==="pass2").length} PLUS, ${l.filter(p=>D.type(p)==="pass3").length} PRO`}},
      {id:"vues",nom:"Vues",fmt:v=>nb(v),axe:court,v:(a,z)=>{const v=D.vues(a,z);return v?v.tiktok+v.youtube:null},sous:()=>"TikTok et YouTube"}
    ];
  }
  monter(root){
    this.root=root;
    root.innerHTML=`<header class="ad-tete"><h1 data-titre></h1><div class="ad-reglages"><div class="ad-choix" role="group" aria-label="Période">${PERIODES.map(([k,l])=>`<button type="button" data-p="${k}">${l}</button>`).join("")}</div><label class="ad-n1"><input type="checkbox" data-n1 ${this.n1?"checked":""}><i aria-hidden="true"></i>N-1</label></div></header>
      <div class="ad-afaire" data-afaire></div>
      <section class="ad-p ad-grand"><div class="ad-grand-t"><div><h2 data-m-nom></h2><strong data-m-val></strong><p data-m-sous></p></div><div class="ad-legende" data-legende></div></div><div class="ad-graphe" data-graphe></div><button class="ad-lien" type="button" data-chiffres></button><div data-tableau></div></section>
      <div class="ad-tuiles" data-tuiles></div>
      <div class="ad-deux"><section class="ad-p"><h2>Ce qui se vend</h2><div data-types></div></section><section class="ad-p"><h2>De la visite à l’achat</h2><div data-chemin></div></section></div>`;
    root.addEventListener("click",e=>this.clic(e));
    root.querySelector("[data-n1]").onchange=e=>{this.n1=e.target.checked;this.garder();this.maj()};
    this.maj();
  }
  garder(){try{localStorage.setItem(GARDE,JSON.stringify({p:this.p,n1:this.n1,m:this.m}))}catch{}}
  maj(){
    this.dessiner();const p=this.periode(),q=this.n1?this.periode(1):null,D=this.s.donnees,debut=p.B[0].a;
    const tour=this.tour=(this.tour||0)+1;
    Promise.all([D.charger(debut<p.de?debut:p.de,p.a),q?D.charger(q.B[0].a<q.de?q.B[0].a:q.de,q.a):0]).then(()=>{if(tour===this.tour&&this.root.isConnected)this.dessiner()});
  }
  dessiner(){
    const R=this.root,{esc}=this.ctx,p=this.periode(),q=this.n1?this.periode(1):null,M=this.mesures(),m=M.find(x=>x.id===this.m)||M[0],D=this.s.donnees;
    R.querySelector("[data-titre]").textContent=this.titre(p);
    R.querySelectorAll("[data-p]").forEach(b=>{b.classList.toggle("on",b.dataset.p===this.p);b.setAttribute("aria-pressed",b.dataset.p===this.p)});
    const compare=x=>{if(!q)return "";const a=x.v(q.de,q.coupe),v=x.v(p.de,p.coupe);if(a==null)return "Pas compté l’an dernier";if(!a)return v?"Rien l’an dernier":"Pareil que l’an dernier";const e=ecartPct(v||0,a);return `<b class="${e>=0?"hausse":"baisse"}">${e?signe(e):"Pareil"}</b> ${esc(x.fmt(a))} l’an dernier`};
    const val=x=>{const v=x.v(p.de,p.coupe);return v==null?"—":esc(x.fmt(v))};
    // Le grand graphique
    R.querySelector("[data-m-nom]").textContent=m.nom;R.querySelector("[data-m-val]").innerHTML=val(m);
    R.querySelector("[data-m-sous]").innerHTML=q?compare(m):m.v(p.de,p.coupe)==null?(m.id==="vues"?"Pas encore rempli":"Pas encore compté"):esc(m.sous(p.de,p.coupe));
    R.querySelector("[data-legende]").innerHTML=q?`<span><i class="s0"></i>${this.p==="annee"?p.de.getFullYear():"Cette année"}</span><span><i class="an"></i>${this.p==="annee"?q.de.getFullYear():"L’an dernier"}</span>`:"";
    const now=Date.now(),B=p.B.map((b,i)=>({...b,v:+b.a>now?0:m.v(b.a,b.z)||0,futur:+b.a>now,avant:q?(q.B[i]?m.v(q.B[i].a,q.B[i].z):null):undefined,fort:this.p==="jour"?b.fort:undefined}));
    const o={titre:m.nom,fmt:m.fmt,axe:m.axe,avant:q?(this.p==="annee"?String(q.de.getFullYear()):"L’an dernier"):"",vide:m.id==="vues"?"Remplis tes vues dans l’onglet Vues, elles apparaîtront ici.":m.id==="visites"&&D.refuse?"Les visites ne sont pas lisibles : publie le fichier firestore.rules dans Firebase.":"Rien pour l’instant sur cette période."};
    graphe(R.querySelector("[data-graphe]"),B,o);
    R.querySelector("[data-chiffres]").textContent=this.chiffres?"Masquer les chiffres":"Voir les chiffres";R.querySelector("[data-chiffres]").hidden=!B.some(b=>b.v||b.avant);
    R.querySelector("[data-tableau]").innerHTML=this.chiffres?tableau(B,o):"";
    // Les tuiles : un clic change le graphique
    R.querySelector("[data-tuiles]").innerHTML=M.map(x=>`<button type="button" class="ad-tuile${x.id===m.id?" on":""}" data-m="${x.id}" aria-pressed="${x.id===m.id}"><span>${x.nom}</span><strong>${val(x)}</strong><em>${q?compare(x):x.v(p.de,p.coupe)==null?(x.id==="vues"?"À remplir":"Pas encore compté"):esc(x.sous(p.de,p.coupe))}</em></button>`).join("");
    // Ce qui se vend
    const l=D.ventes(p.de,p.coupe),T=TYPES.map(([k,n])=>{const x=l.filter(v=>D.type(v)===k);return {n,q:x.length,v:x.reduce((t,y)=>t+D.montant(y),0)}}).filter(x=>x.q).sort((a,b)=>b.v-a.v||b.q-a.q),mx=Math.max(...T.map(x=>x.v),.01);
    R.querySelector("[data-types]").innerHTML=T.length?`<ul class="ad-rang">${T.map(x=>`<li><span>${x.n}<small>${mot(x.q,"vente")}</small></span><b>${this.ctx.money(x.v)}</b><i style="width:${Math.max(.6,x.v/mx*100)}%"></i></li>`).join("")}</ul>`:`<p class="ad-vide">Aucune vente ${this.p==="jour"?"aujourd’hui":"sur cette période"}.</p>`;
    // De la visite à l'achat
    const c=[["Visitent le site","visiteurs"],["Ouvrent l’app","app"],["Se connectent","compte"],["Ouvrent le paiement","paiement"]].map(([n,k])=>({n,v:this.visites(p.de,p.coupe,k)||0}));c.push({n:"Achètent",v:new Set(l.map(v=>v.uid||v.email)).size});
    const tot=c[0].v;R.querySelector("[data-chemin]").innerHTML=tot?`<ul class="ad-rang">${c.map((x,i)=>`<li><span>${x.n}</span><b>${nb(x.v)}${i?`<small>${this.part(x.v,tot)}</small>`:""}</b><i style="width:${Math.min(100,Math.max(.6,x.v/tot*100))}%"></i></li>`).join("")}</ul>`:'<p class="ad-vide">Pas encore de visites comptées ici.</p>';
    this.afaire();
  }
  part(v,t){const x=v/t*100;return `${x&&x<10?x.toFixed(1).replace(".",","):Math.round(x)} %`}
  // Ce qui attend, et la prochaine offre. Rien à faire : une seule ligne calme.
  afaire(){
    const {esc}=this.ctx,l=[];
    this.s.onglets.forEach(o=>{const t=o.resume?.();if(t)l.push(`<button type="button" data-aller="${o.id}"><i aria-hidden="true"></i>${esc(t)}</button>`)});
    const S=this.ctx.saisons,e=S?.active(),n=S?.prochaine(),j=n?ecart(Date.now(),n.debut):0;
    l.push(`<button type="button" class="calme" data-aller="offres">${e?`${esc(e.nom)} en cours, jusqu’au ${esc(this.ctx.etaText(e.jourFin,"fr",{weekday:undefined}))}`:n?`${esc(n.nom)} ${j<=1?"demain":`dans ${j} jours`}`:""}</button>`);
    this.root.querySelector("[data-afaire]").innerHTML=l.join("");
  }
  clic(e){
    const b=e.target.closest("button");if(!b)return;const x=b.dataset;
    if(x.p){this.p=x.p;this.garder();return this.maj()}
    if(x.m){this.m=x.m;this.garder();this.dessiner();if(innerWidth<760)this.root.querySelector(".ad-grand").scrollIntoView({behavior:"smooth",block:"start"});return}
    if("chiffres" in x){this.chiffres=!this.chiffres;return this.dessiner()}
    if(x.aller)this.s.aller(x.aller);
  }
}
