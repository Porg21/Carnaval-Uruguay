/* v0.4: integración de calendario, Club y recuperación de cuenta */
const v3RenderModalV4=renderModal;
renderModal=function(){
 if(U.modal==='v4-ens')return v4EnsModal();
 if(U.modal==='v4-repeat')return v4RepeatModal();
 if(U.modal==='v4-own')return v4OwnModal();
 if(U.modal==='v4-invites')return v4ModalWrap('Invitaciones recibidas',v4InvitesHtml());
 return v3RenderModalV4();
};
const v3RenderV4=render;
render=function(){
 if(U.authMode==='recovery')return v4RecoveryView();
 if(U.authMode==='forgot')return v4ForgotView();
 if(U.authMode==='auth-error')return v4ForgotView();
 if(S&&session){v4Init(S);v4GenerateInvitations();}
 v3RenderV4();if(U.modal==='v4-own')v4UpdateQuote();
};
function v4OpenEns(w,d,e){U.v4Draft={week:w,day:d,parts:e?.parts,edit:e,originalWeek:w};U.modal='v4-ens';render();}
function v4OpenOwn(w,d,e){U.v4Draft={week:w,day:d,edit:e,originalWeek:w};U.modal='v4-own';render();}
APP.addEventListener('click',function(ev){
 const b=ev.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act;if(!a.startsWith('v4-'))return;
 if(a==='v4-forgot'){U.authMode='forgot';U.authError='';U.recoveryInfo='';render();return;}
 if(a==='v4-back-login'){if(U.authMode==='recovery')return v4ExitRecovery();U.authMode='login';U.authError='';U.recoveryInfo='';render();return;}
 if(!S||!session)return;
 const w=Number(b.dataset.week),day=Number(b.dataset.day),get=id=>document.getElementById(id)?.value;
 if(a==='v4-mode'){U.v4CalendarMode=b.dataset.val;U.v4Month=v4Date(v4CalendarWeek()).m;render();return;}
 if(a==='v4-now'){U.v4Week=S.cal.globalWeek;U.v4Month=S.cal.m;render();return;}
 if(a==='v4-month'){U.v4Month=Number(b.dataset.month);U.v4CalendarMode='Mensual';U.v4Week=Math.max(S.cal.globalWeek,v4Month(U.v4Month)[0]);render();return;}
 if(a==='v4-week'){U.v4Week=w;U.v4Month=v4Date(w).m;U.v4CalendarMode='Semanal';render();return;}
 if(a==='v4-prev'||a==='v4-next'){
  const delta=a==='v4-prev'?-1:1;
  if(U.v4CalendarMode==='Semanal'){U.v4Week=clamp(v4CalendarWeek()+delta,S.cal.globalWeek,v4Base()+47);U.v4Month=v4Date(U.v4Week).m;}
  else{U.v4Month=clamp((U.v4Month??v4Date(v4CalendarWeek()).m)+delta,0,11);U.v4Week=Math.max(S.cal.globalWeek,v4Month(U.v4Month)[0]);}
  render();return;
 }
 if(a==='v4-ens'){v4OpenEns(w,day);return;}
 if(a==='v4-own'){v4OpenOwn(w,day);return;}
 if(a==='v4-repeat'){U.modal='v4-repeat';render();return;}
 if(a==='v4-invites'){U.modal='v4-invites';render();return;}
 if(a==='v4-edit'){const e=v4Plan(w).find(x=>x.id===b.dataset.id);if(!e||!v4ValidWeek(w))return;if(e.type==='ensayo')v4OpenEns(w,e.day,e);else if(e.type==='ownFestival')v4OpenOwn(w,e.day,e);return;}
 if(a==='v4-cancel'){v4Cancel(w,b.dataset.id);return;}
 if(a==='v4-accept'||a==='v4-reject'){
  const i=S.player.invitations.find(x=>x.id===b.dataset.id);if(!i||i.status!=='pendiente')return;
  if(a==='v4-reject')i.status='rechazada';else{const err=v4AcceptInvite(i);if(err)return alert(err);}
  queueSave();render();return;
 }
 if(a==='v4-save-ens'){
  const week=Number(get('v4-when')),d=Number(get('v4-day')),parts=v4ReadParts(),draft=U.v4Draft;
  if(!parts)return alert('Las partes deben sumar tres espacios.');
  const err=v4CanPlace(week,d,'ensayo',draft.edit?.id);if(err)return alert(err);
  v4Commit(week,{id:draft.edit?.id||id(),type:'ensayo',day:d,parts},draft.edit?draft.originalWeek:undefined);U.modal=null;render();return;
 }
 if(a==='v4-save-repeat'){
  const start=Number(get('v4-start')),end=Number(get('v4-end')),days=Array.from(document.querySelectorAll('input[name="v4-repeat-day"]:checked')).map(x=>Number(x.value)),parts=v4ReadParts();
  if(start>end||!days.length||!parts)return alert('Elegí un período válido, días y partes que sumen tres espacios.');
  const r=v4Repeat(start,end,days,parts);U.modal=null;queueSave();render();alert(r.added+' ensayos programados. '+r.skipped+' omitidos por conflictos o límites semanales.');return;
 }
 if(a==='v4-save-own'){v4SaveOwn();return;}
});
APP.addEventListener('input',function(ev){
 if(ev.target.id==='v4-guest-filter'){const q=ev.target.value.toLowerCase();document.querySelectorAll('.v4-guest').forEach(el=>{el.hidden=!el.dataset.search.includes(q);});}
 if(U.modal==='v4-own')v4UpdateQuote();
});
APP.addEventListener('change',function(){if(U.modal==='v4-own')v4UpdateQuote();});
function v4NextMonthWarning(){
 if(S.cal.w!==4)return true;
 if(S.cal.m===11){if(confirm('Termina marzo. La próxima temporada empieza en abril y todavía no tiene actividades planificadas. ¿Comenzar la nueva temporada?'))return true;render();return false;}
 const next=S.cal.m+1,has=v4Month(next).some(w=>v4Plan(w).length);
 if(has)return true;
 if(confirm('Todavía no programaste actividades para '+MONTHS[next]+'. ¿Querés avanzar igual?'))return true;
 U.view='Calendario';U.v4CalendarMode='Mensual';U.v4Month=next;U.v4Week=v4Month(next)[0];render();return false;
}
const v3SkipV4=v3SkipToApril;
v3SkipToApril=function(){
 const oldEnd=v4Base()+47;
 Object.keys(S.player.plan).forEach(k=>{if(Number(k)>=S.cal.globalWeek&&Number(k)<=oldEnd)delete S.player.plan[k];});
 S.player.invitations.forEach(i=>{if(i.week>=S.cal.globalWeek&&i.status==='pendiente')i.status='vencida';});
 v3SkipV4();U.v4Week=S.cal.globalWeek;U.v4Month=S.cal.m;v4GenerateInvitations();queueSave();render();
};
function v4AuthMessage(){return (U.authError?'<div class="note danger">'+esc(U.authError)+'</div>':'')+(U.recoveryInfo?'<div class="note success">'+esc(U.recoveryInfo)+'</div>':'');}
function v4ForgotView(){
 APP.innerHTML='<div class="authwrap"><div class="auth"><div class="logo">🎭</div><h1>Recuperar contraseña</h1><p class="muted">La recuperación requiere un correo real asociado a tu cuenta. Si registraste solo usuario y contraseña, no podés recuperar el acceso por correo. Pedí un enlace; si el correo incluye un código, también podés verificarlo abajo.</p>'+v4AuthMessage()+'<form id="v4-forgot-form"><div class="field"><label>Correo electrónico</label><input name="email" type="email" autocomplete="email" value="'+esc(U.recoveryEmail||'')+'" required></div><button class="btn" style="width:100%" '+(U.authBusy?'disabled':'')+'>'+(U.authBusy?'Procesando…':'Enviar correo de recuperación')+'</button></form><div class="card" style="margin-top:14px"><h3>Si recibiste un código de recuperación</h3><form id="v4-otp-form"><div class="field"><label>Correo electrónico</label><input name="email" type="email" autocomplete="email" value="'+esc(U.recoveryEmail||'')+'" required></div><div class="field"><label>Código de 6 dígitos</label><input name="token" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></div><button class="btn" style="width:100%" '+(U.authBusy?'disabled':'')+'>Verificar código</button></form></div><button class="btn alt" style="margin-top:12px;width:100%" data-act="v4-back-login">Volver a ingresar</button></div></div>';
}
function v4RecoveryView(){
 APP.innerHTML='<div class="authwrap"><div class="auth"><div class="logo">🎭</div><h1>Elegí tu nueva contraseña</h1><p class="muted">Tu cuenta y tu partida se conservan.</p>'+v4AuthMessage()+'<form id="v4-recovery-form"><div class="field"><label>Nueva contraseña (mínimo 8 caracteres)</label><input name="password" type="password" minlength="8" autocomplete="new-password" required></div><div class="field"><label>Repetir contraseña</label><input name="repeat" type="password" minlength="8" autocomplete="new-password" required></div><button class="btn" style="width:100%" '+(U.authBusy?'disabled':'')+'>Guardar contraseña</button></form><button class="btn alt" style="margin-top:12px" data-act="v4-back-login">Cancelar</button></div></div>';
}
async function v4ExitRecovery(){
 U.authMode='login';U.authError='';U.recoveryInfo='';await sb.auth.signOut({scope:'local'});session=null;S=null;render();
}
APP.addEventListener('submit',async function(ev){
 const f=ev.target;if(!['v4-forgot-form','v4-recovery-form','v4-otp-form'].includes(f.id))return;
 ev.preventDefault();if(U.authBusy)return;const fd=new FormData(f);
 U.authError='';U.recoveryInfo='';
 if(f.id==='v4-forgot-form'){
  U.recoveryEmail=String(fd.get('email')||'').trim();U.authBusy=true;render();
  try{const {error}=await sb.auth.resetPasswordForEmail(String(fd.get('email')||'').trim(),{redirectTo:'https://porg21.github.io/Carnaval-Uruguay/'});if(error)throw error;U.recoveryInfo='Si el correo está registrado, recibirás las instrucciones de recuperación. Revisá también Spam o Correo no deseado.';}
  catch(e){U.authError='No se pudo solicitar el correo de recuperación. '+(e?.message||'Intentá nuevamente más tarde.');}
  finally{U.authBusy=false;render();}return;
 }
 if(f.id==='v4-otp-form'){
  const email=String(fd.get('email')||'').trim(),token=String(fd.get('token')||'').trim();
  U.recoveryEmail=email;
  if(!email||!/^[0-9]{6}$/.test(token)){U.authError='Ingresá el correo y el código de seis dígitos.';render();return;}
  U.authBusy=true;render();
  try{
   const {data,error}=await sb.auth.verifyOtp({email,token,type:'recovery'});
   if(error||!data?.session)throw error||new Error('No se pudo verificar el código.');
   session=data.session;S=null;profile=null;U.authMode='recovery';U.authError='';U.recoveryInfo='Código verificado. Elegí una nueva contraseña.';
  }catch(e){U.authMode='forgot';U.authError='El código no es válido, venció o no se pudo verificar. Revisá el último correo o solicitá uno nuevo.';}
  finally{U.authBusy=false;render();}
  return;
 }
 const pass=String(fd.get('password')||''),repeat=String(fd.get('repeat')||'');
 if(pass.length<8||pass!==repeat){U.authError='Las contraseñas deben coincidir y tener al menos 8 caracteres.';render();return;}
 if(!session){U.authMode='forgot';U.authError='El enlace venció. Solicitá otro.';render();return;}
 U.authBusy=true;render();
 try{const {error}=await sb.auth.updateUser({password:pass});if(error)throw error;await sb.auth.signOut({scope:'global'});session=null;S=null;profile=null;U.authMode='login';U.recoveryInfo='Contraseña actualizada. Ingresá con tu usuario y la nueva contraseña.';}
 catch(e){U.authError=e?.message||'No se pudo actualizar la contraseña.';}
 finally{U.authBusy=false;render();}
});
