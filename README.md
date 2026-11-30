# Clínica Elevate Beauty

Site institucional, área de conteúdos e painel de gestão da clínica.

## Desenvolvimento

- Instale com `npm ci` e execute `npm run dev`.
- Preencha o arquivo local `.env` usando `.env.example`. O navegador recebe somente a URL e a chave publicável do Supabase.
- Use `npm run build` para validar o TypeScript e gerar o site. Na Vercel, use Vite, saída `dist`, com as funções da pasta `api`.

## Gestão de conteúdo

1. Aplique a migração em `supabase/migrations` a um projeto dedicado. Desative inscrições públicas nas configurações do Supabase Auth.
2. Crie a conta do administrador autorizada no Auth com senha definida pelo responsável em canal seguro. Cadastre apenas o UUID dessa conta em `public.site_admins` para habilitar escrita.
3. Entre em `/admin` para manter identidade, contatos, banners, horários, procedimentos, artigos, perfil profissional, galeria, avaliações, Instagram, FAQ e metadados. Inicie como rascunho e marque a publicação somente após aprovação da clínica.
4. Para imagens, use os formatos WebP, AVIF, JPG ou PNG. A publicação exige descrição alternativa. Imagens de rascunho ficam no bucket privado.

## Publicação

A prévia protegida usa o ambiente Preview da Vercel e fica fora dos mecanismos de busca. A publicação oficial requer confirmação da clínica, autorização de fotografia, revisão profissional e domínio oficial. Configure `VITE_SITE_URL` na produção para liberar canônicas, indexação, sitemap e dados estruturados. `VITE_GOOGLE_SITE_VERIFICATION` aceita o valor de verificação do Search Console. O endereço inicial exibe somente a cidade. O Place ID do Google, endereço completo, horários e e-mail são opcionais e editáveis.

Eventos de mensuração só são gerados com consentimento. Para ativar a contagem no painel, configure `VITE_CLICK_METRICS=true`. Para as integrações externas, configure GTM ou GA4 e Meta Pixel após autorização. Se usar GTM, gerencie as tags dentro do contêiner e desative a coleta automática de campos, URLs sensíveis e páginas de procedimentos. O site evita emitir eventos de procedimentos para ferramentas de publicidade.
