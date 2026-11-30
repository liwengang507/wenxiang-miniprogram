const D = require('../../utils/yijing');
const drawDisc = require('../../utils/disc');
const conversation = require('../../utils/conversation');
const journal = require('../../utils/journal');
const intake = require('../../utils/intake');
const ritual = require('../../utils/ritual');
const readingFormat = require('../../utils/reading-format');
const slots = [6,7,7,8,7,8,8,9];
const places = ['初爻','二爻','三爻','四爻','五爻','上爻'];
const triKeys = ['111','110','101','100','011','010','001','000'];
const ordered = Object.values(D.hexagrams).sort((a,b)=>a.num-b.num);
const TAU = Math.PI*2;
const bits = values => values.map(v=>v%2).join('');
Page({
  data:{...intake.initial(),maxFollowups:3,hexCatalog:ordered,canvasLoading:false,canvasError:false,showClassics:false,showAdjust:false,canSubmit:false,canFollowup:false,canvasReady:false,stage:'ask',reading:false,busy:false,settling:false,speed:1,speeds:['徐行','流转','疾风'],lockedCount:0,stamp:'',lines:[],selected:0,canvasSize:340,status:'指尖拨山水 · 松手任其行',method:'自由取象'},
  onLoad(){this.sessionId=journal.newSession();journal.subscribe((count,error)=>{if(!this.unloaded)this.setData({syncCount:count,syncError:error});});this.active=true;this.unloaded=false;this.canvasVersion=0;this.epoch=0;this.init();this.setData({...intake.initial(),stage:'ask',questionDraft:'',question:'',ritualStep:0,ritualMessages:[],messages:[],followupDraft:'',replyBusy:false,replyError:'',followupCount:0,readingBody:'',readingAdvice:'',readingDo:'',readingAvoid:'',readingClosing:'',readingText:''});this.refresh();},
  track(type,extra={}){journal.record(this.sessionId,type,{stage:this.data.stage,question:this.data.question||'',values:this.values(),locks:this.state.locks.slice(),method:this.data.method,...extra});},
  syncRecords(){journal.flush();},
  chooseTopic(e){const topic=intake.topics.find(t=>t.id===e.currentTarget.dataset.id);if(topic)this.setData({topic,situation:''});},
  intakeInput(e){const field=e.currentTarget.dataset.field;if(intake.fields.includes(field))this.setData({[field]:e.detail.value});},
  toggleProfile(){this.setData({showProfile:!this.data.showProfile});},
  nextIntake(){if(this.data.intakeStep===1&&!this.data.questionDraft.trim()){wx.showToast({title:'先写下最想问的一件事',icon:'none'});return;}this.setData({intakeStep:Math.min(2,this.data.intakeStep+1)});wx.pageScrollTo({scrollTop:0,duration:0});},
  previousIntake(){this.setData({intakeStep:Math.max(0,this.data.intakeStep-1)});wx.pageScrollTo({scrollTop:0,duration:0});},
  inputQuestion(e){this.setData({questionDraft:e.detail.value,canSubmit:!!e.detail.value.trim()});},
  submitQuestion(){
    const question=this.data.questionDraft.trim();if(!question){wx.showToast({title:'先写下心中所问之事',icon:'none'});return;}
    this.intakeContext=intake.context(this.data);
    this.setData({question,stage:'ritual',ritualStep:0,ritualMessages:[{role:'user',text:question},{role:'assistant',text:ritual.opening}]});
    this.track('question_submitted',{dialogue:this.data.ritualMessages,context:this.intakeContext});
  },
  advanceRitual(){
    const lines=ritual.steps(this.data.topic.id);
    const step=this.data.ritualStep;
    if(step<lines.length)this.setData({ritualStep:step+1,ritualMessages:[...this.data.ritualMessages,{role:'user',text:step===0?'杂念暂敛，只问此事。':'所问已明，心意已定。'},{role:'assistant',text:lines[step]}]});
    else this.setData({stage:'cast'},()=>{this.setupCanvas();wx.pageScrollTo({scrollTop:0,duration:0});});
    this.track(this.data.stage==='cast'?'cast_entered':'ritual_advanced',{ritualStep:this.data.ritualStep,dialogue:this.data.ritualMessages});
  },
  toggleClassics(){this.setData({showClassics:!this.data.showClassics});},
  lookupHex(e){if(this.data.busy||this.data.settling)return;this.stopInertia();this.state.indices[7]=Number(e.currentTarget.dataset.index);this.state.selected=7;this.sync();this.refresh();this.draw();},
  toggleAdjust(){this.setData({showAdjust:!this.data.showAdjust});},
  pause(){if(!this.data.busy)return;this.clearMotion();this.sync();this.setData({busy:false,settling:false,stamp:'',status:'已暂停 · 已定之爻保留，可继续起转'});this.refresh();this.track('cast_paused');},
  editQuestion(){this.setData({stage:'ask'});this.track('question_editing');},
  inputFollowup(e){this.setData({followupDraft:e.detail.value,canFollowup:!!e.detail.value.trim()});},
  async requestReading(){
    if(this.data.replyBusy)return;
    const epoch=this.epoch;this.track('reading_requested');this.setData({replyBusy:true,replyError:''});
    try{
      const result=await conversation.send({context:this.intakeContext,sessionId:this.sessionId,kind:'reading',question:this.data.question,values:this.readingValues,messages:[]});
      if(epoch!==this.epoch)return;
      this.apiMessages=[result.message || {role:'assistant',content:result.answer}];
      this.track('reading_received',{answer:result.answer});
      const sections=readingFormat.parse(result.answer);
      this.setData({readingBody:sections.body,readingAdvice:sections.advice,readingDo:sections.do,readingAvoid:sections.avoid,readingClosing:sections.closing,readingText:result.answer,messages:[{role:'assistant',text:result.answer}],replyBusy:false});
    }catch(error){if(epoch===this.epoch){this.retryAt=error.retryAfter?Date.now()+error.retryAfter*1000:0;this.track('reply_failed',{error:error.message});this.setData({replyBusy:false,replyError:error.message});}}
  },
  async sendFollowup(){
    if(this.data.replyBusy||!this.data.readingText||this.data.followupCount>=this.data.maxFollowups)return;
    if(this.retryAt && Date.now()<this.retryAt){this.setData({replyError:'模型服务限流，请在 '+Math.ceil((this.retryAt-Date.now())/1000)+' 秒后重试。原问题与追问内容均已保留。'});return;}
    const text=this.data.followupDraft.trim();if(!text)return;
    this.track('followup_submitted',{text,followupNumber:this.data.followupCount+1});
    const epoch=this.epoch,history=[...this.data.messages,{role:'user',text}];
    this.setData({replyBusy:true,replyError:''});
    try{
      const result=await conversation.send({context:this.intakeContext,sessionId:this.sessionId,kind:'followup',question:this.data.question,values:this.readingValues,messages:history,apiMessages:[...(this.apiMessages||[]),{role:'user',content:text}]});
      if(epoch!==this.epoch)return;
      this.apiMessages=[...(this.apiMessages||[]),{role:'user',content:text},result.message || {role:'assistant',content:result.answer}];
      this.track('followup_received',{text,answer:result.answer,followupNumber:this.data.followupCount+1});
      this.setData({messages:[...history,{role:'assistant',text:result.answer,sections:readingFormat.parse(result.answer)}],followupDraft:'',canFollowup:false,followupCount:this.data.followupCount+1,replyBusy:false});
    }catch(error){if(epoch===this.epoch){this.retryAt=error.retryAfter?Date.now()+error.retryAfter*1000:0;this.track('reply_failed',{error:error.message});this.setData({replyBusy:false,replyError:error.message});}}
  },
  onReady(){},
  setupCanvas(){
    if(!this.active||this.unloaded||this.data.stage!=='cast')return;
    this.releaseCanvas();
    const version=this.canvasVersion;
    this.setData({canvasReady:false,canvasLoading:true,canvasError:false,status:'正在铺开山水仪盘…'});
    this.createSelectorQuery().select('#disc').fields({node:true,size:true}).exec(results=>{
      if(version!==this.canvasVersion||!this.active||this.unloaded||this.data.stage!=='cast')return;
      const result=results[0];if(!result||!result.node||!result.width){this.setData({canvasLoading:false,canvasError:true,status:'仪盘尚未铺开，请重新载入'});return;}
      const canvas=result.node;this.canvas=canvas;this.size=result.width;
      const info=wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      const pixels=Math.min(780,Math.round(result.width*Math.min(info.pixelRatio||1,2)));
      canvas.width=pixels;canvas.height=pixels;
      this.setData({canvasSize:result.width});
      const image=canvas.createImage();this.baseImage=image;
      image.onload=()=>{
        if(version!==this.canvasVersion||this.canvas!==canvas||!this.active||this.unloaded)return;
        this.setData({canvasReady:true,canvasLoading:false,canvasError:false,status:this.state.locks.every(Boolean)?'六爻已定 · 可以开卷解卦':'指尖拨山水 · 松手任其行'});this.draw();
      };
      image.onerror=()=>{
        if(version!==this.canvasVersion||!this.active||this.unloaded)return;
        this.setData({canvasReady:false,canvasLoading:false,canvasError:true,status:'仪盘素材未载入，请点击重新载入'});
      };
      image.src='/assets/disc-base.jpg';
    });
  },
  releaseCanvas(){
    this.canvasVersion=(this.canvasVersion||0)+1;
    if(this.canvas&&this.drawFrame!=null)this.canvas.cancelAnimationFrame(this.drawFrame);
    this.drawFrame=null;
    if(this.baseImage){this.baseImage.onload=null;this.baseImage.onerror=null;}
    this.baseImage=null;
    if(this.canvas){this.canvas.width=1;this.canvas.height=1;}
    this.canvas=null;this.geometry=null;
  },
  init(){this.state={indices:[7,1,1,3,3,3,0,10],locks:[false,false,false,false,false,false],selected:0};this.sync();},
  sync(){this.angles=this.state.indices.map((n,i)=>-n*TAU/(i===7?64:8));},
  values(){return this.state.indices.slice(0,6).map(i=>slots[i]);},
  draw(){
    if(!this.active||this.unloaded||this.data.stage!=='cast'||!this.data.canvasReady||!this.canvas||this.drawFrame!=null)return;
    const canvas=this.canvas;
    this.drawFrame=canvas.requestAnimationFrame(()=>{
      this.drawFrame=null;
      if(!this.active||this.unloaded||this.canvas!==canvas||this.data.stage!=='cast')return;
      this.geometry=drawDisc(canvas,this.size,this.state,this.angles,{baseImage:this.baseImage});
    });
  },
  refresh(){
    const values=this.values(),i=this.state.selected;
    let detail,lockLabel;
    if(i<6){detail=places[i]+' · '+D.lineTypes[values[i]].name;lockLabel=this.state.locks[i]?'松开此爻':'定住此爻';}
    else if(i===6){const t=D.trigrams[triKeys[this.state.indices[6]]];detail=t.name+'为'+t.image+' · 查阅不改变六爻';lockLabel='定位上卦';}
    else{const h=ordered[this.state.indices[7]];detail=h.name+' · '+h.theme+' · 查阅不改变六爻';lockLabel='定位当前卦';}
    this.setData({selected:i,detail,lockLabel,lockedCount:this.state.locks.filter(Boolean).length,allLocked:this.state.locks.every(Boolean),
      lines:values.map((v,index)=>({index,name:places[index],type:D.lineTypes[v].name,glyph:v%2?'━━':'━ ━',locked:this.state.locks[index]}))});
    this.draw();
  },
  select(e){if(this.data.busy||this.data.settling)return;this.stopInertia();this.state.selected=Number(e.currentTarget.dataset.index);this.refresh();},
  setSpeed(e){this.setData({speed:Number(e.currentTarget.dataset.speed)});this.track('speed_changed',{speed:this.data.speed});},
  stopInertia(){clearInterval(this.inertia);this.inertia=null;},
  update(i,angle){
    const n=i===7?64:8;
    const previous=this.state.indices[i];
    this.angles[i]=angle;this.state.indices[i]=((Math.round(-angle*n/TAU)%n)+n)%n;
    if(i<6){this.state.indices[7]=D.hexagrams[bits(this.values())].num-1;this.angles[7]=-this.state.indices[7]*TAU/64;}
    if(previous!==this.state.indices[i])this.refresh();else this.draw();
  },
  nudge(e){const i=this.state.selected;if(this.data.busy||(i<6&&this.state.locks[i]))return;this.stopInertia();this.update(i,this.angles[i]-Number(e.currentTarget.dataset.direction)*TAU/(i===7?64:8));this.sync();this.draw();this.track('disc_nudged',{index:i});},
  lock(){
    if(this.data.settling)return;
    if(this.data.busy){this.freezeLine();return;}const i=this.state.selected;
    this.stopInertia();
    if(i<6)this.state.locks[i]=!this.state.locks[i];
    else this.state.indices[i]=i===6?triKeys.indexOf(bits(this.values()).slice(3)):D.hexagrams[bits(this.values())].num-1;
    this.sync();this.refresh();this.track('line_adjusted',{index:i});
  },
  touchStart(e){
    if(this.data.busy||this.data.settling||!this.geometry)return;
    this.stopInertia();
    const t=e.touches[0],x=t.x*520/this.size-260,y=t.y*520/this.size-260;
    const i=this.geometry.findIndex(g=>Math.hypot(x,y)>=g.inner&&Math.hypot(x,y)<=g.outer);
    if(i<0)return;this.state.selected=i;this.refresh();
    if(i<6&&this.state.locks[i])return;this.drag={i,last:Math.atan2(y,x),velocity:0,time:Date.now()};
  },
  touchMove(e){
    if(!this.drag)return;const t=e.touches[0],a=Math.atan2(t.y*520/this.size-260,t.x*520/this.size-260);
    let delta=a-this.drag.last;if(delta>Math.PI)delta-=TAU;if(delta< -Math.PI)delta+=TAU;
    const now=Date.now();this.drag.velocity=delta/Math.max(16,now-this.drag.time)*32;this.drag.time=now;
    this.drag.last=a;this.update(this.drag.i,this.angles[this.drag.i]+delta);if(this.data.method!=='自由取象')this.setData({method:'自由取象'});
  },
  touchEnd(){
    const drag=this.drag;this.drag=null;if(this.data.busy||this.data.settling)return;
    if(!drag||Date.now()-drag.time>100||Math.abs(drag.velocity)<.015){this.sync();this.draw();if(drag)this.track('disc_dragged',{index:drag.i});return;}
    let velocity=Math.max(-.4,Math.min(.4,drag.velocity));
    this.inertia=setInterval(()=>{
      velocity*=.94;this.update(drag.i,this.angles[drag.i]+velocity);
      if(Math.abs(velocity)<.008){this.stopInertia();this.sync();this.draw();this.track('disc_dragged',{index:drag.i});}
    },32);
  },
  tapDisc(){if(this.data.busy&&!this.data.settling)this.freezeLine();},
  cast(e){
    if(!this.data.canvasReady||this.data.stage!=='cast'||this.data.busy||this.data.settling||this.state.locks.every(Boolean))return;
    this.stopInertia();
    this.drag=null;this.autoStop=!!(e&&e.currentTarget.dataset.mode==='auto');
    this.state.selected=this.state.locks.findIndex(locked=>!locked);
    this.frames=0;this.autoFrames=65+Math.floor(Math.random()*95);
    this.setData({busy:true,method:this.autoStop?'自动转盘取象':'手动启停取象'});
    this.refresh();
    this.setData({status:places[this.state.selected]+'正在旋转 · 点击盘面或「定住此爻」'});
    this.track('cast_started',{mode:this.autoStop?'auto':'manual'});
    this.timer=setInterval(()=>{
      if(this.data.settling)return;
      const i=this.state.selected;
      const angle=this.angles[i]+[.045,.095,.18][this.data.speed];
      const index=((Math.round(-angle*8/TAU)%8)+8)%8;
      if(index===this.state.indices[i]){this.angles[i]=angle;this.draw();}else this.update(i,angle);
      if(++this.frames>=this.autoFrames&&this.autoStop)this.freezeLine();
    },32);
  },
  freezeLine(){
    if(!this.data.busy||this.data.settling)return;
    const i=this.state.selected;
    // Lock the slot already under the pointer; do not draw a new result on stop.
    this.state.locks[i]=true;this.track('line_locked',{index:i,value:this.values()[i]});this.sync();this.frames=0;this.autoFrames=65+Math.floor(Math.random()*95);
    this.state.pulseRing=i;this.state.pulse=1;
    this.setData({settling:true,stamp:places[i]+' · '+D.lineTypes[this.values()[i]].name,status:'一爻落定 · 山水有应'});
    if(wx.vibrateShort)wx.vibrateShort({type:'light'});
    this.refresh();
    this.pulseTimer=setInterval(()=>{this.state.pulse=Math.max(0,this.state.pulse-.08);this.draw();},40);
    this.nextTimer=setTimeout(()=>{
    clearInterval(this.pulseTimer);this.state.pulse=0;
    this.setData({settling:false,stamp:''});
    const next=this.state.locks.findIndex(locked=>!locked);
    if(next<0){
      clearInterval(this.timer);this.timer=null;
      this.setData({busy:false,status:'六爻已定 · 可以开卷解卦'});
    }else{
      this.state.selected=next;
      this.setData({status:places[i]+'已定 · '+places[next]+'正在旋转，点击定住'});
    }
    this.refresh();
    },650);
  },
  reveal(){
    if(this.data.stage!=='cast'||!this.state.locks.every(Boolean)||this.data.busy||this.data.settling)return;this.stopInertia();this.sync();
    const values=this.values(),changed=values.map(v=>v===6?7:v===9?8:v);
    this.readingValues=values.slice();
    const diagram=vs=>vs.map((v,index)=>({index,yin:v%2===0,moving:v===6||v===9})).reverse();
    this.clearMotion();this.releaseCanvas();
    this.setData({canvasReady:false,stage:'reading',reading:true,original:D.hexagrams[bits(values)],changed:D.hexagrams[bits(changed)],originalLines:diagram(values),changedLines:diagram(changed)});
    wx.pageScrollTo({scrollTop:0,duration:0});
    this.requestReading();
  },
  clearMotion(){clearInterval(this.timer);clearInterval(this.pulseTimer);clearTimeout(this.nextTimer);this.stopInertia();this.timer=null;this.drag=null;this.state.pulse=0;},
  reset(){this.retryAt=0;this.track('session_ended');this.sessionId=journal.newSession();this.epoch++;this.clearMotion();this.releaseCanvas();this.init();this.readingValues=null;this.apiMessages=[];this.intakeContext=null;this.setData({...intake.initial(),canvasReady:false,canvasLoading:false,canvasError:false,canSubmit:false,canFollowup:false,showClassics:false,showAdjust:false,stage:'ask',questionDraft:'',question:'',ritualMessages:[],ritualStep:0,messages:[],followupDraft:'',followupCount:0,readingBody:'',readingAdvice:'',readingDo:'',readingAvoid:'',readingClosing:'',readingText:'',replyBusy:false,replyError:'',reading:false,busy:false,settling:false,stamp:'',method:'自由取象',status:'指尖拨山水 · 松手任其行'},()=>{this.refresh();wx.pageScrollTo({scrollTop:0,duration:0});});},
  onHide(){
    this.track('page_hidden');this.active=false;this.clearMotion();this.releaseCanvas();this.sync();
    this.setData({canvasReady:false,busy:false,settling:false,stamp:'',status:'转盘已暂停 · 已定爻保留'});
  },
  onShow(){journal.flush();this.active=true;if(this.data.stage==='cast')this.setupCanvas();},
  onUnload(){this.track('page_closed');journal.subscribe(null);this.unloaded=true;this.active=false;this.epoch++;this.clearMotion();this.releaseCanvas();}

});
