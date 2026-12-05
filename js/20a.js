/* v0.4: calendario anticipado, invitaciones y estado compatible */
const V4_MIN_CAP={festival:100,festibaile:150};
const V4_RENTALS=[{id:'sala150',name:'Salón barrial',capacity:150,cost:12500},{id:'sala300',name:'Club alquilado',capacity:300,cost:24000},{id:'sala600',name:'Salón de eventos',capacity:600,cost:42000}];
function v4Init(s){
 if(!s)return s;
 s.version='0.4';s.player.plan=s.player.plan||{};s.player.financeHistory=s.player.financeHistory||[];
 s.player.invitations=s.player.invitations||[];s.player.eventReports=s.player.eventReports||[];
 s.player.club.barPrice=s.player.club.barPrice||180;
 s.player.inviteGeneratedWeek=s.player.inviteGeneratedWeek??null;
 return s;
}
const v3CreateWorldV4=createWorld;
createWorld=function(setup){const state=v4Init(v3CreateWorldV4(setup));S=state;v4GenerateInvitations();return state;};
function v4Base(){return S.cal.globalWeek-S.cal.m*4-(S.cal.w-1);}
function v4Date(w){let i=Number(w)-v4Base();return {m:Math.floor(i/4),w:(i%4+4)%4+1};}
function v4DateText(w,d){const dt=v4Date(w);return (d===undefined?'':DAYS[d]+' · ')+(MONTHS[dt.m]||'Otra temporada')+' · semana '+dt.w;}
function v4ValidWeek(w){return Number.isInteger(w)&&w>=S.cal.globalWeek&&w<v4Base()+48;}
function v4Plan(w){return S.player.plan[w]||[];}
function v4EnsMax(w){return v4Date(w).m<7?2:5;}
function v4FestMax(w){return v4Date(w).m<8?2:7;}
function v4IsEvent(e){return e.type!=='ensayo';}
function v4EventName(e){return e.type==='ensayo'?'Ensayo':e.type==='ownFestival'?(e.mode==='festibaile'?'Festibaile propio':'Festival propio'):e.type==='tablado'?'Tablado':'Festival invitado';}
function v4CanPlace(w,d,type,ignore){
 if(!v4ValidWeek(w)||!Number.isInteger(d)||d<0||d>6)return 'La fecha debe ser futura o de la semana actual.';
 const ev=v4Plan(w).filter(x=>x.id!==ignore),isEns=type==='ensayo';
 const same=ev.filter(x=>(x.type==='ensayo')===isEns);
 if(same.some(x=>x.day===d))return isEns?'Ya hay un ensayo ese día.':'Ya hay un evento ese día.';
 if(same.length>=(isEns?v4EnsMax(w):v4FestMax(w)))return 'Ya alcanzaste el límite semanal de '+(isEns?'ensayos.':'eventos.');
 return '';
}
function v4Commit(w,e,oldWeek){
 if(oldWeek!==undefined)S.player.plan[oldWeek]=v4Plan(oldWeek).filter(x=>x.id!==e.id);
 S.player.plan[w]=v4Plan(w).concat(e);queueSave();
}
function v4Month(m){return Array.from({length:4},(_,i)=>v4Base()+m*4+i);}
function v4WeeksOptions(w){
 return MONTHS.map((m,i)=>'<optgroup label="'+m+'">'+v4Month(i).filter(v4ValidWeek).map(n=>'<option value="'+n+'" '+(w===n?'selected':'')+'>'+m+' · semana '+v4Date(n).w+'</option>').join('')+'</optgroup>').join('');
}
function v4DayOptions(d){return DAYS.map((name,i)=>'<option value="'+i+'" '+(d===i?'selected':'')+'>'+name+'</option>').join('');}
function v4CalendarWeek(){
 if(!v4ValidWeek(U.v4Week))U.v4Week=S.cal.globalWeek;
 return U.v4Week;
}
function v4Counts(w){const a=v4Plan(w);return {ens:a.filter(x=>x.type==='ensayo').length,events:a.filter(v4IsEvent).length};}
function v4InvitationForEvent(e){return S.player.invitations.find(i=>i.id===e.inviteId);}
function v4Cancel(w,eid){
 const e=v4Plan(w).find(x=>x.id===eid);
 if(!e||!v4ValidWeek(w))return;
 if(!confirm('¿Cancelar '+v4EventName(e)+'?'))return;
 S.player.plan[w]=v4Plan(w).filter(x=>x.id!==eid);
 const inv=v4InvitationForEvent(e);if(inv)inv.status='rechazada';
 queueSave();render();
}
function v4Chip(e,w){
 const text=e.type==='ensayo'?e.parts.map(esc).join(' · '):e.type==='ownFestival'?esc(e.name)+' · '+e.guests.length+' invitados':esc(e.host||'Evento')+' · '+money(e.pay);
 return '<div class="chip"><b>'+v4EventName(e)+'</b><small style="display:block">'+text+'</small>'+(v4ValidWeek(w)?'<div class="actions" style="margin-top:6px">'+(e.type==='ensayo'||e.type==='ownFestival'?'<button class="btn alt small" data-act="v4-edit" data-week="'+w+'" data-id="'+e.id+'">Editar</button>':'')+'<button class="btn red small" data-act="v4-cancel" data-week="'+w+'" data-id="'+e.id+'">Cancelar</button></div>':'')+'</div>';
}
function v4WeekCard(w){
 const dt=v4Date(w),ev=v4Plan(w),counts=v4Counts(w),future=v4ValidWeek(w);
 return '<div class="card" style="margin-top:12px"><div class="split"><div><h3>'+MONTHS[dt.m]+' · semana '+dt.w+(w===S.cal.globalWeek?' · actual':'')+'</h3><small class="muted">'+counts.ens+'/'+v4EnsMax(w)+' ensayos · '+counts.events+'/'+v4FestMax(w)+' eventos'+(!future?' · cerrada':'')+'</small></div>'+(future?'<button class="btn alt small" data-act="v4-week" data-week="'+w+'">Ver semana</button>':'')+'</div><div class="v4-week">'+DAYS.map((d,i)=>'<div class="day"><b>'+d+'</b>'+ev.filter(x=>x.day===i).map(e=>v4Chip(e,w)).join('')+(future?'<div class="actions" style="margin-top:6px"><button class="btn alt small" data-act="v4-ens" data-week="'+w+'" data-day="'+i+'" '+(v4CanPlace(w,i,'ensayo')?'disabled':'')+'>+ Ensayo</button><button class="btn alt small" data-act="v4-own" data-week="'+w+'" data-day="'+i+'" '+(v4CanPlace(w,i,'ownFestival')?'disabled':'')+'>+ Festival propio</button></div>':'')+'</div>').join('')+'</div></div>';
}
renderCalendar=function(){
 const w=v4CalendarWeek(),dt=v4Date(w),mode=U.v4CalendarMode||'Mensual';
 let html='<div class="hero"><div class="split"><div><div class="kicker">Planificación anticipada</div><h1>Calendario</h1><p class="muted">Temporada '+S.year+' · '+monthNow()+' semana '+S.cal.w+'. Podés reservar fechas hasta marzo y cambiar los planes antes de cada cierre semanal.</p></div><button class="btn" data-act="advance-week">Avanzar semana</button></div><div class="tabs">'+['Semanal','Mensual','Anual'].map(m=>'<button data-act="v4-mode" data-val="'+m+'" class="'+(mode===m?'on':'')+'">'+m+'</button>').join('')+'</div><div class="actions"><button class="btn alt" data-act="v4-repeat">Programar ensayos repetidos</button><button class="btn alt" data-act="v4-invites">Invitaciones ('+S.player.invitations.filter(i=>i.status==='pendiente'&&v4ValidWeek(i.week)).length+')</button><button class="btn alt" data-act="v4-now">Semana actual</button></div><small class="muted">Calendario de juego: cuatro semanas por mes. Un ensayo y un evento pueden compartir día.</small></div>';
 if(mode==='Anual')return html+'<div class="grid" style="margin-top:12px">'+MONTHS.map((m,i)=>{const c=v4Month(i).map(v4Counts),past=i<S.cal.m;return '<div class="card"><h3>'+m+'</h3><p>'+c.reduce((n,x)=>n+x.ens,0)+' ensayos · '+c.reduce((n,x)=>n+x.events,0)+' eventos</p>'+(i===7?'<span class="pill gold">Admisión</span>':i===10?'<span class="pill gold">Carnaval</span>':'')+'<button class="btn alt small" data-act="v4-month" data-month="'+i+'" style="margin-top:8px">'+(past?'Consultar':'Planificar')+'</button></div>';}).join('')+'</div>';
 const m=U.v4Month??dt.m;
 html+='<div class="card" style="margin-top:12px"><div class="split"><button class="btn alt small" data-act="v4-prev" '+((mode==='Semanal'?w<=S.cal.globalWeek:m<=0)?'disabled':'')+'>← Anterior</button><b>'+(mode==='Semanal'?v4DateText(w):MONTHS[m])+'</b><button class="btn alt small" data-act="v4-next" '+((mode==='Semanal'?w>=v4Base()+47:m>=11)?'disabled':'')+'>Siguiente →</button></div></div>';
 return html+(mode==='Semanal'?v4WeekCard(w):v4Month(m).map(v4WeekCard).join(''));
};
function v4PartOptions(value,allowEmpty){
 return (allowEmpty?'<option value="">—</option>':'')+REHEARSAL_PARTS.map(p=>'<option value="'+esc(p)+'" '+(p===value?'selected':'')+'>'+esc(p)+'</option>').join('');
}
function v4PartsInputs(parts){
 return '<div class="grid">'+[0,1,2].map((i)=>'<div class="field"><label>Parte '+(i+1)+'</label><select id="v4-part'+i+'">'+v4PartOptions(parts[i]||'',true)+'</select></div>').join('')+'</div><small class="muted">El ensayo completo ocupa dos espacios. Elegí tres partes normales o un ensayo completo y una parte normal.</small>';
}
function v4ReadParts(){const p=[0,1,2].map(i=>document.getElementById('v4-part'+i)?.value).filter(Boolean);return p.reduce((n,x)=>n+(x==='Ensayo completo'?2:1),0)===3?p:null;}
function v4ModalWrap(title,body){return '<div class="modalbg"><div class="modal wide"><div class="modalhead"><div><div class="kicker">Planificación v0.4</div><h2>'+esc(title)+'</h2></div><button class="x" data-act="close-modal">×</button></div>'+body+'</div></div>';}
function v4EnsModal(){
 const q=U.v4Draft;return v4ModalWrap(q.edit?'Editar ensayo':'Planificar ensayo','<div class="grid"><div class="field"><label>Semana</label><select id="v4-when">'+v4WeeksOptions(q.week)+'</select></div><div class="field"><label>Día</label><select id="v4-day">'+v4DayOptions(q.day)+'</select></div></div>'+v4PartsInputs(q.parts||['Ensayo completo','Voces / Musicalidad'])+'<button class="btn" style="margin-top:14px" data-act="v4-save-ens">Guardar ensayo</button>');
}
function v4RepeatModal(){
 const opts=MONTHS.map((m,i)=>i>=S.cal.m?'<option value="'+i+'">'+m+'</option>':'').join('');
 return v4ModalWrap('Ensayos repetidos','<p class="muted">Elegí días fijos y un período. Se agregan a todas las semanas disponibles, sin sobrescribir actividades y respetando los máximos semanales.</p><div class="grid"><div class="field"><label>Desde</label><select id="v4-start">'+opts+'</select></div><div class="field"><label>Hasta</label><select id="v4-end">'+opts+'</select></div></div><div class="actions">'+DAYS.map((d,i)=>'<label class="pill"><input type="checkbox" name="v4-repeat-day" value="'+i+'" '+([1,3].includes(i)?'checked':'')+'> '+d+'</label>').join('')+'</div>'+v4PartsInputs(['Ensayo completo','Voces / Musicalidad'])+'<button class="btn" style="margin-top:14px" data-act="v4-save-repeat">Programar período</button>');
}
function v4Repeat(start,end,days,parts){
 let added=0,skipped=0;
 for(let m=start;m<=end;m++){for(const w of v4Month(m)){if(!v4ValidWeek(w))continue;for(const day of days){if(v4CanPlace(w,day,'ensayo')){skipped++;continue;}S.player.plan[w]=v4Plan(w).concat({id:id(),type:'ensayo',day,parts:[...parts]});added++;}}}
 return {added,skipped};
}
function v4GenerateInvitations(){
 const p=S.player;if(p.inviteGeneratedWeek===S.cal.globalWeek)return;
 p.inviteGeneratedWeek=S.cal.globalWeek;
 p.invitations.forEach(i=>{if(i.status==='pendiente'&&!v4ValidWeek(i.week))i.status='vencida';});
 const available=S.sets.filter(s=>!s.isPlayer&&(!s.restUntil||s.restUntil<=S.year));
 if(!available.length)return;
 const qty=S.admission?.eliminated?1:rand(2,3);
 for(let i=0;i<qty;i++){
  const w=S.cal.globalWeek+rand(1,5);if(!v4ValidWeek(w))continue;
  const host=pick(available),day=pick([4,5,6]);
  if(p.invitations.some(x=>x.hostId===host.id&&x.week===w&&x.day===day))continue;
  const pay=Math.round((1400+host.prestige*25+rand(100,1200))*(S.admission?.eliminated?.55:1)/100)*100;
  p.invitations.push({id:id(),hostId:host.id,host:host.name,week:w,day,pay,mode:Math.random()<.25?'festibaile':'festival',status:'pendiente'});
  notify('Competición',host.name+' te invita a su festival: '+v4DateText(w,day)+' · '+money(pay)+'. Consultá Club o Calendario.');
 }
}
function v4AcceptInvite(inv){
 if(!inv||inv.status!=='pendiente')return 'Invitación no disponible.';
 const msg=v4CanPlace(inv.week,inv.day,'festival');if(msg)return msg;
 v4Commit(inv.week,{id:id(),type:'festival',day:inv.day,host:inv.host,hostId:inv.hostId,pay:inv.pay,pop:1,rent:0,inviteId:inv.id});
 inv.status='aceptada';return '';
}
function v4InvitesHtml(){
 const all=S.player.invitations.filter(i=>i.status==='pendiente'&&v4ValidWeek(i.week)).sort((a,b)=>a.week-b.week||a.day-b.day);
 return '<div class="card" style="margin-top:12px"><h2>Invitaciones recibidas</h2><p class="muted">Aceptá o rechazá libremente, sin penalización ni afinidad. Si aceptás, se reserva el día en el calendario.</p>'+(all.length?all.map(i=>'<div class="row"><div><b>'+esc(i.host)+' · '+esc(i.mode)+'</b><small>'+v4DateText(i.week,i.day)+' · '+money(i.pay)+'</small></div><div class="actions"><button class="btn green small" data-act="v4-accept" data-id="'+i.id+'">Aceptar</button><button class="btn red small" data-act="v4-reject" data-id="'+i.id+'">Rechazar</button></div></div>').join(''):'<div class="empty">No hay invitaciones pendientes.</div>')+'</div>';
}
