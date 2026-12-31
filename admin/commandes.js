// Commandes : ce qu'il faut préparer et envoyer. Le client voit chaque étape dans son app.
import {mot,jour0,cle,JOUR} from "./outils.js";
const MAIL="editionspromet@protonmail.com";
export class Commandes{
  id="commandes";nom="Commandes";
  constructor(s){this.s=s;this.ctx=s.ctx;this.ouvre="";this.reste=20}
  liste(){return this.ctx.orders()}
  etat(o){return o.status||"to_ship"}
  alertes(){return this.liste().filter(o=>["to_ship","prepared"].includes(this.etat(o))).length}
  resume(){const n=this.alertes();return n?`${mot(n,"commande")} à envoyer`:""}
  // Le jour promis au client. Après ce jour, la commande est en retard.
  retard(o){return o.eta&&["to_ship","prepared"].includes(this.etat(o))&&this.ctx.parisClock(Date.now())>=o.eta-JOUR*2}
  nomProduit(o){return o.product==="card"?`Carte de membre ${this.ctx.planName(o.tier)}`:["bust","box"].includes(o.product)?o.label:o.product!=="paper"?o.label||"Commande":`Livre broché : ${String(o.label||"").replace(/ · broché$/,"")}`}
  monter(root){this.root=root;root.innerHTML='<header class="ad-tete"><h1>Commandes</h1><p data-phrase></p></header><div data-listes></div>';root.addEventListener("click",e=>this.clic(e));root.addEventListener("input",e=>{if(e.target.matches("[data-suivi]"))this.suivi={...(this.suivi||{}),[e.target.dataset.suivi]:e.target.value}});this.maj()}
  adresse(o){const {esc}=this.ctx,s=o.shipping||{};return [s.name||o.client,s.line1,s.line2,`${s.postal||""} ${s.city||""}`.trim(),s.region].filter(Boolean).map(esc).join("<br>")+`<br>${esc(this.pays(s))}`}
  pays(s){const t=this.ctx.shippingText(s).split(", ");return t[t.length-1]||""}
  texteAdresse(o){const s=o.shipping||{};return [s.name||o.client,s.line1,s.line2,`${s.postal||""} ${s.city||""}`.trim(),s.region,this.pays(s)].filter(Boolean).join("\n")}
  mailto(o){
    const p=this.nomProduit(o).replace(/^Livre broché : /,""),carte=o.product==="card",lien=this.ctx.parcelUrl(o);
    const corps=`Bonjour${o.shipping?.name?` ${o.shipping.name}`:""},\n\n${carte?`Votre ${p.toLowerCase().replace("plus","PLUS").replace("pro","PRO")} est partie.`:`Votre commande « ${p} » est partie.`}${lien?`\n\nSuivre le colis : ${lien}`:""}\n\nVous pouvez aussi suivre votre commande dans l’app : https://editionspromet.fr/app.html#commandes\n\nMerci et bonne lecture,\nÉditions PROMET\n${MAIL}`;
    return `mailto:${encodeURIComponent(o.email)}?subject=${encodeURIComponent("Votre commande PROMET est partie")}&body=${encodeURIComponent(corps)}`;
  }
  fiche(o){
    const {esc,date,etaText}=this.ctx,e=this.etat(o),k=esc(`${o.uid}|${o.id}`),retard=this.retard(o),brut=`${o.uid}|${o.id}`,suivi=this.suivi?.[brut]??o.tracking??"";
    return `<article class="ad-p ad-cmd${retard?" presse":""}"><div class="ad-cmd-t"><h3>${esc(this.nomProduit(o))}</h3>${o.items?.length>1?`<p>Dans le colis : ${esc(o.items.join(", "))}</p>`:""}<p>${o.eta?`${retard?"<b>À envoyer vite.</b> ":""}Arrivée promise le ${esc(etaText(o.eta,"fr"))}`:`Payée le ${esc(date(this.ctx.ms(o.paidAt)))}`}</p></div>
      <div class="ad-cmd-a"><address>${this.adresse(o)}</address><button class="ad-lien" type="button" data-copie="${k}">Copier l’adresse</button></div>
      <div class="ad-cmd-c"><p>${esc(o.email)}<br>${esc(o.amount||"")}${o.amount?", ":""}le ${esc(date(this.ctx.ms(o.paidAt)))}</p></div>
      <div class="ad-cmd-b">${e==="to_ship"?`<button class="ad-btn plein" type="button" data-etape="prepared" data-c="${k}">C’est préparé</button>`:`<label class="ad-champ"><span>Numéro de suivi, si tu en as un</span><input type="text" data-suivi="${k}" value="${esc(suivi)}" placeholder="Facultatif" autocomplete="off" spellcheck="false"></label><button class="ad-btn plein" type="button" data-etape="shipped" data-c="${k}">C’est envoyé</button>`}
      <div class="ad-liens">${e==="prepared"?`<button class="ad-lien" type="button" data-etape="to_ship" data-c="${k}">Pas encore préparé</button>`:""}<button class="ad-lien" type="button" data-etape="cancelled" data-c="${k}">Annuler</button></div></div></article>`;
  }
  maj(){
    if(this.root.contains(document.activeElement)&&document.activeElement.matches("[data-suivi]"))return;
    const {esc,date}=this.ctx,L=this.liste(),prep=L.filter(o=>this.etat(o)==="to_ship").sort((a,b)=>(a.eta||a.paidAt)-(b.eta||b.paidAt)),env=L.filter(o=>this.etat(o)==="prepared").sort((a,b)=>(a.eta||a.paidAt)-(b.eta||b.paidAt)),fait=L.filter(o=>["shipped","received","cancelled"].includes(this.etat(o))).sort((a,b)=>this.ctx.ms(b.shippedAt||b.paidAt)-this.ctx.ms(a.shippedAt||a.paidAt)),n=prep.length+env.length;
    this.root.querySelector("[data-phrase]").textContent=n?`${mot(n,"commande")} à envoyer`:"Tout est envoyé";
    const bloc=(t,l)=>l.length?`<h2 class="ad-sous">${t}<b>${l.length}</b></h2><div class="ad-pile">${l.map(o=>this.fiche(o)).join("")}</div>`:"";
    this.root.querySelector("[data-listes]").innerHTML=bloc("À préparer",prep)+bloc("Prêtes, à envoyer",env)+(n?"":'<section class="ad-p ad-calme"><h2>Rien à préparer</h2><p>Une carte de membre, un livre broché, un buste ou un pack apparaîtra ici dès le paiement.</p></section>')+(fait.length?`<h2 class="ad-sous">Parties</h2><section class="ad-p"><ul class="ad-lignes">${fait.slice(0,this.reste).map(o=>{const e=this.etat(o),k=esc(`${o.uid}|${o.id}`),lien=this.ctx.parcelUrl(o);return `<li><div><strong>${esc(this.nomProduit(o))}</strong><span>${esc(o.shipping?.name||o.client)}, ${esc(o.shipping?.city||"")}</span></div><span class="ad-etat ${e}">${e==="received"?`Reçue${o.receivedAt?` le ${esc(date(this.ctx.ms(o.receivedAt)))}`:""}`:e==="cancelled"?"Annulée":`Envoyée${o.shippedAt?` le ${esc(date(this.ctx.ms(o.shippedAt)))}`:""}`}</span><div class="ad-liens">${e==="shipped"?`<a class="ad-lien" href="${esc(this.mailto(o))}">Prévenir par mail</a>${lien?`<a class="ad-lien" href="${esc(lien)}" target="_blank" rel="noopener">Suivi</a>`:""}<button class="ad-lien" type="button" data-etape="received" data-c="${k}">Bien reçue</button><button class="ad-lien" type="button" data-etape="prepared" data-c="${k}">Pas encore envoyée</button>`:e==="cancelled"?`<button class="ad-lien" type="button" data-etape="to_ship" data-c="${k}">Reprendre</button>`:""}</div></li>`}).join("")}</ul>${fait.length>this.reste?`<button class="ad-btn large" type="button" data-plus>Voir les ${fait.length-this.reste} autres</button>`:""}</section>`:"");
  }
  async clic(e){
    const b=e.target.closest("button");if(!b)return;const x=b.dataset,{toast,copy}=this.ctx,trouve=c=>this.liste().find(o=>`${o.uid}|${o.id}`===c);
    if("plus" in x){this.reste+=60;return this.maj()}
    if(x.copie){const o=trouve(x.copie);if(o){await copy(this.texteAdresse(o));toast("Adresse copiée")}return}
    if(!x.etape)return;const o=trouve(x.c);if(!o)return;
    if(x.etape==="cancelled"&&!confirm(`Annuler « ${this.nomProduit(o)} » pour ${o.shipping?.name||o.email} ? Le client verra « commande annulée » dans son app. Le remboursement se fait dans SumUp.`))return;
    const t=Date.now(),patch={status:x.etape};
    if(x.etape==="to_ship")Object.assign(patch,{preparedAt:null,shippedAt:null});
    if(x.etape==="prepared")Object.assign(patch,{preparedAt:o.preparedAt||t,shippedAt:null});
    if(x.etape==="shipped")Object.assign(patch,{shippedAt:t,preparedAt:o.preparedAt||t,tracking:String(this.suivi?.[x.c]??o.tracking??"").trim()});
    if(x.etape==="received")patch.receivedAt=t;
    b.disabled=true;b.blur();const ok=await this.ctx.updateOrder(o.uid,o.id,patch);b.disabled=false;
    if(ok){toast({to_ship:"Remise à préparer",prepared:"Préparée, le client le voit dans son app",shipped:"Envoyée, le client le voit dans son app",received:"Marquée comme reçue",cancelled:"Commande annulée"}[x.etape]);this.s.maj()}
  }
}
