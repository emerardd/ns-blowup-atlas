import english from './en.json';

// /en/ and /zh/ state the language in the URL, so they win over the stored
// preference; the root page falls back to whatever the visitor last chose.
const routed=document.documentElement.dataset.initialLang;
let language=routed==='en'?'en':'zh';
if(!routed){try{language=localStorage.getItem('ns-atlas-language')==='en'?'en':'zh'}catch{}}
const phrases=Object.keys(english).sort((a,b)=>b.length-a.length);
const pattern=new RegExp(phrases.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');
export function t(source){return language==='en'?source.replace(pattern,s=>english[s]):source}
export function locale(){return language}

// Retain source text per node so switching languages never translates English
// backwards or recreates controls. Newly rendered chart labels use the same catalog.
const originals=new WeakMap(),attributeSources=new WeakMap();
function localizeText(node){
 if(node.parentElement?.closest('.katex,script,style,#language-switch'))return;
 const old=originals.get(node);let source=old?.source;
 if(!old||node.nodeValue!==old.rendered)source=node.nodeValue;
 const rendered=t(source);originals.set(node,{source,rendered});if(node.nodeValue!==rendered)node.nodeValue=rendered;
}
function localizeElement(el){
 if(el.closest?.('.katex,#language-switch'))return;
 const record=attributeSources.get(el)||{};
 for(const key of ['aria-label','title']){if(!el.hasAttribute(key))continue;const current=el.getAttribute(key),old=record[key];const source=old&&old.rendered===current?old.source:current;const rendered=t(source);record[key]={source,rendered};if(current!==rendered)el.setAttribute(key,rendered)}
 attributeSources.set(el,record);
}
function localize(root){
 if(root.nodeType===3){localizeText(root);return}if(root.nodeType!==1)return;
 localizeElement(root);const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=walker.nextNode())localizeText(n);
 root.querySelectorAll('[aria-label],[title]').forEach(localizeElement);
}
// Swap the trailing /en/ or /zh/ in place. Deriving the prefix from the current
// path keeps this correct under a project subpath as well as at a domain root.
function syncUrl(){
 try{const prefix=location.pathname.replace(/(?:en|zh)\/?$/,'').replace(/index\.html$/,'');
 history.replaceState(null,'',prefix+language+'/'+location.search+location.hash)}catch{}
}
export function initLanguage(onChange){
 const button=document.createElement('button');button.id='language-switch';button.type='button';document.querySelector('header').append(button);
 function apply(){document.documentElement.lang=language==='en'?'en':'zh-CN';document.title=language==='en'?'The edge of flow · NS Atlas':'流动的边界 · NS Atlas';button.innerHTML=language==='en'?'<span>中文</span> / <b>EN</b>':'<b>中文</b> / <span>EN</span>';button.setAttribute('aria-label',language==='en'?'Switch to Chinese':'切换为英语');onChange();localize(document.body)}
 button.onclick=()=>{const state=window.__atlas?.getState();const intro=document.querySelector('#introduction');const introRatio=scrollY/intro.offsetHeight;language=language==='en'?'zh':'en';try{localStorage.setItem('ns-atlas-language',language)}catch{}syncUrl();apply();requestAnimationFrame(()=>{const start=intro.offsetHeight;const top=state?.narrative==='exhibit'?start+state.progress*(document.querySelector('.scroll-track').offsetHeight-innerHeight):state?.narrative==='outro'?document.querySelector('#conclusion').offsetTop:introRatio*start;window.scrollTo({top,behavior:'instant'});window.dispatchEvent(new Event('scroll'))})};
 apply();
 const observer=new MutationObserver(records=>{for(const r of records){if(r.type==='characterData')localizeText(r.target);else if(r.type==='attributes')localizeElement(r.target);else r.addedNodes.forEach(localize)}});
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title']});
}
