// Tous les mails PROMET : contenus, rendu en code HTML, en texte et en image.
import {WHITE,INK,RED,makeCanvas,loadImage,fontsReady,titleFit,fitText,drawText,textHeight,sans,button,drawCover,drawPrice,coverFit} from "./images.js";
export const SITE="https://editionspromet.fr/";
export const CONTACT="editionspromet@protonmail.com";
const APP=SITE+"app.html";

export const GROUPS=["Accueillir","Faire revenir","Nouveautés","Vendre","Passer à PLUS","Passer à PRO","Offrir","Dates de l’année","Garder le lien"];
/* d : {b (premier livre), books, nb, free, promo:[livres], plus,pro:{now,old,off,month}, plusM,proM, gift, reader, pack, code, codeText, codeUrl, p(livre)} */
const one={books:1},none={books:0};
const bookUrl=b=>`${APP}#livre-${b.id}`;
const line1=t=>{const s=String(t||"").split(/(?<=[.!?])\s+/);return s[0]||""};
const some=(list,n=3)=>list.slice(0,n).map(b=>`« ${b.title} »`).join(", ").replace(/, ([^,]*)$/," et $1");
const bookOffer=(d,b)=>({label:b.title,...d.p(b)});
export const MAILS=[
  // ---------- Accueillir ----------
  {id:"bienvenue",g:0,name:"Bienvenue",to:"new",when:"Juste après la création d’un compte gratuit.",...one,make:d=>({
    subjects:["Bienvenue chez PROMET","Votre premier livre vous attend","Votre bibliothèque est ouverte"],pre:"Choisissez votre premier livre, il est offert.",
    visual:{img:"temple"},title:"Votre bibliothèque est ouverte",
    body:["Bienvenue chez PROMET. Votre compte est prêt.","Chaque mois, vous recevez un ticket. Un ticket, c’est un livre de votre choix qui entre dans votre bibliothèque et n’en sort plus : à lire, à écouter quand l’audio existe, à télécharger en PDF.",`Vous avez aussi ${d.free} livres en accès libre dès maintenant.`],
    cta:["Choisir mon premier livre",APP],after:`Une idée pour commencer : « ${d.b.title} », de ${d.b.author}.`})},
  {id:"bienvenue-plus",g:0,name:"Bienvenue dans PLUS",to:"plus",when:"Juste après un achat de PLUS.",...none,make:d=>({
    subjects:["Bienvenue dans PLUS","Vos 5 livres du mois sont prêts"],pre:"5 livres à choisir ce mois-ci, à vous pour toujours.",
    visual:{img:"plus"},title:"Cinq livres par mois, à vous",
    body:["Merci d’avoir choisi PLUS. Votre formule est active.","Vous avez 5 tickets ce mois-ci. Ouvrez la page d’un livre, utilisez un ticket : il rejoint votre bibliothèque pour toujours, PDF compris.","Les tickets reviennent chaque mois, mais ne s’ajoutent pas d’un mois à l’autre. Pensez à tous les utiliser."],
    cta:["Choisir mes livres",APP]})},
  {id:"bienvenue-pro",g:0,name:"Bienvenue dans PRO",to:"pro",when:"Juste après un achat de PRO.",...none,make:d=>({
    subjects:["Bienvenue dans PRO","Tout le catalogue est à vous"],pre:`Les ${d.nb} livres du catalogue sont ouverts.`,
    visual:{img:"pro"},title:"Tout le catalogue est ouvert",
    body:[`Merci d’avoir choisi PRO. Les ${d.nb} livres du catalogue sont ouverts, en lecture et en audio quand il existe, sans limite.`,"Vous avez aussi 10 tickets par mois. Gardez-les pour les livres que vous voulez conserver pour toujours, même après la fin de votre formule."],
    cta:["Ouvrir le catalogue",APP]})},
  {id:"prospect",g:0,name:"Adresse laissée, pas de compte",to:"prospects",when:"Pour ceux qui ont laissé leur adresse sur la page d’accueil sans créer de compte.",...one,make:d=>({
    subjects:["Votre livre vous attend encore","Il ne manque qu’une étape","Un livre offert chaque mois"],pre:"Le compte est gratuit, et le premier livre aussi.",
    visual:{covers:[d.b]},title:"Votre livre vous attend",
    body:["Vous avez laissé votre adresse sur PROMET, mais votre compte n’est pas encore créé.","Il est gratuit et prend une minute. Vous recevez tout de suite un ticket, pour garder un livre de votre choix pour toujours. Puis un autre chaque mois."],
    cta:["Créer mon compte gratuit",APP],after:"Aucune carte bancaire n’est demandée."})},
  // ---------- Faire revenir ----------
  {id:"relance-7",g:1,name:"Relance après 7 jours",to:"inactive7",when:"Compte sans activité depuis une semaine.",...one,make:d=>({
    subjects:["Une page ce soir ?","Dix minutes suffisent","On reprend la lecture ?"],pre:"Dix minutes avant de dormir, et un livre avance.",
    visual:{covers:[d.b]},title:"Dix minutes, ce soir",
    body:["Cela fait une semaine que vous n’avez pas ouvert PROMET.","Pas besoin d’une longue soirée. Dix minutes de lecture suffisent pour entrer dans un livre.",`Essayez « ${d.b.title} », de ${d.b.author}. ${line1(d.b.synopsis)}`],cta:["Ouvrir le livre",bookUrl(d.b)]})},
  {id:"relance-30",g:1,name:"Relance après 30 jours",to:"inactive30",when:"Compte sans activité depuis un mois.",books:3,make:d=>({
    subjects:["Votre bibliothèque est toujours là","Des livres sont arrivés depuis votre passage"],pre:"Vos livres n’ont pas bougé, et un nouveau ticket vous attend.",
    visual:{covers:d.books},title:"Vos livres n’ont pas bougé",
    body:["Cela fait un moment. Votre bibliothèque, elle, est toujours à sa place.","Vos tickets du mois sont disponibles. Vous pouvez garder un nouveau livre dès aujourd’hui.",`Trois idées : ${some(d.books)}.`],cta:["Revenir à ma bibliothèque",APP]})},
  {id:"pas-fini",g:1,name:"Livre commencé, pas terminé",to:"reading",when:"Pour les lecteurs qui ont un livre en cours.",...one,make:d=>({
    subjects:["La suite vous attend","Votre page est gardée"],pre:"Votre page est gardée. Il suffit de rouvrir le livre.",
    visual:{covers:[d.b]},title:"La suite vous attend",
    body:["Vous avez commencé un livre sur PROMET, et il n’est pas terminé.","Votre page est gardée. Le livre s’ouvre exactement là où vous l’avez laissé, sur votre téléphone comme sur votre ordinateur."],cta:["Reprendre ma lecture",APP]})},
  {id:"tickets",g:1,name:"Tickets à utiliser",to:"accounts",when:"Quelques jours avant la fin du mois.",books:3,make:d=>({
    subjects:["Vos tickets du mois vont expirer","Il vous reste un livre à choisir"],pre:"Les tickets ne s’ajoutent pas d’un mois à l’autre.",
    visual:{covers:d.books},title:"Il vous reste un livre à choisir",
    body:["Vos tickets se renouvellent chaque mois, mais ceux que vous n’utilisez pas sont perdus.","Choisissez un livre maintenant : il sera à vous pour toujours.",`Par exemple ${some(d.books)}.`],cta:["Utiliser mes tickets",APP]})},
  {id:"fin-bientot",g:1,name:"Formule bientôt terminée",to:"expiring",when:"Une à deux semaines avant la fin de PLUS ou PRO.",...none,make:d=>({
    subjects:["Votre formule se termine bientôt","Prolongez sans interruption"],pre:"Rien ne sera prélevé : c’est vous qui décidez.",
    visual:{img:"temple"},title:"Votre formule se termine bientôt",
    body:["Votre formule arrive à sa fin. Rien ne sera prélevé automatiquement, c’est vous qui décidez.","Si vous prolongez maintenant, la nouvelle période s’ajoute à la suite : vous ne perdez aucun jour.","Dans tous les cas, les livres que vous possédez restent à vous."],
    offer:{label:"PLUS · 1 an",...d.plus,note:d.plus.month},cta:["Prolonger ma formule",APP+"#offres"]})},
  {id:"fin",g:1,name:"Formule terminée",to:"expired",when:"Quelques jours après la fin de PLUS ou PRO.",...none,make:d=>({
    subjects:["Vos livres sont toujours à vous","On continue ensemble ?"],pre:"Votre compte est repassé en FREE. Vos livres n’ont pas bougé.",
    visual:{img:"plus"},title:"On continue ensemble ?",
    body:["Votre formule est terminée et votre compte est repassé en FREE. Les livres que vous avez gardés sont toujours dans votre bibliothèque.","Vous pouvez reprendre quand vous voulez, avec 5 nouveaux livres par mois et sans publicité."],
    offer:{label:"PLUS · 1 an",...d.plus,note:d.plus.month},cta:["Reprendre PLUS",APP+"#offres"]})},
  // ---------- Nouveautés ----------
  {id:"nouveau-livre",g:2,name:"Nouveau livre",to:"all",when:"Le jour où un livre arrive au catalogue.",...one,make:d=>({
    subjects:[`Nouveau : ${d.b.title}`,`${d.b.title} est arrivé`,`${d.b.author} entre dans PROMET`],pre:line1(d.b.synopsis),
    visual:{covers:[d.b]},title:d.b.title,kicker:"Nouveau dans PROMET",
    body:[`De ${d.b.author}.`,d.b.synopsis],offer:bookOffer(d,d.b),cta:["Découvrir le livre",bookUrl(d.b)],after:"Avec un ticket, il est à vous sans rien payer de plus."})},
  {id:"selection",g:2,name:"Sélection du mois",to:"all",when:"Une fois par mois.",books:4,make:d=>({
    subjects:["Quatre livres pour ce mois-ci","Que lire ce mois-ci ?","La sélection PROMET"],pre:some(d.books,4),
    visual:{covers:d.books},title:"Que lire ce mois-ci ?",
    body:["Nous avons choisi ces livres pour vous.",...d.books.map(b=>`« ${b.title} », ${b.author}. ${line1(b.synopsis)}`)],cta:["Voir les livres",APP]})},
  {id:"audio",g:2,name:"Livre audio",to:"all",when:"Quand une version audio sort, ou pour la faire connaître.",...one,audio:true,make:d=>({
    subjects:[`« ${d.b.title} » à écouter`,"Un livre pour vos trajets"],pre:"En voiture, en marchant, ou les yeux fermés.",
    visual:{covers:[d.b]},title:"À écouter en entier",
    body:[`« ${d.b.title} », de ${d.b.author}, s’écoute en entier dans PROMET.`,"En voiture, en marchant, ou les yeux fermés. Votre écoute reprend toujours là où vous l’avez laissée."],cta:["Écouter le livre",bookUrl(d.b)]})},
  // ---------- Vendre ----------
  {id:"promos",g:3,name:"Promos de la semaine",to:"all",when:"Chaque lundi : les 8 livres changent.",books:0,make:d=>({
    subjects:["Huit livres en promotion cette semaine","Jusqu’à −50 % jusqu’à dimanche"],pre:"Huit livres à petit prix, jusqu’à dimanche soir.",
    visual:{covers:d.promo.slice(0,4)},title:"Jusqu’à dimanche",
    body:["Cette semaine, huit livres sont en promotion. Lundi, ce seront d’autres titres.",...d.promo.map(b=>`« ${b.title} », ${b.author} : ${d.p(b).now} au lieu de ${d.p(b).old}`)],cta:["Voir les promos",APP+"#boutique"]})},
  {id:"un-livre",g:3,name:"Un livre en vente",to:"all",when:"Pour pousser un titre précis.",...one,make:d=>({
    subjects:[`${d.b.title}, à vous pour toujours`,`Connaissez-vous ${d.b.author} ?`],pre:line1(d.b.synopsis),
    visual:{covers:[d.b]},title:d.b.title,body:[`De ${d.b.author}.`,line1(d.b.synopsis),"Vous l’achetez une fois, il est à vous pour toujours : lecture, audio quand il existe et PDF."],
    offer:bookOffer(d,d.b),cta:["Acheter le livre",bookUrl(d.b)]})},
  {id:"pack",g:3,name:"Pack de livres",to:"buyers",when:"Pour les lecteurs d’un genre, ou avant les vacances.",books:0,pack:true,make:d=>({
    subjects:[d.pack.title,`${d.pack.books.length} livres, un seul prix`],pre:`${d.pack.books.length} livres à vous pour toujours, pour ${d.pack.now}.`,
    visual:{covers:d.pack.books.slice(0,4)},title:d.pack.title,body:[`${d.pack.books.length} livres réunis, à vous pour toujours.`,...d.pack.books.map(b=>`« ${b.title} », ${b.author}`)],
    offer:{label:`Pack de ${d.pack.books.length} livres`,now:d.pack.now,old:d.pack.old,off:d.pack.off},cta:["Voir le pack",APP+"#boutique"]})},
  {id:"code",g:3,name:"Intéressé, mais trop cher",to:"neverBought",when:"Pour ceux qui aiment PROMET mais n’ont pas encore acheté. Un code promo débloque la situation.",...none,code:true,make:d=>({
    subjects:["On vous aide un peu",`${d.codeText||"Un code"} pour vous`,"Le prix ne doit pas vous arrêter"],pre:"Un code personnel, à entrer au moment de payer.",
    visual:{img:"livres"},title:"Le prix ne doit pas vous arrêter",
    body:["Vous aimez lire, et nous voulons que vous lisiez. Voici un code pour vous.",d.codeText?`Il vous donne : ${d.codeText}.`:"Choisissez un code à droite pour l’afficher ici."],
    code:true,cta:["Utiliser mon code",d.codeUrl],after:"Le code s’applique tout seul si vous passez par le bouton. Sinon, entrez-le au moment de payer."})},
  {id:"liseuse",g:3,name:"Liseuse",to:"buyers",when:"Pour les gros lecteurs, ou avant Noël.",...none,make:d=>({
    subjects:["La liseuse PROMET","Votre bibliothèque dans la main"],pre:"Un écran qui se lit comme du papier.",
    visual:{img:"liseuse"},title:"Votre bibliothèque dans la main",body:["La liseuse PROMET a un écran de 6 pouces à encre électronique, sans reflets, avec un éclairage réglable pour lire le soir.","Elle lit les PDF de votre bibliothèque PROMET. Câble USB-C fourni, expédition à l’adresse de votre choix."],
    offer:{label:"Liseuse PROMET",...d.reader,note:"14 jours pour changer d’avis"},cta:["Voir la liseuse",APP+"#boutique"]})},
  // ---------- Passer à PLUS ----------
  {id:"vers-plus",g:4,name:"De FREE à PLUS",to:"free",when:"Pour les comptes gratuits qui lisent déjà.",books:3,make:d=>({
    subjects:["Cinq livres par mois au lieu d’un","Et si vous en gardiez cinq ?"],pre:`${d.plus.now} pour 1 an, payé une seule fois.`,
    visual:{covers:d.books},title:"Cinq livres par mois au lieu d’un",
    body:["Avec FREE, vous gardez un livre par mois. Avec PLUS, vous en gardez cinq, et la publicité disparaît.","Au bout d’un an, cela fait 60 livres dans votre bibliothèque, à vous pour toujours, avec leur PDF.","Vous payez une seule fois. Il n’y a ni abonnement, ni prélèvement."],
    offer:{label:"PLUS · 1 an",...d.plus,note:d.plus.month},cta:["Passer à PLUS",APP+"#offres"]})},
  {id:"offre-plus",g:4,name:"Offre PLUS 1 an",to:"notMember",when:"Pendant une promotion sur PLUS.",...none,make:d=>({
    subjects:[`PLUS 1 an à ${d.plus.now}`,"60 livres en un an","L’offre PLUS est en cours"],pre:"5 livres par mois pendant 1 an, payés une seule fois.",
    visual:{img:"plus"},title:"Un an de lecture",
    body:["5 livres par mois pendant 12 mois, à vous pour toujours.","Lecture, audio quand il existe et PDF. Sans publicité, sans abonnement."],
    offer:{label:"PLUS · 1 an",...d.plus,note:d.plus.month},cta:["Prendre PLUS",APP+"#offres"]})},
  {id:"pub",g:4,name:"Lire sans publicité",to:"free",when:"Pour les comptes gratuits qui voient des annonces.",...none,make:d=>({
    subjects:["Lire sans être interrompu","Plus aucune annonce"],pre:"Avec PLUS, vos livres s’ouvrent directement.",
    visual:{img:"temple"},title:"Lire sans être interrompu",body:["Avec FREE, une annonce peut passer avant votre lecture. Avec PLUS, il n’y en a plus aucune.","Et vous gardez 5 livres par mois au lieu d’un."],
    offer:{label:"PLUS · 1 an",...d.plus,note:d.plus.month},cta:["Passer à PLUS",APP+"#offres"]})},
  {id:"etudiant",g:4,name:"Étudiants, demandeurs d’emploi",to:"free",when:"À la rentrée, ou en réponse à quelqu’un qui n’a pas les moyens.",...none,make:d=>({
    subjects:["6 mois de PLUS offerts","Étudiant ? PLUS est pour vous"],pre:"Sur justificatif, pour les étudiants et les demandeurs d’emploi.",
    visual:{img:"plus"},title:"Six mois offerts",body:["Vous êtes étudiant ou demandeur d’emploi ? PROMET vous offre 6 mois de PLUS.","Envoyez votre justificatif depuis l’application. Nous vérifions votre dossier, puis votre accès s’ouvre.","Vous n’avez rien à payer."],cta:["Demander mes 6 mois",APP+"#offres"]})},
  // ---------- Passer à PRO ----------
  {id:"vers-pro",g:5,name:"De PLUS à PRO",to:"plus",when:"Pour les lecteurs PLUS qui utilisent tous leurs tickets.",books:4,make:d=>({
    subjects:["Et si vous ne comptiez plus ?","Tout le catalogue, sans limite"],pre:`Les ${d.nb} livres du catalogue, ouverts en permanence.`,
    visual:{covers:d.books},title:"Et si vous ne comptiez plus ?",
    body:["Avec PLUS, vous choisissez 5 livres par mois. Avec PRO, vous n’avez plus à choisir.",`Les ${d.nb} livres du catalogue sont ouverts, en lecture et en audio quand il existe. Et vous en gardez 10 par mois pour toujours.`],
    offer:{label:"PRO · 1 an",...d.pro,note:d.pro.month},cta:["Passer à PRO",APP+"#offres"]})},
  {id:"offre-pro",g:5,name:"Offre PRO",to:"notPro",when:"Pour présenter PRO à tout le monde.",...none,make:d=>({
    subjects:["PRO : tout PROMET, sans limite",`${d.nb} livres ouverts d’un coup`],pre:"Tout le catalogue en lecture et en audio, pendant 1 an.",
    visual:{img:"pro"},title:"Tout PROMET, sans limite",body:[`Les ${d.nb} livres du catalogue, en lecture et en audio quand il existe, sans compter.`,"10 livres par mois à garder pour toujours, et aucune publicité.","Vous payez une seule fois, sans abonnement."],
    offer:{label:"PRO · 1 an",...d.pro,note:d.pro.month},cta:["Choisir PRO",APP+"#offres"]})},
  {id:"pro-code",g:5,name:"PLUS vers PRO avec un code",to:"plus",when:"Pour convaincre ceux qui hésitent à passer à PRO.",...none,code:true,make:d=>({
    subjects:["Votre passage à PRO",`${d.codeText||"Un code"} pour passer à PRO`],pre:"Un code réservé à nos lecteurs PLUS.",
    visual:{img:"pro"},title:"Votre passage à PRO",body:["Vous lisez avec PLUS. Voici un code pour essayer PRO.",d.codeText?`Il vous donne : ${d.codeText}.`:"Choisissez un code à droite pour l’afficher ici.","PRO ouvre tout le catalogue, sans limite, avec 10 livres par mois à garder."],code:true,cta:["Utiliser mon code",d.codeUrl]})},
  // ---------- Offrir ----------
  {id:"carte-cadeau",g:6,name:"Carte cadeau",to:"all",when:"Toute l’année, pour les anniversaires.",...none,make:d=>({
    subjects:["Offrez un an de lecture","Un cadeau qui dure un an"],pre:"Une carte à votre nom, prête en une minute.",
    visual:{img:"cadeau"},title:"Offrez un an de lecture",body:["Écrivez pour qui et de la part de qui, ajoutez un mot. La carte est prête dès le paiement, à imprimer ou à envoyer.","La personne choisit ses livres elle-même, chaque mois, pendant un an."],
    offer:{label:"Carte cadeau PLUS · 1 an",...d.gift},cta:["Préparer mon cadeau",APP+"#boutique"],after:"La carte PRO, avec tout le catalogue en illimité, est aussi disponible."})},
  {id:"cadeau-recu",g:6,name:"Prévenir d’un cadeau",to:"gifts",when:"Pour quelqu’un qui a reçu un cadeau et ne l’a pas encore ouvert.",...none,make:d=>({
    subjects:["Un cadeau vous attend","Quelqu’un vous offre un an de lecture"],pre:"Connectez-vous avec cette adresse, il s’activera tout seul.",
    visual:{img:"cadeau"},title:"Un cadeau vous attend",body:["Quelqu’un vous offre un an de lecture sur PROMET.","Connectez-vous avec l’adresse qui a reçu ce mail. Votre cadeau s’activera tout seul."],cta:["Ouvrir mon cadeau",APP]})},
  // ---------- Dates ----------
  {id:"noel",g:7,name:"Noël",to:"all",when:"Du 1er au 24 décembre. Une carte cadeau se livre jusqu’à la dernière minute.",...none,make:d=>({
    subjects:["Le cadeau de dernière minute","Un an de lecture sous le sapin"],pre:"Prêt en une minute, à imprimer ou à envoyer.",
    visual:{img:"cadeau"},title:"Un an de lecture sous le sapin",body:["Pas de livraison à attendre. La carte cadeau PROMET est prête dès le paiement, à votre nom, à imprimer ou à envoyer.","Elle ouvre 12 mois de lecture, avec 5 livres à choisir chaque mois."],
    offer:{label:"Carte cadeau PLUS · 1 an",...d.gift},cta:["Offrir PROMET",APP+"#boutique"]})},
  {id:"nouvel-an",g:7,name:"Nouvelle année",to:"all",when:"Première semaine de janvier.",books:3,make:d=>({
    subjects:["Lire plus cette année","Douze mois, douze livres"],pre:"Un livre par mois, c’est gratuit. Cinq, c’est PLUS.",
    visual:{covers:d.books},title:"Lire plus cette année",body:["Un livre par mois, c’est douze livres d’ici décembre. Avec votre compte gratuit, ils sont déjà compris.",`Pour commencer : ${some(d.books)}.`,"Et si un livre par mois ne suffit pas, PLUS en donne cinq."],cta:["Choisir mon livre de janvier",APP]})},
  {id:"saint-valentin",g:7,name:"Saint-Valentin",to:"all",when:"Autour du 10 février.",books:3,cat:"Romance",make:d=>({
    subjects:["Des histoires d’amour","Pour deux, ou pour vous"],pre:some(d.books),visual:{covers:d.books},title:"Des histoires d’amour",
    body:["Pour le 14 février, voici des livres où l’on aime, où l’on attend, où l’on perd parfois la tête.",...d.books.map(b=>`« ${b.title} », ${b.author}. ${line1(b.synopsis)}`)],cta:["Voir les romances",APP]})},
  {id:"parents",g:7,name:"Fête des mères, des pères",to:"all",when:"Dix jours avant.",...none,make:d=>({
    subjects:["Un cadeau qui se lit","Offrez-leur du temps pour lire"],pre:"Une carte à votre nom, avec votre mot.",
    visual:{img:"cadeau"},title:"Offrez-leur du temps pour lire",body:["Un an de PROMET, à votre nom, avec votre mot. La carte est prête dès le paiement, à imprimer ou à envoyer."],
    offer:{label:"Carte cadeau PLUS · 1 an",...d.gift},cta:["Préparer la carte",APP+"#boutique"]})},
  {id:"ete",g:7,name:"Été",to:"all",when:"Fin juin, début juillet.",books:4,make:d=>({
    subjects:["À lire cet été","Quatre livres à emporter"],pre:"À télécharger avant de partir.",visual:{covers:d.books},title:"Quatre livres à emporter",
    body:["Téléchargez vos livres en PDF avant de partir : ils se lisent ensuite sans réseau.",...d.books.map(b=>`« ${b.title} », ${b.author}`)],cta:["Préparer mes lectures",APP]})},
  {id:"rentree",g:7,name:"Rentrée",to:"all",when:"Première quinzaine de septembre.",books:4,cat:"Classiques",make:d=>({
    subjects:["Les classiques de la rentrée","Les livres à avoir lus"],pre:some(d.books,4),visual:{covers:d.books},title:"Les classiques de la rentrée",
    body:["Ceux que l’on étudie, et ceux que l’on relit pour le plaisir.",...d.books.map(b=>`« ${b.title} », ${b.author}`),"Étudiant ? PLUS est offert pendant 6 mois, sur justificatif."],cta:["Voir les classiques",APP]})},
  {id:"black-friday",g:7,name:"Black Friday",to:"notMember",when:"Le dernier vendredi de novembre.",...none,code:true,make:d=>({
    subjects:["Black Friday chez PROMET",`${d.codeText||"Votre code"} ce week-end`],pre:"Un code valable sur la boutique, pour quelques jours.",
    visual:{img:"livres"},title:"Black Friday",body:["Un seul code, et le choix vous appartient.",d.codeText?`Il vous donne : ${d.codeText}.`:"Choisissez un code à droite pour l’afficher ici."],code:true,cta:["En profiter",d.codeUrl]})},
  // ---------- Garder le lien ----------
  {id:"merci",g:8,name:"Merci pour votre achat",to:"buyers",when:"Le lendemain d’un achat.",...one,make:d=>({
    subjects:["Merci","Votre livre est dans votre bibliothèque"],pre:"Il est à vous, pour toujours.",visual:{img:"temple"},title:"Merci",
    body:["Merci pour votre achat. En achetant chez nous, vous soutenez une petite maison d’édition indépendante.","Vos livres sont dans votre bibliothèque. Vous pouvez les lire, les télécharger en PDF, et les écouter quand l’audio existe.",`Si vous cherchez la suite, essayez « ${d.b.title} », de ${d.b.author}.`],cta:["Ouvrir ma bibliothèque",APP]})},
  {id:"avis",g:8,name:"Demander un avis",to:"active",when:"Après deux ou trois semaines d’utilisation.",...none,make:d=>({
    subjects:["Votre avis nous aide","Une question, une minute"],pre:"Répondez simplement à ce mail.",visual:null,title:"Qu’en pensez-vous ?",
    body:["Vous utilisez PROMET depuis quelque temps. Qu’est-ce qui vous plaît, et qu’est-ce qui vous manque ?","Répondez simplement à ce mail. Nous lisons toutes les réponses."],cta:["Écrire à PROMET","mailto:"+CONTACT]})},
  {id:"parrain",g:8,name:"Faire découvrir PROMET",to:"active",when:"Pour les lecteurs satisfaits.",...none,make:d=>({
    subjects:["Connaissez-vous quelqu’un qui aime lire ?"],pre:"Le compte est gratuit, avec un livre par mois.",visual:{img:"livres"},title:"Faites lire quelqu’un",
    body:["Si vous connaissez quelqu’un qui aime lire, envoyez-lui ce mail.","Son compte est gratuit, avec un livre à garder chaque mois."],cta:["Découvrir PROMET",SITE]})},
  {id:"libre",g:8,name:"Mail libre",to:"all",when:"Une page blanche, à la charte PROMET.",books:0,optional:true,make:d=>({
    subjects:["Votre objet"],pre:"Le texte qui apparaît à côté de l’objet.",visual:d.books.length?{covers:d.books}:null,title:"Votre titre",body:["Votre texte. Laissez une ligne vide entre deux paragraphes."],cta:["Ouvrir PROMET",APP]})}
];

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
  if(m.offer)r+=row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:2px solid ${fg};border-bottom:2px solid ${fg}"><tr><td style="padding:18px 0;font-family:${SANS};font-size:16px;line-height:1.4;font-weight:700;color:${fg}">${e(m.offer.label)}${m.offer.note?`<br><span style="font-size:14px;font-weight:400;color:${mute}">${e(m.offer.note)}</span>`:""}</td><td align="right" style="padding:18px 0;font-family:${SANS};white-space:nowrap;color:${fg}">${m.offer.old?`<span style="font-size:16px;color:${mute};text-decoration:line-through">${e(m.offer.old)}</span>&nbsp; `:""}<span style="font-size:30px;font-weight:800">${e(m.offer.now)}</span>${m.offer.off?`&nbsp; <span style="background:${RED};color:#ffffff;font-size:14px;font-weight:700;padding:4px 7px">${e(m.offer.off)}</span>`:""}</td></tr></table>`,"6px 48px 26px");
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
  return [m.title.toLocaleUpperCase("fr-FR"),...m.body,m.offer?`${m.offer.label} : ${m.offer.now}${m.offer.old?` au lieu de ${m.offer.old}`:""}${m.offer.note?` (${m.offer.note})`:""}`:"",m.code?`Votre code : ${m.code}`:"",`${m.cta[0]} : ${m.cta[1].replace(/^mailto:/,"")}`,m.after||"",`Éditions PROMET\neditionspromet.fr\n${CONTACT}\nNe plus recevoir ces mails : ${SITE}desinscription.html`].filter(Boolean).join("\n\n");
}

