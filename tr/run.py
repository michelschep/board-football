# -*- coding: utf-8 -*-
import re,sys,importlib
sys.path.insert(0,'.')
import pairs1,pairs2
pairs=list(pairs1.P1)+list(pairs2.P2)
try:
    import pairs3; pairs+=pairs3.P3
except ImportError: pass
d={}
for a,b in pairs:
    if a in d and d[a]!=b: print('DUP',a[:50])
    d[a]=b
keys=sorted(d,key=len,reverse=True)
rx=re.compile('|'.join(re.escape(k) for k in keys))
CITY={'Berlijn':'Berlin','Brussel':'Brussels','Londen':'London','Parijs':'Paris','Antwerpen':'Antwerp','Kopenhagen':'Copenhagen','München':'Munich','Keulen':'Cologne','Wenen':'Vienna','Lissabon':'Lisbon','Milaan':'Milan','Napels':'Naples','Athene':'Athens','Boedapest':'Budapest','Praag':'Prague','Warschau':'Warsaw','Boekarest':'Bucharest','Belgrado':'Belgrade','Kiev':'Kyiv','Turijn':'Turin','Mexico-Stad':'Mexico City','Kaapstad':'Cape Town','Addis Abeba':'Addis Ababa','Khartoem':'Khartoum','Teheran':'Tehran','Riyad':'Riyadh','Bagdad':'Baghdad','Jeruzalem':'Jerusalem','Beiroet':'Beirut','Tasjkent':'Tashkent','Koeweit':'Kuwait City','Bakoe':'Baku','Tokio':'Tokyo','Seoel':'Seoul','Peking':'Beijing','Sjanghai':'Shanghai','Hongkong':'Hong Kong','Manilla':'Manila','Ho Chi Minhstad':'Ho Chi Minh City','Firenze':'Florence','Genève':'Geneva',
 'Europa West & Noord':'Western & Northern Europe','Europa Zuid & Oost':'Southern & Eastern Europe','Noord-Amerika':'North America','Zuid-Amerika':'South America','Afrika':'Africa','Midden-Oosten & Centraal-Azië':'Middle East & Central Asia','Zuid- & Oost-Azië':'South & East Asia','Zuidoost-Azië & Oceanië':'Southeast Asia & Oceania'}
ck=sorted(CITY,key=len,reverse=True)
crx=re.compile(r"(?<![\w])("+'|'.join(re.escape(k) for k in ck)+r")(?![\w])")
def tr(s):
    s=rx.sub(lambda m:d[m.group(0)],s)
    s=crx.sub(lambda m:CITY[m.group(1)],s)
    return s
if __name__=='__main__':
    for f,out in [('../ui_v75.js','../ui.js'),('../core_v50.js','../core.js'),('../template_v75.html','../template.html')]:
        s=open(f).read(); n=tr(s)
        open(out,'w').write(n); print(f,len(s),len(n))
