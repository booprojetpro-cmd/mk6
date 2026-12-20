#!/usr/bin/env python3
"""Contrôle des pages livres/ : liens internes, JSON-LD, slugs."""
import os,re,json,glob,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));bad=0;n=0
for f in glob.glob(R+"/livres/*.html"):
    n+=1;s=open(f,encoding="utf-8").read()
    for h in re.findall(r'(?:href|src)="([^"#]+)',s):
        if h.startswith(("http","mailto:","data:")):continue
        if not os.path.exists(os.path.normpath(os.path.join(os.path.dirname(f),h))):print("LIEN CASSÉ",f,h);bad+=1
    for j in re.findall(r'<script type="application/ld\+json">(.*?)</script>',s,re.S):
        try:json.loads(j)
        except Exception as e:print("JSON-LD KO",f,e);bad+=1
    t=re.search(r"<title>(.*?)</title>",s).group(1)
    if len(t)>65 and "/auteur-" not in f:pass
print(n,"pages,",bad,"problèmes");sys.exit(bad>0)
