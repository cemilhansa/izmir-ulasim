import json,subprocess,time,sys
from concurrent.futures import ThreadPoolExecutor
U='https://acikveriwapi.izmir.bel.tr/AcikVeriEshot/Araclar/DuragaYaklasanOtobusler?durakKodu='
st=sys.argv[2].split(',');end=time.time()+float(sys.argv[1])*60;f=open('kayit.jsonl','a')
def g(i):
  try:
    r=subprocess.run(['curl','-sS','-m','12',U+i],capture_output=True).stdout
    return i,json.loads(r)['Data']['data'] or []
  except Exception:return i,None
with ThreadPoolExecutor(4) as ex:
  while time.time()<end:
    t=time.time()
    for i,l in ex.map(g,st):
      if l is None:continue
      for x in l:x.pop('routeToTarget',None)
      f.write(json.dumps(dict(t=int(t),d=i,l=l),ensure_ascii=False)+'\n')
    f.flush();time.sleep(max(1,30-(time.time()-t)))
