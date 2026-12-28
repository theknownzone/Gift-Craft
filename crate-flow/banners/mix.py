# Offline render from the two ElevenLabs navigation takes in sfx104.
import base64
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt,resample_poly
folder=Path(__file__).parent
rate=22050
def take(name):
    pcm=base64.b64decode((folder.parent/'sfx104'/(name+'.b64')).read_bytes())
    x=resample_poly(np.frombuffer(pcm,'<i2').astype(float),1,2)
    return x/np.abs(x).max()
t=np.arange(5000)/rate
air=sosfilt(butter(2,[600,3500],'bandpass',fs=rate,output='sos'),np.random.default_rng(107).normal(size=len(t)))
y=.12*air*np.sin(np.pi*t/t[-1])**3
for delay,name,gain,pitch in [(0,'tab',.75,240),(.126,'category',.85,630)]:
    i=int(delay*rate)
    x=take(name)
    y[i:i+len(x)]+=gain*x
    u=t[:len(y)-i]
    y[i:]+=.42*np.sin(2*np.pi*(pitch*u+2*(1-np.exp(-100*u))))*np.exp(-58*u)
y=np.tanh(y*1.45)
y[-220:]*=np.linspace(1,0,220)
(folder/'swipe.b64').write_bytes(base64.encodebytes((y*27500/abs(y).max()).astype('<i2').tobytes()))
