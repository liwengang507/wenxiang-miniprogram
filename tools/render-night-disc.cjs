const fs=require('fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const page=await browser.newPage();
  const data=fs.readFileSync('miniprogram/utils/yijing.js','utf8');
  const disc=fs.readFileSync('miniprogram/utils/disc.js','utf8');
  await page.setContent('<canvas id="disc" width="780" height="780"></canvas>');
  await page.evaluate(({data,disc})=>{
   window.D=Function('module',data+';return module.exports')({exports:{}});
   window.draw=Function('require','module',disc+';return module.exports')(()=>window.D,{exports:{}});
  },{data,disc});
  for(const base of [true,false]){
   const url=await page.evaluate(base=>{
    const canvas=document.querySelector('canvas');
    window.draw(canvas,390,{indices:[0,1,2,3,4,5,6,7],selected:2,locks:[true,true,false,false,false,false],pulse:0},Array(8).fill(0),{backgroundOnly:base});
    const ctx=canvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#101725';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='source-over';
    return canvas.toDataURL('image/jpeg',.88);
   },base);
   fs.writeFileSync(base?'miniprogram/assets/disc-base.jpg':'tests/night-disc.jpg',Buffer.from(url.split(',')[1],'base64'));
  }
  console.log('Rendered night instrument background and full wheel preview.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
