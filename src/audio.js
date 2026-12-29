// all sounds are synthesised, no audio files
let ctx,master,noise,city,rain,engine;
const gain=(v,to=master)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g;};
function loop(type,freq,v){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=gain(v);s.buffer=noise;s.loop=true;f.type=type;f.frequency.value=freq;s.connect(f).connect(g);s.start();return g;}
export function initAudio(){
  try{if(!ctx){ctx=new AudioContext();master=gain(.6,ctx.destination);noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    city=loop('lowpass',260,.12);rain=loop('highpass',1800,0);engine=loop('bandpass',140,0);}ctx.resume();}catch{ctx=null;}
}
export function tone(freq,len=.1,v=.15,type='sine',to=freq){if(!ctx)return;const o=ctx.createOscillator(),g=gain(v),t=ctx.currentTime;
  o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);o.start(t);o.stop(t+len);}
export function thud(freq=700,v=.25){if(!ctx)return;const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=gain(v),t=ctx.currentTime;
  s.buffer=noise;f.frequency.value=freq;g.gain.exponentialRampToValueAtTime(.001,t+.09);s.connect(f).connect(g);s.start(t,Math.random(),.1);}
export const chime=()=>[523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,.4,.12),i*110));
export function ambience(volume,wet,carDist,day,playing){if(!ctx)return;
  master.gain.value={off:0,low:.25,normal:.6,high:1}[volume];
  rain.gain.value=wet*.18;engine.gain.value=playing?Math.max(0,1-carDist/30)*.7:0;city.gain.value=.05+day*.08;
  if(playing&&wet<.5&&Math.random()<.004){if(day>.5)tone(2600,.12,.04,'sine',3600);else tone(4200,.25,.025,'triangle');}}
