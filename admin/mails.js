// Les mails que les missions proposent : contenus, rendu en page et en texte.
export const SITE="https://editionspromet.fr/";
export const CONTACT="editionspromet@protonmail.com";
const APP=SITE+"app.html",RED="#d6301f";
/* d : {b (premier livre), books, nb, free, plus, pro:{now,old,off,month}} */
const one={books:1},none={books:0};
const bookUrl=b=>`${APP}#livre-${b.id}`;
const line1=t=>{const s=String(t||"").split(/(?<=[.!?])\s+/);return s[0]||""};
const some=(list,n=3)=>list.slice(0,n).map(b=>`« ${b.title} »`).join(", ").replace(/, ([^,]*)$/," et $1");
export const MAILS=[
  {id:"bienvenue",...one,make:d=>({
    subjects:["Bienvenue chez PROMET","Votre premier livre vous attend","Votre bibliothèque est ouverte"],pre:"Choisissez votre premier livre, il est offert.",
    visual:{img:"temple"},title:"Votre bibliothèque est ouverte",
    body:["Bienvenue chez PROMET. Votre compte est prêt.","Chaque mois, vous recevez un ticket. Un ticket, c’est un livre de votre choix qui entre dans votre bibliothèque et n’en sort plus : à lire, à écouter quand l’audio existe, à télécharger en PDF.",`Vous avez aussi ${d.free} livres en accès libre dès maintenant.`],
    cta:["Choisir mon premier livre",APP],after:`Une idée pour commencer : « ${d.b.title} », de ${d.b.author}.`})},
  {id:"prospect",...one,make:d=>({
    subjects:["Votre livre vous attend encore","Il ne manque qu’une étape","Un livre offert chaque mois"],pre:"Le compte est gratuit, et le premier livre aussi.",
    visual:{covers:[d.b]},title:"Votre livre vous attend",
    body:["Vous avez laissé votre adresse sur PROMET, mais votre compte n’est pas encore créé.","Il est gratuit et prend une minute. Vous recevez tout de suite un ticket, pour garder un livre de votre choix pour toujours. Puis un autre chaque mois."],
    cta:["Créer mon compte gratuit",APP],after:"Aucune carte bancaire n’est demandée."})},
  {id:"relance-30",books:3,make:d=>({
    subjects:["Votre bibliothèque est toujours là","Des livres sont arrivés depuis votre passage"],pre:"Vos livres n’ont pas bougé, et un nouveau ticket vous attend.",
    visual:{covers:d.books},title:"Vos livres n’ont pas bougé",
    body:["Cela fait un moment. Votre bibliothèque, elle, est toujours à sa place.","Vos tickets du mois sont disponibles. Vous pouvez garder un nouveau livre dès aujourd’hui.",`Trois idées : ${some(d.books)}.`],cta:["Revenir à ma bibliothèque",APP]})},
  {id:"pas-fini",...one,make:d=>({
    subjects:["La suite vous attend","Votre page est gardée"],pre:"Votre page est gardée. Il suffit de rouvrir le livre.",
    visual:{covers:[d.b]},title:"La suite vous attend",
    body:["Vous avez commencé un livre sur PROMET, et il n’est pas terminé.","Votre page est gardée. Le livre s’ouvre exactement là où vous l’avez laissé, sur votre téléphone comme sur votre ordinateur."],cta:["Reprendre ma lecture",APP]})},
  {id:"fin-bientot",...none,make:d=>({
    subjects:["Votre formule se termine bientôt","Prolongez sans interruption"],pre:"Rien ne sera prélevé : c’est vous qui décidez.",
    visual:{img:"temple"},title:"Votre formule se termine bientôt",
    body:["Votre formule arrive à sa fin. Rien ne sera prélevé automatiquement, c’est vous qui décidez.","Si vous prolongez maintenant, la nouvelle période s’ajoute à la suite : vous ne perdez aucun jour.","Dans tous les cas, les livres que vous possédez restent à vous."],
    offer:{label:"PLUS · 1 an",...d.plus,note:d.plus.month},cta:["Prolonger ma formule",APP+"#offres"]})},
  {id:"fin",...none,make:d=>({
    subjects:["Vos livres sont toujours à vous","On continue ensemble ?"],pre:"Votre compte est repassé en FREE. Vos livres n’ont pas bougé.",
    visual:{img:"plus"},title:"On continue ensemble ?",
    body:["Votre formule est terminée et votre compte est repassé en FREE. Les livres que vous avez gardés sont toujours dans votre bibliothèque.","Vous pouvez reprendre quand vous voulez, avec 5 nouveaux livres par mois et sans publicité."],
    offer:{label:"PLUS · 1 an",...d.plus,note:d.plus.month},cta:["Reprendre PLUS",APP+"#offres"]})},
  {id:"selection",books:4,make:d=>({
    subjects:["Quatre livres pour ce mois-ci","Que lire ce mois-ci ?","La sélection PROMET"],pre:some(d.books,4),
    visual:{covers:d.books},title:"Que lire ce mois-ci ?",
    body:["Nous avons choisi ces livres pour vous.",...d.books.map(b=>`« ${b.title} », ${b.author}. ${line1(b.synopsis)}`)],cta:["Voir les livres",APP]})},
  {id:"vers-plus",books:3,make:d=>({
    subjects:["Cinq livres par mois au lieu d’un","Et si vous en gardiez cinq ?"],pre:`${d.plus.now} pour 1 an, payé une seule fois.`,
    visual:{covers:d.books},title:"Cinq livres par mois au lieu d’un",
    body:["Avec FREE, vous gardez un livre par mois. Avec PLUS, vous en gardez cinq, et la publicité disparaît.","Au bout d’un an, cela fait 60 livres dans votre bibliothèque, à vous pour toujours, avec leur PDF.","Vous payez une seule fois. Il n’y a ni abonnement, ni prélèvement."],
    offer:{label:"PLUS · 1 an",...d.plus,note:d.plus.month},cta:["Passer à PLUS",APP+"#offres"]})},
  {id:"vers-pro",books:4,make:d=>({
    subjects:["Et si vous ne comptiez plus ?","Tout le catalogue, sans limite"],pre:`Les ${d.nb} livres du catalogue, ouverts en permanence.`,
    visual:{covers:d.books},title:"Et si vous ne comptiez plus ?",
    body:["Avec PLUS, vous choisissez 5 livres par mois. Avec PRO, vous n’avez plus à choisir.",`Les ${d.nb} livres du catalogue sont ouverts, en lecture et en audio quand il existe. Et vous en gardez 10 par mois pour toujours.`],
    offer:{label:"PRO · 1 an",...d.pro,note:d.pro.month},cta:["Passer à PRO",APP+"#offres"]})},
  {id:"cadeau-recu",...none,make:d=>({
    subjects:["Un cadeau vous attend","Quelqu’un vous offre un an de lecture"],pre:"Connectez-vous avec cette adresse, il s’activera tout seul.",
    visual:{img:"cadeau"},title:"Un cadeau vous attend",body:["Quelqu’un vous offre un an de lecture sur PROMET.","Connectez-vous avec l’adresse qui a reçu ce mail. Votre cadeau s’activera tout seul."],cta:["Ouvrir mon cadeau",APP]})}
];

