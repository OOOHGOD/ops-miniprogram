"use strict";

const PatrolModel = (() => {
  const roles = { patrol:"秩序员", handler:"当班处理人", relief:"替班处理人", review:"独立验收人", supervisor:"条线主管", owner:"业务负责人", admin:"小程序管理员", safety:"消防安全责任人", legal:"法务审核人" };
  const statuses = ["待处理","处理中","待验收","已完成"];
  const grades = [
    {name:"一般", key:"routine", example:"水龙头滴水，水留在盆内，仍可正常使用。"},
    {name:"紧急", key:"urgent", example:"漏水已漫到走廊，积水仍在扩大，行人需要绕行。"},
    {name:"非常紧急", key:"critical", example:"爆管涌水冲向楼梯，楼梯上的人有跌倒危险。"}
  ];
  const ruleFields = {
    issueScope:"适用事项",areaScope:"适用点位",
    first:"首接岗位", grade:"匹配此规则的巡检问题分级", handler:"处理人", backup:"替班人", reviewer:"独立验收人",
    hours:"处理时限（小时）", rework:"返工时限（小时）", reminder:"提前提醒（分钟）",
    next:"上一级岗位", terminal:"终级抄送岗位", effective:"生效日期"
  };
  const key = "property-patrol-ux-demo-v1";
  function newAdmin() {
    return {drafts:{},work:{},active:{},scheduled:{},audit:[],sequence:0};
  }
  function ensureAdmin(state) {
    state.admin??=newAdmin();
    for(const [key,value] of Object.entries(newAdmin()))state.admin[key]??=value;
    const draft=state.config?.draft;
    if(draft && !Object.hasOwn(draft.values,"issueScope"))Object.assign(draft.values,{issueScope:"示例范围内全部事项",areaScope:"示例范围内全部点位"});
    return state;
  }
  const now = () => new Date().toISOString();
  const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
  const event = (actor,text,at=now()) => ({actor,text,at});
  function newPatrol() { return {id:uid(),checkAt:"",finding:"",note:"",photo:false,observation:"",started:""}; }
  function newReport() { return {id:uid(),type:"",location:"",description:"",level:"",photo:false,contacts:[]}; }
  function seededState() {
    const ago = minutes => new Date(Date.now()-minutes*60000).toISOString();
    const make = (id,title,place,level,stage,time) => ({
      id,title,place,level,stage,record:"",source:"随手拍",author:"patrol",assignee:"handler",reviewer:"review",
      description:title,photo:true,created:time,result:"",resultPhoto:false,handlerId:"",noteDrafts:{},
      rule:{version:"示例规则 1",hours:"",rework:"",next:"条线主管",terminal:"业务负责人"},
      deadline:"",stopped:"",events:[event("patrol","随手拍上报",time),event("system","按演示规则派给当班处理人",time)]
    });
    const pending=make("GD-002","货梯厅地面积水","一层 · 货梯厅","紧急","待处理",ago(18));
    const review=make("GD-001","租户通道标识受到遮挡","一层 · 西侧通道","一般","待验收",ago(80));
    pending.photo="sample:wet"; review.photo="sample:blocked";
    review.result="已移开遮挡物，现场标识可见。"; review.resultPhoto="sample:clear"; review.handlerId="handler";
    review.stopped=ago(32); review.notice={state:"待审核草稿",version:"租户消防示例模板 1",recipient:"",due:"",checker:"",checked:false};
    review.events.push(event("handler","接单处理",ago(52)),event("system","示例超时升级，已提醒条线主管并抄送终级岗位",ago(42)),{...event("handler","提交处理说明与结果照片",review.stopped),photo:review.resultPhoto});
    return {schema:2,role:"patrol",signed:true,network:"online",routing:"match",configuredContact:false,failOnce:false,
      patrol:newPatrol(),report:newReport(),records:[],tickets:[pending,review],seq:2,
      config:{draft:null,approved:null,active:null,history:[]}};
  }
  function restore(saved) {
    if(saved?.schema===1){
      const report=saved.report;
      if(report.level==="一般" && !report.type && !report.location && !report.description && !report.photo && !report.contacts.length)report.level="";
      for(const ticket of saved.tickets.filter(item=>item.record==="")){
        if(ticket.id==="GD-002" && ticket.photo===true)ticket.photo="sample:wet";
        if(ticket.id==="GD-001" && ticket.photo===true)ticket.photo="sample:blocked";
        if(ticket.id==="GD-001"){
          const initial=ticket.events.find(entry=>entry.text==="提交处理说明与结果照片");
          if(initial)initial.photo="sample:clear";
          if(ticket.resultPhoto===true && ticket.result==="已移开遮挡物，现场标识可见。")ticket.resultPhoto="sample:clear";
        }
      }
      saved.schema=2;
    }
    return saved?.schema===2?ensureAdmin(saved):null;
  }
  function load() {
    try {const saved=restore(JSON.parse(localStorage.getItem(key)));if(saved)return saved;} catch {}
    return ensureAdmin(seededState());
  }
  function save(state) {
    ensureAdmin(state);
    try { localStorage.setItem(key,JSON.stringify(state));return true; } catch { return false; }
  }
  function seeTicket(state,ticket) {
    if (!ticket || !state.signed) return false;
    return state.role==="supervisor" || state.role===ticket.assignee || state.role===ticket.handlerId ||
      state.role===ticket.reviewer || state.role===ticket.author;
  }
  function mayReview(state,ticket) {
    return seeTicket(state,ticket) && state.role===ticket.reviewer && state.role!==ticket.handlerId && state.role!==ticket.assignee && ticket.stage==="待验收";
  }
  function mayHandle(state,ticket) {
    return seeTicket(state,ticket) && state.role===ticket.assignee && ["待处理","处理中"].includes(ticket.stage);
  }
  function seeRecord(state,record) { return state.signed && !!record && (state.role===record.author || (state.role==="supervisor" && record.sync==="synced")); }
  function due(at,hours) { return Number(hours)>0 ? new Date(Date.parse(at)+Number(hours)*3600000).toISOString() : ""; }
  function localDay(at=new Date()) {
    return [at.getFullYear(),String(at.getMonth()+1).padStart(2,"0"),String(at.getDate()).padStart(2,"0")].join("-");
  }
  function activateReady(state) {
    const cfg=state.config;
    if(cfg.approved && cfg.approved.values.effective<=localDay()) {
      cfg.active=cfg.approved;cfg.approved=null;
      cfg.history.push(event("system",cfg.active.version+" 已按生效日期启用"));
    }
    for(const [key,version] of Object.entries(state.admin.scheduled)){
      if(version.effective>localDay())continue;
      state.admin.active[key]=version;
      delete state.admin.scheduled[key];
      state.admin.audit.push({key,version:version.version,effective:version.effective,changes:[],...event("system","按生效日期启用")});
    }
  }
  function ruleFor(state,record) {
    activateReady(state);
    if(state.routing==="draft") return {version:"仅有草稿",next:"",terminal:""};
    if(state.config.active) {
      const {values,version}=state.config.active;
      const issueMatches=!values.issueScope || values.issueScope==="示例范围内全部事项" || values.issueScope===record.kind;
      const areaMatches=!values.areaScope || values.areaScope==="示例范围内全部点位" || values.areaScope===record.place;
      if(!issueMatches || !areaMatches)return {version:"无适用规则",next:"",terminal:""};
      return {version,...values};
    }
    return {version:"示例规则 1",grade:"一般",handler:"handler",reviewer:"review",hours:"",rework:"",next:"条线主管",terminal:"业务负责人"};
  }
  function ticketFrom(state,record,title,description,level,photo,at,item="main") {
    const existing=state.tickets.find(ticket=>ticket.record===record.id && (ticket.item||"main")===item);
    if(existing) return existing;
    const rule=ruleFor(state,record);
    const grade=record.kind==="巡检" ? rule.grade||"" : level;
    const assignee=state.routing==="match" && grade ? rule.handler : "";
    const ticket={id:"GD-"+String(++state.seq).padStart(3,"0"),record:record.id,item,source:record.kind,author:record.author,
      title,description,level:grade,place:record.place,photo,created:at,assignee:assignee||"",reviewer:assignee ? rule.reviewer : "",
      handlerId:"",result:"",resultPhoto:false,stage:"待处理",rule:{...rule},deadline:due(at,rule.hours),stopped:"",noteDrafts:{},
      events:[event("system","生成工单",at),event("system",assignee ? "派给"+roles[assignee] : "进入主管待分配队列，已记录演示提醒",at)]};
    const template=state.admin.active["templates/tenant"];
    if(record.kind==="随手拍" && record.form.type==="租户消防整改" && template){
      ticket.notice={state:"待审核草稿",version:template.values.name+" · "+template.version,recipient:"",due:"",checker:"",checked:false};
    }
    state.tickets.unshift(ticket); return ticket;
  }
  function sync(state,record) {
    if(record.sync==="synced" || state.network==="offline") return;
    if(state.failOnce && record.photo) { state.failOnce=false;record.sync="failed";return; }
    record.sync="synced";record.received=now();
    if(record.issue) ticketFrom(state,record,record.title,record.description,record.level,record.photo,record.received);
  }
  function submitRecord(state,kind) {
    if(!state.signed || state.role!=="patrol") return null;
    const patrol=kind==="巡检", form=patrol?state.patrol:state.report;
    if(!patrol && !grades.some(grade=>grade.name===form.level))return null;
    const existing=state.records.find(record=>record.id===form.id);
    if(existing) return existing;
    const issue=!patrol || form.finding==="不合格";
    const snapshot=structuredClone(form);
    if(patrol && snapshot.finding==="合格"){snapshot.note="";snapshot.photo=false;}
    const record={id:form.id,kind,author:state.role,at:now(),received:"",sync:"queued",issue,
      place:patrol?"一层 · 东侧通道":form.location,title:patrol?"通道通行情况":form.type,
      description:patrol?snapshot.note:form.description,level:patrol?"":form.level,photo:snapshot.photo,
      template:patrol?"公共区域巡检 · 样例 1":"",form:snapshot};
    activateReady(state);
    const policy=state.admin.active["retention/records"];
    if(policy)record.recordPolicy={version:policy.version,years:policy.values.years,signature:policy.values.signature};
    state.records.unshift(record);sync(state,record);
    if(!patrol) state.report=newReport();
    return record;
  }
  function ordered(tickets) {
    const rank={"非常紧急":0,"紧急":1,"一般":2};
    return [...tickets].sort((left,right)=>Number(left.stage==="已完成")-Number(right.stage==="已完成") ||
      (rank[left.level]??3)-(rank[right.level]??3) || right.created.localeCompare(left.created));
  }
  function stepTicket(state,ticket,action,reason="",photo=false) {
    const at=now();
    if(action==="accept" && mayHandle(state,ticket) && ticket.stage==="待处理") {
      ticket.stage="处理中";ticket.events.push(event(state.role,"接单处理，沿用原截止时间",at));
    } else if(action==="deliver" && mayHandle(state,ticket) && ticket.stage==="处理中" && reason.trim() && photo) {
      ticket.handlerId=state.role;ticket.result=reason.trim();ticket.resultPhoto=photo;ticket.stopped=at;
      ticket.stage="待验收";ticket.events.push({...event(state.role,"提交处理结果，停止本段计时 · "+reason.trim(),at),photo});
      delete ticket.noteDrafts[state.role];
    } else if(action==="pass" && mayReview(state,ticket)) {
      ticket.stage="已完成";ticket.events.push(event(state.role,"独立验收通过"+(reason.trim()?" · "+reason.trim():""),at));
      delete ticket.noteDrafts[state.role];
    } else if(action==="reject" && mayReview(state,ticket) && reason.trim()) {
      ticket.stage="处理中";ticket.events.push(event(state.role,"验收驳回 · "+reason.trim()+"；上一段截止 "+(ticket.deadline||"待核定"),at));
      ticket.deadline=due(at,ticket.rule.rework);ticket.stopped="";delete ticket.noteDrafts[state.role];
    } else return false;
    return true;
  }
  function assign(state,ticket,handler,reason,grade=ticket.level) {
    if(!state.signed || state.role!=="supervisor" || !["待处理","处理中"].includes(ticket.stage) || !["handler","relief"].includes(handler) ||
      handler===ticket.assignee || !reason.trim() || (!ticket.level && !["一般","紧急"].includes(grade))) return false;
    const before=roles[ticket.assignee]||"待分配";
    if(!ticket.level){ticket.level=grade;ticket.events.push(event("supervisor","人工核定分级为"+grade));}
    ticket.assignee=handler;
    if(!ticket.reviewer && ticket.rule.reviewer)ticket.reviewer=ticket.rule.reviewer;
    ticket.events.push(event("supervisor","由"+before+"改派给"+roles[handler]+" · "+reason.trim()+"；沿用原截止时间"));
    return true;
  }
  function newRule() {
    return {status:"AI 草稿",version:"",values:{issueScope:"",areaScope:"",first:"条线首接岗（候选）",grade:"",handler:"",backup:"",reviewer:"",
      hours:"",rework:"",reminder:"",next:"",terminal:"",effective:""},edited:[],changes:[]};
  }
  function observe(state,record,item,result,reason,photo) {
    if(!state.signed || state.role!=="supervisor" || record?.kind!=="巡检" || record.sync!=="synced" ||
      !(item==="door" || (item==="channel" && record.form.finding==="待复核")) || record.reviews?.[item] ||
      !reason.trim() || !["留存意见","确认现场异常"].includes(result) || (result==="确认现场异常" && !photo)) return false;
    const at=now(), title=item==="door"?"防火门部位记录":"通道通行情况";
    record.reviews??={};record.reviews[item]={result,reason:reason.trim(),photo,actor:state.role,at};
    if(result==="确认现场异常"){
      const reported=item==="channel" && record.photo;
      const ticket=ticketFrom(state,record,title,reason.trim(),"一般",reported||photo,at,item);
      ticket.photoSource=reported?"上报现场":"复核现场";
    }
    return true;
  }
  return {roles,statuses,grades,ruleFields,now,event,load,restore,save,seeTicket,mayHandle,mayReview,seeRecord,submitRecord,sync,ordered,stepTicket,assign,newRule,newAdmin,ensureAdmin,activateReady,localDay,observe};
})();
