import { useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { defaults, kinds, supabase, type Content, type Kind } from './content';

const mimeTypes: Record<string,string> = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'};
const procedureFields={objectives:'Objetivos',evaluation:'Avaliação individual',method:'Como funciona',care:'Cuidados e orientações',faq:'Perguntas frequentes'};
const settingFields: Record<keyof typeof defaults,string>={
  name:'Nome comercial',logo:'URL HTTPS do logotipo autorizado',legal:'Razão social',cnpj:'CNPJ',address:'Rua e número',address2:'Complemento',city:'Cidade e estado',
  zip:'CEP',phone:'Telefone exibido',whatsapp:'WhatsApp com DDI, apenas números',email:'E-mail público',
  instagram:'URL do Instagram',instagramLabel:'Nome do perfil do Instagram',professionalInstagram:'URL do Instagram de Dario Ravelli',hours:'Horários aprovados',
  title:'Título de abertura',lead:'Apresentação da abertura',aboutTitle:'Título da seção A clínica',about:'Texto institucional',
  mapPlace:'Place ID confirmado do Google Maps',googleReviews:'Link oficial de avaliações no Google',credit:'Crédito aprovado',
};
const metricLabels:Record<string,string>={whatsapp:'WhatsApp',booking:'Agendamentos',procedure_view:'Visualizações de procedimentos',directions:'Rotas',instagram:'Instagram'};
function slugify(s:string){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100).replace(/-$/,'');}
function empty(kind:Kind):Omit<Content,'id'> {
  const settings=kind==='settings';
  return {kind,slug:settings?'site':'',title:settings?'Elevate Beauty':'',summary:'',body:'',category:'',image_path:null,image_alt:'',external_url:'',seo_title:'',seo_description:'',published:false,sort_order:0,details:settings?{...defaults}:{}};
}
type Draft = ReturnType<typeof empty> & {id?:string};

