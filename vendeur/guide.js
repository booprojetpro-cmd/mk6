// Guide du vendeur : neuf écrans, un dessin chacun. Les dessins sont faits ici, en SVG.
const {T}=window.PROMET_LANGUE;
const E="#0b1626",M="#17345c",B="#2b6f86",R="#d8412f",J="#f2b632",C="#fbf3df",P="#f0c3a8",V="#4f7a3a",W="#fff";
const svg=(fond,d)=>`<svg viewBox="0 0 480 400" role="img" aria-hidden="true" style="background:${fond}" fill="none" stroke="${E}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`;
const txt=(x,y,t,s=24,f=E,o="",max=0)=>`<text ${max?`data-max="${max}" `:""}x="${x}" y="${y}" font-size="${s}" font-weight="750" fill="${f}" stroke="none" text-anchor="middle" letter-spacing="-.5" ${o}>${t}</text>`;
const piece=(x,y,r=26)=>`<ellipse cx="${x}" cy="${y+7}" rx="${r}" ry="${r*.42}" fill="#c98d14"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.42}" fill="${J}"/>`;
const pile=(x,y,n,r)=>Array.from({length:n},(_,i)=>piece(x,y-i*13,r)).join("");

// Une fonction par dessin : les mots sont traduits au moment où il s'affiche.
const DESSINS={
  // Une pièce coupée en deux
  moitie:()=>svg("#8fc3d1",`<path d="M0 318h480v82H0z" fill="${B}" stroke="none"/><path d="M0 318h480"/>
    <g transform="translate(-14 -4)"><path d="M232 52a140 140 0 0 0 0 280l-18-47 23-46-25-47 25-47-23-46z" fill="${J}"/>${txt(154,186,T("VOUS"),21,E,"",84)}${txt(154,222,"50 %",33)}</g>
    <g transform="translate(20 -14) rotate(6 290 190)"><path d="M248 52a140 140 0 0 1 0 280l-18-47 23-46-25-47 25-47-23-46z" fill="${C}"/>${txt(318,186,"PROMET",20)}${txt(318,222,"50 %",33)}</g>`),
  // Un billet avec le code et la réglette de réduction
  code:()=>svg("#f0c3a8",`<g transform="rotate(-5 240 160)"><path d="M64 84h352v44a24 24 0 0 0 0 48v44H64v-44a24 24 0 0 0 0-48z" fill="${W}"/><path d="M322 92v120" stroke-dasharray="3 13"/>${txt(193,142,T("CODE PROMO"),17,B,"",230)}${txt(193,182,"CULTURE20",36)}<g transform="rotate(90 369 152)">${txt(369,163,"−20 %",31,R)}</g></g>
    <path d="M78 310h324" stroke-width="12" stroke="${E}"/><path d="M78 310h118" stroke-width="12" stroke="${R}"/><circle cx="196" cy="310" r="21" fill="${C}"/>${txt(84,358,"0 %",19)}${txt(396,358,"70 %",19)}`),
  // Un téléphone qui filme un livre
  video:()=>svg("#f2b632",`<g transform="rotate(4 240 200)"><rect x="142" y="26" width="196" height="352" rx="26" fill="${E}"/><rect x="155" y="40" width="170" height="324" rx="14" fill="${B}"/>
    <path d="M155 262c50-26 110-26 170 0v88a14 14 0 0 1-14 14H169a14 14 0 0 1-14-14z" fill="${V}"/>
    <path d="M186 130l56 16v104l-56-16z" fill="${C}"/><path d="M298 130l-56 16v104l56-16z" fill="${W}"/><path d="M200 158l28 8M200 180l28 8M284 158l-28 8M284 180l-28 8M284 202l-28 8M200 202l28 8" stroke-width="4"/>
    <rect x="172" y="62" width="136" height="42" fill="${R}"/>${txt(240,91,"CULTURE20",21,W)}</g>
    <g transform="translate(366 128)"><path d="M0 24C-26 4-34-16-18-27-8-33 0-26 0-18c0-8 8-15 18-9C34-16 26 4 0 24z" fill="${R}"/></g><g transform="translate(396 218) scale(.7)"><path d="M0 24C-26 4-34-16-18-27-8-33 0-26 0-18c0-8 8-15 18-9C34-16 26 4 0 24z" fill="${W}"/></g>
    <path d="M62 138l44 26-44 26z" fill="${W}"/><path d="M58 250h54M58 274h34"/>`),
  // Le tableau de bord qui monte
  ventes:()=>svg("#9fc9a4",`<rect x="56" y="54" width="368" height="250" fill="${W}"/><path d="M56 96h368"/><circle cx="80" cy="75" r="6" fill="${R}"/><circle cx="102" cy="75" r="6" fill="${J}"/>
    ${[[92,232],[138,212],[184,222],[230,180],[276,190],[322,146],[368,118]].map(([x,y],i)=>`<rect x="${x-14}" y="${y}" width="32" height="${282-y}" fill="${i===6?R:B}"/>`).join("")}<path d="M74 282h332"/>
    <g transform="translate(36 112) rotate(-3)"><rect x="0" y="0" width="196" height="62" fill="${E}"/>${txt(98,40,T("+ 35 € pour vous"),21,W,"",172)}</g>
    <path d="M190 304v34h100v-34" fill="${C}"/><path d="M142 340h196"/>`),
  // Un virement : la banque et les pièces
  paiement:()=>svg("#d9e2ee",`<path d="M0 336h480v64H0z" fill="${V}" stroke="none"/><path d="M0 336h480"/>
    <path d="M52 142L158 78l106 64z" fill="${R}"/><path d="M60 142h196v22H60z" fill="${C}"/>${[80,128,176,224].map(x=>`<path d="M${x-9} 164h20v120h-20z" fill="${W}"/>`).join("")}<path d="M50 284h216v24H50zM38 308h240v28H38z" fill="${C}"/><circle cx="158" cy="118" r="11" fill="${J}"/>
    ${pile(330,322,5,34)}${pile(404,322,9,34)}<path d="M292 128c36-34 78-28 104 14m4-32l-3 34-33-5" stroke="${M}"/>`),
  // Un ordinateur et sa consigne
  claude:()=>svg("#e9b79b",`<rect x="86" y="62" width="308" height="206" rx="12" fill="${E}"/><rect x="102" y="78" width="276" height="174" fill="${C}"/><path d="M48 292l38-24h308l38 24v16H48z" fill="${W}"/><path d="M206 292h68"/>
    <rect x="122" y="96" width="186" height="48" fill="${W}"/>${txt(215,126,T("Écris 30 scripts"),20,E,"",168)}
    ${[0,1,2,3].map(i=>`<g transform="translate(${132+i*58} 162)"><rect width="42" height="72" rx="6" fill="${[R,B,J,V][i]}"/><path d="M15 26l14 10-14 10z" fill="${W}" stroke-width="3"/></g>`).join("")}
    <path d="M426 74v30M411 89h30M56 120v22M45 131h22" stroke="${W}"/>${txt(240,360,T("Environ 100 € par mois"),24,E,"",440)}`),
  // Un micro et ses ondes
  voix:()=>svg("#2b6f86",`<rect x="196" y="54" width="88" height="166" rx="44" fill="${C}"/><path d="M196 112h34M196 140h34M196 168h34M284 112h-34M284 140h-34M284 168h-34"/><path d="M160 150v26a80 80 0 0 0 160 0v-26M240 256v56M182 314h116" stroke="${E}" stroke-width="9"/>
    ${[[-1],[1]].map(([s])=>[46,84,58,30].map((h,i)=>`<path d="M${240+s*(118+i*26)} ${146-h}v${h*2}" stroke="${[W,J,W,J][i]}" stroke-width="12"/>`).join("")).join("")}${txt(240,362,T("Gratuit, sans limite, chez vous"),23,W,"",440)}`),
  // Des livres sous trois drapeaux
  pistes:()=>svg("#f7dfa4",`<path d="M0 330h480v70H0z" fill="${M}" stroke="none"/><path d="M0 330h480"/>
    <path d="M70 282h200v48H70z" fill="${R}"/><path d="M92 234h170v48H92z" fill="${B}"/><path d="M78 186h180v48H78z" fill="${V}"/><path d="M250 290v32M242 242v32M240 194v32" stroke="${C}"/>
    <path d="M166 186V40M310 330V96M398 330V66"/>
    <g stroke-width="4"><path d="M166 42h96v62h-96z" fill="${W}"/><path d="M166 42h32v62h-32z" fill="#1f3f92"/><path d="M230 42h32v62h-32z" fill="${R}"/>
    <path d="M310 98h-0h70v46h-70z" fill="#1f3f92"/><path d="M310 98l70 46M380 98l-70 46" stroke="${W}" stroke-width="9"/><path d="M345 98v46M310 121h70" stroke="${W}" stroke-width="15"/><path d="M345 98v46M310 121h70" stroke="${R}" stroke-width="8"/><path d="M310 98h70v46h-70z"/>
    <path d="M398 68h66v44h-66z" fill="${W}"/><path d="M398 83h66v15h-66z" fill="#1f3f92" stroke="none"/><path d="M398 97h66v15h-66z" fill="${R}" stroke="none"/><path d="M398 68h66v44h-66z"/></g>`),
  // Une publication avec sa mention
  regles:()=>svg("#c9d8b6",`<path d="M240 44l132 44v96c0 84-58 142-132 172-74-30-132-88-132-172V88z" fill="${W}"/><path d="M240 70l108 36v78c0 68-46 116-108 144z" fill="${J}" stroke="none"/><path d="M240 44l132 44v96c0 84-58 142-132 172-74-30-132-88-132-172V88z"/>
    <path d="M184 168l42 42 76-84" stroke="${E}" stroke-width="18"/><g transform="rotate(-4 240 276)"><rect x="92" y="250" width="296" height="52" fill="${E}"/>${txt(240,284,"Collaboration commerciale",21,W)}</g>`)
};

