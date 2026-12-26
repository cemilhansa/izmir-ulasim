# bina/b.parquet (Overture) -> veri/bina/{enlem*100}_{boylam*100}.bin ve liste.json
# Dosya: her bina için u8 köşe sayısı, u8 yükseklik (0,5 m), sonra köşeler int16 x,y (0,25 m; hücrenin güneybatı köşesine göre, x doğu, y kuzey)
import pyarrow.parquet as pq,shapely,numpy as np,json,struct,os,sys,collections as C
KY,KX=111200,87200;CIK=sys.argv[1];os.makedirs(CIK,exist_ok=True)
T=pq.read_table('bina/b.parquet',columns=['geometry','height','num_floors','class','subtype'])
g=shapely.from_wkb(T['geometry'].to_numpy(zero_copy_only=False));h=T['height'].to_pylist();k=T['num_floors'].to_pylist();cl=T['class'].to_pylist()
g=shapely.transform(g,lambda p:np.c_[p[:,0]*KX,p[:,1]*KY]);pr,ix=shapely.get_parts(g,return_index=True);a=shapely.area(pr);iy=a>=25;pr,ix,a=pr[iy],ix[iy],a[iy]
c=shapely.get_coordinates(shapely.centroid(pr))
# yapılaşma oranı: 100 m'lik karelerde taban alanı payı (komşularla ortalama)
B=100;q=np.floor(c/B).astype(int);q-=q.min(0);I=np.zeros(q.max(0)+3);np.add.at(I,(q[:,0]+1,q[:,1]+1),a/B/B);Y=sum(np.roll(np.roll(I,i,0),j,1) for i in(-1,0,1) for j in(-1,0,1))/9;yo=Y[q[:,0]+1,q[:,1]+1]
sd=shapely.simplify(shapely.set_precision(pr,.25),.6);say=C.Counter();H=C.defaultdict(bytearray);n=0
for i,p in enumerate(sd):
  j=ix[i]
  if h[j]:b=h[j];say['ölçülmüş yükseklik']+=1
  elif k[j]:b=k[j]*3.1+1;say['kat sayısından']+=1
  else:
    A=a[i];say['tahmin']+=1
    # küçük yapı tek katlı; konut boyu yapılar yoğun mahallede daha yüksek; çok geniş tabanlar depo, okul, fabrika
    b=4 if A<55 else 4+min(1,(A-55)/90)*min(1,yo[i]/.35)*14 if A<900 else 9
    if cl[j] in('mosque','stadium','grandstand'):b=max(b,14)
    if cl[j] in('garage','shed','roof','greenhouse','hut','carport'):b=3.5
  if p.is_empty:continue
  for r in shapely.get_parts(p):
    if r.geom_type!='Polygon':continue
    v=shapely.get_coordinates(shapely.orient_polygons(r).exterior)[:-1]
    if not 3<=len(v)<=255:say['atlandı']+=1;continue
    la,lo=int(np.floor(c[i][1]/KY*100)),int(np.floor(c[i][0]/KX*100));o=np.array([lo/100*KX,la/100*KY]);w=np.round((v-o)*4).astype(int)
    if abs(w).max()>32767:say['atlandı']+=1;continue
    H[la,lo]+=bytes([len(w),max(1,min(255,round(b*2)))])+w.astype('<i2').tobytes();n+=1
for (la,lo),v in H.items():open(f'{CIK}/{la}_{lo}.bin','wb').write(v)
json.dump(sorted(f'{a}_{b}' for a,b in H),open(CIK+'/liste.json','w'),separators=(',',':'))
s=sorted(len(v) for v in H.values());print(n,'bina',len(H),'parça',round(sum(s)/1e6,1),'MB; parça KB medyan/en çok',s[len(s)//2]//1000,s[-1]//1000,dict(say))
