// Tunnel de vente : des vues TikTok, Instagram et YouTube jusqu'au paiement.
// Les vues sont saisies à la main ; visiteurs, app, compte et paiement viennent de visites.js ; les achats viennent des ventes.
import {saveBlob} from "./images.js";
const DAY=86400000;
const RESEAUX=[["tiktok","TikTok"],["instagram","Instagram"],["youtube","YouTube"]];
// cible = taux à viser au départ, en %. Il se change dans le tableau « À viser ».
const ETAPES=[
  {id:"vues",nom:"Vues",unite:["vue","vues"]},
  {id:"visiteurs",nom:"Visitent le site",de:"des vues",unite:["visiteur","visiteurs"],cible:.5,but:"amener les gens sur le site",
    souci:"Les gens regardent tes vidéos mais ne viennent pas sur le site.",
    faire:["Affiche editionspromet.fr à l’écran et dis-le à voix haute à la fin de la vidéo.","Mets le lien en bio sur les trois comptes et rappelle-le en commentaire épinglé.","Donne une raison de venir : un livre gratuit ou le code −10 %."],
    eviter:"Finir une vidéo sans dire où trouver le livre."},
  {id:"app",nom:"Ouvrent l’app",de:"des visiteurs",unite:["personne","personnes"],cible:40,but:"faire ouvrir l’app",
    souci:"Les gens arrivent sur le site et repartent sans ouvrir l’app.",
    faire:["Ouvre ton lien depuis TikTok sur ton téléphone : le bouton vers l’app doit se voir sans défiler.","Envoie directement vers le livre de la vidéo, par exemple app.html#livre-20 pour Le Prince.","Vérifie que la page d’accueil s’affiche vite en 4G."],
    eviter:"Envoyer les gens sur une page qui ne parle pas du livre vu dans la vidéo."},
  {id:"compte",nom:"Se connectent",de:"de ceux qui ouvrent l’app",unite:["personne","personnes"],cible:25,but:"faire créer un compte",
    souci:"Les gens ouvrent l’app mais ne créent pas de compte.",
    faire:["Teste l’inscription depuis le navigateur de TikTok et celui d’Instagram : Google y bloque souvent sa connexion.","Parle du livre gratuit avant de demander un compte.","Rappelle que FREE ne demande pas de carte bancaire."],
    eviter:"Demander un compte avant d’avoir montré un livre."},
  {id:"paiement",nom:"Ouvrent le paiement",de:"de ceux qui ont un compte",unite:["personne","personnes"],cible:15,ecrire:"neverBought",but:"donner envie d’acheter",
    souci:"Les gens ont un compte mais ne cherchent pas à acheter.",
    faire:["Écris à ceux qui n’ont jamais acheté, avec un livre précis et son prix.","Mets le livre de la vidéo dans les promos de la semaine.","Montre ce que PLUS donne en plus, pas seulement son prix."],
    eviter:"Attendre qu’ils trouvent la boutique tout seuls."},
  {id:"achat",nom:"Achètent",de:"de ceux qui ouvrent le paiement",unite:["acheteur","acheteurs"],cible:40,ecrire:"neverBought",but:"faire payer jusqu’au bout",
    souci:"Les gens ouvrent le paiement et s’arrêtent avant de payer.",
    faire:["Refais un achat complet sur téléphone pour trouver ce qui bloque.","Écris-leur avec le code PROMET10.","Vérifie que le prix affiché avant et pendant le paiement est le même."],
    eviter:"Changer les prix tous les jours : on ne sait plus ce qui marche."}
];
const VUES={nom:"Vues",souci:"Ton site fait son travail. Il lui faut plus de monde.",
  faire:["Refais le format de ta vidéo la plus vue du mois, avec un autre livre.","Publie la même vidéo sur les trois réseaux le même jour.","Garde un rythme régulier plutôt que dix vidéos d’un coup."],
  eviter:"Refaire le site alors que les taux sont bons."};
