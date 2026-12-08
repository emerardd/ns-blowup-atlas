import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import katex from 'katex';
import '@fontsource-variable/manrope';
import '@fontsource-variable/noto-sans-sc';
import '@fontsource-variable/noto-serif-sc';
import '@fontsource-variable/newsreader';
import './style.css';
import { t, initLanguage } from './i18n.js';
import { scales, pulseAt, balanceAt } from './physics.js';
import { insight, number } from './insights.js';

const $ = (s) => document.querySelector(s);
const chapters = [
 {name:'流动的几何',title:'一场流动，<br>无数种可能。',desc:'沿着一缕流线进入涡旋。流体向内旋转，再沿轴向舒展。拖动模型，寻找属于你的观察角度。',formula:String.raw`\nabla\!\cdot u=0\qquad u=u_r e_r+u_\theta e_\theta+u_z e_z`,note:'几何与粒子均为艺术化示意。调节变量，观察旋转与伸展的关系。',params:[['twist','旋转与缠绕','ω',0.3,1.8,1,'舒缓','紧密'],['stretch','轴向伸展','s',0.65,1.6,1,'扁平','修长']]},
 {name:'向心与伸展',title:'向内汇聚，<br>向外舒展。',desc:'向心运动让旋转更加紧密；沿轴向的流出为它腾出空间。不可压缩的流体，始终在寻找出口。',formula:String.raw`\frac{1}{r}\frac{\partial(ru_r)}{\partial r}+\frac{\partial u_z}{\partial z}=0`,note:'收缩的涡核是空间区域，流体穿过它；并非同一团流体的体积被压缩。',params:[['inflow','向心程度','c',0,1,0,'展开','汇聚'],['stretch','轴向伸展','s',0.65,1.6,1,'扁平','修长']]},
 {name:'涡核集中',title:'更细的核心，<br>更快的流动。',desc:'越接近奇异时刻，强烈流动占据的空间越小。半径比轴向尺度收缩得更快，涡核变成一根细长的柱。',formula:String.raw`\ell_r\asymp\tau^{1/2},\quad \ell_z\asymp\tau^{1/2-h}`,note:'尺寸按标度变化；h 的取值只用于比较。橙色示踪点与尾迹表示运动方向，虚线保留起始轮廓。',params:[['exponent','剩余时间（对数）','τ',0,4,0,'τ = 1','τ = 0.0001'],['h','尺度差异','h',0.001,0.009,0.006,'微弱','更明显']]},
 {name:'振荡脉冲',title:'微小的波动，<br>搬运动量。',desc:'拖动一个脉冲的生命周期：环带从平静到增强，再逐渐消退。波纹越变越密，平均通量随幅值的平方变化。',formula:String.raw`\langle w_r\rangle=0,\qquad\langle w_r w_\theta\rangle\ne0`,note:'波包与通量是简化教学模型。提高阻尼，观察脉冲的后半程更快衰减。',params:[['pulseTime','脉冲生命周期','v',0,1,0,'出现','消退'],['viscosity','黏性阻尼','ν',0.1,1.5,0.55,'较弱','较强']]},
 {name:'速度与能量',title:'速度趋于无穷，<br>能量仍有边界。',desc:'将剩余时间 τ 向右拖到接近零：橙色示踪点加速，涡核缩小。右侧曲线同时显示速度上升、体积与涡核能量下降。',formula:String.raw`E_{\rm core}\asymp U^2V\asymp\tau^{1/2-3h}`,note:'拖动 τ：橙色示踪点加速，涡核收缩。播放过快时自动慢放并标明倍率。U²V 是涡核主导标度，并非总能量。',params:[['exponent','剩余时间（对数）','τ',0,4,0,'τ = 1','τ = 0.0001'],['h','尺度差异','h',0.001,0.009,0.006,'微弱','更明显']]},
 {name:'抵消与极限',title:'在无限之前，<br>看见平衡。',desc:'惯性、黏性与压力的贡献可以各自变大。构造的关键，是让它们精细抵消，留下光滑的外力。',formula:String.raw`f=\partial_tu+(u\cdot\nabla)u-\nu\Delta u+\nabla p`,note:'贡献条是有符号标量类比，长度共用尺度；不是实际 PDE 分量。有限次抵消不证明光滑性。',params:[['correction','修正完成度','k',0,1,0.8,'初始残差','逐层平衡'],['strength','各项贡献尺度','L',1,10,3,'较小','较大']]}
];
const values=chapters.map(c=>Object.fromEntries(c.params.map(p=>[p[0],p[5]])));
let chapter=0, progress=0, narrative='intro', paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
const reduced=paused;
let follow=false, playing=false, playbackClock=0;
const instruments=document.createElement('section');instruments.id='instruments';instruments.setAttribute('aria-label','当前现象的同步测量');$('.exhibit').append(instruments);
// The measurements start folded away so the sculpture keeps the whole scene box.
// Opening them unfolds a sheet over the scene instead of taking a bite out of it.
const dock=document.createElement('div');dock.className='instrument-dock';$('.exhibit').append(dock);
const panelToggle=document.createElement('button');panelToggle.id='panel-toggle';panelToggle.type='button';panelToggle.setAttribute('aria-controls','instruments');
dock.append(instruments,panelToggle);let panelOpen=false;
function panelUI(){panelToggle.setAttribute('aria-expanded',String(panelOpen));panelToggle.innerHTML='<svg viewBox="0 0 22 12" aria-hidden="true"><polyline points="1,10 6,5.5 11,8 16,2 21,4.5"/></svg>'+(panelOpen?'收起测量图表':'展开测量图表')}
function setPanel(open){if(panelOpen===open)return;panelOpen=open;panelToggle.classList.add('hinted');panelUI();updateLabels()}
panelToggle.onclick=()=>setPanel(!panelOpen);panelUI();
addEventListener('keydown',e=>{if(e.key==='Escape'&&panelOpen&&!$('#about').open)setPanel(false)});
// On a phone the sheet covers the sliders, so a tap anywhere else folds it back;
// on a desktop the sliders stay clear of the panel and it is left alone.
addEventListener('pointerdown',e=>{if(panelOpen&&!dock.contains(e.target)&&matchMedia('(max-width:800px)').matches)setPanel(false)},true);
const experiment=document.createElement('div');experiment.className='experiment';experiment.innerHTML='<button id=play-experiment>播放本幕演变</button><button id=follow-view aria-pressed=false>跟随涡核放大</button><span id=motion-scale></span>';$('.exhibit').append(experiment);
$('#follow-view').onclick=()=>{follow=!follow;$('#follow-view').setAttribute('aria-pressed',String(follow));$('#follow-view').textContent=follow?'返回固定视野':'跟随涡核放大';updateLabels()};
$('#play-experiment').onclick=()=>{playing=!playing;if(playing){paused=false;pauseUI();const key=chapter===3?'pulseTime':chapter===5?'correction':'exponent';if(values[chapter][key]>=(key==='exponent'?3.99:.99))setValue(key,0)}$('#play-experiment').textContent=playing?'暂停本幕演变':'播放本幕演变'};
function setValue(key,value){values[chapter][key]=value;const el=$('#param-'+key);if(el){el.value=value;el.closest('.control').querySelector('output').textContent=format(key,value);fill(el)}updateLabels()}
const terms=[
 [String.raw`\partial_t u`,'固定一个位置，观察这里的流速如何随时间变化。这是局部加速度。'],
 [String.raw`(u\cdot\nabla)u`,'流体会把自身带到速度不同的位置，从而产生加速度。这一项依赖速度本身，是方程非线性的来源。'],
 [String.raw`-\nu\Delta u`,'黏性扩散倾向于抚平相邻流层之间的速度差。这里把它写在方程左侧；移到右侧就是正的扩散项。'],
 [String.raw`\nabla p`,'压力在空间上的差异会推动流体。压力梯度移到方程右侧后，力指向压力降低的方向。'],
 ['f','外力可以驱动流体。本文构造要求外力光滑，而不是直接施加无穷大的外力。']
];
let selectedTerm=0;
function selectTerm(i){
 selectedTerm=i;
 const pieces=[String.raw`\partial_tu`,String.raw`(u\cdot\nabla)u`,String.raw`\nu\Delta u`,String.raw`\nabla p`,'f'];
 const formula=pieces.map((p,j)=>j===i?String.raw`\underbrace{\color{#258b97}{${p}}}_{\text{${t(['时间变化','输运','黏性','压力','外力'][j])}}}`:p);
 katex.render(`${formula[0]}+${formula[1]}-${formula[2]}+${formula[3]}=${formula[4]}`,$('#intro-formula'),{displayMode:true});
 katex.render(terms[i][0],$('#term-symbol'));$('#term-description').textContent=terms[i][1];
 document.querySelectorAll('[data-term]').forEach((b,j)=>{b.classList.toggle('selected',i===j);b.setAttribute('aria-pressed',String(i===j))});
}
for(const b of document.querySelectorAll('[data-term]'))b.onclick=()=>selectTerm(+b.dataset.term);
selectTerm(0);katex.render(String.raw`\nabla\cdot u=0`,$('#incompressible-formula'));
katex.render(String.raw`E_{\mathrm{core}}\asymp U^2V`, $('#summary-energy'));
katex.render(String.raw`\langle w_r w_\theta\rangle\ne0`, $('#summary-flux'));
katex.render(String.raw`\mathcal R(u,p)=f`, $('#summary-residual'));
const nav=$('#chapter-nav');
const introNav=document.createElement('button');introNav.textContent='公式导入';introNav.onclick=()=>scrollToPosition(0);nav.append(introNav);
chapters.forEach((c,i)=>{const b=document.createElement('button');b.textContent=c.name;b.onclick=()=>go(i/5);nav.append(b)});
function fill(input){input.style.setProperty('--fill',`${100*(+input.value-+input.min)/(+input.max-+input.min)}%`)}
function format(key,n){return key==='exponent'?number(10**-n):key==='h'?n.toFixed(3):n.toFixed(2)}
function setChapter(i){
 chapter=i;playing=false;$('#play-experiment').textContent='播放本幕演变';document.body.dataset.chapter=String(i);const c=chapters[i];$('#chapter-number').textContent=`0${i+1} / 06`;$('#chapter-kicker').textContent=c.name;$('#title').innerHTML=c.title;$('#description').textContent=c.desc;katex.render(c.formula,$('#equation'),{displayMode:true,throwOnError:false});$('#note').textContent=c.note;$('#footer-chapter').textContent=c.name;$('#figure').textContent=`Fig. 0${i+1}`;$('#scene-caption').textContent=i===4?'归一化涡核标度':'三维流动示意';
 [...nav.children].forEach((b,j)=>{b.classList.toggle('active',i===j-1);b.setAttribute('aria-current',i===j-1?'step':'false')});
 $('#controls').replaceChildren();c.params.forEach(([key,label,symbol,min,max,def,low,high])=>{const row=document.createElement('div');row.className='control';row.innerHTML=`<div class="control-title"><label for="param-${key}"><span class="symbol">${symbol}</span>${label}</label><output class="value" for="param-${key}">${format(key,values[i][key])}</output></div><input id="param-${key}" type="range" min="${min}" max="${max}" step="${key==='h'?0.0001:0.001}" value="${values[i][key]}"/><div class="range-labels"><span>${low}</span><span>${high}</span></div>`;const input=row.querySelector('input');input.oninput=()=>{playing=false;$('#play-experiment').textContent='播放本幕演变';values[i][key]=+input.value;row.querySelector('output').textContent=format(key,+input.value);fill(input);updateLabels()};fill(input);$('#controls').append(row)});
 $('#next').innerHTML=i===5?'回顾核心结论 <span>↓</span>':'继续探索 <span>↓</span>';updateLabels();
}
function updateLabels(){
 const v=values[chapter];const analytic=chapter>=2;dock.hidden=!analytic;instruments.hidden=!panelOpen;experiment.hidden=!analytic;$('#follow-view').hidden=!(chapter===2||chapter===4);if(analytic&&panelOpen)instruments.innerHTML=insight(chapter,v,follow);
 if(chapter===2||chapter===4){const p=scales(v.exponent,v.h);$('#label-top').innerHTML=`轴长 ℓz<small>${number(p.length)} × 初始</small>`;$('#label-side').innerHTML=`半径 ℓr<small>${number(p.radius)} × 初始</small>`}
 else{$('#label-top').innerHTML=chapter===3?'波包成长 → 衰减<small>growth → decay</small>':'轴向流出<small>axial outflow</small>';$('#label-side').innerHTML=chapter===3?'两族振荡环带<small>quadratic momentum flux</small>':chapter===5?'红色扰动 = 残差示意<small>residual correction</small>':'径向流入<small>radial inflow</small>'}
}
function scrollToPosition(top){window.scrollTo({top,behavior:reduced?'instant':'smooth'})}
function bounds(){const start=$('#introduction').offsetHeight;return {start,duration:$('.scroll-track').offsetHeight-innerHeight,end:$('#conclusion').offsetTop}}
function go(p){const b=bounds();scrollToPosition(b.start+p*b.duration)}
function toSummary(){scrollToPosition(bounds().end)}
const summaryNav=document.createElement('button');summaryNav.textContent='总结';summaryNav.onclick=toSummary;nav.append(summaryNav);
function onScroll(){
 const b=bounds(),y=scrollY;progress=Math.min(1,Math.max(0,(y-b.start)/b.duration));
 const nextNarrative=y<b.start-innerHeight*.12?'intro':y>=b.end-innerHeight*.2?'outro':'exhibit';
 if(nextNarrative!==narrative){narrative=nextNarrative;playing=false;$('#play-experiment').textContent='播放本幕演变'}
 document.body.dataset.narrative=narrative;$('.exhibit').inert=narrative!=='exhibit';
 const entrance=Math.min(1,Math.max(0,(y-b.start+innerHeight*.3)/(innerHeight*.3)));
 const exit=Math.min(1,Math.max(0,(b.end-y)/(innerHeight*.6)));
 $('.exhibit').style.opacity=entrance*exit;
 const idx=Math.min(5,Math.floor(progress*5+.22));if(idx!==chapter)setChapter(idx);
 const total=Math.min(1,Math.max(0,y/(document.documentElement.scrollHeight-innerHeight)));
 $('#timeline').value=total*1000;fill($('#timeline'));$('#progress-number').textContent=`${Math.round(total*100)}%`;
 $('#footer-chapter').textContent=narrative==='intro'?'序章 · 理解方程':narrative==='outro'?'终章 · 回顾与总结':chapters[chapter].name;
 [...nav.children].forEach((button,j)=>{const active=narrative==='intro'?j===0:narrative==='outro'?j===7:j===chapter+1;button.classList.toggle('active',active);button.setAttribute('aria-current',active?'step':'false')});
}
window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',onScroll);
$('#timeline').oninput=e=>{window.scrollTo({top:+e.target.value/1000*(document.documentElement.scrollHeight-innerHeight),behavior:'instant'});onScroll()};
$('#next').onclick=()=>chapter===5?toSummary():go((chapter+1)/5);
$('.brand').onclick=e=>{e.preventDefault();scrollToPosition(0)};
$('#enter-exhibit').onclick=()=>go(0);$('#replay-exhibit').onclick=()=>go(0);$('#back-intro').onclick=()=>scrollToPosition(0);
$('#about-open').onclick=()=>$('#about').showModal();$('#about-close').onclick=()=>$('#about').close();$('#about').onclick=e=>{if(e.target===$('#about')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}};
$('#reset-params').onclick=()=>{values[chapter]=Object.fromEntries(chapters[chapter].params.map(p=>[p[0],p[5]]));setChapter(chapter)};
function pauseUI(){$('#pause').textContent=paused?'▷':'Ⅱ';$('#pause').setAttribute('aria-label',paused?'播放粒子运动':'暂停粒子运动');$('#pause').title=paused?'播放粒子运动':'暂停粒子运动'}$('#pause').onclick=()=>{paused=!paused;if(paused){playing=false;$('#play-experiment').textContent='播放本幕演变'}pauseUI()};pauseUI();setChapter(0);onScroll();

