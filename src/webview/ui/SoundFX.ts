let context:AudioContext,enabled=false;
export function soundOn(v:boolean){enabled=v;if(v){context??=new AudioContext();void context.resume()}}
export function sound(hit=false){if(!enabled||!context)return;let t=context.currentTime,o=context.createOscillator(),g=context.createGain();o.type=hit?'sawtooth':'square';o.frequency.setValueAtTime(hit?110:480,t);o.frequency.exponentialRampToValueAtTime(35,t+.15);g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(g);g.connect(context.destination);o.start();o.stop(t+.19)}
