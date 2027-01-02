// Programme vendeurs : calculs et règles communs à l'app (paiement), à l'espace vendeur (vendeur.html) et à l'administration.
// Les prix pleins doivent rester ceux de PACK_PRICES et BOOK_PRICE_CENTS dans app.html.
(()=>{
  const PRIX={book:299,plus_month:799,plus_year:6999,plus_life:29900,pro_month:1499,pro_year:12900,pro_life:54900};
  const PART=.5,COTIS=.213,MIN=0,MAX=70,DELAI=14*86400000,SEUIL=2000;
  // Livre jamais proposé aux vendeurs (édition historique commentée).
  const HORS_VENDEURS=new Set([830]);
  const norm=v=>String(v||"").trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Z0-9]/g,"").slice(0,20);
  const entier=n=>Math.round(Number(n)||0);
  const pourcent=p=>Math.max(MIN,Math.min(MAX,Math.floor(Number(p)||0)));

  // Le code vise-t-il cet achat ? offer : {kind, sku, plan, billing, book}
  function vise(promo,offer){
    if(!promo||!offer)return false;
    // Lien vendeur : aucun code à taper, prix normal, tous les achats numériques.
    if(promo.cible==="tout")return offer.kind==="pass"||(offer.kind==="book"&&!HORS_VENDEURS.has(Number(offer.book?.id)));
    if(promo.cible==="livres")return offer.kind==="book"&&!HORS_VENDEURS.has(Number(offer.book?.id));
    if(promo.cible==="livre")return offer.kind==="book"&&Number(offer.book?.id)===Number(promo.bookId);
    return offer.kind==="pass"&&offer.plan===promo.cible&&(promo.duree==="toutes"||offer.billing===promo.duree);
  }
  // La réduction part du prix plein et ne s'ajoute jamais à une offre en cours : le client paie le plus bas des deux.
  function prix(sku,percent,courant){
    const plein=PRIX[sku]||courant,p=Math.max(1,entier(plein*(100-pourcent(percent))/100));
    return Number.isFinite(courant)?Math.min(courant,p):p;
  }
  // Partage d'une vente, en centimes. La part du vendeur est arrondie en sa faveur.
  function partage(cents){const c=entier(cents),vendeur=Math.round(c*PART),cotis=Math.min(c-vendeur,Math.round(c*COTIS));return {ca:c,vendeur,cotis,promet:c-vendeur-cotis}}
  // Montants d'une liste de ventes. Disponible : vérifiée, 14 jours passés, pas encore versée.
  function bilan(ventes,now=Date.now()){
    const b={n:0,ca:0,vendeur:0,cotis:0,promet:0,disponible:0,attente:0,verse:0};
    (ventes||[]).forEach(v=>{
      if(v.annulee)return;const p=partage(v.cents);b.n++;["ca","vendeur","cotis","promet"].forEach(k=>b[k]+=p[k]);
      if(v.payeeAt)b.verse+=p.vendeur;else if(estDisponible(v,now))b.disponible+=p.vendeur;else b.attente+=p.vendeur;
    });return b;
  }
  const estDisponible=(v,now=Date.now())=>!v.annulee&&!v.payeeAt&&!!v.verifiee&&now-Number(v.paidAt||0)>=DELAI;

  // ---------- Nom du code ----------
  // Mots réservés par PROMET : codes des fêtes (assets/saisons.js), cadeaux, accueil. Les règles Firestore bloquent la même liste.
  const DEBUTS=["PROMET","CADEAU"],RESERVES=["HIVER","AMOUR","PAQUES","LIRE","MAMAN","PAPA","ETE","RENTREE","FRISSON","BLACK","NOEL"];
  // Interdits n'importe où dans le code, même avec des chiffres à la place des lettres.
  const PARTOUT="PUTE,PUTAIN,SALOPE,SALOPARD,SALAUD,CONNARD,CONNASSE,CONASSE,ENCULE,ENFOIRE,BATARD,NIQUE,NIKER,NIKTA,FDP,FILSDEP,TAGUEULE,TGL,MERDE,CACA,PROUT,CHIER,CHIASSE,PISSE,COUILLE,BRANLE,BRANLEUR,SUCER,SUCEUSE,BITE,ZIZI,VAGIN,PENIS,CHATTE,NICHON,PORNO,PORN,SEXE,VIOL,VIOLEUR,PEDOPHIL,PEDALE,PEDE,TAPETTE,GOUINE,TARLOUZE,NEGRE,NEGRO,BOUGNOUL,BICOT,YOUPIN,RATON,CHINTOK,NAZI,HITLER,SSWAFFEN,KKK,DAESH,DJIHAD,TERRORIS,SUICIDE,MONGOL,TRISO,ABRUTI,CRETIN,DEBILE,ARNAQUE,ESCROC,SCAM,FUCK,SHIT,BITCH,NIGGA,NIGGER,CUNT,WHORE,SLUT,DICK,COCAINE,HEROINE,CANNABIS".split(",");
  // Trop courts pour être cherchés partout (CON est dans CONTE) : interdits seulement seuls, avec ou sans chiffres autour.
  const SEULS="CON,CONS,CUL,CULS,PD,PDS,NTM,FDP,TG,ASS,GAY,LESBIENNE,JUIF,JUIFS,ARABE,ARABES,NOIR,NOIRS,SS,BEZ,ANUS,PIPE,SEX,COKE,WEED,SHEH,PET".split(",");
  // Mots innocents qui contiennent un mot interdit.
  const SAUFS=["DISPUTE","REPUTE","DEPUTE","ARBITE","ORBITE","HABITE","SUBITE","VIOLON","VIOLET","VIOLETTE","PEDESTRE","UNIQUE","TECHNIQUE","PANIQUE","CHRONIQUE","ETHNIQUE","IRONIQUE","COMMUNIQUE","BOTANIQUE","CLINIQUE","TUNIQUE","TYRANNIQUE","MONGOLIE","FICHIER","RATONLAVEUR","CHATTERTON","MONTENEGRO","MONTENEGRE","MACACA"];
  const lettres=c=>c.replace(/0/g,"O").replace(/1/g,"I").replace(/3/g,"E").replace(/4/g,"A").replace(/5/g,"S").replace(/7/g,"T").replace(/8/g,"B");
  function grossier(code){
    const nu=code.replace(/^\d+|\d+$/g,"");if(SEULS.includes(nu)||SEULS.includes(lettres(code)))return true;
    if([code,lettres(code)].some(v=>/FILSDE|FILLEDE|FDP/.test(v)))return true;
    return [code,lettres(code),code.replace(/\d/g,"")].some(v=>{
      const simple=v.replace(/(.)\1{1,}/g,"$1");
      return [v,simple].some(t=>{SAUFS.forEach(s=>{t=t.split(s).join("-")});return PARTOUT.some(m=>t.includes(m)||t.includes(m.replace(/(.)\1/g,"$1")))});
    });
  }
  // "" si le nom convient, sinon la phrase à afficher.
  function refus(brut,personne={}){
    const c=norm(brut);if(!c)return "Donnez un nom à votre code.";
    if(c.length<4)return "Il faut au moins 4 lettres ou chiffres.";
    if(/^\d+$/.test(c))return "Ajoutez au moins une lettre.";
    if(grossier(c))return "Ce nom n’est pas accepté. Choisissez-en un autre.";
    if(DEBUTS.some(r=>c.startsWith(r))||RESERVES.includes(c.replace(/\d+$/,"")))return "Ce nom est réservé par PROMET. Choisissez-en un autre.";
    if([personne.prenom,personne.nom].map(norm).some(n=>n.length>=3&&c.includes(n)))return "Votre nom ne doit pas apparaître : pour le client, c’est un code PROMET.";
    return "";
  }

  // ---------- Contrôles du dossier ----------
  const luhn=s=>{let t=0;[...s].reverse().forEach((c,i)=>{let n=+c;if(i%2){n*=2;if(n>9)n-=9}t+=n});return t%10===0};
  // La Poste a des SIRET qui ne suivent pas la clé habituelle.
  function siretValide(v){const s=String(v||"").replace(/\D/g,"");return s.length===14&&!/^0+$/.test(s)&&(luhn(s)||(s.startsWith("356000000")&&[...s].reduce((a,c)=>a+ +c,0)%5===0))}
  function age(iso,now=new Date()){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||"");if(!m)return NaN;const d=new Date(+m[1],+m[2]-1,+m[3]);if(d.getMonth()!==+m[2]-1||d.getDate()!==+m[3])return NaN;let a=now.getFullYear()-d.getFullYear();if(now.getMonth()<d.getMonth()||(now.getMonth()===d.getMonth()&&now.getDate()<d.getDate()))a--;return a}
  function ibanValide(v){
    const s=String(v||"").replace(/\s/g,"").toUpperCase();if(!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)||(s.startsWith("FR")&&s.length!==27))return false;
    let r=0;for(const c of s.slice(4)+s.slice(0,4))for(const d of /\d/.test(c)?c:String(c.charCodeAt(0)-55))r=(r*10+ +d)%97;return r===1;
  }

  const DUREES={month:"1 mois",year:"1 an",life:"à vie",toutes:"toutes les durées"};
  const produit=p=>p.cible==="tout"?"Lien vendeur, prix normal":p.cible==="livre"?p.bookTitle||"Un livre":p.cible==="livres"?"Tous les livres numériques":`${String(p.cible||"").toUpperCase()}, ${DUREES[p.duree]||""}`;
  // Lien où le code est déjà prêt : pratique dans une bio.
  const lien=p=>p.cible==="tout"?`https://editionspromet.fr/app.html?vendeur=${encodeURIComponent(p.code)}`:`https://editionspromet.fr/app.html?code=${encodeURIComponent(p.code)}${p.cible==="livre"?`#livre-${p.bookId}`:p.cible==="livres"?"":"#offres"}`;
  window.PROMET_VENDEURS={PRIX,PART,COTIS,MIN,MAX,DELAI,SEUIL,HORS_VENDEURS,RESERVES,DUREES,norm,pourcent,vise,prix,partage,bilan,estDisponible,refus,siretValide,ibanValide,age,produit,lien};
})();
