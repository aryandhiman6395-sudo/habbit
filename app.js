// Habitly — private, device-local habit tracker (no account required)

const $ = id => document.getElementById(id);
const todayKey = () => dateKey(new Date());
const dateKey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const parseKey = k => { const [y,m,d]=k.split("-").map(Number); return new Date(y,m-1,d); };
const shiftDate = (d,n) => { const x=new Date(d); x.setDate(x.getDate()+n); return x; };
const dayNames = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const defaultState = () => ({habits:[],logs:{},goal:3,theme:"dark",createdAt:todayKey()});
let state = defaultState(), selectedCategory="All", calendarCursor=new Date(), selectedCalendarDate=todayKey(), toastTimer;
// LocalStorage is scoped to this browser profile and website origin on each device.
const localKey = "habitly_device_data_v2";


function notify(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2300)}
function saveLocal(){
  try { localStorage.setItem(localKey, JSON.stringify(state)); }
  catch (error) { console.error(error); notify("Device storage is full or unavailable. Export a backup."); }
}
function setSync(label,online=false){$("sync-status").textContent=label;$("sync-status").previousElementSibling.classList.toggle("online",online)}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function isScheduled(h,date){const day=date.getDay();if(h.schedule==="weekdays")return day>=1&&day<=5;if(h.schedule==="weekends")return day===0||day===6;if(h.schedule==="custom")return (h.days||[]).includes(day);return true}
function isDone(h,key){return !!state.logs[key]?.[h.id]}
function scheduledHabits(date){return state.habits.filter(h=>h.active!==false&&isScheduled(h,date))}
function getStreak(h){let cursor=new Date();let key=dateKey(cursor);if(!isScheduled(h,cursor)||!isDone(h,key))cursor=shiftDate(cursor,-1);let count=0;for(let i=0;i<500;i++){if(!isScheduled(h,cursor)){cursor=shiftDate(cursor,-1);continue}if(isDone(h,dateKey(cursor))){count++;cursor=shiftDate(cursor,-1)}else break}return count}
function habitRate(h,days=7){let total=0,done=0;for(let i=0;i<days;i++){const d=shiftDate(new Date(),-i);if(isScheduled(h,d)){total++;if(isDone(h,dateKey(d)))done++}}return total?Math.round(done/total*100):0}
function completionForDate(date){const list=scheduledHabits(date);const done=list.filter(h=>isDone(h,dateKey(date))).length;return {done,total:list.length,pct:list.length?Math.round(done/list.length*100):0}}
function applyTheme(){
  const light = state.theme === "light";
  document.body.classList.toggle("light", light);
  document.documentElement.style.colorScheme = light ? "light" : "dark";
  document.documentElement.dataset.theme = light ? "light" : "dark";
  const meta = $("meta-theme-color"); if (meta) meta.content = light ? "#f5f5f4" : "#0b0b0c";
  document.querySelectorAll(".theme-choice").forEach(b=>b.classList.toggle("active",b.dataset.theme===state.theme));
}
async function persist(){saveLocal();setSyncStatus()}
function setSyncStatus(){const label=document.getElementById("storage-indicator");if(label)label.textContent="Saved on this device"}
function loadLocal(){
  let raw = null;
  try { raw = localStorage.getItem(localKey) || localStorage.getItem("habitly_local_v1"); }
  catch (error) { console.error("Local storage unavailable", error); }
  if(raw){try{state={...defaultState(),...JSON.parse(raw)};saveLocal();}catch(error){console.error("Could not read saved Habitly data",error);state=defaultState();}}
  else state=defaultState();
  applyTheme();renderAll();
}
function openModal(id){$(id).classList.add("open")}
function closeModal(id){$(id).classList.remove("open")}
function openHabitForm(habit=null){$("habit-form").reset();$("habit-id").value=habit?.id||"";$("modal-title").textContent=habit?"Edit habit":"Create a habit";$("habit-name").value=habit?.name||"";$("habit-category").value=habit?.category||"Health";$("habit-icon").value=habit?.icon||"✦";$("habit-schedule").value=habit?.schedule||"daily";$("day-picker").classList.toggle("show",!!habit&&habit.schedule==="custom");document.querySelectorAll("#day-picker input").forEach(c=>c.checked=(habit?.days||[]).includes(Number(c.value)));openModal("habit-modal")}
function renderHabit(h,showCheck=true){const done=isDone(h,todayKey());return `<article class="habit-item"><div class="habit-icon">${escapeHTML(h.icon||"✦")}</div><div class="habit-info"><b>${escapeHTML(h.name)}</b><div class="habit-meta"><span class="category-tag">${escapeHTML(h.category)}</span><span>🔥 ${getStreak(h)} day streak</span></div></div>${showCheck?`<button class="check-button ${done?"done":""}" data-toggle="${h.id}" aria-label="Mark ${escapeHTML(h.name)} complete">${done?"✓":"✓"}</button>`:""}<div class="habit-actions"><button class="mini-action" data-edit="${h.id}" title="Edit">✎</button><button class="mini-action" data-delete="${h.id}" title="Delete">×</button></div></article>`}
function renderToday(){const date=new Date(),list=scheduledHabits(date),done=list.filter(h=>isDone(h,todayKey())).length,pct=list.length?Math.round(done/list.length*100):0;$("today-percent").textContent=pct+"%";$("today-percent").style.setProperty("--progress",pct+"%");$("today-fraction").textContent=`${done} of ${list.length} completed`;$("today-progress-bar").style.width=pct+"%";$("progress-message").textContent=pct===100&&list.length?"Everything done. Excellent work.":pct>0?"You're building momentum. Keep going.":"Start with one small win.";const goal=Math.max(1,state.goal||3);$("mobile-goal-caption").textContent=`Complete ${goal} habits`;$("mobile-goal-count").textContent=`${done} / ${goal}`;$("mobile-goal-bar").style.width=Math.min(100,done/goal*100)+"%";$("today-habits").innerHTML=list.map(h=>renderHabit(h)).join("");$("today-empty").classList.toggle("show",!list.length);$("current-streak").innerHTML=`${state.habits.length?Math.max(0,...state.habits.map(getStreak)) : 0} <small>days</small>`;const ranked=state.habits.map(h=>({h,rate:habitRate(h,30)})).sort((a,b)=>b.rate-a.rate)[0];$("best-habit").textContent=ranked?.h.name||"—";$("best-habit-rate").textContent=ranked?`${ranked.rate}% completion in 30 days`:"Complete habits to see your best";$("day-number").textContent=`DAY ${String(Math.max(1,Math.floor((new Date()-parseKey(state.createdAt||todayKey()))/86400000)+1)).padStart(2,"0")}`;$("welcome-date").textContent=date.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}).toUpperCase()}
function renderHabits(){const list=state.habits.filter(h=>selectedCategory==="All"||h.category===selectedCategory);$("all-habits").innerHTML=list.map(h=>renderHabit(h,false)).join("");$("habit-count").textContent=`${state.habits.length} habit${state.habits.length===1?"":"s"}`;$("all-empty").classList.toggle("show",!state.habits.length);document.querySelectorAll(".filter-pill").forEach(b=>b.classList.toggle("active",b.dataset.category===selectedCategory))}
function renderCalendar(){const y=calendarCursor.getFullYear(),m=calendarCursor.getMonth();$("calendar-month").textContent=calendarCursor.toLocaleDateString(undefined,{month:"long",year:"numeric"});const first=new Date(y,m,1),offset=(first.getDay()+6)%7,days=new Date(y,m+1,0).getDate();let html="";for(let i=0;i<offset;i++)html+='<div class="calendar-day blank"></div>';for(let d=1;d<=days;d++){const date=new Date(y,m,d),key=dateKey(date),s=completionForDate(date),level=s.total?(s.pct===100?"high":s.pct>=50?"mid":"low"):"";html+=`<button class="calendar-day ${level?"level-"+level:""} ${key===todayKey()?"today":""} ${key===selectedCalendarDate?"selected":""}" data-date="${key}"><span class="date-num">${d}</span><span class="day-score">${s.total?`${s.done}/${s.total} done`:"—"}</span></button>`} $("calendar-grid").innerHTML=html;renderSelectedDay()}
function renderSelectedDay(){const d=parseKey(selectedCalendarDate),s=completionForDate(d);$("selected-day-title").textContent=d.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric",year:"numeric"});const habits=scheduledHabits(d);$("selected-day-details").innerHTML=habits.length?`${s.done} of ${s.total} habits completed · ${s.pct}%`: "No habits scheduled for this day."}
function renderAnalytics(){let total=0,done=0,checkins=0;const days=[];for(let i=6;i>=0;i--){const d=shiftDate(new Date(),-i),s=completionForDate(d);total+=s.total;done+=s.done;checkins+=s.done;days.push({d,s})}const rate=total?Math.round(done/total*100):0;$("analytics-rate").textContent=rate+"%";$("analytics-checkins").textContent=checkins;$("longest-streak").innerHTML=`${state.habits.length?Math.max(0,...state.habits.map(h=>longestStreak(h))):0} <small>days</small>`;const max=Math.max(1,...days.map(x=>x.s.total));const bars=days.map(({d,s})=>`<div class="bar-column"><span class="bar-value">${s.total?s.done+"/"+s.total:"—"}</span><div class="bar-track"><div class="bar-fill" style="height:${s.total?s.done/s.total*100:0}%"></div></div><span class="bar-label">${dayNames[d.getDay()]}</span></div>`).join("");$("weekly-chart").innerHTML=bars;$("mobile-weekly-chart").innerHTML=bars;$("habit-breakdown").innerHTML=state.habits.length?state.habits.map(h=>{const r=habitRate(h,30);return `<div class="breakdown-row"><span class="breakdown-name">${escapeHTML(h.icon||"✦")} ${escapeHTML(h.name)}</span><div class="breakdown-track"><div style="width:${r}%"></div></div><span class="breakdown-value">${r}%</span></div>`}).join(""):'<p class="muted">Add habits to see your breakdown.</p>'}
function longestStreak(h){let best=0,run=0;for(let i=364;i>=0;i--){const d=shiftDate(new Date(),-i);if(!isScheduled(h,d)){continue}if(isDone(h,dateKey(d))){run++;best=Math.max(best,run)}else run=0}return best}
function renderAll(){ $("top-date").textContent=new Date().toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});$("goal-value").textContent=state.goal||3;renderToday();renderHabits();renderCalendar();renderAnalytics();applyTheme();}
async function toggleHabit(id){const h=state.habits.find(x=>x.id===id);if(!h)return;const key=todayKey();state.logs[key] ||= {};if(state.logs[key][id])delete state.logs[key][id];else state.logs[key][id]=true;await persist();renderAll()}
async function saveHabit(e){e.preventDefault();const id=$("habit-id").value||crypto.randomUUID(),schedule=$("habit-schedule").value,days=[...document.querySelectorAll("#day-picker input:checked")].map(c=>Number(c.value));if(schedule==="custom"&&!days.length){notify("Choose at least one day.");return}const old=state.habits.find(h=>h.id===id);const habit={id,name:$("habit-name").value.trim(),category:$("habit-category").value,icon:$("habit-icon").value,schedule,days:schedule==="custom"?days:[],active:true,createdAt:old?.createdAt||todayKey()};if(!habit.name)return;const i=state.habits.findIndex(h=>h.id===id);if(i>=0)state.habits[i]=habit;else state.habits.push(habit);await persist();closeModal("habit-modal");renderAll();notify(i>=0?"Habit updated":"Habit created")}
async function deleteHabit(id){const h=state.habits.find(x=>x.id===id);if(!h||!confirm(`Delete "${h.name}" and its check-in history?`))return;state.habits=state.habits.filter(x=>x.id!==id);Object.keys(state.logs).forEach(k=>{if(state.logs[k])delete state.logs[k][id]});await persist();renderAll();notify("Habit deleted")}
function switchView(view){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+view));document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===view));document.querySelectorAll(".mobile-tab").forEach(b=>b.classList.toggle("active",b.dataset.mobileView===view));$("crumb").textContent=view.charAt(0).toUpperCase()+view.slice(1);$("sidebar").classList.remove("open");if(view==="calendar")renderCalendar();if(view==="analytics")renderAnalytics()}
function exportJSON(){const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="habitly-backup.json";a.click();URL.revokeObjectURL(url);notify("Backup exported")}
function bindEvents(){
 document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>switchView(b.dataset.view)));
 ["quick-add","empty-add","add-habit-page"].forEach(id=>$(id).addEventListener("click",()=>openHabitForm()));
 $("manage-habits").addEventListener("click",()=>switchView("habits"));
 $("habit-form").addEventListener("submit",saveHabit);
 $("habit-schedule").addEventListener("change",e=>$("day-picker").classList.toggle("show",e.target.value==="custom"));
 document.body.addEventListener("click",e=>{const t=e.target.closest("[data-toggle],[data-edit],[data-delete],[data-date]");if(!t)return;if(t.dataset.toggle)toggleHabit(t.dataset.toggle);if(t.dataset.edit)openHabitForm(state.habits.find(h=>h.id===t.dataset.edit));if(t.dataset.delete)deleteHabit(t.dataset.delete);if(t.dataset.date){selectedCalendarDate=t.dataset.date;renderCalendar()}});
 document.querySelectorAll(".close-modal").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
 document.querySelectorAll(".modal-backdrop").forEach(b=>b.addEventListener("click",e=>{if(e.target===b)closeModal(b.id)}));
 document.querySelectorAll(".filter-pill").forEach(b=>b.addEventListener("click",()=>{selectedCategory=b.dataset.category;renderHabits()}));
 $("prev-month").addEventListener("click",()=>{calendarCursor.setMonth(calendarCursor.getMonth()-1);renderCalendar()});$("next-month").addEventListener("click",()=>{calendarCursor.setMonth(calendarCursor.getMonth()+1);renderCalendar()});
 $("theme-toggle").addEventListener("click",()=>{state.theme=state.theme==="dark"?"light":"dark";applyTheme();persist()});document.querySelectorAll(".theme-choice").forEach(b=>b.addEventListener("click",()=>{state.theme=b.dataset.theme;applyTheme();persist()}));
 $("goal-minus").addEventListener("click",()=>{state.goal=Math.max(1,(state.goal||3)-1);$("goal-value").textContent=state.goal;renderToday();persist()});$("goal-plus").addEventListener("click",()=>{state.goal=Math.min(30,(state.goal||3)+1);$("goal-value").textContent=state.goal;renderToday();persist()});
 $("export-data").addEventListener("click",exportJSON);
 $("mobile-menu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
 $("mobile-add-habit").addEventListener("click",()=>openHabitForm());$("mobile-weekly-details").addEventListener("click",()=>switchView("analytics"));document.querySelectorAll("[data-mobile-view]").forEach(b=>b.addEventListener("click",()=>{switchView(b.dataset.mobileView);document.querySelectorAll(".mobile-tab").forEach(x=>x.classList.toggle("active",x===b))}));
}
bindEvents();
loadLocal();
window.addEventListener("storage", event => { if(event.key===localKey && event.newValue){ try { state={...defaultState(),...JSON.parse(event.newValue)};renderAll(); } catch(error){ console.error(error); } } });
