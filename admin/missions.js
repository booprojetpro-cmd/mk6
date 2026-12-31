// Missions : le site regarde le calendrier et les comptes, puis dit quoi faire. Tout est facultatif, trois choses par jour au maximum.
import {JOUR,jour0,plus,cle,lundi,ecart,fr,mot,nb,maj} from "./outils.js";
import {MAILS,mailFete,mailHtml,mailInner,mailText} from "./mails.js";
import {affiche,FORMATS,toBlob,saveBlob} from "./images.js";
import {cleanEmail} from "./contacts.js";
import {PHRASES,TABLEAUX} from "./phrases.js";
const MAX=3,LOT=50,REPOS=14; // missions par jour, adresses par envoi, jours de repos entre deux mails à la même personne
const s1=n=>n>1?"s":"";
// Les relances, dans l'ordre d'importance. qui(p) : la personne est concernée. repos : jours avant de reproposer le même mail à quelqu'un.
const RELANCES=[
  {id:"cadeau-recu",repos:30,presse:true,qui:p=>p.giftWaiting,titre:n=>n>1?`${nb(n)} cadeaux n’ont pas été ouverts`:"Un cadeau n’a pas été ouvert",pourquoi:"Un ami a payé pour eux et ils ne le savent peut-être pas."},
  {id:"fin-bientot",repos:60,presse:true,qui:(p,t)=>p.end>t&&p.end-t<12*JOUR,titre:n=>`${mot(n,"formule")} se termine${n>1?"nt":""} bientôt`,pourquoi:"C’est le moment où l’on prolonge le plus facilement. Rien n’est prélevé tout seul : il faut leur dire."},
  {id:"fin",repos:120,qui:(p,t)=>p.plan==="free"&&p.endedAt&&t-p.endedAt<45*JOUR,titre:n=>`${mot(n,"formule")} terminée${s1(n)}`,pourquoi:"Ils ont déjà payé une fois. Un mot suffit souvent pour les faire revenir."},
  {id:"bienvenue",repos:365,qui:(p,t)=>p.plan==="free"&&!p.books&&p.created&&t-p.created>2*JOUR&&t-p.created<45*JOUR,titre:n=>`${mot(n,"compte")} sans aucun livre`,pourquoi:"Ils ont un ticket gratuit et ne l’ont pas utilisé. Aide-les à choisir le premier."},
  {id:"prospect",repos:90,qui:(p,t)=>!p.account&&(p.sources.has("accueil")||p.sources.has("manuel"))&&t-p.added>2*JOUR,titre:n=>`${mot(n,"adresse")} sans compte`,pourquoi:"Ils ont laissé leur adresse sans créer de compte. Il ne manque qu’une étape."},
  {id:"vers-pro",repos:120,qui:(p,t)=>p.plan==="plus"&&t-p.last<30*JOUR,titre:n=>n>1?`${nb(n)} lecteurs PLUS à passer en PRO`:"Un lecteur PLUS à passer en PRO",pourquoi:"Ils lisent beaucoup et ont déjà payé. Ce sont tes meilleurs clients."},
  {id:"vers-plus",repos:90,qui:(p,t)=>p.plan==="free"&&p.account&&(p.books||p.reading)&&t-p.last<30*JOUR,titre:n=>n>1?`${nb(n)} lecteurs gratuits prêts pour PLUS`:"Un lecteur gratuit prêt pour PLUS",pourquoi:"Ils lisent déjà sur PROMET. Montre-leur ce que cinq livres par mois changent."},
  {id:"pas-fini",repos:90,qui:(p,t)=>p.reading&&t-p.last>6*JOUR&&t-p.last<30*JOUR,titre:n=>`${mot(n,"livre")} commencé${s1(n)}, pas terminé${s1(n)}`,pourquoi:"Leur page est gardée. Un rappel les ramène dans l’app."},
  {id:"relance-30",repos:120,qui:(p,t)=>p.account&&p.last&&t-p.last>30*JOUR&&t-p.last<400*JOUR,titre:n=>`${mot(n,"compte")} endormi${s1(n)}`,pourquoi:"Plus de nouvelles depuis un mois. Leurs tickets les attendent."}
];
const lire=(t,d)=>{try{return JSON.parse(t)||d}catch{return d}};

