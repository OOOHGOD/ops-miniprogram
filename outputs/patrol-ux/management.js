"use strict";

const PatrolManagement = (() => {
  const fieldSpec = (id, label, settings = {}) => ({id, label, ...settings});
  const effectiveDate = fieldSpec("effective", "生效日期", {type:"date"});
  const inspectionPhotos = ["不合格时必填", "每次检查必填"];
  const companies = [
    {id:"linked", title:"试点企业（演示）", linked:true},
    {id:"pending", title:"待接入子公司（演示）", linked:false}
  ];
  const members = [
    {id:"member-a", title:"秩序线演示成员", company:"linked", identity:"演示身份 A"},
    {id:"member-b", title:"处理岗演示成员", company:"linked", identity:"演示身份 B"},
    {id:"member-c", title:"子公司演示成员", company:"pending", identity:"演示身份 C"}
  ];
  const contactItems = [
    {id:"line", title:"条线主管"}, {id:"relief", title:"值班或替班主管"}, {id:"hotline", title:"园区应急热线"}
  ];
  const catalog = {
    companies:{
      title:"企业接入", icon:"building", group:"组织与权限", editor:"admin",
      hint:"核对企业微信授权回执，登记接入进度。", initial:"待跟进", action:"保存跟进",
      items:companies, fields:[fieldSpec("progress","跟进进度",{options:["已联系企业管理员","等待企业回执","已核对接入情况"]}),
        fieldSpec("note","跟进说明",{type:"textarea",optional:true,hint:"仅填写演示说明。企业凭证留在服务端。"})]
    },
    users:{
      title:"员工与角色", icon:"users", group:"组织与权限", editor:"admin",
      hint:"按所属企业核对员工身份、岗位和代理期限。", initial:"待人工核对", action:"保存岗位配置",
      items:members, fields:[fieldSpec("department","部门"),fieldSpec("position","岗位"),
        fieldSpec("role","业务权限",{options:["巡检上报","首接分派","处理工单","独立验收","主管管理"]}),
        fieldSpec("duty","在岗状态",{options:["在岗","代理","停用"]}),
        fieldSpec("proxy","被代理成员",{optional:true,hint:"代理时须指定同企业的另一位成员。"}),
        effectiveDate,fieldSpec("until","截止日期",{type:"date",optional:true,hint:"代理授权须填写截止日期。"}),
        fieldSpec("verified","身份核对",{options:["已核对所属企业及演示身份"]})]
    },
    access:{
      title:"上报范围", icon:"badge", group:"巡检与标准", editor:"supervisor", reviewer:"owner",
      hint:"表 0 的参与岗位、试点人员与区域。", initial:"待核定",
      items:[{id:"reporting",title:"秩序线上报范围",seed:{position:"保安秩序员"}}],
      fields:[fieldSpec("position","上报岗位"),fieldSpec("participant","试点参与人",{options:["已核对的演示秩序员"]}),
        fieldSpec("area","适用区域"),effectiveDate]
    },
    tasks:{
      title:"巡检任务", icon:"clipboard", group:"巡检与标准", editor:"supervisor",
      hint:"设置点位、日／周／月频次和逐项取证要求。", initial:"示例模板", action:"应用任务模板",
      items:[{id:"public",title:"公共区域巡检",seed:{name:"公共区域巡检",location:"一层 · 东侧通道",frequency:"日频次",checks:[
        {name:"通道通行情况",basis:"现场查看通道是否畅通",photo:"不合格时必填"},
        {name:"防火门部位记录",basis:"",photo:"不合格时必填"}]}}],
      fields:[fieldSpec("name","任务名称"),fieldSpec("location","点位"),fieldSpec("frequency","执行频次",{options:["日频次","周频次","月频次"]}),
        fieldSpec("participants","参与范围",{options:["表 0 已授权的试点上报人","表 0 已授权的在岗秩序员"]}),
        fieldSpec("checks","检查项",{type:"checks"}),effectiveDate]
    },
    standards:{
      title:"部位与检查标准", icon:"shield", group:"巡检与标准", editor:"supervisor", reviewer:"safety", register:true,
      hint:"逐个部位核对设计资料、适用标准与核定结论。", initial:"待消防责任人核定",
      items:[{id:"door",title:"防火门部位标准"}],
      fields:[fieldSpec("location","具体设置部位"),fieldSpec("grade","适用等级"),fieldSpec("basis","设计资料及适用标准版本",{type:"textarea"}),
        fieldSpec("threshold","核定判据或阈值（含单位）",{hint:"按该部位的依据填写。资料缺失时留作草稿。"}),effectiveDate]
    },
    dispatch:{title:"派单与验收",icon:"layers",group:"派单与应急",editor:"supervisor",reviewer:"owner",hint:"表 A／B／C 的派单、替班、独立验收及超时升级。"},
    grading:{
      title:"随手拍分级示例",icon:"flags",group:"派单与应急",editor:"supervisor",reviewer:"owner",
      hint:"按园区预案维护员工选级时看到的现场例子。",initial:"示例待核定",
      items:[{id:"report",title:"随手拍三档判断参考",seed:Object.fromEntries(PatrolModel.grades.map(grade=>[grade.key,grade.example]))}],
      fields:[...PatrolModel.grades.map(grade=>fieldSpec(grade.key,grade.name+"示例",{type:"textarea"})),
        fieldSpec("basis","园区预案版本及消防安全责任人核对记录",{type:"textarea"}),effectiveDate]
    },
    contacts:{
      title:"紧急联系人",icon:"phone",group:"派单与应急",editor:"supervisor",reviewer:"owner",
      hint:"维护条线、替班和园区热线的生效版本。",initial:"未配置",items:contactItems,
      fields:[fieldSpec("contact","联系人或值班席位",{options:["演示值班席位 A","演示值班席位 B"]}),
        fieldSpec("phone","联系号码（演示代号）",{options:["演示号码 A","演示号码 B"],hint:"走查使用不可拨打的代号。正式号码在受限环境维护。"}),effectiveDate]
    },
    templates:{
      title:"整改通知书模板",icon:"file",group:"记录与凭证",editor:"supervisor",reviewer:"specialist",
      hint:"核对原件字段、适用对象和审核岗位。",initial:"待上传",
      items:[{id:"tenant",title:"租户消防整改模板",seed:{name:"租户消防整改通知书",scope:"租户消防整改"}}],
      fields:[fieldSpec("name","模板名称"),fieldSpec("scope","适用事项",{options:["租户消防整改"]}),
        fieldSpec("file","模板原件",{type:"file"}),fieldSpec("fields","经主管核对的原件字段",{type:"textarea"}),
        fieldSpec("reviewBy","专业审核岗位",{options:[["safety","消防安全责任人"],["legal","法务审核人"]]}),effectiveDate]
    },
    retention:{
      title:"记录年限与签名",icon:"book",group:"记录与凭证",editor:"supervisor",reviewer:"safety",register:true,
      hint:"录入已核定的保存年限和签名形式。",initial:"待消防责任人核定",
      items:[{id:"records",title:"巡检与上报记录"}],
      fields:[fieldSpec("years","保存年限（年）",{type:"number"}),fieldSpec("signature","签名形式",{options:["纸面签名","电子签名","电子及纸面签名"]}),
        fieldSpec("basis","核定依据或记录编号",{hint:"请用演示资料标识。未核定时保留记录和纸面签名位。"})]
    },
    audit:{title:"配置变更记录",icon:"log",group:"版本记录",hint:"回查岗位权限内的修改、审批和生效记录。"}
  };
  const managerRoles = ["admin","supervisor","owner","safety","legal"];
  let dashboardRange="7";
  const dashboardSamples={
    "7":{title:"近 7 天",planned:42,submitted:36,issues:11,open:5,sync:2,
      states:[["待处理",2],["处理中",2],["待验收",1],["已完成",6]],
      trend:[["D−6",4,1],["D−5",6,2],["D−4",3,0],["D−3",5,1],["D−2",7,3],["昨日",4,1],["今日",7,3]]},
    "30":{title:"近 30 天",planned:168,submitted:151,issues:37,open:12,sync:3,
      states:[["待处理",5],["处理中",4],["待验收",3],["已完成",25]],
      trend:[["第 1 周",26,8],["第 2 周",31,7],["第 3 周",34,10],["第 4 周",60,12]]}
  };
  const available = role => managerRoles.includes(role);
  const canSee = (moduleId, role = state.role) => {
    if(!state.signed || !available(role) || !Object.hasOwn(catalog,moduleId))return false;
    const spec=catalog[moduleId];
    return moduleId==="audit" || (moduleId==="dispatch" && role==="admin") || spec.editor===role || spec.reviewer===role ||
      (spec.reviewer==="specialist" && ["safety","legal"].includes(role));
  };
  function context(key) {
    const [moduleId,itemId]=key.split("/");
    if(!canSee(moduleId))return null;
    const spec=catalog[moduleId], item=spec.items?.find(entry=>entry.id===itemId);
    if(!item)return null;
    const store=state.admin, live=store.active[key], draft=store.drafts[key], scheduled=store.scheduled[key];
    const saved=draft?.values || scheduled?.values || live?.values || item.seed || {};
    const editing=state.role===spec.editor && !scheduled && !["pending","certified"].includes(draft?.stage);
    const values=editing ? store.work[key] || saved : saved;
    const reviewer=spec.reviewer==="specialist"?values.reviewBy:spec.reviewer;
    return {key,moduleId,spec,item,store,live,draft,scheduled,saved,editing,values,reviewer};
  }
  function status(info) {
    if(info.scheduled)return "已确认待生效";
    if(info.draft?.stage==="pending")return "待"+who(info.reviewer)+(info.spec.register?"核定":"确认");
    if(info.draft?.stage==="certified")return "已核定待主管录入";
    if(info.draft?.stage==="returned")return "已退回修改";
    if(info.editing && info.store.work[info.key])return "编辑中";
    if(info.draft)return "已保存草稿";
    if(info.moduleId==="companies")return info.item.linked?"已关联 · 演示回执":"待企业授权";
    if(info.live){
      if(info.moduleId==="users")return info.live.values.until && info.live.values.until<model.localDay()?"已到期":info.live.values.duty;
      return "已启用 · "+info.live.version;
    }
    return info.spec.initial;
  }
  function fullTitle(info) {
    return info.live?.values.name || info.item.title;
  }
  function itemRows(moduleId) {
    return catalog[moduleId].items.map(item=>context(moduleId+"/"+item.id));
  }
  function reviewQueue() {
    const queue=[];
    for(const key of Object.keys(state.admin.drafts)){
      const info=context(key);
      if(!info)continue;
      if((info.draft.stage==="pending" && state.role===info.reviewer) ||
         (["returned","certified"].includes(info.draft.stage) && state.role===info.spec.editor))
        queue.push({title:info.item.title,sub:status(info),act:"admin-form",key});
    }
    const rule=state.config.draft;
    if((state.role==="owner" && rule?.status==="待业务负责人确认") || (state.role==="supervisor" && ["退回修改","待主管复核"].includes(rule?.status)))
      queue.push({title:"派单与验收规则",sub:rule.status,act:"rule",key:""});
    return queue;
  }
  function overview() {
    if(!state.signed || !available(state.role))return denied();
    const queue=reviewQueue();
    const first=queue[0] || (state.role==="admin"
      ? {title:"核对员工岗位",sub:"按所属企业查看待绑定成员。",act:"bundle",key:"users"}
      : state.role==="supervisor"
        ? {title:"配置巡检任务",sub:"按点位设置检查项、频次与取证要求。",act:"bundle",key:"tasks"}
        : {title:"暂无待审事项",sub:"已提交给本岗位的版本会出现在这里。",act:"bundle",key:"audit"});
    let body=pageHead("受限工作区 · "+who(state.role),"管理后台");
    body+='<article class="management-lead"><span class="lead-label">'+icon(queue.length?"clock":"badge",true)+(queue.length?"待我处理 · "+queue.length:"当前岗位")+'</span><h2>'+esc(first.title)+'</h2><p>'+esc(first.sub)+'</p>'+
      button(queue.length?"查看待办":state.role==="admin"?"查看员工":state.role==="supervisor"?"查看任务模板":"查看变更记录",first.act,first.key,"","arrow")+'</article>';
    if(queue.length>1)body+=section("其他待办")+'<div class="group">'+queue.slice(1).map(item=>row(item.title,item.sub,item.act,item.key,"clock")).join("")+'</div>';
    const visible=Object.entries(catalog).filter(([key])=>canSee(key));
    for(const group of new Set(visible.map(([,spec])=>spec.group))){
      const links=visible.filter(([,spec])=>spec.group===group).map(([key,spec])=>row(spec.title,spec.hint,key==="dispatch"?"rule":"bundle",key==="dispatch"?"":key,spec.icon));
      body+=section(group)+'<div class="group">'+links.join("")+'</div>';
    }
    body+=section("后续方案 · 不纳入一期")+
      '<div class="management-proposal">'+note("数据面板是 PRD 明确留待后续的需求。以下只展示汇总口径，不读取真实园区数据。","warn")+
      button("预览二期数据面板概念","dashboard","","","layers")+'</div>';
    return {body};
  }
  function dashboardPage(){
    if(!state.signed || !["admin","supervisor","owner"].includes(state.role))return denied();
    const sample=dashboardSamples[dashboardRange],max=Math.max(...sample.trend.flatMap(item=>item.slice(1)));
    const closed=sample.states.find(([label])=>label==="已完成")?.[1] || 0;
    const kpis=[
      {label:"计划任务",value:sample.planned,unit:"项",icon:"clipboard"},
      {label:"巡检提交",value:sample.submitted,unit:"条",icon:"check"},
      {label:"新增工单",value:sample.issues,unit:"条",icon:"list"},
      {label:"未闭环",value:sample.open,unit:"条",icon:"clock",link:true}
    ];
    const cards=kpis.map(item=>'<article class="dashboard-kpi"><span>'+icon(item.icon,true)+esc(item.label)+'</span><div><strong>'+item.value+'</strong><small>'+item.unit+'</small></div>'+
      (item.label==="巡检提交"?'<small>计划完成参考 '+Math.round(sample.submitted/sample.planned*100)+'%</small>':item.link?'<small>查看已授权范围内工单</small>':'<small>按本期去重记录汇总</small>')+'</article>').join("");
    const trend=sample.trend.map(([label,submitted,issues])=>'<div class="dashboard-trend-row"><span>'+esc(label)+'</span><div class="dashboard-bars"><div aria-label="巡检提交 '+submitted+' 条"><i class="submitted-bar" style="width:'+Math.max(0,submitted/max*100)+'%"></i></div><div aria-label="新增工单 '+issues+' 条"><i class="issues-bar" style="width:'+Math.max(0,issues/max*100)+'%"></i></div></div><strong>'+submitted+' / '+issues+'</strong></div>').join("");
    const total=sample.states.reduce((sum,[,value])=>sum+value,0);
    const distribution=sample.states.map(([label,value],index)=>'<div class="dashboard-state"><span class="state-swatch state-'+index+'"></span><span>'+esc(label)+'</span><strong>'+value+'</strong></div>').join("");
    const segmented=sample.states.map(([,value],index)=>'<span class="state-segment state-'+index+'" style="width:'+value/total*100+'%" aria-hidden="true"></span>').join("");
    const range=dashboardRange;
    const rangeControl='<div class="dashboard-range" role="group" aria-label="统计周期">'+
      '<button type="button" data-act="dashboard-range" data-val="7" aria-pressed="'+(range==="7")+'">近 7 天</button>'+
      '<button type="button" data-act="dashboard-range" data-val="30" aria-pressed="'+(range==="30")+'">近 30 天</button></div>';
    return {body:pageHead("二期概念 · 非一期功能","数据面板",sample.title+" · 管理权限范围内的演示汇总")+
      note("演示样例 · 非园区真实数据。统计值、周期和筛选均仅用于方案评审。","warn")+
      '<section class="dashboard-kpis" aria-label="汇总指标">'+cards+'</section>'+
      '<section class="dashboard-section">'+section("执行趋势",rangeControl)+
        '<div class="dashboard-legend"><span><i class="submitted-dot"></i>巡检提交</span><span><i class="issues-dot"></i>新增工单</span></div>'+
        '<div class="dashboard-trend" role="img" aria-label="'+esc(sample.title+'演示趋势；每行显示巡检提交数和新增工单数')+'">'+trend+'</div>'+
        '<p class="dashboard-caption">每行末尾依次为「巡检提交 / 新增工单」。工单须取得同步回执后计数。</p></section>'+
      '<section class="dashboard-section">'+section("工单状态 · "+total+" 条")+
        '<div class="dashboard-segments" role="img" aria-label="'+esc(sample.states.map(([label,value])=>label+" "+value+" 条").join("，"))+'">'+segmented+'</div>'+
        '<div class="dashboard-state-list">'+distribution+'</div>'+
        '<p class="dashboard-caption">未闭环 '+sample.open+' 条 · 后端接收的待同步回执 '+sample.sync+' 条。'+
        button("查看工单列表","tickets","","")+'</p></section>'+
      '<section class="dashboard-section">'+section("指标边界")+
        '<div class="dashboard-boundaries">'+
        note("消防合格率暂不展示：具体部位与适用标准仍待消防责任人核定。","warn")+
        note("时限达标率暂不展示：处理时限和升级路径须经业务负责人确认。","warn")+
        note("不展示员工排名、轨迹、通话内容或紧急联系电话。数据按已授权企业和岗位汇总。")+
        '</div></section>'+
      '<p class="dashboard-caption">正式版本须显示数据更新时间、筛选范围与统计口径；点卡片可进入对应工单或巡检记录。</p>'};
  }
  function setDashboardRange(value){
    if(!["7","30"].includes(value))return false;
    dashboardRange=value;return true;
  }
  function auditCard(entry) {
    const [moduleId,itemId]=entry.key.split("/");
    const spec=catalog[moduleId], item=spec.items?.find(candidate=>candidate.id===itemId);
    const title=item?.title || spec.title;
    const details=entry.changes?.length?'<dl class="audit-changes">'+entry.changes.map(change=>'<dt>'+esc(change.label)+'</dt><dd><del>'+esc(change.before)+'</del> → <strong>'+esc(change.after)+'</strong></dd>').join("")+'</dl>':"";
    return '<article class="panel audit-card"><div class="title-line"><h2>'+esc(title)+'</h2>'+tag(entry.version||"流程","info")+'</div><p>'+esc(entry.text)+'</p><small>'+esc(who(entry.actor))+' · '+esc(when(entry.at))+(entry.effective?' · 生效 '+esc(entry.effective):'')+'</small>'+details+'</article>';
  }
  function history(key) {
    const entries=state.admin.audit.filter(entry=>canSee(entry.key.split("/")[0]) && (!key || key===entry.key));
    if(!key && canSee("dispatch")){
      for(const entry of state.config.history)entries.push({...entry,key:"dispatch/rule"});
    }
    return entries.sort((left,right)=>right.at.localeCompare(left.at));
  }
  function modulePage(moduleId) {
    if(!canSee(moduleId))return denied();
    const spec=catalog[moduleId];
    let body=pageHead(who(state.role)+" · 管理后台",spec.title,spec.hint);
    if(moduleId==="audit"){
      const entries=history();
      return {body:body+(entries.length?entries.map(auditCard).join(""):note("暂无可见变更。保存草稿、核定和启用版本后可在这里回查。"))};
    }
    if(moduleId==="dispatch")return rulePage();
    if(moduleId==="companies")body+=note("每家企业由本企业的企微管理员完成关联。此处查看回执和跟进情况。");
    if(moduleId==="users")body+=note("首次绑定需人工核对所属企业与企微身份。岗位调整保留生效记录。");
    const rows=itemRows(moduleId).map(info=>{
      const detail=moduleId==="users"?companies.find(company=>company.id===info.item.company).title+" · ":"";
      return row(fullTitle(info),detail+status(info),"admin-form",info.key,spec.icon);
    });
    return {body:body+'<div class="group">'+rows.join("")+'</div>'};
  }
  function memberOptions(info) {
    return members.filter(member=>member.id!==info.item.id && member.company===info.item.company).map(member=>[member.id,member.title]);
  }
  function checkFields(info) {
    const checks=info.values.checks || [];
    let body='<fieldset class="check-editor"><legend>检查项</legend>'+fieldErr("mg-checks");
    checks.forEach((check,index)=>{
      const prefix="mg-check-"+index+"-";
      body+='<div class="check-entry"><div class="title-line"><strong>检查项 '+(index+1)+'</strong>'+
        (info.editing && checks.length>1?link("移除第 "+(index+1)+" 项","mg-remove-check",String(index)):"")+'</div>'+
        field(prefix+"name","检查名称",check.name,{disabled:!info.editing})+
        field(prefix+"basis","检查依据或操作说明",check.basis,{disabled:!info.editing,hint:"缺少部位标准时，现场记录交人工复核。"})+
        field(prefix+"photo","照片要求",check.photo,{options:inspectionPhotos,disabled:!info.editing})+'</div>';
    });
    return body+(info.editing?link("添加检查项","mg-add-check"):"")+'</fieldset>';
  }
  function formField(info,spec) {
    const id="mg-"+spec.id, value=info.values[spec.id] || "";
    if(spec.type==="checks")return checkFields(info);
    if(spec.type==="file"){
      return '<div class="field"><label for="mg-file">模板原件</label><p class="hint">'+esc(value || "尚未选择原件")+'</p>'+
        (info.editing?'<input id="mg-file" data-field="mg-file" type="file" accept=".pdf,.docx,.png,.jpg,.jpeg" aria-describedby="mg-file-help mg-file-error" '+(errorMap[id]?'aria-invalid="true"':'')+'><small id="mg-file-help" class="hint">本机只记文件名。使用内置样本可走查字段提取。</small>'+link("载入示例原件并模拟提取","mg-sample-template"):"")+fieldErr(id)+'</div>';
    }
    const options=spec.id==="proxy"?memberOptions(info):spec.options;
    return field(id,spec.label,value,{...spec,options,disabled:!info.editing});
  }
  function identityFacts(info) {
    if(info.moduleId==="companies")return facts([["企业微信回执",info.item.linked?"示例回执已关联":"尚未收到授权回执"],
      ["授权办理人","本企业企微管理员"],["接入跟进",info.live?.values.progress || "尚未登记"]]);
    if(info.moduleId==="users"){
      const company=companies.find(item=>item.id===info.item.company);
      return facts([["所属企业",company.title],["企微身份映射",info.item.identity+"（本机样例）"],["企业回执",company.linked?"已关联（演示）":"待本企业企微管理员授权"]]);
    }
    if(info.moduleId==="tasks")return facts([["内容类型","日常巡查"],["模板用途","后续任务按创建时的版本取快照"]]);
    return "";
  }
  function editorActions(info) {
    if(info.moduleId==="companies")return button(info.spec.action,"mg-apply");
    const submitLabel=info.spec.reviewer?(info.spec.register?"提交责任人核定":info.moduleId==="templates"?"主管核对并送审":"提交负责人确认"):info.spec.action;
    return '<div class="button-row">'+button("保存草稿","mg-save","","")+button(submitLabel,info.spec.reviewer?"mg-submit":"mg-apply")+'</div>';
  }
  function formPage(key) {
    const info=context(key);
    if(!info)return denied();
    let body=pageHead(info.spec.title,fullTitle(info))+tag(status(info),info.live && !info.draft && !info.scheduled?"good":"info")+errors();
    if(info.live || info.scheduled){
      const versions=[];
      if(info.live)versions.push(["当前生效版本",info.live.version+" · "+info.live.effective]);
      if(info.scheduled)versions.push(["下一版本",info.scheduled.version+" · "+info.scheduled.effective+" 生效"]);
      body+=facts(versions);
    }
    if(info.moduleId==="standards")body+=note("缺少部位、等级或适用依据时保留现场记录，由人工复核。","warn");
    if(info.moduleId==="retention")body+=note("消防安全责任人核定后，主管录入即应用于新记录。历史打印件沿用原设置。");
    if(info.moduleId==="templates")body+=note("主管核对原件后送专业审核。启用模板后，适用工单生成待审核的整改草稿。");
    if(info.draft?.stage==="returned")body+=note(info.draft.reason,"warn","退回意见");
    if(info.draft?.stage==="certified")body+=note("核定岗位："+who(info.draft.reviewer)+"。主管可录入此版本。","good");
    body+='<div class="panel management-form">'+identityFacts(info)+info.spec.fields.map(spec=>formField(info,spec)).join("")+'</div>';
    if(info.moduleId==="users")body+=button("核验当前有效权限","mg-check-member","","","badge");
    if(info.moduleId==="tasks")body+=button("预览任务要求","mg-preview","","","eye");
    let actions="";
    if(info.editing)actions=editorActions(info);
    if(info.draft?.stage==="pending" && state.role===info.reviewer){
      const changes=diff(info,info.live?.values || info.item.seed || {},info.saved);
      if(changes.length)body+=section("与当前配置的差异")+auditCard({key,version:info.draft.version,at:info.draft.at,actor:info.spec.editor,text:"提交核对的字段",changes});
      body+='<div class="panel">'+field("mg-reason","退回意见（退回时必填）",info.draft.feedback || "",{type:"textarea"})+'</div>';
      actions='<div class="button-row">'+button("退回修改","mg-return","","")+button(info.spec.register?"确认核定依据":"确认此版本","mg-approve")+'</div>';
    }
    if(info.draft?.stage==="certified" && state.role===info.spec.editor)actions=button("录入已核定版本","mg-register");
    const entries=history(key);
    if(entries.length)body+=section("本项变更记录")+'<details class="panel history-details"><summary>查看 '+entries.length+' 条记录</summary>'+entries.map(auditCard).join("")+'</details>';
    return {body,actions};
  }
  function work(info) {
    return info.store.work[info.key]??=structuredClone(info.saved);
  }
  function update(target) {
    if(route.name!=="admin-form" || !target.dataset.field?.startsWith("mg-"))return false;
    const info=context(route.id), id=target.dataset.field.slice(3);
    if(!info)return true;
    if(id==="reason" && info.draft?.stage==="pending" && state.role===info.reviewer){
      info.draft.feedback=target.value;persist();return true;
    }
    if(!info.editing)return true;
    const check=id.match(/^check-(\d+)-(name|basis|photo)$/);
    if(check && info.moduleId==="tasks"){
      const entry=work(info).checks?.[Number(check[1])];
      if(entry)entry[check[2]]=target.value;
    }else if(info.spec.fields.some(spec=>spec.id===id && spec.type!=="checks")){
      if(id==="file"){
        const filename=target.files?.[0]?.name;
        if(!filename || work(info).file===filename)return true;
        Object.assign(work(info),{file:filename,fields:""});
        persist();refresh();say("已记录文件名，请核对原件字段");return true;
      }
      work(info)[id]=target.value;
    }
    persist();return true;
  }
  function validate(info,values) {
    const map={};
    for(const spec of info.spec.fields){
      const value=values[spec.id];
      if(spec.type==="checks"){
        if(!value?.length)map["mg-checks"]="请添加检查项";
        (value || []).forEach((check,index)=>{
          if(!check.name?.trim())map["mg-check-"+index+"-name"]="请填写第 "+(index+1)+" 项的名称";
          if(!inspectionPhotos.includes(check.photo))map["mg-check-"+index+"-photo"]="请选择第 "+(index+1)+" 项的照片要求";
        });
        continue;
      }
      if(!spec.optional && !value?.trim())map["mg-"+spec.id]="请填写或选择"+spec.label;
      if(value && spec.options && !spec.options.some(option=>(Array.isArray(option)?option[0]:option)===value))map["mg-"+spec.id]="请重新选择"+spec.label;
      if(value && spec.type==="date" && !/^\d{4}-\d{2}-\d{2}$/.test(value))map["mg-"+spec.id]="请填写完整日期";
    }
    if(info.moduleId==="users"){
      if(!companies.find(company=>company.id===info.item.company)?.linked)map["mg-verified"]="所属企业待授权，可先保存草稿";
      if(values.duty==="代理"){
        if(!memberOptions(info).some(([id])=>id===values.proxy))map["mg-proxy"]="请选择同企业的被代理成员";
        if(!values.until)map["mg-until"]="请填写代理截止日期";
      }
      if(values.until && values.effective && values.until<values.effective)map["mg-until"]="截止日期须与生效日期相同或更晚";
    }
    if(info.moduleId==="retention" && values.years && (!Number.isSafeInteger(Number(values.years)) || Number(values.years)<=0))map["mg-years"]="请填写核定的正整数年限";
    return map;
  }
  function displayValue(spec,value) {
    if(spec.type==="checks")return (value || []).map(check=>[check.name || "未命名",check.basis || "待人工复核",check.photo].join(" · ")).join("；") || "未填";
    if(spec.id==="proxy")return members.find(member=>member.id===value)?.title || "未填";
    const option=spec.options?.find(entry=>Array.isArray(entry) && entry[0]===value);
    return option?option[1]:value || "未填";
  }
  function diff(info,before,after) {
    return info.spec.fields.filter(spec=>JSON.stringify(before[spec.id] || "")!==JSON.stringify(after[spec.id] || "")).map(spec=>({
      label:spec.label,before:displayValue(spec,before[spec.id]),after:displayValue(spec,after[spec.id])
    }));
  }
  function log(info,version,text,changes=[]) {
    info.store.audit.push({key:info.key,version:version.version,effective:version.effective,changes,...model.event(state.role,text)});
  }
  function release(info,version) {
    const future=version.effective>model.localDay();
    info.store[future?"scheduled":"active"][info.key]=version;
    delete info.store.drafts[info.key];
    const result=info.moduleId==="companies"?"已登记接入跟进":future?"已确认待生效":"已启用";
    log(info,version,result);return result;
  }
  function operate(action,value) {
    if(route.name!=="admin-form")return;
    const info=context(route.id);
    if(!info)return;
    if(action==="mg-check-member" && info.moduleId==="users"){
      const company=companies.find(entry=>entry.id===info.item.company);
      const current=info.live?.values;
      let result="身份尚未绑定，请先核对员工并保存岗位配置。";
      if(!company.linked)result="所属企业尚未授权，请联系本企业企微管理员。";
      else if(!current && info.scheduled)result="岗位已核对，将于 "+info.scheduled.effective+" 生效。";
      else if(current){
        if(current.duty==="停用")result="该成员已停用。";
        else if(current.until && current.until<model.localDay())result="该成员的岗位有效期已结束。";
        else result="当前有效权限："+current.role+"。独立验收还须核对本单实际处理人。";
      }
      openSheet("member-check","有效权限核验",facts([["企业",company.title],["受核验身份",info.item.identity]])+note(result)+button("返回员工配置","close-sheet","",""));
      return;
    }
    if(action==="mg-preview" && info.moduleId==="tasks"){
      openSheet("task-preview","任务要求预览",facts([["任务",info.values.name || "待填"],["点位",info.values.location || "待填"],
        ["频次",info.values.frequency || "待填"],["参与人",info.values.participants || "待核定"]])+
        (info.values.checks || []).map(check=>'<div class="panel"><h3>'+esc(check.name || "未命名")+'</h3><p>'+esc(check.basis || "标准待核定，交人工复核")+'</p>'+tag(check.photo || "照片要求待填")+'</div>').join("")+button("返回模板","close-sheet","",""));
      return;
    }
    if(info.editing && info.moduleId==="tasks" && ["mg-add-check","mg-remove-check"].includes(action)){
      const checks=work(info).checks??=[];
      if(action==="mg-add-check")checks.push({name:"",basis:"",photo:inspectionPhotos[0]});
      else if(checks.length>1 && /^\d+$/.test(value) && Number(value)<checks.length)checks.splice(Number(value),1);
      errorMap={};persist();refresh();
      if(action==="mg-add-check")el("mg-check-"+(checks.length-1)+"-name")?.focus();
      return;
    }
    if(action==="mg-sample-template" && info.editing && info.moduleId==="templates"){
      Object.assign(work(info),{file:"内置整改通知书样本",fields:"称谓、问题事实、整改要求、落款、签名位"});
      errorMap={};persist();refresh();el("mg-fields")?.focus();say("样本字段已提取，请对照原件核对");return;
    }
    let message="";
    if(info.editing && ["mg-save","mg-submit","mg-apply"].includes(action)){
      if((action==="mg-submit" && !info.spec.reviewer) || (action==="mg-apply" && info.spec.reviewer))return;
      const values=structuredClone(info.values);
      if(info.moduleId==="users" && values.duty!=="代理")values.proxy="";
      const problems=action==="mg-save"?{}:validate(info,values);
      if(Object.keys(problems).length){invalid(problems);return;}
      const version={values,version:"V"+(++info.store.sequence),effective:values.effective || (action==="mg-apply"?model.localDay():""),at:model.now()};
      version.stage=action==="mg-submit"?"pending":"saved";
      info.store.drafts[info.key]=version;
      delete info.store.work[info.key];
      message=action==="mg-submit"?"已提交"+who(info.reviewer)+"核对":action==="mg-save"?"已保存草稿":"已登记配置";
      log(info,version,message,diff(info,info.saved,values));
      if(action==="mg-apply")message=release(info,version);
    }else if(info.draft?.stage==="pending" && state.role===info.reviewer && ["mg-return","mg-approve"].includes(action)){
      if(action==="mg-return"){
        const reason=info.draft.feedback?.trim();
        if(!reason){invalid({"mg-reason":"请写明需要修改的内容"});return;}
        Object.assign(info.draft,{stage:"returned",reason});message="已退回修改";log(info,info.draft,message+" · "+reason);
      }else{
        const problems=validate(info,info.draft.values);
        if(Object.keys(problems).length){invalid(problems);return;}
        info.draft.reviewer=state.role;
        if(info.spec.register){info.draft.stage="certified";message="已核定待主管录入";log(info,info.draft,message);}
        else {log(info,info.draft,"审核通过");message=release(info,info.draft);}
      }
    }else if(action==="mg-register" && info.draft?.stage==="certified" && state.role===info.spec.editor && info.spec.register){
      info.draft.effective ||= model.localDay();
      log(info,info.draft,"主管录入已核定要求");message=release(info,info.draft);
    }else return;
    errorMap={};persist();refresh();say(message);
  }
  function contact(title) {
    const item=contactItems.find(entry=>entry.title===title);
    return item?state.admin.active["contacts/"+item.id]:null;
  }
  return {available,canSee,overview,modulePage,formPage,dashboardPage,setDashboardRange,update,operate,contact,reviewQueue};
})();
