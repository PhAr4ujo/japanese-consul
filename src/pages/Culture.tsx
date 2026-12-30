import { t } from '../lib/router'
import { useState } from 'react'
import type { Db } from '../lib/data'
import { formatDate, localTime } from '../lib/time'
import { A } from '../ui/A'
import { Links, PageHead, Source } from '../ui/PageHead'

type Letter = { school: string; event: string; start: string; end: string; who: string; id: string; signer: string }
const blank: Letter = { school: '', event: '', start: '', end: '', who: '', id: '', signer: '' }

function text(l: Letter) {
  const d = (s: string) => (s ? formatDate(s, { day: 'numeric', month: 'long', year: 'numeric' }, 'pt-BR') : '(data)')
  const when = l.end && l.end !== l.start ? `de ${d(l.start)} a ${d(l.end)}` : `em ${d(l.start)}`
  return [
    `São Paulo, ${d(localTime('sp').iso)}`,
    'Ao Departamento de Assuntos Culturais e de Imprensa\nConsulado Geral do Japão em São Paulo',
    `${l.school || '(nome da escola)'} realizará o evento “${l.event || '(nome do evento)'}” ${when}. Para divulgar a cultura japonesa, solicitamos o empréstimo de materiais para exposição.`,
    'A escola se responsabiliza pelos materiais e se compromete a devolvê-los em perfeito estado no prazo de uma semana. Estamos cientes de que atraso sem justificativa, perda ou dano pode restringir novos empréstimos.',
    `Os materiais serão retirados e devolvidos por ${l.who || '(nome completo)'}, documento nº ${l.id || '(número)'}.`,
    'Atenciosamente,',
    `______________________________\n${l.signer || '(nome e cargo do diretor ou coordenador)'}`,
  ]
}

export function Culture({ db }: { db: Db }) {
  const c = db.culture
  const [l, setL] = useState(blank)
  const [copied, setCopied] = useState(false)
  const field = (k: keyof Letter, label: string, type = 'text') => (
    <label>{label}<input type={type} autoComplete="off" value={l[k]} onChange={(e) => setL({ ...l, [k]: e.target.value })} /></label>
  )
  const copy = async () => {
    await navigator.clipboard.writeText(text(l).join('\n\n'))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  const community = db.services.find((s) => s.id === 'cultura')!.links.filter((x) => !x.href.startsWith('/'))

  return (
    <>
      <PageHead title={t("Cultura e comunidade", "文化と地域")} ja="文化" lead={t("Leve o Japão para a sua escola, ou peça apoio para um projeto que melhora a vida da sua comunidade.", "学校行事で使える日本文化の教材をお貸しします。地域の暮らしを支える事業への資金協力もご案内します。")}
        sections={[['emprestimo', t("Empréstimo de materiais", "教材の貸出し")], ['carta', t("Carta de pedido", "依頼状の作成")], ['apc', t("Apoio a projetos", "草の根協力")]]} />
      <div className="paper" id="conteudo">
        <section id="emprestimo" className="wrap block split">
          <div>
            <h2>{t("Materiais para a sua escola", "学校向け教材の貸出し")}</h2>
            <ul className="things">{c.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </div>
          <div>
            <h3>{t("Como funciona", "ご利用の決まり")}</h3>
            <ul className="docs">{c.rules.map((r) => <li key={r}>{r}</li>)}</ul>
            <p><strong>{t('Retirada e devolução:', '受け取り・返却：')}</strong> {c.hours}{t('.', '')}</p>
          </div>
        </section>
        <section id="carta" className="band">
          <div className="wrap tool">
            <div className="no-print">
              <h2>{t("Escreva a carta de pedido", "依頼状をつくる")}</h2>
              <p>{t("Preencha, imprima em papel timbrado da escola e assine. Leve junto uma cópia da identidade de quem vai retirar. Nada do que você digita sai deste aparelho.", "入力した内容から、提出用のポルトガル語の依頼状ができます。学校のレターヘッドに印刷して署名し、受け取る方の身分証の写しを添えてください。入力内容は外部に送信されません。")}</p>
              <div className="fields grid">
                {field('school', t("Nome da escola", "学校名"))}{field('event', t("Nome do evento", "行事名"))}{field('start', t("Primeiro dia", "開始日"), 'date')}{field('end', t("Último dia", "終了日"), 'date')}
                {field('who', t("Quem vai retirar e devolver", "受け取り・返却をする方"))}{field('id', t("Documento dessa pessoa", "その方の身分証番号"))}{field('signer', t("Diretor ou coordenador, com cargo", "校長または責任者の氏名と役職"))}
              </div>
              <Links items={c.models} />
            </div>
            <div className="letter-wrap">
              <div className="letter" lang="pt-BR">{text(l).map((p, i) => <p key={i}>{p}</p>)}</div>
              <p className="no-print page-actions"><button type="button" className="btn" onClick={() => print()}>{t("Imprimir carta", "依頼状を印刷")}</button><button type="button" className="text-btn" onClick={copy}>{copied ? t("Carta copiada", "コピーしました") : t("Copiar texto", "文面をコピー")}</button></p>
            </div>
          </div>
        </section>
        <section id="apc" className="wrap block split">
          <div>
            <h2>{t("Apoio a projetos comunitários", "草の根・人間の安全保障無償資金協力")}</h2>
            <p>{t('O programa APC financia projetos pequenos com impacto direto, em regra até ', '地域の人々に直接役立つ小規模な事業に、原則として1件あたり')}<strong>{c.apc.limit}</strong>{t(' cada.', 'まで資金を提供します。')}</p>
            <p className="page-actions"><A className="btn" href={c.apc.form}>{t("Baixar formulário (Word)", "申請書をダウンロード（Word）")}</A><A href={`mailto:${c.apc.email}`}>{c.apc.email}</A></p>
          </div>
          <div>
            <h3>{t("O que pode ser apoiado", "対象となる事業")}</h3>
            <ul className="docs">{c.apc.areas.map((a) => <li key={a}>{a}</li>)}</ul>
            <p><strong>{t('Quem pode pedir:', '申請できる団体：')}</strong> {c.apc.who} {c.apc.not}</p>
            <p><A href={c.apc.source}>{t("Ver regras oficiais do APC", "制度の詳細を公式ページで見る")}</A></p>
          </div>
        </section>
        <section className="wrap block more"><h2>{t("Conheça mais", "くらしと交流の情報")}</h2><Links items={community} /></section>
        <Source href={c.source} updated={c.updated} />
      </div>
    </>
  )
}