export default function Admin(){
  const client=supabase;
  const [session,setSession]=useState<Session|null>();
  const [authorized,setAuthorized]=useState<boolean>();
  const [items,setItems]=useState<Content[]>([]);
  const [selected,setSelected]=useState<Kind>('settings');
  const [draft,setDraft]=useState<Draft>(empty('settings'));
  const [file,setFile]=useState<File>();
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const [metrics,setMetrics]=useState<Array<{event:string;total:number}>>([]);
  const [mediaUrl,setMediaUrl]=useState('');
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    document.title='Painel administrativo | Elevate Beauty';
    if(!client) return;
    let active=true;
    client.auth.getSession().then(({data})=>{if(active)setSession(data.session);}).catch(()=>{if(active)setSession(null);});
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,current)=>setSession(current));
    return ()=>{active=false;subscription.unsubscribe();};
  },[client]);
  const userId=session?.user.id;
  useEffect(()=>{
    setAuthorized(undefined);
    if(!client||!userId) return;
    let active=true;
    client.from('site_admins').select('user_id').eq('user_id',userId).maybeSingle().then(({data,error})=>{
      if(active){setAuthorized(Boolean(data));if(error)setStatus('Não foi possível verificar o acesso.');}
    });
    return ()=>{active=false;};
  },[client,userId]);
  useEffect(()=>{
    if(!client||!authorized) return;
    let active=true;
    client.from('site_content').select('*').order('kind').order('sort_order').order('title').then(({data,error})=>{
      if(active){if(error)setStatus('Não foi possível carregar os conteúdos.');else setItems((data||[]) as Content[]);}
    });
    if(import.meta.env.VITE_CLICK_METRICS==='true'){
      client.rpc('site_event_totals').then(({data,error})=>{if(active&&!error)setMetrics((data||[]) as typeof metrics);});
    }
    return ()=>{active=false;};
  },[client,authorized,revision]);
  useEffect(()=>{
    setMediaUrl('');
    if(!client||!authorized||!draft.image_path) return;
    let active=true;
    client.storage.from('site-media').createSignedUrl(draft.image_path,900).then(({data})=>{if(active)setMediaUrl(data?.signedUrl||'');});
    return ()=>{active=false;};
  },[client,authorized,draft.image_path]);
  useEffect(()=>{
    if(selected!=='settings') return;
    setDraft(items.find(x=>x.kind==='settings')||empty('settings'));
  },[selected,items]);
  async function login(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!client) return;
    const values=new FormData(event.currentTarget);
    setStatus('');setBusy(true);
    try{
      const {error}=await client.auth.signInWithPassword({email:String(values.get('email')).trim(),password:String(values.get('password'))});
      if(error)setStatus('Não foi possível entrar com essas credenciais.');
    }catch{setStatus('Não foi possível conectar. Tente novamente.');}
    finally{setBusy(false);}
  }
  async function logout(){
    if(!client) return;
    setStatus('');
    await client.auth.signOut({scope:'local'});
    setItems([]);setSelected('settings');setDraft(empty('settings'));setFile(undefined);setMetrics([]);
  }
  function select(kind:Kind, item?:Content){
    setSelected(kind);setDraft(item||empty(kind));setFile(undefined);setStatus('');
  }
  function update<K extends keyof Draft>(key:K,value:Draft[K]){setDraft(previous=>({...previous,[key]:value}));}
  function detail(key:string,value:string){setDraft(previous=>({...previous,details:{...previous.details,[key]:value}}));}
  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!client||!authorized||busy) return;
    const form=event.currentTarget;
    const {id,...entry}=draft;
    const title=entry.title.trim();
    const slug=entry.kind==='settings'?'site':slugify(entry.slug||title);
    if(!title||!slug){setStatus('Preencha o título e um endereço válido para o conteúdo.');return;}
    if(entry.published&&(file||entry.image_path)&&!entry.image_alt.trim()){setStatus('Adicione uma descrição para a imagem antes de publicar.');return;}
    let uploaded:string|undefined;
    setBusy(true);setStatus('');
    try{
      if(file){
        const extension=mimeTypes[file.type];
        if(!extension||file.size>5*1024*1024) throw new Error('Use WebP, JPG, PNG ou AVIF de até 5 MB.');
        uploaded=crypto.randomUUID()+'.'+extension;
        const {error}=await client.storage.from('site-media').upload(uploaded,file,{contentType:file.type,cacheControl:'900'});
        if(error){uploaded=undefined;throw new Error('Não foi possível enviar a imagem.');}
      }
      const record={...entry,title,slug,image_path:uploaded||entry.image_path};
      const query=id?client.from('site_content').update(record).eq('id',id):client.from('site_content').insert(record);
      const {data,error}=await query.select().single();
      if(error) throw new Error(error.code==='23505'?'Esse endereço já está em uso nesta seção.':'Não foi possível salvar o conteúdo.');
      if(id&&draft.image_path&&uploaded) await client.storage.from('site-media').remove([draft.image_path]);
      setDraft(data as Content);setFile(undefined);
      const picker=form.elements.namedItem('image');
      if(picker instanceof HTMLInputElement) picker.value='';
      setRevision(value=>value+1);setStatus('Alterações salvas.');
    }catch(error){
      if(uploaded) await client.storage.from('site-media').remove([uploaded]);
      setStatus(error instanceof Error?error.message:'Não foi possível salvar.');
    }finally{setBusy(false);}
  }
  const links=<a className="text-link" href="/">Voltar ao site</a>;
  if(!client) return <main className="shell textual"><h1>Painel administrativo</h1><p>A conexão ao banco de dados ainda precisa ser configurada.</p>{links}</main>;
  if(session===undefined||(session&&authorized===undefined)) return <main className="shell textual" role="status">Verificando acesso…</main>;
  if(!session) return <main className="shell textual admin-login">{links}<h1>Painel administrativo</h1><form onSubmit={login}><label>E-mail<input type="email" required name="email" autoComplete="username"/></label><label>Senha<input type="password" required name="password" autoComplete="current-password"/></label><button type="submit" className="button" disabled={busy}>{busy?'Entrando…':'Entrar'}</button><p role="status">{status}</p></form></main>;
  if(!authorized) return <main className="shell textual"><h1>Acesso restrito</h1><p role="status">{status||'Essa conta não está autorizada a administrar o site.'}</p><button className="button line" onClick={logout}>Sair</button></main>;
  const list=items.filter(x=>x.kind===selected);
  const setting=selected==='settings';
  return <main className="shell admin"><div className="admin-top"><div>{links}<h1>Painel administrativo</h1></div><button className="button line" onClick={logout}>Sair</button></div>
    {import.meta.env.VITE_CLICK_METRICS==='true'&&<section className="metrics"><h2>Mensuração dos últimos 30 dias</h2><dl>{Object.entries(metricLabels).map(([name,label])=><div key={name}><dt>{label}</dt><dd>{metrics.find(x=>x.event===name)?.total??0}</dd></div>)}</dl></section>}
    <div className="admin-grid"><aside><label>Seção<select value={selected} onChange={event=>select(event.target.value as Kind)}>{Object.entries(kinds).map(([kind,label])=><option key={kind} value={kind}>{label}</option>)}</select></label>
    {!setting&&<><button className="button line" type="button" onClick={()=>select(selected)}>Novo conteúdo</button><ul>{list.map(x=><li key={x.id}><button type="button" aria-pressed={draft.id===x.id} onClick={()=>select(selected,x)}>{x.title}<small>{x.published?'Publicado':'Rascunho'}</small></button></li>)}</ul></>}</aside>
    <form className="admin-editor" onSubmit={save} key={draft.id||selected}><h2>{kinds[selected]}</h2>
    {setting?<div className="admin-fields">{Object.entries(settingFields).map(([key,label])=><label key={key}>{label}{['about','lead','hours'].includes(key)?<textarea rows={3} value={draft.details[key]??defaults[key as keyof typeof defaults]} onChange={event=>detail(key,event.target.value)}/>:<input value={draft.details[key]??defaults[key as keyof typeof defaults]} maxLength={400} pattern={key==='whatsapp'?'[0-9]{12,15}':undefined} onChange={event=>detail(key,event.target.value)}/>}</label>)}</div>:<>
    <label>Título<input required maxLength={150} value={draft.title} onChange={event=>update('title',event.target.value)}/></label>
    <div className="admin-fields"><label>Endereço da página<input value={draft.slug} maxLength={100} placeholder="Gerado a partir do título" onChange={event=>update('slug',event.target.value)}/></label><label>Categoria<input maxLength={100} value={draft.category} onChange={event=>update('category',event.target.value)}/></label></div>
    <label>Resumo<textarea maxLength={400} rows={3} value={draft.summary} onChange={event=>update('summary',event.target.value)}/></label>
    <label>{selected==='faq'?'Resposta':'Texto'}<textarea maxLength={40000} rows={7} value={draft.body} onChange={event=>update('body',event.target.value)}/></label>
    {selected==='procedure'&&Object.entries(procedureFields).map(([key,label])=><label key={key}>{label}<textarea rows={3} value={draft.details[key]||''} onChange={event=>detail(key,event.target.value)}/></label>)}
    {(selected==='instagram'||selected==='profile')&&<label>URL oficial da publicação<input type="url" maxLength={500} value={draft.external_url} onChange={event=>update('external_url',event.target.value)}/></label>}
    <label>Ordem de exibição<input type="number" value={draft.sort_order} min={-99999} max={99999} onChange={event=>update('sort_order',Number(event.target.value))}/></label>
    </>}
    <div className="admin-fields"><label>Título SEO<input maxLength={120} value={draft.seo_title} onChange={event=>update('seo_title',event.target.value)}/></label><label>Descrição SEO<input maxLength={300} value={draft.seo_description} onChange={event=>update('seo_description',event.target.value)}/></label></div>
    <label>{setting?'Imagem ou banner de abertura':'Imagem autorizada'}<input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/avif" onChange={event=>setFile(event.target.files?.[0])}/></label>
    {mediaUrl&&<img className="admin-image" src={mediaUrl} alt={draft.image_alt}/>}
    <label>Descrição da imagem<input maxLength={250} value={draft.image_alt} onChange={event=>update('image_alt',event.target.value)}/></label>
    <label className="checkbox"><input type="checkbox" checked={draft.published} onChange={event=>update('published',event.target.checked)}/> Publicar conteúdo aprovado</label>
    <div className="actions"><button type="submit" className="button" disabled={busy}>{busy?'Salvando…':'Salvar'}</button></div><p role="status">{status}</p></form></div></main>;
}
