import pyarrow.parquet as pq,collections as C,shapely,json,math,heapq
from shapely.ops import linemerge,unary_union
from shapely.geometry import box,LineString,MultiLineString
Q=2e-5;Y0,X0=37.90,26.68;B=box(26.70,37.92,27.46,38.82);M=box(26.94,38.27,27.31,38.57)
def L(t):
  T=pq.read_table(f'ovd/{t}.parquet').to_pydict();return list(zip(T['subtype'],T['class'],shapely.from_wkb(T['geometry']),[(n or {}).get('primary') for n in T['names']]))
def enc(cs):
  o=[];py=px=0
  for x,y in cs:
    a,b=round((y-Y0)/Q),round((x-X0)/Q)
    if o and a==py and b==px:continue
    o+=[a-py,b-px];py,px=a,b
  return ','.join(map(str,o)) if len(o)>2 else ''
G=box(25.95,37.35,28.35,39.40);DIS=G.difference(box(26.703,37.923,27.457,38.817))
def polys(gs,tol,mina,K=B):
  o=[]
  g=unary_union([shapely.make_valid(x) for x in gs]).intersection(K)
  for p in getattr(g,'geoms',[g]):
    if p.geom_type!='Polygon' or p.area<mina:continue
    p=p.simplify(tol)
    if p.is_empty or p.geom_type!='Polygon':continue
    p=shapely.geometry.polygon.orient(p)
    r=[enc(p.exterior.coords)]+[enc(i.coords) for i in p.interiors if shapely.Polygon(i).area>mina];o.append('|'.join(x for x in r if x))
  return o
W=L('water');LA=L('land');LU=L('land_use');SG=L('segment');P=lambda g:g.geom_type in('Polygon','MultiPolygon')
out={'q':[Y0,X0,Q]}
deniz=[g for s,c,g,n in W if s=='ocean' and P(g)]
su=[g for s,c,g,n in W if s in('lake','reservoir','river','water','pond') and c!='wastewater' and P(g)]
gW=L('g_water');gd=[g for s,c,g,n in gW if s=='ocean' and P(g)];gs_=[g for s,c,g,n in gW if s in('lake','reservoir','river') and P(g)]
out['deniz']=polys(deniz,4e-5,1e-8)+polys(gd,3e-4,2e-6,DIS);out['su']=polys(su,5e-5,4e-7)+polys(gs_,3e-4,1e-5,DIS)
def kiyi(gs,K,tol):
  g=unary_union([shapely.make_valid(x) for x in gs]).boundary.intersection(K)
  # veri kutularinin duz kenarlari kiyi degil
  g=linemerge([l for l in getattr(g,'geoms',[g]) if l.geom_type=='LineString']);return [enc(l.simplify(tol).coords) for l in getattr(g,'geoms',[g]) if l.length>5e-4]
out['kiyi']=[x for x in kiyi(deniz,B.buffer(-1e-4),4e-5)+kiyi(gd,DIS.buffer(-1e-4),3e-4) if x]
out['orman']=polys([g for s,c,g,n in LA if s=='forest' and P(g)],2e-4,6e-6)+polys([g for s,c,g,n in L('g_land') if P(g)],8e-4,6e-5,DIS)
out['park']=polys([g for s,c,g,n in LU if c in('park','garden','recreation_ground','cemetery') and P(g) ],3e-5,1.5e-7)
SN={'motorway':0,'trunk':0,'primary':1,'secondary':2,'tertiary':3,'residential':4,'living_street':4,'unclassified':4,'pedestrian':4}
by=C.defaultdict(list);ad=C.defaultdict(list)
for s,c,g,n in SG:
  if s=='road' and c in SN:
    k=SN[c]
    if k<4 or g.intersects(M):by[k].append(g)
    if n and k in(1,2,3) and g.intersects(M):ad[n,k].append(g)
gR=[g.intersection(DIS) for s,c,g,n in L('g_segment') if s=='road' and c in('motorway','trunk') and not B.contains(g)];gP=[g.intersection(DIS) for s,c,g,n in L('g_segment') if s=='road' and c=='primary' and not B.contains(g)]
CELL=.04;hucre=C.defaultdict(lambda:[[] for _ in range(5)])
for k,gs in by.items():
  g=linemerge(unary_union(gs) if k<4 else MultiLineString(gs))
  for l in getattr(g,'geoms',[g]):
    l=l.simplify([5e-5,5e-5,5e-5,4e-5,4e-5][k])
    if k==4 and l.length<2.5e-4:continue
    # uzun yollari parcala ki hucreye otursun
    c=list(l.coords);bas=0
    while bas<len(c)-1:
      i=bas+1;hy,hx=int((c[bas][1]-Y0)/CELL),int((c[bas][0]-X0)/CELL)
      while i<len(c)-1 and (int((c[i][1]-Y0)/CELL),int((c[i][0]-X0)/CELL))==(hy,hx):i+=1
      e=enc(c[bas:i+1])
      if e:hucre[hy,hx][k].append(e)
      bas=i
