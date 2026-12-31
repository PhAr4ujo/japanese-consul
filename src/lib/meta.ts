export type Lang = 'pt' | 'ja'
type Text = { title: string; description: string }

/** Names used in the browser tab and in shared links. The build also reads this file. */
export const site = {
  pt: 'Consulado Geral do Japão em São Paulo (conceito não oficial)',
  ja: '在サンパウロ日本国総領事館（非公式デザイン案）',
}
export const pages: Record<string, { share: string } & Record<Lang, Text>> = {
  '/': { share: 'inicio',
    pt: { title: '', description: 'Estudo de redesign não oficial: um planeta de papel liga São Paulo ao Japão, com visto, passaporte, registros, bolsas e cultura.' },
    ja: { title: '', description: '非公式のデザイン研究。紙の惑星がサンパウロと日本を結び、旅券、戸籍、査証、留学、文化をご案内します。' } },
  '/visto': { share: 'visto',
    pt: { title: 'Visto', description: 'Responda a até três perguntas e veja se você precisa de visto para o Japão. Conceito não oficial.' },
    ja: { title: '査証', description: '日本への渡航に査証が必要か、三つの質問で確かめられます。非公式のデザイン案です。' } },
  '/passaporte': { share: 'passaporte',
    pt: { title: 'Passaporte japonês', description: 'Monte a lista de documentos para o seu caso antes de ir ao guichê. Conceito não oficial.' },
    ja: { title: '旅券', description: '状況を選ぶと、旅券申請の必要書類が一覧になります。非公式のデザイン案です。' } },
  '/registros': { share: 'registros',
    pt: { title: 'Registros de família', description: 'Nascimento, casamento, óbito e residência: calcule o prazo e veja os documentos. Conceito não oficial.' },
    ja: { title: '戸籍・届出', description: '出生、婚姻、死亡、在留の届出期限と必要書類を調べられます。非公式のデザイン案です。' } },
  '/bolsas': { share: 'bolsas',
    pt: { title: 'Bolsas e intercâmbio', description: 'Calendário e requisitos das bolsas do governo japonês. Conceito não oficial.' },
    ja: { title: '留学と交流', description: '国費留学生制度の募集時期と応募条件。非公式のデザイン案です。' } },
  '/cultura': { share: 'cultura',
    pt: { title: 'Cultura e comunidade', description: 'Materiais japoneses para escolas e apoio a projetos comunitários. Conceito não oficial.' },
    ja: { title: '文化と地域', description: '学校向け教材の貸出しと草の根協力のご案内。非公式のデザイン案です。' } },
  '/noticias': { share: 'noticias',
    pt: { title: 'Notícias', description: 'Encontros, eventos e comunicados do consulado, resumidos. Conceito não oficial.' },
    ja: { title: '新着情報', description: '総領事館の活動とお知らせの要約。非公式のデザイン案です。' } },
}
/** News pages take their title from the data. */
export const pageTitle = (path: string, lang: Lang, title = pages[path]?.[lang].title) => [title, site[lang]].filter(Boolean).join(' | ')
