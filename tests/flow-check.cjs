const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const api=require('../miniprogram/utils/conversation');
let page,next=1;const timers=new Map();
const wx={showToast(){},pageScrollTo(){},vibrateShort(){}};
const code=fs.readFileSync(path.join(__dirname,'../miniprogram/pages/index/index.js'),'utf8');
vm.runInNewContext(code,{require:n=>n.endsWith('journal')?{newSession:()=> 'flow-session',record(){},subscribe(){},flush(){}}:n.endsWith('conversation')?api:require(path.resolve(__dirname,'../miniprogram/pages/index',n)),Page:p=>page=p,wx,Date,console,setInterval:f=>{const id=next++;timers.set(id,f);return id;},clearInterval:id=>timers.delete(id),setTimeout:f=>{const id=next++;timers.set(id,f);return id;},clearTimeout:id=>timers.delete(id)});
page.setData=function(data,callback){Object.assign(this.data,data);if(callback)callback();};page.setupCanvas=()=>page.setData({canvasReady:true});
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
page.onLoad();assert.equal(page.data.stage,'ask');page.submitQuestion();assert.equal(page.data.stage,'ask');
page.inputQuestion({detail:{value:'  \n '}});assert.equal(page.data.canSubmit,false);page.submitQuestion();assert.equal(page.data.stage,'ask');
page.inputQuestion({detail:{value:'是否应该接受转岗机会？'}});page.submitQuestion();assert.equal(page.data.stage,'ritual');assert.equal(page.data.ritualMessages[0].text,page.data.question);
page.advanceRitual();page.advanceRitual();assert.equal(page.data.stage,'ritual');page.advanceRitual();assert.equal(page.data.stage,'cast');page.reveal();assert.equal(page.data.stage,'cast');
page.cast({currentTarget:{dataset:{mode:'manual'}}});for(let n=0;n<100;n++)timers.get(page.timer)();assert.equal(page.data.lockedCount,0);
page.pause();assert.equal(page.data.busy,false);assert.equal(page.data.lockedCount,0);assert.equal(timers.size,0);
page.cast({currentTarget:{dataset:{mode:'manual'}}});assert.equal(page.data.busy,true);
for(let n=0;n<6;n++){const value=page.state.indices[n];n%2?page.tapDisc():page.lock();assert.equal(page.state.indices[n],value);assert.equal(page.data.settling,true);const count=page.data.lockedCount;page.tapDisc();assert.equal(page.data.lockedCount,count);const transition=page.nextTimer;timers.get(transition)();timers.delete(transition);}
assert.equal(page.data.allLocked,true);assert.equal(page.data.busy,false);
const fixed=JSON.stringify(page.values());for(let i=0;i<64;i++){page.lookupHex({currentTarget:{dataset:{index:i}}});assert.equal(page.state.indices[7],i);assert.equal(JSON.stringify(page.values()),fixed);}page.select({currentTarget:{dataset:{index:0}}});
page.toggleAdjust();assert.equal(page.data.showAdjust,true);page.toggleClassics();assert.equal(page.data.showClassics,true);
const payloads=[];api.send=async p=>{payloads.push(p);return {answer:'测试替身回答',message:{role:'assistant',content:'测试替身回答',reasoning_content:'测试上下文'}};};
page.reveal();await flush();assert.equal(page.data.stage,'reading');assert.equal(page.data.readingText,'测试替身回答');
for(let n=0;n<3;n++){page.inputFollowup({detail:{value:'追问'+n}});await page.sendFollowup();}assert.equal(page.data.followupCount,3);assert.equal(payloads.length,4);assert.equal(payloads[1].apiMessages[0].reasoning_content,'测试上下文');assert(payloads.every(p=>p.question==='是否应该接受转岗机会？'));assert(payloads.every(p=>JSON.stringify(p.values)===JSON.stringify(payloads[0].values)));
assert.equal(payloads[3].apiMessages.length,6);assert(payloads.every(p=>p.sessionId==='flow-session'));
page.inputFollowup({detail:{value:'第四次'}});await page.sendFollowup();assert.equal(payloads.length,4);
page.setData({followupCount:0});api.send=async()=>{throw Error('网络错误');};await page.sendFollowup();assert.equal(page.data.followupCount,0);assert.equal(page.data.followupDraft,'第四次');
let limitedCalls=0;api.send=async()=>{limitedCalls++;const e=Error('限流');e.retryAfter=30;throw e;};await page.sendFollowup();await page.sendFollowup();assert.equal(limitedCalls,1);assert.equal(page.data.followupCount,0);assert.equal(page.data.followupDraft,'第四次');page.retryAt=0;
let complete;api.send=()=>new Promise(r=>complete=r);const pending=page.sendFollowup();page.reset();complete({answer:'旧会话回答'});await pending;assert.equal(page.data.stage,'ask');assert.equal(page.data.messages.length,0);
const {buildMessages}=require('../cloudfunctions/conversation/messages');const messages=buildMessages({question:'转岗',values:[6,7,8,9,7,8],apiMessages:[{role:'assistant',content:'前答',reasoning_content:'上下文'},{role:'user',content:'追问'}]});assert.equal(messages.at(-2).reasoning_content,'上下文');assert(messages[1].content.includes('转岗'));
page.inputQuestion({detail:{value:'自动流程'}});page.submitQuestion();page.advanceRitual();page.advanceRitual();page.advanceRitual();page.cast({currentTarget:{dataset:{mode:'auto'}}});
for(let n=0;n<6;n++){const ticks=page.autoFrames;for(let j=0;j<ticks;j++)timers.get(page.timer)();assert.equal(page.data.lockedCount,n+1);if(n===0){page.pause();assert.equal(page.data.lockedCount,1);assert.equal(timers.size,0);page.cast({currentTarget:{dataset:{mode:'auto'}}});assert.equal(page.state.selected,1);}else{const t=page.nextTimer;timers.get(t)();timers.delete(t);}}
assert.equal(page.data.allLocked,true);assert.equal(page.data.busy,false);
console.log('PASS 问事→三段仪式→六爻门槛→盘面/按钮定爻→解卦→三轮追问；原卦上下文、失败重试与重置；Kimi完整消息。模型回答使用测试替身，未请求真实API。');
})().catch(e=>{console.error(e);process.exitCode=1;});