// Un mot plus long dans une autre langue est réduit pour rester dans son cadre.
function serre(dessin){dessin.querySelectorAll("text[data-max]").forEach(t=>{const l=t.getComputedTextLength(),m=+t.dataset.max;if(l>m)t.setAttribute("font-size",+t.getAttribute("font-size")*m/l)})}

export const ECRANS=[
  ["moitie","Vous vendez. Vous gardez la moitié.","Un client paie PLUS 1 an à 69,99 € : 35 € sont pour vous. PROMET s’occupe du paiement, de l’accès et du service client."],
  ["code","Créez votre code promo.","Choisissez ce que vous vendez, la réduction et le nom. Plus la réduction est petite, plus vous gagnez. Pour le client, c’est un code PROMET comme un autre."],
  ["video","Ouvrez un compte et publiez.","TikTok, YouTube, Instagram, un blog, vos amis : vous vendez comme vous voulez. Montrez le code dans la vidéo et mettez-le dans la bio."],
  ["ventes","Chaque vente s’affiche ici.","Dès qu’un client paie avec votre code, votre part apparaît dans votre tableau de bord."],
  ["paiement","Vous êtes payé par virement.","Une vente devient disponible 14 jours après l’achat. Dès 20 €, vous demandez votre virement. Il faut un numéro SIRET et un IBAN."],
  ["claude","Pour aller plus vite : Claude.","Avec un abonnement Claude Max, vous lui faites écrire les scripts, découper les vidéos et préparer des dizaines de TikTok. C’est facultatif : commencez sans, prenez-le quand vos ventes le remboursent."],
  ["voix","Des voix illimitées sur votre ordinateur.","Qwen3-TTS est un modèle de voix gratuit qui tourne en local. Demandez à Claude de l’installer, puis faites lire tous vos textes."],
  ["pistes","Trois façons de commencer.","Un compte consacré à un seul livre. Des livres audio en anglais, en russe ou dans votre langue. Ou seulement l’accès PRO à vie : une vente rapporte 274,50 €."],
  ["regles","Deux règles à respecter.","Écrivez « Collaboration commerciale » sur chaque publication : la loi l’impose. Et pas de fausse promesse, ni de compte qui se présente comme le compte officiel de PROMET."]
];
export function guide(boite,fini,{premier=true}={}){
  let i=0;
  boite.innerHTML=`<section class="guide" tabindex="-1" aria-live="polite"><div class="g-dessin"></div><div class="g-texte"><p class="g-n"></p><h1></h1><p class="g-p"></p><div class="g-bas"><button class="bt trait" type="button" data-avant>${T("Retour")}</button><button class="bt" type="button" data-apres></button></div></div><div class="g-barre"><i></i></div></section>`;
  const q=s=>boite.querySelector(s),vue=()=>{
    const [d,t,p]=ECRANS[i],bout=i===ECRANS.length-1;q(".g-dessin").innerHTML=DESSINS[d]();serre(q(".g-dessin svg"));q(".g-n").textContent=T("{0} sur {1}",i+1,ECRANS.length);q("h1").textContent=T(t);q(".g-p").textContent=T(p);
    q("[data-avant]").hidden=!i;q("[data-apres]").textContent=bout?(premier?T("Ouvrir mon tableau de bord"):T("Terminer")):T("Suivant");q(".g-barre i").style.width=`${(i+1)/ECRANS.length*100}%`;
    const g=q(".guide");g.classList.remove("entre");void g.offsetWidth;g.classList.add("entre");
  };
  const va=n=>{if(i+n<0)return;if(i+n>=ECRANS.length){removeEventListener("keydown",clavier);fini();return}i+=n;vue()};
  const clavier=e=>{if(!boite.contains(q(".guide"))){removeEventListener("keydown",clavier);return}if(e.key==="ArrowRight")va(1);if(e.key==="ArrowLeft")va(-1)};
  q("[data-avant]").onclick=()=>va(-1);q("[data-apres]").onclick=()=>va(1);addEventListener("keydown",clavier);
  let x0=0;q(".guide").addEventListener("touchstart",e=>{x0=e.touches[0].clientX},{passive:true});q(".guide").addEventListener("touchend",e=>{const d=e.changedTouches[0].clientX-x0;if(d<-50&&i<ECRANS.length-1)va(1);if(d>50)va(-1)},{passive:true});
  vue();q(".guide").focus({preventScroll:true});
}
