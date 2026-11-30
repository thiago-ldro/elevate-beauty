import {mkdir,readFile,writeFile} from 'node:fs/promises';
const origin=(process.env.VITE_SITE_URL||'').replace(/\/$/,'');
const confirmation=process.env.VITE_GOOGLE_SITE_VERIFICATION||'';
const escape=value=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let html=await readFile('dist/index.html','utf8');
if(origin){
  const data={
    '@context':'https://schema.org','@type':'HealthAndBeautyBusiness',
    name:'Clínica Elevate Beauty',legalName:'Clínica Elevate Beauty LTDA',
    url:origin,telephone:'+5588981154613',
    address:{'@type':'PostalAddress',addressLocality:'Juazeiro do Norte',addressRegion:'CE',addressCountry:'BR'},
    sameAs:['https://www.instagram.com/dr.darioravelli/']
  };
  const seo='<link rel="canonical" href="'+escape(origin)+'/"><meta property="og:url" content="'+escape(origin)+'/">'
    +'<script type="application/ld+json">'+JSON.stringify(data).replace(/</g,'\\u003c')+'</script>'
    +(confirmation?'<meta name="google-site-verification" content="'+escape(confirmation)+'">':'');
  html=html.replace('noindex,nofollow','index,follow')
    .replace('content="/images/elevate-hero.webp"','content="'+escape(origin)+'/images/elevate-hero.webp"')
    .replace('</head>',()=>seo+'</head>');
}
await mkdir('server-template',{recursive:true});
await writeFile('server-template/index.html',html);
await writeFile('dist/index.html',html);
const privacy=html.replace(/<title>.*?<\/title>/,'<title>Política de privacidade | Elevate Beauty</title>')
 .replace(/(<link rel="canonical" href="[^"]*)\/">/,'$1/privacidade">');
await mkdir('dist/privacidade',{recursive:true});
await writeFile('dist/privacidade/index.html',privacy);