export class Missions{
  id="missions";nom="Missions";
  constructor(s){this.s=s;this.ctx=s.ctx;this.format={};this.envoi={}}
  // ---------- Mémoire ----------
  // faits : ce qui est fait ou passé. gens : dernier mail reçu par chaque adresse. journal : ce qui a été fait, du plus récent au plus ancien.
  doc(){const d=this.ctx.doc("missions");if(this._d!==d||!this._m){this._d=d;this._m={faits:lire(d?.faits,{}),gens:lire(d?.gens,{}),journal:lire(d?.journal,[])}}return this._m}
  async noter(change){
    const m=this.doc(),n={faits:{...m.faits},gens:{...m.gens},journal:[...m.journal]};change(n);const t=Date.now();
    for(const k in n.faits)if(t-n.faits[k]>500*JOUR)delete n.faits[k];
    for(const k in n.gens)if(t-n.gens[k].t>400*JOUR)delete n.gens[k];
    this.resultats(n);n.journal=n.journal.slice(0,200);
    await this.ctx.saveDoc("missions",{type:"missions",faits:JSON.stringify(n.faits),gens:JSON.stringify(n.gens),journal:JSON.stringify(n.journal)});this._d=null;
  }
  // Ventes faites dans les 7 jours par les personnes qui ont reçu le mail.
  resultats(m=this.doc()){
    const r=new Map(),D=this.s.donnees;
    D.ventes(Date.now()-60*JOUR).forEach(p=>{const g=m.gens[cleanEmail(p.email)];if(!g)return;const t=this.ctx.payDate(p),x=(g.l||[]).filter(([,q])=>t>=q&&t-q<7*JOUR).pop();if(x){const y=r.get(x[0])||{n:0,ca:0};y.n++;y.ca+=D.montant(p);r.set(x[0],y)}});
    m.journal.forEach(j=>{const y=r.get(j.cle);if(y&&Date.now()-j.t<50*JOUR){j.v=y.n;j.ca=Math.round(y.ca*100)/100}});return m;
  }
  gens(){return this.s.contacts.audience("all").concat(this.s.contacts.people().filter(p=>p.giftWaiting&&!p.unsub&&p.sources.size===1))}
  repose(p,jours){const g=this.doc().gens[p.email];return !g||Date.now()-g.t>=jours*JOUR}

