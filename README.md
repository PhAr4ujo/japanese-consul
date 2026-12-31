# Consulado Geral do Japão em São Paulo: conceito de redesign

Estudo de design **não oficial**, sem vínculo com o Governo do Japão.

    npm install
    npm run dev       # http://localhost:5173
    npm run build     # verifica tipos e gera dist/

- `public/db.json`: todo o conteúdo (serviços, horários, feriados, notícias). `src/lib/data.ts` é o único ponto que o carrega.
- `public/db.ja.json`: o mesmo conteúdo para a versão japonesa, em `/ja`. Ao mudar horários, taxas ou feriados, altere os dois arquivos.
- Textos da interface: `t('português', '日本語')`, de `src/lib/router.ts`.
- `src/world/`: o planeta 3D. Todos os modelos são gerados por código em `landmarks.ts`.
- `src/sections/`: as seções da página inicial.
- `src/pages/`: os guias internos (`/visto`, `/passaporte`, `/registros`, `/bolsas`, `/cultura`).
- `src/lib/router.ts`: rotas e o lugar do planeta de cada página. `src/ui/Passage.tsx` é a transição de cortina.
- `?hora=19` na URL mostra o site em outro horário de São Paulo (0 a 24).
- As fotos das notícias são carregadas do site oficial.

## Publicar

    SITE_URL=https://seu-endereco.com npm run build

- `SITE_URL` é necessário para a imagem aparecer nos links compartilhados. O site deve ficar na raiz do domínio.
- O build cria um `index.html` por página e idioma, além de `404.html`. Funciona em hospedagem estática comum, sem regra especial.
- Títulos e descrições de cada página: `src/lib/meta.ts`. Imagens de compartilhamento (1200 x 630): `public/share/`.
- Mantenha o aviso de conceito não oficial e o `noindex`.

### Cloudflare Workers

Configuração em `wrangler.jsonc` (somente arquivos estáticos). No painel, em Workers & Pages, conecte o repositório com:

- Nome do projeto: `conceito-japao-sp` (igual ao `name` de `wrangler.jsonc`)
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Build variable `SITE_URL`: o endereço final, com `https://`

## Fontes

`src/fonts/` tem só os caracteres japoneses usados no site. Textos novos funcionam sem fazer nada; depois de mudanças grandes, rode `scripts/merge-fonts.py` (instruções no arquivo) para manter o carregamento rápido.

## Testar no celular

Com o celular no mesmo Wi-Fi, rode `npm run build && npm run preview -- --host` e abra no celular o endereço "Network" que aparecer.