// ---------- Les fêtes ----------
/* f : {e (la fête), fin ("25 décembre"), offres:[{label,now,old,off}], code} */
const FETES={
  hiver:{sujets:["Les soldes d’hiver ont commencé","Un an de lecture en solde"],titre:"Les soldes d’hiver",texte:["Un an de PLUS ou de PRO coûte moins cher jusqu’au {fin}.","Vous payez une seule fois. Il n’y a ni abonnement, ni prélèvement, et les livres que vous gardez restent à vous."]},
  valentin:{sujets:["Pour quelqu’un qui aime lire","Un cadeau de Saint-Valentin qui dure"],titre:"Offrez des histoires",texte:["Jusqu’au {fin}, la carte cadeau d’un an et les formules à vie sont moins chères.","La carte est prête dès le paiement, avec votre mot, à imprimer ou à envoyer."],offrir:true},
  paques:{sujets:["Un week-end pour lire","Pâques chez PROMET"],titre:"Un long week-end pour lire",texte:["Jusqu’au {fin}, un an de PLUS ou de PRO est moins cher.","De quoi remplir votre bibliothèque pour toute l’année, en un seul paiement."]},
  livre:{sujets:["La fête du livre","C’est la Journée mondiale du livre"],titre:"La fête du livre",texte:["Le 23 avril est la Journée mondiale du livre. Nous la fêtons toute la semaine.","Jusqu’au {fin}, un mois de PLUS ou de PRO est moins cher. C’est le bon moment pour essayer."]},
  meres:{sujets:["Pour la fête des mères","Offrez-lui du temps pour lire"],titre:"Offrez-lui du temps pour lire",texte:["Un an de lecture, à son nom, avec votre mot. Jusqu’au {fin}, la carte cadeau est moins chère.","Elle est prête dès le paiement, à imprimer ou à envoyer."],offrir:true},
  peres:{sujets:["Pour la fête des pères","Une bibliothèque pour toujours"],titre:"Une bibliothèque pour toujours",texte:["Jusqu’au {fin}, PLUS et PRO à vie sont moins chers.","Un seul paiement, et la bibliothèque reste ouverte pour toujours."]},
  ete:{sujets:["Les soldes d’été ont commencé","Vos lectures de l’été"],titre:"Les soldes d’été",texte:["Un an de PLUS ou de PRO coûte moins cher jusqu’au {fin}.","Téléchargez vos livres en PDF avant de partir : ils se lisent ensuite sans réseau."]},
  rentree:{sujets:["Les livres de la rentrée","Bonne rentrée"],titre:"Bonne rentrée",texte:["Jusqu’au {fin}, un an de PLUS ou de PRO est moins cher.","Les grands classiques étudiés en classe sont dans le catalogue. Étudiant ? PLUS est offert pendant 6 mois, sur justificatif."]},
  halloween:{sujets:["Des livres pour frissonner","Halloween chez PROMET"],titre:"Des livres pour frissonner",texte:["Fantômes, monstres et maisons vides : c’est la saison.","Jusqu’au {fin}, un mois de PLUS ou de PRO est moins cher. De quoi tenir plusieurs nuits."]},
  blackfriday:{sujets:["Black Friday chez PROMET","Notre plus grosse remise de l’année"],titre:"Black Friday",texte:["C’est notre plus grosse remise de l’année sur un an de PLUS ou de PRO.","Elle s’arrête le {fin} au soir."]},
  noel:{sujets:["Un an de lecture sous le sapin","Le cadeau prêt en une minute"],titre:"Un an de lecture sous le sapin",texte:["Jusqu’au {fin}, la carte cadeau et les formules à vie sont moins chères.","Pas de livraison à attendre : la carte cadeau est prête dès le paiement, à votre nom, à imprimer ou à envoyer."],offrir:true}
};
export function mailFete({e:fete,fin,offres,code},dernier=false){
  const F=FETES[fete.id],url=`${APP}?code=${encodeURIComponent(code)}${F.offrir&&!fete.remises.life?"#boutique":"#offres"}`,mots=F.texte.map(t=>t.replace("{fin}",fin));
  const m=dernier?{subjects:[`${fete.nom} : c’est bientôt fini`,`Jusqu’au ${fin} au soir`],pre:`Les prix redeviennent normaux après le ${fin}.`,title:`Jusqu’au ${fin}`,body:[`${fete.nom} se termine le ${fin} au soir. Après, les prix redeviennent normaux.`,mots[1]]}:{subjects:F.sujets,pre:mots[0],title:F.titre,body:mots};
  m.body=[...m.body,"Le code ci-dessous enlève encore 10 % au moment de payer, une fois par compte."];
  return {...m,subject:m.subjects[0],visual:{img:`fete-${fete.affiche}`},offers:offres,code,cta:[F.offrir?"Préparer mon cadeau":"Voir les offres",url],after:`Le code s’applique tout seul si vous passez par le bouton. Il est valable jusqu’au ${fin} inclus.`};
}

