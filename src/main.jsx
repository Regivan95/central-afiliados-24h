import React, { useMemo, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, Package, Megaphone, Settings, Search, Plus, ExternalLink, Copy, ShoppingBag, Store, MousePointerClick, Link2, Trash2, Sparkles, Menu, X, Check, Smartphone, Monitor } from 'lucide-react';
import './styles.css';
import { supabase } from './supabase.js';
import { Schedule } from './Schedule.jsx';
import { AuthGate } from './AuthGate.jsx';
import { AutomationSettings } from './AutomationSettings.jsx';

const KEY = 'central-afiliados-produtos-v1';
const initial = [
  { id: 1, name: 'Exemplo: Fone Bluetooth', platform: 'Shopee', price: '59,90', url: 'https://', category: 'Eletrônicos', createdAt: new Date().toISOString() },
  { id: 2, name: 'Exemplo: Garrafa térmica', platform: 'Mercado Livre', price: '79,90', url: 'https://', category: 'Casa', createdAt: new Date().toISOString() }
];
function load() { try { return JSON.parse(localStorage.getItem(KEY)) ?? initial; } catch { return initial; } }
function App() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState('Visão geral');
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState('Todas');
  const [modal, setModal] = useState(false);
  const [toast, setToast] = useState('');
  const [form, setForm] = useState({ name:'', platform:'Shopee', price:'', url:'', category:'', imageUrl:'' });
  const [selected, setSelected] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [adText, setAdText] = useState('');
  const [busy,setBusy]=useState(false);
  const mapRow=p=>({id:p.id,name:p.nome,platform:p.plataforma,price:p.preco==null?'':Number(p.preco).toFixed(2).replace('.',','),url:p.link_afiliado,category:p.categoria||'',imageUrl:p.imagem_url||'',createdAt:p.criado_em,active:p.ativo});
  useEffect(()=>{let active=true;supabase.from('produtos').select('*').order('criado_em',{ascending:false}).then(({data,error})=>{if(!active)return;if(error)notify(error.message);else setItems(data.map(mapRow))});return ()=>{active=false}},[]);
  const importLocal=async()=>{if(busy)return;setBusy(true);try{const local=JSON.parse(localStorage.getItem(KEY)||'[]');for(const p of local){if(items.some(x=>x.url===p.url&&x.name===p.name))continue;await insertProduct(p)}notify('Importação concluída. Confira o catálogo.')}catch(e){notify(e.message)}finally{setBusy(false)}};
  async function insertProduct(p){const url=new URL(p.url);if(url.protocol!=='https:')throw Error('Use um link HTTPS válido.');const imageUrl=p.imageUrl?.trim()?httpsImage(p.imageUrl):null;if(p.imageUrl?.trim()&&!imageUrl)throw Error('Use uma URL HTTPS válida para a imagem.');const price=p.price?Number(p.price.includes(',')?p.price.replace(/\\./g,'').replace(',','.'):p.price):null;if(price!==null&&(!Number.isFinite(price)||price<0))throw Error('Preço inválido.');const {data,error}=await supabase.from('produtos').insert({nome:p.name.trim(),plataforma:p.platform,preco:price,link_afiliado:url.href,categoria:p.category,imagem_url:imageUrl}).select().single();if(error)throw error;setItems(old=>[mapRow(data),...old]);}

  const filtered = useMemo(() => items.filter(p => (platform === 'Todas' || p.platform === platform) && (p.name+p.category).toLowerCase().includes(query.toLowerCase())), [items, platform, query]);
  const notify = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2400); };
  const add = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.url.trim()) return;
    if(busy)return;setBusy(true);try{await insertProduct(form)}catch(e){notify(e.message);return}finally{setBusy(false)}
    setForm({ name:'', platform:'Shopee', price:'', url:'', category:'', imageUrl:'' }); setModal(false); notify('Produto cadastrado!');
  };
  const remove = async (id) => { if(!window.confirm('Desativar esta oferta e preservar seu histórico?'))return; const {error}=await supabase.from('produtos').update({ativo:false}).eq('id',id).select('id').single();if(error){notify(error.message);return}setItems(old=>old.map(p=>p.id===id?{...p,active:false}:p)); if(selected?.id===id) setSelected(null); notify('Produto desativado. Histórico preservado.'); };
  const copy = async (value, msg) => { try { await navigator.clipboard.writeText(value); notify(msg); } catch { notify('Não foi possível copiar neste navegador.'); } };
  const makeAd = (p) => { setSelected(p); setAdText('Publicidade | Link de afiliado\n\n🔥 OLHA ESSA OPORTUNIDADE!\n\n' + p.name + (p.price ? '\nPor apenas R$ ' + p.price : '') + '\n\nConfira aqui: ' + p.url + '\n\n#oferta #achadinhos #promoção #afiliado'); setPage('Criador de anúncios'); };
  const nav = [{name:'Visão geral',icon:LayoutDashboard},{name:'Meus produtos',icon:Package},{name:'Criador de anúncios',icon:Megaphone},{name:'Agendamentos',icon:Megaphone},{name:'Histórico de publicações',icon:Megaphone},{name:'Configurações',icon:Settings}];
  const totalShopee = items.filter(p=>p.platform==='Shopee').length;
  const totalML = items.filter(p=>p.platform==='Mercado Livre').length;
  return <div className="app-shell">
    <aside className={menuOpen?'sidebar open':'sidebar'}>
      <div className="brand"><div className="brand-mark"><Megaphone size={22}/></div><div><b>Central de Afiliados</b><small>24H · PAINEL</small></div><button className="close-menu" onClick={()=>setMenuOpen(false)}><X/></button></div>
      <div className="nav-label">MENU PRINCIPAL</div>
      {nav.map(n=><button key={n.name} className={'nav-item '+(page===n.name?'active':'')} onClick={()=>{setPage(n.name);setMenuOpen(false)}}><n.icon size={18}/>{n.name}</button>)}
      <div className="sidebar-bottom"><div className="status-dot"/> Painel em nuvem · versão 0.8.1</div>
    </aside>
    {menuOpen && <div className="scrim" onClick={()=>setMenuOpen(false)}/>}
    <main className="main">
      <header className="topbar"><button className="mobile-menu" onClick={()=>setMenuOpen(true)}><Menu/></button><div><span className="eyebrow">CENTRAL DE CONTROLE</span><h1>{page}</h1></div><div className="top-right"><span className="online"><i/> Sistema em desenvolvimento</span><div className="avatar">VA</div></div></header>
      <div className="content">
        {page==='Visão geral' && <>
          <section className="welcome"><div><span className="eyebrow light">SEU NEGÓCIO DE AFILIADOS, ORGANIZADO</span><h2>Bom trabalho! 👋<br/>Vamos movimentar suas ofertas?</h2><p>Gerencie seus produtos e prepare conteúdos para divulgar seus links.</p><button className="primary light-btn" onClick={()=>setModal(true)}><Plus size={17}/> Cadastrar produto</button></div><div className="welcome-art"><div className="art-circle"><ShoppingBag size={65}/><Sparkles className="spark" size={26}/></div></div></section>
          <ServerHealth/><DashboardMetrics/>
          <div className="stats-grid">
            <Stat icon={Package} label="Produtos cadastrados" value={items.length} color="purple"/>
            <Stat icon={ShoppingBag} label="Shopee" value={totalShopee} color="orange"/>
            <Stat icon={Store} label="Mercado Livre" value={totalML} color="blue"/>
            <Stat icon={Link2} label="Links registrados" value={items.filter(p=>p.url).length} color="green"/>
          </div>
          <section className="section-card"><div className="section-head"><div><h3>Comece por aqui</h3><p>As principais ações para organizar suas campanhas.</p></div></div><div className="quick-grid"><Quick icon={Plus} title="Adicionar produto" desc="Cadastre um link de afiliado." onClick={()=>setModal(true)}/><Quick icon={Sparkles} title="Criar anúncio" desc="Prepare uma legenda promocional." onClick={()=>setPage('Criador de anúncios')}/><Quick icon={Package} title="Ver catálogo" desc="Consulte todos os seus produtos." onClick={()=>setPage('Meus produtos')}/></div></section>
          <section className="section-card"><div className="section-head"><div><h3>Produtos recentes</h3><p>Seus últimos links cadastrados.</p></div><button className="text-btn" onClick={()=>setPage('Meus produtos')}>Ver todos <ExternalLink size={14}/></button></div><ProductList items={items.slice(0,4)} onAd={makeAd} onCopy={copy} onRemove={remove}/></section>
        </>}
        {page==='Meus produtos' && <section className="section-card"><div className="section-head wrap"><div><h3>Seu catálogo de ofertas</h3><p>Organize seus links da Shopee e do Mercado Livre.</p></div><button className="primary" onClick={()=>setModal(true)}><Plus size={17}/> Novo produto</button></div><div className="filters"><div className="search"><Search size={17}/><input placeholder="Buscar produto ou categoria..." value={query} onChange={e=>setQuery(e.target.value)}/></div><select value={platform} onChange={e=>setPlatform(e.target.value)}><option>Todas</option><option>Shopee</option><option>Mercado Livre</option></select></div><ProductList items={filtered} onAd={makeAd} onCopy={copy} onRemove={remove}/>{filtered.length===0&&<div className="empty">Nenhum produto encontrado.</div>}</section>}
        {page==='Criador de anúncios' && <section className="section-card"><div className="section-head"><div><h3><Sparkles size={19}/> Criador de anúncios</h3><p>Monte uma legenda promocional pronta para revisar e copiar.</p></div></div><div className="ad-layout"><div><label>Produto cadastrado</label><select value={selected?.id||''} onChange={e=>{const p=items.find(x=>String(x.id)===e.target.value);if(p)makeAd(p)}}><option value="">Selecione um produto</option>{items.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select>{selected&&<div className="selected-product"><b>{selected.name}</b><span>{selected.platform} {selected.price?'· R$ '+selected.price:''}</span></div>}<p className="hint">A legenda é gerada localmente com um modelo simples. Revise preço, disponibilidade e regras da plataforma antes de publicar.</p></div><div><label>Texto promocional editável</label><textarea rows="12" value={adText} onChange={e=>setAdText(e.target.value)} placeholder="Selecione um produto para gerar uma sugestão de anúncio..."/><button className="primary full" disabled={!adText} onClick={()=>copy(adText,'Texto copiado!') }><Copy size={16}/> Copiar anúncio</button></div></div></section>}
        {page==='Agendamentos' && <Schedule items={items}/>}
        {page==='Histórico de publicações' && <PublicationHistory/>}
        {page==='Configurações' && <AutomationSettings supabase={supabase} />}
        {page==='Configurações' && <section className="section-card"><h3>Configurações do projeto</h3><p className="muted">Os novos produtos são armazenados no Supabase.</p><div className="notice"><Sparkles/><div><b>Automação em nuvem — próxima etapa</b><p>Para executar campanhas 24 horas sem depender do aparelho, será necessário configurar backend, banco de dados, credenciais oficiais e agendador.</p></div></div><div className="notice"><Smartphone/><div><b>Android e Windows</b><p>A interface é responsiva. A instalação como aplicativo será preparada em uma etapa posterior, após validar o painel.</p></div></div><div className="notice warning"><Settings/><div><b>Publicação em redes sociais</b><p>Nenhuma publicação é enviada automaticamente nesta versão. As integrações dependerão das APIs e permissões oficiais de cada canal.</p></div></div><button className="secondary" disabled={busy} onClick={importLocal}>Importar produtos deste navegador</button></section>}
        <footer>Central de Afiliados 24H <span>·</span> MVP 0.8.0 <span>·</span> Feito para organizar suas ofertas</footer>
      </div>
    </main>
    {modal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(false)}}><form className="modal" style={{maxHeight:"90vh",overflowY:"auto"}} onSubmit={add}><div className="modal-head"><div><span className="eyebrow">CATÁLOGO</span><h2>Cadastrar produto</h2></div><button type="button" className="icon-btn" onClick={()=>setModal(false)}><X/></button></div><label>Nome do produto *</label><input required autoFocus value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Ex.: Fone Bluetooth sem fio"/><label>Plataforma</label><select value={form.platform} onChange={e=>setForm({...form,platform:e.target.value})}><option>Shopee</option><option>Mercado Livre</option></select><label>Preço (R$)</label><input value={form.price} onChange={e=>setForm({...form,price:e.target.value})} placeholder="Ex.: 59,90"/><label>Categoria</label><input value={form.category} onChange={e=>setForm({...form,category:e.target.value})} placeholder="Ex.: Eletrônicos"/><label>Link de afiliado *</label><input required type="url" value={form.url} onChange={e=>setForm({...form,url:e.target.value})} placeholder="https://..."/><label>URL da imagem do produto (opcional)</label><input type="url" value={form.imageUrl} onChange={e=>setForm({...form,imageUrl:e.target.value})} placeholder="https://.../foto.jpg"/>{httpsImage(form.imageUrl)&&<ProductImage key={form.imageUrl} url={form.imageUrl} name={form.name} size={100}/>}<div className="modal-actions"><button type="button" className="secondary" onClick={()=>setModal(false)}>Cancelar</button><button className="primary" type="submit"><Check size={16}/> Salvar produto</button></div></form></div>}
    {toast&&<div className="toast"><Check size={17}/>{toast}</div>}
  </div>;
}
function httpsImage(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}}
function ProductImage({url,name,size}){const [failed,setFailed]=useState(false);return failed?<span title="Imagem indisponível"><Package size={19}/></span>:<img src={httpsImage(url)} alt={name||'Imagem do produto'} referrerPolicy="no-referrer" onError={()=>setFailed(true)} style={{width:size,height:size,objectFit:'contain',borderRadius:8}}/>}

