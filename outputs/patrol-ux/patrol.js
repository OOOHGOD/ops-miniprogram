"use strict";

const model=PatrolModel;
let state=model.load();
const el=id=>document.getElementById(id);
const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const paths={
  home:"M3 10 12 3l9 7v10h-6v-6H9v6H3z", list:"M8 5h12M8 12h12M8 19h12M3 5h.1M3 12h.1M3 19h.1",
  person:"M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21c0-4 3-7 8-7s8 3 8 7", pin:"M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0zM10 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  camera:"M3 7h4l2-3h6l2 3h4v13H3zM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0", book:"M5 3h12a2 2 0 0 1 2 2v16H6a3 3 0 0 1-3-3V6a3 3 0 0 1 2-3zM4 17h15M8 7h7M8 11h5",
  check:"m4 12 5 5L20 6", shield:"m12 3 8 3v6c0 4-4 7-8 9-4-2-8-5-8-9V6zM8 12l3 3 5-6", tool:"M14 6a5 5 0 0 0-6 6l-5 5a3 3 0 0 0 4 4l6-6a5 5 0 0 0 6-7l-3 3-3-3 3-3z",
  sliders:"M3 6h7m4 0h7M3 12h11m4 0h3M3 18h3m4 0h11M10 3v6m4 0v6m-8 0v6", right:"m9 5 7 7-7 7", arrow:"M4 12h15m-6-6 6 6-6 6", back:"M20 12H5m7-7-7 7 7 7", close:"m5 5 14 14M19 5 5 19",
  cloud:"M7 18a5 5 0 0 1-1-10 7 7 0 0 1 13-1 5.5 5.5 0 0 1-1 11", offline:"m3 3 18 18M8 18a5 5 0 0 1-2-9m3-4a7 7 0 0 1 10 2 5 5 0 0 1 2 9",
  clipboard:"M9 5H5v16h14V5h-4M9 3h6v4H9zM8 12l2 2 4-4M8 17h7", flags:"M5 21V4h13l-3 4 3 4H5",
  file:"M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h5", phone:"M6 3h3l2 5-3 2c2 3 3 4 6 6l2-3 5 2v3c0 2-2 3-4 2C10 18 5 13 3 7c-1-2 1-4 3-4z",
  clock:"M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l4 2", eye:"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  lock:"M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3", print:"M7 8V3h10v5M7 16H3V9h18v7h-4M7 13h10v8H7z",
  image:"M3 4h18v16H3zM4 17l6-7 4 4 3-3 3 5M15 8h.1", layers:"m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5", log:"M4 4h13v16H4zM8 8h6M8 12h6M8 16h4",
  badge:"M3 5h18v14H3zM6 10h4M6 14h3M14 10h4",
  users:"M16 20v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M16 4a4 4 0 0 1 0 7M20 20v-1a4 4 0 0 0-3-3.87",
  building:"M4 21V5l8-3v19M4 10h8m-8 5h8m3-6h2m-2 5h2m-2 5h2m3-14h3v16h-5M8 7h.1M8 12h.1M8 17h.1"
};
function icon(name,small=false){return `<svg class="ico${small?" sm":""}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]||paths.file}"/></svg>`;}
function tag(label,tone=""){return `<span class="tag ${tone}">${esc(label)}</span>`;}
function statusTag(label){return tag(label,({"已完成":"good","待处理":"warn","待验收":"info","处理中":"info","已同步":"good","上传失败":"bad","待同步":"warn"})[label]||"");}
function when(value){return value?new Intl.DateTimeFormat("zh-CN",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(value)):"待核定";}
function who(id){return model.roles[id]||({system:"系统",ai:"AI 草稿"})[id]||"主管待分配";}
const syncName=record=>({queued:"待同步",failed:"上传失败",synced:"已同步"})[record.sync];
const button=(label,act,value="",kind="primary",glyph="")=>`<button type="button" class="btn ${kind}" data-act="${act}" data-val="${esc(value)}">${glyph?icon(glyph):""}${esc(label)}</button>`;
const link=(label,act,value="")=>`<button type="button" class="link" data-act="${act}" data-val="${esc(value)}">${esc(label)}</button>`;
function row(title,subtitle,act,value="",glyph="file"){return `<button class="row-button" data-act="${act}" data-val="${esc(value)}">${icon(glyph)}<span class="row-text"><strong>${esc(title)}</strong><small>${esc(subtitle)}</small></span>${icon("right",true)}</button>`;}
function pageHead(kicker,title,description=""){return `<div class="page-head"><div class="kicker">${esc(kicker)}</div><h1>${esc(title)}</h1>${description?`<p>${esc(description)}</p>`:""}</div>`;}
const section=(title,extra="")=>`<div class="section-head"><h2>${esc(title)}</h2>${extra}</div>`;
const note=(label,kind="",title="")=>`<div class="notice ${kind}">${title?`<strong>${esc(title)}</strong>`:""}${esc(label)}</div>`;
const facts=pairs=>`<dl class="facts">${pairs.map(([label,value])=>`<dt>${esc(label)}</dt><dd>${esc(value)}</dd>`).join("")}</dl>`;
const timeline=events=>`<ol class="timeline">${events.map(item=>`<li>${esc(item.text)}<small>${esc(who(item.actor))} · ${esc(when(item.at))}</small>${viewable(item.photo)?`<button class="link" data-act="view-photo" data-val="${esc(item.photo)}" data-caption="本次处理结果">查看本次结果照片</button>`:""}</li>`).join("")}</ol>`;
const viewable=ref=>PatrolPhotos.isLocal(ref)||!!PatrolPhotos.assetUrl(ref)||PatrolPhotos.samples.has(ref);
const sourceLabel=ticket=>ticket.photoSource || (ticket.item && ticket.item!=="main"?"复核现场":"上报现场");
function photoFrame(ref,label,full=false){
  const sample=PatrolPhotos.samples.get(ref);
  let img="";
  if(sample)img=`<img src="${esc(sample[0])}" alt="${esc(sample[1])}">`;
  const url=PatrolPhotos.assetUrl(ref,full);
  if(url)img=`<img src="${esc(url)}" alt="${esc(label)}">`;
  if(PatrolPhotos.isLocal(ref))img=`<img data-local-photo="${esc(ref+(full?"":"/thumb"))}" alt="${esc(label)}">`;
  return `<span class="photo-frame">${img}<span class="photo-fallback" ${img?"hidden":""}>${icon("image")}<span>${ref===true?"旧版示意":"暂无照片"}</span></span>${sample?'<small class="photo-mark">示例</small>':""}</span>`;
}
function photo(label,ref,style="attachment",context=""){
  const caption=style==="print-photo"?`<strong>${esc(label)}</strong>`:style==="attachment"?`<span class="photo-caption"><strong>${esc(label)}</strong><small>${viewable(ref)?"查看大图":ref===true?"旧版仅留有示意标记":"未附现场影像"}</small></span>`:"";
  const frame=photoFrame(ref,label,style==="print-photo");
  if(!viewable(ref)||style==="print-photo")return `<span class="${style}">${frame}${caption}</span>`;
  return `<button type="button" class="${style}" data-act="view-photo" data-val="${esc(ref)}" data-caption="${esc(label)}" aria-label="${esc("放大"+label+(context?"，"+context:""))}">${frame}${caption}</button>`;
}
function showPhoto(ref,caption){
  if(!viewable(ref))return;
  const ticket=["ticket","review","handle"].includes(route.name)?getTicket(route.id):null;
  const pair=model.seeTicket(state,ticket) && viewable(ticket.photo) && viewable(ticket.resultPhoto) &&
    [ticket.photo,ticket.resultPhoto].includes(ref) ? [[sourceLabel(ticket),ticket.photo],["处理结果",ticket.resultPhoto]] : [];
  const tabs=pair.length?`<div class="photo-switch" role="group" aria-label="对照照片">${pair.map(([name,id])=>`<button data-act="view-photo" data-val="${esc(id)}" data-caption="${esc(name)}" aria-pressed="${id===ref}">${esc(name)}</button>`).join("")}</div>`:"";
  const viewer=el("photo-viewer"),opening=!viewer.open;
  el("photo-view").innerHTML=`<div class="sheet-inner"><div class="sheet-head"><h2 id="photo-title">${esc(caption)}</h2><button class="icon-button" data-act="close-photo" aria-label="关闭大图">${icon("close")}</button></div>${tabs}<div class="full-photo">${photoFrame(ref,caption,true)}</div></div>`;
  if(opening)viewer.showModal();
  const selected=el("photo-view").querySelector('[aria-pressed="true"]');
  (selected||el("photo-view").querySelector("button")).focus({preventScroll:true});
  PatrolPhotos.hydrate(viewer);
}
const getTicket=id=>state.tickets.find(ticket=>ticket.id===id);
const getRecord=id=>state.records.find(record=>record.id===id);
const currentPatrol=()=>getRecord(state.patrol.id);
const ticketsHere=()=>model.ordered(state.tickets.filter(ticket=>model.seeTicket(state,ticket)));
const sceneDefs=[["home","clipboard","当班巡检"],["report","camera","随手拍"],["handle","tool","处理工单"],["review","shield","独立验收"],["config","sliders","主管配置"],["admin","users","管理后台"],["records","book","我的记录"],["login","badge","企微登录"]];
const pageTitles={home:"工作台",patrol:"巡检任务",result:"提交回执",report:"随手拍",tickets:"工单",ticket:"工单详情",handle:"处理工单",review:"独立验收",config:"管理后台",admin:"管理后台",dashboard:"数据面板方案",rule:"派单与验收规则",bundle:"管理项目","admin-form":"配置详情",mine:"我的",records:"我的记录",print:"记录预览",notice:"整改通知书",login:"企业微信登录",assign:"主管派单",escalate:"提前升级"};
const guide={
  home:["当班巡检","先看今天到哪里、查什么，再决定是否开始。随手拍保留独立入口。","点「开始巡检」，到点后打卡。","查看与当前身份相关的待办和记录。"],
  patrol:["点位与检查项","打卡记录到场时间。选不合格后展开说明与照片，切页保留已填写内容。","部位标准待核定时，只能记录现场并交人工复核。","可切到离线，提交后去「我的记录」找回。"],
  result:["提交回执","本机保存、上传失败、已同步有不同回执。拿到回执后才显示工单与去向。","同一份记录重试沿用原编号。","观察项保留复核记录，单独显示。"],
  report:["独立上报","随手拍可脱离巡检任务，使用同一条派单和验收流程。","选择「非常紧急」立即检查联系面板。","切到离线仍可查看联系入口并保存记录。"],
  tickets:["我的工单","可见范围跟随身份。未办结紧急工单优先显示。","点状态筛选，再打开工单。","待分配属于待处理，可由主管接手分配。"],
  ticket:["处理时间线","同页核对来源、派给谁、问题照片、处理结果和历次状态。","处理人接单后可提交结果。","同一条工单切换演示身份可继续验收。"],
  handle:["提交处理结果","说明和结果照片一起交给独立验收人。驳回原因留在详情时间线。","缺一项即显示字段错误。","提交后处理人只能查看验收进度。"],
  review:["独立验收","先比对现场与处理结果，再通过或写明具体返工原因。","驳回回到处理中。","通过后工单进入已完成并保留时间线。"],
  config:["主管后台","从小程序「我的」进入，按配置对象组织规则。","选「派单与验收」，生成岗位级 AI 草稿。","主管补齐后交业务负责人确认，按生效日期启用。"],
  admin:["组织与权限","小程序管理员核对所属企业、员工身份与岗位。","在「企业接入」查看各公司企微管理员办理的授权。","切换至条线主管可配置巡检与业务流程。"],
  bundle:["配置目录","各岗位只看到自己负责的配置。","点开一项查看当前状态和版本。","通过「演示设置」切换到受理此事项的岗位。"],
  "admin-form":["版本与核对","在字段旁核对依据，回看本项的修改记录。","资料不全时可以保存草稿。","需要审批的事项会进入对应岗位的待办。"],
  dashboard:["后续规划 · 不纳入一期","显示范围授权内的巡检和工单汇总。当前全部指标均为演示样例。","切换 7 天或 30 天查看不同样例口径。","消防合格率和时限达标率须待责任人核定后再评估。"],
  rule:["流程草稿","每个字段显示来源或人工修改标记，待核定字段保持空白。","主管可随时存草稿。","切换业务负责人可查看修改轨迹并确认。"],
  records:["记录与同步","回到列表后，可以找到同一台设备保存的草稿、回执及关联工单。","打开失败记录可重试。","打开已同步记录可查看打印版。"],
  login:["企业身份","生产入口按所属企业和企微身份查找已核对的岗位。","分别查看已授权、企业未关联和人员待核对。","演示身份切换只存在于评审工具中。"],
  notice:["整改通知书","适用的已审核租户消防模板生成待审核草稿。","核对对象、期限、复查人与现场事实。","下发和签收分别留痕。"],
  print:["完整记录","打印预览汇集现场、证据、关联工单和各次状态变化。","签名形式待核定时预留纸面签名位。","打印记录沿用当时的配置和事件。"]
};
const fallbackGuide=["页面操作","按当前身份展示可见信息和下一步操作。","点左上角返回上一级。","用评审场景切换流程。"];
const approvalGuides={
  owner:["业务规则确认","查看主管提交的上报范围、派单与紧急联系版本。","打开待办核对字段变更及生效日期。","可退回修改，确认后按生效日期切换。"],
  safety:["消防核定","核对具体部位、记录留存要求和分配给本岗的模板。","查看依据和修改记录后核定或退回。","部位及记录要求由主管录入已核定版本。"],
  legal:["模板审核","查看主管送交法务的整改模板。","核对模板原有字段、措辞与适用事项。","启用后的适用工单会生成待审核通知书。"]
};
let route={name:state.signed?"home":"login",id:""}, trail=[], filter="全部", errorMap={}, loginCase="ok", focusBefore=null;
let miniappIdentity={role:"patrol",signed:true};
let reviewDocument=null,queuedState=null,saving=null;
async function saveReview(){
  let saved=true;
  while(queuedState){
    const next=queuedState;queuedState=null;
    try{await reviewDocument.set({state:next});saved=true;}
    catch{saved=false;}
    el("persist-warning").hidden=saved;
  }
  return saved;
}
function persist(){
  if(reviewDocument){
    queuedState=structuredClone(state);
    saving??=saveReview().finally(()=>{saving=null;});
    return true;
  }
  const saved=model.save(state);el("persist-warning").hidden=saved;return saved;
}
function say(text){el("announcement").textContent=text;}
function activeScene(){if(["home","patrol","result"].includes(route.name))return "home";if(["config","admin","rule","bundle","admin-form"].includes(route.name))return state.role==="supervisor"?"config":"admin";if(["records","mine","print"].includes(route.name))return "records";if(["ticket","tickets","assign","escalate","notice"].includes(route.name))return state.role==="review"?"review":"handle";return route.name;}
function scenes(){return sceneDefs.map(([name,glyph,title])=>`<button class="scene" data-act="scene" data-val="${name}" ${activeScene()===name?'aria-current="step"':""}>${icon(glyph)}${title}</button>`).join("");}
function navigate(name,id="",root=false){
  if(!state.signed && name!=="login"){name="login";id="";}
  if(root) trail=[];else if(route.name!==name || route.id!==id) trail.push({...route,offset:el("screen").scrollTop});
  route={name,id};errorMap={};render();el("screen").scrollTop=0;el("screen").focus({preventScroll:true});
}
function back(){
  if(!trail.length && ["admin","dashboard"].includes(route.name) && location.hash==="#"+route.name && history.state?.patrolPreviewHome){
    history.back();return;
  }
  const previous=trail.pop();route=previous||{name:state.signed?"home":"login",id:""};errorMap={};render();el("screen").scrollTop=previous?.offset||0;el("screen").focus({preventScroll:true});
}
function field(id,label,value,{type="text",options,hint="",disabled=false}={}){
  const attrs=`id="${id}" data-field="${id}" ${disabled?"disabled":""} aria-describedby="${id}-help ${id}-error" ${errorMap[id]?'aria-invalid="true"':""}`;
  const input=options?`<select ${attrs}><option value="">请选择</option>${options.map(option=>{const [val,text]=Array.isArray(option)?option:[option,option];return `<option value="${esc(val)}" ${value===val?"selected":""}>${esc(text)}</option>`;}).join("")}</select>`:
    type==="textarea"?`<textarea ${attrs}>${esc(value)}</textarea>`:`<input ${attrs} type="${type}" value="${esc(value)}" ${type==="number"?'min="0" step="any"':""}>`;
  return `<div class="field"><label for="${id}">${esc(label)}</label>${input}<small class="hint" id="${id}-help">${esc(hint)}</small>${fieldErr(id)}</div>`;
}
function fieldErr(id){return `<span class="err" id="${id}-error">${esc(errorMap[id]||"")}</span>`;}
function errors(){return Object.keys(errorMap).length?`<div class="errors" tabindex="-1" role="alert" id="errors"><strong>请补齐以下内容</strong>${Object.entries(errorMap).map(([id,msg])=>`<a href="#${id}">${esc(msg)}</a>`).join("")}</div>`:"";}
function invalid(map){errorMap=map;render();el("errors")?.focus();return true;}
function sampleFor(id){
  if(id==="work-photo"){
    const ref=getTicket(route.id)?.photo;
    return ref==="sample:wet"?"sample:dry":ref==="sample:blocked"?"sample:clear":"";
  }
  return id==="report-photo"?"sample:wet":"sample:blocked";
}
function attached(id,ref,label){
  const pickLabel=ref?"更换照片":id==="work-photo"?"选择结果照片":"选择现场照片";
  return `<div class="field photo-field" id="${id}" tabindex="-1"><span class="legend">${esc(label)}</span>${ref?photo(label,ref):""}<input type="file" accept="image/*" id="${id}-file" data-photo-input="${id}" aria-label="${pickLabel}" hidden><div class="photo-actions">${button(pickLabel,"pick-photo",id,"pick-photo","camera")}${ref?link("移除","remove-photo",id):sampleFor(id)?link("使用示例照片","sample-photo",id):""}</div><small class="hint pick-status" role="status"></small>${fieldErr(id)}</div>`;
}
const pendingPhotos=new WeakMap();
let observationDraft=null;
function photoDraft(id){
  if(!state.signed)return null;
  if(id==="report-photo" && route.name==="report" && state.role==="patrol")return state.report;
  if(id==="patrol-photo" && route.name==="patrol" && state.role==="patrol" && !currentPatrol())return state.patrol;
  if(id==="work-photo" && route.name==="handle"){
    const ticket=getTicket(route.id);
    if(model.mayHandle(state,ticket) && ticket.stage==="处理中")return ticket.noteDrafts[state.role]??={};
  }
  if(id==="observed-photo" && state.role==="supervisor" && route.name==="result" && el("sheet").open)return observationDraft;
  return null;
}
function refreshPhoto(id,draft){
  if(!el(id)||photoDraft(id)!==draft)return;
  if(id==="observed-photo"){
    el(id).outerHTML=attached(id,draft.photo,"复核现场照片");
    PatrolPhotos.hydrate(el(id));el(id).querySelector('[data-act="pick-photo"]').focus({preventScroll:true});
  }else refresh("pick-photo",id);
}
function releaseUnusedPhoto(ref){
  if(!PatrolPhotos.isLocal(ref) && !PatrolPhotos.assetUrl(ref))return;
  Promise.resolve(saving??true).then(saved=>{
    if(saved && observationDraft?.photo!==ref && !JSON.stringify(state).includes(JSON.stringify(ref)))PatrolPhotos.discard(ref);
  });
}
function storePhoto(id,draft,ref){
  const previous=draft.photo;
  draft.photo=ref;
  if(id!=="observed-photo" && !persist()){
    draft.photo=previous;releaseUnusedPhoto(ref);
    throw new Error("照片未能关联到这份草稿，请检查本机存储后重试。");
  }
  releaseUnusedPhoto(previous);delete errorMap[id];refreshPhoto(id,draft);
}
async function choosePhoto(input){
  const id=input.dataset.photoInput,file=input.files?.[0],draft=photoDraft(id);
  if(!draft||!file)return;
  const job=Symbol();
  pendingPhotos.set(draft,job);
  input.value="";
  el(id).querySelector(".pick-status").textContent="正在保存照片…";
  try{
    const ref=await PatrolPhotos.add(file);
    if(pendingPhotos.get(draft)!==job || (id==="observed-photo" && observationDraft!==draft)){releaseUnusedPhoto(ref);return;}
    storePhoto(id,draft,ref);
    if(await (saving??true))say("照片已保存到本机");
  }catch(error){
    if(pendingPhotos.get(draft)===job && el(id) && photoDraft(id)===draft){
      el(id).querySelector(".pick-status").textContent="";
      el(id+"-error").textContent=error.message;say(error.message);
    }
  }finally{
    if(pendingPhotos.get(draft)===job)pendingPhotos.delete(draft);
  }
}
function photoBusy(draft){
  if(!pendingPhotos.has(draft))return false;
  say("正在保存照片，请稍后提交");return true;
}
function ticketRow(ticket){
  const headline=ticket.source==="随手拍" && ticket.description?.trim() || ticket.title;
  const grade=model.grades.find(item=>item.name===ticket.level);
  return `<div class="ticket-row">${photo(sourceLabel(ticket),ticket.photo,"ticket-thumb",ticket.id)}<button class="ticket-summary" data-act="ticket" data-val="${esc(ticket.id)}"><span class="title-line"><strong>${esc(headline)}</strong>${statusTag(ticket.stage)}</span><span class="ticket-location"><span class="ticket-grade ${grade?.key||""}">${esc(grade?.name||"待核级")}</span><span>${esc(ticket.place)}</span></span><span class="ticket-stamp"><span>${esc(ticket.id)}</span><time datetime="${esc(ticket.created)}">建单 ${esc(when(ticket.created))}</time></span></button></div>`;
}
function shortcut(title,sub,act,glyph,tone=""){return `<button class="shortcut" data-act="${act}"><span class="icon-tile ${tone}">${icon(glyph)}</span><strong>${title}</strong><small>${sub}</small></button>`;}
function home(){
  const items=ticketsHere(), own=state.role==="patrol", rec=currentPatrol(), started=!!state.patrol.started;
  const duty=items.filter(ticket=>ticket.stage!=="已完成" && (own || model.mayHandle(state,ticket)||model.mayReview(state,ticket)||state.role==="supervisor"));
  const day=new Intl.DateTimeFormat("zh-CN",{month:"long",day:"numeric",weekday:"long"}).format(new Date());
  const hero=own?`<article class="hero"><div class="kicker">${icon("clipboard",true)} 今日任务</div><div class="hero-body"><div><h2>公共区域巡检</h2><div class="hero-meta">${icon("pin",true)}一层 · 东侧通道</div></div><div class="check-sheet"><b>02</b><small>检查项</small></div></div><div class="hero-foot"><span>日常巡查 · 日频次</span><button data-act="start">${rec?"查看本次记录":started?"继续巡检":"开始巡检"}${icon("arrow",true)}</button></div></article>`:"";
  let cards=own?shortcut("随手拍","上报现场问题","report","camera")+shortcut("我的记录","查看回执与同步进度","records","book","blue"):shortcut("我的工单","查看当前岗位待办","tickets","list");
  if(PatrolManagement.available(state.role)){
    const management=shortcut("管理后台",state.role==="admin"?"企业接入与员工岗位":"配置、审批与变更记录","admin","sliders","blue");
    if(state.role!=="supervisor"){
      const queue=PatrolManagement.reviewQueue();
      return {body:pageHead(day,"工作台",who(state.role)+" · 演示园区")+section("待我处理 · "+queue.length)+(queue.length?'<div class="group">'+queue.map(item=>row(item.title,item.sub,item.act,item.key,"clock")).join("")+'</div>':note("当前岗位暂无待审事项。"))+section("常用操作")+'<div class="shortcuts">'+management+'</div>'};
    }
    cards+=management;
  }
  const inbox=section("相关待办 · "+duty.length,link("全部工单","tickets"))+(duty.length?`<div class="group">${duty.slice(0,3).map(ticketRow).join("")}</div>`:`<p class="empty">当前身份暂无工单待办。</p>`);
  const shortcuts=section("常用操作")+`<div class="shortcuts">${cards}</div>`;
  const heading=own || state.role==="supervisor"?"当班工作台":state.role==="review"?"验收工作台":"处理工作台";
  return {body:pageHead(day,heading,who(state.role)+" · 演示园区")+(own?hero+shortcuts+inbox:inbox+(state.role==="supervisor"?shortcuts:""))};
}
function filledChecks(){
  const form=state.patrol;
  const first=form.finding==="合格" || (form.finding==="不合格" && !!form.note.trim() && form.photo) || (form.finding==="待复核" && !!form.note.trim());
  return Number(!!first)+Number(!!form.observation.trim());
}
function patrol(){
  const form=state.patrol,done=filledChecks();
  const head=pageHead("日常巡查 · 日频次","公共区域巡检","一层 · 东侧通道");
  if(!form.checkAt)return {body:head+`<div class="panel">${tag("待打卡","warn")}${section("到点确认")}<p class="hint">到达东侧通道后打卡，记录本次巡检的点位和到场时间。</p></div>`+facts([["检查项","通道通行情况、防火门部位记录"],["任务模板","公共区域巡检 · 样例 1"]]),actions:button("我已到点，打卡","check-in","","primary","pin")};
  const choices=["合格","不合格","待复核"].map(opt=>`<button class="choice ${opt==="不合格"?"negative":""}" aria-pressed="${form.finding===opt}" data-act="finding" data-val="${opt}">${opt}</button>`).join("");
  return {body:head+errors()+`<div class="spread"><span class="meta">已打卡 · ${esc(when(form.checkAt))}</span>${tag("已填 "+done+"/2","info")}</div><div class="progress" aria-hidden="true"><span style="width:${done*50}%"></span></div><section class="panel"><span class="item-index">01 / 02</span><h2>通道通行情况</h2><p class="hint">现场查看通道是否畅通。</p><div class="field" id="finding" tabindex="-1"><span class="legend">检查结果</span><div class="choices">${choices}</div>${fieldErr("finding")}</div>${form.finding==="不合格"||form.finding==="待复核"?field("patrol-note",form.finding==="不合格"?"异常说明":"现场情况",form.note,{type:"textarea"})+attached("patrol-photo",form.photo,form.finding==="不合格"?"现场照片（必填）":"现场照片（选填）"):""}</section><section class="panel"><span class="item-index">02 / 02</span><div class="title-line"><h2>防火门部位记录</h2>${tag("待复核","warn")}</div>${note("该部位的标准待核定。记录所见后交主管人工复核。","warn")}${field("observation","现场情况",form.observation,{type:"textarea"})}</section>`,
    actions:button(state.network==="offline"?"保存巡检，等待同步":"提交巡检","submit-patrol")};
}
function report(){
  const form=state.report;
  const active=state.admin.active["grading/report"];
  const hint=active?"按现场影响选择。园区分级示例 · "+active.version:"按现场影响选择，示例待园区核定。";
  const choices=model.grades.map(({name,key,example})=>`<label class="grade-option ${key}"><input type="radio" name="report-level" value="${name}" aria-labelledby="grade-${key}" aria-describedby="example-${key}${key==="critical"?" critical-action":""}" ${form.level===name?"checked":""}><span><span class="grade-name"><strong id="grade-${key}">${name}</strong>${key==="critical"?'<small id="critical-action">打开紧急联系</small>':""}</span><span class="grade-example" id="example-${key}">${esc(active?.values[key]||example)}</span></span></label>`).join("");
  const impact=form.level==="非常紧急"?note("请先按现场应急预案处置，可稍后补录。","bad")+link("查看紧急联系人","contacts"):form.level==="紧急"?note("建单后置顶并提醒处理人。","warn"):"";
  return {body:errors()+`<section class="panel grade-panel"><fieldset id="report-grade" tabindex="-1" aria-describedby="grade-help report-grade-error"><legend><h1>紧急程度</h1></legend><p class="hint" id="grade-help">${esc(hint)}</p><div class="grade-list">${choices}</div>${fieldErr("report-grade")}</fieldset>${impact}</section><section class="panel"><h2>现场信息</h2>${attached("report-photo",form.photo,"现场照片（必填）")}${field("report-type","问题类型",form.type,{options:["通行受阻","设施异常","环境问题","租户消防整改","其他问题"]})}${field("location","发生位置",form.location)}${field("description","问题描述",form.description,{type:"textarea"})}</section>`,
    actions:button(state.network==="offline"?"保存上报，等待同步":"提交上报","submit-report")};
}
function result(record){
  if(!model.seeRecord(state,record))return denied();
  const linked=state.tickets.filter(ticket=>ticket.record===record.id), synced=record.sync==="synced", isPatrol=record.kind==="巡检";
  const title=synced?(isPatrol?"巡检已同步":"上报已同步"):record.sync==="failed"?"照片上传失败":"已保存在本机";
  let body=pageHead(record.kind+"回执",title,record.place)+statusTag(syncName(record));
  if(!synced)body+=note(record.sync==="failed"?"现场内容仍在本机。重试会继续传这份记录。":"恢复网络后自动续传。此时尚未建单，服务端计时从建单开始。","warn");
  if(synced)body+=section("本次生成")+`<div class="panel result-top"><span class="summary-count">${linked.length}<small>条工单</small></span>${isPatrol?'<p class="hint">待复核项已随巡检记录交人工核对。</p>':""}</div>`+
    (linked.length?`<div class="group">${model.ordered(linked).map(ticket=>row(ticket.title,(ticket.level||"待主管核级")+" · "+ticket.id+" · "+ticket.stage+" · "+who(ticket.assignee),"ticket",ticket.id,"list")).join("")}</div>`:"");
  if(!isPatrol && record.level==="非常紧急" && state.role===record.author)body+=button("查看紧急联系人","contacts","","negative","phone");
  body+=section("现场记录")+`<div class="panel">${facts(recordFacts(record))}${record.photo?photo("现场照片",record.photo):""}</div>`;
  return {body,actions:synced?button("查看打印版","print",record.id,"","print"):state.network==="online"?button("重试同步","retry",record.id):button("返回我的记录","records","","")};
}
function recordFacts(record){
  const form=record.form;
  return [["上报人",who(record.author)],["采集时间",when(record.at)],["同步回执",record.received?when(record.received):"待同步"],
    ...(record.kind==="巡检"?[["点位打卡",when(form.checkAt)],["任务模板",record.template],["通道通行情况",form.finding+(form.note?" · "+form.note:"")],["防火门部位","待复核 · "+form.observation]]:[["问题类型",record.title],["描述",record.description],["紧急程度",record.level],...(form.gradeGuide?[["选级参考",form.gradeGuide]]:[])])];
}
function ticketList(){
  const all=ticketsHere(), list=all.filter(ticket=>filter==="全部"||ticket.stage===filter);
  return {body:pageHead("工单中心","我的工单","按当前演示身份展示可见范围。")+`<div class="filters" aria-label="按状态筛选">${["全部",...model.statuses].map(status=>`<button class="filter" data-act="filter" data-val="${status}" aria-pressed="${filter===status}">${status}</button>`).join("")}</div>`+(list.length?`<div class="group">${list.map(ticketRow).join("")}</div>`:`<div class="empty">当前筛选下暂无工单。${filter!=="全部"?link("查看全部","filter","全部"):""}</div>`)};
}
function timing(ticket){
  if(ticket.stopped) return "本段计时已停止";
  if(!ticket.deadline) return "时限待核定";
  const mins=Math.ceil((Date.parse(ticket.deadline)-Date.now())/60000);
  return mins>=0?"剩余 "+mins+" 分钟":"已超时 "+Math.abs(mins)+" 分钟";
}
function ticketFacts(ticket){
  return [["来源",ticket.source],["发生位置",ticket.place],["紧急程度",ticket.level||"待主管核级"],["上报人",who(ticket.author)],["处理人",who(ticket.assignee)],
    ["验收人",ticket.reviewer?who(ticket.reviewer):"待核定"],["处理计时",timing(ticket)],["本段截止",ticket.deadline?when(ticket.deadline):"待核定"],["派单快照",ticket.rule.version]];
}
function ticketEvidence(ticket){
  const after=!!ticket.result;
  const piece=(label,ref,description)=>`<div class="evidence-item"><h3>${esc(label)}</h3>${photo(label,ref,"evidence-photo",ticket.id)}<p>${esc(description)}</p></div>`;
  return section(after?"整改前后对照":"现场情况")+`<div class="panel evidence ${after?"paired":""}">${piece(sourceLabel(ticket),ticket.photo,ticket.description)}${after?piece("处理结果",ticket.resultPhoto,ticket.result):""}</div>`;
}
function ticketPage(ticket){
  if(!model.seeTicket(state,ticket))return denied();
  let body=pageHead(ticket.id,ticket.title,ticket.place)+statusTag(ticket.stage)+(!ticket.assignee?note("未匹配有效处理人。主管待分配队列已收到提醒。","warn"):"")+ticketEvidence(ticket)+section("工单信息")+`<div class="panel">${facts(ticketFacts(ticket))}</div>`;
  if(ticket.stage==="待验收" && state.role===ticket.handlerId)body+=note("你是本单处理人，需由另一名获授权人员验收。","warn");
  if(ticket.stage==="待验收" && !ticket.reviewer){
    body+=note("独立验收人待指定。本单保留在待验收队列。","warn");
    if(state.role==="supervisor")body+=button("指定已授权的独立验收人","pick-reviewer",ticket.id,"","shield");
  }
  if(ticket.notice && state.role==="supervisor")body+=section("整改文书")+`<div class="group">${row("整改通知书",ticket.notice.state,"notice",ticket.id)}</div>`;
  if(state.role==="supervisor" && ["待处理","处理中"].includes(ticket.stage))body+=section("主管操作")+`<div class="button-row">${button(ticket.assignee?"改派":"分配处理人","assign",ticket.id,"")}${button("提前升级","escalate",ticket.id,"")}</div>`;
  body+=section("操作时间线")+`<div class="panel">${timeline(ticket.events)}</div>`;
  let actions="";
  if(model.mayHandle(state,ticket))actions=ticket.stage==="待处理"?button("接单处理","accept",ticket.id):button("填写处理结果","handle",ticket.id);
  if(model.mayReview(state,ticket))actions=button("进入独立验收","review",ticket.id);
  return {body,actions};
}
function workForm(ticket,reviewing){
  if(!(reviewing?model.mayReview(state,ticket):(model.mayHandle(state,ticket)&&ticket.stage==="处理中"))) return denied();
  const draft=ticket.noteDrafts[state.role]||{};
  let body=pageHead(ticket.id,reviewing?"独立验收":"填写处理结果",ticket.title+" · "+ticket.place)+errors()+ticketEvidence(ticket);
  body+=`<div class="panel">${field("work-note",reviewing?"验收意见":"处理说明",draft.note||"",{type:"textarea",hint:reviewing?"驳回时请写明需要返工的地方。":"说明现场如何处理。"})}${reviewing?"":attached("work-photo",draft.photo,"结果照片（必填）")}</div>`;
  return {body,actions:reviewing?`<div class="button-row">${button("驳回返工","reject",ticket.id,"negative")}${button("验收通过","pass",ticket.id)}</div>`:button("提交给验收人","deliver",ticket.id)};
}
function denied(){return {body:pageHead("权限范围","当前身份无权操作")+note("请返回本岗位的工作台。需要调整权限时，由管理员核对。","warn"),actions:button("返回工作台","home")};}

