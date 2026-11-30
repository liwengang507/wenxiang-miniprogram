const D=require('./yijing');
module.exports=function(canvas,size,s,angles,options={}){
const ctx=canvas.getContext('2d'),TAU=Math.PI*2,slots=[6,7,7,8,7,8,8,9];
const triKeys=['111','110','101','100','011','010','001','000'];
const hexOrder=Object.entries(D.hexagrams).sort((a,b)=>a[1].num-b[1].num);
const theme={paper:'#152132',ink:'#e1c9a2',muted:'#8296af',line:'#4b5b70',bronze:'#a68c67',bright:'#e2c69a',red:'#d78f78',deep:'#233348',ring:'#26374c','ring-alt':'#1e2c40'};
const design={marks:true};let geo=[];
const values=()=>s.indices.slice(0,6).map(i=>slots[i]);const bits=v=>v.map(n=>n%2).join('');const current=()=>D.hexagrams[bits(values())];
  function ringGeometry(){let r=59;geo=[];for(let i=0;i<8;i++){const w=i<6?21:i===6?29:31;geo.push({inner:r+1,outer:r+w-1,mid:r+w/2});r+=w;}return geo;}
  function strokeCircle(x,y,r,color,width=1){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  function textAt(txt,x,y,size,color,serif=false){ctx.fillStyle=color;ctx.font=`${size}px ${serif?'SimSun,serif':'"Microsoft YaHei",sans-serif'}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,x,y);}
  function markLine(c,x,y,w,yin,color,h=3){c.fillStyle=color;if(yin){c.fillRect(x-w/2,y-h/2,w*.39,h);c.fillRect(x+w*.11,y-h/2,w*.39,h);}else c.fillRect(x-w/2,y-h/2,w,h);}
  function draw(){
    const rect={width:size};const px=canvas.width;ctx.setTransform(px/520,0,0,px/520,0,0);ctx.clearRect(0,0,520,520);ringGeometry();
    const font=12*520/rect.width, vs=values(), hex=current();
    ctx.save();ctx.translate(260,260);
    if(options.baseImage){ctx.save();ctx.beginPath();ctx.arc(0,0,255,0,TAU);ctx.clip();ctx.drawImage(options.baseImage,-260,-260,520,520);ctx.restore();}
    if(!options.baseImage){
    ctx.shadowColor='rgba(29,58,49,.22)';ctx.shadowBlur=18;ctx.shadowOffsetY=8;
    const body=ctx.createRadialGradient(-65,-95,20,0,0,248);
    body.addColorStop(0,'#31445c');body.addColorStop(.7,'#233247');body.addColorStop(1,'#182537');
    ctx.fillStyle=body;ctx.beginPath();ctx.arc(0,0,245,0,TAU);ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    [239,242,245,250,254].forEach((r,i)=>strokeCircle(0,0,r,i%2?'#bca47d':'#45546a',i===2?2:.6));
    // Fine engraved cloud curls around the rim.
    for(let j=0;j<16;j++){ctx.save();ctx.rotate(j*TAU/16);ctx.strokeStyle='rgba(122,105,68,.45)';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(-14,-238);ctx.bezierCurveTo(-7,-246,5,-226,14,-238);ctx.stroke();ctx.restore();}
    strokeCircle(0,0,248,theme.bronze,1.4);strokeCircle(0,0,252,theme.line,.6);
    for(let j=0;j<96;j++){const a=j*TAU/96;ctx.beginPath();ctx.moveTo(Math.sin(a)*246,Math.cos(a)*246);ctx.lineTo(Math.sin(a)*(j%4===0?252:249),Math.cos(a)*(j%4===0?252:249));ctx.strokeStyle=theme.bronze;ctx.lineWidth=j%4===0?1.5:.6;ctx.stroke();}
    }
    geo.forEach((g,i)=>{
      if(!options.baseImage){
      ctx.save();
      ctx.beginPath();ctx.arc(0,0,g.outer,0,TAU);ctx.arc(0,0,g.inner,TAU,0,true);
      const wash=ctx.createLinearGradient(-g.outer,-g.outer,g.outer,g.outer);
      wash.addColorStop(0,i===s.selected?'#514c43':'#283b52');wash.addColorStop(.5,i===s.selected?'#3b495b':i%2?'#202f43':'#2b3c50');wash.addColorStop(1,i===s.selected?'#596274':'#1a293b');
      ctx.fillStyle=wash;ctx.fill();ctx.clip();
      // Layered ink mountain ridges rotate with their individual ring.
      ctx.rotate(angles[i]);
      for(let layer=0;layer<2;layer++){
        ctx.beginPath();
        for(let k=0;k<=120;k++){
          const a=k/120*TAU,r=g.mid+(Math.sin(a*(7+i)+i)*.5+Math.sin(a*(13+i)+layer)*.25)*(g.outer-g.inner)*.7-layer*4;
          const x=Math.cos(a)*r,y=Math.sin(a)*r;k?ctx.lineTo(x,y):ctx.moveTo(x,y);
        }
        ctx.strokeStyle=layer?'rgba(190,168,128,.10)':'rgba(190,168,128,.19)';ctx.lineWidth=layer?3:1;ctx.stroke();
      }
      ctx.restore();strokeCircle(0,0,g.outer,theme.line,.6);strokeCircle(0,0,g.inner,'rgba(185,166,132,.22)',1);
      }
      if(options.backgroundOnly)return;
      if(i===s.selected){strokeCircle(0,0,g.inner,theme.bronze,1.2);strokeCircle(0,0,g.outer,theme.bright,1.4);ctx.beginPath();ctx.arc(0,0,g.mid,-Math.PI/2-.29,-Math.PI/2+.29);ctx.lineWidth=g.outer-g.inner-2;ctx.strokeStyle=theme.bright;ctx.globalAlpha=.23;ctx.stroke();ctx.globalAlpha=1;}
      const n=i===7?64:8, step=TAU/n;
      for(let j=0;j<n;j++){
        const a=j*step+angles[i]-Math.PI/2, x=Math.cos(a)*g.mid,y=Math.sin(a)*g.mid;
        if(i<6){
          ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI/2);const v=slots[j];const color=v===6||v===9?theme.red:theme.bronze;markLine(ctx,0,0,i===s.selected?19:14,v%2===0,color,i===s.selected?3.5:2.5);
          if((v===6||v===9)&&i===s.selected){ctx.strokeStyle=color;ctx.lineWidth=1.4;if(v===9){ctx.beginPath();ctx.arc(0,8,2,0,TAU);ctx.stroke();}else{ctx.beginPath();ctx.moveTo(-2,6);ctx.lineTo(2,10);ctx.moveTo(2,6);ctx.lineTo(-2,10);ctx.stroke();}}ctx.restore();
        }else if(i===6){const tri=D.trigrams[triKeys[j]];const inUse=triKeys[j]===bits(vs).slice(0,3)||triKeys[j]===bits(vs).slice(3);
          ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI/2);ctx.fillStyle=inUse?'#4e463b':'#233449';ctx.fillRect(-27,-11,54,22);ctx.strokeStyle=theme.bronze;ctx.lineWidth=.6;ctx.strokeRect(-27,-11,54,22);
          for(let b=0;b<3;b++)markLine(ctx,-11,6-b*6,17,triKeys[j][b]==='0',inUse?theme.red:theme.ink,2.4);
          textAt(tri.name,13,0,14,inUse?theme.red:theme.ink,true);ctx.restore();}

        else{
          ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI/2);ctx.strokeStyle=hex.num===j+1?theme.red:theme.bronze;ctx.lineWidth=hex.num===j+1?3:1;ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(0,j%8===0?-2:-7);ctx.stroke();
          if(j%4===0)textAt(String(j+1),0,-2,7,theme.bronze);
          const distance=Math.min(Math.abs(j-s.indices[7]),64-Math.abs(j-s.indices[7]));if((j%8===0&&distance>3)||j===s.indices[7])textAt(hexOrder[j][1].name,0,9,11,j===s.indices[7]?theme.ink:theme.muted,true);ctx.restore();
        }
      }
      if(i<6){const labelAngle=Math.PI*.92;const lx=Math.cos(labelAngle)*g.mid,ly=Math.sin(labelAngle)*g.mid;ctx.fillStyle='#172638';ctx.fillRect(lx-7,ly-7,14,14);textAt(['初','二','三','四','五','上'][i],lx,ly,10,theme.ink,true);}
      if(i<6&&s.locks[i]){const a=Math.PI*.78,x=Math.cos(a)*g.mid,y=Math.sin(a)*g.mid;ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.fillStyle=theme.red;ctx.fillRect(-3,-3,6,6);ctx.restore();}
      if(s.pulseRing===i&&s.pulse>0){strokeCircle(0,0,g.mid+(1-s.pulse)*12,`rgba(161,78,60,${s.pulse*.65})`,1.8);}
    });
    if(options.backgroundOnly){ctx.restore();return;}
    ctx.save();ctx.rotate(-Math.PI/2);ctx.strokeStyle=theme.bronze;ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(58,0);ctx.lineTo(244,0);ctx.stroke();ctx.fillStyle=theme.red;ctx.beginPath();ctx.moveTo(245,-5);ctx.lineTo(237,0);ctx.lineTo(245,5);ctx.closePath();ctx.fill();ctx.restore();
    const jade=options.baseImage?'#233449':ctx.createRadialGradient(-14,-19,0,0,0,55);if(!options.baseImage){jade.addColorStop(0,'#35475e');jade.addColorStop(.7,'#23354a');jade.addColorStop(1,'#172537');}
    ctx.fillStyle=jade;ctx.beginPath();ctx.arc(0,0,54,0,TAU);ctx.fill();strokeCircle(0,0,55,theme.bronze,1.5);strokeCircle(0,0,51,'#b59c76',1);strokeCircle(0,0,48,theme.line,.7);
    vs.forEach((v,i)=>{const y=15-i*7;markLine(ctx,0,y,33,v%2===0,(i===s.selected||v===6||v===9)?theme.red:theme.ink,3.5);if(v===6||v===9){ctx.fillStyle=theme.red;ctx.beginPath();ctx.arc(23,y,1.7,0,TAU);ctx.fill();}});
    textAt(hex.name,0,34,Math.max(font*1.25,20),theme.ink,true);
    if(design.marks){[[0,'子'],[Math.PI/2,'卯'],[Math.PI,'午'],[Math.PI*1.5,'酉']].forEach(([a,t])=>{const x=Math.sin(a)*246,y=-Math.cos(a)*246;ctx.fillStyle=theme.paper;ctx.fillRect(x-10,y-10,20,20);textAt(t,x,y,font*.95,theme.bronze,true);});}
    ctx.restore();
  }

draw();return geo;
};
