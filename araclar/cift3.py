import json,collections as C
src=open('cift2.py').read().split("c=C.Counter()")[0];exec(src)
def sec(l,g,kural):
  d=[pr(g.get(str(1-x['Yon']),[[0,0],[0,0]]),f(x))[0] for x in l]
  if kural=='son':return len(l)-1
  ok=[k for k in range(len(l)) if d[k]<150]
  return ok[-1] if ok else None
for kural in('son','yolda son'):
  c=C.Counter()
  for h in R[0][1]:
    L=[r[1][h] for r in R]
    if any(l is None for l in L):continue
    g=json.load(open(A+h+'.json'));B=[C.defaultdict(list) for _ in L]
    for b,l in zip(B,L):
      for x in l:b[x['OtobusId']].append(x)
    for i in B[0]:
      for a,z in((B[0][i],B[1].get(i)),(B[1].get(i),B[2].get(i))):
        if not a or not z or len(a)!=len(z):continue
        mv=[k for k in range(len(a)) if f(a[k])!=f(z[k])];s=sec(z,g,kural)
        if s is None:c['gosterme, '+('oynayan var' if mv else 'duran')]+=1
        elif mv:c['dogru' if s in mv else 'YANLIS']+=1
        else:c['hic oynamadi']+=1
  print(kural,c)
# kayitta duraga yaklasan servisinin yonu
K=json.load(open('app/kayit.json'));p={};c=C.Counter()
for k,fr in K['kare'].items():
  for t,l in fr:
    for o in l:
      q=(o[7],o[8]);kk=(o[2],o[0],o[1])
      if kk in p and math.hypot((p[kk][0]-q[0])*111200,(p[kk][1]-q[1])*87200)>150:
        g=json.load(open(A+o[0]+'.json')).get(str(o[1]))
        if g:c['ileri' if pr(g,q)[1]>pr(g,p[kk])[1] else 'geri']+=1
      p[kk]=q
print('durak servisi yonu',c)