function recordsPage(){
  const recs=state.records.filter(record=>model.seeRecord(state,record));
  const drafts=[];
  if(state.role==="patrol" && state.patrol.started && !currentPatrol())drafts.push(row("公共区域巡检","本机草稿 · 继续填写","start","","clipboard"));
  if(state.role==="patrol" && (state.report.photo||state.report.description||state.report.type||state.report.location||state.report.level))drafts.push(row("随手拍草稿","本机草稿 · 继续填写","report","","camera"));
  const reviewScope=state.role==="supervisor";
  return {body:pageHead("记录与同步",reviewScope?"巡检与上报记录":"我的记录",reviewScope?"可查看演示范围内已同步的记录。":"同一台设备上的草稿、同步回执和关联工单。")+
    (drafts.length?section("继续填写")+`<div class="group">${drafts.join("")}</div>`:"")+section("提交记录")+
    (recs.length?`<div class="group">${recs.map(record=>row(record.kind==="巡检"?"公共区域巡检":record.title,syncName(record)+" · "+when(record.at)+" · "+record.place,"result",record.id,record.kind==="巡检"?"clipboard":"camera")).join("")}</div>`:`<p class="empty">暂无提交记录。${state.role==="patrol"?"完成一项巡检或随手拍后，可在这里查看。":""}</p>`)};
}
function mine(){
  const entries=[];
  if(PatrolManagement.available(state.role))entries.push(row("管理后台",state.role==="admin"?"企业接入、员工岗位与变更记录":"岗位配置、待审事项与生效版本","admin","","sliders"));
  if(["patrol","handler","relief","review","supervisor"].includes(state.role))entries.push(row("我的记录","巡检、随手拍与同步回执","records","","book"),row("我的工单","处理与验收进度","tickets","","list"));
  return {body:pageHead("个人中心","我的")+'<div class="panel"><div class="inline">'+icon("badge")+'<h2>'+esc(who(state.role))+'</h2></div><p class="hint">演示企业 · 已绑定岗位</p></div><div class="group">'+entries.join("")+'</div>'+section("企业身份")+facts([["所属企业","演示企业"],["岗位来源","演示白名单绑定"]])+link("退出演示登录","logout")};
}
function loginPage(){
  return {body:pageHead("员工入口","企业微信登录","通过企业微信识别所属企业及已绑定的工作岗位。")+errors()+`<div class="panel">${field("login-case","演示授权结果",loginCase,{options:[["ok","已授权且已绑定"],["enterprise","子公司尚未关联"],["unbound","员工岗位待核对"]]})}</div>`,actions:button("模拟企业微信登录","login-submit","","primary","badge")};
}
const ruleChoices={
  issueScope:["示例范围内全部事项","巡检","随手拍"],areaScope:["示例范围内全部点位","一层 · 东侧通道","一层 · 西侧通道"],
  first:["条线首接岗（候选）","当班首接岗（演示）"],grade:["一般","紧急"],handler:[["handler","当班处理人"],["relief","替班处理人"]],
  backup:[["handler","当班处理人"],["relief","替班处理人"]],reviewer:[["review","独立验收人"]],next:["条线主管","值班主管"],terminal:["业务负责人","物业经理"]
};
function mayEditRule(draft){
  if(!state.signed || !draft || draft.status==="待业务负责人确认")return false;
  const preparing=draft.preparedBy==="admin" && !draft.handedOff;
  return preparing?state.role==="admin":state.role==="supervisor";
}
function ruleHints(id,draft){
  if(draft.edited.includes(id))return who(draft.fieldActors?.[id] || "supervisor")+"已修改";
  return id==="first"?"AI 建议 · 来源《物业部员工名单与通知流程》":"待核定 · 按现场资料补齐";
}
function rulePage(){
  if(!PatrolManagement.canSee("dispatch"))return denied();
  const cfg=state.config,draft=cfg.draft,editing=mayEditRule(draft);
  let body=pageHead("表 A / B / C","派单与验收规则","按事项、点位与分级核对首接、处理和独立验收岗位。")+errors(),actions="";
  for(const [version,status] of [[cfg.active,"已启用"],[cfg.approved,"已确认待生效"]]){
    if(version)body+=note(version.version+" · "+version.values.effective+" · "+status,"good");
  }
  if(!draft){
    body+=note("AI 依据通知流程和应急预案预填岗位候选。具体人员、时限和生效日期由主管核对。");
    const version=cfg.approved || cfg.active;
    if(version)body+=section("已确认版本字段")+'<div class="panel">'+facts(Object.entries(version.values).map(([id,value])=>[model.ruleFields[id],model.roles[value]||value]))+'</div>'+
      (version.changes.length?section("逐项修改")+'<div class="panel">'+timeline(version.changes)+'</div>':"");
    if(["admin","supervisor"].includes(state.role) && !cfg.approved)actions=button(cfg.active?"新建修订草稿":"AI 生成默认流程草稿","generate-rule");
  }else{
    body+=tag(draft.status,"warn")+note("依据《物业部员工名单与通知流程》《应急预案及处置流程》。未核定字段可保存草稿。");
    const blocks=[["适用范围",["issueScope","areaScope","grade"]],["派单与替班",["first","handler","backup","reviewer"]],["时限与升级",["hours","rework","reminder","next","terminal","effective"]]];
    body+=blocks.map(([title,keys])=>section(title)+'<div class="panel">'+keys.map(id=>field("rule-"+id,model.ruleFields[id],draft.values[id],{options:ruleChoices[id],type:id==="effective"?"date":ruleChoices[id]?"text":"number",disabled:!editing,hint:ruleHints(id,draft)})).join("")+'</div>').join("");
    if(editing)actions='<div class="button-row">'+button("保存草稿","save-rule","","")+(state.role==="admin"?button("移交主管复核","handoff-rule"):button("提交负责人确认","propose-rule"))+'</div>';
    if(state.role==="owner" && draft.status==="待业务负责人确认")actions='<div class="button-row">'+button("退回修改","return-rule","","")+button("确认规则版本","approve-rule")+'</div>';
    if(draft.changes.length)body+=section("草稿修改记录")+'<div class="panel">'+timeline(draft.changes)+'</div>';
  }
  if(cfg.history.length)body+=section("版本记录")+'<div class="panel">'+timeline(cfg.history)+'</div>';
  return {body,actions};
}
function noticePage(ticket){
  if(state.role!=="supervisor" || !ticket?.notice)return denied();
  const doc=ticket.notice, editable=doc.state==="待审核草稿";
  return {body:pageHead(ticket.id,"整改通知书","适用范围 · 租户消防整改")+tag(doc.state,editable?"warn":"good")+errors()+section("审核资料")+`<div class="panel">${facts([["模板快照",doc.version+"（已审核示例）"],["现场问题",ticket.description],["关联工单",ticket.id]])}${field("notice-recipient","下发对象",doc.recipient,{disabled:!editable,options:["示例承租方"]})}${field("notice-due","整改期限",doc.due,{disabled:!editable,type:"date"})}${field("notice-checker","复查人",doc.checker,{disabled:!editable,options:["演示复查岗"]})}<label class="checkline"><input type="checkbox" id="notice-checked" data-field="notice-checked" ${doc.checked?"checked":""} ${editable?"":"disabled"}>我已核对事实、责任归属和签署方式</label>${fieldErr("notice-checked")}</div>`+note("原型只在本机记录演示下发。签收状态由后续签收凭证更新。"),actions:editable?button("审核并模拟下发","issue-notice",ticket.id):""};
}
function manageTicket(ticket,escalating){
  if(!model.seeTicket(state,ticket)||state.role!=="supervisor"||!["待处理","处理中"].includes(ticket.stage))return denied();
  const draft=ticket.noteDrafts[escalating?"escalate":"assign"]||{};
  const grading=!escalating&&!ticket.level?field("assign-grade","主管核定分级",draft.grade||"",{options:["一般","紧急"]}):"";
  return {body:pageHead(ticket.id,escalating?"提前升级":"分配处理人",ticket.title)+errors()+`<div class="panel">${grading}${escalating?facts([["上一级岗位",ticket.rule.next||"待核定"],["终级抄送",ticket.rule.terminal||"待核定"]]):field("assign-to","新处理人",draft.to||"",{options:["handler","relief"].filter(role=>role!==ticket.assignee).map(role=>[role,who(role)])})}${field("manage-reason",escalating?"升级原因":"分配或改派原因",draft.reason||"",{type:"textarea"})}</div>`+note("此次操作沿用原处理截止时间，并追加时间线记录。"),actions:button(escalating?"确认提前升级":"确认分配",escalating?"send-escalation":"send-assign",ticket.id)};
}
const pendingChecks=record=>record.kind==="巡检"?[...(record.form.finding==="待复核"?["channel"]:[]),"door"]:[];
const checkName=item=>item==="door"?"防火门部位记录":"通道通行情况";
function observedBlock(record){
  if(record.sync!=="synced" || !pendingChecks(record).length)return "";
  return section("人工复核")+pendingChecks(record).map(item=>{
    const review=record.reviews?.[item],sub=review?review.result+" · "+review.reason:"等待主管核对现场事实";
    return `<div class="panel"><h3>${checkName(item)}</h3><p class="hint wrap">${esc(sub)}</p>${!review&&state.role==="supervisor"?link("填写复核意见","observe",item):""}</div>`;
  }).join("");
}
function printContent(record){
  const linked=state.tickets.filter(ticket=>ticket.record===record.id);
  let body=pageHead("演示记录 · "+record.kind,record.kind==="巡检"?"巡检记录单":"随手拍记录单",record.place)+facts(recordFacts(record))+(record.photo?photo("上报现场照片",record.photo,"print-photo"):"");
  for(const item of pendingChecks(record)){
    const review=record.reviews?.[item];
    body+=section(checkName(item)+" · 人工复核")+(review?facts([["复核人",who(review.actor)],["时间",when(review.at)],["现场意见",review.result+" · "+review.reason]])+(review.photo?photo("复核照片",review.photo,"print-photo"):""):"待人工复核");
  }
  body+=section("关联工单 · "+linked.length);
  for(const ticket of linked){
    body+=`<div class="print-item"><h3>${esc(ticket.id+" · "+ticket.title+" · "+ticket.stage)}</h3>${facts(ticketFacts(ticket))}${ticket.result?`<p>${esc(ticket.result)}</p>`:""}${ticket.resultPhoto?photo("处理结果照片",ticket.resultPhoto,"print-photo"):""}</div>`+timeline(ticket.events);
  }
  if(record.form.contacts?.length)body+=section("紧急联络留痕")+timeline(record.form.contacts);
  const policy=record.recordPolicy;
  body+=section("留存与签名")+facts([["保存年限",policy?policy.years+" 年":"待责任人核定"],["签名形式",policy?policy.signature:"待核定，预留纸面签名位"],["记录配置",policy?.version || "采集时尚未核定"]]);
  return body+(policy?.signature==="电子签名"?'<p class="hint">电子签名凭证待归档。</p>':'<div class="print-sign">记录人 __________　复核人 __________</div>');
}
function printPage(record){
  if(!model.seeRecord(state,record)||record.sync!=="synced")return denied();
  return {body:`<div class="panel">${printContent(record)}</div>`,actions:button("打开打印对话框","system-print",record.id,"primary","print")};
}
function page(){
  const ticket=getTicket(route.id),record=getRecord(route.id);
  switch(route.name){
    case "home":return home();
    case "patrol":return state.role==="patrol"?patrol():denied();
    case "report":return state.role==="patrol"?report():denied();
    case "result":{const view=result(record);if(model.seeRecord(state,record))view.body+=observedBlock(record);return view;}
    case "tickets":return ticketList();
    case "ticket":return ticketPage(ticket);
    case "handle":return workForm(ticket,false);
    case "review":return workForm(ticket,true);
    case "mine":return mine();
    case "records":return recordsPage();
    case "login":return loginPage();
    case "config":
    case "admin":return PatrolManagement.overview();
    case "rule":return rulePage();
    case "bundle":return PatrolManagement.modulePage(route.id);
    case "admin-form":return PatrolManagement.formPage(route.id);
    case "dashboard":return PatrolManagement.dashboardPage();
    case "assign":return manageTicket(ticket,false);
    case "escalate":return manageTicket(ticket,true);
    case "notice":return noticePage(ticket);
    case "print":return printPage(record);
    default:return denied();
  }
}
function render(){
  model.activateReady(state);
  const root=["home","tickets","mine","login"].includes(route.name),online=state.network==="online";
  const managementHome=["admin","config"].includes(route.name);
  const view=page(),guideText=managementHome?(approvalGuides[state.role] || guide[state.role==="admin"?"admin":"config"]):(guide[route.name]||fallbackGuide);
  el("app-bar").innerHTML=`<div class="app-side">${root?icon(route.name==="login"?"lock":"clipboard"):`<button class="icon-button" aria-label="返回上一级" data-act="back">${icon("back")}</button>`}<span>${root&&route.name==="home"?"物业巡检":pageTitles[route.name]}</span></div><span class="network ${online?"":"off"}">${icon(online?"cloud":"offline",true)}${online?"在线":"离线"}</span>`;
  el("screen").innerHTML=view.body;
  PatrolPhotos.hydrate(el("screen"));
  const printing=route.name==="print"?getRecord(route.id):null;
  el("printout").innerHTML=model.seeRecord(state,printing)&&printing.sync==="synced"?printContent(printing):"";
  if(printing)PatrolPhotos.hydrate(el("printout"));
  el("action-bar").innerHTML=view.actions||"";el("action-bar").hidden=!view.actions;
  el("tabbar").hidden=!["home","tickets","mine"].includes(route.name)||!state.signed;
  el("tabbar").innerHTML=[["home","home","工作台"],["tickets","list","工单"],["mine","person","我的"]].map(([id,glyph,label])=>`<button data-act="tab" data-val="${id}" ${route.name===id?'aria-current="page"':""}>${icon(glyph)}${label}</button>`).join("");
  el("scene-nav").innerHTML=scenes();
  const scene=activeScene();
  const previewHash=["config","admin"].includes(scene)?"#admin":scene==="dashboard"?"#dashboard":"#home";
  if(previewHash==="#home")miniappIdentity={role:state.role,signed:state.signed};
  for(const entry of el("preview-nav").querySelectorAll("a")){
    if(entry.hash===previewHash)entry.setAttribute("aria-current","location");
    else entry.removeAttribute("aria-current");
  }
  el("page-notes").innerHTML=`<h2>${guideText[0]}</h2><p>${guideText[1]}</p><div class="note-row">${icon("eye",true)}<span>${guideText[2]}</span></div><div class="note-row">${icon("flags",true)}<span>${guideText[3]}</span></div><hr><div class="rail-heading">演示环境</div>${facts([["当前身份",state.signed?who(state.role):"未登录"],["网络",online?"在线":"离线"],["数据","本机演示数据"]])}<button class="subtle" data-act="settings">调整演示设置</button>`;
}

