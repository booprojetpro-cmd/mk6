// Pages secondaires : fermeture vers la page d'avant, fichiers à déposer, envoi des formulaires sur le chat Telegram PROMET.
(() => {
  const $$ = (s, e = document) => [...e.querySelectorAll(s)];
  $$('.fermer').forEach(a => a.addEventListener('click', e => {
    let interne = false; try {interne = new URL(document.referrer).origin === location.origin} catch {}
    if (interne && history.length > 1) {e.preventDefault(); history.back()}
  }));

  // Au téléphone, la croix se range quand on descend et revient dès qu'on remonte.
  let y0 = scrollY; addEventListener('scroll', () => {const y = scrollY, d = y - y0; if (Math.abs(d) < 8) return; y0 = y; $$('.fermer').forEach(a => a.classList.toggle('range', innerWidth < 900 && d > 0 && y > 120))}, {passive: true});

  $$('.fichier').forEach(z => {
    const i = z.querySelector('input'), t = z.querySelector('b'), s = z.querySelector('small'), avant = [t.textContent, s.textContent];
    const montre = () => {const f = i.files[0]; z.classList.toggle('bon', !!f); z.classList.remove('rate'); t.textContent = f ? f.name : avant[0]; s.textContent = f ? `${(f.size / 1048576).toFixed(1).replace('.', ',')} Mo. Toucher pour changer.` : avant[1]};
    i.addEventListener('change', montre);
    ['dragenter', 'dragover'].forEach(n => z.addEventListener(n, () => z.classList.add('dessus')));
    ['dragleave', 'drop'].forEach(n => z.addEventListener(n, () => z.classList.remove('dessus')));
  });

  const TG = window.PROMET_TELEGRAM;
  const appel = async (methode, corps) => {
    const r = await fetch(`https://api.telegram.org/bot${TG.token}/${methode}`, {method: 'POST', body: corps});
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.description || r.status);
  };
  const texte = async t => {for (let i = 0; i < t.length; i += 3900) await appel('sendMessage', new URLSearchParams({chat_id: TG.chat, text: t.slice(i, i + 3900)}))};
  const fichier = (f, legende) => {const c = new FormData(); c.append('chat_id', TG.chat); c.append('caption', legende.slice(0, 1000)); c.append('document', f, f.name); return appel('sendDocument', c)};

  $$('form[data-envoi]').forEach(form => {
    const etat = form.querySelector('.etat'), bt = form.querySelector('[type=submit]'), nom = bt.textContent, cle = 'promet.envoi.' + form.id;
    const dire = (t, non) => {etat.textContent = t; etat.classList.toggle('non', !!non)};
    const champs = () => $$('input,select,textarea', form).filter(c => !c.closest('.miel'));
    const erreur = c => {
      if (c.type === 'file') {
        const f = c.files[0];
        if (!f) return c.required ? 'Ajoutez le fichier demandé.' : '';
        if (c.accept.includes('.pdf') && !c.accept.includes('image') && !/\.pdf$/i.test(f.name)) return 'Le fichier doit être un PDF.';
        return f.size > (+c.dataset.max || 45) * 1048576 ? `Le fichier dépasse ${c.dataset.max || 45} Mo.` : '';
      }
      if (c.type === 'checkbox') return c.required && !c.checked ? 'Cochez la case pour continuer.' : '';
      if (c.required && !c.value.trim()) return 'Complétez les champs obligatoires.';
      if (c.type === 'email' && c.value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.value.trim())) return 'Cette adresse e-mail n’est pas complète.';
      if (c.dataset.chiffres && c.value.replace(/\D/g, '').length !== +c.dataset.chiffres) return `Le numéro doit contenir ${c.dataset.chiffres} chiffres.`;
      return c.checkValidity() ? '' : c.validationMessage;
    };
    form.addEventListener('input', e => e.target.classList.remove('rate'));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (form.querySelector('.miel input')?.value) return;
      const rates = champs().map(c => [c, erreur(c)]).filter(x => x[1]);
      champs().forEach(c => c.classList.remove('rate'));
      if (rates.length) {rates.forEach(([c]) => c.classList.add('rate')); dire(rates[0][1], true); rates[0][0].focus(); return}
      let dernier = 0; try {dernier = +localStorage.getItem(cle) || 0} catch {}
      if (Date.now() - dernier < 30000) {dire('Votre demande vient d’être envoyée. Attendez un instant avant d’en envoyer une autre.', true); return}
      const ref = form.dataset.ref ? `${form.dataset.ref}-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${Math.random().toString(36).slice(2, 7).toUpperCase()}` : '';
      const lignes = [form.dataset.envoi, '']; if (ref) lignes.push(`🆔 ${ref}`);
      const longs = [], fichiers = [];
      champs().forEach(c => {
        if (c.type === 'checkbox') return;
        if (c.type === 'file') {if (c.files[0]) {fichiers.push([c.files[0], c.dataset.l || '']); lignes.push(`📎 ${c.files[0].name}`)} return}
        const v = c.value.trim(); if (!v) return;
        (c.tagName === 'TEXTAREA' ? longs : lignes).push(c.tagName === 'TEXTAREA' ? `\n${c.dataset.l}\n${v}` : `${c.dataset.l} ${v}`);
      });
      const qui = champs().filter(c => c.dataset.qui !== undefined).map(c => c.value.trim()).join(' · ');
      bt.disabled = true; bt.textContent = fichiers.length ? 'Envoi du fichier…' : 'Envoi…'; dire('');
      try {
        // Le fichier part en premier : on n'annonce une demande que si elle est complète.
        for (const [f, l] of fichiers) await fichier(f, `${l}\n${qui}`);
        await texte([...lignes, ...longs, '', `🕒 ${new Date().toLocaleString('fr-FR')}`].join('\n'));
        try {localStorage.setItem(cle, String(Date.now()))} catch {}
        const fini = document.createElement('div'); fini.className = 'bloc fini'; fini.tabIndex = -1; fini.setAttribute('role', 'status');
        const h = document.createElement('h2'), p = document.createElement('p'); h.className = 'gros'; h.textContent = form.dataset.fini; p.textContent = form.dataset.suite; fini.append(h, p);
        if (ref) {const r = document.createElement('p'), b = document.createElement('strong'); b.textContent = ref; r.append('Référence à garder : ', b); fini.append(r)}
        const bloc = form.closest('.bloc'); bloc.replaceWith(fini); fini.focus({preventScroll: true}); fini.scrollIntoView({block: 'center'});
      } catch (err) {
        console.error('Envoi:', err); bt.disabled = false; bt.textContent = nom;
        dire('L’envoi n’est pas passé. Réessayez dans un instant, ou écrivez à editionspromet@protonmail.com.', true);
      }
    });
  });
})();
