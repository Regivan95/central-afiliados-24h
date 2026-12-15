import React, { useEffect, useState } from 'react';
const fields = 'id,ativo,manual_ativo,publicacoes_por_dia,intervalo_minutos';
export function AutomationSettings({supabase}) {
 const [config,setConfig]=useState(null), [owner,setOwner]=useState(null), [busy,setBusy]=useState(true), [message,setMessage]=useState('');
 useEffect(()=>{let alive=true; (async()=>{try {const {data:{user},error:authError}=await supabase.auth.getUser(); if(authError||!user) throw Error(); const {data,error}=await supabase.from('configuracoes_automacao').select(fields).eq('usuario_id',user.id).eq('rede_social','Facebook').single(); if(error) throw error; if(alive){setOwner(user.id);setConfig(data);}}catch{if(alive)setMessage('Não foi possível carregar as configurações.');}finally{if(alive)setBusy(false);}})();return()=>{alive=false;};},[supabase]);
 async function save(e){e.preventDefault();if(busy||!config||!owner)return;const daily=Number(config.publicacoes_por_dia), interval=Number(config.intervalo_minutos);if(!Number.isInteger(daily)||daily<1||daily>4||!Number.isInteger(interval)||interval<180||interval>1440){setMessage('Informe 1 a 4 publicações e 180 a 1440 minutos.');return;}setBusy(true);try{const {data,error}=await supabase.from('configuracoes_automacao').update({ativo:false,publicacoes_por_dia:daily,intervalo_minutos:interval}).eq('id',config.id).eq('usuario_id',owner).eq('rede_social','Facebook').select(fields).single();if(error)throw error;setConfig(data);setMessage('Configurações salvas com automação desativada.');}catch{setMessage('Não foi possível salvar.');}finally{setBusy(false);}}
 async function manual(enable){if(busy||!config||!owner)return;if(enable&&!window.confirm('Preparar publicação manual? O servidor permanece em simulação.'))return;setBusy(true);try{const {data,error}=await supabase.from('configuracoes_automacao').update({manual_ativo:enable,ativo:false}).eq('id',config.id).eq('usuario_id',owner).select(fields).single();if(error)throw error;setConfig(data);setMessage(enable?'Chave manual habilitada para preparação. Envio real ainda bloqueado.':'Bloqueio manual aplicado.');}catch{setMessage('Não foi possível confirmar a alteração.')}finally{setBusy(false)}}
 async function emergency(){if(busy)return;setBusy(true);try{const {data,error}=await supabase.rpc('bloquear_automacao');if(error||data!==true)throw Error();setConfig(c=>({...c,ativo:false,manual_ativo:false}));setMessage('Bloqueio geral confirmado pelo servidor.');}catch{setMessage('Bloqueio não confirmado. Verifique a conexão e tente novamente.')}finally{setBusy(false)}}
 const [confirmacao,setConfirmacao]=useState(''),[simulacao,setSimulacao]=useState(null);
 async function simulate(){if(busy||confirmacao!=='ATIVAR')return;setBusy(true);setSimulacao(null);try{const {data,error}=await supabase.rpc('simular_ativacao_automatica',{p_confirmacao:confirmacao});if(error||!data)throw Error();setSimulacao(data);setMessage('Simulação concluída. Nenhum envio real autorizado.')}catch{setMessage('Não foi possível validar a ativação.')}finally{setBusy(false)}}
 return (
  <section className="section-card" style={{display:'grid',gap:20}}>
   <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:12}}>
    <div><h3 style={{margin:0}}>Automação Facebook</h3><p style={{margin:'6px 0 0'}}>Controle a frequência das suas ofertas.</p></div>
    <span style={{border:'1px solid currentColor',borderRadius:20,padding:'6px 12px',fontSize:13,fontWeight:600,color:config?.ativo?'#15803d':'#64748b'}}>{config ? (config.ativo?'Ativa':'Desativada'):'Estado não confirmado'}</span>
   </div>
   <div style={{background:'#f5f3ff',color:'#5b21b6',padding:14,borderRadius:10}}>Modo de testes: a ativação está bloqueada. Salvar mantém a automação desativada.</div>
   {config&&<button type="button" className="secondary" style={{color:'#b91c1c',borderColor:'#b91c1c'}} disabled={busy} onClick={emergency}>Bloqueio emergencial geral — desligar ambos os modos</button>}
   {config&&<div style={{border:'1px solid #ddd',padding:16,borderRadius:10}}><h3>Ativação automática — preparação</h3><p>Digite ATIVAR para verificar os requisitos. Esta operação não publica nem ativa o motor.</p><input value={confirmacao} onChange={e=>{setConfirmacao(e.target.value);setSimulacao(null)}} placeholder="ATIVAR" disabled={busy}/><button type="button" className="primary" disabled={busy||confirmacao!=='ATIVAR'||config.manual_ativo||config.ativo} onClick={simulate}>Simular ativação automática</button>{simulacao&&<div role="status"><p>{simulacao.aprovado?'Pré-validação aprovada':'Pré-validação bloqueada'} · {simulacao.elegiveis} produto(s) elegível(is)</p><p>Servidor: {simulacao.saude.online?'Operacional':'Indisponível'}</p>{simulacao.motivos.map(m=><p key={m}>{m}</p>)}<p>Envio real: bloqueado</p></div>}<button type="button" className="secondary" disabled>Ativar publicação automática (aguardando liberação)</button></div>}
   {config && <form onSubmit={save} style={{display:'grid',gap:16}}>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,220px),1fr))',gap:16}}>
     <label style={{display:'grid',gap:8,fontWeight:600}}>Publicações por dia
      <input style={{width:'100%',boxSizing:'border-box',padding:12,border:'1px solid #cbd5e1',borderRadius:8,font:'inherit'}} type="number" min="1" max="4" required disabled={busy} value={config.publicacoes_por_dia} onChange={e=>setConfig(c=>({...c,publicacoes_por_dia:e.target.value}))}/>
      <small style={{fontWeight:400}}>Limite de 1 a 4 ofertas por dia.</small>
     </label>
     <label style={{display:'grid',gap:8,fontWeight:600}}>Intervalo (minutos)
      <input style={{width:'100%',boxSizing:'border-box',padding:12,border:'1px solid #cbd5e1',borderRadius:8,font:'inherit'}} type="number" min="180" max="1440" required disabled={busy} value={config.intervalo_minutos} onChange={e=>setConfig(c=>({...c,intervalo_minutos:e.target.value}))}/>
      <small style={{fontWeight:400}}>De 180 a 1440 minutos (3 a 24 horas).</small>
     </label>
    </div>
    <button className="primary" type="submit" disabled={busy} style={{justifySelf:'start',maxWidth:'100%',whiteSpace:'normal'}}>{busy?'Salvando...':'Salvar mantendo desativada'}</button>
   </form>}
   {config&&<div style={{border:'1px solid #ddd',padding:16,borderRadius:10}}><h3>Publicação manual</h3><Availability supabase={supabase}/><p>Chave: {config.manual_ativo?'Habilitada':'Desativada'} · servidor em simulação</p><button type="button" className="primary" disabled={busy||config.manual_ativo} onClick={()=>manual(true)}>Habilitar chave manual</button> <button type="button" className="secondary" style={{color:'#b91c1c'}} disabled={busy} onClick={emergency}>Bloqueio emergencial</button><p>O bloqueio impede novos envios pela interface controlada; não cancela solicitações já enviadas.</p></div>}
   {busy&&!config&&<p>Carregando configurações...</p>}
   <p role="status" aria-live="polite" style={{margin:0}}>{message}</p>
  </section>
 );
}

