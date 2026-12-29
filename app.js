const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "samy2027_hub_v1";
const METRIC_FIELDS = ["igFollowers","igViews","fbFollowers","fbViews","ttFollowers","ttViews","ytFollowers","ytViews","liFollowers","inquiries","bookings","revenue"];
let plan = [], logs = {}, metrics = {}, podcastAnalytics = {}, annualRecords = [], selectedDate = null, calendarMonth = 0, supabaseClient = null, currentUser = null, contentAssets = { days: {} }, studioDate = null, studioAsset = "image_prompt_portrait";

const fmtNum = n => Number(n || 0).toLocaleString("en-US");
const getLocal = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {logs:{},metrics:{},podcastAnalytics:{},annualRecords:[]}; } catch { return {logs:{},metrics:{},podcastAnalytics:{},annualRecords:[]}; } };
function saveLocal(){ localStorage.setItem(STORAGE_KEY, JSON.stringify({logs,metrics,podcastAnalytics,annualRecords})); }
function toast(msg){ const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600); }
function statusClass(s){ return s==="تم النشر"?"done":s==="قيد التجهيز"||s==="جاهز للنشر"?"progressing":""; }
function getPlan(date){ return plan.find(x=>x.date===date); }
function getLog(date){ return logs[date] || {status:"لم يبدأ",published_url:"",content_notes:""}; }
function allMetrics(){ return Object.values(metrics); }
function initMonthFilter(){ const months=[...new Set(plan.map(x=>x.month))]; $("monthFilter").innerHTML='<option value="">كل الشهور</option>'+months.map(m=>`<option>${esc(m)}</option>`).join(""); }
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function fitThreadsPost(value){return String(value??"").trim();}

