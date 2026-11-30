import {content,escape,origin} from './_data.js';
export default async function handler(_req,res){
  if(!origin){res.status(404).end();return;}
  try{
    const entries=await content({select:'kind,slug',kind:'in.(article,procedure)'});
    const urls=['/','/privacidade',...entries.map(item=>(item.kind==='article'?'/artigos/':'/procedimentos/')+item.slug)];
    res.setHeader('Content-Type','application/xml; charset=utf-8');
    res.setHeader('Cache-Control','public, max-age=60, s-maxage=120');
    res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(url=>'<url><loc>'+escape(origin+url)+'</loc></url>').join('')+'</urlset>');
  }catch{res.status(503).end('Sitemap temporariamente indisponível.');}
}
