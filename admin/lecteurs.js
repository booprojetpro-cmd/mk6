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
  constructor(studio){this.s=studio;this.ctx=studio.ctx;this.periode="all";this.q="";this.limit=50}
  comptes(){return this.ctx.users().filter(u=>!this.ctx.isFounderDoc(u)&&!u.archived)}
  reponses(){
    const min=this.periode==="all"?0:Date.now()-Number(this.periode)*86400000;
    return this.comptes().filter(u=>u.readerSurvey&&!u.readerSurvey.skipped&&(u.readerSurvey.answeredAt||0)>=min).sort((a,b)=>(b.readerSurvey.answeredAt||0)-(a.readerSurvey.answeredAt||0));
  }
  mount(root){
    this.root=root;
    root.innerHTML=`<div class="st">
      <section class="st-hero st-hero-mail"><div><strong class="st-big" data-total>0</strong><span data-total-label></span></div><dl class="st-facts" data-facts></dl></section>
      <div class="st-bar"><div class="st-seg" role="group" aria-label="Période">${PERIODES.map(([k,l])=>`<button type="button" data-periode="${k}">${l}</button>`).join("")}</div>
        <div class="st-row end"><button class="st-btn" type="button" data-act="csv">Exporter en CSV</button></div></div>
      <section class="lc-grid" data-graphs></section>
      <section><div class="st-bar"><input class="st-input" type="search" data-q placeholder="Chercher un nom ou une adresse" aria-label="Chercher"></div><div class="st-table" data-list></div></section>
    </div>`;
    root.firstElementChild.addEventListener("click",e=>this.click(e));
    root.querySelector("[data-q]").oninput=e=>{this.q=e.target.value;this.limit=50;this.update()};
    this.update();
  }
  update(){
    if(!this.root)return;const {esc,dateTime,norm}=this.ctx,R=this.root,comptes=this.comptes(),toutes=comptes.filter(u=>u.readerSurvey),rep=this.reponses(),n=rep.length;
    R.querySelectorAll("[data-periode]").forEach(b=>b.classList.toggle("on",b.dataset.periode===this.periode));
    R.querySelector("[data-total]").textContent=nb(n);
    R.querySelector("[data-total-label]").textContent=`réponse${n>1?"s":""} au sondage${this.periode==="all"?"":` (${PERIODES.find(p=>p[0]===this.periode)[1].toLowerCase()})`}`;
    const passe=toutes.filter(u=>u.readerSurvey.skipped).length;
    R.querySelector("[data-facts]").innerHTML=[["Comptes",nb(comptes.length)],["Ont répondu",`${pc(toutes.length-passe,comptes.length)} %`],["Ont passé",nb(passe)],["Pas encore vu",nb(comptes.length-toutes.length)]].map(([l,v])=>`<div><dt>${l}</dt><dd>${v}</dd></div>`).join("");
    R.querySelector("[data-graphs]").innerHTML=QUESTIONS.map(q=>{
      const rows=q.o.map(([v,l])=>[l,rep.filter(u=>u.readerSurvey[q.k]===v).length]).sort((a,b)=>b[1]-a[1]),max=Math.max(1,...rows.map(r=>r[1]));
      return `<div class="lc-q"><h3>${esc(q.titre)}</h3>${rows.map(([l,c])=>`<div class="lc-row"><div class="lc-l"><span>${esc(l)}</span><b>${pc(c,n)} %</b></div><div class="lc-b"><i style="width:${c/max*100}%"></i></div><small>${nb(c)}</small></div>`).join("")}</div>`;
    }).join("");
    const s=norm(this.q),liste=s?rep.filter(u=>norm(`${u.name||u.displayName||""} ${u.email||""}`).includes(s)):rep,vue=liste.slice(0,this.limit);
    R.querySelector("[data-list]").innerHTML=liste.length?`<table><thead><tr><th>Lecteur</th><th>Pour</th><th>Âge</th><th>Connu par</th><th>Le</th></tr></thead><tbody>${vue.map(u=>{const r=u.readerSurvey;return `<tr><td><strong>${esc(u.name||u.displayName||"—")}</strong><br><span class="st-mute">${esc(u.email||"")}</span></td><td>${esc(lib("purpose",r.purpose))}</td><td>${esc(lib("age",r.age))}</td><td>${esc(lib("source",r.source))}</td><td>${r.answeredAt?esc(dateTime(r.answeredAt)):"—"}</td></tr>`}).join("")}</tbody></table>${liste.length>vue.length?`<div class="st-row"><button class="st-btn" type="button" data-act="more">Voir plus</button></div>`:""}`
      :`<div class="st-empty">Pas encore de réponse. Le sondage s’affiche à chaque lecteur juste après sa connexion, une seule fois.</div>`;
  }
  click(e){
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.periode){this.periode=b.dataset.periode;return this.update()}
    if(b.dataset.act==="more"){this.limit+=50;return this.update()}
    if(b.dataset.act==="csv"){
      const rep=this.reponses();if(!rep.length)return this.ctx.toast("Aucune réponse à exporter");
      const cell=v=>{const t=String(v??"");return `"${(/^[=+\-@]/.test(t)?"'"+t:t).replace(/"/g,'""')}"`};
      const lignes=[["Nom","E-mail","Pour","Âge","Connu par","Date"],...rep.map(u=>{const r=u.readerSurvey;return [u.name||u.displayName||"",u.email||"",lib("purpose",r.purpose),lib("age",r.age),lib("source",r.source),r.answeredAt?new Date(r.answeredAt).toLocaleString("fr-FR"):""]})];
      saveBlob(new Blob(["﻿"+lignes.map(l=>l.map(cell).join(";")).join("\n")],{type:"text/csv"}),`PROMET-lecteurs-${new Date().toLocaleDateString("sv")}.csv`);
    }
  }
}
