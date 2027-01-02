// Vendeurs : tous les comptes du programme, leurs ventes, et ce qu'il faut leur verser.
// Chaque vente est contrôlée auprès de SumUp avant de pouvoir être versée. Calculs : assets/vendeurs.js.
import {mot,nb} from "./outils.js";
const V=window.PROMET_VENDEURS;
const SIRET={verifie:"vérifié",absent:"pas encore",introuvable:"introuvable au répertoire",ferme:"entreprise fermée","a-verifier":"non contrôlé"};
export class Vendeurs{
  id="vendeurs";nom="Vendeurs";
  constructor(s){this.s=s;this.ctx=s.ctx;this.fiches=[];this.ventes=[];this.etat="";this.ouvert="";this.q=""}
  alertes(){void this.charger();return this.fiches.filter(f=>f.demandeLe).length+this.ventes.filter(v=>v.alerte&&!v.verifiee&&!v.annulee).length}
  resume(){const n=this.fiches.filter(f=>f.demandeLe).length;return n?`${mot(n,"virement")} à faire à un vendeur`:""}
  ref(c,id){const f=this.ctx.fb();return f.doc(f.db,c,id)}
  async charger(force=false){
    const f=this.ctx.fb();if(!f?.db||this.ctx.loading()||!this.ctx.users().length||this.cours||(this.lu&&!force&&Date.now()-this.lu<120000))return;this.cours=true;
    try{
      const [a,b]=await Promise.all(["vendeurs","ventesVendeurs"].map(c=>f.getDocs(f.collection(f.db,c)))),l=s=>s.docs.map(d=>({...d.data(),id:d.id}));
      this.fiches=l(a).sort((x,y)=>y.createdAt-x.createdAt);this.ventes=l(b);this.etat="ok";this.lu=Date.now();
      await this.retrouver();void this.controler();
    }catch(e){console.warn("Vendeurs :",e);this.lu=Date.now();this.etat=String(e?.code||e).includes("permission")?"regles":"panne"}
    this.cours=false;this.s.refresh();
  }
  paiement(id,code){return this.ctx.users().flatMap(u=>(Array.isArray(u.sumupPayments)?u.sumupPayments:[]).map(p=>({...p,uid:u.uid}))).find(p=>String(p.id)===String(id)&&(!code||p.promoCode===code))}
  // Une vente payée mais jamais notée (connexion coupée au mauvais moment) est rajoutée ici.
  async retrouver(){
    const vus=new Set(this.ventes.map(v=>v.id)),f=this.ctx.fb();
    for(const u of this.ctx.users())for(const p of Array.isArray(u.sumupPayments)?u.sumupPayments:[]){
      if(!p.vendeur||!p.promoCode||p.status!=="PAID"||vus.has(String(p.id))||p.vendeur===u.uid)continue;
      const c=this.ctx.sellerCodes().find(x=>x.code===p.promoCode);if(!c||c.vendeur!==p.vendeur)continue;
      const d={vendeur:p.vendeur,code:p.promoCode,sku:p.sku,label:String(p.label||"").slice(0,200),cents:p.amountCents,paidAt:p.paidAt,createdAt:Date.now()};
      try{await f.setDoc(this.ref("ventesVendeurs",String(p.id)),d);this.ventes.push({...d,id:String(p.id)});vus.add(String(p.id))}catch(e){console.warn("Vente retrouvée :",e)}
    }
  }
  // Le paiement doit exister chez SumUp, être payé, au même montant, et appartenir à un client qui a bien saisi ce code.
  async controler(){
    const AUCUN="Aucun client n’a payé avec ce code sous ce numéro",l=this.ventes.filter(v=>!v.verifiee&&!v.annulee&&(!v.alerte||v.alerte===AUCUN&&this.paiement(v.id,v.code)));let n=0;
    for(const v of l){
      const p=this.paiement(v.id,v.code);let alerte="";
      if(!p){if(Date.now()-v.createdAt<300000)continue;alerte=AUCUN} // une vente toute fraîche peut arriver avant la fiche du client
      else if(p.uid===v.vendeur)alerte="Le vendeur a acheté avec son propre code";
      else try{
        const c=await this.ctx.sumup(v.id),t=(c.transactions||[]).some(x=>/REFUND|CHARGE_BACK/i.test(`${x.status} ${x.type||""}`));
        if(c.status!=="PAID")alerte="SumUp n’indique pas de paiement reçu";else if(Math.round(Number(c.amount)*100)!==v.cents)alerte="Le montant n’est pas celui de SumUp";else if(t)alerte="Paiement remboursé chez SumUp";
      }catch(e){if(e?.status===404)alerte="Paiement inconnu chez SumUp";else{console.warn("SumUp :",e);continue}}
      await this.noter(v,alerte?{alerte}:{verifiee:true,verifieeAt:Date.now(),...(v.alerte?{alerte:null}:{})});n++;
    }
    if(n)this.s.refresh();
  }
  async noter(v,x){try{await this.ctx.fb().updateDoc(this.ref("ventesVendeurs",v.id),x);Object.assign(v,x);return true}catch(e){console.error(e);this.ctx.toast("Pas enregistré. Réessaie.");return false}}
  de(id){return this.ventes.filter(v=>v.vendeur===id).sort((a,b)=>b.paidAt-a.paidAt)}