  // ---------- Choix du jour ----------
  toutes(){
    const t=Date.now(),m=this.doc(),S=this.ctx.saisons,l=[],auj=cle(t),e=S.active(),n=S.prochaine();
    const fait=k=>k in m.faits;
    const tous=()=>this.gens().filter(p=>p.sources.size>1||!p.sources.has("cadeau"));
    if(e){
      const long=(e.fin-e.debut)/JOUR,fin=this.ctx.etaText(e.jourFin,"fr",{weekday:undefined}),reste=(e.fin-t)/JOUR,qui=tous();
      if(!fait(`${e.cle}-mail`)&&qui.length&&reste>.5&&t-e.debut<Math.min(8,long)*JOUR)l.push({cle:`${e.cle}-mail`,type:"mail",fete:e,nom:`Mail ${e.nom}`,titre:`${e.nom} : préviens tout le monde`,pourquoi:`Les prix ont baissé tout seuls ce matin-là, et le code ${e.code} enlève encore 10 %. Dis-le à tes lecteurs.`,qui,image:e.affiche});
      if(!fait(`${e.cle}-affiche`)&&t-e.debut<Math.min(8,long)*JOUR)l.push({cle:`${e.cle}-affiche`,type:"affiche",fete:e,nom:`Affiche ${e.nom}`,titre:`Poste l’affiche ${e.nom}`,pourquoi:`Une image à mettre en story ou en post. L’offre dure jusqu’au ${fin}.`,image:e.affiche});
      // Dernier rappel : seulement à ceux qui n'ont rien acheté depuis le début, et seulement si le premier mail date un peu.
      if(!fait(`${e.cle}-fin`)&&long>=5&&reste<=2.5&&reste>.3&&t-(m.faits[`${e.cle}-mail`]||0)>2.5*JOUR){const a=new Set(this.s.donnees.ventes(e.debut).map(p=>cleanEmail(p.email))),q=qui.filter(p=>!a.has(p.email));if(q.length)l.push({cle:`${e.cle}-fin`,type:"mail",dernier:true,fete:e,nom:`Dernier rappel ${e.nom}`,titre:`${e.nom} : dernier rappel`,pourquoi:`L’offre s’arrête le ${fin} au soir. Écris seulement à ceux qui n’ont rien pris.`,qui:q,image:e.affiche})}
    }
    // Une fête arrive : on garde les gens pour son mail. Seuls les cadeaux et les fins de formule passent.
    const garde=(n&&n.debut-t<7*JOUR)||(e&&!fait(`${e.cle}-mail`)&&t-e.debut<8*JOUR),pris=new Set();
    RELANCES.forEach(r=>{
      if((garde&&!r.presse)||m.faits[`pause-${r.id}`]>t)return;
      const qui=this.gens().filter(p=>!pris.has(p.email)&&r.qui(p,t)&&this.repose(p,r.presse?4:REPOS)&&!((m.gens[p.email]?.m||{})[r.id]>t-r.repos*JOUR));if(!qui.length)return;
      qui.forEach(p=>pris.add(p.email));l.push({cle:`${r.id}-${auj}`,relance:r.id,type:"mail",mail:r.id,nom:r.titre(qui.length),titre:r.titre(qui.length),pourquoi:r.pourquoi,qui});
    });
    // Une fois par mois, la sélection de livres.
    const d=new Date(t),sel=`selection-${auj.slice(0,7)}`;
    if(!e&&!garde&&d.getDate()>=10&&d.getDate()<=22&&!fait(sel)){const qui=tous().filter(p=>this.repose(p,REPOS)&&!pris.has(p.email));if(qui.length)l.push({cle:sel,type:"mail",mail:"selection",nom:"Sélection du mois",titre:"La sélection du mois",pourquoi:"Quatre livres à faire découvrir. Un mail par mois suffit pour rester dans leur tête.",qui})}
    // Une affiche par semaine quand il n'y a pas de fête.
    const lun=lundi(t),aff=`affiche-${cle(lun)}`;
    if(!e&&!(n&&n.debut<+plus(lun,7))&&!fait(aff)){const i=Math.round(+lun/JOUR/7),ph=PHRASES[i%PHRASES.length];l.push({cle:aff,type:"affiche",phrase:ph,nom:"Affiche de la semaine",titre:"L’affiche de la semaine",pourquoi:"Un tableau, une phrase. Une story suffit pour que les gens pensent à PROMET.",image:TABLEAUX[i%TABLEAUX.length],sombre:i%2===0})}
    return l;
  }
  // Trois par jour, dont deux mails au plus. Ce qui dépasse attend demain.
  jour(){
    const j0=+jour0(Date.now()),faits=this.doc().journal.filter(j=>j.t>=j0);let mails=2-faits.filter(j=>j.type==="mail").length,reste=MAX-faits.length;const l=[];
    for(const m of this.toutes()){if(reste<=0)break;if(m.type==="mail"){if(mails<=0)continue;mails--}l.push(m);reste--}
    return l;
  }
  alertes(){return this.s.contacts.loaded?this.jour().length:0}
  resume(){const n=this.alertes();return n?`${mot(n,"mission")} du jour`:""}

