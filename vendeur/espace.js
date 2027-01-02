// Espace vendeur : connexion, dossier, guide, tableau de bord. Base : vendeurs/{uid}, promoCodes (champ vendeur), ventesVendeurs.
import {graphe} from "../admin/graphe.js?v=8";
import {guide} from "./guide.js?v=2";
// Rien ne s'affiche avant le choix de la langue (vendeur/langues.js). Les messages Telegram restent en français.
const LG=window.PROMET_LANGUE;await LG.pret;const {T,euro}=LG;
const V=window.PROMET_VENDEURS,SAISONS=window.PROMET_SAISONS,TG=window.PROMET_TELEGRAM,VERSION="12.18.0";
const CONFIG={apiKey:"AIzaSyAKXxCP21rCYlYASjREf9_XmNkeRUrht4o",authDomain:"editions-promet.firebaseapp.com",projectId:"editions-promet",storageBucket:"editions-promet.firebasestorage.app",messagingSenderId:"176535243530",appId:"1:176535243530:web:5d95c9ac243cc5e11608f3"};
const KIT="https://github.com/booprojetpro-cmd/mk6/releases/download/kit-vendeurs/";
const main=document.querySelector("main"),sortir=document.querySelector(".sortir");
const esc=t=>String(t??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const jour=(t,o={day:"numeric",month:"long"})=>new Intl.DateTimeFormat(LG.format,o).format(t);
const ventesDit=n=>T((LG.code==="fr"?n>=2:n!==1)?"{0} ventes":"{0} vente",new Intl.NumberFormat(LG.format).format(n));
const pause=ms=>new Promise(r=>setTimeout(r,ms)),JOUR=86400000;
let A,F,auth,db,user=null,fiche=null,codes=[],ventes=[],pret={codes:false,ventes:false},onglet="accueil",periode=30,arrets=[],vueEnCours="";

const vue=(nom,html)=>{vueEnCours=nom;main.dataset.vue=nom;main.innerHTML=html;scrollTo(0,0)};
const $=s=>main.querySelector(s),$$=s=>[...main.querySelectorAll(s)];
let minuteur;function dire(t,argent){const d=document.querySelector(".dire");d.textContent=t;d.classList.toggle("argent",!!argent);d.classList.add("vu");clearTimeout(minuteur);minuteur=setTimeout(()=>d.classList.remove("vu"),argent?5200:2600)}
async function copier(t,mots){try{await navigator.clipboard.writeText(t)}catch{const x=document.createElement("textarea");x.value=t;document.body.append(x);x.select();document.execCommand("copy");x.remove()}dire(mots)}
const telegram=l=>fetch(`https://api.telegram.org/bot${TG.token}/sendMessage`,{method:"POST",body:new URLSearchParams({chat_id:TG.chat,text:l.filter(Boolean).join("\n")})}).catch(()=>{});
const ref=(...x)=>F.doc(db,...x);
const refuse=e=>String(e?.code||"").includes("permission-denied");

// ---------- Démarrage ----------
async function demarrer(){
  try{
    const b=`https://www.gstatic.com/firebasejs/${VERSION}`,[app,a,f]=await Promise.all([import(`${b}/firebase-app.js`),import(`${b}/firebase-auth.js`),import(`${b}/firebase-firestore.js`)]);
    A=a;F=f;const x=app.initializeApp(CONFIG);
    auth=A.initializeAuth(x,{persistence:[A.browserLocalPersistence,A.indexedDBLocalPersistence,A.browserSessionPersistence],popupRedirectResolver:A.browserPopupRedirectResolver});
    db=F.getFirestore(x);auth.languageCode=LG.firebase;
    A.onAuthStateChanged(auth,suivre);
  }catch(e){console.error(e);panne()}
}
function panne(){vue("panne",`<section class="centre"><h1>${T("La page n’a pas pu s’ouvrir.")}</h1><p>${T("Vérifiez votre connexion, puis réessayez.")}</p><p><button class="bt" type="button" onclick="location.reload()">${T("Réessayer")}</button></p></section>`)}
// L’app range la connexion ailleurs pendant une fraction de seconde quand on l’ouvre dans un autre onglet : on attend avant de croire à un départ.
let depart,parti=false;
function suivre(u){
  clearTimeout(depart);
  if(!u&&user&&!parti){depart=setTimeout(()=>{if(!auth.currentUser)void entrer(null)},2500);return}
  parti=false;
  if(u&&user?.uid===u.uid){user=u;if(vueEnCours==="bord"){arrets.forEach(f=>f());arrets=[];tableau()}return}
  void entrer(u);
}
async function entrer(u){
  arrets.forEach(f=>f());arrets=[];lienEtat="";user=u;fiche=null;codes=[];ventes=[];pret={codes:false,ventes:false};sortir.hidden=!u;
  if(!u)return connexion();
  vue("attente",`<p class="attente">${T("Ouverture…")}</p>`);
  try{const s=await F.getDoc(ref("vendeurs",u.uid));if(user!==u)return;fiche=s.exists()?s.data():null}
  catch(e){console.error(e);if(refuse(e))return vue("bientot",`<section class="centre"><h1>${T("Les inscriptions ouvrent très bientôt.")}</h1><p>${T("L’espace vendeur est en cours de mise en service. Revenez dans un moment, votre compte est déjà prêt.")}</p></section>`);return panne()}
  if(!fiche)return questionnaire();
  if(!fiche.tuto)return leGuide(true);
  tableau();
}

// ---------- Connexion ----------
const ERREURS={"auth/invalid-credential":T("Adresse ou mot de passe incorrect."),"auth/wrong-password":T("Adresse ou mot de passe incorrect."),"auth/user-not-found":T("Aucun compte avec cette adresse."),"auth/email-already-in-use":T("Cette adresse a déjà un compte. Connectez-vous."),"auth/weak-password":T("Choisissez un mot de passe d’au moins 6 caractères."),"auth/invalid-email":T("Cette adresse e-mail n’est pas complète."),"auth/too-many-requests":T("Trop d’essais. Attendez quelques minutes."),"auth/network-request-failed":T("Pas de connexion. Réessayez."),"auth/popup-blocked":T("Votre navigateur a bloqué la fenêtre Google. Autorisez-la, puis réessayez.")};
function connexion(mode="creer"){
  const neuf=mode==="creer";
  vue("connexion",`<section class="centre"><h1>${neuf?T("Devenez vendeur PROMET."):T("Votre espace vendeur.")}</h1><p>${neuf?T("Gardez 50 % de chaque vente. Commencez par créer votre compte, ou utilisez celui de l’app."):T("Connectez-vous avec le même compte que dans l’app.")}</p>
    <button class="bt google" type="button"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45 24.5c0-1.6-.1-2.8-.4-4H24v7.400h12c-.2 2-1.600 4.900-4.500 6.900l6.900 5.400C42.600 36.400 45 31 45 24.500z"/><path fill="#34A853" d="M24 46c5.900 0 10.900-2 14.500-5.300l-6.900-5.400c-1.900 1.300-4.400 2.200-7.600 2.200-5.800 0-10.700-3.800-12.500-9.100l-7.100 5.500C8 41 15.400 46 24 46z"/><path fill="#FBBC05" d="M11.500 28.400c-.5-1.400-.7-2.900-.7-4.400s.3-3 .7-4.400l-7.100-5.500C2.900 17 2 20.400 2 24s.9 7 2.400 9.900z"/><path fill="#EA4335" d="M24 10.500c4.100 0 6.900 1.800 8.500 3.300l6.200-6C34.900 4.200 29.900 2 24 2 15.400 2 8 7 4.400 14.100l7.100 5.500c1.800-5.300 6.700-9.100 12.500-9.100z"/></svg>${T("Continuer avec Google")}</button>
    <div class=T("ou")>${T("ou")}</div>
    <form novalidate><label class="champ">${T("E-mail")}<input type="email" name="email" autocomplete="email" required></label><label class="champ">${T("Mot de passe")}<input type="password" name="passe" autocomplete="${neuf?"new-password":"current-password"}" required></label><p class="err" role="alert"></p><button class="bt" type="submit">${neuf?T("Créer mon compte"):T("Me connecter")}</button></form>
    <div class="bas"><button class="lien" type="button" data-mode>${neuf?T("J’ai déjà un compte"):T("Créer un compte")}</button>${neuf?"":`<button class="lien" type="button" data-oubli>${T("Mot de passe oublié")}</button>`}</div></section>`);
  const err=t=>{$(".err").textContent=t},f=$("form"),bt=f.querySelector(".bt");
  const essai=async p=>{err("");$$("button").forEach(b=>b.disabled=true);try{await p()}catch(e){if(!["auth/popup-closed-by-user","auth/cancelled-popup-request"].includes(e?.code)){console.error(e);err(ERREURS[e?.code]||T("La connexion n’a pas abouti. Réessayez."))}}finally{$$("button").forEach(b=>b.disabled=false)}};
  $(".google").onclick=()=>essai(()=>{const g=new A.GoogleAuthProvider();g.setCustomParameters({prompt:"select_account"});return A.signInWithPopup(auth,g)});
  f.onsubmit=e=>{e.preventDefault();const m=f.email.value.trim(),p=f.passe.value;if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m))return err(ERREURS["auth/invalid-email"]);if(p.length<6)return err(ERREURS["auth/weak-password"]);void essai(()=>(neuf?A.createUserWithEmailAndPassword:A.signInWithEmailAndPassword)(auth,m,p))};
  $("[data-mode]").onclick=()=>connexion(neuf?"entrer":"creer");
  const o=$("[data-oubli]");if(o)o.onclick=()=>{const m=f.email.value.trim();if(!m)return err(T("Écrivez d’abord votre adresse e-mail."));void essai(async()=>{await A.sendPasswordResetEmail(auth,m);dire(T("Un e-mail vient de partir"))})};
}
sortir.onclick=()=>{parti=true;void A.signOut(auth)};

