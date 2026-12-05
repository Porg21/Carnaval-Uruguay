/* v0.4: festivales propios, Club y balance de eventos */
function v4Venue(e){return e.venue==='club'?{name:S.player.club.name,capacity:S.player.club.capacity,cost:0}:V4_RENTALS.find(v=>v.id===e.venue);}
function v4GuestFee(s){return Math.round((550+s.prestige*15+s.popularity*12)/100)*100;}
function v4GuestAvailable(s,w,d){return (!s.restUntil||s.restUntil<=S.year)&&stableHash(s.id+':'+w+':'+d)%100>=8&&!v4Plan(w).some(e=>e.day===d&&e.hostId===s.id);}
function v4OwnModal(){
 const q=U.v4Draft,old=q.edit||null,guests=old?.guests||[],sel=new Set(guests.map(g=>g.id)),mode=old?.mode||'festival',venue=old?.venue||'club';
 const choices=[{id:'club',name:S.player.club.name,capacity:S.player.club.capacity,cost:0},...V4_RENTALS];
 return v4ModalWrap(old?'Editar evento propio':'Organizar festival o festibaile','<div class="grid"><div class="field"><label>Nombre del evento</label><input id="v4-name" maxlength="70" value="'+esc(old?.name||'Festival de '+playerSet().name)+'"></div><div class="field"><label>Tipo</label><select id="v4-event-mode"><option value="festival" '+(mode==='festival'?'selected':'')+'>Festival tradicional</option><option value="festibaile" '+(mode==='festibaile'?'selected':'')+'>Festibaile (actuaciones + baile)</option></select></div><div class="field"><label>Semana</label><select id="v4-when">'+v4WeeksOptions(q.week)+'</select></div><div class="field"><label>Día</label><select id="v4-day">'+v4DayOptions(q.day)+'</select></div><div class="field"><label>Local</label><select id="v4-venue">'+choices.map(v=>'<option value="'+v.id+'" '+(venue===v.id?'selected':'')+'>'+esc(v.name)+' · '+v.capacity+' personas · '+money(v.cost)+'</option>').join('')+'</select></div><div class="field"><label>Entrada ($)</label><input id="v4-entry" type="number" min="0" max="1500" value="'+(old?.entry??200)+'"></div><div class="field"><label>Precio promedio de bebida alcohólica ($)</label><input id="v4-bar" type="number" min="30" max="900" value="'+(old?.barPrice??S.player.club.barPrice)+'"></div></div><p class="muted">Capacidad mínima de prueba: 100 para festival y 150 para festibaile. El club puede ampliarse; también hay salones de alquiler. La barra solo vende durante el festibaile.</p><h3>Conjuntos invitados (4–8)</h3><p class="muted">Todas las categorías pueden participar. Los importes son colaborativos y dependen del prestigio y popularidad. Se confirma disponibilidad al guardar; no se modifica ninguna estadística de afinidad.</p><input id="v4-guest-filter" placeholder="Buscar por nombre o categoría"><div class="v4-guest-list">'+S.sets.filter(s=>!s.isPlayer).sort((a,b)=>a.name.localeCompare(b.name,'es')).map(s=>'<label class="row v4-guest" data-search="'+esc((s.name+' '+s.category).toLowerCase())+'"><div><b>'+esc(s.name)+'</b><small>'+esc(s.category)+' · '+money(v4GuestFee(s))+'</small></div><input type="checkbox" name="v4-guest" value="'+s.id+'" '+(sel.has(s.id)?'checked':'')+'></label>').join('')+'</div><div id="v4-quote" class="note" style="margin-top:10px"></div><button class="btn" style="margin-top:12px" data-act="v4-save-own">Confirmar y reservar fecha</button>');
}
function v4EventCosts(e){const v=v4Venue(e),festibaile=e.mode==='festibaile',guests=e.guests.reduce((n,g)=>n+g.fee,0),organization=4500+e.guests.length*600+(festibaile?6500:0);return {guests,organization,rent:v?.cost||0,total:guests+organization+(v?.cost||0)};}
function v4ExpectedCrowd(e,v){
 const pop=avg(e.guests.map(g=>setById(g.id)?.popularity||30)),prestige=avg(e.guests.map(g=>setById(g.id)?.prestige||30));
 const base=20+playerSet().popularity*.9+pop*.8+prestige*.4+e.guests.length*10+(e.mode==='festibaile'?35:0);
 return Math.max(0,Math.min(v.capacity,Math.round(base*clamp(1.28-e.entry/680,.15,1.25)*(S.admission?.eliminated?.72:1))));
}
function v4ReadOwn(){
 const get=id=>document.getElementById(id)?.value;
 const guests=Array.from(document.querySelectorAll('input[name="v4-guest"]:checked')).map(x=>setById(x.value)).filter(Boolean).map(s=>({id:s.id,name:s.name,fee:v4GuestFee(s)}));
 return {id:U.v4Draft.edit?.id||null,type:'ownFestival',name:(get('v4-name')||'').trim(),mode:get('v4-event-mode'),week:Number(get('v4-when')),day:Number(get('v4-day')),venue:get('v4-venue'),entry:Math.round(Number(get('v4-entry'))),barPrice:Math.round(Number(get('v4-bar'))),guests};
}
function v4UpdateQuote(){
 const el=document.getElementById('v4-quote');if(!el)return;
 const e=v4ReadOwn(),v=v4Venue(e),cost=v4EventCosts(e);if(!v)return;
 const expected=v4ExpectedCrowd(e,v);
 el.textContent=e.guests.length+'/8 invitados · pagos '+money(cost.guests)+' · organización '+money(cost.organization)+' · alquiler '+money(cost.rent)+' · costo fijo '+money(cost.total)+' · público estimado '+expected+'/'+v.capacity+' · entradas estimadas '+money(expected*e.entry)+'. No incluye ganancias de cantina, merchandising ni barra.';
}
function v4SaveOwn(){
 const e=v4ReadOwn(),v=v4Venue(e),old=U.v4Draft.edit;
 if(!e.name||e.guests.length<4||e.guests.length>8)return alert('Elegí un nombre y entre 4 y 8 conjuntos.');
 if(!['festival','festibaile'].includes(e.mode)||!v||v.capacity<V4_MIN_CAP[e.mode])return alert('El espacio no alcanza para el tipo de evento. Elegí un local más grande.');
 if(!Number.isFinite(e.entry)||e.entry<0||e.entry>1500||!Number.isFinite(e.barPrice)||e.barPrice<30||e.barPrice>900)return alert('Revisá los precios.');
 const err=v4CanPlace(e.week,e.day,e.type,old?.id);if(err)return alert(err);
 const no=e.guests.filter(g=>!v4GuestAvailable(setById(g.id),e.week,e.day));if(no.length)return alert('No pueden participar en esa fecha: '+no.map(g=>g.name).join(', ')+'. Cambiá la fecha o reemplazalos.');
 e.id=e.id||id();e.pay=0;e.pop=2;e.rent=0;
 v4Commit(e.week,e,old?U.v4Draft.originalWeek:undefined);S.player.club.barPrice=e.barPrice;
 U.modal=null;notify('Administración',e.name+' confirmado: '+v4DateText(e.week,e.day)+' con '+e.guests.length+' conjuntos invitados.');queueSave();render();
}
function v4ResolveOwn(e){
 const c=S.player.club,v=v4Venue(e);if(!v||v.capacity<V4_MIN_CAP[e.mode])return {id:e.id,name:e.name,mode:e.mode,attendance:0,capacity:v?.capacity||0,entry:0,food:0,merch:0,bar:0,foodCost:0,barCost:0,guests:0,organization:0,rent:0,income:0,expenses:0,net:0,cancelled:true};
 const crowd=clamp(Math.round(v4ExpectedCrowd(e,v)*rand(78,122)/100),0,v.capacity),fixed=v4EventCosts(e);
 const foodUnits=Math.round(crowd*clamp(1.18-c.foodPrice/480,.05,.88)*clamp(.55+c.cantina*.15,.2,1));
 const merchUnits=Math.min(c.stock,Math.round(crowd*clamp(.32-c.merchPrice/1800,.015,.26)));
 const barUnits=e.mode==='festibaile'?Math.round(crowd*clamp(1.65-e.barPrice/550,.08,1.6)):0;
 const r={id:e.id,name:e.name,mode:e.mode,attendance:crowd,capacity:v.capacity,entry:crowd*e.entry,food:foodUnits*c.foodPrice,merch:merchUnits*c.merchPrice,bar:barUnits*e.barPrice,foodCost:foodUnits*70,barCost:barUnits*75,guests:fixed.guests,organization:fixed.organization,rent:fixed.rent,year:S.year,month:monthNow(),week:S.cal.w,globalWeek:S.cal.globalWeek};
 c.stock-=merchUnits;r.income=r.entry+r.food+r.merch+r.bar;r.expenses=r.foodCost+r.barCost+r.guests+r.organization+r.rent;r.net=r.income-r.expenses;
 return r;
}
function v4ResolveOwnWeek(events){
 const reports=events.filter(e=>e.type==='ownFestival').map(v4ResolveOwn);
 reports.forEach(r=>{S.player.eventReports.push(r);notify('Administración',r.name+': '+(r.cancelled?'cancelado por capacidad insuficiente.':r.attendance+' asistentes · balance '+money(r.net)+'.'));});
 const sum=k=>reports.reduce((n,r)=>n+(r[k]||0),0);
 return {reports,entry:sum('entry'),food:sum('food'),merch:sum('merch'),bar:sum('bar'),foodCost:sum('foodCost'),barCost:sum('barCost'),guests:sum('guests'),organization:sum('organization'),rent:sum('rent'),income:sum('income'),expenses:sum('expenses')};
}
function v4ClubMaintenance(){return Math.round(350+S.player.club.capacity*8+S.player.club.cantina*120);}
function v4ReportsHtml(){
 const a=S.player.eventReports||[];
 return '<div class="card" style="margin-top:12px"><h2>Resultados de festivales propios</h2>'+(a.length?a.slice().reverse().map(r=>'<details class="row" style="display:block"><summary><b>'+esc(r.name)+'</b> · '+(r.cancelled?'Cancelado':money(r.net))+'<small>'+esc(r.month||'')+' · '+(r.year||'')+' · '+r.attendance+'/'+r.capacity+' asistentes</small></summary><p>Entradas '+money(r.entry)+' · Cantina '+money(r.food)+' · Merchandising '+money(r.merch)+' · Barra '+money(r.bar)+'</p><p>Invitados '+money(r.guests)+' · Organización '+money(r.organization)+' · Alquiler '+money(r.rent)+' · Insumos '+money((r.foodCost||0)+(r.barCost||0))+'</p><p><b>Ingresos '+money(r.income)+' · Gastos '+money(r.expenses)+' · Neto '+money(r.net)+'</b></p></details>').join(''):'<div class="empty">Todavía no organizaste ningún evento.</div>')+'</div>';
}
const v3RenderClubV4=renderClub;
renderClub=function(){
 const scheduled=Object.entries(S.player.plan).filter(([w])=>v4ValidWeek(Number(w))).flatMap(([w,events])=>events.filter(e=>e.type==='ownFestival').map(e=>({w:Number(w),e}))).sort((a,b)=>a.w-b.w||a.e.day-b.e.day);
 return v3RenderClubV4()+'<div class="card" style="margin-top:12px"><div class="split"><div><h2>Festivales y festibailes</h2><p class="muted">Invitá entre 4 y 8 conjuntos. Elegí fecha, local, entrada y modalidad. Para un festibaile también habrá barra y baile.</p></div><button class="btn" data-act="v4-own" data-week="'+S.cal.globalWeek+'" data-day="5">Organizar evento</button></div><div class="note">Mantenimiento semanal: '+money(v4ClubMaintenance())+' · Aforo mínimo propio: 100 (festival) o 150 (festibaile).</div><h3>Próximos eventos propios</h3>'+(scheduled.length?scheduled.map(({w,e})=>'<div class="row"><div><b>'+esc(e.name)+'</b><small>'+v4DateText(w,e.day)+' · '+e.guests.length+' invitados · '+esc(v4Venue(e)?.name||'Local')+'</small></div><div class="actions"><button class="btn alt small" data-act="v4-edit" data-week="'+w+'" data-id="'+e.id+'">Editar</button><button class="btn red small" data-act="v4-cancel" data-week="'+w+'" data-id="'+e.id+'">Cancelar</button></div></div>').join(''):'<div class="empty">Sin eventos reservados.</div>')+'</div>'+v4InvitesHtml()+v4ReportsHtml();
};
const v3RenderFinancesV4=renderFinances;
renderFinances=function(){
 const html=v3RenderFinancesV4(),rows=S.player.financeHistory.filter(r=>r.v4);
 return html+'<div class="card" style="margin-top:12px"><h2>Detalle de eventos y Club</h2>'+(rows.length?rows.slice().reverse().map(r=>'<details class="row" style="display:block"><summary><b>'+esc(r.month)+' · semana '+r.week+' · '+r.year+'</b><small>Entradas '+money(r.entries)+' · Barra '+money(r.bar)+' · Mantenimiento '+money(r.maintenance)+'</small></summary><p>Actuaciones invitadas '+money(r.external)+' · Entradas '+money(r.entries)+' · Cantina '+money(r.food)+' · Merchandising '+money(r.merch)+' · Barra '+money(r.bar)+'</p><p>Conjuntos invitados '+money(r.guestCosts)+' · Organización '+money(r.orgCosts)+' · Alquiler '+money(r.rentalCosts)+' · Insumos '+money(r.supplyCosts)+' · Mantenimiento '+money(r.maintenance)+' · Compras y obras '+money(r.capitalCosts)+'</p></details>').join(''):'<div class="empty">Sin movimientos de la v0.4 todavía.</div>')+'</div>';
};
