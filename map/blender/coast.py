"""Builds coast-land.json (land + neighbours) from OpenStreetMap coastline ways: python coast.py planning-areas.geojson"""
import json, shapely, sys
from shapely.geometry import LineString, Polygon, box, mapping, shape, Point
from shapely.ops import polygonize, unary_union, linemerge
B=box(103.50,1.10,104.20,1.53)
d=json.load(open('coast.json')); L=[LineString([(p['lon'],p['lat']) for p in e['geometry']]) for e in d['elements']]
net=unary_union([l.intersection(B) for l in L]+[B.exterior])
faces=list(polygonize(net)); print('faces',len(faces))
# land is on the left of every OSM coastline way
from shapely.strtree import STRtree
left=[];right=[]
for l in L:
    c=list(l.coords); 
    for i in range(0,len(c)-1,max(1,len(c)//6)):
        (x0,y0),(x1,y1)=c[i],c[i+1]; import math; n=math.hypot(x1-x0,y1-y0)
        if n==0: continue
        e=2e-6; mx,my=(x0+x1)/2,(y0+y1)/2; nx,ny=-(y1-y0)/n*e,(x1-x0)/n*e
        left.append(Point(mx+nx,my+ny)); right.append(Point(mx-nx,my-ny))
t=STRtree(faces); s=[0]*len(faces)
for pts,v in((left,1),(right,-1)):
    a,b=t.query(pts,predicate='within')
    for i in b: s[i]+=v
land=[f for f,v in zip(faces,s) if v>0]; print('land',len(land),'unknown',sum(v==0 for v in s))
sg=unary_union([shape(f['geometry']).buffer(0) for f in json.load(open(sys.argv[1]))['features']])
S=[];O=[]
for f in land:
    (S if f.intersection(sg).area>.25*f.area else O).append(f)
land=unary_union(S); other=unary_union(O)
km2=lambda g:g.area*111.28*110.57
print('SG',len(S),round(km2(land),1),'km2; planning areas',round(km2(sg),1),'others',len(O),round(km2(other),1)); print('diff sg-land',round(km2(sg.difference(land)),1),'land-sg',round(km2(land.difference(sg)),1))
json.dump({'land':mapping(land),'other':mapping(other),'plan':mapping(sg.simplify(1e-5))},open('coast-land.json','w'))
