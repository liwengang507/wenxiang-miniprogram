const topics=[
  {id:'daily',name:'日常事情',caption:'观事势 · 辨缓急 · 明进退',hint:'事情进展到哪一步？你目前有哪些选择？',example:'例如：一个计划迟迟没有推进，我想理清下一步先做什么。',contextLabel:'目前的处境',contextHint:'例如：正在准备搬家，时间还没确定'},
  {id:'relationship',name:'情感关系',caption:'问情缘 · 察相应 · 知分寸',hint:'你们目前是什么关系？最近发生了什么，让你想问这一卦？',example:'例如：最近和伴侣沟通变少，我想知道怎样把自己的感受说清楚。',contextLabel:'关系阶段',contextHint:'例如：正在了解、交往中、已婚或暂时分开'},
  {id:'work',name:'工作学业',caption:'问前程 · 审时位 · 蓄势而行',hint:'你目前在做什么？面对的机会、顾虑或时间安排是什么？',example:'例如：有一个转岗机会，我在意发展，也担心适应新团队。',contextLabel:'当前状态',contextHint:'例如：在职考虑转岗、求职中、准备考试'},
  {id:'home',name:'家居风水',caption:'察形局 · 论藏聚 · 安宅居',hint:'此问着眼哪处宅居？请说说门窗、床案的相对位置，有无横梁或镜面；知道朝向可补充，不清楚也可先看形局。',example:'例如：搬家后书桌靠近过道，常被打扰，想看看怎样调整更舒心。',contextLabel:'空间与使用情况',contextHint:'例如：租住的一居室、居家办公、准备搬家'}
];
exports.topics=topics;
const profileFields=['nickname','surname','gender','zodiac','city','district','locationType','activity','situation','background','subject','target','phase','deadline'];
exports.fields=profileFields;
exports.initial=()=>({intakeStep:0,topics,topic:topics[0],...profileFields.reduce((result,key)=>{result[key]='';return result;},{}),showProfile:false});
exports.context=data=>({topic:data.topic.name,...profileFields.reduce((result,key)=>{result[key]=String(data[key]||'').trim();return result;},{})});
