import { useEffect, useRef, useState, lazy, Suspense, type FormEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, MotionConfig, useReducedMotion, useScroll, useTransform, useMotionValueEvent, useInView, animate } from 'framer-motion';
import { defaults, detailPath, directions, googleVerification, httpsUrl, loadContent, loadMedia, mapQuery, publicSite, siteOrigin, whatsApp, type Content, type Site } from './content';
import { consent, measurementsEnabled, setConsent, track } from './metrics';
import './styles.css';

declare const __ELEVATE_PORTRAITS__: boolean;
const portraitSet = __ELEVATE_PORTRAITS__ ? '/images/retratos/' : '';
const Admin = lazy(() => import('./admin'));
const reasons = [
  ['Quero conhecer os procedimentos', 'Olá! Conheci a Clínica Elevate Beauty pelo site e gostaria de conhecer os procedimentos disponíveis.'],
  ['Quero agendar uma avaliação', 'Olá! Conheci a Clínica Elevate Beauty pelo site e gostaria de agendar uma avaliação.'],
  ['Quero tirar dúvidas', 'Olá! Conheci a Clínica Elevate Beauty pelo site e gostaria de tirar uma dúvida com a equipe.'],
  ['Quero conhecer a clínica', 'Olá! Conheci a Clínica Elevate Beauty pelo site e gostaria de saber como visitar a clínica.'],
];
const words = ['ESSÊNCIA.','EQUILÍBRIO.','BELEZA.','CONFIANÇA.','A sua melhor versão começa com o cuidado certo.'];
type Media = Record<string, string>;
const asset = (entry: Content | undefined, media: Media) => entry?.image_path ? media[entry.image_path] : '';
const paragraphs = (text: string) => text.split(/\n\s*\n/).filter(Boolean).map((line,i) => <p key={i}>{line}</p>);
function Brand({site}: {site:Site}) {
  const logo=httpsUrl(site.logo);
  return <a className="brand" href="/#inicio" aria-label="Elevate Beauty, início">{logo?<img src={logo} alt="" width="132" height="48"/>:<>Elevate<span>BEAUTY</span></>}</a>;
}
function Booking({site, children = 'Agendar avaliação', variant = '', message}: {site: Site; children?: ReactNode; variant?:string; message?:string}) {
  return <a className={'button booking '+variant} href={whatsApp(site,message)} target="_blank" rel="noopener noreferrer" onClick={() => {track('booking');track('whatsapp');}}
    onPointerMove={event => {
      if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const rect = event.currentTarget.getBoundingClientRect();
      event.currentTarget.style.setProperty('--mx', ((event.clientX - rect.x - rect.width / 2) * .04) + 'px');
      event.currentTarget.style.setProperty('--my', ((event.clientY - rect.y - rect.height / 2) * .1) + 'px');
    }}
    onPointerLeave={event=>{event.currentTarget.style.removeProperty('--mx');event.currentTarget.style.removeProperty('--my');}}>{children}</a>;
}
function Kicker({children}:{children:ReactNode}) {return <p className="kicker">{children}</p>;}
function Reveal({children,className}: {children: ReactNode;className?:string}) {
  const reduced = useReducedMotion();
  return <motion.div className={className} initial={false} whileInView={reduced?undefined:{opacity:[.8,1],y:[15,0]}} viewport={{once:true,amount:.2}} transition={{duration:.6}}>{children}</motion.div>;
}
function Header({site,links,dark}: {site: Site;links:string[][];dark:boolean}) {
  const [scrolled,setScrolled] = useState(false);
  const [menu,setMenu] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const menuBox = useRef<HTMLElement>(null);
  useEffect(()=>{
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll',onScroll,{passive:true});
    return () => window.removeEventListener('scroll',onScroll);
  },[]);
  useEffect(()=>{
    if (!menu) return;
    const old = document.body.style.overflow;
    document.body.style.overflow='hidden';
    menuBox.current?.querySelector('a')?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {setMenu(false);menuBtn.current?.focus();}
      if (event.key !== 'Tab' || !menuBox.current) return;
      const links = [...menuBox.current.querySelectorAll('a')];
      if (event.shiftKey && document.activeElement === links[0]) {
        event.preventDefault();menuBtn.current?.focus();
      } else if (!event.shiftKey && document.activeElement === links.at(-1)) {
        event.preventDefault();menuBtn.current?.focus();
      } else if (document.activeElement === menuBtn.current) {
        event.preventDefault();(event.shiftKey ? links.at(-1) : links[0])?.focus();
      }
    }
    window.addEventListener('keydown',onKey);
    return () => {document.body.style.overflow=old;window.removeEventListener('keydown',onKey);};
  },[menu]);
  useEffect(()=>{
    const desktop = matchMedia('(min-width: 921px)');
    const close = () => {if (desktop.matches) setMenu(false);};
    desktop.addEventListener('change',close);
    return () => desktop.removeEventListener('change',close);
  },[]);
  return <header className={dark||scrolled||menu?'site-header solid':'site-header'}><div className="shell header-row">
    <Brand site={site}/>
    <nav aria-label="Principal" className="desktop-nav">{links.map(([label,href])=><a key={href} href={href}>{label}</a>)}</nav>
    <div className="header-book"><Booking site={site} variant="outline"/></div>
    <button ref={menuBtn} className="menu-toggle" type="button" aria-expanded={menu} aria-controls="menu-mobile" onClick={()=>setMenu(!menu)}>{menu?'Fechar':'Menu'}<span aria-hidden="true"/></button>
  </div><nav id="menu-mobile" ref={menuBox} className={'mobile-nav '+(menu?'open':'')} aria-label="Menu móvel" hidden={!menu}>
     {links.map(([label,href])=><a key={href} href={href} onClick={()=>setMenu(false)}>{label}</a>)}<Booking site={site}/>
  </nav></header>;
}
function Hero({site,img,approved,portrait,procedures}: {site:Site;img:string;approved:boolean;portrait:boolean;procedures:boolean}) {
  const ref = useRef<HTMLElement>(null);
  const {scrollYProgress}=useScroll({target:ref,offset:['start start','end start']});
  const y=useTransform(scrollYProgress,[0,1],['0%','14%']);
  const reduced=useReducedMotion();
  const title=site.title.match(/^(.+?\.)\s+(.+)$/);
  const parts=title?[title[1],title[2]]:[site.title];
  return <section className={portrait?'hero hero-portrait':'hero'} id="inicio" ref={ref}>
    <motion.div className="hero-image" style={{y:reduced?0:y}} initial={reduced?false:{clipPath:'inset(0 0 7% 0)'}} animate={{clipPath:'inset(0 0 0% 0)'}} transition={{duration:1.1}}>
      <picture>{!approved&&<source media="(max-width:620px)" srcSet="/images/elevate-hero-mobile.webp"/>}<img src={img} alt="" fetchPriority="high"/></picture>
    </motion.div>
    <div className="hero-shade"/>
    <div className="shell hero-inner">
      <Kicker>ELEVATE BEAUTY <span>·</span> JUAZEIRO DO NORTE</Kicker>
      <h1 aria-label={site.title}>{parts.map((part,line)=><span className="hero-line" aria-hidden="true" key={part}>{part.split(' ').map((word,index)=><motion.span key={index} initial={reduced?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:.10+line*.15+index*.05,duration:.55}}>{word}{' '}</motion.span>)}</span>)}</h1>
      <motion.p className="hero-lead" initial={reduced?false:{opacity:0}} animate={{opacity:1}} transition={{delay:.28,duration:.6}}>{site.lead}</motion.p>
      <div className="actions"><Booking site={site}>Agendar minha avaliação</Booking><a className="button outline" href={procedures?'#procedimentos':'#atendimento'}>{procedures?'Conhecer nossos procedimentos':'Conhecer o atendimento'}</a></div>
    </div>
    <div className="shell hero-bottom"><a href="#clinica"><span aria-hidden="true"/>Explore a clínica</a>{!approved&&<small>Imagem editorial ilustrativa</small>}</div>
  </section>;
}
const impactTotal = 5000;
const impactFormatter = new Intl.NumberFormat('pt-BR');

