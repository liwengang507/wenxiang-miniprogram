const assert=require('assert/strict');
const D=require('../miniprogram/utils/yijing');
const server=require('../cloudfunctions/conversation/yijing');
const {buildMessages}=require('../cloudfunctions/conversation/messages');
assert.deepEqual(D,server);
// Hatcher, Yijing Word By Word, p.6: binary diagram index -> King Wen chapter.
// https://www.hermetica.info/Yijing1%2B2.pdf (PDF page 7)
const expected=[2,23,8,20,16,35,45,12,15,52,39,53,62,56,31,33,7,4,29,59,40,64,47,6,46,18,48,57,32,50,28,44,24,27,3,42,51,21,17,25,36,22,63,37,55,30,49,13,19,41,60,61,54,38,58,10,11,26,5,9,34,14,43,1];
assert.equal(Object.keys(D.trigrams).length,8);assert.equal(Object.keys(D.hexagrams).length,64);
expected.forEach((num,n)=>{const key=n.toString(2).padStart(6,'0');assert.equal(D.hexagrams[key].num,num,key);assert.equal(D.hexagrams[key].lines.length,6);assert(D.trigrams[key.slice(0,3)]);assert(D.trigrams[key.slice(3)]);assert.equal(D.hexagrams[key].lower,D.trigrams[key.slice(0,3)].name);assert.equal(D.hexagrams[key].upper,D.trigrams[key.slice(3)].name);D.hexagrams[key].lines.forEach((line,i)=>assert(line.split('：')[0].includes(key[i]==='1'?'九':'六'),key+' line '+i));});
const seen=new Set();
for(let n=0;n<4096;n++){
 let v=n;const values=Array.from({length:6},()=>{const line=6+v%4;v=Math.floor(v/4);return line;});
 const input=JSON.parse(buildMessages({question:'核对排卦',values})[1].content);
 const base=values.map(v=>v%2).join(''),changed=values.map(v=>(v===6?7:v===9?8:v)%2).join('');
 assert.equal(input.本卦.num,expected[parseInt(base,2)]);assert.equal(input.变卦.num,expected[parseInt(changed,2)]);
 assert.deepEqual(input.动爻,values.flatMap((v,i)=>v===6||v===9?[i+1]:[]));seen.add(base);
}
assert.equal(seen.size,64);
console.log('PASS 八卦8/8、卦序64/64与参考表逐项一致；4096种六爻组合本卦/变卦/动爻映射；前后端数据一致。');
