"""Derive the planning table and transport overview from survey-site.mjs output."""
from pathlib import Path
import sys,json
from PIL import Image,ImageDraw,ImageFont
import numpy as np
data=json.load(open(sys.argv[1]))
grid=np.array(data['grid']).reshape(261,461,3)
plan=[
('A','Very high','Rail plaza, offices and mixed-use towers along the tidal basin'),
('A','High','Lower masonry blocks and street trees west of the financial core'),
('A/I','High','Harbour transfer station with pedestrian routes to the southern piers'),
('B','High','Dune setbacks, hotels and shaded ocean walk'),
('D/K','Medium','Science campus with a permeable north-bank park edge'),
('D/K','Medium','University river terraces and pedestrian crossings'),
('C/F','Low','Contour villas below the forest and protected bend'),
('D/E','Medium','Farm-service centre and low-density foothill housing'),
('D','Medium','Residential and retail feeder streets near western interchanges'),
('I','Low','Rail freight yards and loading courts with drainage buffers'),
('J','Low','Protect runway approaches and connect terminal access to the west'),
('D','Medium','Housing on east plain, reed belt along the tidal creeks'),
('F/D','Low','Forest gateway and low-rise housing south of northern divide'),
('B','High','Beach hotels and a continuous seaside pedestrian edge'),
('I','Low','Container berths, freight service lanes and sheltered tidal shore'),
('J/D','Medium','Airport edge commerce and quiet residential transition'),
('C','Low','Hill gardens and villas stepping down toward the city'),
('B/F','Medium','Northeast headland, beach access and upland trailheads')]
out=['# Hawkins watershed and district plan','','North is negative Z. The mainland survey spans X −230 to 230 and Z −130 to 130 at one-unit spacing. The full playable bounds remain 576 × 362. Exact district polygons, water distance, rail samples, roads, islands and lots come from the runtime survey. Elevations are atlas units relative to the sea at zero. The feeder sits at 1.59. Populations are design targets. Counts are parcel centres inside each polygon, including non-residential sites. Overlapping polygons are counted independently.','','| District | Brief region | Land elevation | Sites | Population density goal | Connection and identity |','|---|---|---:|---:|---|---|']
for (name,poly),(code,pop,desc) in zip(data['districts'],plan):
 im=Image.new('1',(461,261));d=ImageDraw.Draw(im)
 d.polygon([(x+230,z+130) for x,z in poly],fill=1)
 land=grid[:,:,0][np.asarray(im)&(grid[:,:,0]>=0)]
 lots=sum(im.getpixel((round(x+230),round(z+130))) for x,z,*_ in data['lots'] if abs(x)<230 and abs(z)<130)
 out.append(f'| {name} | {code} | {land.min():.2f}–{land.max():.2f} | {lots} | {pop} | {desc} |')
out+=['','## Outside the districts','','- F / Western watershed. West of Westfield, carry the northwestern watershed across multiple summits into river-cut foothills. Snow-free rock crests, forest shoulders and damp gullies lead into the agricultural belt. No new urban grid.','- E / Rural fringe. Keep farming in the gentler valleys west of Copper Junction. Organize field boundaries around drainage and service lanes.','- G / Wetlands. Keep tidal mud and reed belts at low slopes near the river mouths, away from piers, runway protection and road embankments. Avoid construction on navigation channels.','- H / Offshore. Preserve the six island footprints. Plan rock stacks on exposed sound shores and protected landing places and dune vegetation on the sandy islands. Boat routes require a separate navigation check.','- K / Public spaces. Connect shade and paths to existing transit and waterfront access. Keep river bridge supports, freight and airport corridors open.','','## Work order','','Survey terrain and route buffers first. Apply erosion to protected upland masks, then refine lower drainage and tidal shelves. Check visual continuity, road and rail grade, waterline and terrain support before changing the regional road graph. A plan entry is not a construction claim.']
Path(sys.argv[2]).write_text('\n'.join(out)+'\n')
