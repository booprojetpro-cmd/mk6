// Calendrier des offres PROMET. Le site change ses prix tout seul, tous les ans, sans aucune action.
// Utilisé par app.html (prix, page Tarifs, codes promo) et par l'administration (onglets Offres et Missions).
// Un prix barré est toujours le prix le plus bas des 30 jours d'avant l'offre, comme la loi le demande (article L112-1-1 du code de la consommation).
(()=>{
  const JOUR=86400000,ZONE="Europe/Paris";
  const horloge=new Intl.DateTimeFormat("en-GB",{timeZone:ZONE,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",second:"numeric"});
  // Heure de Paris d'un instant, rangée dans un temps UTC.
  function paris(ms){const p={};horloge.formatToParts(ms).forEach(x=>{p[x.type]=Number(x.value)});return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)}
  // Instant réel d'un jour (minuit UTC) à une heure de Paris.
  function instant(jour,heure=0){const voulu=jour+heure*3600000,a=voulu-(paris(voulu)-voulu);return voulu-(paris(a)-a)}
  const J=(a,m,j)=>Date.UTC(a,m-1,j),sem=j=>new Date(j).getUTCDay();
  const nieme=(a,m,jour,n)=>{const p=J(a,m,1);return p+((jour-sem(p)+7)%7+(n-1)*7)*JOUR};
  const dernier=(a,m,jour)=>{const d=J(a,m+1,1)-JOUR;return d-((sem(d)-jour+7)%7)*JOUR};
  function paques(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;return J(y,Math.floor(n/31),n%31+1)}
  // Dates officielles des soldes : 2e mercredi de janvier (1er si le 2e tombe après le 12) et dernier mercredi de juin (l'avant-dernier après le 28), à 8 h, pendant 4 semaines.
  function soldesHiver(a){const d=nieme(a,1,3,2);return new Date(d).getUTCDate()>12?d-7*JOUR:d}
  function soldesEte(a){const d=dernier(a,6,3);return new Date(d).getUTCDate()>28?d-7*JOUR:d}
  function fetesMeres(a){const d=dernier(a,5,0);return d===paques(a)+49*JOUR?nieme(a,6,0,1):d}

  // remises : % par formule (month, year, life) ou carte cadeau (gift). pack : durée mise en avant sur la page Tarifs.
  // Chaque fête touche d'autres durées que la fête d'avant : le prix barré reste ainsi le vrai prix plein.
  // rang : si deux fêtes se chevauchent, la plus petite valeur gagne et l'autre saute une année.
  const FETES=[
    {id:"hiver",nom:"Soldes d’hiver",code:"HIVER",ambiance:"givre",affiche:"offres",couleur:"#2f6f9f",remises:{year:30},pack:"year",rang:1,dates:a=>{const d=soldesHiver(a);return [d,d+27*JOUR]},heure:8},
    {id:"valentin",nom:"Saint-Valentin",code:"AMOUR",ambiance:"coeurs",affiche:"valentin",couleur:"#b3324f",remises:{life:15,gift:20},pack:"life",rang:2,dates:a=>[J(a,2,9),J(a,2,14)]},
    {id:"paques",nom:"Pâques",code:"PAQUES",ambiance:"petales",affiche:"paques",couleur:"#4f8a3c",remises:{year:20},pack:"year",rang:2,dates:a=>[paques(a)-3*JOUR,paques(a)+JOUR]},
    {id:"livre",nom:"Journée mondiale du livre",code:"LIRE",ambiance:"pages",affiche:"livre",couleur:"#a8741a",remises:{month:25},pack:"month",rang:3,dates:a=>[J(a,4,21),J(a,4,25)]},
    {id:"meres",nom:"Fête des mères",code:"MAMAN",ambiance:"petales",affiche:"meres",couleur:"#b0527f",remises:{gift:20},pack:"year",rang:2,dates:a=>[fetesMeres(a)-7*JOUR,fetesMeres(a)]},
    {id:"peres",nom:"Fête des pères",code:"PAPA",ambiance:"lucioles",affiche:"peres",couleur:"#3d5a80",remises:{life:15},pack:"life",rang:2,dates:a=>[nieme(a,6,0,3)-6*JOUR,nieme(a,6,0,3)]},
    {id:"ete",nom:"Soldes d’été",code:"ETE",ambiance:"lucioles",affiche:"ete",couleur:"#1f7a8c",remises:{year:30},pack:"year",rang:1,dates:a=>{const d=soldesEte(a);return [d,d+27*JOUR]},heure:8},
    {id:"rentree",nom:"La rentrée",code:"RENTREE",ambiance:"feuilles",affiche:"rentree",couleur:"#b8601c",remises:{year:20},pack:"year",rang:2,dates:a=>[J(a,9,1),J(a,9,14)]},
    {id:"halloween",nom:"Halloween",code:"FRISSON",ambiance:"chauves",affiche:"halloween",couleur:"#5b4a8a",remises:{month:25},pack:"month",rang:2,dates:a=>[J(a,10,26),J(a,10,31)]},
    {id:"blackfriday",nom:"Black Friday",code:"BLACK",ambiance:"etincelles",affiche:"blackfriday",couleur:"#14161c",remises:{year:35},pack:"year",rang:1,dates:a=>{const v=nieme(a,11,4,4)+JOUR;return [v-4*JOUR,v+3*JOUR]}},
    {id:"noel",nom:"Noël",code:"NOEL",ambiance:"neige",affiche:"noel",couleur:"#1f6b45",remises:{life:20,gift:25},pack:"life",rang:1,dates:a=>[J(a,12,8),J(a,12,25)]}
  ];
  // Prix réellement pratiqués avant l'arrivée de ce calendrier : ils comptent dans les 30 jours du prix barré.
  const HISTORIQUE=[{skus:["plus_year","gift_plus"],cents:5599,fin:J(2027,1,1)}];

  const memoire=new Map();
  // Toutes les offres d'une année. debut et fin sont des instants réels ; fin est exclue. jourDebut et jourFin servent à l'affichage.
  function annee(a){
    if(memoire.has(a))return memoire.get(a);
    const l=FETES.map(f=>{const [d,z]=f.dates(a);return {...f,annee:a,cle:`${f.id}-${a}`,code:f.code+String(a).slice(-2),jourDebut:d,jourFin:z,debut:instant(d,f.heure||0),fin:instant(z+JOUR)}});
    const garde=[];[...l].sort((x,y)=>x.rang-y.rang||x.debut-y.debut).forEach(e=>{if(!garde.some(g=>e.debut<g.fin&&g.debut<e.fin))garde.push(e)});
    garde.sort((x,y)=>x.debut-y.debut);memoire.set(a,garde);return garde;
  }
  const an=ms=>new Date(paris(ms)).getUTCFullYear();
  const active=(ms=Date.now())=>annee(an(ms)).find(e=>ms>=e.debut&&ms<e.fin)||null;
  const prochaine=(ms=Date.now())=>[...annee(an(ms)),...annee(an(ms)+1)].find(e=>e.debut>ms)||null;

  // « plus_year » → year, « gift_plus » → gift
  const genre=sku=>sku.startsWith("gift_")?"gift":sku.split("_")[1];
  // Prix rond juste en dessous de la remise : 48,99 € ou 239 €. La remise annoncée n'est donc jamais exagérée.
  function remise(plein,p){const t=Math.round(plein*(100-p)/100);if(t>=15000)return Math.floor(t/100)*100;const r=Math.floor(t/100)*100+99;return r>t?r-100:r}
  const prixPendant=(sku,plein,e)=>{const p=e?.remises[genre(sku)];return p?remise(plein,p):plein};
  function plusBas(sku,plein,avant){
    const de=avant-30*JOUR,a=an(avant);let m=plein;
    [...annee(a-1),...annee(a)].forEach(e=>{if(e.debut<avant&&e.fin>de)m=Math.min(m,prixPendant(sku,plein,e))});
    HISTORIQUE.forEach(h=>{if(h.skus.includes(sku)&&instant(h.fin)>de)m=Math.min(m,h.cents)});
    return m;
  }
  // Prix à afficher pour une formule, à un instant donné (ou pendant une offre choisie, pour l'aperçu).
  function prix(sku,plein,e=active()){
    const cents=prixPendant(sku,plein,e);if(cents>=plein)return {cents:plein,listCents:0,percentOff:0};
    const avant=plusBas(sku,plein,e.debut);
    return cents<avant?{cents,listCents:avant,percentOff:Math.floor((1-cents/avant)*100+1e-9)}:{cents,listCents:0,percentOff:0};
  }
  // Code de la fête : −10 % en plus du prix en cours, une fois par compte, valable seulement pendant l'offre.
  // Sans l'année (HIVER), le code vaut celui de l'offre la plus proche (HIVER27) : c'est ce que disent les publicités, réutilisées tous les ans.
  function nomComplet(texte,ms=Date.now()){
    if(!FETES.some(f=>f.code===texte))return texte;
    const a=an(ms),loin=x=>ms<x.debut?x.debut-ms:ms<x.fin?0:ms-x.fin,nu=texte.length;
    return [...annee(a-1),...annee(a),...annee(a+1)].filter(x=>x.code.slice(0,-2)===texte&&x.code.length===nu+2).sort((x,y)=>loin(x)-loin(y))[0]?.code||texte;
  }
  function code(texte,ms=Date.now()){
    const a=an(ms),e=[...annee(a-1),...annee(a),...annee(a+1)].filter(x=>x.code===texte).sort((x,y)=>Math.abs(x.debut-ms)-Math.abs(y.debut-ms))[0];
    return e?{code:texte,label:e.nom,reward:"percent",percent:10,scope:"all",active:ms>=e.debut,validUntil:e.fin,saison:e.cle}:null;
  }
  window.PROMET_SAISONS={JOUR,paris,instant,annee,active,prochaine,prix,code,nomComplet,paques,parCle:c=>{const [id,a]=String(c).split("-");return annee(Number(a)).find(e=>e.id===id)||null}};
})();
