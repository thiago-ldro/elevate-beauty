import {origin} from './_data.js';
export default function handler(_req,res){
  res.setHeader('Content-Type','text/plain; charset=utf-8');
  res.end(origin?'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: '+origin+'/sitemap.xml\n':'User-agent: *\nDisallow: /\n');
}
