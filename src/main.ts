// TurtlePanda Abacus Trainer — Obsidian plugin source (TypeScript).
// Bundled to main.js by esbuild (see esbuild.config.mjs). Fully offline; no network calls.
import { Plugin, ItemView, Notice, WorkspaceLeaf } from "obsidian";
const RODS=13;
function emptyState(){return Array.from({length:RODS},()=>({upper:false,lower:0}));}
function rodValue(r){return (r.upper?5:0)+r.lower;}
function stateValue(s){return s.reduce((a,r,i)=>a+rodValue(r)*Math.pow(10,s.length-1-i),0);}
function setValue(s,n){ const out=emptyState(); let x=Math.max(0,Math.floor(n));
  for(let i=RODS-1;i>=0&&x>0;i--){const d=x%10; out[i]={upper:d>=5,lower:d%5}; x=Math.floor(x/10);} return out; }
function toggleUpper(s,i){const o=s.map(r=>({...r})); o[i].upper=!o[i].upper; return o;}
function setLower(s,i,n){const o=s.map(r=>({...r})); o[i].lower=Math.max(0,Math.min(4,n)); return o;}
const LEVELS=[
 {name:"Level 1 · Add 1-digit",gen:r=>[ri(r,2,9),"+",ri(r,2,9)]},
 {name:"Level 2 · Subtract 1-digit",gen:r=>{const a=ri(r,5,18),b=ri(r,2,9);return[a,"-",Math.min(b,a)];}},
 {name:"Level 3 · Add 2-digit",gen:r=>[ri(r,11,89),"+",ri(r,11,89)]},
 {name:"Level 4 · Subtract 2-digit",gen:r=>{const a=ri(r,30,99);return[a,"-",ri(r,11,a-1)];}},
 {name:"Level 5 · Multiply 1×1",gen:r=>[ri(r,3,9),"×",ri(r,3,9)]},
 {name:"Level 6 · Multiply 2×1",gen:r=>[ri(r,12,89),"×",ri(r,3,9)]},
 {name:"Level 7 · Divide",gen:r=>{const b=ri(r,3,9),q=ri(r,3,12);return[b*q,"÷",b];}},
 {name:"Level 8 · Mixed timed",gen:r=>LEVELS[ri(r,0,6)].gen(r)},
];
function ri(r,a,b){return a+Math.floor(r()*(b-a+1));}
function answer(a,op,b){return op==="+"?a+b:op==="-"?a-b:op==="×"?a*b:Math.round(a/b);}
function drill(level: number, rng?: () => number){const [a,op,b]=LEVELS[level].gen(rng||Math.random);return{a,op,b,ans:answer(a,op,b),level};}
function flashSeq(n: number, rng?: () => number){const r=rng||Math.random;return Array.from({length:n},()=>ri(r,2,9));}
const VIEW="turtlepanda-abacus-view";
class AbacusView extends ItemView{
  ansInput: any;
  asked: any;
  board: any;
  current: any;
  levelSel: any;
  qEl: any;
  score: any;
  start: any;
  state: any;
  timer: any;
  valueEl: any;
  getViewType(){return VIEW;} getDisplayText(){return "TurtlePanda Abacus Trainer";} getIcon(){return "calculator";}
  async onOpen(){
    this.state=emptyState(); this.score=0; this.asked=0; this.start=Date.now(); this.current=null;
    const c=this.contentEl; c.empty(); c.addClass("abacus-view");
    c.createEl("h3",{text:"TurtlePanda Abacus Trainer"});
    c.createEl("p",{text:"Click beads: upper bead = 5, each lower bead = 1. Offline practice for mental-math speed — no exam or admission guarantee."});
    this.board=c.createDiv({cls:"abacus-board"});
    this.valueEl=c.createEl("p",{cls:"abacus-value"});
    const row=c.createDiv({cls:"abacus-row"});
    row.createEl("button",{text:"Clear"}).onclick=()=>{this.state=emptyState();this.draw();};
    row.createEl("button",{text:"Set 12345"}).onclick=()=>{this.state=setValue(this.state,12345);this.draw();};
    this.levelSel=c.createEl("select");
    LEVELS.forEach((l,i)=>this.levelSel.createEl("option",{text:l.name,value:String(i)}));
    this.qEl=c.createEl("p",{cls:"abacus-q",text:"Pick a level, then New drill."});
    this.ansInput=c.createEl("input",{type:"number"}); this.ansInput.placeholder="Your answer";
    const row2=c.createDiv({cls:"abacus-row"});
    row2.createEl("button",{text:"New drill"}).onclick=()=>{this.current=drill(Number(this.levelSel.value));
      this.qEl.setText(`${this.current.a} ${this.current.op} ${this.current.b} = ?`); this.ansInput.value="";};
    row2.createEl("button",{text:"Check"}).onclick=()=>{ if(!this.current){new Notice("Start a drill first.");return;}
      this.asked++; const ok=Number(this.ansInput.value)===this.current.ans; if(ok)this.score++;
      const secs=Math.round((Date.now()-this.start)/1000);
      this.qEl.setText(ok?`Correct! Score ${this.score}/${this.asked} · ${secs}s`:`Not quite — answer ${this.current.ans}. Score ${this.score}/${this.asked} · ${secs}s`);
      this.current=null; };
    row2.createEl("button",{text:"Flash anzan"}).onclick=()=>this.flash();
    this.draw();
  }
  flash(){ const seq=flashSeq(3); let i=0; this.qEl.setText("Watch…");
    const tick=()=>{ if(i<seq.length){this.state=setValue(this.state,seq[i]);this.draw();this.qEl.setText(`Flash ${i+1}: ${seq[i]}`);i++;this.timer=setTimeout(tick,900);}
      else{this.state=emptyState();this.draw();this.current={a:seq[0],op:"+",b:seq[1]+seq[2],ans:seq.reduce((x,y)=>x+y,0)};
        this.qEl.setText(`Flash anzan: ${seq.join(" + ")} = ?`);} };
    tick(); }
  draw(){
    this.board.empty();
    this.state.forEach((rod,i)=>{
      const col=this.board.createDiv({cls:"abacus-rod"});
      const up=col.createEl("button",{cls:"abacus-bead"+(rod.upper?" on":""),text:"●"});
      up.onclick=()=>{this.state=toggleUpper(this.state,i);this.draw();};
      col.createDiv({cls:"abacus-bar"});
      for(let k=1;k<=4;k++){ const b=col.createEl("button",{cls:"abacus-bead"+(rod.lower>=k?" on":""),text:"●"});
        b.onclick=()=>{this.state=setLower(this.state,i,rod.lower===k?k-1:k);this.draw();}; }
    });
    this.valueEl.setText(`Value: ${stateValue(this.state)}`);
  }
  async onClose(){ if(this.timer)clearTimeout(this.timer); }
}
class AbacusPlugin extends Plugin{
  async onload(){
    this.registerView(VIEW,leaf=>new AbacusView(leaf));
    this.addRibbonIcon("calculator","TurtlePanda Abacus Trainer",()=>this.activate());
    this.addCommand({id:"open-abacus",name:"Open TurtlePanda Abacus Trainer",callback:()=>this.activate()});
  }
  async activate(){ const {workspace}=this.app; let leaf=workspace.getLeavesOfType(VIEW)[0];
    if(!leaf){leaf=workspace.getRightLeaf(false); await leaf.setViewState({type:VIEW,active:true});}
    workspace.revealLeaf(leaf); }
  onunload(){}
}
export default AbacusPlugin;
export const _engine = {emptyState,stateValue,setValue,toggleUpper,setLower,drill,flashSeq,LEVELS,answer};