// ---------- Rendu en code HTML (tableaux et styles en ligne : lisible partout) ----------
const e=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const SANS="-apple-system,BlinkMacSystemFont,'Helvetica Neue',Helvetica,Arial,sans-serif",DISP="Anton,Impact,'Arial Narrow Bold',Arial,sans-serif";
export const mailCover=b=>`couverture/mail/${encodeURIComponent(b.cover.replace(/\.[a-z]+$/i,""))}.jpg`;
export function mailInner(m,{base=SITE,theme="noir"}={}){
  const dark=theme==="noir",bg=dark?"#0a0a0a":"#ffffff",fg=dark?"#ffffff":"#0a0a0a",mute=dark?"#b9b9b9":"#555555",rule=dark?"#3a3a3a":"#d9d9d9",out=dark?"#000000":"#efefef";
  const row=(html,pad="0 48px")=>`<tr><td class="p" style="padding:${pad}">${html}</td></tr>`;
  const P=(t,c=fg,s=17)=>`<p style="margin:0 0 18px;font-family:${SANS};font-size:${s}px;line-height:1.6;color:${c}">${t}</p>`;
  const link=h=>e(h);let r="";
  r+=row(`<a href="${SITE}" style="text-decoration:none"><img src="${base}assets/mail/logo-${dark?"blanc":"noir"}.png" width="150" alt="PROMET" style="display:block;width:150px;height:auto;border:0;font-family:${DISP};font-size:24px;color:${fg}"></a>`,"36px 48px 30px");
  if(m.visual?.img)r+=`<tr><td style="padding:0"><a href="${link(m.cta[1])}"><img src="${base}assets/mail/${m.visual.img}.jpg" width="600" alt="" style="display:block;width:100%;max-width:600px;height:auto;border:0"></a></td></tr>`;
  else if(m.visual?.covers?.length){
    const n=m.visual.covers.length,w=n===1?250:n===2?200:n===3?156:118;
    r+=`<tr><td class="p" align="center" style="padding:${n===1?"10px 48px 6px":"10px 40px 6px"}"><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr>${m.visual.covers.map(b=>`<td class="cv" style="padding:0 ${n===1?0:6}px"><a href="${APP}#livre-${b.id}"><img src="${base}${mailCover(b)}" width="${w}" alt="${e(b.title)}" style="display:block;width:${n===1?`${w}px`:"100%"};max-width:${w}px;height:auto;border:1px solid ${rule};font-family:${SANS};font-size:13px;color:${mute}"></a></td>`).join("")}</tr></table></td></tr>`;
  }
  if(m.kicker)r+=row(`<p style="margin:0 0 -18px;font-family:${SANS};font-size:15px;font-weight:700;color:${mute}">${e(m.kicker)}</p>`,"36px 48px 0");
  r+=row(`<h1 class="t" style="margin:0;font-family:${DISP};font-weight:400;font-size:46px;line-height:56px;text-transform:uppercase;color:${fg}">${e(m.title)}</h1>`,"34px 48px 22px");
  r+=row(m.body.map(t=>P(e(t))).join(""),"0 48px 8px");
  (m.offers||[m.offer]).filter(Boolean).forEach((of,i,l)=>r+=row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:2px solid ${fg};border-bottom:2px solid ${fg}"><tr><td style="padding:18px 0;font-family:${SANS};font-size:16px;line-height:1.4;font-weight:700;color:${fg}">${e(of.label)}${of.note?`<br><span style="font-size:14px;font-weight:400;color:${mute}">${e(of.note)}</span>`:""}</td><td align="right" style="padding:18px 0;font-family:${SANS};white-space:nowrap;color:${fg}">${of.old?`<span style="font-size:16px;color:${mute};text-decoration:line-through">${e(of.old)}</span>&nbsp; `:""}<span style="font-size:30px;font-weight:800">${e(of.now)}</span>${of.off?`&nbsp; <span style="background:${RED};color:#ffffff;font-size:14px;font-weight:700;padding:4px 7px">${e(of.off)}</span>`:""}</td></tr></table>`,i<l.length-1?"0 48px 0":"6px 48px 26px"));
  if(m.code)r+=row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="${fg}" style="background:${fg};padding:24px 16px"><p style="margin:0 0 6px;font-family:${SANS};font-size:14px;color:${bg}">Votre code</p><p style="margin:0;font-family:${DISP};font-size:34px;line-height:42px;color:${bg}">${e(m.code)}</p></td></tr></table>`,"6px 48px 26px");
  r+=row(`<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${fg}" style="background:${fg}"><a href="${link(m.cta[1])}" style="display:inline-block;padding:18px 32px;font-family:${SANS};font-size:17px;font-weight:800;color:${bg};text-decoration:none">${e(m.cta[0])}</a></td></tr></table>`,"6px 48px 30px");
  if(m.after)r+=row(P(e(m.after),mute,15),"0 48px 12px");
  r+=row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${rule}"><tr><td style="padding:22px 0 0;font-family:${SANS};font-size:13px;line-height:1.7;color:${mute}">Éditions PROMET · <a href="${SITE}" style="color:${mute}">editionspromet.fr</a> · <a href="mailto:${CONTACT}" style="color:${mute}">${CONTACT}</a><br><a href="${SITE}desinscription.html" style="color:${mute}">Ne plus recevoir ces mails</a></td></tr></table>`,"10px 48px 40px");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${out}" style="background:${out}"><tr><td align="center" class="o" style="padding:28px 12px"><table role="presentation" class="w" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${bg}" style="width:600px;max-width:600px;background:${bg}">${r}</table></td></tr></table>`;
}
export function mailHtml(m,opt={}){
  const out=(opt.theme||"noir")==="noir"?"#000000":"#efefef";
  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${e(m.subject)}</title>
<style>@font-face{font-family:Anton;src:url(${opt.base||SITE}assets/anton.woff2) format("woff2")}
body{margin:0;padding:0;-webkit-text-size-adjust:100%}
@media(max-width:620px){.w{width:100%!important}.o{padding:0!important}.p{padding-left:24px!important;padding-right:24px!important}.t{font-size:36px!important;line-height:45px!important}.cv{padding:0 3px!important}}</style></head>
<body style="margin:0;padding:0;background:${out}"><div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:${out}">${e(m.pre)}${"&nbsp;&zwnj;".repeat(60)}</div>
${mailInner(m,opt)}
</body></html>`;
}
export function mailText(m){
  return [m.title.toLocaleUpperCase("fr-FR"),...m.body,(m.offers||[m.offer]).filter(Boolean).map(of=>`${of.label} : ${of.now}${of.old?` au lieu de ${of.old}`:""}${of.note?` (${of.note})`:""}`).join("\n"),m.code?`Votre code : ${m.code}`:"",`${m.cta[0]} : ${m.cta[1].replace(/^mailto:/,"")}`,m.after||"",`Éditions PROMET\neditionspromet.fr\n${CONTACT}\nNe plus recevoir ces mails : ${SITE}desinscription.html`].filter(Boolean).join("\n\n");
}
