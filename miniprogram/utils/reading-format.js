// 只按模型明确给出的段落标题分区，不把普通末段猜成结论。
exports.parse=text=>{
  const source=String(text||'');
  const result={body:'',advice:'',closing:'',do:'',avoid:''};
  const pattern=/【(卦象析意|宜忌指引|一语断意)】/g;
  const matches=[];let match;
  while((match=pattern.exec(source))!==null)matches.push(match);
  if(!matches.length)return {body:source,advice:'',closing:'',do:'',avoid:''};
  const fields={'卦象析意':'body','宜忌指引':'advice','一语断意':'closing'};
  result.body=source.slice(0,matches[0].index).trim();
  matches.forEach((m,i)=>{const value=source.slice(m.index+m[0].length,i+1<matches.length?matches[i+1].index:source.length).trim();const key=fields[m[1]];result[key]=[result[key],value].filter(Boolean).join('\n\n');});
  const advice=result.advice;
  const tags=/【(宜|忌)】|(?:^|[\n。；，])\s*(宜|忌)[：:]?/g;
  const pieces=[];let tag;
  while((tag=tags.exec(advice))!==null)pieces.push(tag);
  if(pieces.length){
    result.advice=advice.slice(0,pieces[0].index).trim();
    pieces.forEach((m,i)=>{const key=(m[1]||m[2])==='宜'?'do':'avoid';const value=advice.slice(m.index+m[0].length,i+1<pieces.length?pieces[i+1].index:advice.length).trim();result[key]=[result[key],value].filter(Boolean).join('\n');});
  }
  return result;
};
