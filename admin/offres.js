// Offres : le calendrier des fêtes. Le site change ses prix tout seul, chaque année ; ici on regarde, on n'a rien à régler.
import {fr,maj,ecart,mot} from "./outils.js";
import {ADS,voirAds} from "./ads.js";
const PREMIERE=2027; // première année où le site gère les offres tout seul
const J=86400000,utc=(ms,o)=>new Intl.DateTimeFormat("fr-FR",{timeZone:"UTC",...o}).format(ms);
const NOMS={month:"1 mois",year:"1 an",life:"à vie"};
export class Offres{
  id="offres";nom="Offres";
  constructor(s){this.s=s;this.ctx=s.ctx;this.vue="annee";const S=s.ctx.saisons,e=S.active()||S.prochaine(),d=new Date();this.a=new Date(e.jourDebut).getUTCFullYear();this.m=this.a===d.getFullYear()?d.getMonth():0}
  monter(root){
    this.root=root;
    root.innerHTML=`<header class="ad-tete"><h1>Offres</h1><p data-phrase></p><div class="ad-reglages"><div class="ad-choix" role="group" aria-label="Affichage"><button type="button" data-vue="annee">Année</button><button type="button" data-vue="mois">Mois</button></div><div class="ad-pas"><button type="button" data-va="-1" aria-label="Avant">‹</button><strong data-quand></strong><button type="button" data-va="1" aria-label="Après">›</button></div></div></header>
      <section class="ad-p" data-frise></section><div class="ad-fetes" data-fetes></div>`;
    root.addEventListener("click",e=>this.clic(e));this.maj();
  }
  dates(e){const a=e.jourDebut,z=e.jourFin,j=o=>utc(o,{day:"numeric",month:"long"}).replace(/^1 /,"1er ");return new Date(a).getUTCMonth()===new Date(z).getUTCMonth()?`${utc(a,{day:"numeric"}).replace(/^1$/,"1er")} au ${j(z)}`:`${j(a)} au ${j(z)}`}
  etat(e){const n=Date.now();return n>=e.fin?"Passée":n>=e.debut?"En cours":""}
  prix(e){
    const {PRICES,saisons,euro}=this.ctx,l=[],ajoute=(nom,sku,plein)=>{const p=saisons.prix(sku,plein,e);if(p.cents<plein)l.push({nom,now:euro(p.cents),old:p.listCents?euro(p.listCents):"",off:p.percentOff?`−${p.percentOff} %`:""})};
    ["plus","pro"].forEach(f=>["month","year","life"].forEach(d=>ajoute(`${f.toUpperCase()} ${NOMS[d]}`,`${f}_${d}`,PRICES[f][d])));
    ["plus","pro"].forEach(f=>ajoute(`Carte cadeau ${f.toUpperCase()}`,`gift_${f}`,PRICES[f].year));return l;
  }
  maj(){
    const S=this.ctx.saisons,R=this.root,{esc}=this.ctx,E=S.annee(this.a),act=S.active(),pro=S.prochaine();
    R.querySelector("[data-phrase]").textContent=act?`${act.nom} en cours. Les prix reviennent tout seuls à la normale après le ${this.ctx.etaText(act.jourFin,"fr",{weekday:undefined})}.`:`Prix pleins en ce moment. Prochaine offre : ${pro.nom}, ${ecart(Date.now(),pro.debut)<=1?"demain":`dans ${ecart(Date.now(),pro.debut)} jours`}.`;
    R.querySelectorAll("[data-vue]").forEach(b=>b.classList.toggle("on",b.dataset.vue===this.vue));
    R.querySelector("[data-quand]").textContent=this.vue==="annee"?this.a:maj(fr(new Date(this.a,this.m,1),{month:"long",year:"numeric"}));
    R.querySelector('[data-va="-1"]').disabled=this.a===PREMIERE&&(this.vue==="annee"||!this.m);const F=R.querySelector("[data-frise]");F.innerHTML=this.vue==="mois"?this.mois(E):R.clientWidth<760?this.colonne(E):this.frise(E,R.clientWidth-64);
    const l=this.vue==="annee"?E:E.filter(e=>e.jourDebut<Date.UTC(this.a,this.m+1,1)&&e.jourFin>=Date.UTC(this.a,this.m,1));
    R.querySelector("[data-fetes]").innerHTML=l.map(e=>{const et=this.etat(e);return `<article class="ad-fete${et==="Passée"?" passee":""}" id="fete-${e.cle}" style="--c:${e.couleur}"><img src="assets/admin/affiche-${e.affiche}.webp" alt="" loading="lazy"><div><h3>${esc(e.nom)}${et?`<em>${et}</em>`:""}</h3><p>${esc(this.dates(e))}, ${mot(ecart(e.debut,e.fin-J/2)+1,"jour")}</p><ul>${this.prix(e).map(p=>`<li><span>${p.nom}</span><b>${p.old?`<s>${p.old}</s> `:""}${p.now}</b></li>`).join("")}</ul><p class="ad-code">Code <b>${esc(e.code)}</b> ou <b>${esc(e.code.slice(0,-2))}</b> : −10 % en plus, une fois par compte</p><div class="ad-fete-b"><button class="ad-btn" type="button" data-apercu="${e.cle}">Voir la page Tarifs</button>${ADS[e.id]?`<button class="ad-btn plein" type="button" data-ads="${e.cle}">Voir les ads</button>`:""}</div></div></article>`}).join("")||'<section class="ad-p ad-calme"><h2>Prix pleins tout le mois</h2><p>Aucune fête ici.</p></section>';
  }
  // L'année en une ligne. Les noms descendent d'un étage quand ils se gênent.
  frise(E,W){
    const {esc}=this.ctx,a0=Date.UTC(this.a,0,1),n=(Date.UTC(this.a+1,0,1)-a0)/J,x=j=>(j-a0)/J/n*W,fins=[];let h=0;
    const mois=Array.from({length:12},(_,m)=>{const d=Date.UTC(this.a,m,1),x0=x(d),l=x(Date.UTC(this.a,m+1,1))-x0;return `<g><line x1="${x0}" x2="${x0}" y1="24" y2="74" class="gr"/><text x="${x0+l/2}" y="13" text-anchor="middle">${utc(d,{month:l>74?"long":"short"}).replace(".","")}</text></g>`}).join("");
    const b=E.map(e=>{const X=x(e.jourDebut),L=Math.max(5,x(e.jourFin+J)-X-2),t=e.nom.length*7.6+8,tx=Math.min(X,W-t);let r=0;while(fins[r]>tx)r++;fins[r]=tx+t;h=Math.max(h,r);
      return `<g class="fe" data-fete="${e.cle}" role="button" tabindex="0" aria-label="${esc(e.nom)}, ${esc(this.dates(e))}"><title>${esc(e.nom)}, ${esc(this.dates(e))}</title><rect x="${X}" y="30" width="${L}" height="44" fill="${e.couleur}" class="cadre"/><line x1="${X+.5}" x2="${X+.5}" y1="74" y2="${90+r*22}" stroke="${e.couleur}"/><text x="${tx+(tx<X?0:5)}" y="${94+r*22}">${esc(e.nom)}</text></g>`}).join("");
    const auj=this.a===new Date().getFullYear()?x(this.ctx.parisClock(Date.now())):-1,H=94+h*22+14;
    return `<svg class="ad-frise" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="group" aria-label="Offres de ${this.a}"><rect x="0" y="30" width="${W}" height="44" class="fond"/>${mois}${b}${auj>=0?`<g class="auj"><line x1="${auj}" x2="${auj}" y1="22" y2="80"/><title>Aujourd’hui</title></g>`:""}</svg>`;
  }
  // Sur un téléphone : un mois par ligne, la même année d'un coup d'œil.
  colonne(E){
    const {esc}=this.ctx,now=this.ctx.parisClock(Date.now());
    return `<div class="ad-colonne">${Array.from({length:12},(_,m)=>{const a=Date.UTC(this.a,m,1),z=Date.UTC(this.a,m+1,1),l=z-a,ici=E.filter(e=>e.jourDebut<z&&e.jourFin>=a);return `<div><span>${utc(a,{month:"short"}).replace(".","")}</span><i>${ici.map(e=>{const x=Math.max(a,e.jourDebut),y=Math.min(z,e.jourFin+J);return `<button type="button" data-fete="${e.cle}" aria-label="${esc(e.nom)}, ${esc(this.dates(e))}" style="left:${(x-a)/l*100}%;width:${(y-x)/l*100}%;background:${e.couleur}"></button>`}).join("")}${now>=a&&now<z?`<u style="left:${(now-a)/l*100}%"></u>`:""}</i><em>${ici.filter(e=>e.jourDebut>=a).map(e=>esc(e.nom)).join(", ")}</em></div>`}).join("")}</div>`;
  }
  mois(E){
    const {esc}=this.ctx,a=Date.UTC(this.a,this.m,1),n=new Date(Date.UTC(this.a,this.m+1,0)).getUTCDate(),vide=(new Date(a).getUTCDay()+6)%7,auj=this.ctx.parisClock(Date.now());
    return `<div class="ad-mois"><div class="t">${["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"].map(j=>`<span>${j}</span>`).join("")}</div><div class="g">${"<span></span>".repeat(vide)}${Array.from({length:n},(_,i)=>{const d=a+i*J,e=E.find(x=>d>=x.jourDebut&&d<=x.jourFin),ici=auj>=d&&auj<d+J;return e?`<button type="button" data-fete="${e.cle}" class="${ici?"auj":""}" style="background:${e.couleur}" aria-label="${i+1}, ${esc(e.nom)}"><b>${i+1}</b>${d===e.jourDebut||i===0?`<em>${esc(e.nom)}</em>`:""}</button>`:`<span class="j${ici?" auj":""}"><b>${i+1}</b></span>`}).join("")}</div></div>`;
  }
  clic(e){
    const f=e.target.closest("[data-fete]");if(f){const c=this.root.querySelector(`#fete-${f.dataset.fete}`);if(c){c.scrollIntoView({behavior:"smooth",block:"center"});c.classList.remove("vise");void c.offsetWidth;c.classList.add("vise")}return}
    const b=e.target.closest("button");if(!b)return;const x=b.dataset;
    if(x.vue){this.vue=x.vue;return this.maj()}
    if(x.va){const n=Number(x.va);if(this.vue==="annee")this.a=Math.max(PREMIERE,this.a+n);else if(!(n<0&&this.a===PREMIERE&&!this.m)){const d=new Date(this.a,this.m+n,1);this.a=d.getFullYear();this.m=d.getMonth()}return this.maj()}
    if(x.apercu)this.ctx.previewSeason(x.apercu);
    if(x.ads)voirAds(this.ctx,this.ctx.saisons.parCle(x.ads),this.root);
  }
}
