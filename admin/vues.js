// Vues : TikTok et YouTube, une fois par semaine. Plusieurs semaines oubliées se remplissent en une seule fois.
import {JOUR,plus,cle,depuis,lundi,jour0,ecart,fr,maj,nb,mot,court,lireNombre,ecartPct,signe,duAu} from "./outils.js";
import {graphe,tableau} from "./graphe.js";
const GARDE="promet.admin.vues";
export class Vues{
  id="vues";nom="Vues";
  constructor(s){this.s=s;this.ctx=s.ctx;this.p="semaines";this.n1=false;this.m="vues";this.ouvert=null;this.tout=false;this.chiffres=false;try{Object.assign(this,JSON.parse(localStorage.getItem(GARDE)||"{}"))}catch{}}
  garder(){try{localStorage.setItem(GARDE,JSON.stringify({p:this.p,n1:this.n1,m:this.m}))}catch{}}
  // Ce qui manque : du lendemain de la dernière saisie au dernier dimanche passé. Jamais plus d'une demande.
  manque(){const L=this.s.donnees.saisies(),dim=plus(lundi(Date.now()),-1),der=L.length?L.reduce((m,s)=>s.au>m?s.au:m,""):"";const du=der?plus(depuis(der),1):plus(dim,-6);return +du<=+dim?{du:cle(du),au:cle(dim)}:null}
  alertes(){return this.manque()?1:0}
  resume(){return this.manque()?"Tes vues à remplir":""}
  monter(root){
    this.root=root;
    root.innerHTML=`<header class="ad-tete"><h1>Vues</h1><div class="ad-reglages"><div class="ad-choix" role="group" aria-label="Période"><button type="button" data-p="semaines">12 semaines</button><button type="button" data-p="annee">Année</button></div><label class="ad-n1"><input type="checkbox" data-n1 ${this.n1?"checked":""}><i aria-hidden="true"></i>N-1</label></div></header>
      <div data-saisie></div>
      <section class="ad-p ad-grand"><div class="ad-grand-t"><div><h2 data-m-nom></h2><strong data-m-val></strong><p data-m-sous></p></div><div class="ad-legende" data-legende></div></div><div class="ad-graphe" data-graphe></div><button class="ad-lien" type="button" data-chiffres></button><div data-tableau></div></section>
      <div class="ad-tuiles quatre" data-tuiles></div><section class="ad-p" data-histo></section>`;
    root.addEventListener("click",e=>this.clic(e));root.addEventListener("submit",e=>{e.preventDefault();this.enregistrer(e.target)});
    root.querySelector("[data-n1]").onchange=e=>{this.n1=e.target.checked;this.garder();this.dessiner()};this.maj();
  }
  maj(){this.saisie();this.dessiner()}
  // ---------- Saisie ----------
  saisie(){
    const box=this.root.querySelector("[data-saisie]");if(box.contains(document.activeElement)&&document.activeElement.tagName==="INPUT")return;
    const L=this.s.donnees.saisies(),corrige=this.ouvert&&L.find(s=>s.id===this.ouvert),m=corrige||this.manque();
    const sig=corrige?corrige.id:m?`${m.du}|${m.au}`:"";if(box.dataset.sig===sig&&sig)return;box.dataset.sig=sig;
    if(!m){box.innerHTML="";return}
    const du=depuis(m.du),au=depuis(m.au),sem=Math.round((ecart(du,au)+1)/7),val=(r,k)=>corrige&&corrige[r][k]?nb(corrige[r][k]):"",champ=(r,k,l)=>`<label class="ad-champ"><span>${l}</span><input name="${r}.${k}" type="text" inputmode="${k==="vues"?"text":"numeric"}" value="${val(r,k)}" placeholder="0" autocomplete="off"></label>`;
    box.innerHTML=`<form class="ad-p ad-saisie"><div class="ad-saisie-t"><h2>${corrige?"Corriger, du ":sem>1?`Tes vues, du `:"Ta semaine du "}${duAu(du,au)}</h2><p>${corrige?"Change ce qui est faux puis enregistre.":sem>1?`${sem} semaines d’un coup : mets le total, il est partagé entre les jours.`:"Deux minutes, une fois par semaine."}</p></div>
      <fieldset><legend>TikTok <a href="https://www.tiktok.com/tiktokstudio/analytics" target="_blank" rel="noopener">Ouvrir mes chiffres</a></legend>${champ("tiktok","vues","Vues")}${champ("tiktok","posts","Vidéos postées")}</fieldset>
      <fieldset><legend>YouTube <a href="https://studio.youtube.com" target="_blank" rel="noopener">Ouvrir mes chiffres</a></legend>${champ("youtube","vues","Vues")}${champ("youtube","posts","Vidéos postées")}</fieldset>
      <fieldset><legend>Pub payée</legend><label class="ad-champ"><span>Dépensé, en euros</span><input name="pub" type="text" inputmode="decimal" value="${corrige?.pub?String(corrige.pub).replace(".",","):""}" placeholder="0" autocomplete="off"></label></fieldset>
      <div class="ad-saisie-b"><button class="ad-btn plein" type="submit">Enregistrer</button>${corrige?'<button class="ad-lien" type="button" data-annule>Annuler</button>':""}<p role="alert" data-erreur></p></div></form>`;
  }
  async enregistrer(f){
    const L=this.s.donnees.saisies(),corrige=this.ouvert&&L.find(s=>s.id===this.ouvert),m=corrige||this.manque();if(!m)return;
    const lu=n=>lireNombre(f.elements[n].value),v={tiktok:{vues:lu("tiktok.vues"),posts:lu("tiktok.posts")},youtube:{vues:lu("youtube.vues"),posts:lu("youtube.posts")},pub:lu("pub")};
    const faux=["tiktok.vues","tiktok.posts","youtube.vues","youtube.posts","pub"].find(n=>lu(n)==null);
    if(faux){f.elements[faux].focus();f.querySelector("[data-erreur]").textContent="Écris un nombre, par exemple 12500 ou 12,5k.";return}
    const b=f.querySelector("[type=submit]");b.disabled=true;document.activeElement?.blur();
    try{
      // Une ancienne saisie par mois est remplacée par une fiche au nouveau format, sur les mêmes jours.
      await this.ctx.saveDoc(`vues-${m.au}`,{type:"vues",du:m.du,au:m.au,...v});
      this.ouvert=null;this.root.querySelector("[data-saisie]").dataset.sig="";this.ctx.toast("C’est noté");this.s.maj();
    }catch(e){console.error(e);b.disabled=false;f.querySelector("[data-erreur]").textContent="Pas enregistré. Vérifie ta connexion puis réessaie."}
  }
  // ---------- Chiffres ----------
  barres(n=0){
    if(this.p==="annee"){const a=new Date().getFullYear()-n;return Array.from({length:12},(_,m)=>{const d=new Date(a,m,1);return {a:d,z:new Date(a,m+1,1),tick:fr(d,{month:"short"}).replace(".",""),nom:maj(fr(d,{month:"long",year:"numeric"}))}})}
    const f=plus(lundi(Date.now()),-364*n);return Array.from({length:12},(_,i)=>{const d=plus(f,-7*(12-i));return {a:d,z:plus(d,7),tick:fr(d,{day:"numeric",month:"short"}).replace(".",""),nom:`Semaine du ${duAu(d,plus(d,6))}`}});
  }
  mesures(){
    const D=this.s.donnees,g=(a,z)=>D.vues(a,z),r=Math.round;
    return [
      {id:"vues",nom:"Vues",fmt:nb,axe:court,series:["TikTok","YouTube"],l:v=>[r(v.tiktok),r(v.youtube)],t:v=>v.tiktok+v.youtube,sous:v=>`${court(v.tiktok)} TikTok, ${court(v.youtube)} YouTube`},
      {id:"posts",nom:"Vidéos postées",fmt:v=>nb(v),axe:nb,series:["TikTok","YouTube"],l:v=>[r(v.postsT),r(v.postsY)],t:v=>v.postsT+v.postsY,sous:v=>`${nb(v.postsT)} TikTok, ${nb(v.postsY)} YouTube`},
      {id:"moyenne",nom:"Vues par vidéo",fmt:nb,axe:court,l:v=>this.moy(v),t:v=>this.moy(v),sous:()=>"En moyenne"},
      {id:"pub",nom:"Pub payée",fmt:v=>this.ctx.money(v),axe:v=>`${nb(v)} €`,l:v=>v.pub,t:v=>v.pub,sous:v=>v.pub&&v.tiktok+v.youtube?`${this.ctx.money(v.pub/(v.tiktok+v.youtube)*1000)} pour 1 000 vues`:"Aucune dépense"}
    ].map(m=>({...m,v:(a,z)=>{const x=g(a,z);return x?m.t(x):null},liste:(a,z)=>{const x=g(a,z);return x?m.l(x):null}}));
  }
  moy(v){const n=v.postsT+v.postsY;return n?v.avecPosts/n:0}
  dessiner(){
    const R=this.root,{esc}=this.ctx,B0=this.barres(),B1=this.n1?this.barres(1):null,M=this.mesures(),m=M.find(x=>x.id===this.m)||M[0],D=this.s.donnees,now=Date.now();
    const de=B0[0].a,a=this.p==="annee"?new Date(Math.min(+B0[11].z,+plus(jour0(now),1))):B0[11].z,q=B1?[B1[0].a,this.p==="annee"?new Date(a.getFullYear()-1,a.getMonth(),a.getDate()):B1[11].z]:null,tot=D.vues(de,a);
    R.querySelectorAll("[data-p]").forEach(b=>b.classList.toggle("on",b.dataset.p===this.p));
    const val=x=>{const v=x.v(de,a);return v==null?"—":esc(x.fmt(v))},sous=x=>{if(!q)return tot?esc(x.sous(tot)):"Pas encore rempli";const v=x.v(de,a)||0,p=x.v(...q);if(p==null)return "Rien de noté l’an dernier";if(!p)return "Zéro l’an dernier";const e=ecartPct(v,p);return `<b class="${e>=0?"hausse":"baisse"}">${e?signe(e):"Pareil"}</b> ${esc(x.fmt(p))} l’an dernier`};
    R.querySelector("[data-m-nom]").textContent=m.nom;R.querySelector("[data-m-val]").innerHTML=val(m);R.querySelector("[data-m-sous]").innerHTML=sous(m);
    R.querySelector("[data-legende]").innerHTML=(m.series||(q?["Cette année"]:[])).map((s,i)=>`<span><i class="s${i}"></i>${s}</span>`).join("")+(q?'<span><i class="an"></i>L’an dernier</span>':"");
    const B=B0.map((b,i)=>({...b,v:m.liste(b.a,b.z)??(m.series?[0,0]:0),futur:+b.a>now,avant:q?m.v(B1[i].a,B1[i].z):undefined})),o={titre:m.nom,fmt:m.fmt,axe:m.axe,series:m.series,avant:q?"L’an dernier":"",vide:"Remplis ta première semaine, le graphique apparaîtra ici."};
    graphe(R.querySelector("[data-graphe]"),B,o);
    const c=R.querySelector("[data-chiffres]");c.textContent=this.chiffres?"Masquer les chiffres":"Voir les chiffres";c.hidden=!tot;R.querySelector("[data-tableau]").innerHTML=this.chiffres?tableau(B,o):"";
    R.querySelector("[data-tuiles]").innerHTML=M.map(x=>`<button type="button" class="ad-tuile${x.id===m.id?" on":""}" data-m="${x.id}" aria-pressed="${x.id===m.id}"><span>${x.nom}</span><strong>${val(x)}</strong><em>${sous(x)}</em></button>`).join("");
    const L=[...D.saisies()].reverse(),H=R.querySelector("[data-histo]");H.hidden=!L.length;
    H.innerHTML=`<h2>Ce que tu as noté</h2><ul class="ad-lignes">${L.slice(0,this.tout?999:5).map(s=>`<li><div><strong>${maj(duAu(depuis(s.du),depuis(s.au)))} ${s.au.slice(0,4)}</strong><span>${s.tiktok.posts+s.youtube.posts?`${mot(s.tiktok.posts+s.youtube.posts,"vidéo")}${s.pub?`, ${this.ctx.money(s.pub)} de pub`:""}`:s.pub?`${this.ctx.money(s.pub)} de pub`:""}</span></div><b>${mot(s.tiktok.vues+s.youtube.vues,"vue")}</b><div class="ad-liens"><button class="ad-lien" type="button" data-corrige="${s.id}">Corriger</button></div></li>`).join("")}</ul>${L.length>5&&!this.tout?`<button class="ad-btn large" type="button" data-tout>Tout voir</button>`:""}`;
  }
  clic(e){
    const b=e.target.closest("button");if(!b)return;const x=b.dataset;
    if(x.p){this.p=x.p;this.garder();return this.dessiner()}
    if(x.m){this.m=x.m;this.garder();return this.dessiner()}
    if("chiffres" in x){this.chiffres=!this.chiffres;return this.dessiner()}
    if("tout" in x){this.tout=true;return this.dessiner()}
    if(x.corrige){this.ouvert=x.corrige;this.saisie();return this.root.querySelector("[data-saisie]").scrollIntoView({behavior:"smooth",block:"center"})}
    if("annule" in x){this.ouvert=null;this.root.querySelector("[data-saisie]").dataset.sig="x";return this.saisie()}
  }
}
