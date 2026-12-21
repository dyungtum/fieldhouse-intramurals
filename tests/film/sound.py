"""Original synthetic percussion and effects. No field recordings."""
import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter, sosfilt

rate = 48000
rng = np.random.default_rng(112)
tau = 2 * np.pi

def sound(name, length, hits, swish=None):
    mix = np.zeros(rate * length)
    def add(start, span, voice):
        k = round(start * rate)
        t = np.arange(min(round(span * rate), len(mix) - k)) / rate
        env = np.clip(np.minimum(t, span-t)*500, 0, 1)
        mix[k:k+len(t)] += voice(t)*env

    def air(t, low, high):
        noise = sosfilt(butter(2, [low, high], btype='bandpass', fs=rate, output='sos'),
                        rng.normal(size=len(t)))
        return noise / np.std(noise)

    for i in range(length*2):
        a = [55, 65.4064, 49, 73.416][i//6%4]
        if i % 6 in (0, 3, 5):
            add(i/2, .82, lambda t: .19*(np.sin(tau*a*t)+.32*np.sin(tau*2*a*t))*np.exp(-4*t))
            add(i/2, .35, lambda t: .22*np.sin(tau*(48*t+2.6*(1-np.exp(-33*t))))*np.exp(-13*t))
        if i%3==2:
            add(i/2, .18, lambda t: .039*air(t,750,4400)*np.exp(-26*t))
        add(i/2+.25,.1,lambda t:.019*air(t,6200,10400)*np.exp(-39*t))
        if i%3==0:
            add(i/2,2.2,lambda t:.036*sum(np.sin(tau*a*m*t) for m in (4,6,9))*(1-np.exp(-8*t))*np.exp(-1.8*t))
    for i, at in enumerate(hits):
        add(at-.48,.47,lambda t:.045*air(t,150,1200)*np.sin(np.pi*t/.47)**3)
        add(at,.4,lambda t:.32*np.sin(tau*104*t)*np.exp(-19*t)+.115*air(t,260,3500)*np.exp(-46*t))
        for j,f in enumerate([364, 622, 908, 1512, 1897, 3312]):
            add(at,1.45,lambda t:.135/(1+j*.35)*np.sin(tau*f*(1+.008*i)*t)*np.exp(-(5+j*1.1)*t))
    if swish:
        for at in [4.12,8.6,swish]:
            add(at-.7,.7,lambda t:.045*air(t,120,940)*np.sin(np.pi*t/.7)**3)
        add(swish,.72,lambda t:.105*air(t,1500,5900)*np.sin(np.pi*t/.72)**3*(.8+.2*np.sin(t*201)))
        for j,f in enumerate([440,659.25,880]):
            add(swish+.47+j*.09,1.8,lambda t:.078*np.sin(tau*f*t)*np.exp(-3*t))
    mix *= np.clip(np.arange(len(mix))[::-1]/(rate*.49),0,1)
    write('../'+name+'.wav',rate,(np.tanh(mix)*30000).astype(np.int16))

sound('rim',24,[1.8,7.8,13.8,19.8])
sound('win',15,[],11.48)