function refresh(act="",value=""){
  const offset=el("screen").scrollTop;render();el("screen").scrollTop=offset;
  if(act)Array.from(el("screen").querySelectorAll("[data-act]")).find(node=>node.dataset.act===act && (node.dataset.val||"")===value)?.focus({preventScroll:true});
}
function openSheet(type,title,body){
  if(!el("sheet").open)focusBefore=document.activeElement;
  el("sheet").classList.toggle("settings-sheet",type==="settings");el("sheet-body").innerHTML=`<div class="sheet-inner"><div class="sheet-head"><h2 id="sheet-title">${esc(title)}</h2><button aria-label="关闭面板" class="icon-button" data-act="close-sheet">${icon("close")}</button></div>${body}</div>`;
  if(!el("sheet").open)el("sheet").showModal();
  el("sheet-title").tabIndex=-1;el("sheet-title").focus();
}
function closeSheet(){
  if(el("sheet").open)el("sheet").close();
  const discarded=observationDraft?.photo;observationDraft=null;releaseUnusedPhoto(discarded);
  if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});
}
function contactLog(text){
  const record=route.name==="result"?getRecord(route.id):null;
  const form=record?.kind==="随手拍" && record.author===state.role?record.form:state.report;
  form.contacts.push(model.event("patrol",text));persist();
}
function contactReady(title){
  return !!PatrolManagement.contact(title) || (state.configuredContact && ["条线主管","园区应急热线"].includes(title));
}
function contacts(log=true){
  model.activateReady(state);
  if(log)contactLog("打开紧急联系面板");
  const entries=["条线主管","值班或替班主管","园区应急热线"].map(title=>{
    const version=PatrolManagement.contact(title), ready=contactReady(title);
    const summary=version?'<p class="hint">'+esc(version.values.contact+" · "+version.values.phone+" · "+version.version)+'</p>':"";
    const actions=ready?'<div class="button-row">'+link("模拟打开拨号界面","dial",title)+link("模拟复制号码","copy",title)+'</div>':"";
    return '<div class="panel"><div class="title-line"><strong>'+title+'</strong>'+tag(ready?"已配置 · 演示":"未配置",ready?"good":"warn")+'</div>'+summary+actions+'</div>';
  }).join("");
  openSheet("contacts","紧急联系",note("请先按现场应急预案处置。可在离线时查看最近生效的联系人。","bad")+entries+button("返回上报记录","close-sheet","",""));
}
function settings(){
  const roleOptions=Object.entries(model.roles).map(([id,title])=>[id,title]);
  openSheet("settings","演示设置",`<div class="settings">${note("这里控制评审样例。正式小程序由企业微信识别身份。")}<section>${field("demo-role","演示身份",state.role,{options:roleOptions})}${field("demo-network","网络",state.network,{options:[["online","在线"],["offline","离线"]]})}${field("demo-routing","建单条件",state.routing,{options:[["match","匹配到已启用的演示规则"],["nomatch","没有在岗处理人"],["draft","仅有未确认草稿"]]})}<label class="checkline"><input id="demo-fail" type="checkbox" ${state.failOnce?"checked":""}>模拟下一次照片上传失败</label><label class="checkline"><input id="demo-contact" type="checkbox" ${state.configuredContact?"checked":""}>模拟主管和应急热线已配置</label>${button("应用演示设置","apply-settings")}</section><section>${section("跳转到评审场景")}<div class="scene-list">${scenes()}</div></section></div>`);
}
function applySettings(){
  const role=el("demo-role").value,network=el("demo-network").value,routing=el("demo-routing").value;
  if(!model.roles[role]||!["online","offline"].includes(network)||!["match","nomatch","draft"].includes(routing))return;
  const oldRole=state.role,oldNetwork=state.network;
  state.role=role;state.network=network;state.routing=routing;state.failOnce=el("demo-fail").checked;state.configuredContact=el("demo-contact").checked;
  if(network==="online" && (oldNetwork==="offline" || role!==oldRole))state.records.filter(record=>record.sync==="queued" && record.author===role).forEach(record=>model.sync(state,record));
  closeSheet();persist();errorMap={};
  if(role!==oldRole && state.signed){
    trail=[];filter="全部";
    if(["ticket","review","handle","assign","escalate","notice"].includes(route.name)&&model.seeTicket(state,getTicket(route.id)))navigate("ticket",route.id,true);
    else if(["admin","config","rule","bundle","admin-form"].includes(route.name) && PatrolManagement.available(role)){
      const moduleId=route.name==="rule"?"dispatch":route.id.split("/")[0];
      if(moduleId && PatrolManagement.canSee(moduleId))navigate(route.name,route.id,true);
      else navigate(role==="supervisor"?"config":"admin","",true);
    }
    else if(["result","print"].includes(route.name)&&model.seeRecord(state,getRecord(route.id)))navigate(route.name,route.id,true);
    else navigate("home","",true);
  }else refresh();
  say("已应用演示设置");
}
function jumpScene(name){
  if(!sceneDefs.some(([id])=>name===id))return;
  closeSheet();const previous=getTicket(route.id);
  const roles={home:"patrol",records:"patrol",report:"patrol",handle:"handler",review:"review",config:"supervisor",admin:"admin",login:"patrol"};
  state.role=roles[name];state.signed=name!=="login";filter="全部";persist();
  if(name==="handle"||name==="review"){
    const allowed=ticket=>name==="review"?model.mayReview(state,ticket):model.mayHandle(state,ticket);
    const target=previous&&allowed(previous)?previous:ticketsHere().find(allowed);
    if(target)navigate("ticket",target.id,true);else navigate("tickets","",true);
  }else navigate(name,"",true);
}
function updateInput(target){
  const id=target.dataset.field;if(!id||id.startsWith("demo-"))return;
  if(PatrolManagement.update(target))return;
  const val=target.value,ticket=getTicket(route.id);
  if(id==="login-case"){loginCase=val;return;}
  if(route.name==="patrol" && state.role==="patrol"){
    if(id==="patrol-note")state.patrol.note=val;
    if(id==="observation")state.patrol.observation=val;
    const meter=el("screen").querySelector(".progress span"),label=el("screen").querySelector(".spread .tag");
    if(meter && label){const count=filledChecks();meter.style.width=(count*50)+"%";label.textContent="已填 "+count+"/2";}
  }else if(route.name==="report" && state.role==="patrol"){
    const key=({"report-type":"type",location:"location",description:"description"})[id];if(key)state.report[key]=val;
  }else if(["handle","review"].includes(route.name)&&ticket && (model.mayHandle(state,ticket)||model.mayReview(state,ticket))){
    if(id==="work-note"){ticket.noteDrafts[state.role]??={};ticket.noteDrafts[state.role].note=val;}
  }else if(route.name==="rule" && mayEditRule(state.config.draft)){
    const key=id.slice(5),draft=state.config.draft;
    if(draft&&Object.hasOwn(model.ruleFields,key)&&draft.values[key]!==val){
      draft.values[key]=val;if(!draft.edited.includes(key))draft.edited.push(key);
      draft.fieldActors??={};draft.fieldActors[key]=state.role;
      draft.status=state.role==="admin"?"管理员准备中":"主管修改中";const help=el(id+"-help");if(help)help.textContent=ruleHints(key,draft);
    }
  }else if(["assign","escalate"].includes(route.name) && state.role==="supervisor" && ticket){
    const draft=ticket.noteDrafts[route.name]??={};
    if(id==="assign-to")draft.to=val;if(id==="assign-grade")draft.grade=val;if(id==="manage-reason")draft.reason=val;
  }else if(route.name==="notice" && state.role==="supervisor" && ticket?.notice?.state==="待审核草稿"){
    const name=id.slice(7);if(["recipient","due","checker","checked"].includes(name))ticket.notice[name]=name==="checked"?target.checked:val;
  }
  persist();
}
function submitForm(isPatrol){
  if(state.role!=="patrol" || route.name!==(isPatrol?"patrol":"report"))return;
  if(photoBusy(isPatrol?state.patrol:state.report))return;
  const map={};
  if(isPatrol){
    const form=state.patrol;if(!form.checkAt)return;
    if(!form.finding)map.finding="请选择通道通行情况的检查结果";
    if(["不合格","待复核"].includes(form.finding) && !form.note.trim())map["patrol-note"]="请写明通道现场情况";
    if(form.finding==="不合格" && !form.photo)map["patrol-photo"]="请补充异常现场照片";
    if(!form.observation.trim())map.observation="请填写防火门部位的现场情况";
  }else{
    const form=state.report;
    if(!model.grades.some(grade=>grade.name===form.level))map["report-grade"]="请按现场影响选择紧急程度";
    if(!form.photo)map["report-photo"]="请添加现场照片";
    if(!form.type)map["report-type"]="请选择问题类型";
    if(!form.location.trim())map.location="请填写发生位置";
    if(!form.description.trim())map.description="请填写问题描述";
    if(form.level==="非常紧急" && !form.contacts.length){contacts();return;}
  }
  if(Object.keys(map).length){invalid(map);return;}
  const record=model.submitRecord(state,isPatrol?"巡检":"随手拍");if(!record)return;
  persist();trail=[{name:"records",id:""}];route={name:"result",id:record.id};errorMap={};render();el("screen").scrollTop=0;el("screen").focus({preventScroll:true});say(syncName(record));
}
function performTicket(action,ticket){
  if(!ticket)return;
  const draft=ticket.noteDrafts[state.role]||{},map={};
  if(action==="deliver" && photoBusy(draft))return;
  if(action==="deliver" && !draft.note?.trim())map["work-note"]="请填写处理说明";
  if(action==="deliver" && !draft.photo)map["work-photo"]="请添加结果照片";
  if(action==="reject" && !draft.note?.trim())map["work-note"]="请写明驳回原因";
  if(Object.keys(map).length){invalid(map);return;}
  if(model.stepTicket(state,ticket,action,draft.note||"",draft.photo)){
    persist();if(route.name!=="ticket")trail=trail.filter(item=>item.name!=="ticket"&&item.name!=="handle"&&item.name!=="review");
    if(!trail.length)trail=[{name:"tickets",id:""}];route={name:"ticket",id:ticket.id};errorMap={};render();el("screen").scrollTop=0;el("screen").focus({preventScroll:true});say("工单"+ticket.stage);
  }
}
function logRule(draft){
  const before=draft.savedValues||model.newRule().values, changes=[];
  for(const [id,value] of Object.entries(draft.values)){
    if(before[id]===value)continue;
    const change={label:model.ruleFields[id],before:model.roles[before[id]]||before[id]||"待填",after:model.roles[value]||value||"待填"};
    changes.push(change);
    draft.changes.push(model.event(state.role,change.label+"由「"+change.before+"」改为「"+change.after+"」"));
  }
  draft.savedValues={...draft.values};
  return changes;
}
function validateRule(draft){
  const map={},values=draft.values;
  for(const [id,label] of Object.entries(model.ruleFields))if(!values[id]?.trim())map["rule-"+id]="请核定"+label;
  if(values.first==="条线首接岗（候选）")map["rule-first"]="请核定实际首接岗位";
  if(values.handler && values.backup===values.handler)map["rule-backup"]="请指定不同的替班人";
  if(values.reviewer && [values.handler,values.backup].includes(values.reviewer))map["rule-reviewer"]="请选择处理人与替班人以外的独立验收人";
  for(const id of ["hours","rework"])if(values[id] && (!(Number(values[id])>0)||!Number.isFinite(Date.now()+Number(values[id])*3600000)||Number(values[id])*3600000>8e15))map["rule-"+id]="请输入有效的正数时长";
  if(values.reminder && (Number(values.reminder)<0 || Number(values.reminder)>=Number(values.hours)*60))map["rule-reminder"]="提前提醒应在处理时限以内，可填 0";
  return map;
}
function ruleAction(act){
  if(!PatrolManagement.canSee("dispatch") || route.name!=="rule")return;
  const cfg=state.config,draft=cfg.draft;
  if(act==="generate-rule" && ["supervisor","admin"].includes(state.role) && !draft && !cfg.approved){
    cfg.draft=model.newRule();
    cfg.draft.preparedBy=state.role;
    if(cfg.active){
      Object.assign(cfg.draft.values,{issueScope:"示例范围内全部事项",areaScope:"示例范围内全部点位"},cfg.active.values);
      cfg.draft.savedValues={...cfg.draft.values};cfg.draft.edited=Object.keys(cfg.draft.values);cfg.draft.status="修订草稿";
    }
    cfg.history.push(model.event(state.role,cfg.active?"从已启用版本创建修订草稿":"按通知流程和应急预案生成岗位级 AI 草稿"));
  }else if(["save-rule","handoff-rule","propose-rule"].includes(act) && mayEditRule(draft)){
    if((act==="handoff-rule" && state.role!=="admin") || (act==="propose-rule" && state.role!=="supervisor"))return;
    if(act==="propose-rule"){
      const map=validateRule(draft);if(Object.keys(map).length){invalid(map);return;}
      draft.status="待业务负责人确认";
    }else if(act==="handoff-rule"){draft.handedOff=true;draft.status="待主管复核";}
    else draft.status="已保存草稿";
    cfg.draftSequence=(cfg.draftSequence||0)+1;
    cfg.history.push({...model.event(state.role,draft.status),version:"草稿 "+cfg.draftSequence,effective:draft.values.effective,changes:logRule(draft)});
  }else if(["approve-rule","return-rule"].includes(act) && state.role==="owner" && draft?.status==="待业务负责人确认"){
    if(act==="return-rule"){draft.status="退回修改";cfg.history.push(model.event("owner","已退回主管修改"));}
    else{
      const map=validateRule(draft);if(Object.keys(map).length){invalid(map);return;}
      cfg.sequence=(cfg.sequence||1)+1;draft.version="演示规则 "+cfg.sequence;draft.status="已确认";
      cfg.approved=structuredClone(draft);cfg.draft=null;cfg.history.push({...model.event("owner","确认"+draft.version),version:draft.version,effective:draft.values.effective});model.activateReady(state);
    }
  }else return;
  errorMap={};persist();refresh();say(cfg.draft?.status||"规则已确认");
}
function reviewObservation(item){
  const record=getRecord(route.id);if(!record||state.role!=="supervisor"||!pendingChecks(record).includes(item)||record.reviews?.[item])return;
  observationDraft={photo:false};
  openSheet("observe","人工复核 · "+checkName(item),note("按现场事实记录意见。部位标准仍待责任人核定。","warn")+
    field("observed-result","复核结果","",{options:["留存意见","确认现场异常"]})+field("observed-note","复核意见","",{type:"textarea"})+
    attached("observed-photo",false,"复核现场照片")+`<p id="observed-error" class="err" role="alert"></p>`+button("保存复核意见","save-observation",item));
}
function applyAction(act,value,target){
  const ticket=getTicket(value||route.id);
  if(act.startsWith("mg-")){PatrolManagement.operate(act,value);return;}
  if(["home","tickets","records","mine","report","config","admin","rule","dashboard"].includes(act)){navigate(act);return;}
  if(["ticket","handle","review","result","print","notice","bundle","admin-form","assign","escalate"].includes(act)){navigate(act,value);return;}
  if(["accept","deliver","reject","pass"].includes(act)){performTicket(act,ticket);return;}
  if(["generate-rule","save-rule","handoff-rule","propose-rule","return-rule","approve-rule"].includes(act)){ruleAction(act);return;}
  switch(act){
    case "retry-save":persist();break;
    case "settings":settings();break;
    case "apply-settings":applySettings();break;
    case "dashboard-range":
      if(route.name==="dashboard" && PatrolManagement.setDashboardRange(value)){refresh(act,value);say(value==="7"?"已切换到近 7 天演示数据":"已切换到近 30 天演示数据");}
      break;
    case "close-sheet":closeSheet();break;
    case "scene":jumpScene(value);break;
    case "tab":filter="全部";navigate(value,"",true);break;
    case "back":back();break;
    case "start":
      if(state.role!=="patrol")break;
      if(currentPatrol())navigate("result",state.patrol.id);
      else{state.patrol.started||=model.now();persist();navigate("patrol");}break;
    case "check-in":
      if(route.name==="patrol" && state.role==="patrol"){state.patrol.checkAt||=model.now();persist();refresh();say("点位已打卡");}break;
    case "finding":
      if(state.role==="patrol"){state.patrol.finding=value;delete errorMap.finding;if(value==="合格")delete errorMap["patrol-note"];if(value!=="不合格")delete errorMap["patrol-photo"];persist();refresh(act,value);}break;
    case "view-photo":showPhoto(value,target.dataset.caption);break;
    case "close-photo":el("photo-viewer").close();break;
    case "pick-photo":if(photoDraft(value))el(value+"-file").click();break;
    case "sample-photo":
    case "remove-photo":{
      const draft=photoDraft(value);
      if(!draft)break;
      pendingPhotos.delete(draft);
      try{storePhoto(value,draft,act==="sample-photo"?sampleFor(value):false);}
      catch(error){el(value+"-error").textContent=error.message;}
      break;
    }
    case "contacts":contacts();break;
    case "dial":
      if(!contactReady(value))break;contactLog("点击"+value+"的拨号入口（演示）");
      openSheet("dial","系统拨号界面示意",note(value+" · 由本人选择是否拨打。")+button("模拟打开成功，返回","dial-ok",value)+link("模拟拨号权限被拒绝","dial-refused",value));break;
    case "dial-ok":contactLog(value+"拨号界面已打开（演示接口结果）");contacts(false);break;
    case "dial-refused":contactLog(value+"拨号权限被拒绝（演示接口结果）");openSheet("refused","拨号权限被拒绝",note("可复制当前生效号码，按现场预案联系。","warn")+button("模拟复制号码","copy",value));break;
    case "copy":if(contactReady(value)){contactLog("选择复制"+value+"号码（演示）");contacts(false);say("已记录模拟复制操作");}break;
    case "submit-patrol":submitForm(true);break;
    case "submit-report":submitForm(false);break;
    case "retry":{const record=getRecord(value);if(model.seeRecord(state,record)){model.sync(state,record);persist();refresh();say(syncName(record));}break;}
    case "filter":filter=value;refresh(act,value);break;
    case "logout":state.signed=false;persist();navigate("login","",true);break;
    case "login-submit":
      if(loginCase!=="ok"){invalid({"login-case":loginCase==="enterprise"?"所属企业尚未关联，请联系本企业企微管理员":"员工岗位尚未绑定，请联系小程序管理员核对"});break;}
      state.signed=true;persist();navigate("home","",true);break;
    case "system-print":{const rec=getRecord(value);if(model.seeRecord(state,rec)&&rec.sync==="synced"){
      const output=el("printout");output.innerHTML=printContent(rec);
      PatrolPhotos.hydrate(output).then(()=>Promise.allSettled(Array.from(output.querySelectorAll("img[src]"),img=>img.decode()))).then(()=>{
        if(route.name==="print" && route.id===value && model.seeRecord(state,rec))window.print();
      });
    }break;}
    case "send-assign":
    case "send-escalation":{
      if(!ticket||state.role!=="supervisor"||!["待处理","处理中"].includes(ticket.stage))break;
      const assigning=act==="send-assign",draft=ticket.noteDrafts[assigning?"assign":"escalate"]||{},map={};
      if(assigning&&!draft.to)map["assign-to"]="请选择新处理人";
      if(assigning&&!ticket.level&&!draft.grade)map["assign-grade"]="请先核定工单分级";
      if(!draft.reason?.trim())map["manage-reason"]="请填写操作原因";
      if(!assigning&&(!ticket.rule.next||!ticket.rule.terminal))map["manage-reason"]="升级路径待核定，请由主管按已核定流程跟进";
      if(Object.keys(map).length){invalid(map);break;}
      if(assigning){if(!model.assign(state,ticket,draft.to,draft.reason,draft.grade||ticket.level))break;}
      else ticket.events.push(model.event("supervisor","提前升级至"+ticket.rule.next+"，抄送"+ticket.rule.terminal+" · "+draft.reason));
      delete ticket.noteDrafts[assigning?"assign":"escalate"];persist();back();break;
    }
    case "pick-reviewer":{
      if(state.role!=="supervisor"||ticket?.stage!=="待验收"||ticket.reviewer)break;
      openSheet("reviewer","指定独立验收人",note("此演示候选已获独立验收授权，按本单实际处理人排除冲突。")+field("review-candidate","验收候选","",{options:[["review","独立验收人"]]})+`<p id="candidate-error" class="err" role="alert"></p>`+button("确认指定","save-reviewer",ticket.id));break;
    }
    case "save-reviewer":{
      if(state.role!=="supervisor"||ticket?.stage!=="待验收"||ticket.reviewer)break;
      const candidate=el("review-candidate").value;
      if(candidate!=="review"||candidate===ticket.assignee||candidate===ticket.handlerId){el("candidate-error").textContent="请选择与本单处理人不同的已授权验收人。";break;}
      ticket.reviewer=candidate;ticket.events.push(model.event("supervisor","指定已授权的独立验收人"));persist();closeSheet();refresh();break;
    }
    case "issue-notice":{
      if(state.role!=="supervisor"||ticket?.notice?.state!=="待审核草稿")break;
      const doc=ticket.notice,map={};
      if(!doc.recipient)map["notice-recipient"]="请核对下发对象";if(!doc.due)map["notice-due"]="请填写整改期限";
      if(!doc.checker)map["notice-checker"]="请指定复查人";if(!doc.checked)map["notice-checked"]="请核对事实、责任归属和签署方式";
      if(Object.keys(map).length){invalid(map);break;}
      doc.state="已模拟下发 · 待签收";ticket.events.push(model.event("supervisor","审核并模拟下发整改通知书 · "+doc.version));errorMap={};persist();refresh();break;
    }
    case "observe":reviewObservation(value);break;
    case "save-observation":{
      if(!observationDraft || photoBusy(observationDraft))break;
      if(model.observe(state,getRecord(route.id),value,el("observed-result").value,el("observed-note").value,observationDraft.photo)){persist();closeSheet();refresh();say("人工复核已保存");}
      else el("observed-error").textContent="请选择结果并填写意见。确认现场异常时须附照片。";break;
    }
  }
}
document.addEventListener("click",event=>{
  const anchor=event.target.closest(".errors a");
  if(anchor){event.preventDefault();el(anchor.hash.slice(1))?.focus();return;}
  const target=event.target.closest("button[data-act]");if(target)applyAction(target.dataset.act,target.dataset.val||"",target);
});
document.addEventListener("input",event=>updateInput(event.target));
document.addEventListener("change",event=>{
  const target=event.target;
  if(target.dataset.photoInput){choosePhoto(target);return;}
  if(target.name==="report-level" && route.name==="report" && state.role==="patrol" && target.checked){
    const grade=model.grades.find(item=>item.name===target.value);
    if(!grade)return;
    state.report.level=grade.name;
    const active=state.admin.active["grading/report"];
    state.report.gradeGuide=active?.version||"判断示例 · 待核定";
    delete errorMap["report-grade"];persist();refresh();
    el("report-grade").querySelector("input:checked").focus({preventScroll:true});
    if(grade.name==="非常紧急")contacts();
    return;
  }
  updateInput(target);
});
document.addEventListener("error",event=>{
  if(event.target.tagName==="IMG" && event.target.closest(".photo-frame"))PatrolPhotos.unavailable(event.target);
},true);
el("settings-open").addEventListener("click",settings);
el("sheet").addEventListener("cancel",event=>{event.preventDefault();closeSheet();});
el("photo-viewer").addEventListener("close",()=>{if(!el("photo-viewer").open)el("photo-view").replaceChildren();});
function openPreview(event){
  if(el("photo-viewer").open)el("photo-viewer").close();
  if(el("sheet").open)closeSheet();
  const savedHome=history.state?.patrolPreviewHome;
  if(savedHome && Object.hasOwn(model.roles,savedHome.role) && typeof savedHome.signed==="boolean")miniappIdentity=savedHome;
  if(location.hash==="#home" || (!location.hash && event?.type==="hashchange")){
    state.role=miniappIdentity.role;state.signed=miniappIdentity.signed;filter="全部";
    persist();navigate(state.signed?"home":"login","",true);
  }else if(location.hash==="#dashboard"){
    state.role="supervisor";state.signed=true;persist();navigate("dashboard","",true);
  }else if(location.hash==="#inbox"){
    state.role="handler";state.signed=true;filter="全部";persist();navigate("home","",true);
  }else if(location.hash==="#report" || location.hash==="#review")jumpScene(location.hash.slice(1));
  else if(location.hash==="#admin" || location.hash==="#supervisor")jumpScene(location.hash==="#admin"?"admin":"config");
  else render();
}
async function startPreview(){
  el("settings-open").disabled=true;
  if(window.claude?.use){
    try{
      const [db,assets]=await Promise.all([window.claude.use("db"),window.claude.use("assets")]);
      if(db && assets){
        const doc=db.doc("patrol/workspace"),snapshot=await doc.get();
        if(snapshot.exists)state=model.restore(structuredClone(snapshot.data().state))||state;
        reviewDocument=doc;PatrolPhotos.useAssets(assets);
      }
    }catch{el("persist-warning").hidden=false;}
  }
  route={name:state.signed?"home":"login",id:""};
  el("settings-open").disabled=false;
  el("preview-nav").addEventListener("click",event=>{
    const entry=event.target.closest("a");
    if(!entry || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
    event.preventDefault();
    if(entry.hash!==location.hash)history.pushState({...history.state,patrolPreviewHome:miniappIdentity},"",entry.hash);
    openPreview();
  });
  window.addEventListener("hashchange",openPreview);openPreview();
}
startPreview();