try{initScene()}catch(error){console.error(error);$('#fallback').hidden=false;$('#canvas').style.display='none'}
function initScene(){
 const canvas=$('#canvas'),host=$('#scene');const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setClearColor(0xf5f7f8,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
 const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(32,1,.1,100);camera.position.set(7.5,4.4,11.5);const orbit=new OrbitControls(camera,canvas);orbit.enableDamping=true;orbit.enableZoom=false;orbit.enablePan=false;orbit.minPolarAngle=.35;orbit.maxPolarAngle=Math.PI-.35;orbit.rotateSpeed=.6;orbit.target.set(0,0,0);orbit.update();orbit.saveState();canvas.style.touchAction='pan-y';$('#reset-camera').onclick=()=>orbit.reset();
 const env=new RoomEnvironment();const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(env,.04).texture;env.dispose();pmrem.dispose();scene.add(new THREE.HemisphereLight(0xe7f7ff,0xc4c6b5,.85));const light=new THREE.DirectionalLight(0xffffff,2.2);light.position.set(-3,7,5);scene.add(light);
 const group=new THREE.Group();scene.add(group);group.rotation.z=-.045;
 const uniforms={twist:{value:1},stretch:{value:1},inflow:{value:0},approach:{value:0},pulse:{value:0},viscosity:{value:.55},correction:{value:1},phase:{value:0},radialScale:{value:1},axialScale:{value:1},waveDensity:{value:1}};
 const deform=`
 uniform float twist, stretch, inflow, approach, pulse, viscosity, correction, phase, radialScale, axialScale, waveDensity;
 vec3 deform(vec3 p){
 float y=p.y; float a=(twist-1.0)*y*1.35; float cs=cos(a),sn=sin(a);
 p.xz=mat2(cs,-sn,sn,cs)*p.xz;
 float shrink=1.0-approach*.64;float inward=1.0-inflow*.32*exp(-y*y*.22);
 float ripple=pulse*.03*sin(y*8.0*waveDensity+phase*2.0+atan(p.z,p.x)*3.0)*exp(-y*y*.32)/(0.5+viscosity);
 float err=(1.0-correction)*.08*sin(y*13.0+atan(p.z,p.x)*5.0);
 p.xz*=shrink*inward*(1.0+ripple+err);p.y*=stretch*(1.0-approach*.16);p.xz*=radialScale;p.y*=axialScale;return p;
 }`;
 function material(color){const m=new THREE.MeshStandardMaterial({color,metalness:.2,roughness:.38,envMapIntensity:.75});m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);s.vertexShader=deform+'\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed=deform(transformed);');s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
 vec3 axisN=abs(normal.y)<0.9?vec3(0.,1.,0.):vec3(1.,0.,0.);vec3 tanN=normalize(cross(normal,axisN));vec3 bitN=cross(normal,tanN);vec3 centerN=deform(position);objectNormal=normalize(cross(deform(position+tanN*.003)-centerN,deform(position+bitN*.003)-centerN));`)};return m}
 const palette=[0x42b1b6,0x6fc4c5,0x237c9f,0x3767a0,0x6988b4,0xc6985b,0xdfbb7f];const materials=palette.map(material);
 const paths=[];const lineCount=innerWidth<800?68:98;
 for(let i=0;i<lineCount;i++){
 const family=i%3;const strand=Math.floor(i/3);const sign=i%2===0?1:-1;const angle=strand*2.39996+family*.6;const pts=[];const height=2.65+(strand%7)*.11;const loops=1.1+(strand%5)*.22;
 for(let k=0;k<=150;k++){const t=k/150;let r,y,theta;if(family===0){r=2.75*Math.pow(1-t,2.1)+.28+strand%5*.075;y=sign*(.03+height*Math.pow(t,1.8));theta=angle+t*Math.PI*2*loops;}else if(family===1){r=(.57+strand%7*.11)*(1-.68*Math.pow(t,2.6));y=(t*2-1)*height;theta=angle+t*Math.PI*2*(1.9+strand%4*.28);}else{r=(.23+strand%6*.07)*(1-.6*t);y=(t*2-1)*height*.94;theta=angle+t*Math.PI*2*(1.6+strand%3*.3)}pts.push(new THREE.Vector3(Math.cos(theta)*r,y,Math.sin(theta)*r))}
 const curve=new THREE.CatmullRomCurve3(pts);paths.push(curve);const thickness=family===0?.017+(strand%4)*.003:family===1?.021+(strand%4)*.004:.014+(strand%3)*.003;
 const geometry=new THREE.TubeGeometry(curve,150,thickness,6,false);
 // Taper the strand ends into fine threads instead of blunt tube caps.
 const position=geometry.attributes.position;for(let seg=0;seg<=150;seg++){const t=seg/150;const taper=Math.min(1,Math.pow(Math.sin(Math.PI*t),.38)*1.65);const center=curve.getPointAt(t);for(let j=0;j<=6;j++){const idx=seg*7+j;position.setXYZ(idx,center.x+(position.getX(idx)-center.x)*taper,center.y+(position.getY(idx)-center.y)*taper,center.z+(position.getZ(idx)-center.z)*taper)}}geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,materials[family===0?strand%3:family===1?2+strand%3:5+strand%2]);group.add(mesh);
 }
 const ringGroup=new THREE.Group();group.add(ringGroup);
 const ringMats=[0xae7abd,0x369fa7].map(color=>new THREE.MeshStandardMaterial({color,transparent:true,opacity:0,metalness:.15,roughness:.4,depthWrite:false}));
 for(let i=0;i<12;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.3,.035,8,110),ringMats[i%2]);ring.rotation.x=Math.PI/2;ring.position.y=(i-5.5)*.18;ringGroup.add(ring)}
 // Bright directional beads with trailing history. The trajectory phase is integrated,
 // so changing a slider changes speed without teleporting along the curve.
 const heads=24,tailCount=15,particleCount=heads*tailCount;
 const positions=new Float32Array(particleCount*3),alphas=new Float32Array(particleCount);
 for(let i=0;i<particleCount;i++)alphas[i]=1-(i%tailCount)/tailCount;
 const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(positions,3));pg.setAttribute('trailAlpha',new THREE.BufferAttribute(alphas,1));
 const particleMat=new THREE.ShaderMaterial({uniforms:{...uniforms,pixelRatio:{value:renderer.getPixelRatio()}},vertexShader:deform+`uniform float pixelRatio;attribute float trailAlpha;varying float a;void main(){a=trailAlpha;vec4 mv=modelViewMatrix*vec4(deform(position),1.);gl_Position=projectionMatrix*mv;gl_PointSize=(1.5+3.5*a)*pixelRatio;}`,fragmentShader:`varying float a;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(.85,.38,.07,(1.0-smoothstep(.22,.5,r))*a);}`,transparent:true,depthWrite:false,depthTest:false});group.add(new THREE.Points(pg,particleMat));
 const ghost=new THREE.Group();scene.add(ghost);const ghostMat=new THREE.LineDashedMaterial({color:0x8aa6b0,transparent:true,opacity:.32,dashSize:.09,gapSize:.07});
 for(let j=0;j<4;j++){const points=[];for(let k=0;k<=100;k++){const a=k/100*Math.PI*2;points.push(j<2?new THREE.Vector3(Math.cos(a)*1.45,(j===0?-1:1)*2.7,Math.sin(a)*1.45):new THREE.Vector3(Math.cos(a)*1.45*(j===2?1:0),Math.sin(a)*3.2,Math.cos(a)*1.45*(j===3?1:0)))}const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),ghostMat);line.computeLineDistances();ghost.add(line)}
 const residualMat=new THREE.MeshStandardMaterial({color:0xc2675d,transparent:true,opacity:.65,roughness:.5});const residual=new THREE.Group();group.add(residual);for(let i=0;i<8;i++){const bead=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),residualMat);residual.add(bead)}
 // Quiet axis and floor reference keep the sculpture legible in space.
 const axisGeo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,-3.8,0),new THREE.Vector3(0,3.9,0)]);const axis=new THREE.Line(axisGeo,new THREE.LineBasicMaterial({color:0xb5c9cd,transparent:true,opacity:.38}));group.add(axis);
 const floor=new THREE.Mesh(new THREE.RingGeometry(.7,3.2,90),new THREE.MeshBasicMaterial({color:0xb6c9cf,transparent:true,opacity:.10,side:THREE.DoubleSide,depthWrite:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-3.7;scene.add(floor);
 // One framing for every act. The scene box no longer changes with the act - the
 // measurements unfold over it - so the camera fits the sculpture's bounding box
 // into whatever box the breakpoint gives, as large as it goes without clipping.
 const modelHalfWidth=3.45, modelHalfHeight=4.05;
 function resize(){const w=host.clientWidth,h=host.clientHeight,aspect=w/h;renderer.setSize(w,h,false);camera.aspect=aspect;
  const halfHeight=Math.max(modelHalfHeight,modelHalfWidth/aspect);
  camera.fov=2*THREE.MathUtils.radToDeg(Math.atan(halfHeight/camera.position.distanceTo(orbit.target)));camera.updateProjectionMatrix()}
 new ResizeObserver(resize).observe(host);resize();
 const clock=new THREE.Clock();let time=0,lastFrame=0,motionPhase=0,phaseRate=.035,slowdown=1,lastPanel=0;
 function frame(now){requestAnimationFrame(frame);if(document.hidden)return;const dt=Math.min(clock.getDelta(),.05);if(!paused&&narrative==='exhibit')time+=dt;
 if(playing&&!paused){playbackClock+=dt;if(playbackClock>.045){const key=chapter===3?'pulseTime':chapter===5?'correction':'exponent';const max=key==='exponent'?4:1;setValue(key,Math.min(max,values[chapter][key]+playbackClock*max/12));playbackClock=0;if(values[chapter][key]>=max){playing=false;$('#play-experiment').textContent='重新播放本幕'}}}
 const v=values[chapter],scaling=chapter===2||chapter===4,p=scaling?scales(v.exponent,v.h):scales(0),wave=chapter===3?pulseAt(v.pulseTime,v.viscosity):{amplitude:0,wavelength:1};
 const zoom=scaling&&follow?1/p.radius:1;
 const target={twist:v.twist??1,stretch:v.stretch??1,inflow:v.inflow??0,approach:0,pulse:wave.amplitude*1.4,viscosity:0.5,correction:chapter===5?v.correction:1,radialScale:p.radius*zoom,axialScale:p.length*zoom,waveDensity:1+2*(v.pulseTime??0)};
 const ease=reduced?1:1-Math.exp(-dt*8);for(const key in target)uniforms[key].value=THREE.MathUtils.lerp(uniforms[key].value,target[key],ease);uniforms.phase.value=time;
 group.scale.setScalar(1/(1+Math.max(uniforms.stretch.value-1.1,0)*.8));group.rotation.y=THREE.MathUtils.lerp(group.rotation.y,progress*.5,ease);
 ghost.visible=scaling;ghost.rotation.copy(group.rotation);ghost.scale.set(follow?p.radius*zoom:1,follow?p.length*zoom:1,follow?p.radius*zoom:1);
 ringGroup.visible=chapter===3;ringMats.forEach((m,i)=>m.opacity=.04+wave.amplitude*.8);ringGroup.children.forEach((ring,i)=>{ring.scale.setScalar(1+wave.amplitude*.15*Math.sin(i*1.7+time*2));ring.position.y=(i-5.5)*(.25-.15*(v.pulseTime??0))});
 residual.visible=chapter===5;const residualScale=chapter===5?balanceAt(v.correction,v.strength).residual/.4:0;residual.children.forEach((bead,i)=>{const a=i/8*Math.PI*2;bead.position.set(Math.cos(a)*(1+residualScale*.7),Math.sin(i*2+time)*residualScale,Math.sin(a)*(1+residualScale*.7));bead.scale.setScalar(.02+residualScale*2)});
 // Distance/time scales imply phase speed U / length. Limit visible phase speed
 // and report the corresponding slow-motion factor rather than implying infinity.
 const rawRate=scaling?.035*p.speed/p.length:.035*(v.twist??1)*(1+(v.inflow??0));
 const desiredRate=Math.min(rawRate,.65);phaseRate=THREE.MathUtils.lerp(phaseRate,desiredRate,ease);slowdown=Math.max(1,rawRate/.65);if(!paused&&narrative==='exhibit')motionPhase+=dt*phaseRate;
 for(let i=0;i<particleCount;i++){const head=Math.floor(i/tailCount),tail=i%tailCount;const index=(head*3)%paths.length;const t=((head*.371+motionPhase-tail*.005* Math.min(3,1+phaseRate*3))%1+1)%1;const point=paths[index].getPointAt(t);positions[i*3]=point.x;positions[i*3+1]=point.y;positions[i*3+2]=point.z}pg.attributes.position.needsUpdate=true;
 if(now-lastPanel>100){$('#motion-scale').textContent=scaling?(slowdown>1.01?`运动慢放 ${number(slowdown)} 倍`:'运动倍率 1 ×')+' · '+(follow?`视野放大 ${number(zoom)} 倍`:'固定视野'):chapter===3?'拖动生命周期，或播放一次完整波包':chapter===5?'红色残差随修正缩小':'';lastPanel=now}
 orbit.update();renderer.render(scene,camera);lastFrame=now;
 }requestAnimationFrame(frame);
 window.__atlas={getState:()=>({chapter,narrative,progress,values:structuredClone(values),paused,playing,follow,panelOpen,phaseRate,slowdown,motionPhase,scales:scales(values[chapter].exponent??0,values[chapter].h??.006),renderScale:{radius:uniforms.radialScale.value,length:uniforms.axialScale.value},shape:{twist:uniforms.twist.value,stretch:uniforms.stretch.value,inflow:uniforms.inflow.value,pulse:uniforms.pulse.value,correction:uniforms.correction.value},frame:{pixelsPerUnit:host.clientHeight/(2*camera.position.distanceTo(orbit.target)*Math.tan(THREE.MathUtils.degToRad(camera.fov)/2))},pulse:chapter===3?pulseAt(values[3].pulseTime,values[3].viscosity):null,balance:chapter===5?balanceAt(values[5].correction,values[5].strength):null,renderCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,lastFrame}),renderer};
}

initLanguage(()=>selectTerm(selectedTerm));
