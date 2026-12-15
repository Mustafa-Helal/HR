const API='https://script.google.com/macros/s/AKfycbx3z8pL3bYVdg6_tRmOSOoMS_2_msfwgLDOErTs1X-PVM7oPzh0RAy7KwQTePc8qjToBw/exec';
const $=id=>document.getElementById(id),app=$('app');let token=sessionStorage.getItem('token')||'',data,year=new Date().getFullYear();const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const types={regular:'اعتيادي',casual:'عارضة',sick:'مرضي',unpaid:'بدون أجر'},statuses={deputy:'بانتظار القائم بالأعمال',manager:'بانتظار المدير المالي',approved:'مقبول',rejected:'مرفوض'};
async function api(action,d={}){if(!API.startsWith('https://'))throw Error('اضبط رابط Apps Script في app.js');let r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,token,year,...d})});let j=await r.json();if(!j.ok)throw Error(j.error);return j.data;}
function form(id,fn){$(id).onsubmit=async e=>{e.preventDefault();let b=e.target.querySelector('button');b.disabled=true;try{await fn(Object.fromEntries(new FormData(e.target)));}catch(x){alert(x.message)}finally{b.disabled=false}}}
const input=(label,name,type='text',required=true)=>`<label>${label}<input name="${name}" type="${type}" ${required?'required':''}></label>`;const select=(label,name,opts)=>`<label>${label}<select name="${name}">${opts.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
function login(){ $('nav').innerHTML='';app.innerHTML=`<section class="login"><h1>تسجيل الدخول</h1><form id="login">${input('اسم المستخدم','username')}${input('كلمة المرور','password','password')}<button>دخول</button></form></section>`;form('login',async d=>{token=(await api('login',d)).token;sessionStorage.setItem('token',token);await load()})}
async function load(){try{data=await api('view');render()}catch(e){alert(e.message);token='';sessionStorage.removeItem('token');login()}}
function render(){let m=data.me,b=data.users.find(x=>x.id===m.id).balance,admin=m.role==='admin',finance=m.role==='finance',manager=m.role==='manager',boss=admin||finance||manager;let dep=data.departments.map(x=>[x.id,x.name]);$('nav').innerHTML='<button id="refresh">تحديث</button><button id="logout">خروج</button>';$('refresh').onclick=load;$('logout').onclick=async()=>{try{await api('logout')}finally{token='';sessionStorage.removeItem('token');login()}};app.innerHTML=`<h1>مرحبًا ${esc(m.name)}</h1><label>السنة <input id="year" type="number" value="${year}" min="2000" max="2100"></label><div class="grid"><section class="hero">الرصيد المتبقي <strong>${b.remaining}</strong> من ${b.opening} يوم<br>اعتيادي ${b.regular} · عارضة ${b.casual} من 7</section><section><h2>طلب إجازة</h2><form id="request">${select('النوع','type',Object.entries(types))}<div class="pair">${input('من','from','date')}${input('إلى','to','date')}</div><div id="deputy">${select('القائم بالأعمال','deputy',[['','اختر'],...data.colleagues.map(x=>[x.id,x.name])])}</div>${input('ملاحظة','note','text',false)}<button>إرسال</button></form></section></div><section><h2>الإشعارات</h2>${data.notifications.slice().reverse().map(n=>`<p>${esc(n.message)} <small>${esc(n.created)}</small></p>`).join('')||'لا توجد إشعارات'}</section><section><h2>سجل الإجازات والطلبات</h2><button id="csv">تحميل CSV</button><button onclick="print()">طباعة / PDF</button><div id="requests">${data.requests.filter(r=>r.from.startsWith(String(year))).map(r=>`<article><b>${esc(r.name)} · ${types[r.type]}</b><p>${esc(r.from)} — ${esc(r.to)} · ${r.days} يوم · <span class="tag ${esc(r.status)}">${statuses[r.status]}</span></p><small>القائم بالأعمال: ${esc(r.deputyName)} | ${esc(r.reason)}</small>${(r.status==='deputy'&&r.deputy===m.id||r.status==='manager'&&finance&&r.user!==m.id)?`<button data-id="${esc(r.id)}" data-decision="approve">موافقة</button> <button class="red" data-id="${esc(r.id)}" data-decision="reject">رفض</button>`:''}</article>`).join('')||'لا توجد طلبات'}</div></section>${boss?`<section><h2>متابعة الموظفين والأرصدة</h2>${data.users.map(x=>`<article>${esc(x.name)} · ${esc(dep.find(d=>d[0]===x.department)?.[1]||'')} · المتبقي ${x.balance.remaining} / ${x.balance.opening}</article>`).join('')}<h2>إضافة موظف</h2><form id="add">${input('الاسم','name')}${input('اسم المستخدم بالإنجليزية','username')}${input('كلمة المرور الأولية (12 حرفًا)','password','password')}${input('الهاتف الدولي','phone','tel',false)}${manager?'':select('القسم','department',[['','بدون قسم'],...dep])}${admin?select('الصلاحية','role',[['employee','موظف'],['manager','مدير قسم'],['finance','مدير مالي'],['admin','مسؤول النظام']]):''}<button>إضافة</button></form></section>`:''}${admin?`<section><h2>إضافة قسم</h2><form id="department">${input('اسم القسم','name')}<button>إضافة</button></form></section>`:''}${admin||finance?`<section><h2>تحديد الرصيد السنوي</h2><form id="balance">${select('الموظف','user',data.users.map(x=>[x.id,x.name]))}${input('الأيام','days','number')}<button>حفظ</button></form></section>`:''}<section><h2>إعدادات الحساب</h2><form id="profile"><label>الهاتف<input name="phone" value="${esc(m.phone)}"></label>${input('كلمة المرور الحالية','oldPassword','password',false)}${input('كلمة المرور الجديدة','password','password',false)}<button>حفظ</button></form></section>`;$('year').onchange=()=>{year=Number($('year').value);load()};let kind=$('request').elements.type;kind.onchange=()=>{$('deputy').hidden=kind.value==='casual';if(kind.value==='casual')$('request').elements.deputy.value=''};form('request',async d=>{await api('request',d);await load()});form('profile',async d=>{await api('profile',d);await load()});if(boss)form('add',async d=>{await api('addUser',d);await load()});if(admin)form('department',async d=>{await api('department',d);await load()});if(admin||finance)form('balance',async d=>{await api('balance',{...d,days:Number(d.days)});await load()});$('requests').onclick=async e=>{let {id,decision}=e.target.dataset;if(!id)return;let reason=decision==='reject'?prompt('سبب الرفض'):'';if(reason===null)return;try{await api('decide',{id,decision,reason});await load()}catch(x){alert(x.message)}};$('csv').onclick=()=>{let cell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';let lines=[['الموظف','النوع','من','إلى','الأيام','الحالة','القائم بالأعمال'],...data.requests.filter(r=>r.from.startsWith(String(year))).map(r=>[r.name,types[r.type],r.from,r.to,r.days,statuses[r.status],r.deputyName])];let url=URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.map(cell).join(',')).join('\n')],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=url;a.download='leaves-'+year+'.csv';a.click();URL.revokeObjectURL(url)};}
if(token)load();else login();
// إضافة زر إظهار/إخفاء كلمة المرور تلقائياً لأي حقل باسورد
const attachPasswordToggles = () => {
  document.querySelectorAll('input[type="password"]').forEach((input) => {
    if (input.parentElement.classList.contains('pw-box')) return;

    const box = document.createElement('div');
    box.className = 'pw-box';
    input.parentNode.insertBefore(box, input);
    box.appendChild(input);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pw-toggle';
    btn.setAttribute('aria-label', 'إظهار كلمة المرور');
    btn.innerHTML = '👁️';

    btn.addEventListener('click', () => {
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.innerHTML = isHidden ? '🙈' : '👁️';
      btn.setAttribute('aria-label', isHidden ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
    });

    box.appendChild(btn);
  });
};

// مراقبة تغييرات DOM داخل #app لإضافة الزر بمجرد ظهور شاشة تسجيل الدخول
new MutationObserver(attachPasswordToggles).observe(document.getElementById('app'), {
  childList: true,
  subtree: true
});
attachPasswordToggles();
// 1. ربط حساب الموظف بالجهاز بعد تسجيل الدخول
function connectNotifications(userId) {
  if (!userId) return;
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  OneSignalDeferred.push(async function(OneSignal) {
    await OneSignal.login(String(userId));
    if (!OneSignal.Notifications.permission) {
      await OneSignal.Notifications.requestPermission();
    }
  });
}

// 2. فصل الحساب عند تسجيل الخروج
function disconnectNotifications() {
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  OneSignalDeferred.push(async function(OneSignal) {
    await OneSignal.logout();
  });
}