function renderDashboard(){
  const published=Object.values(logs).filter(x=>x.status==="تم النشر").length;
  $("publishedCount").textContent=fmtNum(published);$("completionRate").textContent=Math.round(published/365*100)+"%";
  $("progressText").textContent=`${published} / 365`;$("progressBar").style.width=(published/365*100)+"%";
  const today=new Date().toISOString().slice(0,10);$("todayLabel").textContent=new Date().toLocaleDateString("ar-EG",{year:"numeric",month:"long",day:"numeric"});
  const next=plan.find(p=>p.date>=today && getLog(p.date).status!=="تم النشر") || plan.find(p=>getLog(p.date).status!=="تم النشر");
  $("nextTask").innerHTML=next?`<div class="meta">${esc(next.date)} · ${esc(next.series)}</div><div>${esc(next.title)}</div><div class="hint">${esc(next.task)}</div>`:"أحسنت! لا توجد مهام متبقية مسجلة.";
  const trackingPlatforms=[["Facebook","Facebook"],["Instagram","Instagram"],["X","X"],["Threads","Threads"],["WhatsApp Channel","WhatsApp"],["Telegram","Telegram"],["YouTube Shorts","YouTube"],["TikTok","TikTok"]];
  $("platformOverview").innerHTML=trackingPlatforms.map(([label,key])=>{
    const done=plan.filter(p=>["scheduled","published"].includes((logs[p.date]?.platform_tracking||{})[key])).length;
    return `<div class="platform-overview-item"><b class="platform-overview-name">${label}</b><strong class="platform-overview-count">${done} <small>إنجاز</small></strong><span class="platform-overview-note">من أصل ${plan.length||365} يومًا</span></div>`;
  }).join("");
  const recent=Object.keys(logs).filter(d=>logs[d].status==="تم النشر").sort().reverse().slice(0,5);
  $("recentList").innerHTML=recent.length?recent.map(d=>`<div class="recent-item"><b>${esc(getPlan(d)?.title||d)}</b><span>${d}</span></div>`).join(""):'<span class="empty">لسه مفيش تنفيذ مسجل. ابدأ بتحديث أول يوم.</span>';
}
function renderPlan(){
  const q=$("searchInput").value.trim().toLowerCase(), month=$("monthFilter").value, status=$("statusFilter").value;
  const filtered=plan.filter(p=>(!month||p.month===month)&&(!status||getLog(p.date).status===status)&&(!q||[p.title,p.series,p.month,p.pillar,p.task].join(" ").toLowerCase().includes(q)));
  $("dayList").innerHTML=filtered.map(p=>{const s=getLog(p.date).status;return `<button class="day-row ${selectedDate===p.date?"selected":""}" data-date="${p.date}"><span class="day-date">${p.date}<br>${esc(p.weekday)}</span><span class="day-info"><b>${esc(p.title)}</b><small>${esc(p.series)} · ${esc(p.format)}</small></span><span class="status ${statusClass(s)}">${esc(s)}</span></button>`}).join("") || '<div class="card">لا توجد نتائج مطابقة.</div>';
  document.querySelectorAll(".day-row").forEach(b=>b.addEventListener("click",()=>{selectedDate=b.dataset.date;calendarMonth=Number(selectedDate.slice(5,7))-1;renderCalendar();renderPlan();renderDetail();}));
  if(!selectedDate && filtered.length){selectedDate=filtered[0].date;renderPlan();renderDetail();}
}
function getAsset(date){return contentAssets?.days?.[date]||{};}
function mediaInfo(format){
  const f=String(format||"");
  if(/carousel|كاروسيل/i.test(f))return {icon:"▤",label:"5 صور متتابعة",kind:"image"};
  if(/stories|ستوري/i.test(f))return {icon:"▧",label:"4–5 شرائح Stories",kind:"story"};
  if(/reel|video|podcast|shorts|فيديو|بودكاست/i.test(f))return {icon:"▶",label:"فيديو",kind:"video"};
  if(/linkedin post|post تحليلي|reflection|منشور|تصميم/i.test(f))return {icon:"▣",label:"تصميم + نص",kind:"image"};
  return {icon:"▣",label:"محتوى بصري/نصي",kind:"image"};
}
function dateLabel(date){return new Date(date+"T12:00:00").toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long",year:"numeric"});}
function renderCalendar(){
  const monthName=new Date(Date.UTC(2027,calendarMonth,1,12)).toLocaleDateString("ar-EG",{month:"long",year:"numeric",timeZone:"UTC"});
  $("calendarMonthLabel").textContent=monthName;
  $("calendarMonthSelect").value=String(calendarMonth);
  const first=new Date(Date.UTC(2027,calendarMonth,1)).getUTCDay();
  const days=new Date(Date.UTC(2027,calendarMonth+1,0)).getUTCDate();
  const today=new Date(),todayKey=[today.getFullYear(),String(today.getMonth()+1).padStart(2,"0"),String(today.getDate()).padStart(2,"0")].join("-");
  const week=["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
  let cells=week.map(d=>`<div class="calendar-weekday">${d}</div>`).join("");
  for(let i=0;i<first;i++)cells+='<div class="calendar-empty" aria-hidden="true"></div>';
  for(let day=1;day<=days;day++){
    const date=`2027-${String(calendarMonth+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
    const p=getPlan(date),l=getLog(date),a=getAsset(date),m=mediaInfo(p?.format),decision=l.publish_decision||"مخطط للنشر";
    const classes=["calendar-day",selectedDate===date?"selected":"",todayKey===date?"today":"",decision!=="مخطط للنشر"?"not-planned":""].filter(Boolean).join(" ");
    cells+=`<button class="${classes}" data-calendar-date="${date}" title="${esc(p?.title||date)}">
      <span class="calendar-day-number">${day}</span>
      ${p?`<span class="calendar-media ${m.kind}"><b>${m.icon}</b> ${m.label}</span><span class="calendar-day-title">${esc(p.title)}</span>`:''}
      ${p?.special_observance||a.special_observance?`<span class="calendar-event-dot" title="مناسبة"></span>`:''}
      <span class="calendar-status-dot ${statusClass(l.status)}" title="${esc(l.status)}"></span>
    </button>`;
  }
  $("calendarGrid").innerHTML=cells;
  $("calendarGrid").querySelectorAll("[data-calendar-date]").forEach(b=>b.onclick=()=>{
    selectedDate=b.dataset.calendarDate;
    renderCalendar();renderPlan();renderDetail();
  });
  const planned=plan.filter(p=>p.date.startsWith(`2027-${String(calendarMonth+1).padStart(2,"0")}-`)&&(getLog(p.date).publish_decision||"مخطط للنشر")==="مخطط للنشر").length;
  const published=plan.filter(p=>p.date.startsWith(`2027-${String(calendarMonth+1).padStart(2,"0")}-`)&&getLog(p.date).status==="تم النشر").length;
  $("calendarMonthStats").textContent=`${planned} يومًا مخططًا للنشر · ${published} تم نشره`;
}
function renderDetail(){
  const p=getPlan(selectedDate);if(!p){$("dayDetail").innerHTML='<p class="hint">اختار يوم من التقويم.</p>';return;}
  const l=getLog(selectedDate),a=getAsset(selectedDate),m=mediaInfo(p.format);
  const occasion=p.special_observance||a.special_observance||"";
  const extras=Array.isArray(a.additional_publications)?a.additional_publications:[];
  const extraHtml=extras.length?`<div class="detail-extra"><b>منشور إضافي في نفس اليوم</b>${extras.map(x=>`<div><strong>${esc(x.title||"محتوى إضافي")}</strong><small>${esc(x.occasion||"")}</small><small>${esc(x.format||"")}</small>${x.hook?`<p>${esc(x.hook)}</p>`:''}</div>`).join("")}</div>`:"";
  const decision=l.publish_decision||"مخطط للنشر";
  const tracking=l.platform_tracking||{};
  const trackingPlatforms=[["Facebook","Facebook"],["Instagram","Instagram"],["X","X"],["Threads","Threads"],["WhatsApp Channel","WhatsApp"],["Telegram","Telegram"],["YouTube Shorts","YouTube"],["TikTok","TikTok"]];
  const trackingDone=trackingPlatforms.filter(([label,key])=>["scheduled","published"].includes(tracking[key])).length;
  const trackingHtml='<div class="platform-tracker"><div class="platform-tracker-head"><div><b>متابعة النشر لكل منصة</b><small>اضغط على المنصة لتسجيل إنجازها. الجدولة والنشر كلاهما يُحسبان إنجازًا باللون الأخضر.</small></div><span class="platform-tracker-count">'+trackingDone+'/'+trackingPlatforms.length+' منصة اكتمل نشرها أو جدولتها</span></div><div class="platform-tracker-grid">'+trackingPlatforms.map(([label,key])=>{const state=tracking[key]||"none";const text=state==="published"?"تم النشر":state==="scheduled"?"تمت الجدولة":"لم يتم بعد";return '<button type="button" class="platform-track '+state+'" data-platform-track="'+key+'" aria-label="'+label+': '+text+'"><span>'+label+'</span><b>'+(state==="published"?"✓":state==="scheduled"?"◷":"＋")+'</b><small>'+text+'</small></button>';}).join("")+'</div><p class="hint">تقدر تضغط مرة أخرى لتغيير الحالة أو إعادة المنصة إلى «لم يتم بعد». فيسبوك وإنستجرام منفصلان رغم جدولة الاثنين معًا.</p></div>';
  $("dayDetail").innerHTML=`<div class="detail-date">${dateLabel(p.date)}</div>
    <div class="detail-badges"><span class="detail-badge">${m.icon} ${m.label}</span><span class="detail-badge">${esc(decision)}</span>${occasion?`<span class="detail-badge event">${esc(occasion)}</span>`:''}</div>
    <h3>${esc(p.title)}</h3>
    <div class="meta">المحور: ${esc(p.month)} · ${esc(p.pillar)}<br>السلسلة: ${esc(p.series)}<br>الصيغة الأساسية: ${esc(p.format)}</div>
    ${occasion?`<div class="detail-occasion"><b>المناسبة</b><p>${esc(occasion)}</p>${p.editorial_note?`<small>${esc(p.editorial_note)}</small>`:''}</div>`:''}
    <div class="detail-section"><b>إيه اللي هيتنشر؟</b><p>${esc(p.task)}</p>${a.objective?`<small>${esc(a.objective)}</small>`:''}</div>
    ${a.hook?`<div class="detail-section"><b>الافتتاحية / Hook</b><p>${esc(a.hook)}</p></div>`:''}
    ${a.production_spec?`<div class="detail-section"><b>مواصفات الإنتاج</b><p>${esc(a.production_spec)}</p></div>`:''}
    ${extraHtml}
    <div class="detail-section"><b>النشر والتوزيع</b><p>${esc(p.publication_scope||"")}</p><small>${esc(p.platforms||"")}</small></div>
    ${trackingHtml}
    <p class="hint">دعوة التفاعل: ${esc(p.cta)}</p>
    <label>قرار النشر<select id="editPublishDecision">${["مخطط للنشر","لا نشر — راحة/مراجعة","مؤجل"].map(s=>`<option ${decision===s?"selected":""}>${s}</option>`).join("")}</select></label>
    <label>حالة التنفيذ<select id="editStatus">${["لم يبدأ","قيد التجهيز","جاهز للنشر","تم النشر","تم التأجيل"].map(s=>`<option ${l.status===s?"selected":""}>${s}</option>`).join("")}</select></label>
    <label>رابط المنشور<input id="editUrl" type="url" placeholder="https://…" value="${esc(l.published_url||"")}"></label>
    <label>ملاحظات التنفيذ<textarea id="editNotes" rows="3" placeholder="سكريبت، تصوير، ملاحظات…">${esc(l.content_notes||"")}</textarea></label>
    <div class="form-actions"><button id="saveDay" class="btn btn-primary">حفظ تحديث اليوم</button><button id="openStudioForDay" class="btn btn-light">فتح تفاصيل المحتوى</button></div>`;
  $("dayDetail").querySelectorAll("[data-platform-track]").forEach(button=>button.onclick=()=>{
    const key=button.dataset.platformTrack;
    const current=getLog(selectedDate).platform_tracking||{};
    const next=current[key]==="none"||!current[key]?"scheduled":current[key]==="scheduled"?"published":"none";
    logs[selectedDate]={...getLog(selectedDate),platform_tracking:{...current,[key]:next}};
    saveLocal();renderDetail();toast(next==="scheduled"?"تم تسجيل الجدولة":next==="published"?"تم تسجيل النشر":"تمت إعادة الحالة إلى لم يتم بعد");
  });
  $("saveDay").onclick=async()=>{
    logs[selectedDate]={...getLog(selectedDate),publish_decision:$("editPublishDecision").value,status:$("editStatus").value,published_url:$("editUrl").value.trim(),content_notes:$("editNotes").value.trim()};
    saveLocal();await syncOne(selectedDate);renderAll();renderDetail();toast("تم حفظ تحديث اليوم");
  };
  $("openStudioForDay").onclick=()=>{studioDate=selectedDate;$("studioDate").value=studioDate;renderStudio();showTab("studio");};
}

const STUDIO_FIELDS = {
  image_prompt_portrait: {title:"وصف الصورة — طولي 9:16",hint:"صورة رأسية 1080×1920. أرفق مرجع الشخصية المطلوب والملف الأصلي للوجو معًا؛ استخدم اللوجو المرفق نفسه أعلى اليسار دون أي تعديل."},
  image_prompt_landscape: {title:"وصف الصورة — مربع 1:1",hint:"صورة مربعة 1080×1080 مبنية خصيصًا للمربع. أرفق مرجع الشخصية المطلوب والملف الأصلي للوجو معًا؛ استخدم اللوجو المرفق نفسه أعلى اليسار دون أي تعديل."},
  image_text: {title:"النص المكتوب على الصورة",hint:"النص الحرفي الذي سيظهر داخل التصميم."},
  video_script: {title:"سكريبت الفيديو",hint:"سكريبت شرح متكامل يستهدف نحو 60 ثانية على الأقل عند إلقائه بهدوء."},
  on_screen_text: {title:"النص الظاهر على الفيديو",hint:"الجمل التي تظهر فوق الفيديو بترتيب ظهورها."},
  caption: {title:"الكابشن",hint:"النص الجاهز للنشر."},
  hashtags: {title:"الهاشتاجات",hint:"الهاشتاجات المناسبة للمحتوى والمنصات."},
  platform_versions: {title:"نسخ المنصات",hint:"كل منصة في بطاقة مستقلة، والنص والهاشتاجات مدمجون داخل النسخة الجاهزة للنسخ."},
  production_spec: {title:"خطة التنفيذ والإنتاج",hint:"الأصل المطلوب، المقاس، عدد الشرائح أو مدة الفيديو، وكيفية تكييفه."},
  promotion_plan: {title:"خطة الترويج",hint:"خطوات التمهيد والنشر وإعادة التدوير وقياس النتيجة."},
  additional_publications: {title:"منشورات إضافية للمناسبة",hint:"محتوى مستقل إضافي في اليوم نفسه عند تزامن مناسبتين، دون دمج رسالتيهما."},
  carousel_slides: {title:"نصوص الكاروسيل — خمس صور",hint:"النص النهائي لكل صورة بالترتيب، جاهز للتصميم."},
  carousel_image_prompts: {title:"أوصاف الصور الخمس",hint:"خمسة أوصاف منفصلة، كل شريحة 1080×1350 بنسبة 4:5. أرفق مرجع الشخصية واللوجو الأصلي معًا، واستخدم اللوجو نفسه دون تعديل في كل شريحة."},
};
function isVideoFormat(format){return /reel|video|podcast|shorts|فيديو|بودكاست/i.test(String(format||""));}

// Deterministic character assignment: the model is never asked to choose the lead character.
const SAMY_CHARACTER_BIBLE = {
  ADAM: { id: "SAMY-CHAR-ADAM-01", gender: "male", description: "A consistent 29-year-old Arab man. Medium warm olive skin; oval face with a subtly defined jaw; deep brown almond-shaped eyes; straight medium-thick dark eyebrows; straight medium-width nose; naturally proportionate lips; short black hair with a soft natural wave and a neat low taper; evenly trimmed short dark beard and moustache; average-to-athletic build. No tattoos, facial piercings, dramatic scars, or distinctive accessories. Contemporary modest neutral clothing." },
  LINA: { id: "SAMY-CHAR-LINA-01", gender: "female", description: "A consistent 28-year-old Arab woman. Warm light-olive skin; softly oval face; deep brown almond-shaped eyes; naturally full dark eyebrows; straight delicate-medium nose; naturally proportionate lips; dark brown shoulder-length hair with soft natural waves and a subtle side part. Average natural build. No tattoos, facial piercings, dramatic makeup, or distinctive accessories. Contemporary modest neutral clothing." }
};
function getLockedCharacter(day) {
  const date = String(studioDate || day?.date || "");
  const parts = date.split("-").map(Number);
  const year = parts[0] || 2027, month = parts[1] || 1, dayNo = parts[2] || 1;
  const ordinal = Math.floor((Date.UTC(year, month - 1, dayNo) - Date.UTC(year, 0, 1)) / 86400000) + 1;
  const topic = [day?.title, day?.pillar, day?.series, day?.task, day?.objective, day?.special_observance].filter(Boolean).join(" ").toLowerCase();
  const femaleSpecific = /(المرأة|النساء|صحة المرأة|الأمومة|الأم\b|الام\b|الرضاعة|سرطان الثدي|العنف ضد المرأة|التحرش بالنساء|female health|women's health|breast cancer|motherhood)/i.test(topic);
  const maleSpecific = /(الرجل|الرجال|صحة الرجل|الأبوة|الأب\b|الاب\b|سرطان البروستاتا|male health|men's health|fatherhood)/i.test(topic);
  const key = femaleSpecific && !maleSpecific ? "LINA" : maleSpecific && !femaleSpecific ? "ADAM" : ordinal % 2 === 1 ? "ADAM" : "LINA";
  return { ...SAMY_CHARACTER_BIBLE[key], key, ordinal, date };
}

const SAMY_IMAGE_REFERENCE_LIBRARY = {
  ADAM:{id:"SAMY-CHAR-ADAM-01",name:"آدم",age:"28 سنة",label:"شاب بالغ"},
  LINA:{id:"SAMY-CHAR-LINA-01",name:"لينا",age:"27 سنة",label:"شابة بالغة"},
  YOUSSEF:{id:"SAMY-CHAR-YOUSSEF-01",name:"يوسف",age:"9 سنوات",label:"طفل"},
  MAYA:{id:"SAMY-CHAR-MAYA-01",name:"مايا",age:"9 سنوات",label:"طفلة"},
  OMAR:{id:"SAMY-CHAR-OMAR-16",name:"عمر",age:"16 سنة",label:"مراهق"},
  NOUR:{id:"SAMY-CHAR-NOUR-16",name:"نور",age:"16 سنة",label:"مراهقة"},
  HASSAN:{id:"SAMY-CHAR-HASSAN-70",name:"حسن",age:"70 سنة",label:"رجل كبير في السن"},
  FATMA:{id:"SAMY-CHAR-FATMA-68",name:"فاطمة",age:"68 سنة",label:"سيدة كبيرة في السن"}
};

function getImageReferenceSelection(day) {
  const date=String(studioDate||day?.date||""), planDay=getPlan(date)||{};
  const topic=[planDay.title,planDay.series,planDay.task,day?.topic,day?.objective,day?.hook,day?.visual_direction,day?.image_text,day?.special_observance,planDay.special_observance].filter(Boolean).join(" ").toLowerCase();
  const [y,m,d]=date.split("-").map(Number);
  const ordinal=Math.floor((Date.UTC(y||2027,(m||1)-1,d||1)-Date.UTC(y||2027,0,1))/86400000)+1;
  const add=(key,reason,optional=false)=>({...SAMY_IMAGE_REFERENCE_LIBRARY[key],key,reason,optional});
  if(/بدون أشخاص|دون أشخاص|لا تستخدم أشخاص|لا تظهر أشخاص|من غير أشخاص|objects only|no people|without people|no human figures/i.test(topic))return [];
  const female=/(امرأة|المرأة|النساء|فتاة|الفتيات|بنت|الأنثى|صحة المرأة|الأمومة|الأم\b|الام\b|الرضاعة|breast cancer|women's health|female health)/i.test(topic);
  const male=/(رجل|الرجال|الذكور|ولد|الأبوة|الأب\b|الاب\b|صحة الرجل|men's health|male health)/i.test(topic);
  const child=/(طفل|طفلة|أطفال|الأطفال|الطفولة|طفولي|التربية|تنشئة|حماية الطفل|حقوق الطفل|childhood|children|child development)/i.test(topic);
  const teen=/(مراهق|مراهقة|المراهقين|المراهقات|المراهقة|adolescen|teenager|peer pressure)/i.test(topic);
  const elder=/(كبار السن|المسنين|المسنات|الشيخوخة|التقدم في العمر|التقاعد|الخرف|الزهايمر|رعاية المسنين|aging|older adults|elderly|dementia|retirement)/i.test(topic);
  const family=/(الأسرة|العائلة|الوالدين|الأبوين|الأمومة|الأبوة|علاقة الوالدين|التواصل الأسري|family|parenting)/i.test(topic);
  const work=/(ضغط العمل|الاحتراق الوظيفي|الصحة النفسية في المهن|المهن عالية المسؤولية|بيئة العمل|العمال|موظف(?:ون|ين|ات)?|(?:^|\\s)عامل(?:ة|ون|ين|ات)?(?:\\s|$)|البطالة|workplace|occupational|employee|worker|burnout)/i.test(topic);
  const group=/(الأقران|الأصدقاء|المجموعة|الجماعة|العلاقات|الزواج|الشريك|الحوار|الدعم الاجتماعي|peer|group|couple|relationship)/i.test(topic);
  let refs=[];
  if(teen){
    if(female&&!male)refs=[add("NOUR","الموضوع يتناول المراهقات")];
    else if(male&&!female)refs=[add("OMAR","الموضوع يتناول المراهقين")];
    else refs=[add(ordinal%2?"OMAR":"NOUR","مرجع مناسب لمرحلة المراهقة")];
    if(group)refs.push(add(refs[0].key==="OMAR"?"NOUR":"OMAR","للمشهد الجماعي أو تفاعل الأقران",true));
  }else if(child){
    if(female&&!male)refs=[add("MAYA","الموضوع يتناول الطفلات")];
    else if(male&&!female)refs=[add("YOUSSEF","الموضوع يتناول الأطفال الأولاد")];
    else refs=[add(ordinal%2?"YOUSSEF":"MAYA","مرجع مناسب لمرحلة الطفولة")];
    if(family)refs.push(add("LINA","لتمثيل الأم أو الشخص البالغ الداعم بجوار الطفل",true));
  }else if(elder){
    if(female&&!male)refs=[add("FATMA","الموضوع يتناول كبيرات السن")];
    else if(male&&!female)refs=[add("HASSAN","الموضوع يتناول كبار السن من الرجال")];
    else refs=[add(ordinal%2?"HASSAN":"FATMA","مرجع مناسب لموضوع كبار السن")];
    if(group)refs.push(add(refs[0].key==="HASSAN"?"FATMA":"HASSAN","للتفاعل بين كبار السن أو الأجيال",true));
  }else if(work){
    refs=[add("ADAM","مرجع بالغ لمشهد العمل؛ يمكن تغيير الملابس إلى زي مهني دون تغيير الهوية")];
  }else if(female&&!male){
    refs=[add("LINA","الموضوع يخص المرأة أو صحتها")];
  }else if(male&&!female){
    refs=[add("ADAM","الموضوع يخص الرجل أو صحته")];
  }else if(family&&group){
    refs=[add("ADAM","شخصية بالغة في المشهد الأسري"),add("LINA","شخصية بالغة ثانية في المشهد الأسري",true)];
  }else{
    refs=[add(ordinal%2?"ADAM":"LINA","شخصية بالغة أساسية بالتناوب التحريري")];
  }
  return refs;
}

function buildImageReferenceChecklist(day) {
  const refs=getImageReferenceSelection(day);
  if(!refs.length)return "CHARACTER REFERENCE: No human character reference is required. Create a concept-led visual without people.\\nMANDATORY BRAND ASSET: Also attach the original SAMY logo file as a separate reference image; it is required in the final artwork.";
  return "REFERENCE UPLOAD CHECKLIST — ATTACH ONLY THESE APPROVED SAMY CHARACTER IMAGES TO GEMINI:\\n"+
    refs.map((r,i)=>(i+1)+". "+r.name+" — "+r.label+" — "+r.age+" — "+r.id+(r.optional?" (OPTIONAL SECONDARY REFERENCE)":" (PRIMARY REFERENCE)")+". "+r.reason).join("\\n")+
    "\\nDo not attach unrelated character references. Use optional references only if the scene truly requires them."+"\\nMANDATORY BRAND ASSET: Also attach the original SAMY logo file as a separate reference image. The logo is required in the final artwork and is NOT a character reference.";
}
// Build one complete, day-specific image brief. The original Arabic copy is
// injected at runtime so the same rule applies to every date in the annual plan.
function buildBrandedImagePrompt(day,key,slideText="",sourceOverride=""){
  const source=sourceOverride||(typeof day?.[key]==="string"?day[key]:"");
  const headline=String(slideText||day?.image_text||"").trim(); // Never promote the day title into image text automatically.
  const caption=String(day?.caption||"").trim();
  const hook=String(day?.hook||"").trim();
  const visual=String(day?.visual_direction||"").trim();
  const date=String(studioDate||day?.date||"");
  const lockedCharacter=getLockedCharacter(day);
  const planDay=getPlan(date)||{};
  const videoDay=isVideoFormat(planDay.format);
  const selectedRefs=videoDay?[]:getImageReferenceSelection(day);
  const characterDirective=videoDay?[
    "NON-NEGOTIABLE CHARACTER LOCK — THE APPLICATION HAS ALREADY SELECTED THE CHARACTER. DO NOT CHOOSE, SUBSTITUTE, RANDOMIZE, OR CHANGE THE CHARACTER.",
    "ASSIGNED CHARACTER ID: "+lockedCharacter.id+" | ASSIGNED GENDER: "+lockedCharacter.gender.toUpperCase()+" | DAY OF YEAR: "+lockedCharacter.ordinal,
    "EXACT CHARACTER APPEARANCE: "+lockedCharacter.description,
    "IDENTITY CONTINUITY: Preserve the same face geometry, eye shape and color, skin tone, hairstyle, facial hair status, apparent age, and body proportions.",
    "REFERENCE IMAGE RULE: If an approved SAMY character reference image is attached, treat it as the mandatory identity reference."
  ].join("\\n"):[
    "CHARACTER CASTING IS PRE-SELECTED BY THE SAMY 2027 APPLICATION. Do not independently choose a different age group, gender, or character.",
    buildImageReferenceChecklist(day),
    selectedRefs.length?"IDENTITY LOCK: Use the attached reference image(s) as mandatory identity references. Preserve each selected person's exact face, apparent age, skin tone, hair, and identity. Do not merge identities or substitute people.":"NO HUMAN CASTING: Do not introduce a human lead or background people. Follow the concept-led visual direction.",
    "CASTING RESTRAINT: Add no extra person unless the topic requires an interaction. Never add all eight characters by default. Do not use gender, age, disability, or mental-health stereotypes."
  ].join("\\n");
  const isSquare=key==="image_prompt_landscape";
  const isCarousel=key==="image_prompt_carousel";
  const ratio=isCarousel?"4:5 — 1080×1350":isSquare?"1:1 — 1080×1080":"9:16 — 1080×1920";
  const formatDirection=isCarousel
    ?"Create a native 4:5 vertical composition from scratch. Build a complete, edge-to-edge visual scene with a clear focal subject, depth, and a naturally integrated small text area. Do not crop or resize a square design."
    :isSquare
    ?"Create a true 1:1 square composition from scratch. Balance all elements within the square canvas and let the visual scene fill the frame. It must not look like a portrait image cropped into a square, or like an empty square with a headline placed on top."
    :"Create a true 9:16 portrait composition from scratch. Use a strong vertical visual flow, layered depth, and a large focal subject. Let the scene feel intentionally designed from top to bottom. Never stretch a square image or place a small centered image inside a tall empty background.";
  const brand=[
    "BRAND SYSTEM: The attached original logo is the only brand identifier. Do not typeset the brand name, creator name, professional title, credentials, or any identity line elsewhere in the image. Do not add a footer, signature, or author credit. Do not duplicate text already contained inside the logo.",
    "OFFICIAL COLOR PALETTE: Navy #063B60, Teal #087F91, Turquoise #12B9BE, Green #24B96D (use sparingly), and Pale #F4FAFD with white. Use these colors consistently in graphic accents, environmental details, lighting accents, and gradients. Do not force the entire photograph into these colors: preserve natural skin tones and believable environments, while using the palette to unify the overall art direction.",
    "CONSISTENT IDENTITY, NOT A REPETITIVE TEMPLATE: Keep the logo position, safe margins, typography family, and overall color treatment consistent across the annual series. However, redesign the scene for each topic: vary camera angle, framing, subject scale, environment, lighting, visual metaphor, and composition. Never reuse the same layout, pose, background, or stock-looking visual by default.",
    "VISUAL-FIRST CREATIVE DIRECTION: The image must be compelling and meaningful even when viewed without reading the headline. Make the main subject large, clear, emotionally engaging, and visually memorable; aim for roughly 60–75% of the usable visual area when appropriate. Use premium editorial photography, cinematic lighting, intentional depth of field, strong perspective, layered foreground/background elements, and a dynamic but controlled composition.",
    "CHOOSE THE VISUAL FROM THE MEANING: Depending on the topic, create a believable human portrait, a real-life interaction, an emotionally recognizable situation, a symbolic object or place, a sophisticated psychological metaphor, or a rich graphic-art scene. Do not default to a giant word on a plain background. Do not make a text-only poster or a generic empty background.",
    "PROMPT EXECUTION ORDER — STRICT: Follow this brief as a production specification, not as open-ended inspiration. Higher-priority rules override lower-priority creative choices. Do not invent alternatives or add unrequested design elements.",
    "HEADLINE PLACEMENT CONTRACT: First follow any explicit headline position or spatial anchor stated in this day-specific VISUAL CONCEPT or ADDITIONAL ART DIRECTION. That placement is mandatory and must not be relocated. If neither section specifies a position, place the exact headline in the optical center of the composition, centered horizontally and vertically within the central visual zone. Keep the headline in one deliberate, readable location; do not scatter, repeat, or move it to a corner, edge, header, footer, or caption area. Adapt the subject framing and background around the required headline position instead of moving the headline.",
    "NO TEXT CONTAINER — ABSOLUTE: The headline must be free-standing editorial lettering integrated directly into the existing scene. Never place it inside or on top of any box, rectangle, card, panel, banner, strip, label, pill, badge, speech bubble, frame, bordered area, highlighted bar, text plate, or separate caption area. No colored underline, decorative rule, or background shape behind the words. Use natural contrast from the existing wall, glass, environment, lighting, or letter color only.",
    "ARABIC LETTERING CONTRACT: Render only the exact supplied Arabic headline, character for character, in correct right-to-left order with properly connected Arabic letterforms. Use a refined Arabic sans-serif display style similar to Cairo or Noto Sans Arabic, with balanced line breaks, professional spacing, and high legibility. Do not add decorative filler characters, English words, or any other text. If accurate Arabic rendering is not possible, omit the headline rather than output malformed text.",
    "SUBJECT AND HEADLINE RELATIONSHIP: Keep the selected person, face, hands, and essential visual metaphor clearly visible. Never cover eyes or defining facial features with text. The headline must remain at its required position; solve collisions by adjusting camera framing, subject placement, scale, depth, or background—not by moving the headline or adding a text panel.",
    "LOGO FIDELITY POLICY — REQUIRED ASSET: The user attaches the ORIGINAL SAMY LOGO IMAGE as a separate reference asset alongside the selected character reference. You MUST place that exact attached logo visibly in the final artwork, at the UPPER-LEFT corner from the VIEWER’S perspective, with a 6% margin from the top and left edges and a logo width of approximately 12–16% of the full canvas width. Treat the logo as a supplied graphic asset, not as content to recreate. Preserve its original artwork, lettering, colors, proportions, orientation, and transparency. Do NOT redraw, regenerate, reinterpret, crop, stretch, recolor, rotate, mirror, simplify, or typeset any part of it. Do not substitute text for the logo. Keep it crisp, legible, and unobstructed. If exact placement or fidelity cannot be maintained, leave the reserved upper-left area clean rather than producing an altered or fake logo.",
    "STRICT TEXT CONTROL — ABSOLUTE: The supplied image headline is the ONLY newly generated text permitted in the artwork. Do not add, invent, infer, translate, paraphrase, correct, expand, repeat, or decorate it with any other words, letters, numbers, names, labels, subtitles, slogans, signatures, credentials, captions, hashtags, dates, watermarks, or branding text. Never typeset “Samy”, “Samy Gamal”, “Samy Gamal Isakhron”, “Mental Health”, or “Psychologist”. The exact attached original logo is the sole exception because it is a supplied image asset, not newly generated text. The date, topic, hook, caption, visual direction, and explanatory material are context only and must never appear as text. If the supplied headline is empty, render NO HEADLINE TEXT; still include the exact attached logo.",
    "NO CONTAINER / FINAL CHECK: Before completing the image, verify that the exact headline appears only once in its required position, directly on the scene with no box, panel, banner, underline, colored strip, or extra text. Verify that the original attached SAMY logo is present at the upper-left, unchanged, correctly proportioned, and unobstructed.",
    "AVOID: Square artwork squeezed into a portrait frame, stretched imagery, awkward crops, cut-off faces or key objects, empty compositions, generic backgrounds, text-heavy posters, deformed faces or hands, blur, random decoration, generated logos, watermarks, and repetitive compositions across different days.",
    "FINISHING QUALITY: Deliver a polished, high-resolution, publication-ready visual with crisp detail, controlled contrast, believable lighting, refined color grading, clean edges, and mobile-first readability. Add no border or frame unless it is essential to the concept."
  ].join("\n");
  return [
    "SAMY 2027 — PREMIUM VISUAL GENERATION BRIEF",
    "DATE: "+date+" | OUTPUT FORMAT: "+ratio,
    "\n1. VISUAL CONCEPT AND SCENE:",
    source||"Create an original visual concept based on the day's topic and editorial context. Do not reduce the design to text alone.",
    visual?"\nADDITIONAL ART DIRECTION:\n"+visual:"",
    "\n2. FORMAT-SPECIFIC COMPOSITION:",
    formatDirection,
    "\n3. THE ONLY ALLOWED IMAGE HEADLINE:",
    headline||"No headline supplied. Generate the image with absolutely no text.",
    hook?"\nEDITORIAL CONTEXT — FOR VISUAL UNDERSTANDING ONLY; DO NOT RENDER AS TEXT:\n"+hook:"",
    "\n4. CAPTION — CONTEXT ONLY; DO NOT RENDER AS TEXT:",
    caption||"No caption supplied.",
    "\n5. BRAND, TYPOGRAPHY, AND PRODUCTION RULES:",
    brand,
    "\n6. CHARACTER REFERENCE UPLOAD CHECKLIST — HIGHEST PRIORITY:",
    characterDirective,
    "\nFINAL CREATIVE GOAL: Produce a visually striking, emotionally resonant, premium editorial image that is ready for publication. The scene must be the hero and the single supplied headline must support it. Design each aspect ratio specifically for its canvas; never reuse a resized or cropped layout."
  ].filter(Boolean).join("\n");
}
function getStudioAssetValue(day,key){
  const value=day?.[key];
  if(key==="image_prompt_portrait"||key==="image_prompt_landscape"){
    return value?buildBrandedImagePrompt(day,key):value;
  }
  if(key==="carousel_image_prompts"&&Array.isArray(value)){
    return value.map((item,index)=>{
      const raw=typeof item==="string"?item:(item?.prompt||JSON.stringify(item));
      const slide=Array.isArray(day.carousel_slides)?day.carousel_slides[index]:"";
      const slideText=typeof slide==="string"?slide:(slide?.text||slide?.copy||slide?.content||"");
      const wrapped=buildBrandedImagePrompt(day, "image_prompt_carousel", slideText, raw);
      return typeof item==="string"?wrapped:{...item,prompt:wrapped};
    });
  }
  return value;
}
function renderStudio(){
  const select=$("studioDate");
  if(!select)return;
  if(!studioDate)studioDate=selectedDate||plan[0]?.date||"";
  select.innerHTML=plan.map(p=>'<option value="'+p.date+'" '+(p.date===studioDate?'selected':'')+'>'+p.date+' — '+esc(p.title)+'</option>').join("");
  const p=getPlan(studioDate), day=contentAssets.days?.[studioDate]||{}, video=isVideoFormat(p?.format);
  $("studioDayTitle").textContent=p?p.title:"اختر يومًا من الخطة";
  $("studioDayMeta").textContent=p?p.date+" · "+p.series+" · "+p.format+" · "+p.platforms:"";
  $("studioBrand").innerHTML='<div class="brand-swatches"><i style="background:#063B60"></i><i style="background:#087F91"></i><i style="background:#12B9BE"></i><i style="background:#24B96D"></i><i style="background:#F4FAFD"></i></div><div><b>Samy Gamal Isakhron</b><small>#SamyGamalIsakhron · #سامي_جمال_اسخرون</small></div>';
  document.querySelectorAll("[data-asset]").forEach(b=>{
    const key=b.dataset.asset;
    const imageFields=["image_prompt_portrait","image_prompt_landscape","image_text"];
    const videoFields=["video_script","on_screen_text"];
    const commonFields=["caption","hashtags","platform_versions","production_spec","promotion_plan","additional_publications","carousel_slides","carousel_image_prompts"];
    // Image prompts stay available on every day, including video days, for covers and thumbnails.
    const relevant=imageFields.includes(key)||commonFields.includes(key)||(video&&videoFields.includes(key));
    b.hidden=!relevant;
    b.classList.toggle("active",key===studioAsset);
  });
  if(video&&!["video_script","on_screen_text","caption","hashtags","platform_versions"].includes(studioAsset))studioAsset="video_script";
  if(!video&&!["image_prompt_portrait","image_prompt_landscape","image_text","caption","hashtags","platform_versions"].includes(studioAsset))studioAsset="image_prompt_portrait";
  document.querySelectorAll("[data-asset]").forEach(b=>b.classList.toggle("active",b.dataset.asset===studioAsset));
  const field=STUDIO_FIELDS[studioAsset], value=getStudioAssetValue(day,studioAsset);
  $("studioAssetTitle").textContent=field.title;
  $("studioAssetHint").textContent=field.hint;
  const content=$("studioContent"), copy=$("copyStudioAsset"), head=content.parentElement.querySelector(".studio-content-head");
  const guide=$("characterGuide");
  if(guide){
    if(video){guide.hidden=true;guide.innerHTML="";}
    else{
      const refs=getImageReferenceSelection(day);
      guide.hidden=false;
      guide.innerHTML=refs.length
        ? '<div class="character-guide-title">📎 مراجع الشخصيات المطلوب إرفاقها مع Gemini</div><p class="character-guide-note">ارفع الصور المرجعية التالية مع وصف الصورة لهذا اليوم فقط. لا ترفع باقي الشخصيات.</p><div class="character-guide-list">'+refs.map((r,i)=>'<div class="character-guide-person"><b>'+esc(i+1)+'. '+esc(r.name)+' — '+esc(r.label)+'</b><small>'+esc(r.age)+' · '+esc(r.id)+'</small><span>'+esc(r.reason)+(r.optional?' · مرجع ثانوي اختياري':'')+'</span></div>').join("")+'</div>'
        : '<div class="character-guide-title">لا تحتاج إلى رفع صورة شخصية لهذا التصميم</div><p class="character-guide-note">المفهوم بصري رمزي أو قائم على الأشياء والبيئة؛ نفّذ التصميم دون أشخاص.</p>';
    }
  }
  if(studioAsset==="platform_versions" && value && typeof value==="object"){
    const platformCopies={...value};
    {
      const existing=typeof platformCopies.Threads==="string"?platformCopies.Threads.trim():"";
      platformCopies.Threads=existing||"نسخة Threads المستقلة لم تُحرر لهذا اليوم بعد. لا نختصر الكابشن العام آليًا حتى لا نفقد المعنى العلمي.";
    }
    content.innerHTML=Object.entries(platformCopies).filter(([name])=>!["CTA","Follow-up"].includes(name)).map(([name,body])=>{
      if(name==="YouTube" && body && typeof body==="object"){
        return '<article class="platform-copy-card"><div class="platform-copy-head"><b>YouTube · عنوان الفيديو</b><button class="btn btn-primary platform-copy-button" data-copy-platform-field="YouTube" data-copy-field="title">نسخ العنوان</button></div><pre>'+esc(body.title||"")+'</pre><div class="platform-copy-head"><b>YouTube · الوصف والهاشتاجات</b><button class="btn btn-primary platform-copy-button" data-copy-platform-field="YouTube" data-copy-field="description">نسخ الوصف</button></div><pre>'+esc(body.description||"")+'</pre></article>';
      }
      return '<article class="platform-copy-card"><div class="platform-copy-head"><b>'+esc(name)+'</b><button class="btn btn-primary platform-copy-button" data-copy-platform="'+esc(name)+'">نسخ نسخة '+esc(name)+'</button></div><pre>'+esc(typeof body==="string"?body:JSON.stringify(body,null,2))+'</pre></article>';
    }).join("")||"لا توجد نسخ منصات مضافة لهذا اليوم بعد.";
    copy.hidden=true;
    content.querySelectorAll("[data-copy-platform]").forEach(btn=>btn.onclick=()=>copyPlatformVersion(btn.dataset.copyPlatform));
    content.querySelectorAll("[data-copy-platform-field]").forEach(btn=>btn.onclick=()=>copyPlatformField(btn.dataset.copyPlatformField,btn.dataset.copyField));
  }else{
    content.textContent=typeof value==="string"?value:(value?JSON.stringify(value,null,2):"لم تتم إضافة هذا الجزء لهذا اليوم بعد.");
    copy.hidden=false;
    copy.disabled=!(typeof value==="string"?value.trim():value);
  }
  head.hidden=studioAsset==="platform_versions";
}
function renderPodcast(){
  const podcast=contentAssets.podcast_studio||{};
  const formats=$("podcastFormats"), episodes=$("podcastEpisodes");
  if(!formats||!episodes)return;
  formats.innerHTML=(podcast.formats||[]).map(f=>'<article class="podcast-format"><b>'+esc(f.name)+'</b><p>'+esc(f.description)+'</p></article>').join("");
  const items=podcast.episodes||[];
  $("podcastCount").textContent=items.length+" حلقات";
  const months={};
  items.forEach((ep,index)=>{
    const key=String(ep.publish_start||"2027-01-01").slice(0,7);
    (months[key]??=[]).push({...ep,_index:index});
  });
  const monthNames=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  episodes.innerHTML=Object.entries(months).sort(([a],[b])=>a.localeCompare(b)).map(([month,monthEpisodes])=>{
    const [year,monthNo]=month.split("-").map(Number);
    const groups={};
    monthEpisodes.forEach(ep=>{const wk=ep.week_number||1;(groups[wk]??=[]).push(ep);});
    return '<section class="podcast-month"><h3>'+monthNames[monthNo-1]+' '+year+'</h3>'+
      Object.entries(groups).sort(([a],[b])=>Number(a)-Number(b)).map(([week,weekItems])=>weekItems.map(ep=>{
        const captions=ep.platform_captions||{};
        const captionsHtml=Object.entries(captions).map(([platform,caption])=>'<article class="podcast-caption-card"><div class="podcast-caption-head"><b>'+esc(platform)+'</b><button class="btn btn-primary podcast-copy-caption" data-episode="'+ep._index+'" data-platform="'+esc(platform)+'">نسخ نسخة النشر كاملة</button></div><pre>'+esc(caption)+'</pre></article>').join("");
        return '<details class="podcast-week" '+(Number(week)===1&&month==="2027-01"?'open':'')+'><summary><span>'+esc(ep.week_label||("الأسبوع "+week))+'</span><small>'+esc(ep.publish_start||"")+' إلى '+esc(ep.publish_end||"")+'</small><em>'+esc(ep.format||"")+' · '+esc(ep.duration||"")+'</em></summary>'+
          '<div class="podcast-week-body"><div class="podcast-episode-head"><div><span class="hint">'+esc(ep.id||"")+' · '+esc(ep.status||"") + (ep.review_note ? " — " + esc(ep.review_note) : "") +'</span><h4>'+esc(ep.title||"حلقة بدون عنوان")+'</h4></div><button class="btn btn-primary" data-copy-podcast="'+ep._index+'">نسخ السكريبت</button></div>'+
          '<div class="podcast-script-label">افتتاحية جاذبة (Hook)</div><pre class="podcast-script">'+esc(ep.hook||"لم تُضف الافتتاحية بعد.")+'</pre><div class="podcast-script-label">فاصل الهوية (1.5–2 ثانية)</div><pre class="podcast-script">'+esc(ep.bumper||"لوجو وسع الطريق مع نغمة قصيرة جدًا.")+'</pre><div class="podcast-script-label">سكريبت الحلقة</div><pre class="podcast-script">'+esc(ep.script||"لم يكتب السكريبت بعد.")+'</pre>'+
          '<div class="podcast-captions-title">عنوان ووصف YouTube</div><article class="podcast-caption-card"><b>العنوان</b><pre>'+esc(ep.youtube_title||"")+'</pre><button class="btn btn-primary podcast-copy-youtube-title" data-episode="'+ep._index+'">نسخ عنوان YouTube</button><b>الوصف والهاشتاجات</b><pre>'+esc((ep.youtube_description||"")+'\n\n'+((ep.platform_hashtags||{}).YouTube||[]).join(" "))+'</pre><button class="btn btn-primary podcast-copy-youtube-description" data-episode="'+ep._index+'">نسخ الوصف والهاشتاجات</button></article><div class="podcast-captions-title">نسخة النشر الجاهزة لكل منصة</div><div class="podcast-captions">'+(captionsHtml||'<p class="hint">لم تتم إضافة كابشنات المنصات بعد.</p>')+'</div></div></details>';
      }).join("")).join("")+'</section>';
  }).join("")||'<p class="hint">لم تتم إضافة حلقات بعد.</p>';
  episodes.querySelectorAll("[data-copy-podcast]").forEach(btn=>btn.onclick=()=>{const ep=items[Number(btn.dataset.copyPodcast)];if(ep?.script)copyTextValue(ep.script);});
  episodes.querySelectorAll("[data-episode][data-platform]").forEach(btn=>btn.onclick=()=>{const ep=items[Number(btn.dataset.episode)];const caption=ep?.platform_captions?.[btn.dataset.platform];if(caption)copyTextValue(caption);});
  episodes.querySelectorAll(".podcast-copy-youtube-title").forEach(btn=>btn.onclick=()=>{const ep=items[Number(btn.dataset.episode)];if(ep?.youtube_title)copyTextValue(ep.youtube_title);});
  episodes.querySelectorAll(".podcast-copy-youtube-description").forEach(btn=>btn.onclick=()=>{const ep=items[Number(btn.dataset.episode)];if(ep?.youtube_description)copyTextValue(ep.youtube_description+"\n\n"+((ep.platform_hashtags||{}).YouTube||[]).join(" "));});
}

function renderPodcastAnalytics(){
  const podcast=contentAssets.podcast_studio||{}, episodes=podcast.episodes||[];
  const select=$("podcastMetricEpisode"), table=$("podcastMetricsRows");
  if(!select||!table)return;
  const previous=select.value;
  select.innerHTML=episodes.map(ep=>'<option value="'+esc(ep.id)+'">'+esc(ep.title)+'</option>').join("");
  if(previous&&episodes.some(ep=>ep.id===previous))select.value=previous;
  const tracked=Object.values(podcastAnalytics||{});
  const sum=k=>tracked.reduce((n,x)=>n+Number(x[k]||0),0);
  const spotifyTotal=sum("spotifyPlays"), downloadsTotal=sum("appleDownloads"), youtubeTotal=sum("youtubeViews"), socialTotal=sum("facebookViews")+sum("instagramViews")+sum("tiktokViews");
  const engagement=sum("shares")+sum("saves")+sum("comments");
  const clicks=sum("linkClicks"), inquiries=sum("inquiries"), bookings=sum("bookings");
  const completionValues=tracked.filter(x=>x.completionRate!==null&&x.completionRate!==undefined&&x.completionRate!=="").map(x=>Number(x.completionRate)).filter(x=>Number.isFinite(x)&&x>=0&&x<=100);
  $("podcastTrackedCount").textContent=tracked.length+" / "+episodes.length;
  $("podcastSpotifyTotal").textContent=fmtNum(spotifyTotal);
  $("podcastDownloadsTotal").textContent=fmtNum(downloadsTotal);
  $("podcastYoutubeTotal").textContent=fmtNum(youtubeTotal);
  $("podcastSocialTotal").textContent=fmtNum(socialTotal);
  $("podcastEngagementTotal").textContent=fmtNum(engagement);
  $("podcastClicksTotal").textContent=fmtNum(clicks);
  $("podcastInquiriesTotal").textContent=fmtNum(inquiries);
  $("podcastBookingsTotal").textContent=fmtNum(bookings);
  $("podcastCompletionAverage").textContent=completionValues.length?(completionValues.reduce((a,b)=>a+b,0)/completionValues.length).toFixed(1)+"%":"—";
  table.innerHTML=episodes.map(ep=>{
    const x=podcastAnalytics[ep.id]||{};
    const social=Number(x.facebookViews||0)+Number(x.instagramViews||0)+Number(x.tiktokViews||0);
    return '<tr><td>'+esc(ep.title)+'</td><td>'+fmtNum(x.spotifyPlays||0)+'</td><td>'+fmtNum(x.youtubeViews||0)+'</td><td>'+fmtNum(social)+'</td><td>'+fmtNum(x.appleDownloads||0)+'</td><td>'+fmtNum(x.shares||0)+'</td><td>'+fmtNum(x.saves||0)+'</td><td>'+fmtNum(x.comments||0)+'</td><td>'+(x.completionRate!==null&&x.completionRate!==undefined&&x.completionRate!==""?esc(x.completionRate)+"%":"—")+'</td><td>'+fmtNum(x.inquiries||0)+'</td><td>'+fmtNum(x.bookings||0)+'</td><td>'+(x.measuredAt?esc(x.measuredAt):"—")+'</td></tr>';
  }).join("")||'<tr><td colspan="12">لا توجد حلقات في قاعدة البيانات.</td></tr>';
  const current=podcastAnalytics[select.value]||{};
  const fields=["spotifyPlays","appleDownloads","youtubeViews","facebookViews","instagramViews","tiktokViews","averageMinutes","completionRate","shares","saves","comments","linkClicks","inquiries","bookings"];
  fields.forEach(k=>{const el=$(k);if(el&&document.activeElement!==el)el.value=current[k]??"";});
  const date=$("podcastMetricDate");if(date&&document.activeElement!==date)date.value=current.measuredAt||new Date().toISOString().slice(0,10);
  const notes=$("podcastMetricNotes");if(notes&&document.activeElement!==notes)notes.value=current.notes||"";
}
async function savePodcastEpisodeMetrics(){
  const id=$("podcastMetricEpisode").value;if(!id)return;
  const fields=["spotifyPlays","appleDownloads","youtubeViews","facebookViews","instagramViews","tiktokViews","averageMinutes","completionRate","shares","saves","comments","linkClicks","inquiries","bookings"];
  const record={measuredAt:$("podcastMetricDate").value||new Date().toISOString().slice(0,10),notes:$("podcastMetricNotes").value||""};
  fields.forEach(k=>{const raw=$(k).value;record[k]=raw===""?null:Number(raw);});
  podcastAnalytics[id]=record;saveLocal();await syncPodcastEpisodeMetrics(id);renderPodcastAnalytics();toast("تم حفظ إحصائيات الحلقة.");
}
function exportPodcastAnalytics(){
  const podcast=contentAssets.podcast_studio||{}, episodes=podcast.episodes||[];
  const cols=["episode_id","title","measured_at","spotify_plays","apple_downloads","youtube_views","facebook_views","instagram_views","tiktok_views","average_minutes","completion_rate","shares","saves","comments","link_clicks","inquiries","bookings","notes"];
  const rows=episodes.filter(ep=>podcastAnalytics[ep.id]).map(ep=>{const x=podcastAnalytics[ep.id];return [ep.id,ep.title,x.measuredAt,...["spotifyPlays","appleDownloads","youtubeViews","facebookViews","instagramViews","tiktokViews","averageMinutes","completionRate","shares","saves","comments","linkClicks","inquiries","bookings"].map(k=>x[k]??""),x.notes||""];});
  const csv=[cols,...rows].map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\n");
  download("wase3-el-taree2-podcast-analytics.csv","\\uFEFF"+csv,"text/csv;charset=utf-8");
}

async function copyTextValue(textValue){
  try{await navigator.clipboard.writeText(textValue);toast("تم النسخ.");}
  catch{const area=document.createElement("textarea");area.value=textValue;document.body.appendChild(area);area.select();const ok=document.execCommand("copy");area.remove();toast(ok?"تم النسخ.":"تعذر النسخ تلقائيًا؛ اضغط مطولًا على النص لنسخه.");}
}
async function copyPlatformVersion(platform){
  const day=contentAssets.days?.[studioDate]||{};
  const value=day.platform_versions?.[platform];
  if(platform==="Threads"){
    const source=typeof value==="string"?value.trim():"";
    if(!source){toast("نسخة Threads المستقلة غير مضافة لهذا اليوم.");return;}
    if(source.length>500){toast("نسخة Threads أطول من 500 حرف؛ تحتاج إعادة صياغة تحريرية، ولن نقصّها آليًا.");return;}
    await copyTextValue(source);return;
  }
  if(!value){toast("نسخة هذه المنصة غير مضافة.");return;}
  await copyTextValue(typeof value==="string"?value:JSON.stringify(value,null,2));
}
async function copyPlatformField(platform,field){
  const value=contentAssets.days?.[studioDate]?.platform_versions?.[platform]?.[field];
  if(typeof value!=="string"||!value.trim()){toast("النص المطلوب غير مضاف.");return;}
  await copyTextValue(value);
}
async function copyStudioAsset(){
  const day=contentAssets.days?.[studioDate]||{};
  const value=getStudioAssetValue(day,studioAsset);
  if(!value){toast("المحتوى غير مضاف لهذا اليوم بعد.");return;}
  await copyTextValue(typeof value==="string"?value:JSON.stringify(value,null,2));
}

let metricoolLive = null;
const METRICOOL_NETWORKS = [
  ["facebook","Facebook"],["instagram","Instagram"],["threads","Threads"],
  ["linkedin","LinkedIn"],["tiktok","TikTok"],["youtube","YouTube"]
];
function metricoolNumber(v){return v===null||v===undefined?"—":Number(v).toLocaleString("en-US");}
function renderMetricoolLive(){
  const grid=$("metricoolNetworkGrid"),status=$("metricoolStatus");
  if(!grid||!status)return;
  if(!metricoolLive?.networks){grid.innerHTML='<article class="card">لا توجد بيانات متاحة حاليًا.</article>';return;}
  const p=metricoolLive.period||{},updated=metricoolLive.updatedAt?new Date(metricoolLive.updatedAt):null;
  status.textContent="آخر تحديث: "+(updated&&!isNaN(updated)?updated.toLocaleString("ar-EG",{dateStyle:"medium",timeStyle:"short"}):"غير محدد")+" · الفترة: "+(p.from||"")+" إلى "+(p.to||"")+" · "+(metricoolLive.timezone||"");
  grid.innerHTML=METRICOOL_NETWORKS.map(([key,name])=>{
    const n=metricoolLive.networks[key]||{};
    const followerDate=n.followersAsOf?"آخر تسجيل: "+n.followersAsOf:"لا يوجد تاريخ متاح";
    const content=n.content===null||n.content===undefined?"—":metricoolNumber(n.content);
    return '<article class="card metricool-card"><div class="metricool-card-head"><h3>'+name+'</h3><span class="metricool-live-dot">متصل</span></div>'+
      '<div class="metricool-primary"><span>المتابعون / المشتركون</span><strong>'+metricoolNumber(n.followers)+'</strong><small>'+followerDate+'</small></div>'+
      '<div class="metricool-mini-grid"><div><span>'+String(n.viewLabel||"المشاهدات")+'</span><b>'+metricoolNumber(n.views)+'</b></div>'+
      '<div><span>التفاعلات</span><b>'+metricoolNumber(n.interactions)+'</b></div>'+
      '<div><span>'+String(n.contentLabel||"المحتوى")+'</span><b>'+content+'</b></div></div>'+
      (key==="instagram"&&n.reelsViews!==undefined?'<p class="hint">مشاهدات الريلز: '+metricoolNumber(n.reelsViews)+' · عدد الريلز: '+metricoolNumber(n.reels)+'</p>':"")+
      (key==="facebook"&&n.reels!==undefined?'<p class="hint">ريلز: '+metricoolNumber(n.reels)+' · ستوري: '+metricoolNumber(n.stories)+'</p>':"")+
      '</article>';
  }).join("");
}
async function loadMetricoolLive(showToast=false){
  const button=$("refreshMetricoolBtn"),status=$("metricoolStatus");
  if(button)button.disabled=true;
  if(status)status.textContent="جارٍ تحميل أحدث ملف إحصائيات…";
  try{
    const response=await fetch("data/metricool-live.json?v="+Date.now(),{cache:"no-store"});
    if(!response.ok)throw new Error("HTTP "+response.status);
    metricoolLive=await response.json();
    renderMetricoolLive();
    if(showToast)toast("تم تحميل آخر بيانات محفوظة من Metricool.");
  }catch(error){
    if(status)status.textContent="تعذر تحميل بيانات المنصات: "+(error?.message||"خطأ غير معروف");
    if(showToast)toast("تعذر تحديث البيانات.");
  }finally{if(button)button.disabled=false;}
}

function fillMetrics(date){
  const m=metrics[date]||{};$("metricDate").value=date;
  METRIC_FIELDS.forEach(k=>$(k).value=m[k]??"");$("metricNotes").value=m.notes||"";
}
function renderMetrics(){
  const dates=Object.keys(metrics).sort().reverse();
  $("metricsRows").innerHTML=dates.length?dates.map(d=>{const m=metrics[d];return `<tr><td>${d}</td><td>${fmtNum(m.igFollowers)}</td><td>${fmtNum(m.fbFollowers)}</td><td>${fmtNum(m.ttFollowers)}</td><td>${fmtNum(m.ytFollowers)}</td><td>${fmtNum(m.inquiries)}</td><td>${fmtNum(m.bookings)}</td></tr>`}).join(""):'<tr><td colspan="7">لا توجد بيانات مسجلة حتى الآن.</td></tr>';
}
function renderReports(){
  const ms=allMetrics(),views=ms.reduce((a,x)=>a+["igViews","fbViews","ttViews","ytViews"].reduce((b,k)=>b+Number(x[k]||0),0),0);
  const days=ms.length||0,inq=ms.reduce((a,x)=>a+Number(x.inquiries||0),0),book=ms.reduce((a,x)=>a+Number(x.bookings||0),0),rev=ms.reduce((a,x)=>a+Number(x.revenue||0),0);
  $("avgViews").textContent=fmtNum(days?Math.round(views/days):0);$("revenueTotal").textContent=fmtNum(rev);$("conversionRate").textContent=inq?(book/inq*100).toFixed(1)+"%":"—";
  const byMonth={};plan.forEach(p=>{const k=p.date.slice(0,7);byMonth[k]??={name:p.month,total:0,done:0};byMonth[k].total++;if(getLog(p.date).status==="تم النشر")byMonth[k].done++;});
  $("monthlyReport").innerHTML=Object.values(byMonth).map(m=>`<div class="month-line"><span>${esc(m.name)}</span><div class="month-track"><i style="width:${m.done/m.total*100}%"></i></div><b>${m.done}/${m.total}</b></div>`).join("");
}

const ANNUAL_CATEGORIES = ["حجز جلسة جديدة","تنفيذ جلسة","طلب محاضرة جديد","تنفيذ محاضرة","ورشة أو تدريب","تعاون مؤسسي","حلقة بودكاست","شهادة أو اعتماد مهني","إنجاز آخر"];
function renderAnnualRecords(){
  const year=Number($("annualYear")?.value||2027);
  const valid=annualRecords.filter(r=>r&&r.event_date&&ANNUAL_CATEGORIES.includes(r.category));
  const sum=items=>items.reduce((n,r)=>n+Number(r.quantity||1),0);
  $("annualTotal").textContent=fmtNum(sum(valid));
  $("annualEntries").textContent=fmtNum(valid.length);
  const yearly=valid.filter(r=>Number(String(r.event_date).slice(0,4))===year);
  $("annualYearTotal").textContent=fmtNum(sum(yearly));
  $("annualCategorySummary").innerHTML=ANNUAL_CATEGORIES.map(category=>{
    const items=yearly.filter(r=>r.category===category),count=sum(items);
    return '<div class="annual-category-line"><span>'+esc(category)+'</span><b>'+fmtNum(count)+'</b></div>';
  }).join("");
  const monthNames=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  const byMonth=Array.from({length:12},(_,i)=>({name:monthNames[i],count:sum(yearly.filter(r=>Number(String(r.event_date).slice(5,7))===i+1))}));
  const max=Math.max(1,...byMonth.map(x=>x.count));
  $("annualMonthlySummary").innerHTML=byMonth.map(m=>'<div class="month-line"><span>'+m.name+'</span><div class="month-track"><i style="width:'+(m.count/max*100)+'%"></i></div><b>'+fmtNum(m.count)+'</b></div>').join("");
  const rows=[...valid].sort((a,b)=>String(b.event_date).localeCompare(String(a.event_date))||String(b.created_at||"").localeCompare(String(a.created_at||"")));
  $("annualRecordCount").textContent=rows.length+" سجل";
  $("annualRecordsRows").innerHTML=rows.length?rows.map(r=>'<tr><td>'+esc(r.event_date)+'</td><td>'+esc(r.category)+'</td><td>'+fmtNum(r.quantity||1)+'</td><td>'+esc(r.notes||"—")+'</td><td><button class="btn btn-light annual-delete" data-id="'+esc(r.id)+'">حذف</button></td></tr>').join(""):'<tr><td colspan="5">لا توجد إنجازات مسجلة بعد.</td></tr>';
  document.querySelectorAll(".annual-delete").forEach(btn=>btn.onclick=()=>deleteAnnualRecord(btn.dataset.id));
}
async function saveAnnualRecord(){
  const category=$("annualRecordCategory").value,date=$("annualRecordDate").value;
  const quantity=Number($("annualRecordQuantity").value||1),notes=$("annualRecordNotes").value.trim();
  if(!ANNUAL_CATEGORIES.includes(category)||!date||!Number.isInteger(quantity)||quantity<1){toast("راجع نوع الإنجاز والتاريخ والعدد.");return;}
  const record={id:crypto.randomUUID(),event_date:date,category,quantity,notes,created_at:new Date().toISOString()};
  annualRecords.push(record);saveLocal();renderAnnualRecords();
  if(supabaseClient&&currentUser)await syncAnnualRecord(record);
  $("annualRecordNotes").value="";$("annualRecordQuantity").value="1";
  toast("تم حفظ الإنجاز.");
}
async function syncAnnualRecord(record){
  if(!supabaseClient||!currentUser)return;
  const {error}=await supabaseClient.from("annual_records").upsert({id:record.id,user_id:currentUser.id,event_date:record.event_date,category:record.category,quantity:record.quantity,notes:record.notes||"",created_at:record.created_at||new Date().toISOString()},{onConflict:"id"});
  if(error)toast("تم الحفظ محليًا، لكن تعذرت المزامنة: "+error.message);
}
async function deleteAnnualRecord(id){
  if(!confirm("تحذف السجل المحدد؟"))return;
  if(supabaseClient&&currentUser){
    const {error}=await supabaseClient.from("annual_records").delete().eq("id",id);
    if(error){toast("تعذر حذف السجل من قاعدة البيانات: "+error.message);return;}
  }
  annualRecords=annualRecords.filter(r=>r.id!==id);saveLocal();renderAnnualRecords();toast("تم حذف السجل.");
}
function exportAnnualRecords(){
  const payload={type:"samy-2027-annual-records",exportedAt:new Date().toISOString(),records:annualRecords};
  download("samy-2027-annual-records.json",JSON.stringify(payload,null,2),"application/json");
}

function renderAll(){renderDashboard();renderPlan();renderCalendar();renderAnnualRecords();}
function download(name,content,type){const a=document.createElement("a"),url=URL.createObjectURL(new Blob([content],{type}));a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
function backup(){return JSON.stringify({version:3,exportedAt:new Date().toISOString(),logs,metrics,podcastAnalytics,annualRecords},null,2);}
function exportCsv(){const cols=["date",...METRIC_FIELDS,"notes"];const rows=Object.keys(metrics).sort().map(d=>[d,...METRIC_FIELDS.map(k=>metrics[d][k]??""),metrics[d].notes??""]);const csv=[cols,...rows].map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");download("samy-2027-metrics.csv","\uFEFF"+csv,"text/csv;charset=utf-8");}
function configFromUI(){
  let url=$("supabaseUrl").value.trim().replace(/\/+$/,"");
  url=url.replace(/\/rest\/v1$/,"");
  return {url,key:$("supabaseKey").value.trim()};
}
function setConnection(online){$("connectionState").textContent=online?"متصل بقاعدة البيانات":"وضع محلي";$("connectionState").className="connection "+(online?"online":"offline");}
function authErrorMessage(error){
  const message=error?.message||String(error||"خطأ غير معروف");
  if(/failed to fetch|networkerror|load failed/i.test(message)) return "تعذر الوصول إلى Supabase. راجع Project URL، وتأكد أن المشروع يعمل وأن اتصال الإنترنت يسمح بالوصول إليه.";
  return message;
}
async function connect(url,key){
  const cleanUrl=String(url||"").trim().replace(/\/+$/,"").replace(/\/rest\/v1$/,"");
  const cleanKey=String(key||"").trim();
  if(!window.supabase) throw new Error("مكتبة Supabase لم يتم تحميلها. تحقق من الإنترنت أو جرّب تحديث الصفحة.");
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cleanUrl)) throw new Error("رابط المشروع غير صحيح. استخدم Project URL الأساسي بدون /rest/v1.");
  if(!cleanKey || cleanKey.startsWith("sb_secret_") || cleanKey.startsWith("service_role")) throw new Error("أدخل المفتاح العام sb_publishable_ أو anon public فقط. المفتاح السري غير مسموح.");
  if(!cleanKey.startsWith("sb_publishable_") && !cleanKey.startsWith("eyJ")) throw new Error("نوع المفتاح غير معروف. استخدم Publishable key أو anon public key.");
  try{
    const client=window.supabase.createClient(cleanUrl,cleanKey);
    const {data,error}=await client.auth.getSession();
    if(error) throw error;
    supabaseClient=client;currentUser=data?.session?.user||null;
    localStorage.setItem("samy2027_supabase",JSON.stringify({url:cleanUrl,key:cleanKey}));
    setConnection(true);
    $("authFeedback").textContent=currentUser?`تم الاتصال وتسجيل الدخول: ${currentUser.email}`:"تم الاتصال بقاعدة البيانات. سجّل الدخول للمزامنة.";
    if(currentUser) await loadRemote();
    return true;
  }catch(error){
    supabaseClient=null;currentUser=null;setConnection(false);
    localStorage.removeItem("samy2027_supabase");
    const message=authErrorMessage(error);
    if($("authFeedback")) $("authFeedback").textContent=message;
    throw new Error(message);
  }
}
async function loadRemote(){
  if(!supabaseClient||!currentUser)return;
  const {data,error}=await supabaseClient.from("daily_logs").select("*");
  if(error){toast("تعذر تحميل البيانات: "+error.message);return;}
  (data||[]).forEach(row=>{const localLog=logs[row.log_date]||{};logs[row.log_date]={...localLog,status:row.status,published_url:row.published_url,content_notes:row.content_notes,platform_tracking:localLog.platform_tracking||{}};metrics[row.log_date]=row.metrics||{};});
  const podcastResult=await supabaseClient.from("podcast_episode_metrics").select("*");
  if(podcastResult.error){toast("تعذر تحميل إحصائيات البودكاست من Supabase. شغّل تحديث supabase-schema.sql أولًا.");}
  else (podcastResult.data||[]).forEach(row=>{podcastAnalytics[row.episode_id]=row.metrics||{};});
  const annualResult=await supabaseClient.from("annual_records").select("*");
  if(annualResult.error){console.error("Annual records load failed:",annualResult.error);toast("تعذر تحميل سجل الإنجازات ("+(annualResult.error.code||"بدون رمز")+"): "+annualResult.error.message);}
  else { const remoteIds=new Set((annualResult.data||[]).map(row=>row.id)); annualRecords=annualRecords.filter(row=>!remoteIds.has(row.id)); annualRecords.push(...(annualResult.data||[])); }
  saveLocal();renderAll();setConnection(true);
}
async function syncOne(date){
  if(!supabaseClient||!currentUser)return;
  const l=getLog(date),m=metrics[date]||{};
  const {error}=await supabaseClient.from("daily_logs").upsert({user_id:currentUser.id,log_date:date,status:l.status,published_url:l.published_url||"",content_notes:l.content_notes||"",metrics:m,updated_at:new Date().toISOString()},{onConflict:"user_id,log_date"});
  if(error)toast("حفظ محليًا، وتعذرت المزامنة: "+error.message);
}
async function syncPodcastEpisodeMetrics(episodeId){
  if(!supabaseClient||!currentUser||!podcastAnalytics[episodeId])return;
  const {error}=await supabaseClient.from("podcast_episode_metrics").upsert({user_id:currentUser.id,episode_id:episodeId,metrics:podcastAnalytics[episodeId],updated_at:new Date().toISOString()},{onConflict:"user_id,episode_id"});
  if(error)toast("حُفظت الإحصائيات محليًا، وتعذرت مزامنتها: "+error.message);
}
async function syncAll(){
  if(!supabaseClient||!currentUser)return;
  const dates=[...new Set([...Object.keys(logs),...Object.keys(metrics)])];
  for(const d of dates)await syncOne(d);
  for(const id of Object.keys(podcastAnalytics))await syncPodcastEpisodeMetrics(id);
  for(const record of annualRecords)await syncAnnualRecord(record);
}
function initTabs(){
  document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
  $("studioDate").onchange=()=>{studioDate=$("studioDate").value;renderStudio();};
  $("calendarPrev").onclick=()=>{calendarMonth=Math.max(0,calendarMonth-1);renderCalendar();};
  $("calendarNext").onclick=()=>{calendarMonth=Math.min(11,calendarMonth+1);renderCalendar();};
  $("calendarMonthSelect").onchange=()=>{calendarMonth=Number($("calendarMonthSelect").value);renderCalendar();};
  $("calendarToday").onclick=()=>{const now=new Date();if(now.getFullYear()===2027){calendarMonth=now.getMonth();selectedDate=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");}else{calendarMonth=0;selectedDate=plan[0]?.date||"2027-01-01";}renderCalendar();renderDetail();};
  document.querySelectorAll("[data-asset]").forEach(b=>b.onclick=()=>{studioAsset=b.dataset.asset;renderStudio();});
  $("copyStudioAsset").onclick=copyStudioAsset;
  renderPodcast();
  document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>showTab(b.dataset.go));
}
function showTab(id){document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===id));document.querySelectorAll(".panel").forEach(p=>p.classList.toggle("active",p.id===id));}

/* Channel Publisher — content-linked, browser-local two-image workflow. */
const CHANNEL_QUEUE_KEY="samy2027_channel_queue_v1";
const CHANNEL_DB_NAME="samy2027_channel_media_v1";
let channelQueue=[];
function channelDb(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(CHANNEL_DB_NAME,2);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("images"))req.result.createObjectStore("images");if(!req.result.objectStoreNames.contains("videos"))req.result.createObjectStore("videos");};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
}
async function channelMediaPut(id,file){
  const db=await channelDb();
  return new Promise((resolve,reject)=>{const tx=db.transaction("images","readwrite");tx.objectStore("images").put(file,id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});
}
async function channelMediaGet(id){
  const db=await channelDb();
  return new Promise((resolve,reject)=>{const tx=db.transaction("images","readonly"),r=tx.objectStore("images").get(id);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);});
}
async function channelMediaDelete(id){
  const db=await channelDb();
  return new Promise((resolve,reject)=>{const tx=db.transaction("images","readwrite");tx.objectStore("images").delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});
}
async function channelVideoPut(id,file){
  const db=await channelDb();
  return new Promise((resolve,reject)=>{const tx=db.transaction("videos","readwrite");tx.objectStore("videos").put(file,id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});
}
async function channelVideoGet(id){
  const db=await channelDb();
  return new Promise((resolve,reject)=>{const tx=db.transaction("videos","readonly"),r=tx.objectStore("videos").get(id);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);});
}
async function channelVideoDelete(id){
  const db=await channelDb();
  return new Promise((resolve,reject)=>{const tx=db.transaction("videos","readwrite");tx.objectStore("videos").delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});
}
function channelLoad(){try{channelQueue=JSON.parse(localStorage.getItem(CHANNEL_QUEUE_KEY)||"[]");if(!Array.isArray(channelQueue))channelQueue=[];}catch{channelQueue=[];}}
function channelSave(){localStorage.setItem(CHANNEL_QUEUE_KEY,JSON.stringify(channelQueue));}
function channelNowLocal(){const d=new Date(),p=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes());}
function channelEscape(v){return esc(v);}
function channelSelectedDay(){
  const date=$("channelContentDate")?.value||studioDate||selectedDate||plan[0]?.date;
  return {date,planItem:getPlan(date),day:contentAssets.days?.[date]||{}};
}
const CHANNEL_MANUAL_PLATFORMS=[
  {platform:"WhatsApp",label:"WhatsApp Channel",orientation:"landscape",imageId:"channelLandscapeImage",url:"https://whatsapp.com/channel/0029VbE8VzSBPzjYEY0Q6Q3C"},
  {platform:"Telegram",label:"Telegram",orientation:"landscape",imageId:"channelLandscapeImage",url:"https://t.me/samygamalisakhron"},
  {platform:"YouTube",label:"YouTube",orientation:"video",videoId:"channelYouTubeVideo",url:"intent://www.youtube.com/upload#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url=https%3A%2F%2Fwww.youtube.com%2Fupload;end"},
  {platform:"TikTok",label:"TikTok",orientation:"portrait",imageId:"channelPortraitImage",url:"intent://www.tiktok.com/upload#Intent;scheme=https;package=com.zhiliaoapp.musically;S.browser_fallback_url=https%3A%2F%2Fwww.tiktok.com%2Fupload;end"},
  {platform:"Threads",label:"Threads",orientation:"portrait",imageId:"channelPortraitImage",url:"https://www.threads.net/"}
];
function channelCaptionFor(day,platform){
  const versions=day?.platform_versions||{};
  let value=versions[platform],title="";
  if(platform==="YouTube"&&value&&typeof value==="object"){title=value.title||"";value=value.description||value.caption||"";}
  else if(value&&typeof value==="object")value=value.description||value.caption||"";
  let caption=typeof value==="string"?value.trim():"";
  if(!caption)caption=[day?.caption||"",day?.hashtags||""].filter(Boolean).join("\n\n").trim();
  return {caption,title};
}
function channelDayReady(date){
  const day=contentAssets.days?.[date]||{};
  return CHANNEL_MANUAL_PLATFORMS.every(x=>!!channelCaptionFor(day,x.platform).caption);
}
function channelRenderDrafts(){
  const host=$("channelImageDrafts");if(!host)return;
  const {date,planItem,day}=channelSelectedDay();
  const landscape=$("channelLandscapeImage")?.files?.[0],portrait=$("channelPortraitImage")?.files?.[0],youtubeVideo=$("channelYouTubeVideo")?.files?.[0];
  const missing=CHANNEL_MANUAL_PLATFORMS.filter(x=>!channelCaptionFor(day,x.platform).caption).map(x=>x.label);
  host.innerHTML='<div class="channel-linked-summary"><b>'+channelEscape(planItem?.title||"اختر يوم محتوى")+'</b><span>'+channelEscape(date||"")+' · '+channelEscape(planItem?.series||"")+'</span><p>خمس منصات في قائمة واحدة، والكابشن يُسحب تلقائيًا من مكتبة اليوم.</p></div>'+
    '<div class="channel-image-status"><div><b>الصورة الأفقية</b><span>WhatsApp · Telegram</span><small>'+(landscape?channelEscape(landscape.name):"لم يتم اختيار الصورة")+'</small></div><div><b>الصورة الرأسية</b><span>TikTok · Threads</span><small>'+(portrait?channelEscape(portrait.name):"لم يتم اختيار الصورة")+'</small></div><div><b>فيديو YouTube</b><span>YouTube Shorts أو فيديو طويل</span><small>'+(youtubeVideo?channelEscape(youtubeVideo.name):"لم يتم اختيار الفيديو")+'</small></div></div>'+
    '<div class="channel-platform-preview">'+CHANNEL_MANUAL_PLATFORMS.map(x=>{const c=channelCaptionFor(day,x.platform);return '<div class="channel-platform-row"><div class="channel-platform-main"><b>'+x.label+'</b><small>'+(x.orientation==="video"?"فيديو YouTube":x.orientation==="portrait"?"الصورة الرأسية":"الصورة الأفقية")+' · '+(c.caption?"الكابشن جاهز":"لا يوجد كابشن")+'</small></div><span class="channel-platform-side">'+(x.orientation==="video"?(youtubeVideo?"الفيديو جاهز":"بانتظار فيديو YouTube"):x.orientation==="portrait"?(portrait?"الصورة جاهزة":"بانتظار الصورة الرأسية"):(landscape?"الصورة جاهزة":"بانتظار الصورة الأفقية"))+'</span></div>';}).join("")+'</div>'+
    (missing.length?'<p class="hint channel-warning">المحتوى غير مكتمل لهذه المنصات: '+channelEscape(missing.join("، "))+'</p>':'<p class="hint">كل نسخ المحتوى الخمس جاهزة.</p>');
  $("saveChannelBatch").disabled=!(landscape&&portrait&&youtubeVideo&&planItem&&!missing.length);
}
async function channelCopyCaption(text){
  if(!text)return false;
  try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(text);return true;}}
  catch(error){console.warn("Clipboard API failed",error);}
  try{const field=document.createElement("textarea");field.value=text;field.setAttribute("readonly","");field.style.position="fixed";field.style.left="-9999px";field.style.top="0";document.body.appendChild(field);field.focus();field.select();field.setSelectionRange(0,field.value.length);const copied=document.execCommand("copy");field.remove();return !!copied;}
  catch(error){console.warn("Clipboard fallback failed",error);return false;}
}
function channelStatus(item){if(item.status==="published")return "تم النشر";return new Date(item.scheduledAt).getTime()<=Date.now()?"حان موعده":"قادم";}
function channelRenderQueue(){
  const host=$("channelQueue");if(!host)return;
  const visibleQueue=channelQueue.filter(x=>CHANNEL_MANUAL_PLATFORMS.some(p=>p.platform===x.platform));
  const counts={upcoming:0,due:0,published:0};
  visibleQueue.forEach(x=>{const s=channelStatus(x);if(s==="قادم")counts.upcoming++;else if(s==="حان موعده")counts.due++;else counts.published++;});
  $("channelUpcoming").textContent=counts.upcoming;$("channelDue").textContent=counts.due;$("channelPublished").textContent=counts.published;
  if(!visibleQueue.length){host.innerHTML='<p class="hint">لا توجد تذكيرات بعد. أضف المحتوى لإنشاء خمسة تذكيرات منفصلة.</p>';return;}
  const sorted=visibleQueue.slice().sort((a,b)=>a.scheduledAt.localeCompare(b.scheduledAt));
  host.innerHTML=sorted.map(x=>{const spec=CHANNEL_MANUAL_PLATFORMS.find(p=>p.platform===x.platform)||{};return '<div class="channel-platform-row channel-queue-platform" data-queue-id="'+channelEscape(x.id)+'"><div class="channel-platform-main"><b>'+channelEscape(spec.label||x.platform)+'</b><small>'+channelEscape(x.contentTitle||"")+' · '+channelEscape(x.contentDate||"")+' · '+(x.orientation==="video"?"فيديو":x.orientation==="portrait"?"رأسي":"أفقي")+' · '+new Date(x.scheduledAt).toLocaleString("ar-EG",{dateStyle:"medium",timeStyle:"short"})+'</small><span class="channel-state">'+channelStatus(x)+'</span></div><div class="channel-platform-side"><button class="btn btn-primary" data-channel-share>جهّز النشر</button>'+(x.status!=="published"?'<button class="btn btn-light" data-channel-published>تأكيد النشر</button>':'')+'<button class="btn btn-danger" data-channel-delete>حذف</button></div></div>';}).join("");
  host.querySelectorAll("[data-channel-published]").forEach(b=>b.onclick=()=>{const row=b.closest("[data-queue-id]"),item=channelQueue.find(x=>x.id===row.dataset.queueId);if(item){item.status="published";item.publishedAt=new Date().toISOString();channelSave();channelRenderQueue();toast("تم تسجيل النشر بعد تأكيدك.");}});
  host.querySelectorAll("[data-channel-delete]").forEach(b=>b.onclick=async()=>{const row=b.closest("[data-queue-id]"),id=row.dataset.queueId,removed=channelQueue.find(x=>x.id===id);channelQueue=channelQueue.filter(x=>x.id!==id);channelSave();if(removed?.videoId)await channelVideoDelete(removed.videoId);else await channelMediaDelete(id);channelRenderQueue();toast("تم حذف التذكير والملف المرتبط به.");});
  host.querySelectorAll("[data-channel-share]").forEach(b=>b.onclick=async()=>{
    const row=b.closest("[data-queue-id]"),item=channelQueue.find(x=>x.id===row.dataset.queueId);if(!item)return;
    const spec=CHANNEL_MANUAL_PLATFORMS.find(p=>p.platform===item.platform);if(!spec)return;
    const tab=window.open("about:blank","_blank");
    try{
      const copied=await channelCopyCaption(item.caption||"");
      const file=item.videoId?await channelVideoGet(item.videoId):await channelMediaGet(item.id);if(!file)throw new Error(item.videoId?"ملف فيديو YouTube غير موجود في التخزين المحلي.":"ملف الصورة غير موجود في التخزين المحلي.");
      download(item.name,await file.arrayBuffer(),file.type||"application/octet-stream");
      if(tab&&!tab.closed)tab.location.href=spec.url;else window.location.href=spec.url;
      toast("تم تنزيل "+(item.videoId?"فيديو YouTube":"الصورة")+" و"+(copied?"نسخ كابشن "+spec.label+". ":"تعذر النسخ التلقائي؛ راجع نص المحتوى في الصف. ")+"أكمل النشر يدويًا.");
    }catch(error){if(tab&&!tab.closed)tab.close();toast(error.message||"تعذر تجهيز المحتوى.");}
  });
}
async function channelSaveDrafts(){
  const {date,planItem,day}=channelSelectedDay();
  const landscape=$("channelLandscapeImage")?.files?.[0],portrait=$("channelPortraitImage")?.files?.[0],youtubeVideo=$("channelYouTubeVideo")?.files?.[0],scheduledAt=$("channelScheduleAt")?.value;
  if(!planItem||!landscape||!portrait||!youtubeVideo){toast("اختر يوم المحتوى وارفع الصورة الأفقية والرأسية وفيديو YouTube.");return;}
  if(!youtubeVideo.type.startsWith("video/")||youtubeVideo.size>500*1024*1024){toast("ارفع ملف فيديو صالحًا، وبحجم لا يتجاوز 500 MB.");return;}
  if(!scheduledAt){toast("حدد موعد التذكير.");return;}
  if(!channelDayReady(date)){toast("محتوى اليوم غير مكتمل. اختر يومًا آخر.");return;}
  const timestamp=new Date(scheduledAt).toISOString(),saved=[];
  for(const spec of CHANNEL_MANUAL_PLATFORMS){
    const {caption,title}=channelCaptionFor(day,spec.platform),file=spec.orientation==="video"?youtubeVideo:spec.orientation==="portrait"?portrait:landscape,id=crypto.randomUUID();
    if(spec.orientation==="video")await channelVideoPut(id,file);else await channelMediaPut(id,file);
    saved.push({id,videoId:spec.orientation==="video"?id:null,name:file.name,caption,title:title||(spec.platform==="YouTube"?planItem.title:""),contentDate:date,contentTitle:planItem.title,platform:spec.platform,orientation:spec.orientation,scheduledAt:timestamp,status:"scheduled",createdAt:new Date().toISOString()});
  }
  channelQueue=channelQueue.filter(x=>!CHANNEL_MANUAL_PLATFORMS.some(p=>p.platform===x.platform));
  channelQueue.push(...saved);channelSave();
  $("channelLandscapeImage").value="";$("channelPortraitImage").value="";$("channelYouTubeVideo").value="";
  channelRenderDrafts();channelRenderQueue();
  toast("تم إنشاء خمسة تذكيرات، مع حفظ فيديو YouTube منفصلًا.");
}
function initChannelPublisher(){
  channelLoad();
  const dateSelect=$("channelContentDate");
  if(dateSelect){
    dateSelect.innerHTML=plan.map(p=>'<option value="'+p.date+'" '+(channelDayReady(p.date)?"":"disabled")+'>'+p.date+' — '+channelEscape(p.title)+(channelDayReady(p.date)?"":" · المحتوى غير مكتمل")+'</option>').join("");
    const preferred=studioDate||selectedDate||plan[0]?.date;
    dateSelect.value=plan.some(p=>p.date===preferred&&channelDayReady(preferred))?preferred:(plan.find(p=>channelDayReady(p.date))?.date||plan[0].date);
    dateSelect.addEventListener("change",channelRenderDrafts);
  }
  ["channelLandscapeImage","channelPortraitImage"].forEach(id=>$(id).addEventListener("change",e=>{
    const file=e.target.files?.[0];if(file&&(!file.type.startsWith("image/")||file.size>8*1024*1024)){toast("ارفع صورة فقط، وبحجم لا يتجاوز 8 MB.");e.target.value="";}
    channelRenderDrafts();
  }));
  $("channelYouTubeVideo").addEventListener("change",e=>{
    const file=e.target.files?.[0];if(file&&(!file.type.startsWith("video/")||file.size>500*1024*1024)){toast("ارفع ملف فيديو صالحًا، وبحجم لا يتجاوز 500 MB.");e.target.value="";}
    channelRenderDrafts();
  });
  $("channelScheduleAt").value=channelNowLocal();
  $("saveChannelBatch").onclick=channelSaveDrafts;
  $("clearChannelSelection").onclick=()=>{$("channelLandscapeImage").value="";$("channelPortraitImage").value="";$("channelYouTubeVideo").value="";channelRenderDrafts();};
  $("refreshChannelQueue").onclick=channelRenderQueue;
  channelRenderDrafts();channelRenderQueue();
}
async function boot(){
  const res=await fetch("data/content-2027.json?v=20261229-platform-tracker-green-v2",{cache:"no-store"});
  if(!res.ok) throw new Error("تعذر تحميل خطة المحتوى: "+res.status);
  plan=await res.json();
  if(!Array.isArray(plan)||plan.length!==365||!plan[0]?.date) throw new Error("ملف خطة المحتوى غير صالح أو لا يحتوي على 365 يومًا");
  contentAssets={days:{}};try{const contentRes=await fetch("data/content-assets-2027.json?v=20261229-platform-tracker-green-v2",{cache:"no-store"});if(!contentRes.ok)throw new Error("HTTP "+contentRes.status);const baseAssets=await contentRes.json();if(!baseAssets||typeof baseAssets!=="object"||!baseAssets.days)throw new Error("تنسيق مكتبة المحتوى الأساسية غير صالح");contentAssets=baseAssets;}catch(error){console.error("تعذر تحميل المكتبة الأساسية:",error);}const extraMonths=await Promise.all([8,9,10,11,12].map(async m=>{const file="data/content-assets-2027-"+String(m).padStart(2,"0")+".json?v=20261229-platform-tracker-green-v2";try{const response=await fetch(file,{cache:"no-store"});if(!response.ok)throw new Error("HTTP "+response.status);const monthFile=await response.json();return {month:m,days:monthFile.days||{},error:null};}catch(error){console.error("تعذر تحميل ملف الشهر "+m+":",error);return {month:m,days:{},error:String(error)};}}));extraMonths.forEach(monthFile=>Object.assign(contentAssets.days,monthFile.days||{}));try{const fixesRes=await fetch("data/content-assets-2027-fixes.json?v=20261229-platform-tracker-green-v2",{cache:"no-store"});if(!fixesRes.ok)throw new Error("HTTP "+fixesRes.status);const fixes=await fixesRes.json();Object.entries(fixes.days||{}).forEach(([date,patch])=>{const current=contentAssets.days[date]||{};contentAssets.days[date]={...current,...patch,platform_versions:{...(current.platform_versions||{}),...(patch.platform_versions||{})},platform_hashtags:{...(current.platform_hashtags||{}),...(patch.platform_hashtags||{})}};});}catch(error){console.error("تعذر تحميل تصحيحات المكتبة:",error);}
  try{const podcastRes=await fetch("data/podcast-2027.json?v=20261227-review1",{cache:"no-store"});if(!podcastRes.ok)throw new Error("HTTP "+podcastRes.status);contentAssets.podcast_studio=await podcastRes.json();}catch(error){console.error("تعذر تحميل مكتبة البودكاست:",error);contentAssets.podcast_studio={formats:[],episodes:[]};}
  if(!contentAssets||typeof contentAssets!=="object")contentAssets={days:{}};
  contentAssets.days??={};
  const local=getLocal();logs=local.logs||{};metrics=local.metrics||{};podcastAnalytics=local.podcastAnalytics||{};annualRecords=Array.isArray(local.annualRecords)?local.annualRecords:[];
  initMonthFilter();initTabs();initChannelPublisher();$("authButton").onclick=()=>showTab("settings");const now=new Date();calendarMonth=now.getFullYear()===2027?now.getMonth():0;selectedDate=now.getFullYear()===2027?[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-"):plan[0].date;studioDate=selectedDate;renderAll();renderDetail();renderStudio();renderPodcast();loadMetricoolLive();$("refreshMetricoolBtn").onclick=()=>loadMetricoolLive(true);
  $("searchInput").oninput=renderPlan;$("monthFilter").onchange=renderPlan;$("statusFilter").onchange=renderPlan;
  $("downloadBackup").onclick=()=>download("samy-2027-backup.json",backup(),"application/json");
  $("annualRecordDate").value=new Date().toISOString().slice(0,10);
  $("saveAnnualRecord").onclick=saveAnnualRecord;
  $("annualYear").onchange=renderAnnualRecords;
  $("exportAnnualRecords").onclick=exportAnnualRecords;
  $("importBackup").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());logs=data.logs||{};annualRecords=Array.isArray(data.annualRecords)?data.annualRecords:annualRecords;saveLocal();await syncAll();renderAll();toast("تم استيراد النسخة الاحتياطية");}catch{toast("ملف النسخة الاحتياطية غير صالح");}};
  $("resetLocal").onclick=()=>{if(confirm("هل أنت متأكد؟ سيتم مسح بيانات هذا المتصفح فقط.")){logs={};annualRecords=[];saveLocal();renderAll();toast("تم مسح بيانات المتصفح");}};
  $("connectSupabase").onclick=async()=>{const c=configFromUI();if(!c.url||!c.key){toast("أدخل الرابط والمفتاح العام أولًا");return;}toast("جارٍ اختبار الاتصال…");try{await connect(c.url,c.key);toast("تم الاتصال بقاعدة البيانات.");}catch(error){toast("فشل الاتصال: "+authErrorMessage(error));}};
  $("disconnectSupabase").onclick=async()=>{try{if(supabaseClient)await supabaseClient.auth.signOut();}catch(error){console.warn("تعذر إنهاء جلسة Supabase:",error);}supabaseClient=null;currentUser=null;localStorage.removeItem("samy2027_supabase");setConnection(false);$("authFeedback").textContent="تم فصل الاتصال من هذا المتصفح.";toast("تم فصل الاتصال");};
  $("signUp").onclick=async()=>{try{if(!supabaseClient)throw new Error("اختبر الاتصال بقاعدة البيانات أولًا.");const email=$("authEmail").value.trim(),password=$("authPassword").value;if(!email||!password)throw new Error("اكتب البريد الإلكتروني وكلمة المرور أولًا.");const {data,error}=await supabaseClient.auth.signUp({email,password});if(error)throw error;$("authFeedback").textContent=data.user&&!data.session?"تم إرسال رسالة تأكيد إلى بريدك الإلكتروني. افتحها ثم سجّل الدخول.":"تم إنشاء الحساب بنجاح.";if(data.user&&!data.session)toast("راجع بريدك لتأكيد الحساب.");}catch(error){$("authFeedback").textContent=authErrorMessage(error);toast("تعذر إنشاء الحساب: "+authErrorMessage(error));}};
  $("signIn").onclick=async()=>{try{if(!supabaseClient)throw new Error("اختبر الاتصال بقاعدة البيانات أولًا.");const email=$("authEmail").value.trim(),password=$("authPassword").value;if(!email||!password)throw new Error("اكتب البريد الإلكتروني وكلمة المرور أولًا.");const {data,error}=await supabaseClient.auth.signInWithPassword({email,password});if(error)throw error;currentUser=data.user;setConnection(true);await loadRemote();await syncAll();$("authFeedback").textContent="تم تسجيل الدخول والمزامنة.";}catch(error){$("authFeedback").textContent=authErrorMessage(error);toast("تعذر تسجيل الدخول: "+authErrorMessage(error));}};
  $("signOut").onclick=async()=>{try{if(supabaseClient){const {error}=await supabaseClient.auth.signOut();if(error)throw error;}currentUser=null;setConnection(!!supabaseClient);$("authFeedback").textContent="تم تسجيل الخروج.";toast("تم تسجيل الخروج.");}catch(error){$("authFeedback").textContent=authErrorMessage(error);toast("تعذر تسجيل الخروج: "+authErrorMessage(error));}};
  window.__samyHandlersReady = true;
  let saved=null;try{const raw=localStorage.getItem("samy2027_supabase");saved=raw?JSON.parse(raw):null;}catch(err){console.warn("إعدادات المزامنة المحفوظة غير صالحة، تم تجاهلها.",err);localStorage.removeItem("samy2027_supabase");}if(saved?.url&&saved?.key){$("supabaseUrl").value=saved.url;$("supabaseKey").value=saved.key;try{await connect(saved.url,saved.key);}catch(error){console.warn("تعذر الاتصال بالإعدادات المحفوظة:",error);}}
}

// Emergency controls: keep database actions available even if the content plan
// fails to initialize. Normal handlers take over once boot() has wired them.
document.addEventListener("click", async (event) => {
  if (window.__samyHandlersReady) return;
  const button = event.target.closest("button");
  if (!button) return;
  try {
    if (button.id === "authButton") { showTab("settings"); return; }
    if (button.id === "connectSupabase") {
      const c = configFromUI();
      if (!c.url || !c.key) { toast("أدخل رابط المشروع والمفتاح العام أولًا"); return; }
      toast("جارٍ الاتصال بقاعدة البيانات…");
      await connect(c.url, c.key);
      return;
    }
    if (button.id === "signUp") {
      if (!supabaseClient) { toast("احفظ إعدادات Supabase أولًا"); return; }
      const email = $("authEmail").value.trim(), password = $("authPassword").value;
      if (!email || !password) { $("authFeedback").textContent = "اكتب البريد الإلكتروني وكلمة المرور أولًا."; return; }
      const {data,error} = await supabaseClient.auth.signUp({email,password});
      $("authFeedback").textContent = error?.message || "تم إرسال طلب إنشاء الحساب. راجع بريدك إذا كان تأكيد البريد مفعّلًا.";
      return;
    }
  } catch (error) {
    const message = error?.message || "حدث خطأ غير معروف";
    if ($("authFeedback")) $("authFeedback").textContent = message;
    toast("تعذر تنفيذ الأمر: " + message);
  }
});

boot().catch(err=>{console.error("SAMY 2027 boot error:",err);const t=$("toast");if(t){t.textContent="تعذر تشغيل الموقع: "+(err?.message||"خطأ غير معروف");t.classList.add("show");}});
