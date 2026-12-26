import sys,os,time,pyarrow.fs as F,pyarrow.dataset as ds,pyarrow.compute as pc,pyarrow.parquet as pq
th,ty,cols=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
import pyarrow as pa
fs=F.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ['HTTPS_PROXY'],tls_ca_file_path='/root/.ccr/ca-bundle.crt')
t=time.time();D=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={th}/type={ty}',filesystem=fs,format='parquet')
b=(26.70,37.92,27.46,38.82);f=lambda *a:pc.field('bbox',*a)
q=(f('xmax')>b[0])&(f('xmin')<b[2])&(f('ymax')>b[1])&(f('ymin')<b[3])
T=D.to_table(columns=[c for c in cols if c in D.schema.names],filter=q);pq.write_table(T,f'ovd/{ty}.parquet');print(ty,T.num_rows,round(time.time()-t),'s')
