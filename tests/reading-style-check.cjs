const assert=require('assert/strict'),{parse}=require('../miniprogram/utils/reading-format'),{buildMessages}=require('../cloudfunctions/conversation/messages'),ritual=require('../miniprogram/utils/ritual');
const parts=parse('【卦象析意】本卦示进退。\n【宜忌指引】宜先察门床，忌贸然定向。\n【一语断意】先安其位，再议其变。');
assert.equal(parts.closing,'先安其位，再议其变。');assert(!parts.body.includes(parts.closing));assert(!parts.advice.includes('【'));
assert.deepEqual(parse('旧版回答\n\n普通末段'),{body:'旧版回答\n\n普通末段',advice:'',closing:'',do:'',avoid:''});
assert.equal(parse('【一语断意】静中求定。').body,'');
const input={question:'搬家的床如何摆放？',values:[7,8,7,8,7,8]};
const home=buildMessages({...input,context:{topic:'家居风水'}})[0].content;
assert(home.includes('藏风聚气'));assert(home.includes('没有坐向'));assert(home.includes('【一语断意】'));
for(const [topic,term] of [['情感关系','情缘'],['工作学业','蓄势'],['日常事情','缓急']])assert(buildMessages({...input,context:{topic}})[0].content.includes(term));
assert.notEqual(ritual.steps('home')[0],ritual.steps('relationship')[0]);
console.log('PASS 正文/建议/断语分离，旧格式原文保留，四类主题提示及仪式分支。');

const split=parse('【卦象析意】事实。【宜忌指引】【宜】先核对布局。【忌】未经核实便下断语。【一语断意】安其位。');assert.equal(split.do,'先核对布局。');assert.equal(split.avoid,'未经核实便下断语。');assert.equal(split.advice,'');
const legacy=parse('【宜忌指引】宜先问清楚。忌继续猜测。');assert.equal(legacy.do,'先问清楚');assert.equal(legacy.avoid,'继续猜测。');

assert.equal(parts.do,'先察门床');assert.equal(parts.avoid,'贸然定向。');