function ImpactCounter() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, {once:true, amount:.55});
  const reduced = useReducedMotion();
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!inView || reduced) return;
    const animation = animate(0, impactTotal, {
      duration:1.65,
      ease:'easeOut',
      onUpdate:value => setCount(Math.round(value)),
    });
    return () => animation.stop();
  }, [inView,reduced]);

  return <div ref={ref} className="mt-8 mb-6 border-t border-coffee/20 pt-5">
    <span className="visually-hidden">Mais de 5.000 vidas transformadas através da saúde estética.</span>
    <div aria-hidden="true">
      <strong className="block font-[family-name:var(--serif)] text-6xl leading-none font-medium tracking-tight text-[#73532f] tabular-nums">+{impactFormatter.format(reduced ? impactTotal : count)}</strong>
      <span className="mt-2 block text-sm font-semibold text-coffee">vidas transformadas através da saúde estética</span>
    </div>
  </div>;
}

function Studio({site}: {site:Site}) {
  return <section id="clinica" className="section studio"><div className="shell editorial">
    <Reveal className="studio-copy"><Kicker>A CLÍNICA</Kicker><h2>{site.aboutTitle}</h2><p>{site.about}</p><ImpactCounter/><a className="text-link" href="#atendimento">Como falar com a equipe</a></Reveal>
    <figure className={portraitSet?'studio-figure studio-portrait':'studio-figure'}>
    {portraitSet?<img src={portraitSet+'clinica.webp'} width="900" height="1201" loading="lazy" alt="Duas pessoas lado a lado em retrato de estúdio"/>:
    <><img src="/images/elevate-seda.webp" width="850" height="1275" loading="lazy" alt="Tecido claro sobre uma superfície de pedra, em composição editorial"/><figcaption>Imagem editorial ilustrativa</figcaption></>}
  </figure>
  </div></section>;
}
function Portraits(){
  if(!portraitSet) return null;
  return <section className="section portraits" aria-labelledby="portraits-title"><div className="shell">
    <Reveal><Kicker>ELEVATE BEAUTY</Kicker><h2 id="portraits-title">Retratos da Elevate.</h2></Reveal>
    <div className="portraits-grid">
      <img src={portraitSet+'dupla.webp'} width="900" height="1105" loading="lazy" alt="Retrato em dupla com fundo em tom de café"/>
      <img src={portraitSet+'individual.webp'} width="900" height="1194" loading="lazy" alt="Retrato individual sorrindo, com roupa preta e fundo em tom de café"/>
    </div>
  </div></section>;
}
function Immersive(){
  const ref=useRef<HTMLElement>(null);
  const {scrollYProgress}=useScroll({target:ref,offset:['start start','end end']});
  const reduced=useReducedMotion();
  const brightness=useTransform(scrollYProgress,[0,.52,1],[.49,.84,.42]);
  const scale=useTransform(scrollYProgress,[0,1],[1,1.19]);
  const filter=useTransform(brightness,b=>'brightness('+b+')');
  const [word,setWord]=useState(0);
  useMotionValueEvent(scrollYProgress,'change',p => setWord(Math.min(words.length-1,Math.max(0,Math.floor(p*words.length)))));
  return <section ref={ref} className="immersive" aria-label={words.join(' ')}><div className="immersive-frame">
    <motion.div className="immersive-image" style={reduced?undefined:{scale,filter}}/>
    <div className="immersive-text">{reduced?words.map(x=><span key={x} aria-hidden="true">{x}</span>):<motion.span key={word} aria-hidden="true" initial={{opacity:.55,y:8}} animate={{opacity:1,y:0}} transition={{duration:.27}}>{words[word]}</motion.span>}</div>
  </div></section>;
}
function ContentCards({items,media,kind}: {items:Content[];media:Media;kind:'procedure'|'article'}) {
  const [category,setCategory]=useState('');
  const categories=[...new Set(items.map(x=>x.category).filter(Boolean))];
  if (!items.length) return null;
  return <section id={kind==='procedure'?'procedimentos':'artigos'} className="section"><div className="shell"><Reveal><Kicker>{kind==='procedure'?'PROCEDIMENTOS':'ARTIGOS'}</Kicker><h2>{kind==='procedure'?'Sua beleza merece um cuidado único.':'Leituras sobre cuidado e estética.'}</h2></Reveal>
    {!!categories.length&&<label className="category-filter">Categoria<select value={category} onChange={event=>setCategory(event.target.value)}><option value="">Todas</option>{categories.map(cat=><option key={cat}>{cat}</option>)}</select></label>}
    <div className="content-cards">{items.filter(x=>!category||x.category===category).map(item=><article key={item.id}>
      {asset(item,media)&&<a href={detailPath(item)} tabIndex={-1} aria-hidden="true"><img src={asset(item,media)} alt="" loading="lazy"/></a>}
      {item.category&&<Kicker>{item.category}</Kicker>}
      <h3><a href={detailPath(item)}>{item.title}</a></h3><p>{item.summary}</p><a className="text-link" href={detailPath(item)}>{kind==='procedure'?'Conhecer procedimento':'Ler artigo'} <span className="visually-hidden">{item.title}</span></a>
    </article>)}</div>
  </div></section>;
}
function Gallery({items,media}: {items:Content[];media:Media}){
  const track=useRef<HTMLDivElement>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const [selected,setSelected]=useState<Content>();
  const available=items.filter(x=>asset(x,media));
  if (!available.length) return null;
  function shift(dir: number) {if(track.current) track.current.scrollBy({left:dir*track.current.clientWidth*.72});}
  function open(item:Content) {setSelected(item);dialog.current?.showModal();}
  return <section className="section gallery"><div className="shell"><Kicker>ESTRUTURA DA CLÍNICA</Kicker><h2>Cada detalhe pensado para você.</h2>
    {available.length>1&&<div className="gallery-controls"><button className="button line" type="button" onClick={()=>shift(-1)}>Anterior</button><button className="button line" type="button" onClick={()=>shift(1)}>Próxima</button></div>}
    <div className="gallery-track" ref={track}>{available.map(item=><button key={item.id} type="button" onClick={()=>open(item)} aria-label={'Ampliar '+item.title}><img src={asset(item,media)} alt={item.image_alt} loading="lazy"/><span>{item.title}</span></button>)}</div>
    <dialog ref={dialog} className="lightbox" aria-label={selected?.title || 'Foto da clínica'}><button type="button" className="button line" onClick={()=>dialog.current?.close()}>Fechar</button>{selected&&<img src={asset(selected,media)} alt={selected.image_alt}/>}</dialog>
  </div></section>;
}
function InstagramPost({url,title}: {url:string;title:string}){
  const [open,setOpen]=useState(false);
  const safe=httpsUrl(url);
  if(!safe) return null;
  const parsed=new URL(safe);
  const match=/^\/(?:[A-Za-z0-9_.]+\/)?(?:p|reel)\/([A-Za-z0-9_-]+)\/?$/.exec(parsed.pathname);
  const embed=parsed.hostname==='www.instagram.com'&&match?'https://www.instagram.com/p/'+match[1]+'/embed/':'';
  return <div className="mt-4">
    {embed&&(open?<iframe src={embed} title={title+' no Instagram'} className="block w-full h-[32rem] border border-coffee/20 bg-white" loading="lazy" referrerPolicy="no-referrer"/>:
    <button className="button line" type="button" onClick={()=>setOpen(true)}>Mostrar fotos do Instagram</button>)}
    <p className="mt-3"><a className="text-link" href={safe} target="_blank" rel="noopener noreferrer" onClick={()=>track('instagram')}>Ver publicação original</a></p>
  </div>;
}
function Profile({site,profile,media}: {site:Site;profile?:Content;media:Media}) {
  if (!profile) return null;
  const professional=httpsUrl(site.professionalInstagram);
  return <section id="dario-ravelli" className="section"><div className="shell editorial"><Reveal>
    <Kicker>{profile.title}</Kicker><h2>Conheça quem está por trás da Elevate Beauty.</h2>
    <div className="rich">{paragraphs(profile.body)}</div>
    {professional&&<a className="text-link" href={professional} target="_blank" rel="noopener noreferrer" onClick={()=>track('instagram')}>Acompanhar Dario Ravelli no Instagram</a>}
  </Reveal><div>{asset(profile,media)&&<img src={asset(profile,media)} alt={profile.image_alt} loading="lazy"/>}{profile.external_url&&<InstagramPost url={profile.external_url} title={'Apresentação de '+profile.title}/>}</div></div></section>;
}
function InstagramLink({site}: {site:Site}) {
  const link=httpsUrl(site.instagram);
  return link?<a className="text-link" href={link} target="_blank" rel="noopener noreferrer" onClick={()=>track('instagram')}>Acompanhar {site.instagramLabel}</a>:null;
}
function Social({site,posts,reviews,media}: {site:Site;posts:Content[];reviews:Content[];media:Media}){
  return <>{(!!reviews.length||!!httpsUrl(site.googleReviews))&&<section id="experiencias" className="section"><div className="shell"><Kicker>EXPERIÊNCIAS</Kicker><h2>Relatos autorizados.</h2>{!!reviews.length&&<div className="content-cards">{reviews.map(x=><figure key={x.id}>{asset(x,media)&&<img src={asset(x,media)} alt={x.image_alt} loading="lazy"/>}<blockquote>{x.body}</blockquote><figcaption>{x.title}</figcaption></figure>)}</div>}{httpsUrl(site.googleReviews)&&<a className="text-link" href={httpsUrl(site.googleReviews)} target="_blank" rel="noopener noreferrer">Ver avaliações no Google</a>}</div></section>}
  {httpsUrl(site.instagram)&&<section className="section social"><div className="shell"><Kicker>INSTAGRAM</Kicker><h2>O universo Elevate Beauty.</h2><InstagramLink site={site}/>{!!posts.length&&<div className="content-cards">{posts.map(x=><article key={x.id}>{asset(x,media)&&<img src={asset(x,media)} alt={x.image_alt} loading="lazy"/>}<h3>{x.title}</h3><p>{x.summary}</p>{x.external_url&&<InstagramPost url={x.external_url} title={x.title}/>}</article>)}</div>}</div></section>}</>;
}
function ContactForm({site}: {site:Site}){
  const [choice,setChoice]=useState(-1);
  function send(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if (choice<0) return;
    const values=new FormData(event.currentTarget);
    const name=String(values.get('name')||'').trim();
    track('whatsapp');
    if(choice===1) track('booking');
    window.location.assign(whatsApp(site,reasons[choice][1]+(name?'\n\nMeu nome é '+name+'.':'')));
  }
  return <section id="atendimento" className="section journey"><div className="shell editorial">
    <Reveal><Kicker>ATENDIMENTO</Kicker><h2>Vamos conversar sobre o seu cuidado?</h2><p>Escolha o motivo do contato. Você poderá revisar a mensagem no WhatsApp antes de enviar.</p></Reveal>
    <form className="contact-form" onSubmit={send}><fieldset><legend>Como podemos ajudar?</legend>
    {reasons.map(([label],index)=><label key={label} className={choice===index?'selected':''}><input type="radio" name="reason" value={index} checked={choice===index} onChange={()=>setChoice(index)} required/>{label}</label>)}</fieldset>
    <motion.div key={choice>=0?'chosen':'start'} initial={{opacity:.7,y:4}} animate={{opacity:1,y:0}}>
      {choice>=0&&<label className="name-input">Seu nome <span>(opcional)</span><input name="name" autoComplete="given-name" maxLength={80}/></label>}
      <button type="submit" className="button">Continuar no WhatsApp</button>
    </motion.div></form>
  </div></section>;
}
function Contact({site,faqs}: {site:Site;faqs:Content[]}) {
  const [map,setMap]=useState(false);
  const stockFaqs=[
    ['Como posso agendar uma avaliação?','Use o botão de agendamento e envie a mensagem pelo WhatsApp. A equipe informa a disponibilidade.'],
    ['Onde fica a Elevate Beauty?', 'A clínica fica em '+site.city+(site.address?' — '+site.address+(site.address2?', '+site.address2:''):'')+'.'],
    ['Como conhecer os procedimentos disponíveis?','Converse com a equipe pelo WhatsApp para consultar os procedimentos e receber informações sobre a avaliação.'],
    ['Como entrar em contato com a equipe?', 'O WhatsApp comercial é '+site.phone+'.'],
    ['É necessário realizar uma avaliação antes do procedimento?','A equipe orienta sobre a avaliação individual e os próximos passos de acordo com o atendimento.'],
  ];
  return <><section className="section faq"><div className="shell editorial"><Reveal><Kicker>PERGUNTAS FREQUENTES</Kicker><h2>Antes da sua visita.</h2></Reveal><div>{(faqs.length?faqs.map(x=>[x.title,x.body]):stockFaqs).map(([q,a])=><details key={q}><summary>{q}<span aria-hidden="true"/></summary>{paragraphs(a)}</details>)}</div></div></section>
  <section id="contato" className="section contact"><div className="shell editorial"><Reveal><Kicker>LOCALIZAÇÃO E CONTATO</Kicker><h2>Elevate Beauty em Juazeiro do Norte.</h2><address>{site.address&&<>{site.address}<br/></>}{site.address2&&<>{site.address2}<br/></>}{site.city}{site.zip&&<><br/>{site.zip}</>}</address>
    {site.hours&&<p>{site.hours}</p>}<div className="contact-links"><a className="text-link" href={whatsApp(site)} target="_blank" rel="noopener noreferrer" onClick={()=>track('whatsapp')}>WhatsApp {site.phone}</a>{site.email&&<a className="text-link" href={'mailto:'+site.email}>Enviar e-mail</a>}<InstagramLink site={site}/></div>
    <div className="actions">{(site.address||site.mapPlace)&&<a className="button line" target="_blank" rel="noopener noreferrer" href={directions(site)} onClick={()=>track('directions')}>Como chegar</a>}{!site.address&&!site.mapPlace&&<a className="button line" target="_blank" rel="noopener noreferrer" href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(site.city)} onClick={()=>track('directions')}>Ver cidade no mapa</a>}<Booking site={site}/></div></Reveal>
    <div className="map">{map?<iframe title={site.address?'Localização da Clínica Elevate Beauty':'Mapa de Juazeiro do Norte'} src={'https://maps.google.com/maps?output=embed&q='+encodeURIComponent(mapQuery(site))} loading="lazy" referrerPolicy="no-referrer"/>:<div className="map-panel"><strong>{site.city}</strong><button type="button" className="button line" onClick={()=>setMap(true)}>Carregar mapa</button><small>O mapa será carregado pelo Google Maps.</small></div>}</div>
  </div></section></>;
}
function Footer({site,links,settings}: {site:Site;links:string[][];settings:()=>void}) {
  return <footer><div className="shell footer-grid"><div><Brand site={site}/><p>{site.legal}<br/>{site.cnpj}</p></div><nav aria-label="Rodapé">{links.map(([label,href])=><a key={href} href={href}>{label}</a>)}</nav><div><address>{site.address&&<>{site.address}<br/></>}{site.address2&&<>{site.address2}<br/></>}{site.city}</address><a href={whatsApp(site)} target="_blank" rel="noopener noreferrer" onClick={()=>track('whatsapp')}>{site.phone}</a>{site.email&&<a href={'mailto:'+site.email}>{site.email}</a>}</div><div><a href="/privacidade">Política de privacidade</a><button type="button" onClick={settings}>Preferências de privacidade</button>{site.credit&&<p>{site.credit}</p>}</div></div></footer>;
}
function Privacy({site}:{site:Site}){
  return <article className="shell textual"><Kicker>ELEVATE BEAUTY</Kicker><h1>Política de privacidade</h1><h2>Contato pelo WhatsApp</h2><p>Ao usar o formulário, o nome opcional e o motivo escolhido compõem uma mensagem no seu navegador. Ao continuar, o rascunho é aberto no WhatsApp. A clínica recebe a mensagem quando você confirma o envio no aplicativo. Evite incluir documentos, fotos ou informações de saúde no primeiro contato.</p>
  <h2>Dados técnicos e serviços externos</h2><p>A hospedagem trata dados técnicos para entregar o site. Links externos abrem serviços com suas próprias políticas. O mapa do Google e os conteúdos incorporados do Instagram carregam somente quando você escolhe abri-los. Ferramentas de mensuração, quando habilitadas, dependem da sua autorização nas preferências de privacidade.</p>
  <h2>Seus direitos</h2><p>Para solicitar informações sobre o tratamento de dados, exercer direitos previstos na LGPD ou falar com {site.legal}, <a className="text-link" href={site.email?'mailto:'+site.email:whatsApp(site,'Olá! Gostaria de falar sobre privacidade e proteção de dados.')}>use o canal de contato da clínica</a>.</p></article>;
}
function Detail({entry,site,media}: {entry:Content;site:Site;media:Media}){
  const [shareStatus,setShareStatus]=useState('');
  useEffect(()=>{if(entry.kind==='procedure') track('procedure_view');},[entry.id,entry.kind]);
  async function share() {
    try {
      if (navigator.share) {await navigator.share({title:entry.title,url:window.location.href});return;}
      await navigator.clipboard.writeText(window.location.href);
      setShareStatus('Link copiado.');
    } catch(error) {if (!(error instanceof DOMException && error.name==='AbortError')) setShareStatus('Você pode copiar o endereço na barra do navegador.');}
  }
  return <article className="shell textual"><a className="text-link" href={entry.kind==='article'?'/#artigos':'/#procedimentos'}>Voltar à lista</a><Kicker>{entry.category|| (entry.kind==='article'?'ARTIGO':'PROCEDIMENTO')}</Kicker><h1>{entry.title}</h1><p className="detail-lead">{entry.summary}</p>
  {asset(entry,media)&&<img src={asset(entry,media)} alt={entry.image_alt}/>}<div className="rich">{paragraphs(entry.body)}</div>
  {Object.entries({objectives:'Objetivos',evaluation:'Avaliação individual',method:'Como funciona',care:'Cuidados e orientações',faq:'Perguntas frequentes'}).map(([key,label])=>entry.details[key]&&<section key={key}><h2>{label}</h2>{paragraphs(entry.details[key])}</section>)}
  <div className="actions"><Booking site={site} message={entry.kind==='procedure'?'Olá! Gostaria de receber informações e agendar uma avaliação sobre '+entry.title+'.':undefined}/>{entry.kind==='article'&&<button type="button" className="button line" onClick={share}>Compartilhar artigo</button>}</div><p role="status">{shareStatus}</p></article>;
}
function App(){
  const path=window.location.pathname.replace(/\/$/,'')||'/';
  const home=path==='/';
  const [entries,setEntries]=useState<Content[]>([]);
  const [media,setMedia]=useState<Media>({});
  const [loaded,setLoaded]=useState(false);
  const [failed,setFailed]=useState(false);
  const [privacy,setPrivacy]=useState(()=>home&&measurementsEnabled&&!consent());
  const [accepted,setAccepted]=useState(()=>consent()==='yes');
  const {scrollYProgress}=useScroll();
  useEffect(()=>{
    if(path==='/admin') return;
    let active=true;
    loadContent().then(async records=>{
      if(!active) return;
      setEntries(records);
      setLoaded(true);
      const urls=await loadMedia(records);
      if(active) setMedia(urls);
    }).catch(()=>{if(active){setFailed(true);setLoaded(true);}});
    return ()=>{active=false;};
  },[path]);
  const settings=entries.find(x=>x.kind==='settings');
  const site=publicSite(settings);
  const profile=entries.find(x=>x.kind==='profile');
  const procedures=entries.filter(x=>x.kind==='procedure');
  const articles=entries.filter(x=>x.kind==='article');
  const reviews=entries.filter(x=>x.kind==='review');
  const item=entries.find(x=>(x.kind==='procedure'||x.kind==='article')&&detailPath(x)===path);
  const links=[['Início','/#inicio'],['A clínica','/#clinica'],...(procedures.length?[['Procedimentos','/#procedimentos']]:[]),...(profile?[['Dario Ravelli','/#dario-ravelli']]:[]),...((reviews.length||httpsUrl(site.googleReviews))?[['Experiências','/#experiencias']]:[]),...(articles.length?[['Artigos','/#artigos']]:[]),['Contato','/#contato']];
  useEffect(()=>{
    if (!window.location.hash || !home) return;
    requestAnimationFrame(()=>document.getElementById(window.location.hash.slice(1))?.scrollIntoView());
  },[home,loaded]);
  useEffect(()=>{
    if(path==='/admin') return;
    const title=item?.seo_title|| (item?item.title+' | Elevate Beauty':settings?.seo_title||site.name+' | Estética em Juazeiro do Norte');
    document.title=path==='/privacidade'?'Política de privacidade | Elevate Beauty':title;
    const description = item?.seo_description || item?.summary || settings?.seo_description || 'Conheça a Clínica Elevate Beauty, em Juazeiro do Norte, Ceará, e converse com a equipe sobre avaliação e atendimento estético no Cariri.';
    function meta(attribute:string,name:string,value:string){
      let tag=document.querySelector<HTMLMetaElement>('meta['+attribute+'="'+name+'"]');
      if(!tag){tag=document.createElement('meta');tag.setAttribute(attribute,name);document.head.append(tag);}
      tag.content=value;
    }
    meta('name','description',description);
    meta('property','og:title',document.title);
    meta('property','og:description',description);
    if (googleVerification&&home) meta('name','google-site-verification',googleVerification);
    if (siteOrigin&&(home||item||path==='/privacidade')){
      const canonical=document.querySelector<HTMLLinkElement>('link[rel="canonical"]')||document.createElement('link');
      canonical.rel='canonical';canonical.href=siteOrigin+path;document.head.append(canonical);
      meta('name','robots','index,follow');meta('property','og:url',canonical.href);
      meta('property','og:image',asset(item||settings,media)||siteOrigin+'/images/elevate-hero.webp');
    }
  },[path,home,item,site.name,settings,media]);
  if(path==='/admin') return <Suspense fallback={<main className="shell textual" role="status">Carregando painel…</main>}><Admin/></Suspense>;
  return <MotionConfig reducedMotion="user"><a className="skip" href="#principal">Pular para o conteúdo</a><motion.div className="progress" aria-hidden="true" style={{scaleX:scrollYProgress}}/><Header site={site} links={links} dark={!home}/>
    <main id="principal" tabIndex={-1}>{home?<>
      <Hero site={site} img={asset(settings,media)||(portraitSet?portraitSet+'abertura.webp':'/images/elevate-hero.webp')} approved={!!(asset(settings,media)||portraitSet)} portrait={!!portraitSet&&!asset(settings,media)} procedures={!!procedures.length}/>
      <Studio site={site}/><Portraits/><ContentCards items={procedures} media={media} kind="procedure"/><Immersive/>
      <Profile site={site} profile={profile} media={media}/><Gallery items={entries.filter(x=>x.kind==='gallery')} media={media}/>
      <Social site={site} posts={entries.filter(x=>x.kind==='instagram')} reviews={reviews} media={media}/>
      <ContentCards items={articles} media={media} kind="article"/><ContactForm site={site}/><Contact site={site} faqs={entries.filter(x=>x.kind==='faq')}/>
      <section className="closing"><div className="shell"><Kicker>ELEVATE BEAUTY</Kicker><h2>Permita-se viver uma nova experiência de cuidado.</h2><p>Conheça a Elevate Beauty e descubra uma experiência que valoriza sua beleza e respeita sua individualidade.</p><Booking site={site}>Agendar minha avaliação</Booking></div></section>
      </>:path==='/privacidade'?<Privacy site={site}/>:item?<Detail entry={item} site={site} media={media}/>:!loaded?<div className="shell textual" role="status">Carregando conteúdo…</div>:<div className="shell textual"><Kicker>ELEVATE BEAUTY</Kicker><h1>{failed?'Conteúdo indisponível no momento.':'Esta página não foi encontrada.'}</h1><a className="button line" href="/">Voltar ao início</a></div>}</main>
    <Footer site={site} links={links} settings={()=>setPrivacy(true)}/>
    <a className="whatsapp-float" href={whatsApp(site)} target="_blank" rel="noopener noreferrer" onClick={()=>track('whatsapp')}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 20l1.5-4a8.5 8.5 0 1 1 3 3L4 20Z"/><path d="M9 8c-2 2 3 7 5 7l2-2-2-1-1 1c-1-.4-2.4-1.9-3-3l1-1-1-2-1 1Z"/></svg><span className="visually-hidden">WhatsApp da clínica</span></a>
    <div className="mobile-book"><Booking site={site}/></div>
    {privacy&&<section className="privacy-banner" aria-label="Preferências de privacidade"><strong>Preferências de privacidade</strong><p>{measurementsEnabled?'Você pode escolher se permite mensuração de uso.':'A mensuração opcional está desabilitada.'} <a href="/privacidade">Política de privacidade</a></p><div className="actions"><button className="button outline" onClick={()=>{setPrivacy(false);setAccepted(false);setConsent(false);}}>{accepted?'Revogar consentimento':'Só o necessário'}</button>{measurementsEnabled&&<button className="button" onClick={()=>{setConsent(true);setAccepted(true);setPrivacy(false);}}>Permitir mensuração</button>}</div></section>}
  </MotionConfig>;
}
createRoot(document.getElementById('root')!).render(<App/>);
