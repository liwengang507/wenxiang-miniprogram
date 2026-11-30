const https = require('https');
const {buildMessages,cleanContext} = require('./messages');
const store = require('./store');

function requestKimi(messages, key) {
  return new Promise((resolve,reject)=>{
    const body=JSON.stringify({model:'kimi-k3',messages,stream:false,reasoning_effort:'low',max_completion_tokens:4096});
    const request=https.request('https://api.moonshot.cn/v1/chat/completions',{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`}
    },response=>{
      let data='';response.setEncoding('utf8');response.on('data',chunk=>data+=chunk);
      response.on('error',reject);
      response.on('end',()=>{
        if(response.statusCode!==200){
          let upstream={};try{upstream=JSON.parse(data).error||{};}catch(e){}
          const quota=/insufficient_quota|balance|credit|quota.*exhaust|余额|额度不足/i.test(String(upstream.type||'')+' '+String(upstream.code||'')+' '+String(upstream.message||''));
          const code=quota?'MODEL_QUOTA':response.statusCode===429?'MODEL_BUSY':response.statusCode===401||response.statusCode===403?'MODEL_AUTH':'MODEL_UNAVAILABLE';
          const error=new Error(code);
          if(code==='MODEL_BUSY'){const header=response.headers&&response.headers['retry-after'];const seconds=Number(header);error.retryAfter=Number.isFinite(seconds)&&seconds>0?Math.ceil(seconds):30;}
          console.warn('[wenxiang-model]',JSON.stringify({status:response.statusCode,code}));
          return reject(error);
        } 
        try {const parsed=JSON.parse(data);const message=parsed.choices && parsed.choices[0] && parsed.choices[0].message;
          if(parsed.choices[0].finish_reason==='length')throw new Error('MODEL_INCOMPLETE');
          if(!message||typeof message.content!=='string'||!message.content.trim())throw new Error('EMPTY_RESPONSE');
          resolve({answer:message.content,message,usage:parsed.usage || null});
        } catch(error){reject(error);}
      });
    });
    request.setTimeout(55000,()=>request.destroy(new Error('MODEL_TIMEOUT')));
    request.on('error',reject);request.end(body);
  });
}

// 密钥仅由云控制台注入。客户端不能覆盖密钥、上游地址或模型。
exports.main = async event => {
  const parameters=event.parameters || {};
  let openid,requestEvent;
  try {
    openid=store.identity();
    if(parameters.kind==='event'){
      const saved=await store.save(openid,parameters.event);
      if(saved && saved.summaryPending)return {ok:false,code:'SUMMARY_PENDING',storage:saved.storage};
      return {ok:true};
    }
    if(parameters.kind==='followup'){
      const session=await store.session(openid,parameters.sessionId);
      if(!session || !session.answer)return {ok:false,code:'READING_REQUIRED'};
      if(session.followupCount>=3)return {ok:false,code:'FOLLOWUP_LIMIT'};
      // 原问题与已成功对话从用户自己的云端档案恢复。
      const supplied=(parameters.history || []).filter(m=>m.role==='user' && typeof m.content==='string');
      const current=supplied.length?supplied[supplied.length-1].content:'';
      if(!current.trim())return {ok:false,code:'INVALID_FOLLOWUP'};
      parameters.history=[{role:'assistant',content:session.answer}];
      for(const f of (session.followups || []).filter(f=>f.answer).sort((a,b)=>a.number-b.number))parameters.history.push({role:'user',content:f.question},{role:'assistant',content:f.answer});
      parameters.history.push({role:'user',content:current});
      parameters.values=session.values;
      parameters.context=session.context;
      event.prompt=session.question;
    }
    const context=cleanContext(parameters.context);
    requestEvent={id:require('crypto').randomUUID(),sessionId:parameters.sessionId,type:'model_requested',detail:{question:event.prompt,context,kind:parameters.kind || 'reading',values:parameters.values,history:parameters.history || []}};
    let requestSaved;
    try{requestSaved=await store.save(openid,requestEvent);}catch(e){return {ok:false,code:'STORE_FAILED',storage:e.storage || {stage:'event_validation',code:'INVALID_EVENT'}};}
    const key=process.env.MOONSHOT_API_KEY;
    if(!key)throw new Error('NOT_CONFIGURED');
    const messages=buildMessages({question:event.prompt,context,values:parameters.values,apiMessages:parameters.history});
    const result=await requestKimi(messages,key);
    let archivePending=!!(requestSaved && requestSaved.summaryPending);
    const followups=(parameters.history || []).filter(m=>m.role==='user');
    try{const saved=await store.save(openid,{...requestEvent,id:requestEvent.id+'_result',type:'model_succeeded',detail:{question:event.prompt,kind:parameters.kind || 'reading',answer:result.answer,followupNumber:followups.length,text:followups.length?followups[followups.length-1].content:'',usage:result.usage,model:'kimi-k3'}});archivePending=archivePending || !!(saved && saved.summaryPending);}catch(e){archivePending=true;}
    return {ok:true,...result,archivePending};
  } catch(error) {
    const known=['NOT_CONFIGURED','LOGIN_REQUIRED','MODEL_BUSY','MODEL_QUOTA','MODEL_AUTH','MODEL_TIMEOUT','MODEL_INCOMPLETE','MODEL_UNAVAILABLE'];
    const code=known.includes(error.message)?error.message:'CONVERSATION_FAILED';
    if(requestEvent&&openid)try{await store.save(openid,{...requestEvent,id:requestEvent.id+'_error',type:'model_failed',detail:{code}});}catch(e){}
    return {ok:false,code,...(error.retryAfter?{retryAfter:error.retryAfter}:{}),...(error.storage?{storage:error.storage}:{})};
  }
};
