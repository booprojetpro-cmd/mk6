// Langues de l'espace vendeur (affiliation.html, vendeur.html, vendeur/miniature.html).
// Le français reste écrit dans les pages : T("phrase française") rend la traduction de vendeur/langues/{code}.json, ou le français si elle manque.
// Dans le HTML : data-t traduit le contenu, data-ta="placeholder,aria-label" traduit des attributs.
// Ajouter une langue : une ligne dans LANGUES et son fichier JSON. Changer une phrase : la changer aussi dans chaque JSON, puis augmenter VERSION.
(()=>{
  const VERSION=1,CLE="promet.vendeur.langue",html=document.documentElement;
  // code : [nom, pays affichés, format des dates et des montants, code Firebase, « Langue »]
  const LANGUES={
    en:["English","Ghana, Nigeria, Kenya, Philippines","en-GB","en","Language"],
    tl:["Filipino","Pilipinas","fil-PH","fil","Wika"],
    th:["ไทย","ประเทศไทย","th-TH-u-ca-gregory-nu-latn","th","ภาษา"],
    id:["Bahasa Indonesia","Indonesia","id-ID","id","Bahasa"],
    vi:["Tiếng Việt","Việt Nam","vi-VN","vi","Ngôn ngữ"],
    hi:["हिन्दी","भारत","hi-IN-u-nu-latn","hi","भाषा"],
    es:["Español","América Latina, España","es-ES","es","Idioma"],
    pt:["Português","Brasil, Angola, Moçambique","pt-BR","pt_BR","Idioma"],
    fr:["Français","France, Bénin, Madagascar","fr-FR","fr","Langue"]
  };
  const lire=()=>{try{return localStorage.getItem(CLE)}catch{return null}};
  const net=t=>String(t).replace(/(?:&nbsp;|[\s\u00a0\u202f])+/g," ").trim();
  let code=lire(),dico={},fini;if(!LANGUES[code])code="";
  const manque=new Set();
  const T=(fr,...v)=>{const k=net(fr);let s=dico[k];if(s===undefined){if(code&&code!=="fr"&&k)manque.add(k);s=fr}return v.length?s.replace(/\{(\d)\}/g,(m,i)=>v[i]??m):s};
  const pret=new Promise(r=>{fini=r});

  const style=document.createElement("style");
  style.textContent=`html.lg-attend main,html.lg-attend .pied{visibility:hidden}
.lg-bt{order:1;display:flex;margin-left:auto;align-items:center;gap:9px;height:44px;padding:0 15px;border:0;background:rgb(var(--nuit));color:#fff;font-size:15px;font-weight:620;cursor:pointer}.lg-bt:hover{background:#fff;color:#0b0d14}
.barre:has(.fermer) .lg-bt{margin-right:52px}.barre .sortir{position:static;order:2;min-height:44px;margin-left:8px;background:rgb(var(--nuit))}.barre .sortir:hover{background:#fff}
.lg-bt svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.7}
.lg-fond{position:fixed;z-index:50;inset:0;display:grid;padding:20px;overflow:auto;overscroll-behavior:contain;background:rgba(var(--nuit),.86)}
.lg-boite{position:relative;width:min(700px,100%);margin:auto;padding:36px 36px 38px;background:#fff;color:#0b0d14}
.lg-boite h2{margin:0;padding-right:40px;font-size:clamp(26px,3.4vw,36px);font-weight:690;line-height:1.1;letter-spacing:-.035em}.lg-boite p{margin:8px 0 0;color:#5b606d;font-size:16px}
.lg-liste{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:26px}
.lg-liste button{display:flex;flex-direction:column;justify-content:center;min-height:84px;padding:12px 16px;border:0;background:#eef0f4;color:#0b0d14;text-align:left;cursor:pointer}.lg-liste strong{font-size:18px;font-weight:680;line-height:1.35}.lg-liste span{margin-top:2px;color:#5b606d;font-size:13.5px;line-height:1.35}
.lg-liste button:hover,.lg-liste button.on{background:var(--ac);color:#fff}.lg-liste button:hover span,.lg-liste button.on span{color:#fff}.lg-boite :focus-visible{outline-color:var(--ac)}
.lg-x{position:absolute;top:22px;right:22px;display:grid;place-items:center;width:44px;height:44px;border:0;background:none;color:#0b0d14;cursor:pointer}.lg-x svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
html:not(.lg-fr) .pied nav>div:not(:last-child),html:not(.lg-fr) .pied a:not([data-t]){display:none}
html:is(.lg-th,.lg-hi,.lg-vi) :is(h1,h2,.gros){letter-spacing:-.01em!important;line-height:1.3!important}html:is(.lg-th,.lg-hi) :is(p,li,span,strong,button,label){letter-spacing:0}
@media(max-width:600px){.lg-bt{padding:0 12px}.barre:has(.sortir:not([hidden])) .lg-bt span{display:none}.lg-fond{padding:12px}.lg-boite{padding:26px 18px 20px}.lg-liste{grid-template-columns:1fr 1fr;gap:6px;margin-top:20px}.lg-liste button{min-height:74px;padding:10px 13px}.lg-liste strong{font-size:16.5px}.lg-liste span{font-size:12.5px}.lg-x{top:14px;right:10px}}`;
  document.head.append(style);

  function appliquer(){
    html.lang=LANGUES[code][3].replace("_","-");html.classList.add(`lg-${code}`);
    if(code!=="fr"){
      document.querySelectorAll("[data-t]").forEach(e=>{e.innerHTML=T(e.innerHTML)});
      document.querySelectorAll("[data-ta]").forEach(e=>e.dataset.ta.split(",").forEach(a=>e.setAttribute(a,T(e.getAttribute(a)))));
    }
    const b=document.querySelector(".lg-bt");if(b){b.querySelector("span").textContent=LANGUES[code][0];b.setAttribute("aria-label",`${LANGUES[code][4]} : ${LANGUES[code][0]}`)}
    html.classList.remove("lg-attend");fini(code);
  }
  async function charger(){
    if(code!=="fr")for(let i=0;i<3;i++){
      try{const r=await fetch(`/vendeur/langues/${code}.json?v=${VERSION}`);if(!r.ok)throw new Error(r.status);dico=await r.json();break}
      catch(e){console.warn("Langue",code,e);await new Promise(r=>setTimeout(r,600))}
    }
    appliquer();
  }
  // Sans langue choisie, la fenêtre n'a ni croix ni échappement. Ensuite, elle s'ouvre avec le bouton du haut.
  function ouvrir(){
    if(document.querySelector(".lg-fond"))return;
    const avant=document.activeElement,f=document.createElement("div");f.className="lg-fond";
    const sienne=(navigator.languages||[navigator.language||""]).map(l=>l.toLowerCase().split("-")[0]).map(l=>l==="fil"?"tl":l).find(l=>LANGUES[l]);
    const ordre=Object.keys(LANGUES).sort((a,b)=>(b===sienne)-(a===sienne));
    f.innerHTML=`<div class="lg-boite" role="dialog" aria-modal="true" aria-labelledby="lg-titre"><h2 id="lg-titre">Choose your language</h2><p lang="fr">Choisissez votre langue</p>${code?`<button class="lg-x" type="button" aria-label="${T("Fermer")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`:""}<div class="lg-liste">${ordre.map(k=>`<button type="button" data-lg="${k}" lang="${LANGUES[k][3].replace("_","-")}" class="${k===code?"on":""}"><strong>${LANGUES[k][0]}</strong><span>${LANGUES[k][1]}</span></button>`).join("")}</div></div>`;
    const autres=[...document.body.children].filter(e=>!e.inert),defile=html.style.overflow;
    const fermer=()=>{f.remove();autres.forEach(e=>{e.inert=false});html.style.overflow=defile;removeEventListener("keydown",clavier);avant?.focus?.({preventScroll:true})};
    const clavier=e=>{if(e.key==="Escape"&&code)fermer()};
    autres.forEach(e=>{e.inert=true});html.style.overflow="hidden";document.body.append(f);addEventListener("keydown",clavier);
    f.onclick=e=>{
      if(code&&(e.target===f||e.target.closest(".lg-x")))return fermer();
      const b=e.target.closest("[data-lg]");if(!b)return;const k=b.dataset.lg,premier=!code;if(k===code)return fermer();
      try{localStorage.setItem(CLE,k)}catch{}
      if(premier){code=k;html.classList.add("lg-attend");fermer();void charger()}else location.reload();
    };
    (f.querySelector(".on")||f.querySelector("[data-lg]")).focus({preventScroll:true});
  }
  window.PROMET_LANGUE={T,pret,ouvrir,manque,get code(){return code},get nom(){return LANGUES[code]?.[0]||""},get format(){return LANGUES[code]?.[2]||"fr-FR"},get firebase(){return LANGUES[code]?.[3]||"fr"},
    euro(c){const d=c%100?2:0;return code==="fr"||!code?`${new Intl.NumberFormat("fr-FR",{minimumFractionDigits:d,maximumFractionDigits:2}).format(c/100)} €`:new Intl.NumberFormat(LANGUES[code][2],{style:"currency",currency:"EUR",minimumFractionDigits:d,maximumFractionDigits:2}).format(c/100)}};
  if(code)html.classList.add("lg-attend");
  const debut=()=>{
    const b=document.createElement("button");b.type="button";b.className="lg-bt";b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.600 6 3.600 9s-.6 6-3.600 9c-3-3-3.600-6-3.600-9s.6-6 3.600-9z"/></svg><span>Language</span>`;
    b.onclick=ouvrir;document.querySelector(".barre").append(b);if(code)void charger();else ouvrir();
  };
  document.readyState==="loading"?addEventListener("DOMContentLoaded",debut):debut();
})();
