// Marketing : mails prêts à envoyer, stories et images à télécharger.
import {FORMATS,BACKGROUNDS,MODELS,renderImage,toBlob,saveBlob,makeZip} from "./images.js";
import {MAILS,GROUPS,SITE,mailHtml,mailInner,mailText,mailImage} from "./mails.js";
import {AUDIENCES,audienceName} from "./contacts.js";
const KEY="promet.marketing.v1",BASE=location.href.replace(/[?#].*$/,"").replace(/[^/]*$/,"");
const slug=t=>String(t||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60);
const line1=t=>String(t||"").split(/(?<=[.!?])\s+/)[0]||"";
const clone=x=>JSON.parse(JSON.stringify(x));

export class MarketingTab{
  constructor(studio){
    this.s=studio;this.ctx=studio.ctx;let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||"{}")}catch{}
    this.st={view:"mails",mail:"bienvenue",theme:"noir",look:"desktop",books:{},edits:{},code:"",pack:"",aud:{},model:"couverture",format:"story",imgBooks:[],imgEdits:{},bg:{},plan:"plus",...saved};
    this.emails=null;this.aud=null; // destinataires choisis dans l'onglet E-mails
  }
  save(){try{localStorage.setItem(KEY,JSON.stringify(this.st))}catch{}}
  // ---------- Données communes ----------
  pool(){if(!this._pool){const seen=new Set();this._pool=this.ctx.BOOKS.filter(b=>b.cover&&!seen.has(b.title)&&seen.add(b.title))}return this._pool}
  book(id){return this.ctx.BOOKS.find(b=>b.id===Number(id))}
  price(b){const o=this.ctx.offerFor(b);if(this.ctx.isFree(b))return {now:"Gratuit",old:"",off:""};return {now:o.amount,old:o.listCents?this.ctx.euro(o.listCents):"",off:o.percentOff?`−${o.percentOff} %`:""}}
  offer(sku,months){const o=this.ctx.OFFERS[sku];return {now:o.amount,old:o.listCents?this.ctx.euro(o.listCents):"",off:o.percentOff?`−${o.percentOff} %`:"",month:months?`Soit ${this.ctx.euro(Math.round(o.cents/months))} par mois, payé une seule fois`:""}}
  packData(id=this.st.pack){const b=this.ctx.BUNDLES.find(x=>x.id===id)||this.ctx.BUNDLES[0],o=this.ctx.OFFERS[`bundle_${b.id}`];return {id:b.id,title:b.title,books:b.bookIds.map(i=>this.book(i)).filter(Boolean),now:o.amount,old:this.ctx.euro(o.listCents),off:`−${o.percentOff} %`}}
  codes(){return this.ctx.promos().filter(p=>!p.gift&&!p.pendingPayment&&this.ctx.promoActive(p))}
  promo(){return this.codes().find(p=>(p.code||p.id)===this.st.code)||null}
  codeText(p=this.promo()){
    if(!p)return "";const n=Number(p.tickets)||1,end=this.ctx.ms(p.validUntil),until=end?`, jusqu’au ${new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long"}).format(new Date(end))}`:"";
    if(p.reward==="percent")return `−${p.percent} % ${{pass:"sur PLUS et PRO",books:"sur les livres et les packs"}[p.scope]||"sur toute la boutique"}${until}`;
    if(p.reward==="tickets")return `${n} ticket${n>1?"s":""}, soit ${n} livre${n>1?"s":""} à garder${until}`;
    return `${this.ctx.promoLabel(p).replace(" · "," pendant ")}${until}`;
  }
  codeUrl(p=this.promo()){const a=SITE+"app.html";if(!p)return a+"#boutique";const c=encodeURIComponent(p.code||p.id);return p.reward==="percent"?`${a}?code=${c}${p.scope==="pass"?"#offres":"#boutique"}`:`${a}?cadeau=${c}`}
  defaults(T){
    const n=T.books;if(!n)return [];let l=this.pool();
    if(T.audio)l=l.filter(b=>this.ctx.AUDIO[b.id]);else if(T.cat)l=l.filter(b=>b.category===T.cat);else{const best=this.ctx.best,h=[...T.id].reduce((s,c)=>s+c.charCodeAt(0),0);l=l.filter(b=>best.has(b.id)&&!this.ctx.isFree(b));l=[...l.slice(h%l.length),...l.slice(0,h%l.length)]}
    if(l.length<n&&!T.audio)l=[...l,...this.pool().filter(b=>this.ctx.best.has(b.id)&&!l.includes(b))];
    return l.slice(0,n).map(b=>b.id);
  }
  mailBooks(T){const ids=this.st.books[T.id]||this.defaults(T);const l=ids.map(i=>this.book(i)).filter(Boolean);return l.length||T.optional?l:this.defaults({...T,books:1}).map(i=>this.book(i))}
  mail(T=this.T(),edited=true){
    const books=this.mailBooks(T),p=this.promo(),c=this.ctx,r=c.OFFERS.reader;
    const d={b:books[0]||this.pool()[0],books,nb:c.BOOKS.length,free:c.BOOKS.filter(b=>c.isFree(b)).length,promo:c.weekly().map(x=>x.book),p:b=>this.price(b),plus:this.offer("plus_year",12),pro:this.offer("pro_year",12),gift:this.offer("gift_plus"),reader:{now:r.amount,old:"",off:""},pack:this.packData(),codeText:this.codeText(p),codeUrl:this.codeUrl(p)};
    const m=T.make(d);m.subject=m.subjects[0];m.code=m.code?(p?.code||p?.id||"VOTRE-CODE"):"";const e=edited?this.st.edits[T.id]||{}:{};
    if(e.subject)m.subject=e.subject;if(e.pre!=null)m.pre=e.pre;if(e.title)m.title=e.title;if(e.body!=null)m.body=e.body.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);if(e.cta)m.cta=[e.cta,m.cta[1]];if(e.url)m.cta=[m.cta[0],e.url];
    return m;
  }
  T(){return MAILS.find(m=>m.id===this.st.mail)||MAILS[0]}
  audienceId(){return this.aud||this.st.aud[this.st.mail]||this.T().to}
  recipients(){return this.emails||this.s.contacts.audience(this.audienceId()).map(p=>p.email)}
  coverFull=b=>`${BASE}couverture/${encodeURIComponent(b.cover)}`;

  // ---------- Page ----------
  mount(root){
    this.root=root;root.innerHTML=`<div class="st st-mk"><div class="st-seg" role="group" aria-label="Type de contenu"><button type="button" data-view="mails">Mails</button><button type="button" data-view="images">Stories et images</button></div><div data-body></div></div>`;
    const R=root.firstElementChild;R.addEventListener("click",e=>this.click(e));R.addEventListener("input",e=>this.input(e));R.addEventListener("change",e=>this.change(e));
    this.draw();
  }
  draw(){this.root.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("on",b.dataset.view===this.st.view));this.st.view==="mails"?this.drawMails():this.drawImages()}
  update(){if(this.st.view==="mails"&&this.root?.querySelector("[data-to-count]")){this.drawRecipients();this.drawCodes()}}
  body(){return this.root.querySelector("[data-body]")}

  // Choix des livres, commun aux mails et aux images.
  bookPicker(ids,max){
    const {esc}=this.ctx;
    return `<div class="st-books">${ids.map((i,k)=>{const b=this.book(i);return b?`<button type="button" class="st-chip" data-unbook="${k}" title="Retirer ${esc(b.title)}"><img src="couverture/mail/${encodeURIComponent(b.cover.replace(/\.[a-z]+$/i,""))}.jpg" alt=""><span>${esc(b.title)}</span><i aria-hidden="true">×</i></button>`:""}).join("")}</div>
      <input class="st-input" type="search" data-book-q placeholder="${max>1?`Ajouter un livre (${max} au maximum)`:"Changer de livre"}" aria-label="Chercher un livre" autocomplete="off"><div class="st-found" data-found hidden></div>`;
  }
  findBooks(q){
    const n=this.ctx.norm(q),box=this.body().querySelector("[data-found]"),{esc}=this.ctx;
    const promo=new Set(this.ctx.weekly().map(x=>x.book.id)),list=(n?this.pool().filter(b=>this.ctx.norm(`${b.title} ${b.author} ${b.category}`).includes(n)):this.pool().filter(b=>promo.has(b.id))).slice(0,9);
    box.hidden=false;box.innerHTML=(n?"":`<p class="st-mute">En promo cette semaine</p>`)+(list.map(b=>`<button type="button" data-book="${b.id}"><img src="couverture/mail/${encodeURIComponent(b.cover.replace(/\.[a-z]+$/i,""))}.jpg" alt=""><span><strong>${esc(b.title)}</strong>${esc(b.author)}</span><b>${esc(this.price(b).now)}</b></button>`).join("")||`<p class="st-mute">Aucun livre trouvé</p>`);
  }
  pickBook(id){
    const add=(ids,max)=>max===1?[id]:ids.includes(id)?ids:[...ids,id].slice(-max);
    if(this.st.view==="mails"){const T=this.T();this.setMailBooks(add(this.mailBooks(T).map(b=>b.id),T.books||4))}else this.setImgBooks(add(this.imgIds(),this.M().need>1?5:1));
  }
  setMailBooks(ids){
    const T=this.T(),old=this.mailBooks(T),e=this.st.edits[T.id];this.st.books[T.id]=ids;
    // Un texte retouché à la main suit le changement de livre.
    if(e){const now=this.mailBooks(T);["subject","pre","title","body"].forEach(k=>{if(e[k])old.forEach((o,i)=>{const n=now[i];if(n)e[k]=e[k].split(o.title).join(n.title).split(o.author).join(n.author)})})}
    this.save();this.drawMails();
  }

  // ---------- Mails ----------
  drawMails(){
    const {esc}=this.ctx,T=this.T(),m=this.mail(),st=this.st,max=T.books||(T.optional?4:0);const top=this.body().querySelector(".st-list")?.scrollTop||0;
    this.body().innerHTML=`<div class="st-studio">
      <nav class="st-list" aria-label="Modèles de mails"><select class="st-input st-only-small" data-mail-select aria-label="Modèle de mail">${GROUPS.map((g,i)=>`<optgroup label="${esc(g)}">${MAILS.filter(x=>x.g===i).map(x=>`<option value="${x.id}" ${x.id===T.id?"selected":""}>${esc(x.name)}</option>`).join("")}</optgroup>`).join("")}</select>
        ${GROUPS.map((g,i)=>`<div class="st-group"><h4>${esc(g)}</h4>${MAILS.filter(x=>x.g===i).map(x=>`<button type="button" class="${x.id===T.id?"on":""}" data-mail="${x.id}">${esc(x.name)}</button>`).join("")}</div>`).join("")}</nav>
      <section class="st-stage"><div class="st-bar tight"><div class="st-seg small" role="group" aria-label="Aperçu">${[["desktop","Ordinateur"],["phone","Téléphone"],["image","Image"]].map(([k,l])=>`<button type="button" class="${st.look===k?"on":""}" data-look="${k}">${l}</button>`).join("")}</div><div class="st-seg small" role="group" aria-label="Couleur">${[["noir","Noir"],["blanc","Blanc"]].map(([k,l])=>`<button type="button" class="${st.theme===k?"on":""}" data-theme-mail="${k}">${l}</button>`).join("")}</div></div>
        <div class="st-inbox"><strong data-in-subject></strong><span data-in-pre></span></div><div class="st-preview" data-preview></div></section>
      <section class="st-side">
        <p class="st-when">${esc(T.when)}</p>
        <div class="st-out"><button class="st-btn st-main" type="button" data-act="copy-mail">Copier le mail</button><button class="st-btn" type="button" data-act="img">Télécharger l’image</button><button class="st-btn" type="button" data-act="copy-text">Copier le texte</button><button class="st-btn" type="button" data-act="copy-html">Copier le code</button><button class="st-btn" type="button" data-act="html">Télécharger le code</button></div>
        <p class="st-note">« Copier le mail » garde la mise en page : colle-le directement dans ta messagerie.</p>
        <div class="st-field"><label class="st-label" for="mkTo">Envoyer à</label><select class="st-input" id="mkTo" data-to>${this.emails?`<option value="_">Ma sélection</option>`:""}${AUDIENCES.map(a=>`<option value="${a[0]}" ${!this.emails&&this.audienceId()===a[0]?"selected":""}>${esc(a[1])}</option>`).join("")}</select><div class="st-row"><span class="st-mute" data-to-count></span><button class="st-link" type="button" data-act="copy-to">Copier les adresses</button><button class="st-link" type="button" data-act="mailto">Ouvrir ma messagerie</button></div></div>
        ${T.code?`<div class="st-field" data-codes></div>`:""}
        ${T.pack?`<div class="st-field"><label class="st-label" for="mkPack">Pack</label><select class="st-input" id="mkPack" data-pack>${this.ctx.BUNDLES.map(b=>`<option value="${b.id}" ${b.id===this.packData().id?"selected":""}>${esc(b.title)}</option>`).join("")}</select></div>`:""}
        ${max?`<div class="st-field"><span class="st-label">${max>1?"Livres":"Livre"}</span>${this.bookPicker(this.mailBooks(T).map(b=>b.id),max)}</div>`:""}
        <div class="st-field"><label class="st-label" for="mkSubject">Objet</label><input class="st-input" id="mkSubject" data-edit="subject" value="${esc(m.subject)}"><div class="st-ideas">${m.subjects.map(x=>`<button type="button" data-subject="${esc(x)}">${esc(x)}</button>`).join("")}</div></div>
        <div class="st-field"><label class="st-label" for="mkPre">Aperçu à côté de l’objet</label><input class="st-input" id="mkPre" data-edit="pre" value="${esc(m.pre)}"></div>
        <div class="st-field"><label class="st-label" for="mkTitle">Titre</label><input class="st-input" id="mkTitle" data-edit="title" value="${esc(m.title)}"></div>
        <div class="st-field"><label class="st-label" for="mkBody">Texte</label><textarea class="st-input" id="mkBody" data-edit="body" rows="11">${esc(m.body.join("\n\n"))}</textarea></div>
        <div class="st-field two"><div><label class="st-label" for="mkCta">Bouton</label><input class="st-input" id="mkCta" data-edit="cta" value="${esc(m.cta[0])}"></div><div><label class="st-label" for="mkUrl">Lien</label><input class="st-input" id="mkUrl" data-edit="url" value="${esc(m.cta[1])}"></div></div>
        <button class="st-link" type="button" data-act="reset" ${this.st.edits[T.id]?"":"hidden"}>Remettre le texte d’origine</button>
        <button class="st-btn wide" type="button" data-act="all-mails">Télécharger les ${MAILS.length} mails</button>
      </section></div>`;
    this.body().querySelector(".st-list").scrollTop=top;this.drawCodes();this.drawRecipients();this.preview();
  }
  drawRecipients(){const el=this.body().querySelector("[data-to-count]");if(!el)return;const n=this.recipients().length;el.textContent=`${n} personne${n>1?"s":""}`}
  drawCodes(){
    const el=this.body().querySelector("[data-codes]");if(!el)return;const {esc}=this.ctx,l=this.codes();
    el.innerHTML=`<label class="st-label" for="mkCode">Code promo</label><select class="st-input" id="mkCode" data-code><option value="">${l.length?"Choisir un code":"Aucun code actif"}</option>${l.map(p=>{const c=p.code||p.id;return `<option value="${esc(c)}" ${c===this.st.code?"selected":""}>${esc(c)} (${esc(this.codeText(p))})</option>`}).join("")}</select><div class="st-ideas"><span class="st-mute">Créer un code pour 14 jours :</span>${[["percent",10,"−10 %"],["percent",20,"−20 %"],["percent",30,"−30 %"],["plus","1m","PLUS 1 mois"],["tickets",3,"3 tickets"]].map(([r,v,t])=>`<button type="button" data-new-code="${r}:${v}">${t}</button>`).join("")}</div>`;
  }
  preview(){
    const box=this.body().querySelector("[data-preview]"),m=this.mail(),look=this.st.look;if(!box)return;
    this.body().querySelector("[data-in-subject]").textContent=m.subject;this.body().querySelector("[data-in-pre]").textContent=m.pre;
    if(look==="image"){const t=this.tok=Symbol();box.classList.add("busy");mailImage(m,{base:BASE,theme:this.st.theme,coverSrc:this.coverFull}).then(cv=>{if(this.tok!==t)return;cv.className="st-mailimg";box.replaceChildren(cv)}).catch(err=>{console.error(err);box.innerHTML=`<p class="st-empty">Une image n’a pas pu se charger.</p>`}).finally(()=>box.classList.remove("busy"));return}
    this.tok=null;const w=look==="phone"?390:680;let f=box.querySelector("iframe");
    if(!f){f=document.createElement("iframe");f.title="Aperçu du mail";f.setAttribute("sandbox","allow-same-origin");box.replaceChildren(f)}
    const fit=()=>{const d=f.contentDocument;if(!d?.body)return;const k=Math.min(1,box.clientWidth/w),h=d.body.firstElementChild?.nextElementSibling?.offsetHeight||d.body.scrollHeight;f.style.cssText=`width:${w}px;height:${h}px;transform:scale(${k});margin-left:${(box.clientWidth-w*k)/2}px`;box.style.height=`${h*k}px`};
    f.onload=()=>{fit();f.contentDocument.querySelectorAll("img").forEach(i=>i.addEventListener("load",fit));f.contentDocument.addEventListener("click",e=>e.preventDefault());f.contentDocument.fonts?.ready.then(fit)};
    f.srcdoc=mailHtml(m,{base:BASE,theme:this.st.theme});
  }
  input(e){
    const t=e.target;
    if(t.dataset.bookQ!=null)return this.findBooks(t.value);
    if(t.dataset.edit){const id=this.st.mail;(this.st.edits[id]=this.st.edits[id]||{})[t.dataset.edit]=t.value;this.save();const r=this.body().querySelector('[data-act="reset"]');if(r)r.hidden=false;clearTimeout(this.tm);this.tm=setTimeout(()=>this.preview(),220);return}
    if(t.dataset.img){const M=this.st.model;(this.st.imgEdits[M]=this.st.imgEdits[M]||{})[t.dataset.img]=t.value;this.save();clearTimeout(this.tm);this.tm=setTimeout(()=>this.paint(),160)}
  }
  change(e){
    const t=e.target,st=this.st;
    if(t.dataset.mailSelect!=null){st.mail=t.value;this.save();return this.drawMails()}
    if(t.dataset.to!=null){if(t.value!=="_"){this.emails=null;this.aud=null;st.aud[st.mail]=t.value;this.save()}return this.drawRecipients()}
    if(t.dataset.code!=null){st.code=t.value;this.save();return this.st.view==="mails"?this.drawMails():this.drawImages()}
    if(t.dataset.pack!=null){st.pack=t.value;this.save();return this.drawMails()}
    if(t.dataset.imgPack!=null){if(!t.value)return;const p=this.packData(t.value);st.imgBooks=p.books.slice(0,5).map(b=>b.id);st.imgEdits.selection={title:p.title,text:`${p.books.length} livres, à vous pour toujours.`,now:p.now,old:p.old,off:p.off};this.save();return this.drawImages()}
    if(t.dataset.imgPlan!=null){st.plan=t.value;this.save();return this.drawImages()}
  }
  async copyRich(m){
    const html=mailInner(m,{theme:this.st.theme}),text=mailText(m);
    if(navigator.clipboard?.write&&window.ClipboardItem){await navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([html],{type:"text/html"}),"text/plain":new Blob([text],{type:"text/plain"})})]);return}
    const d=document.createElement("div");d.contentEditable="true";d.style.cssText="position:fixed;left:-9999px";d.innerHTML=html;document.body.appendChild(d);const r=document.createRange();r.selectNodeContents(d);const s=getSelection();s.removeAllRanges();s.addRange(r);document.execCommand("copy");s.removeAllRanges();d.remove();
  }
  async newCode(spec){
    const [r,v]=spec.split(":"),end=new Date(Date.now()+14*86400000),until=`${end.getFullYear()}-${String(end.getMonth()+1).padStart(2,"0")}-${String(end.getDate()).padStart(2,"0")}`;
    const code=await this.ctx.createPromo({reward:r,audience:"all",validUntil:until,...(r==="percent"?{percent:Number(v),scope:"all"}:r==="tickets"?{tickets:Number(v)}:{duration:v})});
    if(code){this.st.code=code;this.save();this.st.view==="mails"?this.drawMails():this.drawImages()}
  }
  async click(e){
    const b=e.target.closest("button");if(!b)return;const x=b.dataset,st=this.st,{toast,copy}=this.ctx;
    try{
      if(x.view){st.view=x.view;this.save();return this.draw()}
      if(x.mail){st.mail=x.mail;this.save();return this.drawMails()}
      if(x.look){st.look=x.look;this.save();return this.drawMails()}
      if(x.themeMail){st.theme=x.themeMail;this.save();return this.drawMails()}
      if(x.subject){(st.edits[st.mail]=st.edits[st.mail]||{}).subject=x.subject;this.save();this.body().querySelector("#mkSubject").value=x.subject;return this.preview()}
      if(x.book)return this.pickBook(Number(x.book));
      if(x.unbook!=null){const k=Number(x.unbook);if(st.view==="mails"){const T=this.T(),ids=this.mailBooks(T).map(q=>q.id);ids.splice(k,1);if(!ids.length&&!T.optional)return this.body().querySelector("[data-book-q]").focus();return this.setMailBooks(ids)}const ids=this.imgIds();ids.splice(k,1);if(!ids.length)return this.body().querySelector("[data-book-q]").focus();return this.setImgBooks(ids)}
      if(x.newCode){b.disabled=true;return await this.newCode(x.newCode)}
      if(x.model){st.model=x.model;this.save();return this.drawImages()}
      if(x.format){st.format=x.format;this.save();this.body().querySelectorAll("[data-format]").forEach(q=>q.classList.toggle("on",q.dataset.format===x.format));return this.paint()}
      if(x.bg){st.bg[st.model]=x.bg;this.save();this.body().querySelectorAll("[data-bg]").forEach(q=>q.classList.toggle("on",q.dataset.bg===x.bg));return this.paint()}
      const m=x.act&&st.view==="mails"?this.mail():null,name=`PROMET-${st.mail}`;
      const busy=async(label,fn)=>{const t=b.textContent;b.disabled=true;b.textContent=label;try{await fn()}finally{b.disabled=false;b.textContent=t}};
      if(m?.code&&!this.promo()&&["copy-mail","copy-text","copy-html","html","img"].includes(x.act)){this.body().querySelector("#mkCode")?.focus();return toast("Choisis ou crée d’abord un code promo")}
      switch(x.act){
        case "copy-mail":await this.copyRich(m);return toast("Mail copié avec sa mise en page");
        case "copy-text":await copy(`${m.subject}\n\n${mailText(m)}`);return toast("Texte copié");
        case "copy-html":await copy(mailHtml(m,{theme:st.theme}));return toast("Code copié");
        case "html":return saveBlob(new Blob([mailHtml(m,{theme:st.theme})],{type:"text/html"}),name+".html");
        case "img":return await busy("Préparation…",async()=>saveBlob(await toBlob(await mailImage(m,{base:BASE,theme:st.theme,coverSrc:this.coverFull})),name+".png"));
        case "copy-to":{const l=this.recipients();if(!l.length)return toast("Personne dans cette liste");await copy(l.join(", "));return toast(`${l.length} adresse${l.length>1?"s copiées":" copiée"} · colle-les en Cci`)}
        case "mailto":{const l=this.recipients();if(l.length>40){await copy(l.join(", "));toast(`${l.length} adresses copiées · colle-les en Cci`)}location.href=`mailto:?${l.length&&l.length<=40?`bcc=${encodeURIComponent(l.join(","))}&`:""}subject=${encodeURIComponent(m.subject)}`;return}
        case "reset":delete st.edits[st.mail];this.save();return this.drawMails();
        case "all-mails":return await busy("Préparation…",async()=>{const files=[],ready=MAILS.filter(T=>!T.code||this.promo());if(ready.length<MAILS.length)toast("Mails avec code promo laissés de côté : aucun code choisi");for(const T of ready){const q=this.mail(T),f=`${String(T.g+1).padStart(2,"0")}-${slug(GROUPS[T.g])}/${slug(T.name)}`;files.push({name:f+".html",data:mailHtml(q,{theme:st.theme})},{name:f+".txt",data:`Objet : ${q.subject}\nAperçu : ${q.pre}\nPour : ${audienceName(T.to)}\nQuand : ${T.when}\n\n${mailText(q)}`},{name:f+".jpg",data:await toBlob(await mailImage(q,{base:BASE,theme:st.theme,coverSrc:this.coverFull}),"image/jpeg",.9)});b.textContent=`${files.length/3} sur ${ready.length}`}saveBlob(await makeZip(files),"PROMET-mails.zip")});
        case "save-img":return await busy("Préparation…",async()=>saveBlob(await toBlob(await renderImage(this.imgData())),this.imgName()+".png"));
        case "save-formats":return await busy("Préparation…",async()=>{const files=[];for(const f of FORMATS)files.push({name:`${this.imgName(f.id)}.png`,data:await toBlob(await renderImage({...this.imgData(),format:f.id}))});saveBlob(await makeZip(files),`${this.imgName("formats")}.zip`)});
        case "kit":return await busy("Préparation…",()=>this.kit(b));
        case "copy-caption":await copy(this.caption());return toast("Légende copiée");
        case "img-reset":delete st.imgEdits[st.model];delete st.bg[st.model];this.save();return this.drawImages();
      }
    }catch(err){console.error(err);toast(err?.name==="NotAllowedError"?"Safari a refusé la copie · réessaie":"Impossible pour le moment")}
  }

  // ---------- Stories et images ----------
  M(){return MODELS.find(m=>m.id===this.st.model)||MODELS[0]}
  imgIds(M=this.M()){
    let ids=this.st.imgBooks.filter(i=>this.book(i));
    if(M.id==="audio"&&!ids.some(i=>this.ctx.AUDIO[i]))ids=[Number(Object.keys(this.ctx.AUDIO)[0])];
    if(M.id==="promo"&&!ids.length)ids=[this.ctx.weekly()[0].book.id];
    if(M.need>1){for(const b of this.pool().filter(b=>this.ctx.best.has(b.id))){if(ids.length>=M.need)break;if(!ids.includes(b.id))ids.push(b.id)}return ids.slice(0,5)}
    return (ids.length?ids:[[...this.ctx.best][0]]).slice(M.id==="audio"?ids.findIndex(i=>this.ctx.AUDIO[i]):0).slice(0,1);
  }
  setImgBooks(ids){const st=this.st;st.imgBooks=ids;Object.values(st.imgEdits).forEach(e=>["title","text","now","old","off","big"].forEach(k=>delete e[k]));this.save();this.drawImages()}
  // Textes proposés pour chaque modèle, avant retouche.
  imgBase(M=this.M()){
    const b=this.book(this.imgIds(M)[0]),pr=b?this.price(b):{},p=this.promo(),plan=this.st.plan,g=this.offer(`gift_${plan}`),y=id=>this.offer(`${id}_year`);
    const V={now:pr.now||"",old:pr.old||"",off:pr.off||""};
    switch(M.id){
      case "couverture":return {kicker:"",title:b.title,text:line1(b.synopsis),cta:"",...V};
      case "affiche":return {kicker:b.category,title:b.title,text:line1(b.synopsis),cta:"",...V};
      case "phrase":return {kicker:"",title:b.title,text:line1(b.synopsis),...V};
      case "promo":return {kicker:pr.off?"Jusqu’à dimanche":"",big:pr.off||pr.now,title:b.title,text:"À vous pour toujours.",cta:"",...V};
      case "selection":return {kicker:"",title:"Que lire ce mois-ci ?",text:"",cta:"",now:"",old:"",off:""};
      case "plus":return {kicker:"Pendant 1 an",text:"Payé une seule fois, sans abonnement.",lines:"5 livres par mois, à vous pour toujours\nLecture, audio et PDF de vos livres\nSans publicité",cta:"",now:y("plus").now,old:y("plus").old,off:y("plus").off};
      case "pro":return {kicker:"Pendant 1 an",text:"Payé une seule fois, sans abonnement.",lines:"Tout le catalogue en illimité\n10 livres par mois, à vous pour toujours\nSans publicité",cta:"",now:y("pro").now,old:y("pro").old,off:y("pro").off};
      case "code":{const pc=p?.reward==="percent",t=this.codeText(p);return {kicker:"Pour vous",title:p?(pc?`−${p.percent} %`:p.reward==="tickets"?t.split(",")[0]:this.ctx.promoLabel(p).replace(" · "," ")):"Votre réduction",text:p?(pc?t.replace(/^−\d+ % /,"").replace(/^./,c=>c.toUpperCase()):"Offert avec ce code."):"",cta:pc||!p?"À entrer au moment de payer":"À activer sur editionspromet.fr"}}
      case "cadeau":return {kicker:"Cartes cadeaux",title:"Offrez un an de lecture",text:"À votre nom, à imprimer ou à envoyer.",cta:"",now:g.now,old:g.old,off:g.off};
      case "audio":return {kicker:"Livre audio",title:b.title,text:`De ${b.author}. À écouter en entier dans PROMET.`,cta:"",...V};
    }
  }
  imgData(M=this.M(),clean=false){
    const f={...this.imgBase(M),...(clean?{}:this.st.imgEdits[M.id]||{})},books=this.imgIds(M).map(i=>this.book(i)),p=this.promo();
    return {...f,model:M.id,format:this.st.format,bg:(!clean&&this.st.bg[M.id])||M.bg,base:BASE,covers:books.map(this.coverFull),author:books[0]?.author||"",price:f.now?{now:f.now,old:f.old,off:f.off}:null,lines:String(f.lines||"").split("\n").map(x=>x.trim()).filter(Boolean),code:p?.code||p?.id||"VOTRE-CODE",plan:this.st.plan.toUpperCase()};
  }
  imgName(fmt=this.st.format){const M=this.M(),b=this.book(this.imgIds()[0]);return ["PROMET",M.id,M.need===1?slug(b.title):"",fmt].filter(Boolean).join("-")}
  caption(M=this.M()){
    const d=this.imgData(M),b=this.book(this.imgIds(M)[0]),tag=t=>"#"+slug(t).replace(/-/g,""),price=d.price?d.price.now==="Gratuit"?"Gratuit":`${d.price.now}${d.price.old?` au lieu de ${d.price.old}`:""}`:"",end="editionspromet.fr",base=["#lecture","#livres","#promet"];
    if(M.need===1)return [`${b.title}, de ${b.author}`,b.synopsis.split(/(?<=[.!?])\s+/).slice(0,3).join(" "),M.id==="audio"?"À écouter en entier dans PROMET.":price?`${price}${price==="Gratuit"?"":", à vous pour toujours"}.`:"",end,[...new Set([...base,tag(b.author),tag(b.category)])].join(" ")].filter(Boolean).join("\n\n");
    if(M.id==="selection")return [d.title,this.imgIds(M).map(i=>this.book(i)).map(x=>`${x.title}, ${x.author}`).join("\n"),price,end,[...base,"#idéelecture"].join(" ")].filter(Boolean).join("\n\n");
    if(M.id==="code")return [d.title,[d.text,`Code : ${d.code}`].filter(Boolean).join("\n"),end,base.join(" ")].join("\n\n");
    if(M.id==="cadeau")return [d.title,d.text,price,end,[...base,"#idéecadeau"].join(" ")].filter(Boolean).join("\n\n");
    return [`PROMET ${M.name}, ${price} pour 1 an`,d.lines.join("\n"),d.text,end,base.join(" ")].filter(Boolean).join("\n\n");
  }
  fields(){
    const {esc}=this.ctx,M=this.M().id,f={...this.imgBase(),...(this.st.imgEdits[M]||{})},F=(k,l,area)=>f[k]==null?"":`<div class="st-field"><label class="st-label" for="im-${k}">${l}</label>${area?`<textarea class="st-input" id="im-${k}" data-img="${k}" rows="${area}">${esc(f[k])}</textarea>`:`<input class="st-input" id="im-${k}" data-img="${k}" value="${esc(f[k])}">`}</div>`;
    return F("kicker","Petit texte du haut")+F("big","Grand texte")+F("title","Titre")+F("text",M==="phrase"?"Phrase":"Texte",3)+F("lines","Avantages, un par ligne",4)+(f.now==null?"":`<div class="st-field three">${[["now","Prix"],["old","Ancien prix"],["off","Réduction"]].map(([k,l])=>`<div><label class="st-label" for="im-${k}">${l}</label><input class="st-input" id="im-${k}" data-img="${k}" value="${esc(f[k])}"></div>`).join("")}</div>`)+F("cta",M==="code"?"Sous le code":"Bouton");
  }
  drawImages(){
    const st=this.st,M=this.M(),{esc}=this.ctx,bg=st.bg[M.id]||M.bg,touched=st.imgEdits[M.id]||st.bg[M.id];const y=this.body().querySelector(".st-models")?.scrollTop||0;
    this.body().innerHTML=`<div class="st-studio img">
      <nav class="st-models" aria-label="Modèles d’images">${MODELS.map(m=>`<button type="button" class="${m.id===M.id?"on":""}" data-model="${m.id}"><span data-thumb="${m.id}"></span>${esc(m.name)}</button>`).join("")}</nav>
      <section class="st-stage"><div class="st-bar tight"><div class="st-seg small" role="group" aria-label="Format">${FORMATS.map(f=>`<button type="button" class="${f.id===st.format?"on":""}" data-format="${f.id}" title="${f.sub}">${f.label}</button>`).join("")}</div></div><div class="st-canvas" data-canvas></div></section>
      <section class="st-side">
        <div class="st-out"><button class="st-btn st-main" type="button" data-act="save-img">Télécharger l’image</button><button class="st-btn" type="button" data-act="save-formats">Les 4 formats</button>${M.need===1?`<button class="st-btn" type="button" data-act="kit">Tout le kit du livre</button>`:""}<button class="st-btn" type="button" data-act="copy-caption">Copier la légende</button></div>
        ${M.need?`<div class="st-field"><span class="st-label">${M.need>1?"Livres":"Livre"}</span>${this.bookPicker(this.imgIds(),M.need>1?5:1)}</div>`:""}
        ${M.id==="selection"?`<div class="st-field"><label class="st-label" for="imPack">Ou un pack de la boutique</label><select class="st-input" id="imPack" data-img-pack><option value="">Choisir un pack</option>${this.ctx.BUNDLES.map(b=>`<option value="${b.id}">${esc(b.title)}</option>`).join("")}</select></div>`:""}
        ${M.id==="cadeau"?`<div class="st-field"><label class="st-label" for="imPlan">Carte</label><select class="st-input" id="imPlan" data-img-plan><option value="plus" ${st.plan==="plus"?"selected":""}>PLUS</option><option value="pro" ${st.plan==="pro"?"selected":""}>PRO</option></select></div>`:""}
        ${M.id==="code"?`<div class="st-field" data-codes></div>`:""}
        <div class="st-field"><span class="st-label">Fond</span><div class="st-bgs">${BACKGROUNDS.filter(([k])=>k!=="couverture"||M.need).map(([k,l])=>`<button type="button" class="b-${k} ${k===bg?"on":""}" data-bg="${k}"><i></i>${l}</button>`).join("")}</div></div>
        ${this.fields()}
        ${touched?`<button class="st-link" type="button" data-act="img-reset">Remettre le modèle d’origine</button>`:""}
      </section></div>`;
    this.body().querySelector(".st-models").scrollTop=y;this.drawCodes();this.paint();this.thumbs();
  }
  async paint(){
    const t=this.tok=Symbol(),box=this.body().querySelector("[data-canvas]");if(!box)return;box.classList.add("busy");
    try{const cv=await renderImage(this.imgData(),Math.min(1,900/FORMATS.find(f=>f.id===this.st.format).w*1));if(this.tok!==t)return;cv.setAttribute("role","img");cv.setAttribute("aria-label",`Aperçu ${this.M().name}`);box.dataset.f=this.st.format;box.replaceChildren(cv)}
    catch(err){console.error(err);if(this.tok===t)box.innerHTML=`<p class="st-empty">Une image n’a pas pu se charger.</p>`}
    if(this.tok===t)box.classList.remove("busy");
  }
  async thumbs(){const t=this.ttok=Symbol();for(const m of MODELS){try{const cv=await renderImage({...this.imgData(m,true),format:"portrait"},.14);if(this.ttok!==t)return;this.body().querySelector(`[data-thumb="${m.id}"]`)?.replaceChildren(cv)}catch{}}}
  // Toutes les images utiles pour un livre, dans tous les formats, avec les légendes.
  async kit(btn){
    const b=this.book(this.imgIds()[0]),keep=clone(this.st);this.st.imgBooks=[b.id];
    try{
      const list=["couverture","affiche","phrase",this.price(b).off?"promo":"",this.ctx.AUDIO[b.id]?"audio":""].filter(Boolean).map(id=>MODELS.find(m=>m.id===id)),files=[],total=list.length*FORMATS.length;
      for(const M of list){for(const f of FORMATS){files.push({name:`${M.id}-${f.id}.jpg`,data:await toBlob(await renderImage({...this.imgData(M),format:f.id}),"image/jpeg",.93)});btn.textContent=`${files.length} sur ${total}`}}
      files.push({name:"legendes.txt",data:list.map(M=>`${M.name}\n\n${this.caption(M)}`).join("\n\n----------\n\n")});
      saveBlob(await makeZip(files),`PROMET-kit-${slug(b.title)}.zip`);
    }finally{this.st=keep}
  }
}
