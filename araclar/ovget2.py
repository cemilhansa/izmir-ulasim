import sys,os,time,pyarrow.fs as F,pyarrow.dataset as ds,pyarrow.compute as pc,pyarrow.parquet as pq
th,ty,cl=sys.argv[1:4]
fs=F.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ['HTTPS_PROXY'],tls_ca_file_path='/root/.ccr/ca-bundle.crt')
D=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={th}/type={ty}',filesystem=fs,format='parquet');f=lambda a:pc.field('bbox',a)
q=(f('xmax')>25.95)&(f('xmin')<28.35)&(f('ymax')>37.35)&(f('ymin')<39.40)
if cl!='-':q&=pc.field('class').isin(cl.split(','))
c=['geometry','subtype','class','names']+(['population'] if ty=='division' else [])
T=D.to_table(columns=c,filter=q);pq.write_table(T,f'ovd/g_{ty}.parquet');print(ty,T.num_rows)
