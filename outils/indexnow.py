#!/usr/bin/env python3
"""Soumet les URL du site à IndexNow (Bing, Yandex, Seznam, Naver… ; Bing alimente ChatGPT et Copilot).
Clé : /797bbdcd46df51e16ebb363f9d1e3c73.txt
  python3 outils/indexnow.py            -> URL dont le lastmod du sitemap est aujourd'hui (pages nouvelles ou modifiées)
  python3 outils/indexnow.py --depuis 2026-12-20   -> URL modifiées depuis cette date
  python3 outils/indexnow.py --tout     -> toutes les URL des sitemaps
À lancer APRÈS la fin du déploiement GitHub Pages (les URL doivent répondre 200)."""
import re, json, sys, os, urllib.request
from datetime import date
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K, HOST = "797bbdcd46df51e16ebb363f9d1e3c73", "editionspromet.fr"
depuis = sys.argv[sys.argv.index("--depuis") + 1] if "--depuis" in sys.argv else date.today().isoformat()
tout = "--tout" in sys.argv
idx = open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8").read()
urls = []
for sm in re.findall(r"<loc>([^<]+)</loc>", idx):
    x = open(os.path.join(ROOT, sm.split(HOST + "/", 1)[1]), encoding="utf-8").read()
    for loc, lm in re.findall(r"<loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>", x):
        if tout or lm >= depuis: urls.append(loc)
print(len(urls), "URL à soumettre")
for i in range(0, len(urls), 9000):
    body = json.dumps({"host": HOST, "key": K, "keyLocation": f"https://{HOST}/{K}.txt", "urlList": urls[i:i + 9000]}).encode()
    q = urllib.request.Request("https://api.indexnow.org/indexnow", body, {"Content-Type": "application/json; charset=utf-8"})
    print(len(urls[i:i + 9000]), "URL ->", urllib.request.urlopen(q, timeout=60).status)
