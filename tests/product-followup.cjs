const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
let stored={question:'是否转岗',answer:'原解读',values:[7,8,7,8,7,8],context:{target:'岗位'},followupCount:3,followups:[]},called=0;
const real=require('../cloudfunctions/conversation/messages');
const sandbox={exports:{},console,process:{env:{MOONSHOT_API_KEY:'test'}},require:n=>n==='https'?{request(){called++;throw Error('Unexpected upstream');}}:n==='./store'?{identity:()=> 'owner',session:async()=>stored,save:async()=>({})}:n==='./messages'?real:require(n)};
vm.runInNewContext(fs.readFileSync('cloudfunctions/conversation/index.js','utf8'),sandbox);
(async()=>{
 assert.equal((await sandbox.exports.main({prompt:'偷换问题',parameters:{kind:'followup',sessionId:'s',history:[{role:'user',content:'继续'}]}})).code,'FOLLOWUP_LIMIT');
 assert.equal(called,0);stored=null;
 assert.equal((await sandbox.exports.main({parameters:{kind:'followup',sessionId:'s'}})).code,'READING_REQUIRED');
 const m=real.buildMessages({question:'转岗',values:[7,8,7,8,7,8],context:{subject:'自己',target:'岗位',phase:'待决定',deadline:'本周'}});
 for(const s of ['自己','岗位','待决定','本周'])assert(m[1].content.includes(s));
 console.log('PASS 云端三轮限制、先解后问、主体目标期限进入模型上下文');
})().catch(e=>{console.error(e);process.exitCode=1;});
