"""Render Satie's Gymnopédie No. 1 (public-domain Mutopia score) with the Salamander Grand Piano
samples (Alexander Holm, CC BY 3.0). Gentle tempo, per-bar pedalling, a singing melody, soft hall."""
import mido, numpy as np, subprocess, random, os
from scipy.signal import fftconvolve, resample_poly
from fractions import Fraction
SR=44100; random.seed(7); np.random.seed(7)
BPM=66.0                       # quarter notes per minute ("Lent et douloureux")
S='node_modules/@audio-samples/piano-mp3-velocity{}/audio/{}v{}.mp3'
NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
cache={}
def load(path):
    if path not in cache:
        raw=subprocess.run(['ffmpeg','-loglevel','error','-i',path,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout
        cache[path]=np.frombuffer(raw,np.float32).reshape(-1,2).copy()
    return cache[path]
def sample(pitch,layer):
    # nearest sampled note (A, C, D#, F# in each octave)
    best=min((p for p in range(21,109) if NAMES[p%12] in ('A','C','D#','F#')), key=lambda p:(abs(p-pitch),p))
    name=f'{NAMES[best%12]}{best//12-1}'; x=load(S.format(layer,name,layer)); d=pitch-best
    if d==0: return x
    r=Fraction(2**(d/12)).limit_denominator(200)   # pitch shift by resampling
    return resample_poly(x,r.denominator,r.numerator,axis=0).astype(np.float32)
m=mido.MidiFile('g1.midi'); tpb=m.ticks_per_beat
notes=[]
for ti,t in enumerate(m.tracks):
    tick=0; on={}
    for x in t:
        tick+=x.time
        if x.type=='note_on' and x.velocity>0: on[x.note]=tick
        elif x.type in('note_off','note_on') and x.note in on:
            notes.append((on.pop(x.note),tick,x.note,ti))
bar=3*tpb
# melody = highest treble note at an onset, if high enough
tops={}
for s,e,p,ti in notes:
    if ti==1: tops[s]=max(tops.get(s,0),p)
lastbar=max(e for s,e,p,ti in notes)//bar
def secs(tick):
    # gentle rubato: slower into the end of each 8-bar phrase and at the very end
    b=tick/bar; base=tick/tpb*60/BPM
    return base
def tsec(tick):
    # integrate a slowly varying tempo
    t=0.0; step=tpb//8
    for k in range(0,int(tick),step):
        b=k/bar; ph=(b%8)/8
        slow=1+0.05*max(0,ph-0.8)/0.2 + 0.12*max(0,(b-(lastbar-3))/3)
        t+=step/tpb*60/BPM*slow
    return t
total=tsec(max(e for s,e,p,ti in notes))+6
out=np.zeros((int(total*SR),2),np.float32)
for s,e,p,ti in notes:
    melody = ti==1 and p==tops.get(s) and p>=71
    if melody: layer,gain=8,0.95
    elif ti==2 and p<48: layer,gain=6,0.62     # bass note on the downbeat
    else: layer,gain=4,0.42                    # the soft chords
    gain*=1+np.random.uniform(-.06,.06)
    pedal_end=((s//bar)+1)*bar                 # pedal held to the end of the bar
    end=max(e,pedal_end)
    t0=tsec(s)+np.random.uniform(-.008,.008)+(0.012 if (not melody and ti==1) else 0)
    t1=tsec(end)+0.12
    x=sample(p,layer); n=min(len(x),int((t1-t0)*SR)+int(0.45*SR))
    y=x[:n].copy(); rel=int(0.45*SR)
    if n>rel: y[-rel:]*=np.linspace(1,0,rel)[:,None]**2
    i=max(0,int((t0+0.3)*SR)); y=y[:len(out)-i]; out[i:i+len(y)]+=y*gain
# soft hall: synthetic impulse response
L=int(2.6*SR); ir=np.random.randn(L,2).astype(np.float32)*np.exp(-np.linspace(0,7,L))[:,None]
ir[:int(0.012*SR)]=0; ir/=np.abs(ir).sum(0)*0.18
wet=np.stack([fftconvolve(out[:,c],ir[:,c])[:len(out)] for c in range(2)],1)
mix=out*0.82+wet*0.30
mix/=np.abs(mix).max()*1.12
open('g1.f32','wb').write(mix.astype(np.float32).tobytes())
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','g1.f32','-af','loudnorm=I=-20:TP=-2:LRA=11,afade=t=in:d=1.5','-c:a','libmp3lame','-b:a','128k','gymnopedie.mp3'],check=True)
print('rendered', round(total,1),'s')
