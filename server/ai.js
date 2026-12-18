'use strict';
// AI price reference over an OpenAI-compatible Chat Completions endpoint (environment variables only; the key is never
// returned to clients, logged or stored).
// Mode "extract" (default): a manager supplies public quote page links; the server fetches each page (public addresses
// only), the model extracts prices from the page text, and the server keeps an item only if its price and evidence
// sentence appear verbatim in that page and its date is within the last 365 days.
// Mode "search": only for endpoints that really perform web search (SAIG27_AI_MODE=search).
// Nothing here changes a material price; a manager must adopt a reference explicitly.
const dns=require('node:dns').promises,net=require('node:net');
const E=require('../src/estimate.js');
function config(){
 const c={base:process.env.SAIG27_AI_BASE_URL||'',model:process.env.SAIG27_AI_MODEL||'',key:process.env.SAIG27_AI_KEY||'',mode:process.env.SAIG27_AI_MODE==='search'?'search':'extract'};
 try{c.extra=process.env.SAIG27_AI_EXTRA?JSON.parse(process.env.SAIG27_AI_EXTRA):{};}catch{c.extra={};}
 c.ready=!!(c.base&&c.model&&c.key);return c;
}
const err=(status,msg)=>Object.assign(Error(msg),{status});
// ---- outbound fetch guard (no private, loopback, link-local or internal addresses; ports 80/443 only) ----
function privateIp(ip){
 if(net.isIPv4(ip)){const [a,b]=ip.split('.').map(Number);return a===0||a===10||a===127||(a===100&&b>=64&&b<=127)||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&b===168)||(a===198&&(b===18||b===19))||a>=224;}
 const s=ip.toLowerCase();if(s==='::'||s==='::1')return true;if(s.startsWith('::ffff:'))return privateIp(s.slice(7));return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(s);
}
async function assertPublic(u,lookup=dns.lookup){
 let url;try{url=new URL(u);}catch{throw err(400,'网址格式不正确');}
 if(!['http:','https:'].includes(url.protocol))throw err(400,'只支持 http/https 网址');
 if(url.username||url.password)throw err(400,'网址不能包含账号密码');
 if(url.port&&!['80','443'].includes(url.port))throw err(400,'只支持 80/443 端口');
 const host=url.hostname.replace(/^\[|\]$/g,'');
 const addrs=net.isIP(host)?[{address:host}]:await lookup(host,{all:true}).catch(()=>{throw err(400,'无法解析网址域名');});
 if(!addrs.length||addrs.some(a=>privateIp(a.address)))throw err(400,'不允许访问内网或保留地址');
 return url;
}
async function fetchPage(u,{fetchImpl=fetch,lookup}={}){
 let url=await assertPublic(u,lookup);
 for(let hop=0;hop<4;hop++){
  const res=await fetchImpl(url.href,{redirect:'manual',headers:{'User-Agent':'Mozilla/5.0 (compatible; quote-reference/1.0)','Accept':'text/html,text/plain;q=0.9,*/*;q=0.5'},signal:AbortSignal.timeout(12000)});
  if(res.status>=300&&res.status<400&&res.headers?.get?.('location')){url=await assertPublic(new URL(res.headers.get('location'),url).href,lookup);continue;}
  if(res.status>=400)throw err(502,'网页返回 '+res.status);
  const type=res.headers?.get?.('content-type')||'text/html';if(!/text\/|html|xml|json/i.test(type))throw err(415,'不是网页内容');
  const buf=Buffer.from(await res.arrayBuffer());if(buf.length>3_000_000)throw err(413,'网页过大');
  const cs=(/charset=([\w-]+)/i.exec(type)||/<meta[^>]+charset=["']?([\w-]+)/i.exec(buf.subarray(0,4096).toString('latin1'))||[])[1]||'utf-8';
  let html;try{html=new TextDecoder(cs.toLowerCase()==='gb2312'?'gbk':cs).decode(buf);}catch{html=buf.toString('utf8');}
  return {url:url.href,html};
 }
 throw err(502,'跳转次数过多');
}
function pageText(html){
 const title=(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)||[])[1]||'';
 const meta=[...html.matchAll(/<meta[^>]+(?:property|name)=["'](?:article:published_time|og:updated_time|publishdate|pubdate|date)["'][^>]*content=["']([^"']+)/gi)].map(m=>m[1]);
 const ent={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',yen:'¥'};
 const text=html.replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi,' ').replace(/<br\s*\/?>|<\/(p|div|li|tr|h\d|td|th)>/gi,'\n').replace(/<[^>]+>/g,' ')
  .replace(/&(#x?[0-9a-f]+|\w+);/gi,(m,e)=>e[0]==='#'?String.fromCodePoint(parseInt(e[1]==='x'||e[1]==='X'?e.slice(2):e.slice(1),e[1]==='x'||e[1]==='X'?16:10)):(ent[e.toLowerCase()]??m))
  .replace(/[ \t\r\f\v]+/g,' ').replace(/\s*\n\s*/g,'\n').trim();
 return {title:title.replace(/\s+/g,' ').trim().slice(0,200),meta,text};
}
const norm=s=>String(s||'').replace(/\s+/g,'').replace(/[，]/g,',');
async function chat(c,content,fetchImpl){
 let res;try{res=await fetchImpl(c.base.replace(/\/+$/,'')+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+c.key},body:JSON.stringify({model:c.model,temperature:0.1,messages:[{role:'user',content}],...c.extra}),signal:AbortSignal.timeout(120000)});}
 catch{throw err(502,'AI 接口连接失败或超时');}
 if(!res.ok)throw err(res.status===429?429:502,res.status===429?'AI 接口繁忙或额度不足，请稍后再试':'AI 接口返回 '+res.status);
 const data=await res.json().catch(()=>null);const parsed=extractJson(data?.choices?.[0]?.message?.content);
 if(!parsed)throw err(502,'AI 回复不是约定格式，未采用');return parsed;
}
function extractJson(text){
 const s=String(text||'').replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'').trim();
 try{return JSON.parse(s);}catch{}
 const a=s.indexOf('{'),b=s.lastIndexOf('}');if(a>=0&&b>a){try{return JSON.parse(s.slice(a,b+1));}catch{}}
 return null;
}
function withinYear(date,today){if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||isNaN(Date.parse(date+'T00:00:00Z')))return '缺少明确日期';const d=Date.parse(date+'T00:00:00Z'),t=Date.parse(today+'T00:00:00Z');if(d>t)return '日期晚于今天';if(t-d>365*864e5)return '超过一年';return '';}
function cleanPrice(p){const s=String(p??'').replace(/[¥￥,元\s]/g,'');try{return E.dec(s,2,'价格')>0n?s:null;}catch{return null;}}
function extractPrompt(m,today,page){
 return ['你是活动物料采购询价助手。下面是一个公开网页的文字内容。请只根据这段文字，找出与该物料相关的报价或成交价。',
 '物料：'+m.name+(m.spec?'；规格：'+m.spec:'')+'；本公司计价单位：'+(m.unit==='㎡'?'元/平方米':'元/件')+'。今天是 '+today+'。',
 '规则：1) 价格必须是网页原文中出现的数字，不要换算、估算或补全；2) evidence 必须逐字复制网页中包含该价格的一句话（不超过 80 字）；3) date 填网页写明的发布或报价日期（YYYY-MM-DD）；网页没写日期但明显是在售商品的当前标价时 date 留空、dateType 填 "listing"；4) 找不到就返回空数组。',
 '只输出 JSON：{"items":[{"title":"商品或公告名称","price":"原文数字","unit":"原文单位","date":"YYYY-MM-DD或空","dateType":"published|listing","spec":"规格","note":"含税/起订量等条件","evidence":"原文句子"}],"summary":"一句话说明"}',
 '网页标题：'+page.title,(page.meta.length?'网页元数据日期：'+page.meta.join('、'):''),'网页文字：\n'+page.text.slice(0,14000)].join('\n');
}
async function extract(m,urls,{fetchImpl=fetch,today=new Date().toISOString().slice(0,10),lookup}={}){
 const c=config();if(!c.ready)throw err(503,'AI 接口未配置');
 const list=[...new Set((urls||[]).map(u=>String(u).trim()).filter(Boolean))].slice(0,5);if(!list.length)throw err(400,'请至少填写一个报价网页网址');
 const items=[],rejected=[],summaries=[];
 for(const u of list){
  let page;try{const f=await fetchPage(u,{fetchImpl,lookup});page={...pageText(f.html),url:f.url};}catch(e){rejected.push({title:u,url:u,reason:'网页无法读取：'+e.message});continue;}
  if(page.text.length<30){rejected.push({title:page.title||u,url:u,reason:'网页没有可读文字（可能需要登录或由脚本生成）'});continue;}
  let r;try{r=await chat(c,extractPrompt(m,today,page),fetchImpl);}catch(e){if(e.status===503||e.status===429)throw e;rejected.push({title:page.title||u,url:u,reason:e.message});continue;}
  if(r.summary)summaries.push(String(r.summary).slice(0,200));
  const hay=norm(page.text);
  for(const raw of Array.isArray(r.items)?r.items:[]){
   const it={title:String(raw.title||page.title).slice(0,200),price:cleanPrice(raw.price),unit:String(raw.unit||'').slice(0,20),date:String(raw.date||'').trim(),dateType:raw.dateType==='listing'&&!raw.date?'listing':'published',url:page.url,region:String(raw.region||'').slice(0,40),spec:String(raw.spec||'').slice(0,120),note:String(raw.note||'').slice(0,200),evidence:String(raw.evidence||'').slice(0,200)};
   let reason='';
   if(!it.price)reason='价格不是有效数字';
   else if(!it.evidence||!hay.includes(norm(it.evidence)))reason='原文中找不到 AI 引用的句子';
   else if(!norm(it.evidence).includes(it.price.replace(/\.0+$/,''))&&!hay.includes(it.price))reason='价格未在原文中出现';
   else if(it.dateType==='listing'){it.date=today;it.note=[it.note,'网页未写日期，按读取当天的在售标价'].filter(Boolean).join('；');}
   else reason=withinYear(it.date,today);
   (reason?rejected:items).push(reason?{...it,reason}:{...it,link:'已读取'});
  }
 }
 return {model:c.model,mode:'extract',query:m.name,items,rejected,summary:summaries.join(' ').slice(0,300)};
}
// ---- search mode (only when the endpoint really searches the web) ----
function prompt(m,today){
 return ['你是活动物料采购询价助手。请联网检索中国大陆（优先武汉及湖北）近一年内公开可查的报价或成交价，供报价人员参考。',
 '物料：'+m.name+(m.spec?'；规格：'+m.spec:'')+'；计价单位：'+(m.unit==='㎡'?'元/平方米':'元/件')+'。',
 '今天是 '+today+'，只收录发布日期在最近 365 天内、且有可访问来源网址的报价。找不到就返回空数组，不要估算或编造。',
 '只输出 JSON，不要其他文字，格式：{"items":[{"title":"来源标题","price":"数字","unit":"元/平方米 或 元/件","date":"YYYY-MM-DD","url":"https://...","region":"地区","spec":"对应规格","note":"含税/不含税、起订量等条件"}],"summary":"一句话说明价格区间及差异原因"}'].join('\n');
}
function validate(items,today){
 const ok=[],bad=[];
 for(const raw of Array.isArray(items)?items:[]){
  const it={title:String(raw.title||'').slice(0,200),price:String(raw.price??'').trim(),unit:String(raw.unit||'').slice(0,20),date:String(raw.date||'').trim(),url:String(raw.url||'').trim(),region:String(raw.region||'').slice(0,40),spec:String(raw.spec||'').slice(0,120),note:String(raw.note||'').slice(0,200)};
  let reason='';if(!/^https?:\/\/[^\s]+$/i.test(it.url))reason='缺少可用的来源网址';else reason=withinYear(it.date,today);
  if(!reason){const p=cleanPrice(it.price);if(!p)reason='价格不是有效数字';else it.price=p;}
  (reason?bad:ok).push(reason?{...it,reason}:it);
 }
 return {ok,bad};
}
async function checkLink(url,fetchImpl,lookup){try{await assertPublic(url,lookup);const r=await fetchImpl(url,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(6000)});return r.status<400?'可访问':'返回 '+r.status;}catch{return '无法访问';}}
async function lookup(m,{fetchImpl=fetch,today=new Date().toISOString().slice(0,10),checkLinks=true,lookup:dnsLookup}={}){
 const c=config();if(!c.ready)throw err(503,'AI 接口未配置');
 const parsed=await chat(c,prompt(m,today),fetchImpl);const {ok,bad}=validate(parsed.items,today);
 if(checkLinks)for(const it of ok)it.link=await checkLink(it.url,fetchImpl,dnsLookup);
 return {model:c.model,mode:'search',query:m.name,items:ok,rejected:bad,summary:String(parsed.summary||'').slice(0,300)};
}
module.exports={config,lookup,extract,validate,extractJson,prompt,pageText,privateIp,assertPublic};
