async function loadUserData(){
 if(!session)return;
 const [profileResult,gameResult]=await Promise.all([sb.from('profiles').select('id,username,created_at').eq('id',session.user.id).maybeSingle(),sb.from('game_saves').select('state,version,updated_at').eq('user_id',session.user.id).maybeSingle()]);
 if(gameResult.error||profileResult.error){U.authError='No se pudo cargar la cuenta o la partida. Volvé a ingresar para reintentar.';await sb.auth.signOut({scope:'local'});session=null;S=null;U.authMode='login';render();return;}
 profile=profileResult.data||{username:session.user.user_metadata?.username||'Jugador'};
 const existing=gameResult.data;
 if(existing&&['0.3','0.4'].includes(existing.version)&&['0.3','0.4'].includes(existing.state?.version)){S=v4Init(existing.state);}
 else if(existing&&existing.version!=='0.2'){U.authError='La partida existente no es compatible. No se sobrescribirá.';await sb.auth.signOut({scope:'local'});session=null;S=null;U.authMode='login';render();return;}
 else S=null;
 cloudState=S?'Guardado':'Sin partida';render();if(S)queueSave();
}
async function init(){
 APP.innerHTML='<div class="authwrap"><div class="auth"><div class="empty">Cargando Carnaval Uruguay…</div></div></div>';
 let recovered=false;
 sb.auth.onAuthStateChange((event,newSession)=>{
  session=newSession;
  if(event==='PASSWORD_RECOVERY'){recovered=true;S=null;U.authMode='recovery';U.authError='';U.recoveryInfo='';render();}
  else if(event==='SIGNED_OUT'){profile=null;S=null;if(U.authMode==='recovery')U.authMode='login';render();}
 });
 try{
  const result=await sb.auth.getSession();session=result.data.session;
  if(recovered||(v4RecoveryHash&&session)){U.authMode='recovery';render();return;}
  if(v4RecoveryHash||v4RecoveryError){U.authMode='forgot';U.authError='El enlace de recuperación no es válido o venció. Pedí uno nuevo.';render();return;}
  if(session)await loadUserData();else render();
 }catch(e){U.authError='No se pudo conectar con el servidor. Intentá nuevamente.';session=null;render();}
}