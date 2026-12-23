r=lambda f:open(f).read()
o=r('template.html')
for k,f in [('/*CORE*/','core.js'),('/*CHAMP5A*/','A7v5.json'),('/*CHAMP5B*/','B7v5.json'),('/*CHAMP3C*/','pick_s51.json'),('/*CHAMP5C*/','pick_s61.json'),('/*CHAMP2*/','B7.json'),('/*CHAMP*/','A7.json'),('/*UI*/','ui.js')]:
    assert k in o,k
    o=o.replace(k,r(f).strip() if f.endswith('.json') else r(f))
assert '/*CHAMP' not in o
open('index.html','w').write(o)
print(len(o))