// ---------- Rendu en image (1200 px de large) ----------
export async function mailImage(m,{base="",theme="noir",coverSrc}={}){
  await fontsReady();
  const W=1200,px=96,w=W-px*2,dark=theme==="noir",bg=dark?INK:WHITE,fg=dark?WHITE:INK,mute=dark?"#b9b9b9":"#555555",rule=dark?"#3a3a3a":"#d9d9d9";
  const paint=async(c,draw)=>{ // deux passages : mesure, puis dessin
    let y=72;const logo=await loadImage(`${base}assets/mail/logo-${dark?"blanc":"noir"}.png`);if(draw)c.drawImage(logo,px,y,300,300*logo.height/logo.width);y+=64+60;
    if(m.visual?.img){const i=await loadImage(`${base}assets/mail/${m.visual.img}.jpg`),h=W*i.height/i.width;if(draw)c.drawImage(i,0,y,W,h);y+=h+12}
    else if(m.visual?.covers?.length){const n=m.visual.covers.length,cw=n===1?500:n===2?400:n===3?316:238,g=24,t=cw*n+g*(n-1);let x=(W-t)/2;for(const b of m.visual.covers){if(draw)await drawCover(c,coverSrc(b),x,y+8,cw,{shadow:dark?.6:.25});x+=cw+g}y+=cw*1.5+30}
    y+=64;if(m.kicker){const f=fitText(c,m.kicker,{font:s=>sans(s,700),maxW:w,max:30,lines:1});if(draw)drawText(c,f,px,y,{color:mute});y+=52}
    const t=titleFit(c,m.title,{maxW:w,max:96,min:40});if(draw)drawText(c,t,px,y,{color:fg,display:true});y+=textHeight(c,t,true)+56;
    for(const p of m.body){const f=fitText(c,p,{font:s=>sans(s,450),maxW:w,max:34,min:34,lh:1.55});if(draw)drawText(c,f,px,y,{color:fg});y+=textHeight(c,f)+44}
    if(m.offer){y+=8;const h=m.offer.note?150:122;if(draw){c.fillStyle=fg;c.fillRect(px,y,w,4);c.fillRect(px,y+h,w,4);const l=fitText(c,m.offer.label,{font:s=>sans(s,700),maxW:w*.46,max:32,min:20,lh:1.3,lines:2});const lh=textHeight(c,l)+(m.offer.note?44:0);drawText(c,l,px,y+(h-lh)/2+3,{color:fg});if(m.offer.note){const q=fitText(c,m.offer.note,{font:s=>sans(s,450),maxW:w*.5,max:27,lines:1});drawText(c,q,px,y+(h-lh)/2+textHeight(c,l)+24,{color:mute})}drawPrice(c,m.offer,px+w,y+h/2-24,62,fg,"right")}y+=h+54}
    if(m.code){const h=200;if(draw){c.fillStyle=fg;c.fillRect(px,y,w,h);c.font=sans(28,600);c.textAlign="center";c.textBaseline="alphabetic";c.fillStyle=bg;c.fillText("Votre code",W/2,y+58);const k=titleFit(c,m.code,{maxW:w*.86,maxH:80,max:78,lines:1});drawText(c,k,W/2,y+92,{align:"center",color:bg})}y+=h+54}
    if(draw)button(c,m.cta[0],px,y,{size:36,fill:fg,ink:bg,maxW:w});y+=90+60;
    if(m.after){const f=fitText(c,m.after,{font:s=>sans(s,450),maxW:w,max:30,min:30,lh:1.5});if(draw)drawText(c,f,px,y,{color:mute});y+=textHeight(c,f)+52}
    if(draw){c.fillStyle=rule;c.fillRect(px,y,w,2);const f=fitText(c,`editionspromet.fr · ${CONTACT}`,{font:s=>sans(s,450),maxW:w,max:26,lines:1});drawText(c,f,px,y+40,{color:mute})}y+=40+28+72;
    return Math.ceil(y);
  };
  const H=await paint(makeCanvas(8,8).getContext("2d"),false),cv=makeCanvas(W,H),c=cv.getContext("2d");c.imageSmoothingQuality="high";c.fillStyle=bg;c.fillRect(0,0,W,H);await paint(c,true);return cv;
}
