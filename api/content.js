import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {content,escape,imageUrl,origin} from './_data.js';

export default async function handler(req,res){
  const {slug='',kind=''}=req.query;
  if(!['article','procedure'].includes(kind)||typeof slug!=='string'||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)||slug.length>100){
    res.status(404).end();return;
  }
  try{
    const template=await readFile(join(process.cwd(),'server-template','index.html'),'utf8');
    const [item]=await content({select:'title,summary,body,details,seo_title,seo_description,image_path,image_alt',kind:'eq.'+kind,slug:'eq.'+slug,limit:'1'});
    const title=item?(item.seo_title||item.title+' | Elevate Beauty'):'Página não encontrada | Elevate Beauty';
    const description=item?(item.seo_description||item.summary):'Volte para a página inicial da Clínica Elevate Beauty.';
    const path=(kind==='article'?'/artigos/':'/procedimentos/')+slug;
    const url=origin+path;
    const image=item?.image_path ? await imageUrl(item.image_path).catch(()=> '') : '';
    const crawl=item&&origin?'index,follow':'noindex,nofollow';
    const heading=item?item.title:'Esta página não foi encontrada.';
    const body='<article class="shell textual"><a href="/">Voltar ao início</a><h1>'+escape(heading)+'</h1>'
      +(item?'<p>'+escape(item.summary)+'</p>'+String(item.body).split(/\n\s*\n/).map(p=>'<p>'+escape(p)+'</p>').join(''):'')+'</article>';
    const meta='<title>'+escape(title)+'</title><meta name="description" content="'+escape(description)+'">'
      +'<meta property="og:title" content="'+escape(title)+'"><meta property="og:description" content="'+escape(description)+'">'
      +'<meta property="og:image" content="'+escape(image||(origin+'/images/elevate-hero.webp'))+'"><meta name="robots" content="'+crawl+'">'
      +(item&&origin?'<link rel="canonical" href="'+escape(url)+'"><meta property="og:url" content="'+escape(url)+'">':'');
    const html=template.replace(/<title>.*?<\/title>/,'').replace(/<meta (?:name="(?:description|robots)"|property="og:(?:title|description|image|url)") [^>]*>/g,'')
      .replace(/<link rel="canonical" [^>]*>/g,'').replace('</head>',()=>meta+'</head>').replace('<div id="root"></div>',()=>'<div id="root">'+body+'</div>');
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.setHeader('Cache-Control','no-store');
    res.status(item?200:404).end(html);
  }catch{res.status(503).end('Conteúdo temporariamente indisponível.');}
}