for k,gs in((0,gR),(1,gP)):
  g=linemerge(unary_union([x for x in gs if not x.is_empty]))
  for l in getattr(g,'geoms',[g]):
    c=list(l.simplify(4e-4).coords)
    for a,b in zip(c,c[1:]):
      e=enc([a,b])
      if e:hucre[int((a[1]-Y0)//CELL),int((a[0]-X0)//CELL)][k].append(e)
out['yol']={f'{a},{b}':[';'.join(x) for x in v] for (a,b),v in hucre.items()};out['hucre']=CELL
# yol adlari
A=[]
for (n,k),gs in ad.items():
  g=linemerge(MultiLineString(gs)) if len(gs)>1 else gs[0]
  ls=sorted(getattr(g,'geoms',[g]),key=lambda l:-l.length)
  son=[]
  for l in ls[:6]:
    if l.length<.0012:continue
    for f in ([.5] if l.length<.02 else [.2,.5,.8]):
      p=l.interpolate(f,True);a=l.interpolate(max(0,f-.0008/l.length),True) if l.length else p;b=l.interpolate(min(1,f+.0008/l.length),True)
      a=l.interpolate(max(0,l.length*f-.0006));b=l.interpolate(min(l.length,l.length*f+.0006))
      if any(p.distance(q)<.008 for q in son):continue
      son.append(p);A.append([n,k,round(p.y,5),round(p.x,5),round(math.atan2(-(b.y-a.y)*111200,(b.x-a.x)*87200),2)])
out['ad']=A
# yerler
Y=[];R={'region':0,'county':1,'locality':2,'macrohood':3,'neighborhood':3}
for s,c,g,n in sorted(L('division')+[d for d in L('g_division') if d[0]=='county' and not B.contains(d[2]) and (d[3] or '').isascii() | any(h in 'ığüşöçİĞÜŞÖÇ' for h in d[3] or '')],key=lambda d:R.get(d[0],9)):
  if s not in R or not n or c=='hamlet':continue
  n=n.replace(' Mahallesi','');r=R[s]
  if any(y[0]==n and math.hypot((y[2]-g.y)*1.27,y[3]-g.x)<.03 for y in Y):continue
  Y.append([n,r,round(g.y,4),round(g.x,4)])
out['yer']=Y
s=json.dumps(out,ensure_ascii=False,separators=(',',':'));open('app/harita.json','w').write(s)
print({k:len(json.dumps(v,ensure_ascii=False))//1024 for k,v in out.items()},len(s)//1024,'KB',C.Counter(y[1] for y in Y))
# raylar
D=json.load(open('data_yedek.json'));st=D['stops']
def graf(cl):
  g=unary_union([g for s,c,g,n in SG if s=='rail' and c in cl]);E=C.defaultdict(dict)
  for l in getattr(g,'geoms',[g]):
    l=l.segmentize(.0006);c=[(round(x,6),round(y,6)) for x,y in l.coords]
    for a,b in zip(c,c[1:]):
      if a!=b:d=math.hypot((a[0]-b[0])*87200,(a[1]-b[1])*111200);E[a][b]=E[b][a]=d
  return E
GR={'M':graf({'subway','unknown'}),'T':graf({'tram','light_rail','unknown'}),'I':graf({'standard_gauge'})}
def dst(a,b):return math.hypot((a[0]-b[0])*87200,(a[1]-b[1])*111200)
def yol(m,a,b):
  E=GR[m];A,Z=(st[a][2],st[a][1]),(st[b][2],st[b][1]);d0=dst(A,Z);lim=d0*1.6+500
  bs={n:dst(n,A)*3 for n in E if dst(n,A)<220};hd={n:dst(n,Z)*3 for n in E if dst(n,Z)<220}
  q=[(d,n) for n,d in bs.items()];heapq.heapify(q);D_=dict(bs);pr={};best=(1e9,None)
  while q:
    d,n=heapq.heappop(q)
    if d>D_[n] or d>lim+700:continue
    if d>=best[0]:break
    if n in hd and d+hd[n]<best[0]:best=(d+hd[n],n)
    for k,w in E[n].items():
      if d+w<D_.get(k,1e9):D_[k]=d+w;pr[k]=n;heapq.heappush(q,(d+w,k))
  if not best[1]:return None
  p=[best[1]]
  while p[-1] in pr:p.append(pr[p[-1]])
  l=LineString(p[::-1]) if len(p)>1 else None
  if l is None:return None
  return [[round(y,5),round(x,5)] for x,y in l.simplify(4e-5).coords]
ray={};kotu=[]
for p in D['pat']:
  m=st[p[1][0]][3]
  if m=='V':continue
  for a,b in zip(p[1],p[1][1:]):
    k=f'{min(a,b)}-{max(a,b)}'
    if k in ray or k in kotu:continue
    r=yol(m,min(a,b),max(a,b))
    if r:ray[k]=r
    else:kotu.append(k)
D['ray']=ray;D.pop('road',None);json.dump(D,open('app/data.json','w'),ensure_ascii=False,separators=(',',':'))
print('ray',len(ray),'duz kalan',[(st[int(a)][0],st[int(b)][0],st[int(a)][3]) for a,b in(k.split('-') for k in kotu)])