  // ---------- Contenus ----------
  prix(b){const c=this.ctx,o=c.offerFor(b);return c.isFree(b)?{now:"Gratuit",old:"",off:""}:{now:o.amount,old:o.listCents?c.euro(o.listCents):"",off:o.percentOff?`−${o.percentOff} %`:""}}
  offre(sku,mois){const o=this.ctx.OFFERS[sku];return {now:o.amount,old:o.listCents?this.ctx.euro(o.listCents):"",off:o.percentOff?`−${o.percentOff} %`:"",month:mois?`Soit ${this.ctx.euro(Math.round(o.cents/mois))} par mois, payé une seule fois`:""}}
  // Les livres changent chaque semaine, parmi les plus lus.
  livres(id,n){const c=this.ctx,vu=new Set(),l=c.BOOKS.filter(b=>b.cover&&c.best.has(b.id)&&!c.isFree(b)&&!vu.has(b.title)&&vu.add(b.title)),h=([...id].reduce((s,x)=>s+x.charCodeAt(0),0)+Math.round(+lundi(Date.now())/JOUR/7)*n)%l.length;return [...l.slice(h),...l.slice(0,h)].slice(0,n)}
  offresFete(e){
    const c=this.ctx,noms={month:"1 mois",year:"1 an",life:"à vie"},l=[],x=(label,sku,plein)=>{const p=c.saisons.prix(sku,plein,e);if(p.cents<plein)l.push({label,now:c.euro(p.cents),old:p.listCents?c.euro(p.listCents):"",off:p.percentOff?`−${p.percentOff} %`:""})};
    if(e.remises.gift)x("Carte cadeau PLUS, 1 an","gift_plus",c.PRICES.plus.year);
    ["month","year","life"].forEach(d=>{if(e.remises[d])["plus","pro"].forEach(f=>x(`${f.toUpperCase()} ${noms[d]}`,`${f}_${d}`,c.PRICES[f][d]))});return l;
  }
  courrier(m){
    if(m.fete)return mailFete({e:m.fete,fin:this.ctx.etaText(m.fete.jourFin,"fr",{weekday:undefined}),offres:this.offresFete(m.fete),code:m.fete.code},m.dernier);
    const T=MAILS.find(x=>x.id===m.mail),c=this.ctx,books=this.livres(T.id,T.books||1),r=T.make({b:books[0],books,nb:c.BOOKS.length,free:c.BOOKS.filter(b=>c.isFree(b)).length,p:b=>this.prix(b),plus:this.offre("plus_year",12),pro:this.offre("pro_year",12)});
    return {...r,subject:r.subjects[0],code:""};
  }
  visuel(m){
    const image=`assets/admin/affiche-${m.image}.webp`,format=this.format[m.cle]||"story";
    if(m.phrase)return {image,format,fond:m.sombre?"noir":"blanc",titre:m.phrase[0],texte:m.phrase[1]};
    const e=m.fete,o=this.offresFete(e)[0];return {image,format,fond:e.id==="blackfriday"||e.id==="halloween"||e.id==="noel"?"noir":"blanc",titre:e.nom,texte:`Jusqu’au ${this.ctx.etaText(e.jourFin,"fr",{weekday:undefined})}`,prix:o?{...o,label:o.label.replace(", 1 an"," 1 an")}:null,code:e.code};
  }
  legende(m){
    if(m.phrase)return `« ${m.phrase[0]} »\n${m.phrase[1]}\n\nLire, écouter et garder ses livres : editionspromet.fr`;
    const e=m.fete,o=this.offresFete(e)[0];return `${e.nom} chez PROMET, jusqu’au ${this.ctx.etaText(e.jourFin,"fr",{weekday:undefined})}.${o?`\n${o.label} : ${o.now}${o.old?` au lieu de ${o.old}`:""}.`:""}\nCode ${e.code} : 10 % de plus au moment de payer.\n\neditionspromet.fr`;
  }

