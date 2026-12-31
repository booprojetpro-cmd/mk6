// Finance : ce qui est encaissé, ce qu'il faut mettre de côté, ce qui reste.
import {saveBlob} from "./images.js";
import {graphe} from "./graphe.js";
import {nb,maj} from "./outils.js";
const DAY=86400000;
const PERIODS=[["today","Aujourd’hui"],["7d","7 jours"],["month","Ce mois"],["last","Mois dernier"],["year","Cette année"],["all","Depuis le début"]];
const KINDS=[["pass2","PLUS"],["pass3","PRO"],["book","Livres"],["bundle","Packs de livres"],["gift","Cartes cadeaux"],["bust","Bustes"],["box","Packs avec buste"],["paper","Livres brochés"],["other","Autres"]];
const d0=ms=>{const d=new Date(ms);d.setHours(0,0,0,0);return d};
const fr=(d,o)=>new Intl.DateTimeFormat("fr-FR",o).format(d);
const pct=v=>`${v>0?"+":v<0?"−":""}${Math.abs(Math.round(v*100))} %`;

export class FinanceTab{
  id="releves";nom="Relevés";
  // Une déclaration URSSAF à faire : la dernière période terminée, tant que la date limite n’est pas passée depuis longtemps.
  aDeclarer(){const c=this.cfg(),p=this.declarations(c.declare).find(x=>!x.open);return p&&!c.declared[p.key]&&this.sum(this.within(p.a,p.z))>=0?p:null}
  alertes(){return this.aDeclarer()?1:0}
  resume(){const p=this.aDeclarer();return p?`${maj(p.name)} à déclarer à l’URSSAF`:""}
  constructor(studio){this.s=studio;this.ctx=studio.ctx;this.period="month";this.q="";this.kind="all";this.limit=20;this.allDecl=false}
  cfg(){return {feeRate:0,declare:"month",declared:{},...this.ctx.financeConfig()}}
  sales(){return this.ctx.payments().filter(this.ctx.validated)}
  amount(p){return (Number(p.amountCents)||Math.round(this.ctx.parseMoney(p.amount)*100)||0)/100}
  kindOf(p){return p.kind==="pass"?(Number(p.tier)===3||["pro","max","circle"].includes(p.plan)?"pass3":"pass2"):KINDS.some(k=>k[0]===p.kind)?p.kind:"other"}
  // Période choisie et période juste avant, de même durée, pour comparer.
  bounds(id=this.period,now=new Date()){
    const y=now.getFullYear(),m=now.getMonth(),t=+now,today=+d0(t),span=t-today;
    if(id==="today")return {from:today,to:t,pf:+new Date(y,m,now.getDate()-1),pt:+new Date(y,m,now.getDate()-1)+span,vs:"hier à la même heure"};
    if(id==="7d"){const f=+new Date(y,m,now.getDate()-6);return {from:f,to:t,pf:+new Date(y,m,now.getDate()-13),pt:+new Date(y,m,now.getDate()-7)+span,vs:"pendant les 7 jours d’avant"}}
    if(id==="month"){const pf=+new Date(y,m-1,1),end=+new Date(y,m,1);return {from:end,to:t,pf,pt:Math.min(pf+(t-end),end-1),vs:"le mois dernier à la même date"}}
    if(id==="last")return {from:+new Date(y,m-1,1),to:+new Date(y,m,1)-1,pf:+new Date(y,m-2,1),pt:+new Date(y,m-1,1)-1,vs:"le mois d’avant"};
    if(id==="year"){const f=+new Date(y,0,1),pf=+new Date(y-1,0,1);return {from:f,to:t,pf,pt:pf+(t-f),vs:"l’an dernier à la même date"}}
    const first=Math.min(...this.sales().map(this.ctx.payDate).filter(Boolean),t);return {from:+d0(first),to:t,pf:0,pt:0,vs:""};
  }
  within(a,b){return this.sales().filter(p=>{const d=this.ctx.payDate(p);return d>=a&&d<=b})}
  sum(l){return l.reduce((s,p)=>s+this.amount(p),0)}
  split(ca){const r=this.ctx.rate.total,fee=Math.max(0,Number(this.cfg().feeRate)||0)/100;return {ca,tax:ca*r,fee:ca*fee,net:ca*(1-r-fee)}}
  monter(root){
    this.root=root;
    root.innerHTML=`<header class="ad-tete"><h1>Relevés</h1><div class="ad-reglages"><div class="ad-choix" role="group" aria-label="Période">${PERIODS.map(([k,l])=>`<button type="button" data-period="${k}">${l}</button>`).join("")}</div></div></header>
      <section class="ad-p ad-argent" data-hero></section>
      <section class="ad-p"><div class="st-head"><h2 data-chart-title></h2><span class="st-mute" data-chart-note></span></div><div class="ad-graphe" data-chart></div></section>
      <section class="ad-p"><div class="st-head"><h2>À déclarer à l’URSSAF</h2><div class="ad-choix clair" role="group" aria-label="Rythme de déclaration"><button type="button" data-declare="month">Chaque mois</button><button type="button" data-declare="quarter">Chaque trimestre</button></div></div><div class="st-table" data-decl></div>
        <p class="st-note">Ventes PROMET uniquement : ajoute tes autres revenus s’il y en a. Taux appliqué : ${(this.ctx.rate.total*100).toFixed(1).replace(".",",")} % (micro-entreprise, prestations de services, sans ACRE). L’impôt sur le revenu n’est pas compté. <label>Frais SumUp <input class="st-input tiny" type="number" min="0" max="20" step="0.01" inputmode="decimal" data-fee> % par paiement</label></p></section>
      <div class="ad-deux"><section class="ad-p"><h2>Ce qui rapporte</h2><div data-kinds></div></section><section class="ad-p"><h2>Meilleures ventes</h2><div data-top></div></section></div>
      <section class="ad-p"><div class="st-head"><h2>Ventes <span class="st-mute" data-count></span></h2><div class="st-row"><button class="ad-btn" type="button" data-act="csv">Exporter en CSV</button><button class="ad-btn plein" type="button" data-act="pdf">Relevé PDF</button></div></div><div class="st-bar"><input class="st-input" type="search" data-q placeholder="Client, livre, référence" aria-label="Chercher une vente"><select class="st-input" data-kind aria-label="Type de vente"><option value="all">Toutes les ventes</option>${KINDS.map(([k,l])=>`<option value="${k}">${l}</option>`).join("")}</select></div><div class="st-table" data-sales></div></section>`;
    const R=root;R.addEventListener("click",e=>this.click(e));
    R.querySelector("[data-q]").oninput=e=>{this.q=e.target.value;this.limit=20;this.drawSales()};
    R.querySelector("[data-kind]").onchange=e=>{this.kind=e.target.value;this.limit=20;this.drawSales()};
    const fee=R.querySelector("[data-fee]");fee.value=this.cfg().feeRate||"";fee.onchange=()=>{this.ctx.saveFinanceConfig({feeRate:Math.max(0,Math.min(20,Number(fee.value)||0))});this.maj()};
    this.maj();
  }
  maj(){
    if(!this.root)return;const R=this.root,{money,esc}=this.ctx,b=this.bounds(),list=this.within(b.from,b.to),s=this.split(this.sum(list)),prev=b.pt?this.sum(this.within(b.pf,b.pt)):0,cfg=this.cfg();
    R.querySelectorAll("[data-period]").forEach(x=>x.classList.toggle("on",x.dataset.period===this.period));
    const part=v=>s.ca?Math.max(0,v/s.ca*100):0,diff=Math.round((s.ca-prev)/(prev||1)*100),cmp=!b.pt?"":prev?`${diff?pct(diff/100):"Pareil"}, contre ${money(prev)} ${b.vs}`:s.ca?`Aucune vente ${b.vs}`:"";
    R.querySelector("[data-hero]").innerHTML=`<div class="st-cash"><span>Encaissé</span><strong class="st-big">${money(s.ca)}</strong><p>${list.length} vente${list.length>1?"s":""}${list.length?`, ${money(s.ca/list.length)} en moyenne`:""}</p>${cmp?`<p>${esc(cmp)}</p>`:""}</div>
      <div class="st-share"><div class="st-bar100" role="img" aria-label="Répartition de 100 % encaissés">${s.ca?`<i class="a" style="width:${part(s.net)}%"></i><i class="b" style="width:${part(s.tax)}%"></i>${s.fee?`<i class="c" style="width:${part(s.fee)}%"></i>`:""}`:""}</div>
      <dl><div><dt><i class="a"></i>Il te reste</dt><dd>${money(s.net)}</dd></div><div><dt><i class="b"></i>À garder pour l’URSSAF</dt><dd>${money(s.tax)}</dd></div>${s.fee?`<div><dt><i class="c"></i>Frais SumUp</dt><dd>${money(s.fee)}</dd></div>`:""}</dl></div>`;
    this.drawChart(b,list);this.drawKinds(list,s.ca);this.drawTop(list);this.drawDecl(cfg);this.drawSales();
  }
  buckets(b){
    const days=(b.to-b.from)/DAY,out=[];
    if(days<=1)for(let h=0;h<24;h++){const a=b.from+h*3600000;out.push({a,z:a+3600000-1,tick:h%4===0?`${h} h`:"",name:`${h} h à ${h+1} h`})}
    else if(days<=62){let d=d0(b.from);const monthView=["month"].includes(this.period),end=monthView?new Date(d.getFullYear(),d.getMonth()+1,0):new Date(b.to);const n=Math.round((+d0(end)-+d)/DAY)+1;
      for(let i=0;i<n;i++){const a=new Date(d.getFullYear(),d.getMonth(),d.getDate()+i),z=+new Date(a.getFullYear(),a.getMonth(),a.getDate()+1)-1;out.push({a:+a,z,tick:n<=8?fr(a,{weekday:"short"}).replace(".",""):(a.getDate()===1||a.getDate()%5===0)?String(a.getDate()):"",name:fr(a,{weekday:"long",day:"numeric",month:"long"})})}}
    else{const f=new Date(b.from),l=this.period==="year"?new Date(f.getFullYear(),11,1):new Date(b.to);for(let d=new Date(f.getFullYear(),f.getMonth(),1);d<=l;d=new Date(d.getFullYear(),d.getMonth()+1,1))out.push({a:+d,z:+new Date(d.getFullYear(),d.getMonth()+1,1)-1,tick:fr(d,{month:"short"}).replace(".",""),name:fr(d,{month:"long",year:"numeric"})})}
    return out;
  }
  drawChart(b,list){
    const {money}=this.ctx,R=this.root,B=this.buckets(b).map(x=>{const l=list.filter(p=>{const d=this.ctx.payDate(p);return d>=x.a&&d<=x.z});return {...x,v:this.sum(l),n:l.length}});
    const max=Math.max(...B.map(x=>x.v),0),best=B.reduce((m,x)=>x.v>m.v?x:m,B[0]);
    const unit=(b.to-b.from)/DAY<=1?"heure par heure":B.length>1&&B[0].z-B[0].a>2*DAY?"mois par mois":"jour par jour";
    R.querySelector("[data-chart-title]").textContent=`Encaissé ${unit}`;R.querySelector("[data-chart-note]").textContent=max?`Le meilleur : ${best.name}, ${money(best.v)}`:"";
    graphe(R.querySelector("[data-chart]"),B.map(x=>({tick:x.tick,nom:maj(x.name),v:x.v,futur:x.a>Date.now(),detail:`${x.n} vente${x.n>1?"s":""}`})),{titre:"Encaissé",fmt:money,axe:v=>`${nb(v)} €`,vide:"Aucune vente sur cette période."});
  }
  drawKinds(list,ca){
    const {money}=this.ctx,r=KINDS.map(([k,l])=>{const x=list.filter(p=>this.kindOf(p)===k);return {l,n:x.length,v:this.sum(x)}}).filter(x=>x.n).sort((a,b)=>b.v-a.v),max=r[0]?.v||1;
    this.root.querySelector("[data-kinds]").innerHTML=r.length?`<ul class="ad-rang">${r.map(x=>`<li><span>${x.l}<small>${x.n} vente${x.n>1?"s":""}, ${Math.round(x.v/(ca||1)*100)} %</small></span><b>${money(x.v)}</b><i style="width:${x.v/max*100}%"></i></li>`).join("")}</ul>`:`<p class="ad-vide">Rien à afficher.</p>`;
  }
  drawTop(list){
    const {money,esc}=this.ctx,m=new Map();list.forEach(p=>{const l=this.ctx.saleName(p),x=m.get(l)||{l,n:0,v:0};x.n++;x.v+=this.amount(p);m.set(l,x)});
    const r=[...m.values()].sort((a,b)=>b.v-a.v).slice(0,7);
    this.root.querySelector("[data-top]").innerHTML=r.length?`<ul class="ad-lignes simple">${r.map(x=>`<li><strong>${esc(x.l)}</strong><span>${x.n} ×, <b>${money(x.v)}</b></span></li>`).join("")}</ul>`:`<p class="ad-vide">Rien à afficher.</p>`;
  }
  declarations(mode){
    const [,m0,y0]=this.ctx.business.createdAt.split("/").map(Number),now=new Date(),out=[],q=mode==="quarter"?3:1;
    for(let d=new Date(y0,q===3?Math.floor((m0-1)/3)*3:m0-1,1);d<=now;d=new Date(d.getFullYear(),d.getMonth()+q,1)){
      const end=new Date(d.getFullYear(),d.getMonth()+q,1),due=new Date(d.getFullYear(),d.getMonth()+q+1,0),y=d.getFullYear();
      out.push({key:q===3?`${y}-T${d.getMonth()/3+1}`:`${y}-${String(d.getMonth()+1).padStart(2,"0")}`,name:q===3?`${d.getMonth()/3+1}${d.getMonth()?"e":"er"} trimestre ${y}`:fr(d,{month:"long",year:"numeric"}),a:+d,z:+end-1,due:+due+DAY-1,open:+end>+now});
    }
    return out.reverse();
  }
  drawDecl(cfg){
    const {money,esc}=this.ctx,R=this.root,all=this.declarations(cfg.declare),rows=this.allDecl?all:all.slice(0,4),now=Date.now();
    R.querySelectorAll("[data-declare]").forEach(b=>b.classList.toggle("on",b.dataset.declare===cfg.declare));
    R.querySelector("[data-decl]").innerHTML=`<table><thead><tr><th>Période</th><th class="n">Chiffre d’affaires à déclarer</th><th class="n">À payer, environ</th><th>À faire</th><th></th></tr></thead><tbody>${rows.map(p=>{const ca=Math.round(this.sum(this.within(p.a,p.z))),done=!!cfg.declared[p.key],due=fr(new Date(p.due),{day:"numeric",month:"long",year:"numeric"});
      return `<tr class="${done?"st-off":""}"><td><strong>${esc(p.name)}</strong></td><td class="n">${ca} €</td><td class="n">${money(ca*this.ctx.rate.total)}</td><td>${done?"Déclaré":p.open?"Période en cours":now>p.due?`La date limite était le ${due}`:`Avant le ${due}`}</td><td class="n">${p.open?"":`<button class="ad-lien" type="button" data-done="${p.key}" data-on="${done?0:1}">${done?"Annuler":"Marquer déclaré"}</button>`}</td></tr>`}).join("")}</tbody></table>${all.length>4?`<button class="ad-btn large" type="button" data-act="decl">${this.allDecl?"Voir moins":"Voir toutes les périodes"}</button>`:""}`;
  }
  salesRows(){const b=this.bounds(),n=this.ctx.norm,q=n(this.q);return this.within(b.from,b.to).filter(p=>(this.kind==="all"||this.kindOf(p)===this.kind)&&(!q||n(`${p.email} ${p.name} ${this.ctx.saleName(p)} ${(p.bookTitles||[]).join(" ")} ${p.transactionCode||""} ${p.ref||""}`).includes(q)))}
  drawSales(){
    const {money,esc,dateTime}=this.ctx,rows=this.salesRows(),shown=rows.slice(0,this.limit);
    this.root.querySelector("[data-count]").textContent=rows.length||"";
    this.root.querySelector("[data-sales]").innerHTML=rows.length?`<table><thead><tr><th>Date</th><th>Achat</th><th>Client</th><th>Référence</th><th class="n">Montant</th></tr></thead><tbody>${shown.map(p=>`<tr><td>${esc(dateTime(this.ctx.payDate(p)))}</td><td><strong>${esc(this.ctx.saleName(p))}</strong></td><td>${esc(p.name||"")}${p.name?"<br>":""}<span>${esc(p.email||"")}</span></td><td>${esc(p.transactionCode||p.ref||"—")}</td><td class="n"><strong>${money(this.amount(p))}</strong></td></tr>`).join("")}</tbody></table>${rows.length>shown.length?`<button class="ad-btn large" type="button" data-act="more">Voir plus de ventes</button>`:""}`:`<p class="ad-vide">Aucune vente ici.</p>`;
  }
  label(){const b=this.bounds();return this.period==="month"||this.period==="last"?fr(new Date(b.from),{month:"long",year:"numeric"}):this.period==="all"?"Toutes les ventes":`${this.ctx.date(b.from)} - ${this.ctx.date(b.to)}`}
  click(e){
    const b=e.target.closest("button");if(!b)return;const x=b.dataset,cfg=this.cfg(),day=new Date().toLocaleDateString("sv");
    if(x.period){this.period=x.period;this.limit=20;return this.maj()}
    if(x.declare){this.ctx.saveFinanceConfig({declare:x.declare});return this.drawDecl(this.cfg())}
    if(x.done){const d={...cfg.declared};x.on==="1"?d[x.done]=Date.now():d[x.done]=0;this.ctx.saveFinanceConfig({declared:d});return this.drawDecl(this.cfg())}
    if(x.act==="more"){this.limit+=40;return this.drawSales()}
    if(x.act==="decl"){this.allDecl=!this.allDecl;return this.drawDecl(cfg)}
    if(x.act==="pdf"){const r=this.bounds();return saveBlob(this.ctx.buildPdf(`Releve - ${this.label()}`,this.within(r.from,r.to)),`AERIX-PROMET-releve-${day}.pdf`)}
    if(x.act==="csv"){
      const cell=v=>{const t=String(v??"");return `"${(/^[=+\-@]/.test(t)?"'"+t:t).replace(/"/g,'""')}"`},n=v=>v.toFixed(2).replace(".",",");
      const rows=this.salesRows();if(!rows.length)return this.ctx.toast("Aucune vente à exporter");
      const body=rows.map(p=>{const s=this.split(this.amount(p));return [this.ctx.dateTime(this.ctx.payDate(p)),this.ctx.saleName(p),KINDS.find(k=>k[0]===this.kindOf(p))[1],p.name,p.email,p.transactionCode||p.ref,n(s.ca),n(s.tax),n(s.fee),n(s.net)]});
      saveBlob(new Blob(["﻿"+[["Date","Achat","Type","Client","E-mail","Référence","Encaissé (€)","URSSAF (€)","Frais SumUp (€)","Reste (€)"],...body].map(r=>r.map(cell).join(";")).join("\r\n")],{type:"text/csv"}),`PROMET-ventes-${day}.csv`);
    }
  }
}
