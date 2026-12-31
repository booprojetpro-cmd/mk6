// Clients : tous les comptes, leur formule, leurs tickets, et les dossiers étudiants à vérifier.
import {mot,nb} from "./outils.js";
const FILTRES=[["all","Tous"],["free","FREE"],["plus","PLUS"],["pro","PRO"],["archive","Archivés"]];
export class Clients{
  id="clients";nom="Clients";
  constructor(s){this.s=s;this.ctx=s.ctx;this.f="all";this.q="";this.n=40}
  dossiers(){return this.ctx.dossiers().filter(a=>this.ctx.dossierPending(a))}
  alertes(){return this.dossiers().length}
  resume(){const n=this.alertes();return n?`${mot(n,"dossier")} à vérifier`:""}
  nomDe(u){const p=u.state?.profile?.name;return p&&p!=="Lecteur"?p:u.name||u.displayName||""}
  liste(){
    const c=this.ctx,q=c.norm(this.q);
    return c.users().filter(u=>(this.f==="archive"?u.archived:!u.archived)&&(["all","archive"].includes(this.f)||c.membership(u).plan===this.f)&&(!q||c.norm(`${this.nomDe(u)} ${u.email||""}`).includes(q)));
  }
  monter(root){
    this.root=root;
    root.innerHTML=`<header class="ad-tete"><h1>Clients</h1><div class="ad-reglages"><div class="ad-choix" role="group" aria-label="Formule">${FILTRES.map(([k,l])=>`<button type="button" data-f="${k}">${l}</button>`).join("")}</div></div></header><div data-dossiers></div><section class="ad-p"><div class="st-bar"><input class="st-input" type="search" data-q placeholder="Chercher un nom ou une adresse" aria-label="Chercher un client"><span class="st-mute" data-total></span></div><ul class="ad-lignes ad-clients" data-liste></ul><div data-suite></div></section>`;
    root.querySelector("[data-q]").oninput=e=>{this.q=e.target.value;this.n=40;this.maj()};
    root.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.f){this.f=b.dataset.f;this.n=40;this.maj()}else if("plus" in b.dataset){this.n+=80;this.maj()}});this.maj();
  }
  maj(){
    const c=this.ctx,{esc,date,money}=c,L=this.liste(),D=this.dossiers(),depense=new Map();
    this.s.donnees.ventes().forEach(p=>depense.set(p.uid,(depense.get(p.uid)||0)+this.s.donnees.montant(p)));
    this.root.querySelectorAll("[data-f]").forEach(b=>b.classList.toggle("on",b.dataset.f===this.f));
    this.root.querySelector("[data-dossiers]").innerHTML=D.length?`<h2 class="ad-sous">Dossiers à vérifier<b>${D.length}</b></h2><section class="ad-p"><ul class="ad-lignes">${D.map(a=>`<li><div><strong>${esc(a.name||"Candidat")}</strong><span>${a.type==="student"?"Étudiant":"Demandeur d’emploi"}, reçu le ${esc(date(c.ms(a.createdAt)))}<br>${esc(a.email||"")}${a.phone?`, ${esc(a.phone)}`:""}<br>${(Array.isArray(a.documents)?a.documents:[]).map(d=>esc(d.label||d.key||"Document")).join(", ")||"Justificatifs reçus en message"}</span></div><div class="ad-liens"><button class="ad-btn plein" type="button" data-eligibility-action="approve" data-eligibility-id="${esc(a.id)}">Offrir 6 mois de PLUS</button><button class="ad-lien" type="button" data-eligibility-action="reject" data-eligibility-id="${esc(a.id)}">Refuser</button></div></li>`).join("")}</ul></section>`:"";
    this.root.querySelector("[data-total]").textContent=mot(L.length,"compte");
    this.root.querySelector("[data-liste]").innerHTML=L.slice(0,this.n).map(u=>{
      const m=c.membership(u),fond=c.isFounderDoc(u),t=c.tickets(u),nom=this.nomDe(u),d=depense.get(u.uid)||0,id=esc(u.uid);
      return `<li><div><strong>${esc(nom||u.email||"Compte")}</strong><span>${nom?`${esc(u.email||"")}<br>`:""}${mot(c.ownedCount(u),"livre")}${d?`, ${esc(money(d))} dépensés`:""}${u.updatedAt?`, vu le ${esc(date(c.ms(u.updatedAt)))}`:""}</span></div>
      <div class="ad-formule"><b>${esc(c.planName(m.tier))}</b><span>${fond?"Ton compte":m.tier>1?`${c.isLife(m)?"à vie":m.expiresAt?`jusqu’au ${esc(date(m.expiresAt))}`:"sans fin"}, ${esc(c.sourceLabel(m))}`:""}</span></div>
      ${u.archived?`<div class="ad-liens"><button class="ad-lien" type="button" data-admin-restore-user="${id}">Restaurer</button></div>`:fond?"<div></div>":`<div class="ad-tickets"><button type="button" data-admin-ticket="-1" data-admin-uid="${id}" aria-label="Retirer un ticket">−</button><span>${t?mot(t.total,"ticket"):""}</span><button type="button" data-admin-ticket="1" data-admin-uid="${id}" aria-label="Offrir un ticket">+</button></div><div class="ad-liens"><button class="ad-lien" type="button" data-admin-access="${id}">Changer la formule</button><button class="ad-lien" type="button" data-admin-archive-user="${id}">Archiver</button></div>`}</li>`}).join("")||`<li class="ad-vide">Aucun compte ici.</li>`;
    this.root.querySelector("[data-suite]").innerHTML=L.length>this.n?`<button class="ad-btn large" type="button" data-plus>Voir les ${nb(L.length-this.n)} autres</button>`:"";
  }
}
