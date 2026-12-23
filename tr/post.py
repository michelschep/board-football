# -*- coding: utf-8 -*-
import re,sys
sys.path.insert(0,'.')
import run
CITY=run.CITY
u=open('../ui.js').read()
# 1. CITIES regroup
m=re.search(r"var CITIES = \{.*?\};",u); s=m.group(0)
names=re.findall(r"'([^']+)'",s); g={}
for n in names: g.setdefault(n[0].upper(),[]).append(n)
u=u.replace(s,"var CITIES = { "+", ".join("%s: [%s]"%(k,", ".join("'%s'"%x for x in g[k])) for k in sorted(g))+" };")
# 2. migration helpers at top
mp=dict(CITY); mp.update({'Achtste finales':'Round of 16','Kwartfinales':'Quarter-finals','Halve finales':'Semi-finals','Finale':'Final'})
import json
helper="""/* migratie van oude (Nederlandse) namen in opgeslagen data naar Engelse namen */
var NLMAP = %s;
function nlStr(s) { if (NLMAP.hasOwnProperty(s)) return NLMAP[s]; if (s.indexOf('f:') === 0 && NLMAP.hasOwnProperty(s.slice(2))) return 'f:' + NLMAP[s.slice(2)]; return s; }
function nlFix(o) { if (typeof o === 'string') return nlStr(o); if (Array.isArray(o)) return o.map(nlFix); if (o && typeof o === 'object') { var r = {}; Object.keys(o).forEach(function (k) { r[nlStr(k)] = nlFix(o[k]); }); return r; } return o; }
function nlTeamName(n) { var m = /^(.+?)( \\d+| Oud)?$/.exec(n); return m && NLMAP.hasOwnProperty(m[1]) && m[1] !== 'Finale' ? NLMAP[m[1]] + (m[2] || '') : n; }
function nlMig(key, o) { var a = JSON.stringify(o), r = nlFix(o), b = JSON.stringify(r); if (a !== b) { try { localStorage.setItem(key, b); } catch (e) {} } return r; }
""" % json.dumps(mp,ensure_ascii=False)
u=u.replace("'use strict';","'use strict';\n"+helper,1) if "'use strict';" in u else u.replace('"use strict";','"use strict";\n'+helper,1)
assert 'NLMAP' in u
# 3. hook loaders
a="if (w && w.fillers) w.fillers.forEach(function (f) { delete f._b; }); return w;"
assert u.count(a)==1; u=u.replace(a,"if (w) w = nlMig('bv_world', w); if (w && w.fillers) w.fillers.forEach(function (f) { delete f._b; }); return w;")
a="function wcSeasons() { try { return JSON.parse(localStorage.getItem('bv_seasons') || '[]') || []; } catch (e) { return []; } }"
assert u.count(a)==1; u=u.replace(a,"function wcSeasons() { try { return nlMig('bv_seasons', JSON.parse(localStorage.getItem('bv_seasons') || '[]') || []); } catch (e) { return []; } }")
a="name: String(x.name).slice(0, 20)"
assert u.count(a)==1; u=u.replace(a,"name: nlTeamName(String(x.name).slice(0, 20))")
open('../ui.js','w').write(u)
print('post ok')
