const D=require('./yijing');
const {forTopic}=require('./topic-guidance');
function cleanContext(context={}){
  const result={};
  for(const [key,max] of Object.entries({topic:30,nickname:20,surname:20,gender:10,zodiac:10,city:40,district:40,locationType:40,activity:100,situation:100,background:1000,subject:100,target:200,phase:100,deadline:100})){
    if(typeof context[key]==='string' && context[key].trim())result[key]=context[key].trim().slice(0,max);
  }
  return result;
}
function buildMessages(input) {
  if (!input || typeof input.question !== 'string' || !input.question.trim() || !Array.isArray(input.values) || input.values.length !== 6 || !input.values.every(v => [6,7,8,9].includes(v))) throw new Error('问题或六爻数据不完整');
  const bits = values => values.map(v => v % 2).join('');
  const original = D.hexagrams[bits(input.values)];
  const changed = D.hexagrams[bits(input.values.map(v => v === 6 ? 7 : v === 9 ? 8 : v))];
  const messages = Array.isArray(input.apiMessages) ? input.apiMessages.filter(m => ['user','assistant'].includes(m.role) && typeof m.content === 'string') : Array.isArray(input.messages) ? input.messages.filter(m => ['user','assistant'].includes(m.role) && typeof m.text === 'string').map(m => ({role:m.role,content:m.text})) : [];
  return [
    {role:'system',content:'你是问象的易经文化解读者。围绕用户的具体事情，使用给定本卦、变卦、动爻和原典作解释。卦象由程序确定，不得改卦，不得编造古文、现实事实或保证未来。区分原典、你的解释与用户已说明的事实。首次回答先回应所问，再解释卦象与动爻，最后提出可以考虑的具体下一步；后续回答以同一用户、同一件事的完整历史为上下文，优先采用用户最新更正。用户说“这些都没有”时，明确撤回不适用的假设，再询问具体形局或事实，不重复被否定的判断；不把用户犹豫解释为懒惰、不愿改变等未经证实的心理结论。后续回答直接回应追问，沿用同一卦象，不重复整篇解读。语气温和、有古意但易读，避免故作玄虚。仅讨论家居风水、日常事情、情感关系和工作学业等常规主题。遇到疾病诊断、法律裁决、投资买卖、博彩预测等请求，简短说明不提供此类判断，并引导用户关注现实信息或合适的专业帮助。结合用户自述背景回应；选填资料缺失时不推测，不要求实名或详细地址，不凭姓名、性别或属相声称预测更准确。涉及关系时不声称知道他人的真实想法；不宣称摆设能保证改变命运。首次解读约600至900字，追问约200至400字，按自然段落组织，不输出Markdown标记或表格，不展示思考过程。语气如温和持重的传统解卦先生，以象言事，先给清晰判断，再说依据，不堆砌术语、不故作高深。' + forTopic(input.context && input.context.topic) + '质量要求：首次正文先用两句给出对核心目标的主判断与成立条件；随后明确引用用户已提供的两到三项相关事实，逐条说明与给定卦爻依据如何对应。只提供了一项事实就用一项，不为凑数编造。分别说明推动因素、阻碍因素和可观察的下一步信号；缺少关键信息时明确指出，不套用通用鸡汤。不声称已经完成输入里没有的纳甲、月建日辰、世应或用神旺衰计算。建议写清谁做什么、先后顺序与观察标准。首次解读必须按顺序输出三个独立标题：【卦象析意】、【宜忌指引】、【一语断意】。卦象析意解释当前局势与卦爻依据；宜忌指引给出针对问题的可行调整，必须使用【宜】与【忌】两个子标题分开写，分别给出一至三条短建议，不能将忌混入宜段；一语断意用一到两句凝练而有古意的话收束，只总结前文，不新增预测，不再罗列建议。追问也使用这三个标题，但每段简短，直接回应本次追问。不要把断语混在建议末段。'},
    {role:'user',content:JSON.stringify({所问之事:input.question,用户自述背景:cleanContext(input.context),六爻自下而上:input.values,本卦:original,变卦:changed,动爻:input.values.map((v,i)=>v===6||v===9?i+1:null).filter(Boolean)})},
    ...messages
  ];
}

module.exports={buildMessages,cleanContext};
