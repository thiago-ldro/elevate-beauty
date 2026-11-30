import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const portraits = ['abertura', 'clinica', 'dupla', 'individual'];
const bundled = portraits.filter(name => existsSync(new URL('./public/images/retratos/'+name+'.webp', import.meta.url)));
if (bundled.length && process.env.VERCEL_ENV === 'production') {
  throw new Error('Os retratos desta prévia devem ser distribuídos apenas em um deploy protegido.');
}
if (bundled.length && bundled.length !== portraits.length) {
  throw new Error('Inclua os quatro arquivos de retratos para habilitar a galeria.');
}

export default defineConfig({
  plugins: [tailwindcss()],
  define: { __ELEVATE_PORTRAITS__: JSON.stringify(bundled.length === portraits.length) },
});
