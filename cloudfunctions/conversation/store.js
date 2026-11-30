const cloud = require('wx-server-sdk');
cloud.init({env:cloud.DYNAMIC_CURRENT_ENV});
// wx-server-sdk 默认会对不存在的文档抛错；新会话需要读到 null 后创建。
const db = cloud.database({throwOnNotFound:false});
const {merge}=require('./summary');

function diagnostic(error,stage){
  const info={stage,code:String(error.errCode || error.code || 'DATABASE_ERROR')};
  console.error('[wenxiang-store]',{...info,message:String(error.errMsg || error.message || error).slice(0,600)});
  return info;
}

exports.identity = () => {
  const openid=cloud.getWXContext().OPENID;
  if(!openid)throw new Error('LOGIN_REQUIRED');
  return openid;
};

exports.session = async (openid, sessionId) => {
  if(!/^[a-zA-Z0-9_-]{1,48}$/.test(sessionId || ''))throw new Error('INVALID_EVENT');
  const result=await db.collection('wx_sessions').doc(openid+'_'+sessionId).get();
  return result.data || null;
};

// 身份只取云调用上下文；重试相同步骤使用相同记录 ID，不重复新增。
exports.save = async (openid, event) => {
  if(!event || !/^[a-zA-Z0-9_-]{1,64}$/.test(event.id || '') || !/^[a-zA-Z0-9_-]{1,48}$/.test(event.sessionId || ''))throw new Error('INVALID_EVENT');
  const {id,sessionId,type,seq,clientTime,detail={}}=event;
  const time=db.serverDate();
  let stage='wx_users';
  try{
    await db.collection('wx_users').doc(openid).set({data:{openid,lastSeenAt:time}});
    stage='wx_events';
    await db.collection('wx_events').doc(openid+'_'+id).set({data:{openid,sessionId,eventId:id,type,seq:seq || 0,clientTime:clientTime || null,receivedAt:time,detail}});
  }catch(error){error.storage=diagnostic(error,stage);throw error;}
  try{await db.runTransaction(async transaction=>{
    const ref=transaction.collection('wx_sessions').doc(openid+'_'+sessionId);
    const previous=await ref.get();
    const data=merge(previous.data,event,time);
    await ref.set({data:{...data,openid,sessionId}});
  });}catch(error){return {summaryPending:true,storage:diagnostic(error,'wx_sessions')};}
  return {summaryPending:false};
};
