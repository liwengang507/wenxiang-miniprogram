const config=require('../config');
const KEY='wenxiang_pending_events_v1';
let queue=null,running=null,listener=null;
const uid=()=>Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,12);
exports.newSession=uid;
function pending(){if(!queue){try{queue=wx.getStorageSync(KEY)||[];}catch(e){queue=[];}}return queue;}
function notify(error=''){if(listener)listener(pending().length,error);}
function persist(){try{wx.setStorageSync(KEY,pending());return true;}catch(e){notify('设备暂不能保存记录，请保留页面并重试同步。');return false;}}
exports.subscribe=fn=>{listener=fn;notify();};
exports.record=(sessionId,type,detail)=>{
  const event={id:uid(),sessionId,type,seq:Date.now(),clientTime:new Date().toISOString(),detail:JSON.parse(JSON.stringify(detail))};
  pending().push(event);persist();exports.flush();return event.id;
};
exports.flush=()=>{
  if(running)return running;
  if(!pending().length){notify();return Promise.resolve();}
  if(!wx.cloud||!config.cloudEnv){notify('记录待同步：尚未连接云环境。');return Promise.resolve();}
  running=(async()=>{
    while(pending().length){
      const event=pending()[0];
      await new Promise((resolve,reject)=>wx.cloud.callFunction({name:config.conversationFunction,config:{env:config.cloudEnv},data:{prompt:'',parameters:{kind:'event',event}},success:r=>{
        if(r.result&&r.result.ok)return resolve();
        const result=r.result || {},info=result.storage;
        const message=result.code==='SUMMARY_PENDING'?'原始步骤已保存，问答汇总待同步。':'记录同步失败。';
        reject(new Error(message+(info?'位置：'+info.stage+'；错误码：'+info.code+'。':'请检查云函数日志。')));
      },fail:()=>reject(new Error('记录待同步，联网后可重试。'))}));
      queue.shift();persist();notify();
    }
  })().catch(e=>notify(e.message)).finally(()=>{running=null;});
  return running;
};
