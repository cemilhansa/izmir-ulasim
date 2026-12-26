import sys,os,time,pyarrow.fs as F,pyarrow.dataset as ds,pyarrow.compute as pc,pyarrow.parquet as pq
fs=F.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ['HTTPS_PROXY'],tls_ca_file_path='/root/.ccr/ca-bundle.crt')
t=time.time();D=ds.dataset('overturemaps-us-west-2/release/2026-12-16.0/theme=buildings/type=building',filesystem=fs,format='parquet');f=lambda a:pc.field('bbox',a)
q=(f('xmax')>26.72)&(f('xmin')<27.46)&(f('ymax')>38.24)&(f('ymin')<38.62)
T=D.to_table(columns=['geometry','height','num_floors','class','subtype','sources'],filter=q);pq.write_table(T,'bina/b.parquet');print(T.num_rows,round(time.time()-t),'sn')
