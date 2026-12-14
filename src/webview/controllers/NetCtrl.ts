import Peer,{DataConnection} from 'peerjs';
// Star topology: the host accepts up to `max` guests and relays between them; a guest only talks to the host.
// Guests are keyed by their PeerJS id; the nickname travels in the connection metadata.
const PREFIX='agent-wars-v5-';
export class Net{
 peer?:Peer;links=new Map<string,DataConnection>();host=false;code='';
 constructor(public receive:(v:any,from:string)=>void,public status:(t:string)=>void,public peers:(kind:'join'|'leave',key:string,name:string)=>void,public max=7){}
 get ready(){return this.host?!!this.peer&&!this.peer.destroyed:[...this.links.values()].some(c=>c.open)}
 get id(){return this.peer?.id??''}
 get size(){return this.links.size}
 has(key:string){return this.links.has(key)}
 open(host:boolean,code:string,name:string,onReady:()=>void){this.close();this.host=host;this.code=host&&!code?Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join(''):code;
 const peer=this.peer=host?new Peer(PREFIX+this.code):new Peer();
 peer.on('open',()=>{if(peer!==this.peer)return;if(host)onReady();else this.attach(peer.connect(PREFIX+this.code,{reliable:true,metadata:{name}}),onReady)});
 peer.on('connection',c=>{if(!host||peer!==this.peer){c.close();return}if(this.links.size>=this.max){c.on('open',()=>{c.send({type:'FULL'});setTimeout(()=>c.close(),500)});return}this.attach(c)});
 peer.on('error',e=>{if(peer===this.peer)this.status('PeerJS: '+e.type+' · check the room code or your network.')})}
 attach(c:DataConnection,onReady?:()=>void){const key=c.peer;
 c.on('open',()=>{if(!this.peer)return;this.links.get(key)?.close();this.links.set(key,c);if(this.host)this.peers('join',key,String((c.metadata as any)?.name??''));else onReady?.()});
 c.on('data',v=>{if(this.links.get(key)===c)this.receive(v,key)});
 c.on('close',()=>{if(this.links.get(key)!==c)return;this.links.delete(key);if(this.host)this.peers('leave',key,'');else this.status('Connection lost. The match is paused. Enter the same code and nickname to rejoin.')});
 c.on('error',()=>this.status('WebRTC channel error.'))}
 send(v:any,except?:string){for(const [k,c] of this.links)if(k!==except&&c.open)c.send(v)}
 sendTo(key:string,v:any){const c=this.links.get(key);if(c?.open)c.send(v)}
 close(){const p=this.peer,links=[...this.links.values()];this.peer=undefined;this.links.clear();for(const c of links)c.close();p?.destroy()}
}