// ---------- Dossier : une question à la fois ----------
function questionnaire(){
  const cle=`promet.vendeur.${user.uid}`;let r={},i=0;try{r=JSON.parse(sessionStorage.getItem(cle)||"{}")}catch{}
  const ecrire=()=>{try{sessionStorage.setItem(cle,JSON.stringify(r))}catch{}};
  const nom=(k,l)=>v=>{v=v.trim().replace(/\s+/g," ");if(v.length<2||!/\p{L}/u.test(v)||/[\d<>@/]/.test(v))return l;r[k]=v;return ""};
  const Q=[
    {t:()=>T("Quel est votre prénom ?"),h:()=>`<input class="grand" name="v" autocomplete="given-name" maxlength="60" value="${esc(r.prenom||"")}" aria-label="${T("Prénom")}">`,ok:f=>nom("prenom",T("Vérifiez votre prénom."))(f.v.value)},
    {t:()=>T("Bonjour {0}. Et votre nom de famille ?",esc(r.prenom)),h:()=>`<input class="grand" name="v" autocomplete="family-name" maxlength="60" value="${esc(r.nom||"")}" aria-label="${T("Nom de famille")}">`,ok:f=>nom("nom",T("Vérifiez votre nom."))(f.v.value)},
    {t:()=>T("Votre date de naissance ?"),p:T("Il faut avoir 18 ans pour vendre."),h:()=>{const [a,m,j]=(r.naissance||"--").split("-");return `<div class="dates"><label>${T("Jour")}<input class="grand" name="j" inputmode="numeric" maxlength="2" placeholder="${T("JJ")}" autocomplete="bday-day" value="${esc(j)}"></label><label>${T("Mois")}<input class="grand" name="m" inputmode="numeric" maxlength="2" placeholder="${T("MM")}" autocomplete="bday-month" value="${esc(m)}"></label><label>${T("Année")}<input class="grand" name="a" inputmode="numeric" maxlength="4" placeholder="${T("AAAA")}" autocomplete="bday-year" value="${esc(a)}"></label></div>`},
      vif:f=>[f.j,f.m,f.a].forEach((c,n,t)=>c.addEventListener("input",()=>{c.value=c.value.replace(/\D/g,"");if(c.value.length===c.maxLength)t[n+1]?.focus()})),
      ok:f=>{const d=`${f.a.value.padStart(4,"0")}-${f.m.value.padStart(2,"0")}-${f.j.value.padStart(2,"0")}`,a=V.age(d);if(!(a>=0&&a<=110))return T("Cette date n’existe pas. Écrivez-la comme 14 07 1998.");if(a<18)return T("Il faut avoir 18 ans pour devenir vendeur.");r.naissance=d;return ""}},
    {t:()=>T("Votre numéro SIRET ?"),p:T("Il sert à facturer et à déclarer ce que PROMET vous verse."),h:()=>`<input class="grand" name="v" inputmode="numeric" maxlength="18" placeholder="${T("14 chiffres")}" value="${esc((r.siret||"").replace(/(\d{3})(?=\d)/g,(x,y,o)=>o<9?x+" ":x))}" aria-label="${T("Numéro SIRET")}" ${r.sans?"disabled":""}><label class="case"><input type="checkbox" name="sans" ${r.sans?"checked":""}>${T("Je ne l’ai pas encore")}</label><div class="avis" ${r.sans?"":"hidden"}>${T("Un dossier sans SIRET est moins solide. Il vous faudra aussi ce numéro avant votre premier virement. Il est gratuit : demandez-le sur {0}.",`<a href="https://autoentrepreneur.urssaf.fr" target="_blank" rel="noopener">autoentrepreneur.urssaf.fr</a>`)}</div>`,
      vif:f=>{f.sans.onchange=()=>{f.v.disabled=f.sans.checked;$(".avis").hidden=!f.sans.checked;$(".err").textContent="";if(!f.sans.checked)f.v.focus()}},
      ok:f=>{if(f.sans.checked){r.sans=true;r.siret="";return ""}const s=f.v.value.replace(/\D/g,"");if(s.length!==14)return T("Un SIRET a 14 chiffres.");if(!V.siretValide(s))return T("Ce numéro n’existe pas. Vérifiez chaque chiffre.");r.sans=false;r.siret=s;return ""}},
    {t:()=>T("Tout est juste ?"),h:()=>`<dl class="recap"><dt>${T("Nom")}</dt><dd>${esc(r.prenom)} ${esc(r.nom)}</dd><dt>${T("Naissance")}</dt><dd>${jour(new Date(r.naissance+"T12:00"),{day:"numeric",month:"long",year:"numeric"})}</dd><dt>SIRET</dt><dd>${r.siret?esc(r.siret.replace(/^(\d{3})(\d{3})(\d{3})/,"$1 $2 $3 ")):T("Pas encore")}</dd><dt>${T("E-mail")}</dt><dd>${esc(user.email||"")}</dd></dl><label class="case"><input type="checkbox" name="ok"><span>${T("J’accepte les {0}",`<a href="affiliation.html#regles" target="_blank">${T("règles du programme")}</a>`)}</span></label>`,ok:f=>f.ok.checked?"":T("Acceptez les règles pour continuer."),bt:T("Envoyer ma demande")}
  ];
  const montre=()=>{
    const q=Q[i];vue("question",`<section class="centre question"><div class="jalon"><i style="width:${(i+1)/Q.length*100}%"></i></div><form class="glisse" novalidate autocomplete="on"><p class="n">${T("{0} sur {1}",i+1,Q.length)}</p><h1>${q.t()}</h1>${q.p?`<p>${q.p}</p>`:""}${q.h()}<p class="err" role="alert"></p><div class="pied-q">${i?`<button class="bt trait" type="button" data-avant>${T("Retour")}</button>`:""}<button class="bt" type="submit">${q.bt||T("Continuer")}</button></div></form></section>`);
    const f=$("form");q.vif?.(f);if(i)$("[data-avant]").onclick=()=>{i--;montre()};
    f.onsubmit=e=>{e.preventDefault();const t=q.ok(f);if(t){$(".err").textContent=t;f.querySelector("input:not([type=checkbox]):not(:disabled)")?.focus();return}ecrire();if(++i<Q.length)montre();else void etude(r,()=>{try{sessionStorage.removeItem(cle)}catch{}},()=>{i=Q.length-1;montre()})};
    if(matchMedia("(hover:hover)").matches||i)f.querySelector("input:not([type=checkbox]):not(:disabled)")?.focus({preventScroll:true});
  };
  montre();
}
// Cherche l'entreprise dans le répertoire public de l'État. Une panne du service ne bloque personne.
async function chercherSiret(s){
  if(!s)return {siret:"",siretEtat:"absent",entreprise:""};
  try{
    const c=new AbortController(),t=setTimeout(()=>c.abort(),7000),j=await (await fetch(`https://recherche-entreprises.api.gouv.fr/search?q=${s}&per_page=1`,{signal:c.signal})).json();clearTimeout(t);
    const e=j.results?.find(x=>x.siren===s.slice(0,9));if(!e)return {siret:s,siretEtat:"introuvable",entreprise:""};
    return {siret:s,siretEtat:e.etat_administratif==="C"?"ferme":"verifie",entreprise:String(e.nom_complet||"").slice(0,160)};
  }catch{return {siret:s,siretEtat:"a-verifier",entreprise:""}}
}
const DIT_SIRET={absent:T("À ajouter avant votre premier virement"),introuvable:T("Pas encore visible au répertoire, ce sera revérifié"),ferme:T("Cette entreprise est notée fermée, ce sera revérifié"),"a-verifier":T("Répertoire indisponible, ce sera revérifié")};
// Étude du dossier : chaque ligne correspond à un vrai contrôle.
async function etude(r,nettoyer,retour){
  const L=[[T("Lecture de votre dossier"),T("Nom, date de naissance, e-mail")],[T("Contrôle de l’âge"),T("18 ans minimum")],[T("Recherche de votre entreprise"),T("Répertoire officiel des SIRET")],[T("Ouverture de votre espace vendeur"),T("Codes, ventes et paiements")]];
  vue("etude",`<section class="centre" role="status"><h1>${T("Nous étudions votre demande.")}</h1><p>${T("Ne fermez pas cette page, cela prend quelques secondes.")}</p><ol class="etude">${L.map(([a,b])=>`<li><i></i><div><strong>${a}</strong><span>${b}</span></div></li>`).join("")}</ol></section>`);
  const li=$$(".etude li"),pas=async(n,ms,f)=>{li[n].classList.add("cours");const [x]=await Promise.all([f?f():null,pause(ms)]);li[n].classList.remove("cours");li[n].classList.add("fait");const d=x?.dit;if(d)li[n].querySelector("span").textContent=d;if(x?.note)li[n].classList.add("note");return x};
  const u=user;
  try{
    await pas(0,2300,()=>({dit:T("Dossier complet")}));
    await pas(1,1700,()=>({dit:T("Condition remplie")}));
    const s=await pas(2,3200,async()=>{const x=await chercherSiret(r.siret);return {...x,dit:DIT_SIRET[x.siretEtat]||T("Trouvée : {0}",x.entreprise),note:x.siretEtat!=="verifie"}});
    const t=Date.now(),d={prenom:r.prenom,nom:r.nom,naissance:r.naissance,email:u.email||"",siret:s.siret,siretEtat:s.siretEtat,entreprise:s.entreprise,iban:"",titulaire:"",statut:"actif",tuto:false,demandeLe:null,accepteLe:t,createdAt:t,updatedAt:t};
    await pas(3,2200,()=>F.setDoc(ref("vendeurs",u.uid),d));
    fiche=d;nettoyer();
    void telegram(["🤝 PROMET — NOUVEAU VENDEUR","",`👤 ${d.prenom} ${d.nom}`,`📧 ${d.email}`,d.siret?`🏢 SIRET ${d.siret}${d.entreprise?` (${d.entreprise})`:""}`:"🏢 Pas encore de SIRET",`🌍 Langue : ${LG.nom}`,"","À voir dans Admin › Vendeurs."]);
    await pause(700);if(user!==u)return;
    vue("valide",`<section class="centre valide"><div class="tampon"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 25l10 10 19-22"/></svg></div><h1>${T("Demande acceptée. Bienvenue, {0}.",esc(d.prenom))}</h1><p>${T("Votre espace vendeur est ouvert. Voici comment il marche, en quelques images.")}</p><button class="bt" type="button">${T("Découvrir")}</button></section>`);
    $(".bt").onclick=()=>leGuide(true);$(".bt").focus({preventScroll:true});
  }catch(e){
    console.error(e);vue("rate",`<section class="centre"><h1>${T("Votre demande n’est pas passée.")}</h1><p>${T("Vos réponses sont gardées. Vérifiez votre connexion, puis renvoyez-la.")}</p><p><button class="bt" type="button">${T("Revenir à ma demande")}</button></p></section>`);$(".bt").onclick=retour;
  }
}
function leGuide(premier){
  vue("guide","");guide(main,()=>{if(!fiche.tuto){fiche.tuto=true;F.updateDoc(ref("vendeurs",user.uid),{tuto:true,updatedAt:Date.now()}).catch(e=>console.warn(e))}if(premier)onglet="accueil";tableau()},{premier});
}

