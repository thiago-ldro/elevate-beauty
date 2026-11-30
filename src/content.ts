import { createClient } from '@supabase/supabase-js';

export type Kind = 'settings' | 'procedure' | 'article' | 'gallery' | 'review' | 'instagram' | 'faq' | 'profile';
export type Content = {
  id: string; kind: Kind; slug: string; title: string; summary: string; body: string; category: string;
  image_path: string | null; image_alt: string; external_url: string; seo_title: string; seo_description: string;
  published: boolean; sort_order: number; details: Record<string, string>;
};
export const kinds: Record<Kind, string> = {
  settings: 'Identidade e contatos', procedure: 'Procedimentos', article: 'Artigos',
  gallery: 'Galeria da clínica', review: 'Experiências autorizadas', instagram: 'Instagram', faq: 'Perguntas frequentes', profile: 'Dario Ravelli',
};
export const defaults = {
  name: 'Clínica Elevate Beauty',
  logo: '',
  legal: 'Clínica Elevate Beauty LTDA',
  cnpj: '52.718.055/0001-35',
  address: '',
  address2: '',
  city: 'Juazeiro do Norte, Ceará',
  zip: '',
  phone: '(88) 98115-4613',
  whatsapp: '5588981154613',
  email: '',
  instagram: 'https://www.instagram.com/clinica_elevatebeauty/',
  instagramLabel: '@clinica_elevatebeauty',
  professionalInstagram: 'https://www.instagram.com/dr.darioravelli/',
  hours: '',
  title: 'Eleve sua beleza. Preserve sua essência.',
  lead: 'Uma experiência de cuidado estético que valoriza sua individualidade e transforma cada detalhe em uma oportunidade de cuidar de você.',
  aboutTitle: 'Mais do que estética. Uma experiência de cuidado.',
  about: 'Em Juazeiro do Norte, a Elevate Beauty é dedicada ao cuidado estético. A primeira conversa é um espaço para compartilhar o que você busca e entender os próximos passos com a equipe.',
  mapPlace: '',
  googleReviews: '',
  credit: '',
};
export type Site = typeof defaults;

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const supabase = supabaseUrl && publishableKey
  ? createClient(supabaseUrl, publishableKey, {auth:{flowType:'pkce'}}) : null;
export const siteOrigin = (import.meta.env.VITE_SITE_URL || '').replace(/\/$/, '');
export const googleVerification = import.meta.env.VITE_GOOGLE_SITE_VERIFICATION || '';
export const greeting = 'Olá! Conheci a Clínica Elevate Beauty pelo site e gostaria de receber mais informações e agendar uma avaliação.';
export const whatsApp = (site: Site, message = greeting) =>
  'https://wa.me/' + site.whatsapp.replace(/\D/g, '') + '?text=' + encodeURIComponent(message);
export const mapQuery = (site: Site) => [site.address, site.city, site.zip].filter(Boolean).join(', ');
export const directions = (site: Site) => 'https://www.google.com/maps/dir/?api=1&destination='
  + encodeURIComponent(mapQuery(site)) + (site.mapPlace ? '&destination_place_id=' + encodeURIComponent(site.mapPlace) : '');

export function httpsUrl(value: string) {
  try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; }
  catch { return ''; }
}
export function publicSite(entry?: Content): Site {
  if (!entry) return defaults;
  const values = Object.fromEntries(Object.keys(defaults).flatMap(key => {
    const value = entry.details[key];
    return typeof value === 'string' ? [[key, value]] : [];
  }));
  return {...defaults, ...values};
}
export async function loadContent() {
  if (!supabase) return [];
  const {data,error} = await supabase.from('site_content').select('*').eq('published',true).order('sort_order').order('title');
  if (error) throw error;
  return (data ?? []) as Content[];
}
export async function loadMedia(entries: Content[]) {
  const paths = [...new Set(entries.map(x => x.image_path).filter((path): path is string => !!path))];
  if (!supabase || !paths.length) return {};
  const {data} = await supabase.storage.from('site-media').createSignedUrls(paths, 3600);
  return Object.fromEntries((data ?? []).filter(x=>x.signedUrl).map(x=>[x.path!,x.signedUrl!]));
}
export const detailPath = (entry: Content) => (entry.kind === 'article' ? '/artigos/' : '/procedimentos/') + entry.slug;
