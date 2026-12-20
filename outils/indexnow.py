"""python3 outils/indexnow.py : envoie toutes les URL de sitemap.xml à IndexNow (Bing, Yandex, Seznam, Naver…). Clé : /797bbdcd46df51e16ebb363f9d1e3c73.txt"""
import re, json, urllib.request
K = "797bbdcd46df51e16ebb363f9d1e3c73"; U = re.findall(r"<loc>([^<]+)</loc>", open("sitemap.xml").read())
for i in range(0, len(U), 9000):
    q = urllib.request.Request("https://api.indexnow.org/indexnow", json.dumps({"host": "editionspromet.fr", "key": K, "keyLocation": f"https://editionspromet.fr/{K}.txt", "urlList": U[i:i+9000]}).encode(), {"Content-Type": "application/json; charset=utf-8"})
    print(len(U[i:i+9000]), "URL ->", urllib.request.urlopen(q).status)