function ServerHealth(){
 const [data,setData]=useState(null),[error,setError]=useState(false);
 useEffect(()=>{let alive=true,busy=false;async function refresh(){if(busy)return;busy=true;try{const r=await supabase.rpc('saude_automacao');if(r.error||!r.data)throw Error();if(alive){setData(r.data);setError(false)}}catch{if(alive)setError(true)}finally{busy=false}}refresh();const timer=setInterval(refresh,15000);return()=>{alive=false;clearInterval(timer)}},[]);
 return <section className="section-card"><h3>Saúde do servidor em nuvem</h3><p role="status">{error?'Consulta indisponível — estado atual desconhecido.':!data?'Consultando servidor...':data.online?'Servidor operacional':'Servidor sem confirmação recente'}</p>{data&&!error&&<><div className="stats-grid"><Stat icon={Check} label="Execuções bem-sucedidas (24h)" value={data.sucessos_24h} color="green"/><Stat icon={X} label="Falhas (24h)" value={data.falhas_24h} color="orange"/><Stat icon={Megaphone} label="Envios incertos" value={data.envios_incertos} color="orange"/></div><p>Agendador: {data.cron_ativo?'Ativo':'Inativo'} · Último sucesso: {data.ultima_execucao?new Date(data.ultima_execucao).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'Sem registro'} (Brasília)</p>{data.envios_incertos>0&&<p role="alert">Não reenvie publicações sem conciliar o resultado no Facebook.</p>}</>}<small>Atualização a cada 15 segundos. Servidor online não significa envio autorizado.</small></section>;
}

