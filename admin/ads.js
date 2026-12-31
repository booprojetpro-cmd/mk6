// Les 22 publicités TikTok des offres : deux par fête, réutilisées tous les ans. Elles ne citent aucune année et leur code marche sans l'année (HIVER, PAQUES…).
// Les vidéos en pleine qualité sont rangées dans la version « ads-saisons » du dépôt ; les aperçus légers sont dans assets/ads/.
// prix : ce que la vidéo annonce à l'écran, en centimes. Si le site change ses prix, la fenêtre prévient que la vidéo n'est plus juste.
import {duAu} from "./outils.js";
const VIDEOS="https://github.com/booprojetpro-cmd/mk6/releases/download/ads-saisons/promet-",SITE="https://editionspromet.fr/app.html";
const EU="France, Belgique, Suisse, Luxembourg",FR="France seulement";
const JOUR=86400000;
// jours : du combien-tième au combien-tième jour de l'offre il vaut mieux la booster (0 = premier jour, −1 = dernier jour).
export const ADS={
  hiver:{lien:"?code=HIVER#offres",pays:EU,prix:{plus_year:4899},ads:[
    {titre:"On solde Victor Hugo",idee:"Pour ceux qui aiment déjà lire : pendant les soldes des autres, de vrais chefs-d’œuvre.",age:"35 à 44, 45 à 54, 55 et plus",sexe:"Tous",gouts:"Livres et littérature, Culture et histoire, Art, Bonnes affaires",jours:[0,9],legende:"Tout le monde solde ses invendus. Nous, on solde Victor Hugo. 60 livres pour un an, avec le code HIVER. #livre #soldes #lecture"},
    {titre:"Tu devais lire plus",idee:"Pour ceux qui ont pris la résolution de lire et qui ont déjà lâché.",age:"18 à 24, 25 à 34",sexe:"Tous",gouts:"Développement personnel, Livres, Motivation, Études",jours:[10,-1],legende:"Ta résolution tient encore. Cinq livres par mois sur ton téléphone, code HIVER. #booktok #resolution #lecture"}]},
  valentin:{lien:"?code=AMOUR&offrir=plus",pays:EU,prix:{gift_plus:5599},barre:{gift_plus:6999},ads:[
    {titre:"Les roses tiennent six jours",idee:"Pour les couples qui cherchent un cadeau qui dure plus qu’un bouquet.",age:"18 à 24, 25 à 34, 35 à 44",sexe:"Tous",gouts:"Couple et relations, Idées cadeaux, Livres, Romance",jours:[0,-1],legende:"Les roses, ça tient six jours. Un livre, toute une vie. La carte est prête tout de suite, code AMOUR. #saintvalentin #ideecadeau #livre"},
    {titre:"Célibataire ? Parfait",idee:"Pour les célibataires qui veulent se faire plaisir, avec de l’humour.",age:"18 à 24, 25 à 34",sexe:"Tous",gouts:"Humour, Livres, Bien-être, Séries et films",jours:[0,-1],legende:"Roméo meurt. Juliette aussi. Toi, tu vas très bien. Offre-toi un an de livres, code AMOUR. #celibataire #saintvalentin #booktok"}]},
  paques:{lien:"?code=PAQUES#offres",pays:EU,prix:{plus_year:5599},barre:{plus_year:6999},ads:[
    {titre:"Cache autre chose",idee:"Pour les parents : des histoires à la place du chocolat.",age:"25 à 34, 35 à 44, 45 à 54",sexe:"Tous",gouts:"Famille et parents, Enfants, Livres, Activités à la maison",jours:[0,-1],legende:"Les œufs en chocolat, lundi soir, y en a plus. 60 livres, si. Code PAQUES. #paques #parents #lecture"},
    {titre:"Trois jours sans réunion",idee:"Pour ceux qui travaillent et veulent vraiment décrocher pendant le week-end.",age:"25 à 34, 35 à 44",sexe:"Tous",gouts:"Voyage, Livres, Bien-être, Vie de bureau",jours:[0,-1],legende:"Trois jours sans réunion. Tu peux scroller, ou disparaître. Code PAQUES. #paques #weekend #lecture"}]},
  livre:{lien:"?code=LIRE#offres",pays:EU,prix:{plus_month:599},ads:[
    {titre:"Ton dernier livre fini",idee:"Pour ceux qui ne lisent plus : une question qui pique et donne envie de répondre en commentaire.",age:"18 à 24, 25 à 34",sexe:"Tous",gouts:"Humour, Livres, Études, Développement personnel",jours:[0,-1],legende:"Cite le dernier livre que t’as fini. Je te laisse les commentaires. Code LIRE. #booktok #journeedulivre #lecture"},
    {titre:"Les livres interdits",idee:"Pour les curieux d’histoire : trois livres que la justice ou l’Église ont voulu faire taire.",age:"25 à 34, 35 à 44, 45 à 54",sexe:"Tous",gouts:"Histoire, Culture générale, Livres, Documentaires",jours:[0,-1],legende:"Ils ont voulu interdire ces livres. Aujourd’hui, tu peux tous les lire. Code LIRE. #histoire #livre #culturegenerale"}]},
  meres:{lien:"?code=MAMAN&offrir=plus",pays:FR,pourquoi:"la fête des mères tombe un autre jour en Belgique, en Suisse et au Luxembourg",prix:{gift_plus:5599},barre:{gift_plus:6999},ads:[
    {titre:"C’est dimanche et t’as rien",idee:"Pour les retardataires : le cadeau est prêt en une minute.",age:"18 à 24, 25 à 34",sexe:"Tous",gouts:"Humour, Idées cadeaux, Famille",jours:[1,-2],legende:"La fête des mères, c’est dimanche. Respire. La carte est prête tout de suite, code MAMAN. #fetedesmeres #ideecadeau"},
    {titre:"La même histoire cent fois",idee:"Pour ceux qui veulent un cadeau qui a du sens : l’émotion, le souvenir.",age:"25 à 34, 35 à 44, 45 à 54",sexe:"Tous",gouts:"Famille et parents, Livres, Idées cadeaux",jours:[0,-1],legende:"Elle t’a lu la même histoire cent fois. Cette année, c’est toi qui l’offres. Code MAMAN. #fetedesmeres #maman #livre"}]},
  peres:{lien:"?code=PAPA#offres",pays:FR,pourquoi:"la fête des pères tombe un autre jour en Belgique, en Suisse et au Luxembourg",prix:{plus_life:25400},barre:{plus_life:29900},ads:[
    {titre:"Encore une cravate",idee:"Pour les enfants adultes qui se cotisent à plusieurs.",age:"25 à 34, 35 à 44",sexe:"Tous",gouts:"Humour, Idées cadeaux, Famille, Livres",jours:[0,-1],legende:"« J’ai besoin de rien. » Cette année, ouvre-lui une bibliothèque à vie. Code PAPA. #fetedesperes #ideecadeau"},
    {titre:"Ta bibliothèque, un jour",idee:"Pour les pères eux-mêmes : ce qu’ils laisseront à leurs enfants.",age:"35 à 44, 45 à 54, 55 et plus",sexe:"Hommes",gouts:"Livres, Histoire, Philosophie, Famille et parents",jours:[0,-1],legende:"Un jour, tes enfants ouvriront ta bibliothèque. Ils vont y trouver quoi ? Code PAPA. #fetedesperes #livre #papa"}]},
  ete:{lien:"?code=ETE#offres",pays:EU,prix:{plus_year:4899},barre:{plus_year:6999},ads:[
    {titre:"60 livres dans ta valise",idee:"Pour ceux qui partent : quinze kilos de livres dans un téléphone.",age:"25 à 34, 35 à 44",sexe:"Tous",gouts:"Voyage, Vacances, Livres, Bons plans",jours:[0,13],legende:"60 livres dans ta valise, c’est 15 kilos. Sur ton téléphone, c’est zéro. Code ETE. #vacances #valise #lecture"},
    {titre:"Les vacances des autres",idee:"Pour ceux qui restent et qui passent l’été à scroller.",age:"18 à 24, 25 à 34",sexe:"Tous",gouts:"Humour, Livres, Voyage, Bien-être",jours:[10,-1],legende:"Leur plage. Leur bateau. Leur salade. Ou alors tu pars avec Jules Verne. Code ETE. #ete #booktok #vacances"}]},
  rentree:{lien:"?code=RENTREE#offres",pays:EU,prix:{plus_year:5599},barre:{plus_year:6999},ads:[
    {titre:"Et Molière ?",idee:"Pour les parents de lycéens : les classiques du programme au même endroit.",age:"35 à 44, 45 à 54",sexe:"Tous",gouts:"Famille et parents, École, Livres, Bonnes affaires",pays:FR,pourquoi:"elle parle du lycée français",jours:[0,-1],legende:"Les cahiers, c’est bon. Et Molière ? Les classiques du lycée au même endroit, code RENTREE. #rentree #lycee #parents"},
    {titre:"150 heures de train",idee:"Pour ceux qui prennent les transports tous les jours.",age:"18 à 24, 25 à 34, 35 à 44",sexe:"Tous",gouts:"Productivité, Livres, Développement personnel, Vie de bureau",jours:[0,-1],legende:"Deux trajets par jour, ça fait 150 heures par an. Prochain arrêt : chapitre un. Code RENTREE. #metro #lecture #rentree"}]},
  halloween:{lien:"?code=FRISSON#offres",pays:EU,prix:{plus_month:599},ads:[
    {titre:"N’éteins pas la lumière",idee:"Pour les fans d’horreur : une vraie ambiance, à voir la nuit avec le son.",age:"18 à 24, 25 à 34",sexe:"Tous",gouts:"Horreur, Paranormal, Livres, Jeux vidéo",jours:[0,-1],legende:"N’éteins pas la lumière. Cinq livres, cinq nuits. Code FRISSON. #halloween #horreur #booktok"},
    {titre:"Les films, puis les originaux",idee:"Pour les amateurs de cinéma qui n’ont jamais ouvert les romans.",age:"25 à 34, 35 à 44",sexe:"Tous",gouts:"Films et séries, Horreur, Livres, Pop culture",jours:[0,-1],legende:"T’as vu tous les films d’horreur. T’as pas lu les originaux. Code FRISSON. #halloween #film #livre"}]},
  blackfriday:{lien:"?code=BLACK#offres",pays:EU,prix:{plus_year:4499},barre:{plus_year:6999},ads:[
    {titre:"Laisse-leur la télé",idee:"Pour ceux que le Black Friday fatigue : la foule en bataille, toi tranquille.",age:"25 à 34, 35 à 44",sexe:"Tous",gouts:"Livres, Histoire, Humour, Vie simple",jours:[0,-1],legende:"Tout le monde court pour une télé. Toi, tu restes assis. Code BLACK. #blackfriday #livre #lecture"},
    {titre:"Une vraie promo, ça se calcule",idee:"Pour les chasseurs de bonnes affaires : le calcul, chiffre après chiffre.",age:"18 à 24, 25 à 34, 35 à 44",sexe:"Tous",gouts:"Bons plans, Achats en ligne, Finances personnelles, Livres",jours:[2,-1],legende:"Une vraie promo, ça se calcule. 67 centimes le livre avec le code BLACK. #blackfriday #bonplan #livre"}]},
  noel:{lien:"?code=NOEL&offrir=plus",pays:EU,prix:{gift_plus:5199},barre:{gift_plus:6999},ads:[
    {titre:"Bougie, chaussettes, mug",idee:"Pour ceux qui n’ont toujours pas trouvé : la carte est prête même le 24 au soir.",age:"25 à 34, 35 à 44, 45 à 54",sexe:"Tous",gouts:"Idées cadeaux, Humour, Livres, Achats en ligne",jours:[8,-2],legende:"Une bougie. Des chaussettes. Un mug. Non. La carte est prête même le 24 au soir, code NOEL. #noel #ideecadeau"},
    {titre:"Le cadeau qui revient",idee:"Pour les familles : un cadeau qu’on n’a pas oublié le 26 décembre.",age:"35 à 44, 45 à 54, 55 et plus",sexe:"Tous",gouts:"Famille et parents, Livres, Idées cadeaux, Noël",jours:[0,-2],legende:"Le 26 décembre, on a déjà tout oublié. Sauf un cadeau, qui revient chaque mois. Code NOEL. #noel #cadeau #livre"}]}
};
// Les prix de la vidéo et ceux du site pendant cette offre. Renvoie les différences, en clair.
export function ecarts(ctx,e){
  const f=ADS[e.id],l=[];if(!f)return l;
  const plein=sku=>{const [a,b]=sku.split("_");return a==="gift"?ctx.PRICES[b].year:ctx.PRICES[a][b]};
  Object.entries(f.prix).forEach(([sku,c])=>{const p=ctx.saisons.prix(sku,plein(sku),e);if(p.cents!==c)l.push(`la vidéo dit ${ctx.euro(c)}, le site ${ctx.euro(p.cents)}`);const b=f.barre?.[sku];if(b&&p.listCents!==b)l.push(`la vidéo barre ${ctx.euro(b)}, le site ${p.listCents?ctx.euro(p.listCents):"rien"}`)});
  return l;
}
// Fenêtre d'une offre : les deux vidéos, leur téléchargement et la cible à choisir pour booster.
export function voirAds(ctx,e,hote){
  const f=ADS[e.id];if(!f)return;
  const {esc}=ctx,faux=ecarts(ctx,e),n=Math.round((e.jourFin-e.jourDebut)/JOUR),local=t=>{const d=new Date(t);return new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())},jour=k=>local(e.jourDebut+Math.min(n,k<0?n+1+k:k)*JOUR);
  const d=document.createElement("dialog"),lien=SITE+f.lien;d.className="ad-voir ad-pubs";
  d.innerHTML=`<header><div><strong>${esc(e.nom)}, les deux ads</strong><span>À booster seulement pendant l’offre, du ${esc(duAu(local(e.jourDebut),local(e.jourFin)))}</span></div><button type="button" class="ad-btn" data-ferme>Fermer</button></header>
    <div class="ad-pubs-c">${faux.length?`<p class="ad-pubs-non"><b>Ne diffuse pas ces deux vidéos.</b> Les prix ont changé : ${esc(faux.join(" ; "))}.</p>`:""}
    <div class="ad-pubs-g">${f.ads.map((a,i)=>{const id=`${e.id}-${i+1}`,pays=a.pays||f.pays,q=a.pourquoi||(a.pays?"":f.pourquoi);return `<section>
      <div class="ad-pub-v"><video src="assets/ads/${id}.mp4" poster="assets/ads/${id}.jpg" preload="none" playsinline controls></video></div>
      <div class="ad-pub-t"><h3>${esc(a.titre)}</h3><p>${esc(a.idee)}</p><a class="ad-btn plein" href="${VIDEOS}${id}.mp4" download="promet-${id}.mp4">Télécharger la vidéo</a>
      <dl><div><dt>Âge</dt><dd>${esc(a.age)}</dd></div><div><dt>Sexe</dt><dd>${esc(a.sexe)}</dd></div><div><dt>Pays</dt><dd>${esc(pays)}${q?`<small>${esc(q)}</small>`:""}</dd></div><div><dt>Intérêts</dt><dd>${esc(a.gouts)}</dd></div><div><dt>Quand</dt><dd>${esc(duAu(jour(a.jours[0]),jour(a.jours[1])))}</dd></div></dl>
      <div class="ad-pub-l"><p>${esc(a.legende)}</p><button type="button" class="ad-btn" data-copie="${esc(a.legende)}">Copier la légende</button></div></div></section>`}).join("")}</div>
    <div class="ad-pubs-r"><h3>Pour booster, sur TikTok comme sur YouTube</h3><ol><li>Objectif : <b>visites sur ton site</b>.</li><li>Lien : <b>${esc(lien.replace("https://",""))}</b> <button type="button" class="ad-btn" data-copie="${esc(lien)}">Copier le lien</button></li><li>Audience personnalisée : recopie la cible ci-dessus. Si un intérêt n’est pas dans la liste, prends le plus proche.</li><li>Même petit budget sur les deux pendant deux jours, puis tout sur celle qui amène le plus de visites.</li></ol></div></div>`;
  d.addEventListener("click",x=>{if(x.target===d||x.target.closest("[data-ferme]"))return d.close();const c=x.target.closest("[data-copie]");if(c){const t=c.textContent;void ctx.copy(c.dataset.copie);c.textContent="Copié";setTimeout(()=>{c.textContent=t},1500)}});
  d.addEventListener("play",x=>d.querySelectorAll("video").forEach(v=>{if(v!==x.target)v.pause()}),true);
  d.onclose=()=>d.remove();hote.closest(".ad").appendChild(d);d.showModal();
}