const LARG=[122,100,80,62,47,35,25];
const nb=n=>new Intl.NumberFormat("fr-FR").format(Math.round(n||0));
const court=n=>n>=1e6?`${new Intl.NumberFormat("fr-FR",{maximumFractionDigits:1}).format(n/1e6)} M`:nb(n);
const tx=v=>v==null?"—":`${new Intl.NumberFormat("fr-FR",{maximumFractionDigits:v<1?2:v<10?1:0}).format(v)} %`;
const mot=(n,u)=>`${nb(n)} ${n>1?u[1]:u[0]}`;
const nomMois=k=>{const [y,m]=k.split("-").map(Number);return new Intl.DateTimeFormat("fr-FR",{month:"long",year:"numeric"}).format(new Date(y,m-1,1))};
const finMois=k=>{const [y,m]=k.split("-").map(Number);return new Date(y,m,0)};
const jourMois=j=>{const [y,m,d]=j.split("-").map(Number);return new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long"}).format(new Date(y,m-1,d))};
const cle=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const maj=t=>t.charAt(0).toUpperCase()+t.slice(1);
const propre=n=>{if(n<100)return Math.ceil(n);const p=10**(Math.floor(Math.log10(n))-1);return Math.ceil(n/p)*p};
// Accepte 12500, 12 500, 12,5k, 1,2 M, et +500 pour ajouter au total.
export function lireVues(t,avant=0){
  const s=String(t||"").toLowerCase().replace(/[\s  ]/g,"").replace(/vues?$/,"");if(!s)return 0;
  const m=s.match(/^(\+?)([\d.,]+)(k|m)?$/);if(!m)return null;
  const n=m[3]?parseFloat(m[2].replace(",","."))*(m[3]==="k"?1e3:1e6):Number(m[2].replace(/[.,]/g,""));
  if(!Number.isFinite(n))return null;
  return Math.min(1e11,Math.round(n)+(m[1]?avant:0));
}

export class TunnelTab{
  constructor(studio){this.s=studio;this.ctx=studio.ctx;this.mois="";this.sel="";this.stats=new Map();this.charge=new Map();this.denied=false;this.premier="";this.brouillon={};this.mode="moi"}
  get reglages(){return this.ctx.tunnelDoc("reglages")||{}}
  cibles(){const c=this.reglages.cibles||{};return Object.fromEntries(ETAPES.slice(1).map(e=>[e.id,Number(c[e.id])>0?Number(c[e.id]):e.cible]))}
  courant(){return cle(new Date()).slice(0,7)}
  doc(k=this.mois){return this.ctx.tunnelDoc(k)}
  vues(k=this.mois){return {tiktok:0,instagram:0,youtube:0,...(this.doc(k)?.vues||{}),...(this.brouillon[k]||{})}}

  // ---------- Chiffres ----------
  async charger(k,force=false){
    const f=this.ctx.fb();if(!f?.db||this.doc(k)?.validatedAt)return;
    const vieux=Date.now()-(this.charge.get(k)||0);if(!force&&vieux<60000)return;
    this.charge.set(k,Date.now());
    const col=f.collection(f.db,"siteStats");
    try{
      if(!this.premier){const p=await f.getDocs(f.query(col,f.where("jour",">=","2026-12-01"),f.limit(1)));this.premier=p.docs[0]?.data().jour||""}
      const snap=await f.getDocs(f.query(col,f.where("mois","==",k))),r={visites:0,visiteurs:0,app:0,compte:0,paiement:0,jours:{}};
      snap.docs.forEach(d=>{const x=d.data();["visites","visiteurs","app","compte","paiement"].forEach(c=>r[c]+=Number(x[c])||0);r.jours[x.jour]=(r.jours[x.jour]||0)+(Number(x.visites)||0)});
      this.stats.set(k,r);this.denied=false;
    }catch(err){console.warn("Visites :",err);this.denied=String(err?.code||err).includes("permission")}
  }
  // Tout ce qui décrit un mois. Un mois validé garde les chiffres figés dans son relevé.
  mesure(k=this.mois){
    const d=this.doc(k);if(d?.validatedAt&&d.releve)return d.releve;
    const s=this.stats.get(k)||{visites:0,visiteurs:0,app:0,compte:0,paiement:0,jours:{}},v=this.vues(k);
    const [y,m]=k.split("-").map(Number),debut=this.premier&&this.premier.slice(0,7)===k?this.premier:`${k}-01`;
    const [,,j]=debut.split("-").map(Number),a=+new Date(y,m-1,j),z=+new Date(y,m,1)-1,dans=t=>t>=a&&t<=z;
    const ventes=this.ctx.payments().filter(p=>this.ctx.validated(p)&&!this.ctx.isFounderDoc(p)&&dans(this.ctx.payDate(p)));
    const ca=ventes.reduce((t,p)=>t+(Number(p.amountCents)||Math.round(this.ctx.parseMoney(p.amount)*100)||0),0)/100;
    const nouveaux=this.ctx.users().filter(u=>!this.ctx.isFounderDoc(u)&&dans(this.ctx.ms(u.createdAt))).length;
    return {n:{vues:v.tiktok+v.instagram+v.youtube,visiteurs:s.visiteurs,app:s.app,compte:s.compte,paiement:s.paiement,achat:new Set(ventes.map(p=>p.uid||p.email)).size},
      vues:{tiktok:v.tiktok,instagram:v.instagram,youtube:v.youtube},visites:s.visites,nouveaux,ventes:ventes.length,ca,debut,fin:cle(finMois(k)),jours:s.jours,cibles:this.cibles()};
  }
  // Un taux n'est jugé que si l'étape d'avant est assez grande : il faut au moins 10 passages attendus au taux visé.
  taux(m){
    const c=m.cibles||this.cibles();
    return Object.fromEntries(ETAPES.slice(1).map((e,i)=>{
      const avant=m.n[ETAPES[i].id],n=m.n[e.id],v=avant?Math.min(100,n/avant*100):null,faut=Math.ceil(10/(c[e.id]/100)),sur=avant>=faut,r=v==null?0:v/c[e.id];
      const etat=!sur?"tot":r>=1?"bon":r>=.85?"presque":r>=.5?"moyen":"bas";
      return [e.id,{v,cible:c[e.id],faut,avant,sur,r,etat,mot:{tot:"Trop tôt pour juger",bon:"Bon",presque:"Presque bon",moyen:"Peut mieux faire",bas:"Trop bas"}[etat]}];
    }));
  }
  // La priorité : le taux le plus loin de son objectif. Si tout est bon, ou trop petit pour juger, il faut des vues.
  priorite(m,t=this.taux(m)){const l=ETAPES.slice(1).filter(e=>t[e.id].sur&&t[e.id].r<.85).sort((a,b)=>t[a.id].r-t[b.id].r);return l[0]?.id||"vues"}

  // ---------- Page ----------
  mount(root){
    this.root=root;const att=this.ctx.tunnelPending();this.mois=att[0]||this.courant();this.sel="";
    root.innerHTML=`<div class="st tu">
      <div class="st-bar"><div class="tu-mois"><button class="st-btn" type="button" data-pas="-1" aria-label="Mois précédent">←</button><strong data-nom></strong><button class="st-btn" type="button" data-pas="1" aria-label="Mois suivant">→</button></div><div class="st-row end" data-export></div></div>
      <div class="st-alert" data-denied hidden><strong>Il manque une étape.</strong> Les visites ne sont pas encore comptées : publie le nouveau fichier firestore.rules dans Firebase (Firestore › Règles). Tu peux déjà remplir tes vues.</div>
      <section class="st-alert tu-valide" data-valide hidden></section>
      <section class="st-hero tu-tunnel">
        <div class="tu-vues"><div class="tu-vues-t"><strong data-total></strong><span data-total-mot></span></div>
          <div class="tu-champs">${RESEAUX.map(([k,l])=>`<label><span>${l}</span><input type="text" inputmode="text" autocomplete="off" data-vue="${k}" placeholder="0" aria-label="Vues ${l} du mois"></label>`).join("")}</div>
          <p data-aide></p></div>
        <div data-couches></div>
      </section>
      <section class="tu-conseil" data-conseil aria-live="polite"></section>
      <section class="st-block"><div class="st-head"><h3>Les chiffres à faire</h3><div class="st-seg small" role="group" aria-label="Taux utilisés"><button type="button" data-mode="moi">Avec mes taux</button><button type="button" data-mode="viser">Avec les taux à viser</button></div></div>
        <div class="tu-but"><label>Je veux <input class="st-input" type="number" min="1" max="100000" step="1" inputmode="numeric" data-but aria-label="Acheteurs voulus par mois"> acheteurs par mois</label><p data-but-mot></p></div>
        <div class="st-table" data-plan></div></section>
      <section class="st-block"><div class="st-head"><h3>Visites jour par jour</h3><span class="st-mute" data-jours-mot></span></div><div class="st-chart" data-jours></div></section>
      <section class="st-block" data-histo-bloc hidden><div class="st-head"><h3>Mois après mois</h3></div><div class="st-table" data-histo></div></section>
    </div>`;
    const R=root.firstElementChild;
    R.addEventListener("click",e=>this.click(e));
    R.querySelectorAll("[data-vue]").forEach(i=>{
      i.oninput=()=>{if(i.value.trim().startsWith("+"))return;const v=lireVues(i.value);i.classList.toggle("faux",v==null);if(v!=null)this.noter(i.dataset.vue,v)};
      i.onchange=()=>{const v=lireVues(i.value,this.vues()[i.dataset.vue]);if(v==null){this.ctx.toast("Écris un nombre, par exemple 12500 ou 12,5k");i.classList.remove("faux")}else this.noter(i.dataset.vue,v,true);i.value=this.champ(this.vues()[i.dataset.vue])};
      i.onfocus=()=>i.select();i.onkeydown=e=>{if(e.key==="Enter")i.blur()};
    });
    const but=R.querySelector("[data-but]");but.value=this.reglages.but||10;but.oninput=()=>this.dessinerPlan(this.mesure());but.onchange=()=>{but.value=this.but();this.regler({but:this.but()})};
    R.addEventListener("change",e=>{const c=e.target.closest("[data-cible]");if(!c)return;const v=Number(String(c.value).replace(",","."));if(!(v>0&&v<=100)){this.ctx.toast("Écris un pourcentage entre 0 et 100");c.value=String(this.cibles()[c.dataset.cible]).replace(".",",");return}this.regler({cibles:{...this.cibles(),[c.dataset.cible]:v}}).then(()=>this.update())});
    this.remplir();this.update();this.ouvrir(true);
  }
  async ouvrir(force){
    const k=this.mois,i=this.ctx.tunnelMonths().indexOf(k),avant=this.ctx.tunnelMonths()[i-1];
    await this.charger(k,force);if(avant)await this.charger(avant);
    if(this.root?.isConnected)this.dessiner();
  }
  champ(v){return v?nb(v):""}
  remplir(){const v=this.vues();this.root.querySelectorAll("[data-vue]").forEach(i=>{if(document.activeElement!==i)i.value=this.champ(v[i.dataset.vue])})}
  update(){if(!this.root)return;this.remplir();this.dessiner();if(Date.now()-(this.charge.get(this.mois)||0)>60000)this.ouvrir()}

  // ---------- Saisie et validation ----------
  noter(reseau,v,vite=false){
    const k=this.mois;if(this.doc(k)?.validatedAt)return;
    // En quittant un champ, on attend un instant avant de redessiner : sinon le clic en cours sur une couche se perd.
    if(this.vues(k)[reseau]!==v){this.brouillon[k]={...(this.brouillon[k]||{}),[reseau]:v};vite?setTimeout(()=>this.dessiner(),200):this.dessiner()}
    if(!this.brouillon[k])return;
    clearTimeout(this.tempo);this.etat("Enregistrement…");this.tempo=setTimeout(()=>this.enregistrer(k),vite?0:700);
  }
  async enregistrer(k){
    const b=this.brouillon[k];if(!b)return true;
    try{await this.ctx.saveTunnelDoc(`tunnel-${k}`,{type:"tunnel",mois:k,vues:this.vues(k),validatedAt:null});
      if(this.brouillon[k]===b)delete this.brouillon[k];this.etat("Enregistré");return true}
    catch(err){console.error(err);this.etat("Pas enregistré. Vérifie ta connexion puis réessaie.");return false}
  }
  etat(t){const a=this.root?.querySelector("[data-aide]");if(a)a.textContent=t}
  aide(){const m=this.mesure(),d=this.doc();
    if(d?.validatedAt)return `Vues confirmées le ${this.ctx.date(d.validatedAt)}`;
    const part=m.debut.slice(8)!=="01"?`Compte tes vues depuis le ${jourMois(m.debut)}, premier jour où les visites sont comptées. `:"";
    return `${part}Écris le total du mois, ou +500 pour ajouter.`}
  async valider(k){
    clearTimeout(this.tempo);await this.charger(k,true);
    if(this.denied){this.ctx.toast("Impossible de lire les visites : publie d’abord les règles Firestore");return}
    if(!this.stats.has(k)){this.ctx.toast("Les visites n’ont pas pu être lues. Réessaie.");return}
    const releve=this.mesure(k);
    try{await this.ctx.saveTunnelDoc(`tunnel-${k}`,{type:"tunnel",mois:k,vues:releve.vues,validatedAt:Date.now(),releve});delete this.brouillon[k];this.ctx.toast(`${maj(nomMois(k))} est confirmé, le relevé est prêt`)}
    catch(err){console.error(err);this.ctx.toast("Pas enregistré. Vérifie ta connexion puis réessaie.")}
    this.remplir();this.dessiner();
  }
  async rouvrir(k){try{await this.ctx.saveTunnelDoc(`tunnel-${k}`,{validatedAt:null,releve:null});this.charge.delete(k);await this.charger(k,true)}catch(err){console.error(err);this.ctx.toast("Impossible pour le moment")}this.remplir();this.dessiner()}
  async regler(x){try{await this.ctx.saveTunnelDoc("tunnel-reglages",{...this.reglages,...x})}catch(err){console.error(err);this.ctx.toast("Pas enregistré. Vérifie ta connexion puis réessaie.")}}

  // ---------- Dessin ----------
  dessiner(){
    const R=this.root;if(!R?.firstElementChild?.classList.contains("tu"))return;
    const {esc}=this.ctx,k=this.mois,mois=this.ctx.tunnelMonths(),i=mois.indexOf(k),d=this.doc(),ok=!!d?.validatedAt,fini=k<this.courant(),m=this.mesure(),t=this.taux(m),prio=this.priorite(m,t),vide=!m.n.vues&&!m.n.visiteurs,sel=this.sel||prio;
    R.querySelector("[data-nom]").textContent=nomMois(k);
    R.querySelector('[data-pas="-1"]').disabled=i<=0;R.querySelector('[data-pas="1"]').disabled=i>=mois.length-1;
    R.querySelector("[data-denied]").hidden=!this.denied;
    R.querySelector("[data-export]").innerHTML=ok?`<button class="st-btn" type="button" data-act="rouvrir">Corriger les vues</button><button class="st-btn" type="button" data-act="csv">Exporter en CSV</button><button class="st-btn st-main" type="button" data-act="pdf">Relevé PDF</button>`:fini?"":`<span class="st-mute">Relevé disponible après confirmation des vues, à partir du 1er ${esc(new Intl.DateTimeFormat("fr-FR",{month:"long"}).format(new Date(+finMois(k)+DAY*1.5)))}</span>`;
    const va=R.querySelector("[data-valide]");va.hidden=ok||!fini;
    if(!va.hidden)va.innerHTML=`<div><strong>${esc(maj(nomMois(k)))} est terminé. Ce sont bien tes vues du mois ?</strong><dl>${RESEAUX.map(([r,l])=>`<div><dt>${l}</dt><dd>${nb(m.vues[r])}</dd></div>`).join("")}</dl></div><div class="st-row"><button class="st-btn" type="button" data-act="corriger">Modifier</button><button class="st-btn st-main" type="button" data-act="valider">Oui, je confirme</button></div>`;
    R.querySelectorAll("[data-vue]").forEach(x=>x.readOnly=ok);
    R.querySelector("[data-total]").textContent=court(m.n.vues);R.querySelector("[data-total-mot]").textContent=`${m.n.vues>1?"vues":"vue"} en ${nomMois(k).split(" ")[0]}`;
    if(!this.brouillon[k])this.etat(this.aide());
    const avant=mois[i-1],mp=avant&&(this.stats.has(avant)||this.doc(avant)?.validatedAt)?this.mesure(avant):null,tp=mp&&this.taux(mp);
    const detail={visiteurs:`${mot(m.visites,["visite","visites"])} en tout`,compte:mot(m.nouveaux,["nouveau compte","nouveaux comptes"]),achat:m.ventes?`${mot(m.ventes,["vente","ventes"])}, ${this.ctx.money(m.ca)}`:""};
    R.querySelector("[data-couches]").innerHTML=ETAPES.slice(1).map((e,x)=>{
      const q=t[e.id],w=LARG[x+1],b=LARG[x+2],c=(100-b/w*100)/2,pv=tp?.[e.id],delta=pv&&pv.v!=null&&q.v!=null&&pv.avant?`${tx(pv.v)} en ${new Intl.DateTimeFormat("fr-FR",{month:"short"}).format(new Date(+finMois(avant)))}`:"";
      return `<button type="button" class="tu-couche${sel===e.id?" on":""}${prio===e.id?" prio":""}" data-sel="${e.id}" aria-pressed="${sel===e.id}">
        <span class="tu-nom"><strong>${e.nom}</strong>${detail[e.id]?`<small>${esc(detail[e.id])}</small>`:""}</span>
        <span class="tu-forme"><i style="width:${w}%;clip-path:polygon(0 0,100% 0,${100-c}% 100%,${c}% 100%)"></i><b>${court(m.n[e.id])}</b></span>
        <span class="tu-taux"><strong>${tx(q.v)}</strong>${delta?`<small class="tu-avant">${esc(delta)}</small>`:""}<small>${e.de}</small><em class="e-${q.etat}">${prio===e.id?"Point faible":q.mot}</em></span></button>`}).join("");
    this.dessinerConseil(m,t,prio,sel,vide);this.dessinerPlan(m,t);this.dessinerJours(m);this.dessinerHisto();
  }
  dessinerConseil(m,t,prio,sel,vide){
    const B=this.root.querySelector("[data-conseil]"),{money}=this.ctx;
    if(vide){B.innerHTML=`<h3>Commence par tes vues</h3><p>Remplis TikTok, Instagram et YouTube en haut de l’entonnoir. Le reste se calcule tout seul.</p>`;return}
    let e,phrase="",titre;
    if(sel==="vues"){
      e=VUES;const tot=ETAPES.slice(1).find(x=>!t[x.id].sur);titre=prio==="vues"?"Priorité : faire plus de vues":"Les vues";
      if(tot){const i=ETAPES.indexOf(tot),a=ETAPES[i-1];e={...VUES,souci:tot.id==="visiteurs"?"Il n’y a pas encore assez de vues pour juger le site.":`Rien ne bloque jusqu’ici. Il faut plus de monde pour juger l’étape « ${tot.nom} ».`};
        phrase=`Il faut au moins ${mot(t[tot.id].faut,a.unite)} pour que ce taux veuille dire quelque chose. Tu en as ${nb(t[tot.id].avant)}.`}
      else phrase=`Le double de vues te donnerait environ ${mot(m.n.achat*2,["acheteur","acheteurs"])}.`;
    }else{
      e=ETAPES.find(x=>x.id===sel);const q=t[sel];titre=prio===sel?`Priorité : ${e.but}`:maj(e.but);
      if(!q.sur)phrase=`Trop tôt pour juger : il faut environ ${mot(q.faut,ETAPES[ETAPES.indexOf(e)-1].unite)} à l’étape d’avant, tu en as ${nb(q.avant)}.`;
      else if(q.r>=1)phrase=`Tu es à ${tx(q.v)} pour un objectif de ${tx(q.cible)}. N’y touche pas, améliore autre chose.`;
      else{const plus=m.n.achat&&q.v?m.n.achat*q.cible/q.v:0;phrase=`Tu es à ${tx(q.v)}, vise ${tx(q.cible)}.${plus?` À ce taux, avec les mêmes vues, tu aurais environ ${mot(plus,["acheteur","acheteurs"])} au lieu de ${nb(m.n.achat)}${m.ca?`, soit ${money(m.ca/m.n.achat*Math.round(plus))} au lieu de ${money(m.ca)}`:""}.`:""}`}
    }
    const bon=sel!=="vues"&&t[sel].sur&&t[sel].r>=1,attend=sel!=="vues"&&!t[sel].sur;
    B.innerHTML=`<div><h3>${titre}</h3>${bon||attend?"":`<p class="tu-souci">${e.souci}</p>`}<p>${phrase}</p>${!bon&&!attend&&e.ecrire?`<button class="st-btn st-main" type="button" data-act="ecrire" data-aud="${e.ecrire}">Écrire à ceux qui n’ont jamais acheté</button>`:""}</div>
      <div><h4>À faire</h4><ul>${e.faire.map(x=>`<li>${x}</li>`).join("")}</ul><h4>À ne pas faire</h4><ul class="non"><li>${e.eviter}</li></ul></div>`;
  }
  but(){return Math.max(1,Math.min(100000,Math.round(Number(this.root.querySelector("[data-but]").value)||10)))}
  dessinerPlan(m,t=this.taux(m)){
    const R=this.root,G=this.but(),c=m.cibles||this.cibles(),ok=!!this.doc()?.validatedAt,jours=finMois(this.mois).getDate();
    R.querySelectorAll("[data-mode]").forEach(b=>b.classList.toggle("on",b.dataset.mode===this.mode));
    // Avec mes taux : un taux encore trop fragile est remplacé par le taux à viser.
    const r=id=>this.mode==="moi"&&t[id].sur?t[id].v:c[id],need={achat:G};let nul="";
    for(let i=ETAPES.length-1;i>0;i--){const id=ETAPES[i].id,v=r(id);if(!v)nul=nul||ETAPES[i].nom;need[ETAPES[i-1].id]=v&&need[id]!=null?need[id]/(v/100):null}
    const remplace=this.mode==="moi"&&ETAPES.slice(1).some(e=>!t[e.id].sur),ca=m.n.achat&&m.ca?m.ca/m.n.achat*G:0;
    R.querySelector("[data-but-mot]").innerHTML=need.vues==null?`Avec 0 % à l’étape « ${nul} », aucune quantité de vues ne suffit. Corrige d’abord cette étape.`:`Il te faut environ <strong>${mot(propre(need.vues),["vue","vues"])} par mois</strong>, soit ${nb(propre(need.vues/jours))} par jour.${ca?` Cela ferait environ ${this.ctx.money(ca)}.`:""}${remplace?" Les taux encore trop fragiles sont remplacés par les taux à viser.":""}`;
    R.querySelector("[data-plan]").innerHTML=`<table><thead><tr><th>Étape</th><th class="n">Ce mois</th><th class="n">Il faut</th><th class="n">Il manque</th><th class="n">Ton taux</th><th class="n">À viser</th><th class="n">Trop bas sous</th><th>Verdict</th></tr></thead><tbody>${ETAPES.map(e=>{const n=m.n[e.id],f=need[e.id]==null?null:e.id==="achat"?G:propre(need[e.id]),q=t[e.id];
      return `<tr><td><strong>${e.nom}</strong></td><td class="n">${nb(n)}</td><td class="n"><strong>${f==null?"—":nb(f)}</strong></td><td class="n">${f==null?"—":n>=f?"Atteint":nb(f-n)}</td>${q?`<td class="n">${tx(q.v)}</td><td class="n">${ok?tx(q.cible):`<input class="st-input tu-cible" type="text" inputmode="decimal" value="${String(q.cible).replace(".",",")}" data-cible="${e.id}" aria-label="Taux à viser, ${e.nom}, en pourcentage"> %`}</td><td class="n">${tx(q.cible/2)}</td><td><em class="tu-v e-${q.etat}">${q.mot}</em></td>`:`<td class="n"></td><td class="n"></td><td class="n"></td><td></td>`}</tr>`}).join("")}</tbody></table>`;
  }
  dessinerJours(m){
    const box=this.root.querySelector("[data-jours]"),{esc}=this.ctx,n=finMois(this.mois).getDate(),auj=cle(new Date());
    const B=Array.from({length:n},(_,i)=>{const j=`${this.mois}-${String(i+1).padStart(2,"0")}`;return {j,v:m.jours?.[j]||0,off:j>auj||j<m.debut}}),max=Math.max(...B.map(b=>b.v)),best=B.reduce((a,b)=>b.v>a.v?b:a);
    this.root.querySelector("[data-jours-mot]").textContent=max?`Le meilleur jour : ${jourMois(best.j)}, ${mot(best.v,["visite","visites"])}`:"";
    if(!max){box.innerHTML=`<p class="st-empty">Aucune visite comptée ce mois-ci pour l’instant.</p>`;return}
    const step=Math.max(1,[1,2,2.5,5,10].map(x=>x*10**Math.floor(Math.log10(max/3||1))).find(x=>max/x<=4&&(x>=1&&x%1===0||x>=10))||Math.ceil(max/4)),top=Math.ceil(max/step)*step,W=Math.max(300,box.clientWidth||960),H=W<560?190:230,L=54,T=14,F=26,ph=H-T-F,bw=(W-L-4)/n,gap=Math.min(bw*.28,10),y=v=>T+ph*(1-v/top);let g="";
    for(let v=0;v<=top;v+=step)g+=`<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="${v?"grid":"axis"}"/><text x="${L-10}" y="${y(v)+4}" text-anchor="end">${nb(v)}</text>`;
    box.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Visites du site, jour par jour">${g}${B.map((b,i)=>{const h=b.v?Math.max(2,ph*b.v/top):0,X=L+i*bw,q=i+1;return `<g data-i="${i}" ${b.off?"":`tabindex="0" aria-label="${esc(jourMois(b.j))} : ${b.v}"`}><rect class="hit" x="${X}" y="${T}" width="${bw}" height="${ph}"/><rect class="bar" x="${X+gap/2}" y="${T+ph-h}" width="${Math.max(2,bw-gap)}" height="${h}"/>${q===1||q%5===0?`<text x="${X+bw/2}" y="${H-6}" text-anchor="middle">${q}</text>`:""}</g>`}).join("")}</svg><div class="st-tip" hidden></div>`;
    const tip=box.querySelector(".st-tip"),show=i=>{const b=B[i];if(!b||b.off){tip.hidden=true;return}tip.hidden=false;tip.innerHTML=`<strong>${mot(b.v,["visite","visites"])}</strong>${esc(jourMois(b.j))}`;const w=tip.offsetWidth;tip.style.left=`${Math.max(0,Math.min(W-w,L+(i+.5)*bw-w/2))}px`;tip.style.top=`${Math.max(0,y(b.v)-tip.offsetHeight-8)}px`};
    box.onpointermove=e=>{const i=Math.floor((e.clientX-box.getBoundingClientRect().left-L)/bw);i>=0?show(i):tip.hidden=true};box.onpointerleave=()=>tip.hidden=true;box.onfocusin=e=>{const g=e.target.closest("[data-i]");if(g)show(+g.dataset.i)};box.onfocusout=()=>tip.hidden=true;
  }
  dessinerHisto(){
    const l=this.ctx.tunnelMonths().filter(k=>this.doc(k)?.validatedAt||this.stats.has(k)).reverse(),b=this.root.querySelector("[data-histo-bloc]");b.hidden=l.length<2;if(b.hidden)return;
    b.querySelector("[data-histo]").innerHTML=`<table><thead><tr><th>Mois</th>${ETAPES.map(e=>`<th class="n">${e.nom}</th>`).join("")}<th class="n">Encaissé</th><th></th></tr></thead><tbody>${l.map(k=>{const m=this.mesure(k),t=this.taux(m),ok=this.doc(k)?.validatedAt;return `<tr><td><button class="st-link" type="button" data-aller="${k}">${nomMois(k)}</button></td>${ETAPES.map(e=>`<td class="n"><strong>${nb(m.n[e.id])}</strong>${t[e.id]?`<span>${tx(t[e.id].v)}</span>`:""}</td>`).join("")}<td class="n">${this.ctx.money(m.ca)}</td><td class="n">${ok?`<button class="st-link" type="button" data-pdf="${k}">Relevé PDF</button>`:k<this.courant()?"À confirmer":"En cours"}</td></tr>`}).join("")}</tbody></table>`;
  }
  async aller(k){
    if(!this.ctx.tunnelMonths().includes(k))return;
    if(this.brouillon[this.mois]){clearTimeout(this.tempo);await this.enregistrer(this.mois)}
    this.mois=k;this.sel="";document.activeElement?.blur?.();this.remplir();this.dessiner();this.ouvrir();
  }
  click(e){
    const b=e.target.closest("button");if(!b)return;const x=b.dataset,k=this.mois;
    if(x.pas){const l=this.ctx.tunnelMonths();return this.aller(l[l.indexOf(k)+Number(x.pas)])}
    if(x.aller){this.aller(x.aller);return this.root.querySelector(".tu").scrollIntoView({block:"start"})}
    if(x.pdf)return this.pdf(x.pdf);
    if(x.sel){const prio=this.priorite(this.mesure()),on=this.sel||prio;this.sel=on===x.sel?"vues":x.sel;this.dessiner();return this.root.querySelector(`[data-sel="${x.sel}"]`)?.focus({preventScroll:true})}
    if(x.mode){this.mode=x.mode;return this.dessinerPlan(this.mesure())}
    if(x.act==="ecrire")return this.s.writeTo({audience:x.aud});
    if(x.act==="corriger")return this.root.querySelector("[data-vue]").focus();
    if(x.act==="valider"){b.disabled=true;return void this.valider(k).finally(()=>b.disabled=false)}
    if(x.act==="rouvrir")return void this.rouvrir(k);
    if(x.act==="pdf")return this.pdf(k);
    if(x.act==="csv")return this.csv(k);
  }

  // ---------- Relevés ----------
  csv(k){
    const m=this.mesure(k),t=this.taux(m),n=v=>v==null?"":String(Math.round(v*1000)/1000).replace(".",","),l=[["Étape","Nombre","Taux (%)","À viser (%)","Verdict"],...RESEAUX.map(([r,nom])=>[`Vues ${nom}`,m.vues[r],"","",""]),...ETAPES.map(e=>[e.id==="vues"?"Vues, total":e.nom,m.n[e.id],n(t[e.id]?.v),n(t[e.id]?.cible),t[e.id]?.mot||""]),["Visites, total",m.visites,"","",""],["Nouveaux comptes",m.nouveaux,"","",""],["Ventes",m.ventes,"","",""],["Encaissé (€)",m.ca.toFixed(2).replace(".",","),"","",""]];
    saveBlob(new Blob(["﻿"+l.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(";")).join("\r\n")],{type:"text/csv"}),`PROMET-tunnel-${k}.csv`);
  }
  pdf(k){const d=this.doc(k);if(!d?.validatedAt)return this.ctx.toast("Confirme d’abord les vues de ce mois");saveBlob(this.fabriquerPdf(k),`AERIX-PROMET-tunnel-${k}.pdf`)}
  fabriquerPdf(k){
    const m=this.mesure(k),t=this.taux(m),prio=this.priorite(m,t),B=this.ctx.business,d=this.doc(k),c=[],mes=document.createElement("canvas").getContext("2d");
    const net=s=>String(s??"").replace(/[   ]/g," ").replace(/[’‘]/g,"'").replace(/[“”«»]/g,'"').replace(/[–—−]/g,"-").replace(/œ/g,"oe").replace(/€/g,"\x80").replace(/[^\x20-\x7e\x80\xa0-\xff]/g," "),ech=s=>s.replace(/[\\()]/g,"\\$&");
    const T=(s,x,y,z=9,g=false,col=0,al="g")=>{s=net(s);if(al!=="g"){mes.font=`${g?"bold ":""}${z}px Helvetica,Arial`;const w=mes.measureText(s.replace(/\x80/g,"€")).width;x-=al==="c"?w/2:w}c.push(`${col} g BT /${g?"F2":"F1"} ${z} Tf ${x.toFixed(2)} ${y} Td (${ech(s)}) Tj ET`)};
    const P=(pts,g)=>c.push(`${g} g ${pts.map((p,i)=>`${p[0].toFixed(2)} ${p[1].toFixed(2)} ${i?"l":"m"}`).join(" ")} h f`),R=(x,y,w,h,g)=>c.push(`${g} g ${x} ${y} ${w} ${h} re f`);
    R(0,742,595,100,.035);T("PROMET",42,802,20,true,1);T("AERIX",42,780,8,true,.72);T("RELEVÉ DU TUNNEL DE VENTE",553,802,10,true,1,"d");T(maj(nomMois(k)),553,784,9,false,.78,"d");
    T(`${B.name} - Entrepreneur individuel`,42,715,10,true);T(`SIREN ${B.siren} | SIRET ${B.siret}`,42,700,7,false,.35);
    T(`Du ${this.ctx.date(+new Date(m.debut+"T12:00"))} au ${this.ctx.date(+new Date(m.fin+"T12:00"))}`,553,715,9,true,0,"d");T(`Vues confirmées le ${this.ctx.date(d.validatedAt)}`,553,700,7,false,.35,"d");
    [...RESEAUX.map(([r,l])=>[l,nb(m.vues[r])]),["Encaissé",this.ctx.money(m.ca)]].forEach(([l,v],i)=>{const x=42+i*128.5;R(x,630,125.5,48,.955);T(l,x+11,661,8,false,.35);T(v,x+11,640,15,true)});
    let y=602;const CX=297.5,W=250,H=44;
    ETAPES.forEach((e,i)=>{const a=W*LARG[i]/100/1,b=W*LARG[i+1]/100,h=H,q=t[e.id];P([[CX-a/2,y],[CX+a/2,y],[CX+b/2,y-h],[CX-b/2,y-h]],.06+i*.07);
      T(nb(m.n[e.id]),CX,y-h/2-5,i>3?12:15,true,1,"c");T(e.nom,42,y-h/2-1,10,true);if(i){T(`${tx(q.v)} ${e.de}`,553,y-h/2+2,9,true,0,"d");T(prio===e.id?"Point faible du mois":q.mot,553,y-h/2-10,8,false,.35,"d")}y-=h+3});
    y-=26;T("Étape",42,y,8,true,.35);[["Nombre",250],["Taux",335],["À viser",420]].forEach(([l,x])=>T(l,x,y,8,true,.35,"d"));T("Verdict",440,y,8,true,.35);y-=6;R(42,y,511,.7,.6);
    ETAPES.forEach(e=>{y-=15;const q=t[e.id];T(e.nom,42,y,9);T(nb(m.n[e.id]),250,y,9,true,0,"d");if(q){T(tx(q.v),335,y,9,false,0,"d");T(tx(q.cible),420,y,9,false,0,"d");T(q.mot,440,y,9)}y-=6;R(42,y,511,.4,.86)});
    y-=24;T(`${mot(m.visites,["visite","visites"])}, ${mot(m.nouveaux,["nouveau compte","nouveaux comptes"])}, ${mot(m.ventes,["vente","ventes"])} pour ${this.ctx.money(m.ca)}.`,42,y,9);
    const p=ETAPES.find(e=>e.id===prio);T(prio==="vues"?"Priorité du mois suivant : faire plus de vues.":`Priorité du mois suivant : ${p.but} (${tx(t[prio].v)}, à viser ${tx(t[prio].cible)}).`,42,y-15,9,true);
    R(42,50,511,.6,.78);T("Vues déclarées à la main. Visiteurs, app, connexions et paiements ouverts : une personne compte une fois par mois. Achats : ventes encaissées dans l'app.",42,36,6.5,false,.4);T("Document interne AERIX / PROMET.",42,26,6.5,false,.4);
    const flux=c.join("\n"),o=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [6 0 R] /Count 1 >>",...["Helvetica","Helvetica-Bold"].map(f=>`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`),`<< /Length ${flux.length} >>\nstream\n${flux}\nendstream`,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents 5 0 R >>"];
    let s="%PDF-1.4\n";const pos=[];o.forEach((x,i)=>{pos.push(s.length);s+=`${i+1} 0 obj\n${x}\nendobj\n`});const xr=s.length;s+=`xref\n0 ${o.length+1}\n0000000000 65535 f \n${pos.map(q=>`${String(q).padStart(10,"0")} 00000 n \n`).join("")}trailer\n<< /Size ${o.length+1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
    return new Blob([Uint8Array.from(s,ch=>ch.charCodeAt(0)&255)],{type:"application/pdf"});
  }
}
