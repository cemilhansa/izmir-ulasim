"""Otobüslerin durağa göre kalan yolunu kaydeder: python3 araclar/hiz_topla.py <dakika>  -> hiz-kayit.jsonl (bulunulan klasöre ekler)"""
import json,subprocess,sys,time,datetime as D
from concurrent.futures import ThreadPoolExecutor as T
R=__file__.rsplit('/',1)[0]+'/../veri/' if '/' in __file__ else '../veri/';S=json.load(open(R+'otobus-sefer.json'))
sec={};DK=[d[0] for d in json.load(open(R+'otobus.json'))['durak']]
for s in S:
  c=0;l=[]
  for x in s[3]:c+=x;l.append(DK[c])
  n=len(l);w=sum(len(q) if isinstance(q,list) else 0 for q in s[5]);k=(s[0],s[1])
  for d in l[max(1,int(n*.8)):]:sec.setdefault(d,{})[k]=w
secili=[41205,40015,40025,40127];gor=set()
for d in secili:gor|=set(sec.get(d,{}))
while len(secili)<64:
  d=max(sec,key=lambda d:sum(w for k,w in sec[d].items() if k not in gor));secili.append(d);gor|=set(sec[d])
print('durak',len(secili),'hat-yön',len(gor),'/',len(S),flush=True)
U='https://acikveriwapi.izmir.bel.tr/AcikVeriEshot/Araclar/DuragaYaklasanOtobusler?durakKodu='
son={};ts=lambda s:D.datetime.fromisoformat(s.replace('Z','+00:00')).timestamp()
def cek(d):
  z=time.time()
  try:return d,json.loads(subprocess.run(['curl','-s','-m','12',U+str(d)],capture_output=True).stdout)['Data']['data'] or [],time.time()
  except Exception:return d,None,time.time()
bit=time.time()+float(sys.argv[1])*60;tur=0;yok=0;top=0
with open('hiz-kayit.jsonl','a') as f,T(4) as e:
  while time.time()<bit:
    z=time.time();tur+=1
    for d,l,t in e.map(cek,secili):
      top+=1
      if l is None:yok+=1;continue
      for x in l:
        a=(d,x['vehicleNo'],x['lineCode'],x['direction'])
        if son.get(a)==x['gpsTime']:continue
        son[a]=x['gpsTime'];p=x['currentLocation']
        f.write(json.dumps([d,x['vehicleNo'],x['lineCode'],x['direction'],ts(x['gpsTime']),round(t,1),x['stationOrder'],x['targetStationOrder'],x['distanceToTarget'],x.get('currentSpeed'),round(x.get('averageSpeed') or 0,2),x.get('durationToTarget'),p['lat'],p['lng']])+'\n')
    f.flush()
    if tur%10==1:print(time.strftime('%H:%M',time.gmtime(time.time()+10800)),'tur',tur,round(time.time()-z),'sn, yanıtsız',yok,'/',top,flush=True)
    time.sleep(max(3,45-(time.time()-z)))