// ---------- Tableau de bord ----------
const ONGLETS=[["accueil",T("Accueil")],["codes",T("Mes codes")],["paiements",T("Paiements")],["outils",T("Outils")]];
function ecouter(){
  if(arrets.length)return;const moi=c=>F.query(F.collection(db,c),F.where("vendeur","==",user.uid)),rate=n=>e=>{console.warn(n,e);pret[n]=true;rafraichir()};
  arrets.push(F.onSnapshot(moi("promoCodes"),s=>{codes=s.docs.map(d=>({...d.data(),code:d.id})).sort((a,b)=>b.createdAt-a.createdAt);pret.codes=true;rafraichir("codes");if(lienEtat!=="rate")void preparerLien()},rate("codes")));
  arrets.push(F.onSnapshot(moi("ventesVendeurs"),s=>{
    const neuves=pret.ventes?s.docChanges().filter(c=>c.type==="added").map(c=>c.doc.data()):[];
    ventes=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>b.paidAt-a.paidAt);pret.ventes=true;rafraichir("ventes");
    if(neuves.length)dire(T("Nouvelle vente : {0} pour vous",euro(neuves.reduce((t,v)=>t+V.partage(v.cents).vendeur,0))),true);
  },rate("ventes")));
  arrets.push(F.onSnapshot(ref("vendeurs",user.uid),s=>{if(s.exists()){const avant=fiche?.statut;fiche=s.data();if(vueEnCours==="bord"&&(avant!==fiche.statut||onglet==="paiements"&&!$("[data-compte]:focus-within")))dessiner()}},()=>{}));
}
function rafraichir(quoi){
  if(vueEnCours!=="bord")return;
  // La fabrique de code en cours n'est jamais effacée par une mise à jour.
  if(onglet==="codes"){if($("[data-liste]")){listeCodes();peindreLien();return}}
  if(onglet==="paiements"&&$("[data-compte]")?.contains(document.activeElement))return;
  if(onglet!=="outils")dessiner();
}
function tableau(){
  vue("bord",`<header class="tete"><h1></h1><nav class="onglets" aria-label="${T("Espace vendeur")}">${ONGLETS.map(([k,l])=>`<button type="button" data-o="${k}">${l}</button>`).join("")}</nav></header><div class="pile"></div>`);
  $$("[data-o]").forEach(b=>b.onclick=()=>aller(b.dataset.o));ecouter();dessiner();
}
function aller(o){onglet=o;dessiner();scrollTo({top:0})}
function dessiner(){
  $$("[data-o]").forEach(b=>{b.classList.toggle("on",b.dataset.o===onglet);b.dataset.o===onglet?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current")});
  const c=$(".pile");$(".tete h1").textContent=({accueil:T("Bonjour {0}.",fiche.prenom),codes:T("Mes codes promo"),paiements:T("Mes paiements"),outils:T("Mes outils")})[onglet];
  if(!pret.ventes||!pret.codes){c.innerHTML=`<p class="attente">${T("Chargement de vos ventes…")}</p>`;return}
  ({accueil,codes:mesCodes,paiements,outils})[onglet](c);
  if(fiche.statut!=="actif")c.insertAdjacentHTML("afterbegin",`<section class="bloc"><h2>${T("Votre espace est suspendu.")}</h2><p>${T("Vos codes ne fonctionnent plus pour le moment. Vos ventes passées restent visibles. Écrivez-nous depuis {0}.",`<a href="nous-contacter.html">${T("la page contact")}</a>`)}</p></section>`);
}
// Jours ou mois à montrer dans le graphique.
function tranches(){
  const z=new Date();z.setHours(0,0,0,0);const bonnes=ventes.filter(v=>!v.annulee);
  if(periode)return Array.from({length:periode},(_,i)=>{const d=new Date(z);d.setDate(z.getDate()-periode+1+i);const f=new Date(d);f.setDate(d.getDate()+1);return {d,f,tick:String(d.getDate()),nom:jour(d,{weekday:"long",day:"numeric",month:"long"})}});
  const p=new Date(Math.min(...bonnes.map(v=>v.paidAt),Date.now())),n=Math.max(6,(z.getFullYear()-p.getFullYear())*12+z.getMonth()-p.getMonth()+1);
  return Array.from({length:n},(_,i)=>{const d=new Date(z.getFullYear(),z.getMonth()-n+1+i,1);return {d,f:new Date(d.getFullYear(),d.getMonth()+1,1),tick:jour(d,{month:"short"}),nom:jour(d,{month:"long",year:"numeric"})}});
}
const PALIERS=[1000,5000,10000,25000,50000,100000,250000,500000,1000000,2500000,5000000];
function accueil(c){
  const J=tranches(),dans=ventes.filter(v=>v.paidAt>=+J[0].d),b=V.bilan(dans),tout=V.bilan(ventes);
  if(!mesVrais().length&&!ventes.length){
    c.innerHTML=`<section class="bloc appel"><h2 class="gros">${T("Votre première vente commence par un code.")}</h2><p>${T("Choisissez un livre, PLUS ou PRO, fixez la réduction et partagez. Il faut moins d’une minute.")}</p><button class="bt" type="button" data-va="codes">${T("Créer mon premier code")}</button></section>${blocLien()}
    <div class="deux"><section class="bloc"><h2>${T("Une vente PRO à vie")}</h2><div class="prix">${euro(V.partage(V.PRIX.pro_life).vendeur)}</div><p class="sous">${T("pour vous, au prix plein de {0}",euro(V.PRIX.pro_life))}</p></section><section class="bloc"><h2>${T("Une vente PLUS 1 an")}</h2><div class="prix">${euro(V.partage(V.PRIX.plus_year).vendeur)}</div><p class="sous">${T("pour vous, au prix plein de {0}",euro(V.PRIX.plus_year))}</p></section></div>`;
    $("[data-va]").onclick=()=>aller("codes");peindreLien();return;
  }
  const but=PALIERS.find(p=>p>tout.vendeur)||Math.ceil((tout.vendeur+1)/5000000)*5000000,pc=x=>b.ca?x/b.ca*100:0;
  const P=[[T("Votre part"),b.vendeur,"var(--ac)","moi"],[T("Cotisations payées par PROMET"),b.cotis,"#c98d14",""],[T("Part de PROMET"),b.promet,"#9aa1b0",""]];
  c.innerHTML=`<section class="bloc gain"><div class="ligne-t"><div><small>${T("Vous avez gagné")}</small><b>${euro(b.vendeur)}</b></div><div class="periode" role="group" aria-label="${T("Période")}">${[[7,T("7 jours")],[30,T("30 jours")],[0,T("Tout")]].map(([n,l])=>`<button type="button" data-p="${n}" class="${periode===n?"on":""}">${l}</button>`).join("")}</div></div><div class="graphe"></div></section>${blocLien()}
  <div class="chiffres">${[[T("Ventes"),b.n],[T("Chiffre d’affaires"),euro(b.ca)],[T("Disponible"),euro(tout.disponible)],[T("Disponible bientôt"),euro(tout.attente)]].map(([l,v])=>`<div class="chiffre"><span>${l}</span><b>${v}</b></div>`).join("")}</div>
  <div class="deux"><section class="bloc"><h2>${T("Où va l’argent")}</h2><p>${T("Sur {0} payés par vos clients.",euro(b.ca))}</p><div class="part" aria-hidden="true">${P.map(([,v,k])=>`<i style="--c:${k};width:${b.ca?pc(v):k==="var(--ac)"?50:25}%"></i>`).join("")}</div><div class="parts">${P.map(([l,v,k,m])=>`<div class="${m}" style="--c:${k}"><i></i><span>${l}</span><b>${euro(v)}</b></div>`).join("")}</div><p class="note">${T("PROMET paie ses cotisations de micro-entreprise (21,3 %) sur la vente entière. Votre part, elle, reste à déclarer de votre côté.")}</p></section>
  <section class="bloc"><h2>${T("Prochain palier : {0}",euro(but))}</h2><p>${tout.vendeur?T("Encore {0}. Vous en êtes à {1} depuis le début.",euro(but-tout.vendeur),euro(tout.vendeur)):T("Votre première vente le fera avancer.")}</p><div class="objectif"><i style="width:${Math.max(1.5,tout.vendeur/but*100)}%"></i></div><p>${conseil()}</p><button class="bt trait" type="button" data-va="codes">${T("Voir mes codes")}</button></section></div>
  <section class="bloc"><h2>${T("Dernières ventes")}</h2>${ventes.length?`<ul class="rangs">${ventes.slice(0,12).map(rangVente).join("")}</ul>`:`<p>${T("Rien pour l’instant. Partagez votre code, la première vente s’affichera ici toute seule.")}</p>`}</section>`;
  const B=J.map(t=>{const l=ventes.filter(v=>!v.annulee&&v.paidAt>=+t.d&&v.paidAt<+t.f);return {tick:t.tick,nom:t.nom,v:V.bilan(l).vendeur/100,detail:l.length?ventesDit(l.length):""}});
  graphe($(".graphe"),B,{fmt:n=>euro(Math.round(n*100)),axe:n=>euro(Math.round(n*100)),vide:T("Aucune vente sur cette période."),titre:T("Vos gains"),haut:innerWidth<600?200:250});
  peindreLien();$$("[data-p]").forEach(x=>x.onclick=()=>{periode=+x.dataset.p;dessiner()});$("[data-va]").onclick=()=>aller("codes");
}
function conseil(){
  const par={};ventes.filter(v=>!v.annulee&&v.code!==monLien()?.code).forEach(v=>{par[v.code]=(par[v.code]||0)+V.partage(v.cents).vendeur});const m=Object.entries(par).sort((a,b)=>b[1]-a[1])[0];
  return m?T("Votre meilleur code : {0}, {1} pour vous.",`<strong>${esc(m[0])}</strong>`,euro(m[1])):T("Une seule vente PRO à vie vous rapporte jusqu’à {0}.",euro(V.partage(V.PRIX.pro_life).vendeur));
}
// « PLUS 1 an » et « 1 an » dans la langue du vendeur. Les titres de livres restent ceux du catalogue.
const formule=(plan,duree)=>T(({month:"{0} 1 mois",year:"{0} 1 an",life:"{0} à vie",toutes:"{0}, toutes les durées"})[duree]||"{0}",String(plan||"").toUpperCase());
const venteDit=v=>{const m=LG.code!=="fr"&&/^(plus|pro)_(month|year|life)$/.exec(v.sku||"");return m?formule(m[1],m[2]):v.label};
const produit=p=>LG.code==="fr"?V.produit(p):p.cible==="livre"?p.bookTitle||T("Un livre"):p.cible==="livres"?T("Tous les livres numériques"):formule(p.cible,p.duree);
function rangVente(v){const etat=v.annulee?T("Annulée"):v.payeeAt?T("Versée"):V.estDisponible(v)?T("Disponible"):T("Disponible le {0}",jour(v.paidAt+V.DELAI));return `<li><div><strong>${esc(venteDit(v))}</strong><span>${(d=>v.code===monLien()?.code?T("{0}, par votre lien, payé {1}",d,euro(v.cents)):T("{0}, code {1}, payé {2}",d,esc(v.code),euro(v.cents)))(jour(v.paidAt,{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"}))}</span></div><b>${v.annulee?euro(0):`+ ${euro(V.partage(v.cents).vendeur)}`}<small>${etat}</small></b></li>`}

// ---------- Codes ----------
let livres=null;
// Le catalogue est lu dans l'app : toujours à jour, sans liste à entretenir.
async function catalogue(){
  if(livres)return livres;const s=await (await fetch("app.html")).text(),k=s.indexOf("[",s.indexOf("const BOOKS ="));let n=0,d=false,e=false;
  for(let j=k;j<s.length;j++){const x=s[j];if(d){if(e)e=false;else if(x==="\\")e=true;else if(x==='"')d=false;continue}if(x==='"')d=true;else if(x==="[")n++;else if(x==="]"&&!--n){livres=JSON.parse(s.slice(k,j+1)).filter(b=>b.pdfs?.length&&!V.HORS_VENDEURS.has(b.id));break}}
  return livres;
}
const plat=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[’']/g," ");
const mini=b=>`couverture/mail/${encodeURIComponent(String(b.cover).replace(/\.[a-z]+$/i,""))}.jpg`;
let brouillon={cible:"plus",duree:"year",livre:null,percent:20,nom:""};
function mesCodes(c){
  const d=brouillon;
  c.innerHTML=`<section class="bloc fabrique"><div><h2 class="gros">${T("Nouveau code")}</h2>
    <fieldset class="etape"><legend>${T("Que vendez-vous ?")}</legend><div class="choix-g" data-c="cible">${[["livre",T("Un livre")],["livres",T("Tous les livres")],["plus","PLUS"],["pro","PRO"]].map(([k,l])=>`<button type="button" data-v="${k}">${l}</button>`).join("")}</div></fieldset>
    <fieldset class="etape" data-duree><legend>${T("Pour quelle durée ?")}</legend><div class="choix-g" data-c="duree">${[["month",T("1 mois")],["year",T("1 an")],["life",T("À vie")],["toutes",T("Toutes")]].map(([k,l])=>`<button type="button" data-v="${k}">${l}</button>`).join("")}</div></fieldset>
    <div class="etape" data-livre><label class="t" for="chercher">${T("Quel livre ?")}</label><div data-pris></div><input class="grand" style="margin:0;min-height:54px;font-size:17px" id="chercher" type="search" autocomplete="off" placeholder="${T("Titre ou auteur")}"><ul class="trouve"></ul></div>
    <div class="etape"><div class="reduc"><label class="t" for="reduc" style="margin:0;font-size:16px;font-weight:680">${T("Réduction pour le client")}</label><output></output></div><input id="reduc" type="range" min="${V.MIN}" max="${V.MAX}" step="5" value="${d.percent}"><div class="bornes"><button class="lien" type="button" data-plein>${T("Sans remise")}</button><span>${V.MAX} %</span></div></div>
    <div class="etape"><label class="t" for="nomcode">${T("Nom du code")}</label><input class="grand nom-code" style="margin:0" id="nomcode" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${T("Par exemple CULTURE20")}" value="${esc(d.nom)}"><p class="dit" role="status"></p></div></div>
    <div class="apercu"><p data-dit></p><strong class="somme"></strong><dl></dl><p class="conseil"></p><button class="bt clair" type="button" data-creer>${T("Créer ce code")}</button></div></section>
    <div class="pile" data-liste></div>`;c.insertAdjacentHTML("afterbegin",blocLien());peindreLien();
  $$("[data-c]").forEach(g=>g.onclick=e=>{const b=e.target.closest("button");if(!b)return;d[g.dataset.c]=b.dataset.v;peindre()});
  $("#reduc").oninput=e=>{d.percent=+e.target.value;peindre()};$("[data-plein]").onclick=()=>{d.percent=0;$("#reduc").value=0;peindre()};
  const q=$("#chercher");let t;const cherche=async()=>{
    const u=$(".trouve");if(!livres){u.innerHTML=`<p>${T("Chargement du catalogue…")}</p>`;try{await catalogue()}catch{u.innerHTML=`<p>${T("Le catalogue n’a pas pu s’ouvrir. Réessayez.")}</p>`;return}if(!u.isConnected)return}
    const m=plat(q.value).split(/\s+/).filter(Boolean),l=livres.filter(b=>{const h=plat(`${b.title} ${b.author}`);return m.every(x=>h.includes(x))}).slice(0,30);
    u.innerHTML=l.map(b=>`<li><button type="button" data-l="${b.id}"><img src="${mini(b)}" alt="" loading="lazy"><span><strong>${esc(b.title)}</strong>${esc(b.author)}</span></button></li>`).join("")||`<p>${T("Aucun livre trouvé.")}</p>`;
  };
  q.onfocus=cherche;q.oninput=()=>{clearTimeout(t);t=setTimeout(cherche,120)};
  $(".trouve").onclick=e=>{const b=e.target.closest("[data-l]");if(!b)return;d.livre=livres.find(x=>x.id===+b.dataset.l);q.value="";$(".trouve").innerHTML="";peindre()};
  $("#nomcode").oninput=e=>{d.nom=e.target.value;void verifierNom()};$("[data-creer]").onclick=creer;
  peindre();listeCodes();if(d.nom)void verifierNom();
}
const skus=d=>d.cible==="livre"||d.cible==="livres"?["book"]:d.duree==="toutes"?["month","year","life"].map(x=>`${d.cible}_${x}`):[`${d.cible}_${d.duree}`];
function peindre(){
  const d=brouillon,pass=["plus","pro"].includes(d.cible);
  $$("[data-c]").forEach(g=>g.querySelectorAll("button").forEach(b=>{const on=d[g.dataset.c]===b.dataset.v;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)}));
  $("[data-duree]").hidden=!pass;$("[data-livre]").hidden=d.cible!=="livre";$("output").textContent=d.percent?`−${d.percent} %`:"0 %";
  $("[data-pris]").innerHTML=d.livre?`<div class="pris"><img src="${mini(d.livre)}" alt=""><div><strong>${esc(d.livre.title)}</strong><span>${esc(d.livre.author)}</span></div><button class="lien" type="button">${T("Changer")}</button></div>`:"";$("#chercher").hidden=!!d.livre;
  const ch=$("[data-pris] .lien");if(ch)ch.onclick=()=>{d.livre=null;peindre();$("#chercher").focus()};
  const L=skus(d).map(s=>{const p=V.prix(s,d.percent);return {s,plein:V.PRIX[s],client:p,...V.partage(p)}}),g=L[L.length-1],nom=s=>({month:T("1 mois"),year:T("1 an"),life:T("À vie")})[s.split("_")[1]]||T("Un livre");
  $("[data-dit]").textContent=L.length>1?T("Vous gagnez jusqu’à"):T("Vous gagnez, à chaque vente");$(".somme").textContent=euro(g.vendeur);
  $(".apercu dl").innerHTML=L.length>1?L.map(x=>`<dt>${T("{0}, payé {1}",nom(x.s),euro(x.client))}</dt><dd>${euro(x.vendeur)}</dd>`).join(""):`<dt>${T("Prix normal")}</dt><dd>${euro(g.plein)}</dd><dt>${T("Le client paie")}</dt><dd>${euro(g.client)}</dd><dt>${T("Votre part")}</dt><dd>${euro(g.vendeur)}</dd><dt>${T("Cotisations payées par PROMET")}</dt><dd>${euro(g.cotis)}</dd><dt>${T("Part de PROMET")}</dt><dd>${euro(g.promet)}</dd>`;
  const solde=pass&&SAISONS?L.map(x=>SAISONS.prix(x.s,x.plein).cents).some((p,i)=>p<L[i].client):false,haut=Math.ceil(5000/g.vendeur);
  $(".conseil").textContent=solde?T("Une offre est en cours sur cette formule, plus basse que votre prix : le client paie le prix de l’offre, et vous touchez la moitié."):d.percent>=40?T("Avec 20 % de réduction, vous gagneriez {0} par vente.",euro(V.partage(V.prix(g.s,20)).vendeur)):T("{0} et vous avez gagné {1}.",ventesDit(haut),euro(haut*g.vendeur));
}
let essaiNom=0;
async function verifierNom(){
  const n=++essaiNom,c=V.norm(brouillon.nom),e=$(".dit"),m=(t,k="")=>{e.textContent=t;e.className=`dit ${k}`};if(!brouillon.nom.trim()){m("");return false}
  const r=V.refus(brouillon.nom,fiche);if(r){m(T(r),"non");return false}
  if(codes.some(x=>x.code===c)){m(T("Vous avez déjà un code avec ce nom."),"non");return false}
  await pause(260);if(n!==essaiNom||!e.isConnected)return null;
  try{const s=await F.getDoc(ref("promoCodes",c));if(n!==essaiNom)return null;if(s.exists()){m(T("Ce nom est déjà pris. Ajoutez un chiffre ou un mot."),"non");return false}}catch(x){if(n!==essaiNom)return null;if(refuse(x)){m(T("Ce nom est déjà pris."),"non");return false}}
  m(T("{0} est libre.",c),"oui");return true;
}
async function creer(){
  const d=brouillon,b=$("[data-creer]");if(fiche.statut!=="actif")return dire(T("Votre espace est suspendu"));
  if(d.cible==="livre"&&!d.livre){dire(T("Choisissez d’abord un livre"));$("#chercher").focus();return}
  if(!d.nom.trim()){$(".dit").textContent=T("Donnez un nom à votre code.");$(".dit").className="dit non";$("#nomcode").focus();return}
  if(mesVrais().filter(x=>x.active).length>=30)return dire(T("30 codes actifs au maximum : coupez-en un d’abord"));
  b.disabled=true;b.textContent=T("Création…");
  try{
    const libre=await verifierNom();if(libre!==true){$("#nomcode").focus();return}
    const c=V.norm(d.nom),pass=["plus","pro"].includes(d.cible),L=d.cible==="livre";
    await F.setDoc(ref("promoCodes",c),{code:c,label:"Code promo",reward:"percent",scope:"vendeur",percent:d.percent,cible:d.cible,duree:pass?d.duree:"",bookId:L?d.livre.id:null,bookTitle:L?d.livre.title.slice(0,200):"",vendeur:user.uid,active:true,archived:false,maxUses:0,usedCount:0,createdAt:Date.now()});
    d.nom="";$("#nomcode").value="";$(".dit").textContent="";dire(T("{0} est prêt",c));$("[data-liste]").scrollIntoView({behavior:"smooth",block:"start"});
  }catch(e){console.error(e);dire(T("Le code n’a pas pu être créé. Réessayez."))}
  finally{b.disabled=false;b.textContent=T("Créer ce code")}
}
// Le lien vendeur est un code sans remise (cible « tout »), préparé tout seul à la première ouverture. Le client ne voit aucun code.
const monLien=()=>codes.find(p=>p.cible==="tout"),mesVrais=()=>codes.filter(p=>p.cible!=="tout");
let lienEtat="";
async function preparerLien(){
  const l=monLien();if(lienEtat==="cours"||fiche?.statut!=="actif"||l?.active)return;lienEtat="cours";
  try{
    if(l)await F.updateDoc(ref("promoCodes",l.code),{active:true});
    else{const A="ABCDEFGHJKMNPQRSTUVWXYZ23456789",c="LIEN"+[...crypto.getRandomValues(new Uint8Array(8))].map(n=>A[n%A.length]).join("");
      await F.setDoc(ref("promoCodes",c),{code:c,label:"Lien vendeur",reward:"percent",scope:"vendeur",percent:0,cible:"tout",duree:"",bookId:null,bookTitle:"",vendeur:user.uid,active:true,archived:false,maxUses:0,usedCount:0,createdAt:Date.now()})}
    lienEtat="";
  }catch(e){console.warn("Lien vendeur",e);lienEtat="rate"}
  peindreLien();
}
const blocLien=()=>`<div class="bande lien-v" data-monlien></div>`;
function peindreLien(){
  const b=$("[data-monlien]");if(!b)return;const l=monLien(),u=l?.active?V.lien(l):"";
  b.innerHTML=`<div><strong>${T("Votre lien vendeur")}</strong><span>${u?T("Partagez-le tel quel : le client paie le prix normal, sans code à taper. La vente est pour vous s’il achète pendant cette visite."):lienEtat==="rate"?T("Votre lien n’a pas pu être préparé."):T("Préparation de votre lien…")}</span>${u?`<code>${esc(u.replace("https://",""))}</code>`:""}</div>${u?`<button class="bt" type="button">${T("Copier mon lien")}</button>`:lienEtat==="rate"?`<button class="bt trait" type="button">${T("Réessayer")}</button>`:""}`;
  const x=b.querySelector("button");if(x)x.onclick=()=>{if(u)void copier(u,T("Lien copié"));else{lienEtat="";peindreLien();void preparerLien()}};
}
function listeCodes(){
  const l=$("[data-liste]");if(!l)return;
  l.innerHTML=mesVrais().map(p=>{const v=ventes.filter(x=>x.code===p.code),b=V.bilan(v);return `<section class="bloc coupon ${p.active?"":"off"}"><div><h3>${esc(p.code)}<em>${p.percent?`−${p.percent} %`:T("Prix plein")}</em></h3><p>${p.active?esc(produit(p)):T("{0}, coupé",esc(produit(p)))}</p></div><div class="total"><b>${euro(b.vendeur)}</b><span>${ventesDit(b.n)}</span></div><div class="fait">${p.active?`<button class="bt" type="button" data-copie="${esc(p.code)}">${T("Copier le code")}</button><button class="bt trait" type="button" data-lien="${esc(p.code)}">${T("Copier le lien")}</button><button class="bt trait" type="button" data-coupe="${esc(p.code)}">${T("Couper")}</button>`:`<button class="bt trait" type="button" data-relance="${esc(p.code)}">${T("Relancer")}</button>`}</div></section>`}).join("");
  l.onclick=async e=>{const b=e.target.closest("button");if(!b)return;const {copie,lien,coupe,relance}=b.dataset;
    if(copie)return copier(copie,T("{0} copié",copie));if(lien)return copier(V.lien(codes.find(x=>x.code===lien)),T("Lien copié : le code s’applique tout seul"));
    const c=coupe||relance;b.disabled=true;try{await F.updateDoc(ref("promoCodes",c),{active:!!relance});dire(T(relance?"{0} marche à nouveau":"{0} est coupé",c))}catch(x){console.error(x);b.disabled=false;dire(T("Le changement n’est pas passé. Réessayez."))}};
}

// ---------- Paiements ----------
function paiements(c){
  const b=V.bilan(ventes),manque=[!fiche.siret&&"SIRET",!fiche.iban&&"IBAN"].filter(Boolean),assez=b.disponible>=V.SEUIL,verse=[...(fiche.versements||[])].sort((x,y)=>y.at-x.at);
  const etat=fiche.demandeLe?T("Demande envoyée le {0}. Le virement arrive sur votre compte sous quelques jours.",jour(fiche.demandeLe)):!assez?T("Le virement se demande à partir de {0} disponibles.",euro(V.SEUIL)):manque.length?(manque.length>1?T("Ajoutez votre SIRET et votre IBAN ci-dessous pour être payé."):manque[0]==="SIRET"?T("Ajoutez votre SIRET ci-dessous pour être payé."):T("Ajoutez votre IBAN ci-dessous pour être payé.")):T("Tout est prêt.");
  c.innerHTML=`<div class="deux"><section class="bloc"><h2>${T("Disponible")}</h2><p class="gros-chiffre">${euro(b.disponible)}</p><p>${etat}</p><button class="bt" type="button" data-demande ${!assez||manque.length||fiche.demandeLe?"disabled style='cursor:default'":""}>${T("Demander mon virement")}</button></section>
  <section class="bloc"><h2>${T("Depuis le début")}</h2><div class="parts" style="margin-top:12px">${[[T("Chiffre d’affaires"),b.ca],[T("Votre part"),b.vendeur],[T("Disponible bientôt"),b.attente],[T("Déjà versé"),b.verse]].map(([l,v],i)=>`<div class="${i===1?"moi":""}" style="grid-template-columns:1fr auto"><span>${l}</span><b>${euro(v)}</b></div>`).join("")}</div></section></div>
  <section class="bloc" data-compte><h2>${T("Pour vous payer")}</h2><form class="cadre-form" novalidate><label class="champ">SIRET<input name="siret" inputmode="numeric" maxlength="18" placeholder="${T("14 chiffres")}" value="${esc(fiche.siret)}"></label><label class="champ">${T("Titulaire du compte")}<input name="titulaire" autocomplete="name" maxlength="120" value="${esc(fiche.titulaire||`${fiche.prenom} ${fiche.nom}`)}"></label><label class="champ plein">IBAN<input name="iban" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="42" placeholder="FR76…" value="${esc((fiche.iban||"").replace(/(.{4})(?=.)/g,"$1 "))}"></label><p class="err plein" role="alert"></p><button class="bt" type="submit">${T("Enregistrer")}</button></form><p class="note">${fiche.entreprise?`${T("Entreprise : {0}.",esc(fiche.entreprise))} `:""}${T("Ces informations ne servent qu’à vous payer.")}</p></section>
  <section class="bloc"><h2>${T("Virements reçus")}</h2>${verse.length?`<ul class="rangs">${verse.map(v=>`<li><div><strong>${jour(v.at,{day:"numeric",month:"long",year:"numeric"})}</strong><span>${ventesDit(v.n||0)}</span></div><b>${euro(v.cents)}</b></li>`).join("")}</ul>`:`<p>${T("Votre premier virement s’affichera ici.")}</p>`}</section>`;
  const f=$("form");
  f.onsubmit=async e=>{
    e.preventDefault();const err=$(".err"),s=f.siret.value.replace(/\D/g,""),i=f.iban.value.replace(/\s/g,"").toUpperCase(),t=f.titulaire.value.trim(),bt=f.querySelector(".bt");err.textContent="";
    if(s&&!V.siretValide(s)){err.textContent=T("Ce SIRET n’est pas valide. Vérifiez les 14 chiffres.");return f.siret.focus()}
    if(i&&!V.ibanValide(i)){err.textContent=T("Cet IBAN n’est pas valide. Recopiez-le depuis votre banque.");return f.iban.focus()}
    if(i&&t.length<3){err.textContent=T("Indiquez le titulaire du compte.");return f.titulaire.focus()}
    bt.disabled=true;bt.textContent=T("Enregistrement…");
    try{const x=s===fiche.siret?{}:await chercherSiret(s),p={...x,siret:s,iban:i,titulaire:t,updatedAt:Date.now()};await F.updateDoc(ref("vendeurs",user.uid),p);Object.assign(fiche,p);document.activeElement?.blur();dessiner();dire(T("Informations enregistrées"))}
    catch(x){console.error(x);err.textContent=T("L’enregistrement n’est pas passé. Réessayez.");bt.disabled=false;bt.textContent=T("Enregistrer")}
  };
  $("[data-demande]").onclick=async e=>{
    const t=Date.now(),bt=e.currentTarget;bt.disabled=true;
    try{await F.updateDoc(ref("vendeurs",user.uid),{demandeLe:t,updatedAt:t});fiche.demandeLe=t;void telegram(["💶 PROMET — UN VENDEUR DEMANDE SON VIREMENT","",`👤 ${fiche.prenom} ${fiche.nom}`,`📧 ${fiche.email}`,`💰 Environ ${euro(b.disponible)}`,"","Montant exact et IBAN dans Admin › Vendeurs."]);dessiner();dire(T("Demande envoyée"))}
    catch(x){console.error(x);bt.disabled=false;dire(T("La demande n’est pas passée. Réessayez."))}
  };
}

// ---------- Outils ----------
function outils(c){
  const o=(v,t,p,b)=>`<section class="bloc outil"><div class="vue" style="padding:0">${v}</div><div><h2>${t}</h2><p>${p}</p>${b}</div></section>`,tel=(u,l)=>`<a class="bt" href="${u}" download>${l}</a>`;
  c.innerHTML=`<div class="deux">
    ${o(`<img src="vendeur/apercu-miniature.webp" alt="${T("Une miniature de livre audio en espagnol")}" loading="lazy">`,T("Miniatures de livres audio"),T("Neuf langues, avec le titre, la couverture et le drapeau. Prêtes pour YouTube."),`<a class="bt" href="vendeur/miniature.html">${T("Ouvrir le générateur")}</a>`)}
    ${o(`<img class="logo" src="vendeur/logo-promet.png" alt="${T("Logo PROMET")}" loading="lazy">`,T("Logo PROMET"),T("Grand format, pour vos vidéos et votre photo de profil."),tel("vendeur/logo-promet.png",T("Télécharger le logo")))}
    ${o(`<img src="vendeur/apercu-intro.webp" alt="${T("Image de l’intro")}" loading="lazy">`,T("Intro de livre audio"),T("27 secondes, 1920 × 1080, son compris. En français."),tel(KIT+"intro-livre-audio.mp4",T("Télécharger, {0} Mo",126)))}
    ${o(`<img src="vendeur/apercu-pub.webp" alt="${T("Image de la pub")}" loading="lazy">`,T("Pub PROMET"),T("24 secondes, 1920 × 1080, son compris. En français."),tel(KIT+"pub-promet.mp4",T("Télécharger, {0} Mo",113)))}</div>
  <section class="bloc"><h2>${T("Quelques idées")}</h2><ul class="astuces">${[[T("Un compte, un sujet."),T("Un seul livre, un seul thème ou une seule langue. Le public comprend tout de suite pourquoi vous suivre.")],[T("Le code à l’écran."),T("Dans la vidéo, dans la légende et dans la bio. Le lien copié depuis « Mes codes » l’applique tout seul.")],[T("D’autres langues."),T("Faites traduire un texte ancien par Claude, puis lisez-le avec Qwen. Évitez les traductions récentes : elles sont protégées.")],[T("Voix et images par IA."),T("TikTok et YouTube demandent de le signaler avec leur étiquette. Cochez-la en publiant.")],[T("Petite réduction, gros gain."),T("À −10 %, PLUS 1 an vous rapporte {0}. À −70 %, {1}.",euro(V.partage(V.prix("plus_year",10)).vendeur),euro(V.partage(V.prix("plus_year",70)).vendeur))],[T("Mention obligatoire."),T("Écrivez « Collaboration commerciale » sur chaque publication qui montre votre code.")]].map(([a,b])=>`<li><strong>${a}</strong><span>${b}</span></li>`).join("")}</ul></section>
  <div class="bande"><div><strong>${T("Revoir le guide")}</strong><span>${T("Le fonctionnement, en neuf images.")}</span></div><button class="bt" type="button" data-guide>${T("Ouvrir le guide")}</button></div>`;
  $("[data-guide]").onclick=()=>leGuide(false);
}
let large=innerWidth,tr;addEventListener("resize",()=>{clearTimeout(tr);tr=setTimeout(()=>{if(innerWidth!==large){large=innerWidth;if(vueEnCours==="bord"&&onglet==="accueil")dessiner()}},200)});
demarrer();
