const assert=require('assert/strict'),{merge}=require('../cloudfunctions/conversation/summary');
let summary;
const apply=(type,detail)=>summary=merge(summary,{type,detail,clientTime:'2026-10-23T03:00:00Z'},'2026-10-23T03:01:00Z');
apply('question_submitted',{question:'应该接受转岗吗？'});
for(let i=0;i<6;i++)apply('line_locked',{index:i,values:[6,7,8,9,7,8]});
apply('model_succeeded',{kind:'reading',answer:'先确认岗位职责。'});
apply('reading_received',{answer:'先确认岗位职责。'});
apply('followup_submitted',{followupNumber:1,text:'怎么沟通？'});
apply('model_succeeded',{kind:'followup',followupNumber:1,text:'怎么沟通？',answer:'约一次正式沟通。'});
apply('followup_received',{followupNumber:1,text:'怎么沟通？',answer:'约一次正式沟通。'});
apply('session_ended',{});apply('page_hidden',{});
assert.equal(summary.question,'应该接受转岗吗？');assert.equal(summary.answer,'先确认岗位职责。');assert.equal(summary.followups.length,1);assert.equal(summary.followupCount,1);assert.equal(summary.status,'已结束');
apply('followup_submitted',{followupNumber:1,text:'怎么沟通？'});assert.equal(summary.followups[0].answer,'约一次正式沟通。');
// 旧日志没有追问编号时，通过已有模型请求的历史还原。
apply('model_requested',{kind:'followup',history:[{role:'user',content:'怎么沟通？'},{role:'assistant',content:'约一次正式沟通。'},{role:'user',content:'要先准备什么？'}]});
apply('model_succeeded',{kind:'followup',answer:'准备职责清单。'});
assert.equal(summary.followups.length,2);assert.equal(summary.followups[1].question,'要先准备什么？');assert.equal(summary.answer,'先确认岗位职责。');
assert.equal(merge(null,{type:'question_submitted',detail:{question:'另一个问题'}},'now').answer,'');
console.log('PASS 主问题和解读保留、追问合并去重、迟到步骤不清空回答、旧日志追问还原、新会话独立。');
