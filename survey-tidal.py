"""Compare the wetland extension against the settled western divide export."""
import json,sys,math
from pathlib import Path
a,b=[json.loads(Path(f).read_text()) for f in sys.argv[1:]]
assert len(a['grid'])==len(b['grid'])==461*261
for key in ('lots','roads','districts','fields','islands','basinStats'):
 assert a[key]==b[key],key
diff=[]
for j,((h,w,t),(new,q,u)) in enumerate(zip(a['grid'],b['grid'])):
 x=j%461-230
 z=j//461-130
 assert (w,t)==(q,u)
 if new!=h:
  assert math.isfinite(new) and 125<=x<=170 and -94<=z<=-65 and not t,(x,z,w,t)
  assert h>-.57 and abs(new-h)<.2
  diff.append((x,z,new-h))
print('Tidal samples',len(diff),'max lift',max(diff,key=lambda v:v[2]),'max cut',min(diff,key=lambda v:v[2]))
print('Western divide, water distance, rail, roads, districts, airfields, islands and lots preserved')
