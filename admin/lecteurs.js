// Lecteurs : réponses au petit sondage de la première connexion (users/{uid}.readerSurvey).
// Chaque réponse part aussi sur Telegram, mais un bot Telegram ne peut pas relire ses propres messages :
// les chiffres affichés ici viennent donc des comptes, où les mêmes réponses sont enregistrées.
import {saveBlob} from "./images.js";
const QUESTIONS=[
  {k:"purpose",titre:"Ils lisent pour",o:[["ecole","L’école, les études"],["plaisir","Le plaisir"],["travail","Le travail"],["culture","Se cultiver"],["autre","Autre chose"]]},
  {k:"age",titre:"Leur âge",o:[["-18","Moins de 18 ans"],["18-24","18 à 24 ans"],["25-34","25 à 34 ans"],["35-49","35 à 49 ans"],["50+","50 ans et plus"]]},
  {k:"source",titre:"Ils nous ont connus par",o:[["tiktok","TikTok"],["instagram","Instagram"],["youtube","YouTube"],["google","Google"],["proche","Un proche"],["autre","Autrement"]]}
];
const PERIODES=[["all","Depuis le début"],["30","30 derniers jours"],["7","7 derniers jours"]];
const nb=n=>new Intl.NumberFormat("fr-FR").format(n||0);
const pc=(n,t)=>t?Math.round(n/t*100):0;
const lib=(k,v)=>QUESTIONS.find(q=>q.k===k)?.o.find(o=>o[0]===v)?.[1]||"—";
export class LecteursTab{
  id="lecteurs";nom="Lecteurs";
  constructor(studio){this.s=studio;this.ctx=studio.ctx;this.periode="all";this.q="";this.limit=50}
  comptes(){return this.ctx.users().filter(u=>!this.ctx.isFounderDoc(u)&&!u.archived)}
  reponses(){
    const min=this.periode==="all"?0:Date.now()-Number(this.periode)*86400000;
    return this.comptes().filter(u=>u.readerSurvey&&!u.readerSurvey.skipped&&(u.readerSurvey.answeredAt||0)>=min).sort((a,b)=>(b.readerSurvey.answeredAt||0)-(a.readerSurvey.answeredAt||0));
  }
  monter(root){
    this.root=root;
    root.innerHTML=`<header class="ad-tete"><h1>Lecteurs</h1><p><b data-total>0</b> <span data-total-label></span></p><div class="ad-reglages"><div class="ad-choix" role="group" aria-label="Période">${PERIODES.map(([k,l])=>`<button type="button" data-periode="${k}">${l}</button>`).join("")}</div></div></header>
      <div class="ad-trois" data-graphs></div>
      <div class="ad-tuiles quatre fixe" data-facts></div>
      <section class="ad-p"><div class="st-head"><h2>Réponses</h2><button class="ad-btn" type="button" data-act="csv">Exporter</button></div><div class="st-bar"><input class="st-input" type="search" data-q placeholder="Chercher un nom ou une adresse" aria-label="Chercher"></div><div class="st-table" data-list></div></section>`;
    root.addEventListener("click",e=>this.click(e));
    root.querySelector("[data-q]").oninput=e=>{this.q=e.target.value;this.limit=50;this.maj()};
    this.maj();
  }
  maj(){
    if(!this.root)return;const {esc,dateTime,norm}=this.ctx,R=this.root,comptes=this.comptes(),toutes=comptes.filter(u=>u.readerSurvey),rep=this.reponses(),n=rep.length;
    R.querySelectorAll("[data-periode]").forEach(b=>b.classList.toggle("on",b.dataset.periode===this.periode));
    R.querySelector("[data-total]").textContent=nb(n);
    R.querySelector("[data-total-label]").textContent=`réponse${n>1?"s":""} au sondage${this.periode==="all"?"":` (${PERIODES.find(p=>p[0]===this.periode)[1].toLowerCase()})`}`;
    const passe=toutes.filter(u=>u.readerSurvey.skipped).length;
    R.querySelector("[data-facts]").innerHTML=[["Comptes",nb(comptes.length)],["Ont répondu",`${pc(toutes.length-passe,comptes.length)} %`],["Ont passé",nb(passe)],["Pas encore vu",nb(comptes.length-toutes.length)]].map(([l,v])=>`<div class="ad-tuile"><span>${l}</span><strong>${v}</strong></div>`).join("");
    R.querySelector("[data-graphs]").innerHTML=QUESTIONS.map(q=>{
      const rows=q.o.map(([v,l])=>[l,rep.filter(u=>u.readerSurvey[q.k]===v).length]).sort((a,b)=>b[1]-a[1]),max=Math.max(1,...rows.map(r=>r[1]));
      return `<section class="ad-p"><h2>${esc(q.titre)}</h2><ul class="ad-rang">${rows.map(([l,c])=>`<li><span>${esc(l)}<small>${nb(c)}</small></span><b>${pc(c,n)} %</b><i style="width:${c?Math.max(1,c/max*100):0}%"></i></li>`).join("")}</ul></section>`;
    }).join("");
    const s=norm(this.q),liste=s?rep.filter(u=>norm(`${u.name||u.displayName||""} ${u.email||""}`).includes(s)):rep,vue=liste.slice(0,this.limit);
    R.querySelector("[data-list]").innerHTML=liste.length?`<table><thead><tr><th>Lecteur</th><th>Pour</th><th>Âge</th><th>Connu par</th><th>Le</th></tr></thead><tbody>${vue.map(u=>{const r=u.readerSurvey;return `<tr><td><strong>${esc(u.name||u.displayName||"—")}</strong><span>${esc(u.email||"")}</span></td><td>${esc(lib("purpose",r.purpose))}</td><td>${esc(lib("age",r.age))}</td><td>${esc(lib("source",r.source))}</td><td>${r.answeredAt?esc(dateTime(r.answeredAt)):"—"}</td></tr>`}).join("")}</tbody></table>${liste.length>vue.length?`<button class="ad-btn large" type="button" data-act="more">Voir plus</button>`:""}`
      :`<div class="ad-vide">Pas encore de réponse. Le sondage s’affiche à chaque lecteur juste après sa connexion, une seule fois.</div>`;
  }
  click(e){
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.periode){this.periode=b.dataset.periode;return this.maj()}
    if(b.dataset.act==="more"){this.limit+=50;return this.maj()}
    if(b.dataset.act==="csv"){
      const rep=this.reponses();if(!rep.length)return this.ctx.toast("Aucune réponse à exporter");
      const cell=v=>{const t=String(v??"");return `"${(/^[=+\-@]/.test(t)?"'"+t:t).replace(/"/g,'""')}"`};
      const lignes=[["Nom","E-mail","Pour","Âge","Connu par","Date"],...rep.map(u=>{const r=u.readerSurvey;return [u.name||u.displayName||"",u.email||"",lib("purpose",r.purpose),lib("age",r.age),lib("source",r.source),r.answeredAt?new Date(r.answeredAt).toLocaleString("fr-FR"):""]})];
      saveBlob(new Blob(["﻿"+lignes.map(l=>l.map(cell).join(";")).join("\n")],{type:"text/csv"}),`PROMET-lecteurs-${new Date().toLocaleDateString("sv")}.csv`);
    }
  }
}
