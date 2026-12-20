#!/usr/bin/env python3
"""Récupère le texte d'une œuvre sur fr.wikisource.org (domaine public), sous-pages comprises, en texte brut.
Les vers gardent leurs retours à la ligne ; les sous-pages sont séparées par « === titre === ».
Usage : python3 outils/wikisource.py "Titre exact de la page" sortie.txt
        python3 outils/wikisource.py --cherche "mots"     (liste les pages correspondantes)"""
import json, re, sys, time, html, urllib.parse, urllib.request

API = "https://fr.wikisource.org/w/api.php"
UA = {"User-Agent": "EditionsPrometSEO/1.0 (https://editionspromet.fr)"}

def api(**p):
    p["format"] = "json"
    u = API + "?" + urllib.parse.urlencode(p)
    for k in range(4):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read())
        except Exception:
            time.sleep(3 * (k + 1))
    raise RuntimeError("API Wikisource injoignable")

def parse(title):
    r = api(action="parse", page=title, prop="text|links", redirects=1, disableeditsection=1)
    return r["parse"]["title"], r["parse"]["text"]["*"]

DROP = re.compile(r'<(table|div|span|sup|small)[^>]*class="[^"]*(ws-noexport|headertemplate|ws-header|reference|mw-references|noprint|navigation|ws-summary|pagenum|ws-pagenum|mw-editsection|wst-header)[^"]*"[^>]*>.*?</\1>', re.S)

def to_text(h):
    h = re.sub(r"<style.*?</style>|<script.*?</script>", "", h, flags=re.S)
    for _ in range(3): h = DROP.sub("", h)
    h = re.sub(r'<span[^>]*class="[^"]*pagenum[^"]*"[^>]*>.*?</span>', "", h, flags=re.S)
    h = re.sub(r'<span style="visibility:hidden; color:transparent;">.*?</span>', "", h, flags=re.S)   # moitié de vers répétée
    h = re.sub(r'<span[^>]*id="\d+"[^>]*>\d+</span>', "", h)                                          # numéros de vers
    h = re.sub(r'<span id="header(prev|next)">.*?</span></span>', "", h, flags=re.S)
    h = re.sub(r'<div[^>]*>\s*<span id="header(prev|next)">.*?</div>', "", h, flags=re.S)
    h = re.sub(r'<sup[^>]*class="reference"[^>]*>.*?</sup>', "", h, flags=re.S)
    h = re.sub(r"<figure.*?</figure>", "", h, flags=re.S)
    h = re.sub(r'<div style="padding-bottom:[^"]*">\s*</div>', "", h)
    # un poème coupé par un saut de page = plusieurs <div class="poem"> qui se suivent : on les recolle
    # (une strophe qui commence en haut de page garde son <br /> initial, donc sa ligne vide)
    h = re.sub(r'\s*</p>\s*</div>(?:\s|&#32;|<span>\s*</span>|<span><span class="pagenum[^>]*></span></span>)*<div[^>]*class="poem[^"]*"[^>]*>\s*<p>', "<br />", h)
    h = re.sub(r'<div[^>]*class="poem[^"]*"[^>]*>\s*<p>(.*?)</p>\s*</div>', lambda m: "<pre-poem>" + m.group(1).replace("\n", "") + "</pre-poem>\n\n", h, flags=re.S)
    h = re.sub(r"<br\s*/?>", "\n", h)
    h = re.sub(r"</(p|div|h\d|li|tr|dd|dt|blockquote)>", "\n\n", h)
    h = re.sub(r"<[^>]+>", "", h)
    t = html.unescape(h).replace("\xa0", " ").replace("\u202f", " ").replace("\ufeff", "")
    t = re.sub(r"[ \t]+\n", "\n", t)
    t = re.sub(r"\n{3,}", "\n\n", t)
    t = re.sub(r"^\s*[◄►].*$|^.*\s[◄►]\s*$", "", t, flags=re.M)
    return t.strip()

def subpages(title, h):
    base = "/wiki/" + urllib.parse.quote(title.replace(" ", "_"), safe="") + "/"
    seen, out = set(), []
    for m in re.finditer(r'href="(/wiki/[^"#]+)"', h):
        u = m.group(1)
        if u.startswith(base) or urllib.parse.unquote(u).startswith("/wiki/" + title.replace(" ", "_") + "/"):
            t = urllib.parse.unquote(u[6:]).replace("_", " ")
            if t not in seen: seen.add(t); out.append(t)
    return out

def fetch(title):
    t, h = parse(title)
    subs = subpages(t, h)
    if not subs: return f"=== {t} ===\n" + to_text(h)
    parts = []
    if len(subs) > 1: subs = [x for x in subs if not x.endswith(("/Texte entier", "/Liste des éditions"))]
    for s in subs:
        time.sleep(0.5)
        try: st, sh = parse(s)
        except Exception as e: print("échec", s, e, file=sys.stderr); continue
        parts.append(f"=== {st.split('/', 1)[-1]} ===\n" + to_text(sh))
    return "\n\n".join(parts)

if __name__ == "__main__":
    if sys.argv[1] == "--cherche":
        r = api(action="query", list="search", srsearch=" ".join(sys.argv[2:]), srlimit=15)
        for x in r["query"]["search"]: print(x["title"], "|", x.get("wordcount"))
    else:
        txt = fetch(sys.argv[1])
        open(sys.argv[2], "w", encoding="utf-8").write(txt)
        print(len(txt.split()), "mots ->", sys.argv[2])
