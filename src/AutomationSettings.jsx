import React, { useEffect, useState } from 'react';

const fields = 'id,ativo,publicacoes_por_dia,intervalo_minutos';
export function AutomationSettings({ supabase, allowActivation = false }) {
  const [config, setConfig] = useState(null);
  const [owner, setOwner] = useState(null);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState('');
  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const {data: {user}, error: authError} = await supabase.auth.getUser();
        if (authError || !user) throw new Error('Entre na sua conta.');
        const {data,error} = await supabase.from('configuracoes_automacao').select(fields).eq('usuario_id',user.id).eq('rede_social','Facebook').single();
        if (error) throw error;
        if (alive) { setOwner(user.id); setConfig(data); }
      } catch { if (alive) setMessage('Não foi possível carregar as configurações.'); }
      finally { if (alive) setBusy(false); }
    }
    load();
    return () => { alive = false; };
  }, [supabase]);
  async function save(e) {
    e.preventDefault();
    if (busy || !config || !owner) return;
    const daily = Number(config.publicacoes_por_dia);
    const interval = Number(config.intervalo_minutos);
    if (!Number.isInteger(daily) || daily < 1 || daily > 4 || !Number.isInteger(interval) || interval < 180 || interval > 1440) {
      setMessage('Informe 1 a 4 publicações e intervalo de 180 a 1440 minutos.');
      return;
    }
    if (config.ativo && !allowActivation) { setMessage('Ativação bloqueada durante a validação.'); return; }
    if (config.ativo && !window.confirm('Ativar publicações reais no Facebook?')) return;
    setBusy(true); setMessage('');
    try {
      const {data,error} = await supabase.from('configuracoes_automacao').update({
        ativo: config.ativo, publicacoes_por_dia: daily, intervalo_minutos: interval
      }).eq('id',config.id).eq('usuario_id',owner).eq('rede_social','Facebook').select(fields).single();
      if (error) throw error;
      setConfig(data); setMessage('Configurações salvas.');
    } catch { setMessage('Não foi possível salvar. Recarregue para confirmar o estado.'); }
    finally { setBusy(false); }
  }
  return <section className="section-card">
    <h3>Automação Facebook</h3>
    {!allowActivation && <p>Ativação bloqueada até a conclusão dos testes.</p>}
    {config && <form onSubmit={save}>
      <label><input type="checkbox" checked={config.ativo} disabled={busy || (!allowActivation && !config.ativo)} onChange={e=>setConfig(c=>({...c,ativo:e.target.checked}))}/> Ativar publicações automáticas</label>
      <label>Publicações por dia<input type="number" min="1" max="4" required value={config.publicacoes_por_dia} disabled={busy} onChange={e=>setConfig(c=>({...c,publicacoes_por_dia:e.target.value}))}/></label>
      <label>Intervalo (minutos)<input type="number" min="180" max="1440" required value={config.intervalo_minutos} disabled={busy} onChange={e=>setConfig(c=>({...c,intervalo_minutos:e.target.value}))}/></label>
      <button className="primary" type="submit" disabled={busy}>Salvar configurações</button>
    </form>}
    {busy && <p>Carregando...</p>}
    <p role="status">{message}</p>
  </section>;
}
