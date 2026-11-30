// 一次问卦一份档案；步骤日志仍独立保存。
exports.merge = (previous, event, now) => {
  const { _id, _openid, latest, ...old }=previous || {};
  const d=event.detail || {}, type=event.type;
  const s={question:'',answer:'',followups:[],createdAt:event.clientTime || now,...old,updatedAt:now,lastEvent:type};
  if(d.question && (!s.question || type==='question_submitted'))s.question=d.question;
  if(d.context && (type==='question_submitted'||type==='model_requested'))s.context=d.context;
  if(d.method)s.method=d.method;
  if(Array.isArray(d.values) && (!s.answer || type==='reading_requested'))s.values=d.values;
  if(type==='model_requested' && d.kind==='followup'){
    const questions=(d.history || []).filter(m=>m.role==='user');
    s.pendingFollowupNumber=questions.length;
    s.pendingFollowupQuestion=questions.length?questions[questions.length-1].content:'';
  }
  if(type==='reading_received' || type==='model_succeeded' && d.kind!=='followup'){
    s.answer=d.answer || s.answer;
  }
  if(type==='followup_submitted' || type==='followup_received' || type==='model_succeeded' && d.kind==='followup'){
    const number=d.followupNumber || s.pendingFollowupNumber;
    if(number>0){
      const existing=s.followups.find(f=>f.number===number) || {number,question:'',answer:''};
      const followup={...existing,question:d.text || s.pendingFollowupQuestion || existing.question,answer:d.answer || existing.answer};
      s.followups=s.followups.filter(f=>f.number!==number).concat(followup).sort((a,b)=>a.number-b.number);
    }
  }
  if(type==='session_ended')s.ended=true;
  s.followupCount=s.followups.filter(f=>f.answer).length;
  s.status=s.answer?(s.ended?'已结束':'已解卦'):s.ended?'未完成解卦':Array.isArray(d.locks)&&d.locks.every(Boolean)?'待解卦':'进行中';
  return s;
};
