// Liste e-mail : comptes, page d'accueil, adresses ajoutées à la main, cadeaux.
import {saveBlob} from "./images.js";
const DAY=86400000;
const SOURCES={compte:"Compte",accueil:"Page d’accueil",manuel:"Ajouté à la main",cadeau:"Cadeau"};
export const AUDIENCES=[
  ["all","Tout le monde",()=>true],
  ["accounts","Tous les comptes",p=>p.account],
  ["free","Comptes FREE",p=>p.account&&p.plan==="free"],
  ["plus","Abonnés PLUS",p=>p.plan==="plus"],
  ["pro","Abonnés PRO",p=>p.plan==="pro"],
  ["notMember","Sans PLUS ni PRO",p=>p.plan!=="plus"&&p.plan!=="pro"],
  ["notPro","Tous sauf PRO",p=>p.plan!=="pro"],
  ["prospects","Pas encore de compte",p=>!p.account],
  ["new","Comptes sans aucun livre",p=>p.account&&p.plan==="free"&&!p.books],
  ["neverBought","N’ont jamais acheté",p=>!p.spent],
  ["buyers","Ont déjà acheté",p=>p.spent>0],
  ["reading","Ont un livre en cours",p=>p.reading],
  ["active","Actifs ces 30 jours",p=>p.account&&Date.now()-p.last<30*DAY],
  ["inactive7","Inactifs depuis 7 jours",p=>p.account&&Date.now()-p.last>=7*DAY],
  ["inactive30","Inactifs depuis 30 jours",p=>p.account&&Date.now()-p.last>=30*DAY],
  ["expiring","Formule finie sous 14 jours",p=>p.end&&p.end>Date.now()&&p.end-Date.now()<14*DAY],
  ["expired","Formule terminée",p=>p.ended&&p.plan==="free"],
  ["home","Page d’accueil",p=>p.sources.has("accueil")],
  ["manual","Ajoutés à la main",p=>p.sources.has("manuel")],
  ["gifts","Cadeau pas encore ouvert",p=>p.giftWaiting,true]
];
export const audienceName=id=>(AUDIENCES.find(a=>a[0]===id)||AUDIENCES[0])[1];
export const cleanEmail=v=>String(v||"").trim().toLowerCase();
export const findEmails=t=>[...new Set((String(t||"").toLowerCase().match(/[^\s@,;<>"'()]+@[^\s@,;<>"'()]+\.[a-z]{2,}/g)||[]).filter(x=>x.length<=200))];
export async function emailId(email){const h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(cleanEmail(email)));return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,"0")).join("")}

export class Contacts{
  constructor(ctx){this.ctx=ctx;this.docs=[];this.unsub=new Map();this.denied=false;this.loaded=false}
  async load(){
    const f=this.ctx.fb();if(!f?.db)return;
    const [a,b]=await Promise.allSettled([this.suivre(f),f.getDocs(f.collection(f.db,"unsubscribes"))]);
    this.denied=a.status==="rejected"||b.status==="rejected";
    if(this.denied)console.warn("Liste e-mail :",a.reason||b.reason);
    if(a.status==="rejected")this.docs=[];
    this.unsub=new Map(b.status==="fulfilled"?b.value.docs.map(d=>[cleanEmail(d.data().email),d.id]):[]);
    this.loaded=true;
    if(!this.denied)await this.lireTelegram();
  }
  // Les adresses laissées sur la page d'accueil apparaissent dès qu'elles arrivent.
  suivre(f){
    this.arreter();
    return new Promise((ok,non)=>{this.stop=f.onSnapshot(f.collection(f.db,"contacts"),s=>{this.docs=s.docs.map(d=>({id:d.id,...d.data()}));ok();if(this.loaded)this.onchange?.()},non)});
  }
  arreter(){try{this.stop?.()}catch{}this.stop=null}
  // Telegram ne laisse pas un bot relire ses propres messages, seulement ceux qu'on lui envoie ou lui transfère :
  // transférer les anciens « Nouveau prospect » au bot suffit pour les enregistrer. Telegram les garde 24 heures.
  async lireTelegram(){
    const t=this.ctx.telegram;if(!t||this.lecture||!this.loaded||this.denied)return 0;
    this.lecture=true;let total=0,suite="";
    try{
      for(let tour=0;tour<20;tour++){
        const r=await fetch(`https://api.telegram.org/bot${t.token}/getUpdates?limit=100&timeout=0${suite}`),j=await r.json();
        if(!j.ok)throw new Error(j.description||"Telegram");
        if(!j.result.length)break;
        const recus=[];
        j.result.forEach(u=>{
          const m=u.message||u.edited_message;if(!m||String(m.chat?.id)!==String(t.chat))return;
          const texte=String(m.text||m.caption||""),transfere=!!(m.forward_origin||m.forward_date);
          // Un message transféré n'est repris que s'il annonce un prospect : ni les ventes, ni les dossiers, ni les demandes de contact.
          if(transfere?!/^\s*Nouveau prospect PROMET/i.test(texte):texte.startsWith("/"))return;
          const quand=(m.forward_origin?.date||m.forward_date||m.date||0)*1000||Date.now();
          findEmails(texte).forEach(email=>recus.push({email,source:transfere||/Nouveau prospect/i.test(texte)?"accueil":"manuel",createdAt:quand}));
        });
        const n=await this.add(recus);total+=n.added;this.dejaLa=(this.dejaLa||0)+n.known;
        // Les messages ne sont retirés de la file de Telegram qu'une fois les adresses enregistrées.
        suite=`&offset=${j.result[j.result.length-1].update_id+1}`;
      }
      this.tgErreur=false;
    }catch(err){console.warn("Telegram :",err);this.tgErreur=true}
    finally{this.lecture=false}
    this.recus=(this.recus||0)+total;return total;
  }
  people(){
    const c=this.ctx,map=new Map(),get=(m,src)=>{const k=cleanEmail(m);if(!k||!k.includes("@"))return null;if(!map.has(k))map.set(k,{email:k,name:"",sources:new Set(),account:false,plan:"",last:0,added:0,spent:0,buys:0,books:0,reading:false,end:0,ended:false,endedAt:0,created:0,giftWaiting:false,unsub:this.unsub.has(k)});const p=map.get(k);p.sources.add(src);return p};
    c.users().filter(u=>!u.archived&&!c.isFounderDoc(u)).forEach(u=>{const p=get(u.email,"compte");if(!p)return;const m=c.membership(u);
      p.account=true;p.name=u.state?.profile?.name&&u.state.profile.name!=="Lecteur"?u.state.profile.name:u.name||"";p.plan=m.plan;p.last=Math.max(p.last,c.ms(u.updatedAt));p.end=m.expiresAt||0;p.ended=!!m.ended;p.endedAt=m.ended?.at||0;p.created=c.ms(u.createdAt);p.books=c.ownedCount(u);
      p.reading=Object.entries(u.state?.progress||{}).some(([id,x])=>{const q=c.percent(id,x);return q>0&&q<99.9})});
    this.docs.forEach(d=>{const p=get(d.email,SOURCES[d.source]?d.source:"manuel");if(p){p.doc=d.id;p.added=p.added||c.ms(d.createdAt);if(!p.name&&d.name)p.name=d.name}});
    c.promos().filter(p=>p.recipientEmail||p.giftEmail).forEach(g=>{const p=get(g.recipientEmail||g.giftEmail,"cadeau");if(p&&g.recipientEmail){const real=c.promos().find(x=>(x.code||x.id)===g.linkCode);if(real&&real.active!==false&&!(Number(real.usedCount)>0))p.giftWaiting=true}});
    c.payments().filter(c.validated).forEach(x=>{const p=map.get(cleanEmail(x.email));if(p){p.spent+=(Number(x.amountCents)||0)/100;p.buys++}});
    return [...map.values()].sort((a,b)=>Math.max(b.last,b.added)-Math.max(a.last,a.added)||a.email.localeCompare(b.email));
  }
  // Personnes à qui on peut écrire : ni désinscrites, ni connues seulement parce qu'un ami leur a fait un cadeau.
  audience(id){const a=AUDIENCES.find(x=>x[0]===id)||AUDIENCES[0];return this.people().filter(p=>!p.unsub&&(a[3]||!(p.sources.size===1&&p.sources.has("cadeau")))&&a[2](p))}
  // Accepte des adresses seules (ajout à la main) ou des fiches { email, source, createdAt }.
  async add(list){
    const f=this.ctx.fb(),known=new Set(this.docs.map(d=>cleanEmail(d.email))),fresh=[];
    list.forEach(x=>{const c=typeof x==="string"?{email:x,source:"manuel",createdAt:Date.now()}:x;if(!known.has(c.email)){known.add(c.email);fresh.push(c)}});
    let ok=0;for(const doc of fresh){const id=await emailId(doc.email);await f.setDoc(f.doc(f.db,"contacts",id),doc);this.docs=[...this.docs.filter(d=>d.id!==id),{id,...doc}];ok++}
    return {added:ok,known:list.length-fresh.length};
  }
  async remove(email){const f=this.ctx.fb(),d=this.docs.find(x=>cleanEmail(x.email)===email);if(!d)return;await f.deleteDoc(f.doc(f.db,"contacts",d.id));this.docs=this.docs.filter(x=>x.id!==d.id)}
  async setUnsub(email,on){const f=this.ctx.fb(),id=await emailId(email);if(on){await f.setDoc(f.doc(f.db,"unsubscribes",id),{email,createdAt:Date.now()});this.unsub.set(email,id)}else{await f.deleteDoc(f.doc(f.db,"unsubscribes",this.unsub.get(email)||id));this.unsub.delete(email)}}
}

export class ContactsTab{
  id="emails";nom="E-mails";
  constructor(studio){this.s=studio;this.ctx=studio.ctx;this.c=studio.contacts;this.filter="all";this.q="";this.sel=new Set();this.limit=60}
  monter(root){
    this.root=root;const {esc}=this.ctx;
    root.innerHTML=`<header class="ad-tete"><h1>E-mails</h1><p><b data-total>0</b> <span data-total-label></span></p><div class="ad-reglages"><button class="ad-btn blanc" type="button" data-act="copy-all">Copier toutes les adresses</button></div></header>
      <section class="ad-p" data-denied hidden></section>
      <div class="ad-tuiles quatre fixe" data-facts></div>
      <section class="ad-p">
        <div class="st-bar"><select class="st-input" data-filter aria-label="Filtrer la liste">${AUDIENCES.map(a=>`<option value="${a[0]}">${esc(a[1])}</option>`).join("")}<option value="unsub">Désinscrits</option></select><input class="st-input" type="search" data-q placeholder="Chercher un nom ou une adresse" aria-label="Chercher">
        <div class="st-row end"><button class="ad-btn" type="button" data-act="csv">Exporter</button><button class="ad-btn plein" type="button" data-act="copy">Copier</button></div></div>
        <div class="st-table" data-list></div>
      </section>
      <div class="ad-deux"><section class="ad-p"><h2>Ajouter des adresses</h2>
        <textarea class="st-input" rows="4" data-ajout placeholder="Colle une ou plusieurs adresses, même au milieu d’un texte" spellcheck="false" aria-label="Adresses à ajouter"></textarea>
        <div class="st-row"><button class="ad-btn plein" type="button" data-act="add">Ajouter</button><label class="ad-btn">Importer un fichier<input type="file" accept=".csv,.txt,.vcf,text/*" hidden data-file></label><span class="st-mute" data-add-info></span></div></section>
      <section class="ad-p"><h2>Page d’accueil</h2><p>Les adresses laissées sur la page d’accueil arrivent ici toutes seules.</p><details class="ad-plus"><summary>Récupérer d’anciennes adresses reçues sur Telegram</summary><p>Ouvre la conversation du bot PROMET, choisis les messages « Nouveau prospect » et transfère-les au même bot, <b>@mailprometbot</b>. Garde cette page ouverte : elles s’ajoutent toutes seules.</p></details><p class="st-mute" data-tg role="status"></p></section></div>`;
    root.querySelector("[data-filter]").onchange=e=>{this.filter=e.target.value;this.sel.clear();this.limit=60;this.maj()};
    root.querySelector("[data-q]").oninput=e=>{this.q=e.target.value;this.limit=60;this.maj()};
    root.querySelector("[data-ajout]").oninput=()=>this.countAdd();
    root.querySelector("[data-file]").onchange=async e=>{const f=e.target.files[0];if(!f)return;root.querySelector("[data-ajout]").value=findEmails(await f.text()).join("\n");e.target.value="";this.countAdd()};
    root.addEventListener("click",e=>this.click(e));
    root.addEventListener("change",e=>{const x=e.target.closest("[data-pick]");if(!x)return;if(x.dataset.pick==="*"){const r=this.rows();x.checked?r.forEach(p=>this.sel.add(p.email)):this.sel.clear()}else x.checked?this.sel.add(x.dataset.pick):this.sel.delete(x.dataset.pick);this.maj()});
    this.maj();
    // Seulement quand cet onglet est affiché : relit les messages transférés au bot.
    clearInterval(this.tempo);this.tempo=setInterval(async()=>{
      if(!this.s.ouvert||this.s.actif!=="emails"||document.hidden)return;
      const n=await this.c.lireTelegram();this.etatTelegram();if(n){this.ctx.toast(`${n} adresse${n>1?"s":""} ajoutée${n>1?"s":""}`);this.maj()}},5000);
  }
  etatTelegram(){
    const e=this.root?.querySelector("[data-tg]");if(!e)return;const c=this.c,n=c.recus||0,d=c.dejaLa||0;
    e.textContent=c.tgErreur?"Les adresses n’ont pas pu être récupérées. Nouvel essai dans quelques secondes.":n||d?`${n} adresse${n>1?"s":""} ajoutée${n>1?"s":""} depuis Telegram${d?`, ${d} déjà dans la liste`:""}`:c.loaded&&!c.denied?"En attente de messages transférés":"";
  }
  countAdd(){const n=findEmails(this.root.querySelector("[data-ajout]").value).length;this.root.querySelector("[data-add-info]").textContent=n?`${n} adresse${n>1?"s":""} trouvée${n>1?"s":""}`:""}
  rows(){
    const list=this.filter==="unsub"?this.c.people().filter(p=>p.unsub):this.filter==="all"?this.c.people():this.c.audience(this.filter),q=this.ctx.norm(this.q);
    return q?list.filter(p=>this.ctx.norm(p.email+" "+p.name).includes(q)):list;
  }
  chosen(){const r=this.rows().filter(p=>this.filter==="unsub"||!p.unsub);return this.sel.size?r.filter(p=>this.sel.has(p.email)):r}
  maj(){
    if(!this.root)return;const {esc,money,date}=this.ctx,R=this.root,all=this.c.people(),rows=this.rows(),n=x=>all.filter(x).length;
    const denied=R.querySelector("[data-denied]");denied.hidden=!this.c.denied;if(this.c.denied)denied.innerHTML="<h2>Il manque une étape</h2><p>Publie le nouveau fichier firestore.rules dans Firebase (Firestore › Règles) pour enregistrer les adresses de la page d’accueil et celles que tu ajoutes ici. En attendant, tu vois seulement les comptes.</p>";
    this.etatTelegram();const writable=this.c.audience("all").length;
    R.querySelector("[data-total]").textContent=all.length;R.querySelector("[data-total-label]").textContent=`adresse${all.length>1?"s":""}, dont ${writable} à qui tu peux écrire`;
    R.querySelector("[data-facts]").innerHTML=[["Comptes",n(p=>p.account)],["Page d’accueil",n(p=>p.sources.has("accueil"))],["Ajoutées à la main",n(p=>p.sources.has("manuel"))],["Désinscrits",n(p=>p.unsub)]].map(([l,v])=>`<div class="ad-tuile"><span>${l}</span><strong>${v}</strong></div>`).join("");
    const picked=this.sel.size?this.chosen().length:0;
    R.querySelector('[data-act="copy"]').textContent=`Copier ${picked||rows.filter(p=>this.filter==="unsub"||!p.unsub).length||""}`;
    const shown=rows.slice(0,this.limit),plan={free:"FREE",plus:"PLUS",pro:"PRO"};
    R.querySelector("[data-list]").innerHTML=rows.length?`<table><thead><tr><th class="c"><input type="checkbox" data-pick="*" aria-label="Tout cocher" ${picked&&picked===rows.length?"checked":""}></th><th>Adresse</th><th>Origine</th><th>Formule</th><th class="n">Acheté</th><th>Vu le</th><th></th></tr></thead><tbody>${shown.map(p=>`<tr class="${p.unsub?"st-off":""}"><td class="c"><input type="checkbox" data-pick="${esc(p.email)}" aria-label="Choisir ${esc(p.email)}" ${this.sel.has(p.email)?"checked":""}></td><td><strong>${esc(p.email)}</strong>${p.name?`<span>${esc(p.name)}</span>`:""}</td><td>${[...p.sources].map(s=>SOURCES[s]).join(", ")}</td><td>${p.unsub?"Désinscrit":plan[p.plan]||"—"}</td><td class="n">${p.spent?money(p.spent):"—"}</td><td>${p.last||p.added?date(p.last||p.added):"—"}</td><td class="n"><button class="ad-lien" type="button" data-unsub="${esc(p.email)}" data-on="${p.unsub?0:1}">${p.unsub?"Réinscrire":"Désinscrire"}</button>${p.doc?`<button class="ad-lien" type="button" data-del="${esc(p.email)}">Retirer</button>`:""}</td></tr>`).join("")}</tbody></table>${rows.length>shown.length?`<button class="ad-btn large" type="button" data-act="more">Afficher ${Math.min(60,rows.length-shown.length)} adresses de plus</button>`:""}`:`<p class="ad-vide">${this.c.loaded?"Aucune adresse ici pour l’instant.":"Chargement…"}</p>`;
  }
  async click(e){
    const b=e.target.closest("button");if(!b)return;const {toast,copy,date,money}=this.ctx,a=b.dataset.act;
    try{
      if(a==="add"){const box=this.root.querySelector("[data-ajout]"),list=findEmails(box.value);if(!list.length)return toast("Aucune adresse trouvée");b.disabled=true;const r=await this.c.add(list).finally(()=>b.disabled=false);box.value="";this.countAdd();toast(`${r.added} adresse${r.added>1?"s":""} ajoutée${r.added>1?"s":""}${r.known?`, ${r.known} déjà là`:""}`);return this.maj()}
      if(a==="more"){this.limit+=60;return this.maj()}
      if(a==="copy-all"){const l=this.c.audience("all");if(!l.length)return toast("La liste est vide");await copy(l.map(p=>p.email).join(", "));return toast(`${l.length} adresse${l.length>1?"s copiées":" copiée"}`)}
      if(["copy","csv"].includes(a)){
        const list=this.chosen();if(!list.length)return toast("La liste est vide");const day=new Date().toLocaleDateString("sv");
        if(a==="copy"){await copy(list.map(p=>p.email).join(", "));return toast(`${list.length} adresse${list.length>1?"s copiées":" copiée"}`)}
        // Une cellule qui commence par = + - @ serait lue comme une formule par Excel.
        const cell=v=>{const t=String(v??"");return `"${(/^[=+\-@]/.test(t)?"'"+t:t).replace(/"/g,'""')}"`};
        const head=["E-mail","Nom","Origine","Formule","Fin de formule","Acheté (€)","Livres","Dernière visite","Désinscrit"];
        const body=list.map(p=>[p.email,p.name,[...p.sources].map(s=>SOURCES[s]).join(", "),(p.plan||"").toUpperCase(),p.end?date(p.end):"",p.spent.toFixed(2).replace(".",","),p.books,p.last?date(p.last):"",p.unsub?"oui":"non"]);
        return saveBlob(new Blob(["﻿"+[head,...body].map(r=>r.map(cell).join(";")).join("\r\n")],{type:"text/csv"}),`PROMET-emails-${day}.csv`);
      }
      if(b.dataset.unsub){const on=b.dataset.on==="1";await this.c.setUnsub(b.dataset.unsub,on);toast(on?"Adresse désinscrite":"Adresse réinscrite");return this.maj()}
      if(b.dataset.del){await this.c.remove(b.dataset.del);this.sel.delete(b.dataset.del);toast("Adresse retirée de la liste");return this.maj()}
    }catch(err){console.error(err);toast(String(err?.code||"").includes("permission")?"Refusé : publie d’abord les nouvelles règles Firestore":"Impossible pour le moment")}
  }
}
