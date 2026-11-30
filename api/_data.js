export const origin = (process.env.VITE_SITE_URL || '').replace(/\/$/, '');
const db = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const headers = {apikey: key};
export const escape = value => String(value || '').replace(/[&<>"']/g, c => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[c]));
export async function content(params) {
  if (!db || !key) return [];
  const address = new URL('/rest/v1/site_content',db);
  address.search=new URLSearchParams({published:'eq.true',...params}).toString();
  const response=await fetch(address,{headers,signal:AbortSignal.timeout(4500)});
  if (!response.ok) throw new Error('Content service unavailable');
  return response.json();
}
export async function imageUrl(path) {
  if (!db || !key || !/^[a-f0-9-]{36}\.(webp|jpg|png|avif)$/.test(path || '')) return '';
  const response=await fetch(new URL('/storage/v1/object/sign/site-media/'+path,db),{
    method:'POST',headers:{...headers,'Content-Type':'application/json'},
    body:JSON.stringify({expiresIn:86400}),signal:AbortSignal.timeout(4500)
  });
  if(!response.ok) return '';
  const value=(await response.json()).signedURL;
  return typeof value==='string' && value.startsWith('/object/sign/')
    ? new URL('/storage/v1'+value,db).href : '';
}
