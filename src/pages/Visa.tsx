import { t } from '../lib/router'
import { useState, type ReactNode } from 'react'
import type { Db } from '../lib/data'
import { A } from '../ui/A'
import { Choice, Links, PageHead, Source } from '../ui/PageHead'

type Passport = 'chip' | 'semchip' | 'outro'
type Goal = 'curta' | 'trabalho' | 'estudo' | 'familia' | 'ferias' | 'yonsei'
type Stay = '90' | 'mais'
type Answer = { stamp: '不要' | '要' | '確認'; title: string; body: ReactNode; docs?: { title: string; href: string }[] }

function answer(db: Db, passport: Passport | null, goal: Goal | null, stay: Stay | null, kin: number, coe: boolean): Answer | null {
  const v = db.visa
  if (!passport || !goal) return null
  if (goal === 'curta') {
    if (!stay) return null
    if (stay === 'mais') return { stamp: '確認', title: t("Mais de 90 dias não é curta permanência", "90日を超える滞在は短期滞在にあたりません"), body: <p>{t('A isenção e o visto de turismo valem para até 90 dias. Escreva para ', '査証免除と短期滞在査証の対象は90日以内です。渡航の目的を添えて ')}<A href="mailto:cgjvisto@sp.mofa.go.jp">cgjvisto@sp.mofa.go.jp</A>{t(' e explique o motivo da viagem.', ' へご相談ください。')}</p> }
    if (passport === 'chip') return { stamp: '不要', title: t("Você não precisa de visto", "査証は不要です"), body: <p>{t("Brasileiros com passaporte comum com chip podem ficar até 90 dias para turismo, visitas a parentes, palestras e reuniões. Não é permitido trabalhar nem passar do prazo.", "IC一般旅券をお持ちのブラジル国籍の方は、観光、親族訪問、講演、会議などを目的とする90日以内の滞在であれば査証が免除されます。就労や期限を超える滞在はできません。")}</p> }
    if (passport === 'outro') return { stamp: '確認', title: t("Depende do seu país", "国籍により異なります"), body: <p>{t('Veja se ele está na ', '')}<A href={v.exemptions}>{t('lista de países isentos', '査証免除国・地域の一覧')}</A>{t('. Se não estiver, peça o visto com os documentos abaixo.', 'をご確認ください。一覧にない場合は、次の書類をそろえて申請してください。')}</p>, docs: v.short }
    return { stamp: '要', title: t("Você precisa de visto", "査証が必要です"), body: <p>{t('A isenção só vale para passaporte com chip. Para turismo, você pode pedir o ', '免除の対象はIC旅券のみです。観光が目的なら')}<A href="/visto#evisa">{t('visto eletrônico', 'オンライン申請')}</A>{t('. Para os outros motivos, peça no consulado.', 'が使えます。その他の目的は窓口で申請してください。')}</p>, docs: v.short }
  }
  if (goal === 'familia') {
    const k = v.family[kin], href = coe || !k.plain ? k.certified : k.plain
    return { stamp: '要', title: t("Você precisa de visto específico", "特定査証が必要です"), body: <p>{!k.plain && !coe ? t('Este caso exige certificado de elegibilidade. ', 'この区分では在留資格認定証明書が必要です。') : ''}{t('A lista de documentos muda conforme o parentesco.', '提出書類は続柄によって異なります。')}</p>, docs: [{ title: t(`Documentos: ${k.title.toLowerCase()}${coe || !k.plain ? ', com certificado' : ''}`, `${k.title}${coe || !k.plain ? '（認定証明書を提示する申請）' : ''}`), href }] }
  }
  if (goal === 'trabalho') return { stamp: '要', title: t("Você precisa de visto de trabalho", "就労のための査証が必要です"), body: <p>{t('Vale para qualquer nacionalidade e duração. Para trabalho remoto, veja também as ', '国籍や期間にかかわらず必要です。リモートワークの方は')}<A href={v.nomad}>{t('regras para nômades digitais', 'デジタルノマドの制度')}</A>{t('.', 'もご覧ください。')}</p>, docs: v.work }
  if (goal === 'estudo') return { stamp: '要', title: t("Você precisa de visto", "査証が必要です"), body: <p>{t("O mesmo guia cobre estudo, treinamento, atividades culturais e dependentes.", "留学、研修、文化活動、家族滞在は同じ案内にまとまっています。")}</p>, docs: v.study }
  if (goal === 'ferias') return { stamp: '要', title: t("Você precisa do visto férias-trabalho", "ワーキング・ホリデー査証が必要です"), body: <p>{t("Permite uma estadia de um ano combinando férias e trabalho.", "休暇を過ごしながら働ける、1年間の滞在制度です。")}</p>, docs: v.holiday }
  return { stamp: '要', title: t("Você precisa do visto de quarta geração", "日系四世の査証が必要です"), body: <p>{t("Para bisnetos de japoneses (yonsei) que querem conhecer a cultura do Japão. O limite de idade pode chegar a 35 anos para quem tem japonês nível N3.", "日本文化への理解を深めたい日系四世の方が対象です。日本語能力がN3相当の方は35歳まで申請できます。")}</p>, docs: v.yonsei }
}

