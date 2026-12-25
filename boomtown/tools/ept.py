import json,math,io,urllib.request as u,numpy as np,laspy,sys
from concurrent.futures import ThreadPoolExecutor
B='https://usgs-lidar-public.s3.us-west-2.amazonaws.com/'
g=lambda p:u.urlopen(B+p,timeout=30).read()
LON,LAT=-74.6595,40.3503;R=6378137;K=math.cos(math.radians(LAT))
X0=math.radians(LON)*R;Y0=math.log(math.tan(math.pi/4+math.radians(LAT)/2))*R
def fetch(n,x0,y0,x1,y1,maxd=20):
    e=json.loads(g(n+'/ept.json'));b=e['bounds'];hier={}
    q=(X0+x0/K,Y0+y0/K,X0+x1/K,Y0+y1/K)
    def cell(k):
        d,x,y,z=map(int,k.split('-'));s=(b[3]-b[0])/2**d;return b[0]+x*s,b[1]+y*s,b[0]+(x+1)*s,b[1]+(y+1)*s
    hit=lambda k:(lambda c:c[0]<q[2] and c[2]>q[0] and c[1]<q[3] and c[3]>q[1])(cell(k))
    todo=['0-0-0-0'];
    with ThreadPoolExecutor(24) as ex:
        while todo:
            nx=[]
            for h in ex.map(lambda k:json.loads(g(f'{n}/ept-hierarchy/{k}.json')),todo):
                for k,c in h.items():
                    if hit(k):
                        if c==-1:nx.append(k)
                        else:hier[k]=c
            todo=nx
        ks=[k for k in hier if hier[k]>0 and int(k.split('-')[0])<=maxd]
        def rd(k):
            l=laspy.read(io.BytesIO(g(f'{n}/ept-data/{k}.laz')));x=np.array(l.x);y=np.array(l.y);m=(x>q[0])&(x<q[2])&(y>q[1])&(y<q[3])
            return np.c_[(x[m]-X0)*K,(y[m]-Y0)*K,np.array(l.z)[m],np.array(l.classification)[m]]
        P=np.vstack(list(ex.map(rd,ks)) or [np.zeros((0,4))])
    return P
if __name__=='__main__':
    for n in('NJ_NW6Co_2017','USGS_LPC_DE_DelawareValley_HD_2015_LAS_2017'):
        P=fetch(n,-100,-120,0,0);print(n,len(P),P[:,2].min() if len(P) else '',np.unique(P[:,3],return_counts=True) if len(P) else '')
