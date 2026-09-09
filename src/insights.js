import { scales, pulseAt, balanceAt } from './physics.js';

export function number(n) {
  if (n === 0) return '0';
  return n >= .01 && n < 1000 ? n.toFixed(n < 1 ? 3 : 2) : n.toExponential(1);
}
const colors = ['#bd8438', '#488bb0', '#278d83'];
function graph(lines, cursor, xLabels, limits) {
  const W=330,H=100,left=32,right=312,top=10,bottom=77;
  const y=v=>bottom-(v-limits[0])/(limits[1]-limits[0])*(bottom-top);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${xLabels[2]}">
  ${[0,.5,1].map(t=>{const yy=top+t*(bottom-top);return `<path d="M${left},${yy}H${right}" stroke="#dce5e8" stroke-dasharray="3 4"/><text x="${left-5}" y="${yy+3}" text-anchor="end">${(limits[1]-t*(limits[1]-limits[0])).toFixed(limits[1]-limits[0]<=1?1:0)}</text>`}).join('')}
  ${lines.map((line,i)=>`<path d="${line.map((v,j)=>`${j?'L':'M'}${left+j/(line.length-1)*(right-left)},${y(v)}`).join(' ')}" fill="none" stroke="${colors[i]}" stroke-width="2"/>`).join('')}
  <path d="M${left+cursor*(right-left)},${top}V${bottom}" stroke="#718e9b"/>
  ${lines.map((line,i)=>{const idx=Math.round(cursor*(line.length-1));return `<circle cx="${left+cursor*(right-left)}" cy="${y(line[idx])}" r="3.5" fill="${colors[i]}" stroke="#fff"/>`}).join('')}
  <text x="${left}" y="96">${xLabels[0]}</text><text x="${right}" y="96" text-anchor="end">${xLabels[1]}</text></svg>`;
}
export function insight(chapter, v, follow) {
  if(chapter===2||chapter===4){
    const s=scales(v.exponent,v.h);
    const curves=[[],[],[]];for(let i=0;i<=80;i++){const p=scales(i/20,v.h);curves[0].push(Math.log10(p.speed));curves[1].push(Math.log10(p.volume));curves[2].push(Math.log10(p.energy))}
    return `<div class="insight-title"><span>剩余时间 τ = ${number(s.tau)}</span><span>t → 1</span></div>
    <div class="measurements"><div><small>速度 U</small><strong style="color:${colors[0]}">${number(s.speed)}<em>×</em></strong></div><div><small>体积 V</small><strong style="color:${colors[1]}">${number(s.volume)}<em>×</em></strong></div><div><small>涡核能量 E</small><strong style="color:${colors[2]}">${number(s.energy)}<em>×</em></strong></div></div>
    ${graph(curves,v.exponent/4,['τ = 1','τ = 0.0001','对数坐标：速度上升，体积与涡核能量下降'],[-6,3])}
    <div class="chart-caption">纵轴 log₁₀（归一化标度） · ${follow?'跟随放大，轮廓表示当前涡核':'虚线轮廓保留初始尺寸'}</div>`;
  }
  if(chapter===3){const p=pulseAt(v.pulseTime,v.viscosity);const line=Array.from({length:81},(_,i)=>pulseAt(i/80,v.viscosity).amplitude);
    return `<div class="insight-title"><span>一个脉冲的生命周期</span><span>${v.pulseTime<.43?'剪切放大':v.pulseTime<.6?'峰值附近':'耗散衰减'}</span></div>
    ${graph([line],v.pulseTime,['出现 v = 0','消退 v = 1','教学脉冲幅度先增长后衰减'],[0,1])}
    <div class="pulse-readout"><span>幅值 <b>${p.amplitude.toFixed(3)}</b></span><span>相对波长 <b>${p.wavelength.toFixed(2)}</b></span><span>平均通量 <b>${p.flux.toFixed(3)}</b></span></div>
    <div class="chart-caption">教学模型 wᵣ = wθ = a cos θ，〈wᵣwθ〉= a²/2</div>`;
  }
  if(chapter===5){const b=balanceAt(v.correction,v.strength);const entries=[['输运',b.transport,'#b98643'],['黏性',b.viscosity,'#6086b5'],['压力',b.pressure,'#69a4a9'],['合计残差',b.residual,'#b96e67']];
    return `<div class="insight-title"><span>有符号贡献的抵消</span><span>标量教学示例</span></div><div class="balance-bars">${entries.map(([name,n,c])=>`<div class="balance-row"><span>${name}</span><div class="signed-track"><i style="left:${n>=0?50:50+n/10*46}%;width:${Math.abs(n)/10*46}%;background:${c}"></i></div><b>${n>=0?'+':'−'}${number(Math.abs(n))}</b></div>`).join('')}</div><div class="chart-caption">修正后残差 / 初始残差 = ${(b.residual/.4).toExponential(1)}<br>固定刻度 −10 … 0 … +10；调节 L 时条长同步变化。<br>调节 k 仅改变压力与残差；数值为教学示意。</div>`;
  }
  return '';
}