export function Visa({ db }: { db: Db }) {
  const [passport, setPassport] = useState<Passport | null>(null)
  const [goal, setGoal] = useState<Goal | null>(null)
  const [stay, setStay] = useState<Stay | null>(null)
  const [kin, setKin] = useState(0)
  const [coe, setCoe] = useState(false)
  const a = answer(db, passport, goal, stay, kin, coe)
  const v = db.visa

  return (
    <>
      <PageHead title={t("Visto para o Japão", "査証")} ja="査証" lead={t("Muitos brasileiros não precisam. Responda a três perguntas e descubra o seu caso.", "日本へ渡航する外国籍のご家族やご友人に査証が必要か、三つの質問で確かめられます。")}
        sections={[['preciso', t("Preciso de visto?", "査証は必要ですか")], ['solicitar', t("Como pedir", "申請の流れ")], ['evisa', t("Visto eletrônico", "オンライン申請")], ['taxas', t("Taxas e formulários", "手数料・様式")]]} />
      <div className="paper" id="conteudo">
        <section id="preciso" className="wrap block tool">
          <div>
            <h2>{t("Preciso de visto?", "査証は必要ですか")}</h2>
            <Choice legend={t("Qual é o seu passaporte?", "お持ちの旅券は")} name="passport" value={passport} onChange={setPassport}
              options={[['chip', t("Brasileiro, com chip", "ブラジル旅券（IC）")], ['semchip', t("Brasileiro, sem chip", "ブラジル旅券（非IC）")], ['outro', t("De outro país", "その他の国の旅券")]]} />
            <Choice legend={t("O que você vai fazer no Japão?", "渡航の目的は")} name="goal" value={goal} onChange={setGoal}
              options={[['curta', t("Passear, visitar ou participar de reuniões", "観光・訪問・会議")], ['familia', t("Viver com a família", "家族と暮らす")], ['trabalho', t("Trabalhar", "就労")], ['estudo', t("Estudar ou treinar", "留学・研修")], ['ferias', t("Férias-trabalho", "ワーキング・ホリデー")], ['yonsei', t("Programa para yonsei", "日系四世の受入れ制度")]]} />
            {goal === 'curta' && <Choice legend={t("Quanto tempo vai ficar?", "滞在期間は")} name="stay" value={stay} onChange={setStay} options={[['90', t("Até 90 dias", "90日以内")], ['mais', t("Mais de 90 dias", "90日を超える")]]} />}
            {goal === 'familia' && (
              <div className="fields">
                <label>{t('Você é', '続柄・立場')}<select value={kin} onChange={(e) => setKin(+e.target.value)}>{v.family.map((f, i) => <option key={f.title} value={i}>{f.title}</option>)}</select></label>
                <label className="check"><input type="checkbox" checked={coe} onChange={(e) => setCoe(e.target.checked)} /><span>{t("Já tenho o certificado de elegibilidade", "在留資格認定証明書がある")}</span></label>
              </div>
            )}
          </div>
          <div className="visa-page" aria-live="polite">
            {a ? (
              <div key={a.stamp + a.title}>
                <span className="stamp" lang="ja" aria-hidden="true" data-kind={a.stamp}>{a.stamp}</span>
                <h3>{a.title}</h3>
                {a.body}
                {a.docs && <><h4>{t("Documentos (PDF)", "提出書類（PDF）")}</h4><Links items={a.docs} /></>}
              </div>
            ) : <p className="empty">{t("Sua resposta será carimbada aqui.", "ここに結果の印が押されます。")}</p>}
          </div>
        </section>

        <section id="solicitar" className="wrap block">
          <h2>{t("Como pedir no consulado", "窓口での申請")}</h2>
          <ol className="steps">
            <li><b lang="ja" aria-hidden="true">一</b><h3>{t("Reúna os documentos", "書類をそろえる")}</h3><p>{t("Tudo em A4, impresso só na frente. A foto deve ter 3,5 × 4,5 cm.", "すべてA4の片面印刷です。写真は縦4.5×横3.5cm。")}</p></li>
            <li><b lang="ja" aria-hidden="true">二</b><h3>{t("Marque um horário", "予約する")}</h3><p>{t("O pedido de visto só é agendado pelo sistema on-line.", "査証申請の予約はオンラインでのみ受け付けています。")}</p><A href={db.office.bookingHref}>{t("Abrir agendamento", "予約サイトを開く")}</A></li>
            <li><b lang="ja" aria-hidden="true">三</b><h3>{t("Entregue o pedido", "申請する")}</h3><p>{t("Segunda, quarta ou sexta, das 9:00 às 12:00. Se você não puder vir, pai, mãe, irmão ou cônjuge pode, com prova do parentesco.", "月・水・金曜の9:00〜12:00。ご本人が来られない場合は、親子・兄弟姉妹・配偶者が、続柄の分かる書類を持って申請できます。")}</p></li>
            <li><b lang="ja" aria-hidden="true">四</b><h3>{t("Retire e pague", "受け取る")}</h3><p>{t("Segunda a sexta, das 14:00 às 16:00, sem hora marcada. O pagamento é só em dinheiro.", "月〜金曜の14:00〜16:00、予約は不要です。手数料は現金でお支払いください。")}</p></li>
          </ol>
          <p className="aside">{t('Este consulado atende quem mora em São Paulo, Mato Grosso, Mato Grosso do Sul e parte do Triângulo Mineiro. Dúvidas por telefone: das 14:00 às 16:00, no ', 'サンパウロ州、マット・グロッソ州、マット・グロッソ・ド・スール州、三角ミナス地域にお住まいの方が対象です。電話でのお問い合わせは14:00〜16:00、')}<A href={db.office.phoneHref}>{db.office.phone}</A>{t('.', 'まで。')}</p>
        </section>

        <section id="evisa" className="band">
          <div className="wrap split">
            <div>
              <h2>{t("Visto eletrônico para turismo", "観光査証のオンライン申請")}</h2>
              <p>{t("Para quem mora no Brasil e precisa de visto de turismo: uma entrada, menos de 90 dias. O pedido e o pagamento, com cartão, são feitos pela internet.", "ブラジルにお住まいで観光査証が必要な方が対象です。一次査証、90日以内。申請もカードでの支払いもオンラインで行えます。")}</p>
              <A className="btn" href={v.evisa}>{t("Abrir o JAPAN eVISA", "JAPAN eVISAを開く")}</A>
            </div>
            <ul className="plain">
              <li>{t("No aeroporto, entre no site pelo celular e mostre o “Visa issuance notice”. PDF, captura de tela e papel não são aceitos.", "空港では、スマートフォンでサイトを開き「Visa issuance notice」の画面を提示します。PDF、画面の写し、印刷したものは使えません。")}</li>
              <li><strong>{t('Cuidado com sites falsos.', '偽サイトにご注意ください。')}</strong> {t('O endereço oficial é evisa.mofa.go.jp.', '正規のアドレスは evisa.mofa.go.jp です。')}</li>
            </ul>
          </div>
        </section>

        <section id="taxas" className="wrap block split">
          <div>
            <h2>{t("Taxas", "手数料")}</h2>
            <dl className="fees">{v.fees.map((f) => <div key={f.name}><dt>{f.name}</dt><dd>{f.value}</dd></div>)}</dl>
            <p className="aside">{v.feesNote}</p>
          </div>
          <div><h2>{t("Formulários", "申請様式")}</h2><Links items={v.forms} /></div>
        </section>
        <Source href={v.source} updated={v.updated} />
      </div>
    </>
  )
}
