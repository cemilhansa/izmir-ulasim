"""Hat ve yöne göre ortalama otobüs hızı (m/sn), az gözlemde genel ortalamaya çekilir: python3 araclar/hiz.py hiz-kayit.jsonl veri/hiz.json"""
import sys,time,json,collections
r=[json.loads(l) for l in open(sys.argv[1])]
iz=collections.defaultdict(list)
for d,v,h,y,t,al,so,ho,m,cs,av,du,la,lo in r:iz[d,v,h,y].append((t,m,so,cs or 0,av,al))
# sefer parçaları: kalan yol geri artarsa ya da 5 dk boşluk varsa böl; ilk durakta bekleyeni alma
P=[]
for k,l in iz.items():
  l.sort();p=[]
  for x in l:
    if x[2]==0:
      if len(p)>1:P.append((k,p))
      p=[];continue
    if p and (x[1]>p[-1][1]+60 or x[0]-p[-1][0]>300):
      if len(p)>1:P.append((k,p))
      p=[]
    if p and x[0]<=p[-1][0]:continue
    p.append(x)
  if len(p)>1:P.append((k,p))
g=collections.defaultdict(lambda:collections.defaultdict(list))
for k,p in P:
  a=p[0];b=p[-1]
  if b[0]-a[0]>=240 and a[1]-b[1]>=500:g[k[2]][k[3]].append((k[1],a[1]-b[1],b[0]-a[0]))
def birlesim(l,taban,n0=2):
  # her otobüs-yolculuk süreye göre ağırlıklı; aynı araç birden çok durakta görünür
  ar=collections.defaultdict(lambda:[0,0])
  for v,m,s in l:ar[v][0]+=m;ar[v][1]+=s
  n=len(ar);h=sum(x[0] for x in ar.values())/sum(x[1] for x in ar.values());return (h*n+taban*n0)/(n+n0)
hep=[x for d in g.values() for l in d.values() for x in l];G=birlesim(hep,4.64)
T={}
for h,d in g.items():
  H=birlesim([x for l in d.values() for x in l],G);T[h]=[round(birlesim(d[y],H) if y in d else H,2) for y in(0,1)]
json.dump({'tarih':time.strftime('%Y-%m-%d'),'genel':round(G,2),'hat':dict(sorted(T.items()))},open(sys.argv[2],'w'),separators=(',',':'))
print('hat',len(T),'genel',round(G,2))
