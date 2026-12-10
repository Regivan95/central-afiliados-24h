import React, { useEffect, useState } from 'react';
const fields = 'id,ativo,publicacoes_por_dia,intervalo_minutos';
export function AutomationSettings({supabase}) {
 const [config,setConfig]=useState(null), [owner,setOwner]=useState(null), [busy,setBusy]=useState(true), [message,setMessage]=useState('');
 useEffect(()=>{let alive=true; (async()=>{try {const {data:{user},error:authError}=await supabase.auth.getUser(); if(authError||!user) throw Error(); const {data,error}=await supabase.from('configuracoes_automacao').select(fields).eq('usuario_id',user.id).eq('rede_social','Facebook').single(); if(error) throw error; if(alive){setOwner(user.id);setConfig(data);}}catch{if(alive)setMessage('Não foi possível carregar as configurações.');}finally{if(alive)setBusy(false);}})();return()=>{alive=false;};},[supabase]);
 async function save(e){e.preventDefault();if(busy||!config||!owner)return;const daily=Number(config.publicacoes_por_dia), interval=Number(config.intervalo_minutos);if(!Number.isInteger(daily)||daily<1||daily>4||!Number.isInteger(interval)||interval<180||interval>1440){setMessage('Informe 1 a 4 publicações e 180 a 1440 minutos.');return;}setBusy(true);try{const {data,error}=await supabase.from('configuracoes_automacao').update({ativo:false,publicacoes_por_dia:daily,intervalo_minutos:interval}).eq('id',config.id).eq('usuario_id',owner).eq('rede_social','Facebook').select(fields).single();if(error)throw error;setConfig(data);setMessage('Configurações salvas com automação desativada.');}catch{setMessage('Não foi possível salvar.');}finally{setBusy(false);}}
 return (
  <section className="section-card" style={{display:'grid',gap:20}}>
   <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:12}}>
    <div><h3 style={{margin:0}}>Automação Facebook</h3><p style={{margin:'6px 0 0'}}>Controle a frequência das suas ofertas.</p></div>
    <span style={{border:'1px solid currentColor',borderRadius:20,padding:'6px 12px',fontSize:13,fontWeight:600,color:config?.ativo?'#15803d':'#64748b'}}>{config ? (config.ativo?'Ativa':'Desativada'):'Estado não confirmado'}</span>
   </div>
   <div style={{background:'#f5f3ff',color:'#5b21b6',padding:14,borderRadius:10}}>Modo de testes: a ativação está bloqueada. Salvar mantém a automação desativada.</div>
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
   {busy&&!config&&<p>Carregando configurações...</p>}
   <p role="status" aria-live="polite" style={{margin:0}}>{message}</p>
  </section>
 );
}