function Availability({supabase}){
 const [snapshot,setSnapshot]=useState(null),[tick,setTick]=useState(0),[failed,setFailed]=useState(false);
 useEffect(()=>{let alive=true,busy=false;async function load(){if(busy)return;busy=true;try{const {data,error}=await supabase.rpc('disponibilidade_manual');if(error||!data)throw Error();if(alive){setSnapshot({...data,received:performance.now()});setFailed(false)}}catch{if(alive)setFailed(true)}finally{busy=false}}load();const poll=setInterval(load,5000),clock=setInterval(()=>setTick(v=>v+1),1000);return()=>{alive=false;clearInterval(poll);clearInterval(clock)}},[supabase]);
 if(!snapshot||failed)return <p role="status">{failed?'Disponibilidade não confirmada.':'Consultando disponibilidade...'}</p>;
 const remaining=Math.max(0,Math.ceil((Date.parse(snapshot.proxima)-Date.parse(snapshot.agora)-(performance.now()-snapshot.received))/1000));
 const clock=[Math.floor(remaining/3600),Math.floor(remaining%3600/60),remaining%60].map(n=>String(n).padStart(2,'0')).join(':');
 const status=!snapshot.valido?'Configuração inválida':snapshot.automacao?'Automação geral ativa':snapshot.fila?'Fila ocupada':remaining?'Aguardando intervalo ou limite diário':!snapshot.manual?'Chave manual desativada':'Elegível para validação';
 return <div style={{background:'#f5f3ff',padding:16,borderRadius:10,margin:'12px 0'}}><small>Tempo até o fim da restrição temporal</small><div style={{fontSize:32,fontWeight:700,fontVariantNumeric:'tabular-nums'}}>{clock}</div><p>Próximo horário estimado: {new Date(snapshot.proxima).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})} (Brasília)</p><p>Publicações hoje: {snapshot.total} / {snapshot.limite}</p><p role="status">{status} · Envio real bloqueado no servidor</p><small>Estimativa atualizada pelo servidor a cada 5 segundos. A fila e a validação final podem impedir o envio.</small></div>
}