  // ---------- Page ----------
  monter(root){
    this.root=root;root.innerHTML='<header class="ad-tete"><h1>Missions</h1><p data-phrase></p></header><div data-jour></div><div data-bilan></div>';
    root.addEventListener("click",e=>this.clic(e));this.maj();
  }
  maj(){
    const R=this.root,{esc}=this.ctx,pret=this.s.contacts.loaded,L=pret?this.jour():[],J=this.doc().journal,j0=+jour0(Date.now()),auj=J.filter(j=>j.t>=j0).length;
    R.querySelector("[data-phrase]").textContent=!pret?"Chargement…":L.length?(auj?`${mot(auj,"mission")} faite${s1(auj)} aujourd’hui. ${L.length>1?`Encore ${L.length}, si tu veux.`:"Encore une, si tu veux."}`:L.length>1?`${L.length} choses à faire aujourd’hui, si tu veux.`:"Une seule chose à faire aujourd’hui, si tu veux."):auj?"C’est tout pour aujourd’hui. Bien joué.":"Rien à faire aujourd’hui.";
    const sig=JSON.stringify([L.map(m=>[m.cle,m.qui?.length]),this.format,this.envoi]);
    if(sig!==this.sig||!R.querySelector("[data-jour]").firstChild){this.sig=sig;this.L=L;
      R.querySelector("[data-jour]").innerHTML=L.map((m,i)=>this.carte(m,i)).join("")||(pret?`<section class="ad-p ad-calme"><h2>${auj?"Repose-toi":"Tout roule"}</h2><p>${this.suite()}</p></section>`:"");
      L.forEach((m,i)=>{if(m.type==="affiche")this.peindre(m,i)});}
    this.bilan(J);
  }
  suite(){const n=this.ctx.saisons.prochaine(),j=ecart(Date.now(),n.debut);return `Prochain rendez-vous : ${this.ctx.esc(n.nom)}, ${j<=1?"demain":`dans ${j} jours`}. Le mail et l’affiche seront prêts ce jour-là.`}
  carte(m,i){
    const {esc}=this.ctx;
    if(m.type==="affiche"){const f=this.format[m.cle]||"story";return `<article class="ad-p ad-mission"><div class="ad-m-img" data-toile="${i}"></div><div class="ad-m-t"><h2>${esc(m.titre)}</h2><p>${esc(m.pourquoi)}</p>
      <div class="ad-choix clair" role="group" aria-label="Format">${FORMATS.map(x=>`<button type="button" data-format="${x.id}" data-i="${i}" class="${x.id===f?"on":""}">${x.label}</button>`).join("")}</div>
      <ol class="ad-etapes"><li><button class="ad-btn plein" type="button" data-image="${i}">Télécharger l’image</button></li><li><button class="ad-btn" type="button" data-legende="${i}">Copier le texte</button></li></ol>${this.fins(i,"C’est posté")}</div></article>`}
    const c=this.courrier(m),lots=Math.ceil(m.qui.length/LOT),fait=this.envoi[m.cle]||[];
    return `<article class="ad-p ad-mission"><button class="ad-m-mail" type="button" data-voir="${i}" aria-label="Voir le mail en entier"><iframe tabindex="-1" title="Aperçu du mail" srcdoc="${esc(mailHtml(c,{base:new URL("./",location.href).href}))}"></iframe></button><div class="ad-m-t"><h2>${esc(m.titre)}</h2><p>${esc(m.pourquoi)}</p>
      <p class="ad-m-qui"><b>${mot(m.qui.length,"personne")}</b>${m.qui.length<=3?` : ${m.qui.map(p=>esc(p.name||p.email)).join(", ")}`:""}</p>
      <ol class="ad-etapes"><li>${lots>1?`<span>Adresses, à coller en Cci. Un envoi par paquet.</span><div class="ad-lots">${Array.from({length:lots},(_,k)=>`<button class="ad-btn${fait.includes(k)?" ok":""}" type="button" data-lot="${k}" data-i="${i}">${k*LOT+1} à ${Math.min(m.qui.length,(k+1)*LOT)}</button>`).join("")}</div>`:`<button class="ad-btn plein" type="button" data-lot="0" data-i="${i}">Copier ${m.qui.length>1?"les adresses":"l’adresse"}</button>${m.qui.length>1?"<span>À coller en Cci, pour que personne ne voie les autres.</span>":""}`}</li>
      <li><button class="ad-btn" type="button" data-objet="${i}">Copier l’objet</button><span>${esc(c.subject)}</span></li><li><button class="ad-btn" type="button" data-corps="${i}">Copier le mail</button><span>Colle-le dans ton message, la mise en page suit.</span></li></ol>${this.fins(i,"C’est envoyé")}</div></article>`;
  }
  fins(i,mot){return `<div class="ad-m-fin"><button class="ad-btn fini" type="button" data-fini="${i}">${mot}</button><button class="ad-lien" type="button" data-passe="${i}">Passer</button></div>`}
  async peindre(m,i){
    try{const v=this.visuel(m),cv=await affiche(v,.5),b=this.root.querySelector(`[data-toile="${i}"]`);if(b&&this.L[i]?.cle===m.cle&&(this.format[m.cle]||"story")===v.format)b.replaceChildren(cv)}catch(e){console.warn("Affiche :",e)}
  }
  bilan(J){
    const {esc,money}=this.ctx,mois=+new Date(new Date().getFullYear(),new Date().getMonth(),1),m=this.resultats({...this.doc(),journal:J.map(j=>({...j}))}).journal,ici=m.filter(j=>j.t>=mois);
    let sem=0;for(let l=lundi(Date.now());;l=plus(l,-7)){if(m.some(j=>j.t>=+l&&j.t<+plus(l,7)))sem++;else if(+l!==+lundi(Date.now()))break;if(sem>500)break}
    const v=m.reduce((t,j)=>t+(j.v||0),0),ca=m.reduce((t,j)=>t+(j.ca||0),0),S=this.ctx.saisons,suite=[...S.annee(new Date().getFullYear()),...S.annee(new Date().getFullYear()+1)].filter(e=>e.debut>Date.now()).slice(0,4);
    const codes=this.ctx.promos().filter(p=>!p.gift&&!p.pendingPayment&&!p.giftEmail&&this.ctx.promoActive(p));
    this.root.querySelector("[data-bilan]").innerHTML=`<div class="ad-tuiles trois fixe"><div class="ad-tuile"><span>Missions ce mois</span><strong>${nb(ici.length)}</strong><em>${nb(m.length)} depuis le début</em></div><div class="ad-tuile"><span>Semaines d’affilée</span><strong>${nb(sem)}</strong><em>${sem?"Avec au moins une mission":"La première compte"}</em></div><div class="ad-tuile"><span>Ventes après tes mails</span><strong>${nb(v)}</strong><em>${v?`${esc(money(ca))} encaissés`:"Comptées pendant 7 jours"}</em></div></div>
      <div class="ad-deux"><section class="ad-p"><h2>Les prochains rendez-vous</h2><ul class="ad-lignes simple">${suite.map(e=>`<li><i style="background:${e.couleur}"></i><strong>${esc(e.nom)}</strong><span>${esc(this.ctx.etaText(e.jourDebut,"fr",{weekday:undefined}))}</span></li>`).join("")}</ul></section>
      <section class="ad-p"><h2>Déjà fait</h2>${m.length?`<ul class="ad-lignes simple">${m.slice(0,6).map(j=>`<li><strong>${esc(j.nom)}</strong><span>${fr(new Date(j.t),{day:"numeric",month:"short"})}${j.v?`, <b>${mot(j.v,"vente")}</b>`:j.n?`, ${mot(j.n,"personne")}`:""}</span></li>`).join("")}</ul>`:'<p class="ad-vide">Ta première mission apparaîtra ici.</p>'}</section></div>
      ${codes.length?`<section class="ad-p"><h2>Anciens codes encore actifs</h2><ul class="ad-lignes">${codes.map(p=>{const c=esc(p.code||p.id);return `<li><div><strong>${c}</strong><span>${esc(this.ctx.promoLabel(p))}, ${esc(this.ctx.promoAudience(p))}</span></div><div class="ad-liens"><button class="ad-lien" type="button" data-promo-copy="${c}">Copier</button><button class="ad-lien" type="button" data-promo-toggle="${c}" data-promo-active="0">Désactiver</button></div></li>`}).join("")}</ul></section>`:""}`;
  }
  async copierRiche(c){
    const html=mailInner(c,{}),text=mailText(c);
    if(navigator.clipboard?.write&&window.ClipboardItem)return navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([html],{type:"text/html"}),"text/plain":new Blob([text],{type:"text/plain"})})]);
    const d=document.createElement("div");d.contentEditable="true";d.style.cssText="position:fixed;left:-9999px";d.innerHTML=html;document.body.appendChild(d);const r=document.createRange();r.selectNodeContents(d);const s=getSelection();s.removeAllRanges();s.addRange(r);document.execCommand("copy");s.removeAllRanges();d.remove();
  }
  voir(m){
    const c=this.courrier(m),d=document.createElement("dialog");d.className="ad-voir";d.innerHTML=`<header><div><span>Objet</span><strong>${this.ctx.esc(c.subject)}</strong></div><button type="button" class="ad-btn">Fermer</button></header><iframe title="Mail en entier"></iframe>`;
    d.querySelector("iframe").srcdoc=mailHtml(c,{base:new URL("./",location.href).href});d.querySelector("button").onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()};d.onclose=()=>d.remove();this.root.closest(".ad").appendChild(d);d.showModal();
  }
  async clic(e){
    const b=e.target.closest("button");if(!b)return;const x=b.dataset,{toast,copy}=this.ctx,m=i=>this.L[Number(i)];
    try{
      if(x.format){this.format[m(x.i).cle]=x.format;return this.maj()}
      if(x.voir)return this.voir(m(x.voir));
      if(x.lot!=null){const M=m(x.i),k=Number(x.lot),l=M.qui.slice(k*LOT,(k+1)*LOT);await copy(l.map(p=>p.email).join(", "));toast(`${mot(l.length,"adresse")} copiée${s1(l.length)}`);if(M.qui.length>LOT){this.envoi[M.cle]=[...new Set([...(this.envoi[M.cle]||[]),k])];b.classList.add("ok")}return}
      if(x.objet){await copy(this.courrier(m(x.objet)).subject);return toast("Objet copié")}
      if(x.corps){await this.copierRiche(this.courrier(m(x.corps)));return toast("Mail copié avec sa mise en page")}
      if(x.legende){await copy(this.legende(m(x.legende)));return toast("Texte copié")}
      if(x.image){const M=m(x.image),v=this.visuel(M);b.disabled=true;try{saveBlob(await toBlob(await affiche(v),"image/jpeg",.94),`PROMET-${M.cle}-${v.format}.jpg`)}finally{b.disabled=false}return}
      if(x.fini||x.passe){
        const M=m(x.fini||x.passe),passe=!!x.passe,t=Date.now();b.disabled=true;
        await this.noter(n=>{
          if(M.relance){if(passe)n.faits[`pause-${M.relance}`]=t+REPOS*JOUR}else n.faits[M.cle]=t;
          if(passe)return;
          n.journal.unshift({cle:M.cle,type:M.type,nom:M.nom,t,n:M.qui?.length||0});
          (M.qui||[]).forEach(p=>{const g=n.gens[p.email]||{m:{},l:[]};n.gens[p.email]={t,m:{...g.m,[M.relance||M.mail||"fete"]:t},l:[...(g.l||[]),[M.cle,t]].slice(-4)}});
        });
        toast(passe?"D’accord, on passe":"Bien joué");return this.s.maj();
      }
    }catch(err){console.error(err);b.disabled=false;toast("Ça n’a pas marché. Vérifie ta connexion puis réessaie.")}
  }
}
