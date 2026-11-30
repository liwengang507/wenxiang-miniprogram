const assert=require('assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
let page;const events=[];
const sandbox={Page:p=>page=p,wx:{pageScrollTo(){},showToast(){}},setInterval,clearInterval,setTimeout,clearTimeout,console,require:n=>n.endsWith('/journal')?{newSession:()=> 'intake-test',subscribe(){},flush(){},record:(session,type,detail)=>events.push({type,detail})}:require(path.resolve('miniprogram/pages/index',n))};
vm.runInNewContext(fs.readFileSync('miniprogram/pages/index/index.js','utf8'),sandbox);
page.setData=function(data,cb){Object.assign(this.data,data);if(cb)cb();};
page.onLoad();assert.equal(page.data.intakeStep,0);page.chooseTopic({currentTarget:{dataset:{id:'home'}}});page.nextIntake();page.nextIntake();assert.equal(page.data.intakeStep,1);
page.inputQuestion({detail:{value:'书桌怎样摆放更舒适？'}});
for(const [field,value] of Object.entries({nickname:'小林',surname:'林',gender:'女',zodiac:'龙',district:'西湖区',locationType:'旅途中',activity:'旅游',city:'杭州',situation:'居家办公',background:'过道经过的人比较多'}))page.intakeInput({currentTarget:{dataset:{field}},detail:{value}});
page.nextIntake();assert.equal(page.data.intakeStep,2);page.previousIntake();assert.equal(page.data.nickname,'小林');page.nextIntake();page.submitQuestion();assert.equal(page.data.stage,'ritual');assert.equal(page.intakeContext.city,'杭州');assert.equal(events.at(-1).detail.context.background,'过道经过的人比较多');
const {buildMessages}=require('../cloudfunctions/conversation/messages');const messages=buildMessages({question:page.data.question,context:page.intakeContext,values:[6,7,8,9,7,8]});assert(messages[1].content.includes('居家办公'));assert(messages[0].content.includes('不要求实名'));
const {merge}=require('../cloudfunctions/conversation/summary');const summary=merge(null,{type:'question_submitted',detail:events.at(-1).detail},'now');assert.equal(summary.context.nickname,'小林');
page.reset();assert.equal(page.data.intakeStep,0);assert.equal(page.data.nickname,'');assert.equal(page.data.city,'');assert.equal(page.intakeContext,null);
console.log('PASS 引导步骤、空问题阻止继续、返回编辑保留输入、背景进入模型和档案、新问清空选填资料。');

assert.equal(summary.context.district,'西湖区');assert(messages[1].content.includes('旅途中'));assert.equal(page.data.zodiac,'');