  monter(root){this.root=root;root.innerHTML=`<header class="ad-tete"><h1>Vendeurs</h1><p></p></header><div data-vd style="display:grid;gap:14px"></div>`;
    root.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
      if(d.vd){this.ouvert=d.vd;this.maj();root.closest(".ad-defile")?.scrollTo(0,0)}else if("retour" in d){this.ouvert="";this.maj()}
      else if("copie" in d){void this.ctx.copy(d.copie);this.ctx.toast("Copié")}else if("verser" in d)void this.verser(b);else if("statut" in d)void this.statut(d.statut);
      else if(d.code)void this.code(d.code,d.on==="1");else if(d.valider)void this.decider(d.valider,true);else if(d.annuler)void this.decider(d.annuler,false);else if("recharger" in d){this.lu=0;void this.charger(true)}});
    root.addEventListener("input",e=>{if("q" in e.target.dataset){this.q=e.target.value;this.lignes()}});
    void this.charger();this.maj()}
  maj(){
    const c=this.root.querySelector("[data-vd]"),p=this.root.querySelector(".ad-tete p"),h=this.root.querySelector("h1");h.textContent="Vendeurs";p.textContent="";
    if(this.etat==="regles"){c.innerHTML=`<section class="ad-p"><h2>Il reste une étape : publier les règles de la base</h2><p>Ouvre la console Firebase, puis Firestore Database et l’onglet Règles. Remplace tout par le contenu de firestore.rules, puis clique sur Publier. Les inscriptions s’ouvrent aussitôt.</p><div class="vd-actions"><a class="ad-btn plein" href="https://console.firebase.google.com/project/editions-promet/firestore/rules" target="_blank" rel="noopener">Ouvrir Firebase</a><a class="ad-btn" href="https://raw.githubusercontent.com/booprojetpro-cmd/mk6/main/firestore.rules" target="_blank" rel="noopener">Voir les règles à copier</a><button class="ad-lien" type="button" data-recharger>C’est fait, recharger</button></div></section>`;return}
    if(this.etat==="panne"){c.innerHTML=`<section class="ad-p"><h2>Les vendeurs n’ont pas pu être chargés</h2><div class="vd-actions"><button class="ad-btn" type="button" data-recharger>Réessayer</button></div></section>`;return}
    if(!this.etat){c.innerHTML='<p class="ad-attente">Chargement…</p>';return}
    const f=this.fiches.find(x=>x.id===this.ouvert);if(f)return this.fiche(c,f,h,p);
    if(c.contains(document.activeElement)&&document.activeElement.dataset.q!==undefined)return this.lignes();
    const b=V.bilan(this.ventes),e=this.ctx.euro;
    if(!this.fiches.length){c.innerHTML=`<section class="ad-p ad-calme"><h2>Aucun vendeur pour l’instant</h2><p>Partage la page editionspromet.fr/affiliation.html. Chaque inscription arrive ici et sur Telegram.</p><div class="vd-actions" style="justify-content:center"><button class="ad-btn plein" type="button" data-copie="https://editionspromet.fr/affiliation.html">Copier le lien</button></div></section>`;return}
    c.innerHTML=`<div class="ad-tuiles quatre">${[["Vendeurs",nb(this.fiches.length)],["Ventes",nb(b.n)],["Chiffre d’affaires",e(b.ca)],["À verser",e(b.disponible)]].map(([l,v])=>`<div class="ad-tuile"><span>${l}</span><strong>${v}</strong></div>`).join("")}</div>${this.partage(b)}<section class="ad-p"><div class="st-bar"><input class="st-input" type="search" data-q placeholder="Chercher un nom, une adresse ou un code" aria-label="Chercher un vendeur" value="${this.ctx.esc(this.q)}"></div><ul class="vd-liste"></ul></section>`;this.lignes();
  }
  partage(b){const e=this.ctx.euro,P=[["Part des vendeurs",b.vendeur,"var(--ac)"],["Cotisations (21,3 %)",b.cotis,"#c98d14"],["Il te reste",b.promet,"var(--pt)"]];return `<section class="ad-p"><h2>Sur ${e(b.ca)} de ventes</h2><div class="vd-part" aria-hidden="true">${P.map(([,v,k])=>`<i style="--k:${k};width:${b.ca?v/b.ca*100:33}%"></i>`).join("")}</div><div class="vd-parts">${P.map(([l,v,k])=>`<div style="--k:${k}"><i></i><span>${l}</span><b>${e(v)}</b></div>`).join("")}</div></section>`}
  lignes(){
    const {esc,euro,norm,date}=this.ctx,q=norm(this.q),ul=this.root.querySelector(".vd-liste");if(!ul)return;
    const l=this.fiches.map(f=>({f,b:V.bilan(this.de(f.id)),c:this.ctx.sellerCodes().filter(x=>x.vendeur===f.id)})).filter(({f,c})=>!q||norm(`${f.prenom} ${f.nom} ${f.email} ${c.map(x=>x.code).join(" ")}`).includes(q)).sort((x,y)=>!!y.f.demandeLe-!!x.f.demandeLe||y.b.ca-x.b.ca||y.f.createdAt-x.f.createdAt);
    ul.innerHTML=l.map(({f,b,c})=>`<li><button type="button" class="vd" data-vd="${esc(f.id)}"><div><strong>${esc(f.prenom)} ${esc(f.nom)}</strong><span>${f.demandeLe?`Demande son virement depuis le ${esc(date(f.demandeLe))}`:f.statut!=="actif"?"Suspendu":`${mot(c.filter(x=>x.active).length,"code actif","codes actifs")}, inscrit le ${esc(date(f.createdAt))}`}</span></div><div><b>${nb(b.n)}</b><span>ventes</span></div><div><b>${euro(b.ca)}</b><span>de CA</span></div><div class="${b.disponible?"du":""}"><b>${euro(b.disponible)}</b><span>à verser</span></div></button></li>`).join("")||'<li class="ad-vide">Aucun vendeur trouvé.</li>';
  }
  fiche(c,f,h,p){
    const {esc,euro,date,dateTime}=this.ctx,l=this.de(f.id),b=V.bilan(l),codes=this.ctx.sellerCodes().filter(x=>x.vendeur===f.id),age=V.age(f.naissance),verse=[...(f.versements||[])].sort((x,y)=>y.at-x.at),s=f.siret?f.siret.replace(/^(\d{3})(\d{3})(\d{3})/,"$1 $2 $3 "):"";
    h.textContent=`${f.prenom} ${f.nom}`;p.textContent=f.statut!=="actif"?"Suspendu":`Vendeur depuis le ${date(f.createdAt)}`;
    c.innerHTML=`<div><button class="ad-btn blanc" type="button" data-retour>Tous les vendeurs</button></div>
    <div class="ad-deux"><section class="ad-p"><h2>À verser</h2><strong class="vd-somme">${euro(b.disponible)}</strong><p>${f.demandeLe?`Virement demandé le ${esc(date(f.demandeLe))}. `:""}${b.attente?`${euro(b.attente)} de plus dans les 14 jours, ou à contrôler.`:"Rien d’autre en attente."}${b.disponible&&!f.siret?"<br><b>Pas encore de SIRET : attends sa facture avant de payer.</b>":""}</p><div class="vd-actions">${f.iban?`<button class="ad-btn" type="button" data-copie="${esc(f.iban)}">Copier l’IBAN</button>`:""}<button class="ad-btn plein" type="button" data-verser ${b.disponible?"":"disabled"}>J’ai fait le virement</button></div></section>
    <section class="ad-p"><h2>Son dossier</h2><dl class="vd-fiche"><dt>E-mail</dt><dd>${esc(f.email)}</dd><dt>Naissance</dt><dd>${esc(date(+new Date(f.naissance+"T12:00")))}${age>=0?`, ${age} ans`:""}</dd><dt>SIRET</dt><dd>${s?`${esc(s)}, ${SIRET[f.siretEtat]||"non contrôlé"}`:"Pas encore"}</dd>${f.entreprise?`<dt>Entreprise</dt><dd>${esc(f.entreprise)}</dd>`:""}<dt>IBAN</dt><dd>${f.iban?`${esc(f.iban.replace(/(.{4})(?=.)/g,"$1 "))}<br>${esc(f.titulaire)}`:"Pas encore"}</dd></dl></section></div>
    ${this.partage(b)}
    <section class="ad-p"><h2>Ses codes</h2><div style="margin-top:10px">${codes.map(x=>{const y=V.bilan(l.filter(v=>v.code===x.code));return `<div class="vd-l"><div><strong>${esc(x.code)}, ${x.percent?`−${x.percent} %`:"sans remise"}</strong><span>${esc(V.produit(x))}, ${mot(y.n,"vente")}, ${euro(y.ca)}${x.active?"":", coupé"}</span></div><button class="ad-lien" type="button" data-code="${esc(x.code)}" data-on="${x.active?0:1}">${x.active?"Couper":"Relancer"}</button></div>`}).join("")||'<p>Aucun code créé.</p>'}</div></section>
    <section class="ad-p"><h2>Ses ventes</h2><div style="margin-top:10px">${l.slice(0,200).map(v=>{const g=V.partage(v.cents),e=v.annulee?"Annulée":v.payeeAt?`Versée le ${date(v.payeeAt)}`:v.alerte&&!v.verifiee?"":v.verifiee?V.estDisponible(v)?"À verser":`À verser le ${date(v.paidAt+V.DELAI)}`:"Contrôle en cours";return `<div class="vd-l"><div><strong>${esc(v.label)}</strong><span>${esc(dateTime(v.paidAt))}, ${esc(v.code)}${e?`, ${esc(e.toLowerCase())}`:""}</span>${v.alerte&&!v.verifiee&&!v.annulee?`<span class="alerte">${esc(v.alerte)}</span>`:""}</div>${v.annulee||v.payeeAt?"":`${v.alerte&&!v.verifiee?`<button class="ad-lien" type="button" data-valider="${esc(v.id)}">Valider</button>`:""}<button class="ad-lien" type="button" data-annuler="${esc(v.id)}">Annuler</button>`}<b>${euro(v.cents)}<span>dont ${v.annulee?"0 €":euro(g.vendeur)} au vendeur</span></b></div>`}).join("")||"<p>Aucune vente pour l’instant.</p>"}</div></section>
    ${verse.length?`<section class="ad-p"><h2>Virements faits</h2><div style="margin-top:10px">${verse.map(x=>`<div class="vd-l"><div><strong>${esc(date(x.at))}</strong><span>${mot(x.n||0,"vente")}</span></div><b>${euro(x.cents)}</b></div>`).join("")}</div></section>`:""}
    <div><button class="ad-btn blanc" type="button" data-statut="${f.statut==="actif"?"suspendu":"actif"}">${f.statut==="actif"?"Suspendre ce vendeur":"Réactiver ce vendeur"}</button></div>`;
  }
  async verser(bouton){
    const f=this.fiches.find(x=>x.id===this.ouvert),l=this.de(f.id).filter(v=>V.estDisponible(v)),cents=V.bilan(l).disponible;if(!l.length)return;
    if(!confirm(`Confirmer : tu as viré ${this.ctx.euro(cents)} à ${f.prenom} ${f.nom} ?`))return;
    bouton.disabled=true;const t=Date.now(),faites=[];
    for(const v of l)if(await this.noter(v,{payeeAt:t}))faites.push(v);
    const total=faites.reduce((s,v)=>s+V.partage(v.cents).vendeur,0),x={versements:[...(f.versements||[]),{at:t,cents:total,n:faites.length}],demandeLe:null,updatedAt:t};
    try{if(faites.length){await this.ctx.fb().updateDoc(this.ref("vendeurs",f.id),x);Object.assign(f,x)}this.ctx.toast(faites.length===l.length?"Virement noté, le vendeur le voit":"Une partie seulement a été notée. Réessaie.")}
    catch(e){console.error(e);this.ctx.toast("Ventes marquées, mais pas l’historique. Réessaie.")}
    this.maj();this.s.refresh();
  }
  async statut(statut){
    const f=this.fiches.find(x=>x.id===this.ouvert),stop=statut!=="actif";if(stop&&!confirm(`Suspendre ${f.prenom} ${f.nom} ? Ses codes ne marcheront plus. Ses ventes passées restent dues.`))return;
    try{await this.ctx.fb().updateDoc(this.ref("vendeurs",f.id),{statut,updatedAt:Date.now()});f.statut=statut;if(stop)for(const c of this.ctx.sellerCodes().filter(x=>x.vendeur===f.id&&x.active))await this.code(c.code,false,true);this.ctx.toast(stop?"Vendeur suspendu, codes coupés":"Vendeur réactivé. Il peut relancer ses codes")}
    catch(e){console.error(e);this.ctx.toast("Pas enregistré. Réessaie.")}this.maj();
  }
  async code(code,active,muet=false){
    const c=this.ctx.sellerCodes().find(x=>x.code===code);try{await this.ctx.fb().updateDoc(this.ref("promoCodes",code),{active});c.active=active;if(!muet)this.ctx.toast(active?`${code} relancé`:`${code} coupé`)}catch(e){console.error(e);this.ctx.toast("Pas enregistré. Réessaie.")}if(!muet)this.maj();
  }
  async decider(id,oui){const v=this.ventes.find(x=>x.id===id);if(!oui&&!confirm("Annuler cette vente ? Le vendeur ne touchera rien dessus."))return;if(await this.noter(v,oui?{verifiee:true,verifieeAt:Date.now()}:{annulee:true}))this.maj()}
}
