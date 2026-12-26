import json,math,collections as C
R=json.load(open('d/cift.json'));A='/home/user/izmir-ulasim/veri/hat/'
f=lambda x:(float(x['KoorX'].replace(',','.')),float(x['KoorY'].replace(',','.')))
def pr(g,p):
  m=(1e12,0);s=0
  for a,b in zip(g,g[1:]):
    dy,dx=(b[0]-a[0])*111200,(b[1]-a[1])*87200;L=dy*dy+dx*dx;y,x=(p[0]-a[0])*111200,(p[1]-a[1])*87200
    t=max(0,min(1,(y*dy+x*dx)/L)) if L else 0;u=math.hypot(y-t*dy,x-t*dx)
    if u<m[0]:m=(u,s+t*L**.5)
    s+=L**.5
  return m
c=C.Counter();yon=C.Counter();sifir=0;hepsi=C.Counter();iid=C.defaultdict(set)
for h in R[0][1]:
  L=[r[1][h] for r in R]
  if any(l is None for l in L):continue
  g=json.load(open(A+h+'.json'))
  B=[C.defaultdict(list) for _ in L]
  for b,l in zip(B,L):
    for x in l:b[x['OtobusId']].append(x)
  for i in B[0]:
    iid[i].add(h)
    if i not in B[2]:continue
    n=len(B[0][i]);a,z=B[0][i],B[2][i]
    for k in range(n):
      d=pr(g.get(str(a[k]['Yon']),[[0,0],[0,0]]),f(a[k]))[0];hepsi['son' if k==n-1 else 'onceki','tek' if n==1 else 'cok','<60m' if d<60 else '<300' if d<300 else 'uzak' if d<30000 else 'cok uzak']+=1
    if len(z)==n and n>1:
      mv=[k for k in range(n) if f(a[k])!=f(z[k])];c[min(n,3),'oynayan: '+('yok' if not mv else 'yalniz son' if mv==[n-1] else 'yalniz ilk' if mv==[0] else 'diger')]+=1
    p,q=f(a[-1]),f(z[-1])
    if math.hypot((p[0]-q[0])*111200,(p[1]-q[1])*87200)>150:
      for y in('0','1'):
        if y in g:
          u,s=pr(g[y],p);v,t=pr(g[y],q)
          if u<60 and v<60:yon[('Yon=' if str(z[-1]['Yon'])==y else 'Yon!='),'ileri' if t>s else 'geri']+=1
print(c);print(yon);print(hepsi);print('birden cok hatta gorunen otobus',sum(len(v)>1 for v in iid.values()),'/',len(iid))
