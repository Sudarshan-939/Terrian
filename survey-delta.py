"""Compare two survey-site.mjs exports of the same atlas."""
import json,sys,math
from pathlib import Path
a,b=[json.loads(Path(f).read_text()) for f in sys.argv[1:]]
for key in ('lots','roads','districts','fields','islands'):
 print(key,len(a[key]),len(b[key]),a[key]==b[key])
assert len(a['grid'])==len(b['grid'])==461*261
diff=[]
for j,((h,w,t),(new,q,u)) in enumerate(zip(a['grid'],b['grid'])):
 x=j%461-230
 z=j//461-130
 assert (w,t)==(q,u)
 if new!=h:
  assert math.isfinite(new) and x<=-117 and w>=2 and not t,(x,z,w,t)
  diff.append((x,z,new-h))
print('altered samples',len(diff),'max lift',max(diff,key=lambda v:v[2]),'max cut',min(diff,key=lambda v:v[2]))
assert all(a[k]==b[k] for k in ('lots','roads','districts','fields','islands'))
print('Water distance, rail, roads, districts, airfields, islands and lots preserved')
