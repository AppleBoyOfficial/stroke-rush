# Caches LiDAR per district, in metres from the origin.
import numpy as np,sys
from ept import fetch
D={'nassau':(10,-28,195),'palmer':(-160,-34,205),'garden':(125,20,140),'camera':(285,45,140),'monument':(-585,-250,190),'dinky':(32,-902,185),'lake':(850,-1140,300)}
k=sys.argv[1];x,y,s=D[k];s/=2
P=fetch('USGS_LPC_DE_DelawareValley_HD_2015_LAS_2017',x-s,y-s,x+s,y+s,20 if k!='lake' else 9)
np.save(f'pts_{k}.npy',P.astype('f4'));print(k,len(P),'z',np.percentile(P[:,2],[1,50,99]).round(1))