function DashboardMetrics(){
 const [snapshot,setSnapshot]=useState(null),[failed,setFailed]=useState(false);
 useEffect(()=>{let alive=true,busy=false;
 async function refresh(){if(busy)return;busy=true;try{
 const {data:{user},error:authError}=await supabase.auth.getUser();if(authError||!user)throw Error();
 const owner=user.id;
 const dateKey=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
 const today=dateKey(new Date());
 const days=Array.from({length:7},(_,i)=>{const d=new Date(today+'T12:00:00-03:00');d.setUTCDate(d.getUTCDate()-6+i);return dateKey(d)});
 const count=(table,filter)=>filter(supabase.from(table).select('id',{count:'exact',head:true}).eq('usuario_id',owner));
 const posts=q=>q.eq('rede_social','Facebook');
 const results=await Promise.all([
 count('produtos',q=>q),count('produtos',q=>q.eq('ativo',true)),
 ...['publicado','pendente','publicando','erro'].map(status=>count('agendamentos',q=>posts(q).eq('status',status))),
 supabase.rpc('disponibilidade_manual'),
 ...days.map(day=>{const start=new Date(day+'T00:00:00-03:00');const end=new Date(start.getTime()+86400000);return count('agendamentos',q=>posts(q).eq('status','publicado').gte('publicado_em',start.toISOString()).lt('publicado_em',end.toISOString()))})
 ]);
 if(results.some(r=>r.error)||!results[6].data||results.some((r,i)=>i!==6&&r.count==null))throw Error();
 if(alive){setSnapshot({total:results[0].count,active:results[1].count,published:results[2].count,pending:results[3].count,processing:results[4].count,errors:results[5].count,availability:results[6].data,days:days.map((day,i)=>({day,count:results[i+7].count})),updated:new Date()});setFailed(false)}
 }catch{if(alive)setFailed(true)}finally{busy=false}}
 refresh();const timer=setInterval(refresh,15000);return()=>{alive=false;clearInterval(timer)}},[]);
 if(!snapshot)return <section className="section-card" role="status">{failed?'Não foi possível consultar os indicadores. Tentaremos novamente.':'Carregando indicadores reais...'}</section>;
 const s=snapshot,a=s.availability,max=Math.max(1,...s.days.map(d=>d.count));
 return <section className="section-card"><h3>Desempenho das ofertas</h3><p role="status">{failed?'Dados anteriores: atualização indisponível.':'Atualizado às '+s.updated.toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo'})+' (Brasília) · atualização a cada 15 segundos'}</p>
 <div className="stats-grid">
 <Stat icon={Package} label="Produtos cadastrados" value={s.total} color="purple"/>
 <Stat icon={ShoppingBag} label="Produtos ativos" value={s.active} color="green"/>
 <Stat icon={Megaphone} label="Publicações hoje" value={a.total+' / '+a.limite} color="purple"/>
 <Stat icon={Check} label="Publicados (total)" value={s.published} color="green"/>
 <Stat icon={Megaphone} label="Pendentes (total)" value={s.pending} color="orange"/>
 <Stat icon={Megaphone} label="Processando" value={s.processing} color="blue"/>
 <Stat icon={X} label="Erros (total)" value={s.errors} color="orange"/>
 </div>
 <div className="notice"><div><b>Próxima publicação — estimativa</b><p>{a.proxima?new Date(a.proxima).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'Indisponível'} (Brasília)</p><p>Automação: {a.automacao?'Ativa':'Desativada'} · Chave manual: {a.manual?'Habilitada':'Desativada'}</p><small>O horário não garante autorização de envio.</small></div></div>
 <h3>Publicações confirmadas · últimos 7 dias</h3>
 <div style={{display:'grid',gap:10,margin:'16px 0'}}>{s.days.map(d=><div key={d.day} style={{display:'grid',gridTemplateColumns:'52px 1fr 40px',gap:10,alignItems:'center'}}><span>{d.day.slice(8,10)+'/'+d.day.slice(5,7)}</span><div style={{height:16,background:'#ede9fe',borderRadius:6}}><div style={{height:'100%',width:(100*d.count/max)+'%',background:'#6045d9',borderRadius:6}}/></div><b>{d.count}</b></div>)}</div>
 <h3>Integrações e resultados</h3><p>Facebook: integração implementada; disponibilidade de envio sujeita à validação do servidor.</p><p>Instagram, TikTok e WhatsApp: integração pendente.</p><p>Cliques, vendas e comissões: dados ainda não integrados.</p></section>;
}

function Stat({icon:Icon,label,value,color}){return <div className="stat-card"><div className={'stat-icon '+color}><Icon size={20}/></div><div><span>{label}</span><strong>{value}</strong></div></div>}
function Quick({icon:Icon,title,desc,onClick}){return <button className="quick" onClick={onClick}><div className="quick-icon"><Icon size={20}/></div><div><b>{title}</b><span>{desc}</span></div><ExternalLink size={15} className="quick-arrow"/></button>}
function ProductList({items,onAd,onCopy,onRemove}){const [diag,setDiag]=useState(null);useEffect(()=>{let alive=true;async function refresh(){const {data,error}=await supabase.rpc('diagnostico_produtos');if(alive)setDiag(error?null:Object.fromEntries((data||[]).map(x=>[x.produto_id,x])))}refresh();const t=setInterval(refresh,15000);return()=>{alive=false;clearInterval(t)}},[items.length]);if(!items.length)return <div className="empty">Seu catálogo está vazio. Cadastre seu primeiro produto para começar.</div>;return <div className="product-list">{items.map(p=><div className="product-row" key={p.id}><div className={'platform-icon '+(p.platform==='Shopee'?'shopee':'ml')}>{httpsImage(p.imageUrl)?<ProductImage key={p.imageUrl} url={p.imageUrl} name={p.name} size={38}/>:p.platform==='Shopee'?<ShoppingBag size={19}/>:<Store size={19}/>}</div><div className="product-info"><b>{p.name}</b><span>{p.platform} {p.category?'· '+p.category:''} {p.price?'· R$ '+p.price:''}</span><small>{p.url}</small><small role="status">Automação: {diag?.[p.id]?.situacao||'Diagnóstico indisponível ou carregando'}{diag?.[p.id]?.disponivel_em?' · Rodízio até '+new Date(diag[p.id].disponivel_em).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+' (Brasília)':''}</small></div><div className="product-actions"><ManualPublish product={p}/><button title="Copiar link" onClick={()=>onCopy(p.url,'Link copiado!')}><Copy size={16}/></button><button title="Criar anúncio" onClick={()=>onAd(p)}><Megaphone size={16}/></button><button title="Abrir link" onClick={()=>window.open(p.url,'_blank','noopener,noreferrer')}><ExternalLink size={16}/></button><button title="Desativar produto" disabled={p.active===false} className="remove" onClick={()=>onRemove(p.id)}><Trash2 size={16}/></button></div></div>)}</div>}
const publicationMessages={'real bloqueado':'Envio real bloqueado no servidor.','manual desativado':'Habilite a chave manual nas configurações.','produto alterado':'O produto mudou. Atualize o catálogo e confira a prévia novamente.','intervalo ou envio incerto':'Aguarde o intervalo mínimo de três horas desde o último envio ou a resolução de um envio incerto.','fila ocupada':'Existe uma publicação pendente ou em andamento. Aguarde.','limite diario':'Limite diário atingido. Tente no próximo dia.','ocupado':'O motor está ocupado. Aguarde.','operacao ja registrada':'Esta operação já foi registrada. Consulte o histórico.','nao autorizado':'Produto ou configuração não autorizados.','configuracao invalida':'Revise os limites nas configurações.','automacao deve estar desativada':'Desative a automação geral antes do envio manual.','simulacao aprovada':'Validação aprovada. Nenhuma publicação foi enviada.'};
function usePublicationHistory(operation=null){
 const [rows,setRows]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 useEffect(()=>{let active=true,inFlight=false;async function refresh(){if(inFlight)return;inFlight=true;try{let q=supabase.from('agendamentos').select('id,produto_id,rede_social,mensagem,status,criado_em,publicado_em,post_id,tentativas').eq('rede_social','Facebook');if(operation)q=q.eq('id',operation);else q=q.in('status',['publicando','publicado','erro']).order('criado_em',{ascending:false}).limit(100);const {data,error}=await q;if(error)throw error;if(active){setRows(data||[]);setError('')}}catch{if(active)setError('Não foi possível atualizar. Nova consulta em breve.')}finally{inFlight=false;if(active)setLoading(false)}}refresh();const timer=setInterval(refresh,5000);return()=>{active=false;clearInterval(timer)}},[operation]);return {rows,error,loading};
}
function PublicationHistory(){const {rows,error,loading}=usePublicationHistory();return <section className="section-card"><h3>Histórico de publicações</h3><p>Facebook · últimas 100 operações · atualização a cada 5 segundos.</p><p role="status">{error||(loading?'Carregando...':'')}</p>{!loading&&!rows.length&&!error&&<p>Nenhuma publicação registrada.</p>}{rows.map(r=><div className="notice" key={r.id}><div><b>{r.status==='publicado'?'Publicado':r.status==='publicando'?'Em andamento':'Erro no envio'}</b><p style={{whiteSpace:'pre-wrap'}}>{r.mensagem}</p><small>{new Date(r.publicado_em||r.criado_em).toLocaleString('pt-BR')} · Tentativas: {r.tentativas}</small>{r.status==='publicado'&&r.post_id&&/^[0-9]+_[0-9]+$/.test(r.post_id)&&<p><a target="_blank" rel="noopener noreferrer" href={'https://www.facebook.com/'+r.post_id.replace('_','/posts/')}>Ver publicação</a></p>}</div></div>)}</section>}
function PublicationTracking({operation}){const {rows,error,loading}=usePublicationHistory(operation);const r=rows[0];return <p role="status">{error||(r?r.status==='publicado'?'Publicação confirmada!':r.status==='erro'?'Erro no envio. Consulte o histórico.':'Envio em acompanhamento...':loading?'Consultando...':'Aguardando registro. Não reenvie.')}</p>}
function ManualPublish({product}){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[operation,setOperation]=useState(null),[tracking,setTracking]=useState(false),[confirmation,setConfirmation]=useState(''),[real,setReal]=useState(false);
 const lock=React.useRef(false);
 async function submit(){if(lock.current||tracking||(real&&confirmation!=='PUBLICAR'))return;lock.current=true;setBusy(true);setMessage('Validando solicitação...');
 const id=operation||crypto.randomUUID();setOperation(id);
 try{const {data,error}=await supabase.functions.invoke('publicar-manual',{body:{produto:product.id,operacao:id,confirmado:true,modo:real?'real':'simulacao',confirmacao:confirmation,nome:product.name,link:product.url,imagem:product.imageUrl}});if(error)throw error;
 setMessage(publicationMessages[data.resultado]||(data.resultado==='enfileirado'?'Envio solicitado. Aguardando confirmação.':'Resposta não reconhecida. Consulte o histórico.'));
 if(!data.simulacao&&['enfileirado','operacao ja registrada'].includes(data.resultado))setTracking(true);
 }catch{setMessage('Não foi possível confirmar a solicitação. Consulte o histórico antes de tentar novamente.');setTracking(true)}finally{lock.current=false;setBusy(false)}}
 return <><button type="button" style={{width:'auto',minWidth:120,padding:'8px 12px',background:'#6045d9',color:'white',borderRadius:8,fontWeight:600,opacity:(!httpsImage(product.imageUrl)||busy)?0.6:1}} title={!httpsImage(product.imageUrl)?'Cadastre uma imagem HTTPS':'Publicar agora'} disabled={!httpsImage(product.imageUrl)||busy} onClick={()=>{setOpen(true)}}><Megaphone size={15}/> Publicar agora</button>{open&&<div className="modal-backdrop"><section className="modal" role="dialog" aria-modal="true" aria-label="Confirmar publicação"><h3>Publicar no Facebook</h3><p>{product.name}</p><ProductImage url={product.imageUrl} name={product.name} size={120}/><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{'Publicidade | '+product.name+'\n\nConfira a oferta:\n'+product.url}</p><label><input type="checkbox" checked={real} disabled={busy||tracking} onChange={e=>{setReal(e.target.checked);setConfirmation('')}}/> Solicitar envio real (sujeito à liberação do servidor)</label>{real&&<label>Digite PUBLICAR para confirmar<input value={confirmation} disabled={busy||tracking} onChange={e=>setConfirmation(e.target.value)}/></label>}<p>{real?'O envio, quando liberado, será público no Facebook.':'Simulação: nenhum envio real será realizado.'}</p><p role="status" aria-live="polite">{message}</p>{tracking&&operation&&<PublicationTracking operation={operation}/>}<div className="modal-actions"><button className="secondary" disabled={busy} onClick={()=>setOpen(false)}>Fechar</button><button className="primary" disabled={busy||tracking||(real&&confirmation!=='PUBLICAR')} onClick={submit}>{busy?'Validando...':real?'Confirmar publicação real':'Confirmar simulação'}</button></div></section></div>}</>;
}
createRoot(document.getElementById('root')).render(<AuthGate><App/></AuthGate>);
