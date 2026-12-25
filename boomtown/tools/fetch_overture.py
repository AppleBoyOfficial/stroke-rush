import sys,json,pyarrow.fs as fs,pyarrow.parquet as pq,pyarrow as pa
from concurrent.futures import ThreadPoolExecutor
theme,typ=sys.argv[1:3]
W,S,E,N=-74.6720,40.3385,-74.6400,40.3560
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=__import__('os').environ.get('HTTPS_PROXY'),tls_ca_file_path='/root/.ccr/ca-bundle.crt') if 'tls_ca_file_path' in fs.S3FileSystem.__init__.__doc__ or True else None
base=f'overturemaps-us-west-2/release/2026-12-16.0/theme={theme}/type={typ}'
files=[f.path for f in s3.get_file_info(fs.FileSelector(base)) if f.size]
print(len(files),'files',file=sys.stderr)
def one(p):
    f=pq.ParquetFile(s3.open_input_file(p));md=f.metadata;out=[]
    idx={md.schema.column(i).path:i for i in range(md.num_columns)}
    for r in range(md.num_row_groups):
        g=md.row_group(r);st=lambda k:g.column(idx['bbox.'+k]).statistics
        if st('xmin').min>E or st('xmax').max<W or st('ymin').min>N or st('ymax').max<S: continue
        t=f.read_row_group(r)
        b=t['bbox'].combine_chunks()
        import pyarrow.compute as pc
        m=pc.and_(pc.and_(pc.less(b.field('xmin'),E),pc.greater(b.field('xmax'),W)),pc.and_(pc.less(b.field('ymin'),N),pc.greater(b.field('ymax'),S)))
        out+=t.filter(m).to_pylist()
    return out
with ThreadPoolExecutor(24) as ex: rows=[x for o in ex.map(one,files) for x in o]
for r in rows:
    if isinstance(r.get('geometry'),bytes): r['geometry']=r['geometry'].hex()
json.dump(rows,open(f'{typ}.json','w'),default=str);print(typ,len(rows))
