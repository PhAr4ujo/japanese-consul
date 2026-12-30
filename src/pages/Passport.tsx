import { t } from '../lib/router'
import { useEffect, useState } from 'react'
import type { Db } from '../lib/data'
import { A } from '../ui/A'
import { Choice, PageHead, Source } from '../ui/PageHead'

type Why = 'primeiro' | 'renovar' | 'dados' | 'paginas' | 'perda'
type Age = 'adulto' | 'menor' | 'crianca'
type Nat = 'japonesa' | 'dupla'
type Item = { id: string; title: string; detail: string; link?: { title: string; href: string } }

function checklist(db: Db, why: Why, age: Age, nat: Nat, apart: boolean): Item[] {
  const p = db.passport, minor = age !== 'adulto', out: Item[] = []
  out.push({
    id: 'form', title: t("Formulário de pedido de passaporte", "一般旅券発給申請書"),
    detail: why === 'paginas' ? t('Escolha o de “mesma validade restante” (残存有効期間同一). Preencha à mão, com caneta preta, sem dobrar.', '「残存有効期間同一」用（黄色）をお使いください。黒のペンで手書きし、折り曲げないでください。') : t(`Validade de ${minor ? '5' : '10'} anos. Preencha à mão, com caneta preta, sem dobrar. Também há no guichê.`, `${minor ? '5年用（水色）' : '10年用（赤色）'}。黒のペンで手書きし、折り曲げないでください。窓口にもあります。`),
    link: { title: t("Baixar formulário (em japonês)", "申請書をダウンロード"), href: p.form },
  })
  if (why === 'renovar') out.push({ id: 'koseki-opt', title: t("Koseki, se o passaporte já venceu", "戸籍謄本（旅券の期限が切れている場合）"), detail: t('A renovação é aceita quando falta menos de 1 ano para vencer. Se ele ainda vale e seus dados não mudaram, o koseki é dispensado. Se venceu, traga o koseki zenbu jiko shomeisho original, emitido há menos de 6 meses.', '切替申請は残存期間が1年未満になってからできます。旅券が有効で戸籍に変更がなければ謄本は不要です。期限切れの場合は、6か月以内に発行された原本が必要です。') })
  else if (why !== 'paginas') out.push({ id: 'koseki', title: t("Koseki zenbu jiko shomeisho", "戸籍謄本（全部事項証明書）"), detail: t(`Original, emitido há menos de 6 meses${why === 'dados' ? ' e já com os dados novos' : ''}. O consulado não emite: peça à prefeitura no Japão.${why === 'perda' ? '' : ' Também vale o denshi koseki pass, emitido há menos de 3 meses.'}`, `6か月以内に発行された${why === 'dados' ? '、変更後の内容が載っている' : ''}原本。当館では発行できないため、本籍地の市区町村にご請求ください。${why === 'perda' ? '' : '3か月以内に発行された電子戸籍パス（16桁）も使えます。'}`) })
  out.push({
    id: 'rg', title: age === 'crianca' ? t('Certidão de nascimento ou identidade da criança', 'お子さまの出生証明書または身分証明書') : t('Documento de identidade original', '身分証明書の原本'),
    detail: age === 'crianca' ? t('A certidão é aceita para menores de 6 anos que ainda não têm RG ou CIN.', 'RGやCINをまだ持っていない6歳未満のお子さまは、出生証明書（Certidão de Nascimento）が使えます。') : nat === 'dupla' ? t('RG ou CIN. Não são aceitos CNH, passaporte brasileiro nem carteira profissional.', 'RGまたはCIN。CNH（運転免許証）、ブラジル旅券、職業身分証は使えません。') : t('RNE, CRNM ou protocolo. CNH não é aceita.', 'RNE、CRNMまたは手続中のプロトコール。CNH（運転免許証）は使えません。'),
  })
  out.push({ id: 'foto', title: why === 'perda' ? t('3 fotos recentes', '写真3枚') : t('2 fotos recentes', '写真2枚'), detail: t(`${why === 'perda' ? 'Uma para registrar a perda e duas para o novo passaporte. ' : ''}35 × 45 mm, fundo branco, sem óculos. Traga sem colar.`, `${why === 'perda' ? '紛失届に1枚、新しい旅券に2枚。' : ''}6か月以内に撮影、縦45×横35mm、背景は白、眼鏡なし。貼らずにお持ちください。`) })
  if (why !== 'primeiro' && why !== 'perda') out.push({ id: 'antigo', title: t("Passaporte japonês atual", "現在の日本旅券"), detail: t("Se tiver um mais antigo, traga também: ajuda a preencher o formulário.", "以前の旅券もあれば、記入の参考にお持ちください。") })
  if (why === 'perda') {
    out.push({ id: 'bo', title: t("Boletim de ocorrência", "警察の紛失・盗難証明書（B.O.）"), detail: t("O titular precisa comparecer pessoalmente para cancelar o passaporte perdido.", "紛失した旅券を失効させるため、名義人ご本人の来館が必要です。") })
    out.push({ id: 'form-perda', title: t("Formulário de perda", "紛失一般旅券等届出書"), detail: t("Preencha no guichê ou baixe antes.", "窓口で記入するか、事前にダウンロードしてください。"), link: { title: t("Baixar formulário", "届出書をダウンロード"), href: p.form } })
  }
  if (minor) {
    out.push({ id: 'pais', title: t("Identidade do pai e da mãe, ou do tutor", "両親または親権者の身分証明書"), detail: t("RNE, CRNM, RG ou CIN de ambos. Cópia autenticada há menos de 6 meses também serve. O responsável assina o verso do formulário.", "両親それぞれのRNE、CRNM、RGまたはCIN。6か月以内の認証コピーも可。申請書裏面に親権者の署名が必要です。") })
    if (apart) out.push({ id: 'termo', title: t("Termo de concordância de expedição", "旅券発給申請同意書"), detail: t("Se veio pelo correio, traga também o envelope.", "郵送で受け取った場合は封筒もお持ちください。"), link: { title: t("Baixar termo (PDF)", "同意書をダウンロード（PDF）"), href: p.consent } })
  }
  return out
}

const KEY = 'passaporte-prontos'
const saved = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] } }

function Photo() {
  return (
    <svg className="photo-spec" viewBox="0 0 250 262" role="img" aria-label={t("Foto de 35 milímetros de largura por 45 de altura, com o rosto medindo cerca de 30 milímetros.", "横35ミリ、縦45ミリの写真。顔の縦は約30ミリ。")}>
      <rect x="20" y="20" width="175" height="225" className="frame" />
      <clipPath id="ph"><rect x="20" y="20" width="175" height="225" /></clipPath>
      <g clipPath="url(#ph)"><path className="body" d="M22 262c0-52 34-62 62-68v-30h47v30c28 6 62 16 62 68Z" /><ellipse className="face" cx="107.500" cy="118" rx="50" ry="70" /><path className="hair" d="M55 122C48 60 74 38 108 38s60 22 53 84c-5-26-14-40-24-46-20 10-46 10-62 2-10 8-16 22-20 44Z" /></g>
      <path className="dim" d="M20 10h175M20 5v10M195 5v10M212 20v225M207 20h10M207 245h10M8 43v150M3 43h10M3 193h10" />
      <text x="107" y="8" textAnchor="middle">35 mm</text><text transform="translate(230 132) rotate(90)" textAnchor="middle">45 mm</text>
      <text x="107" y="225" textAnchor="middle" className="on">{t("Rosto: 30 mm", "顔の縦 30 mm")}</text>
    </svg>
  )
}

export function Passport({ db }: { db: Db }) {
  const [why, setWhy] = useState<Why>('renovar')
  const [age, setAge] = useState<Age>('adulto')
  const [nat, setNat] = useState<Nat>('dupla')
  const [apart, setApart] = useState(false)
  const [done, setDone] = useState(saved)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(done)) } catch { /* private mode: the list still works */ } }, [done])

  // Extra pages keep the old validity and are offered to adults only.
  const reason = age !== 'adulto' && why === 'paginas' ? 'renovar' : why
  const items = checklist(db, reason, age, nat, apart)
  const ready = items.filter((i) => done.includes(i.id)).length
  const toggle = (id: string) => setDone((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]))
  const reasons: [Why, string][] = [['primeiro', t("É o primeiro", "初めて申請する")], ['renovar', t("Quero renovar", "切り替える")], ['dados', t("Meu nome ou registro mudou", "氏名や本籍が変わった")], ['paginas', t("Acabaram as páginas", "査証欄がなくなった")], ['perda', t("Perdi ou fui roubado", "紛失・盗難")]]

  return (
    <>
      <PageHead title={t("Passaporte japonês", "日本旅券")} ja="旅券" lead={t("Para cidadãos japoneses. Conte o seu caso e leve a lista certa na primeira visita.", "状況を選ぶと、必要な書類の一覧ができます。一度の来館で申請を済ませるために。")}
        sections={[['lista', t("Minha lista", "必要書類")], ['foto', t("A foto", "写真")], ['retirada', t("Retirada", "受け取り")]]}>
        <A className="btn" href={db.office.bookingHref}>{t("Agendar no sistema oficial", "公式サイトで予約する")}</A>
      </PageHead>
      <div className="paper" id="conteudo">
        <section id="lista" className="wrap block tool">
          <div className="no-print">
            <h2>{t("Minha lista", "必要書類")}</h2>
            <Choice legend={t("Por que você precisa do passaporte?", "申請の理由は")} name="why" value={reason} onChange={setWhy} options={age === 'adulto' ? reasons : reasons.filter(([k]) => k !== 'paginas')} />
            <Choice legend={t("Para quem é?", "申請者の年齢は")} name="age" value={age} onChange={setAge} options={[['adulto', t("18 anos ou mais", "18歳以上")], ['menor', t("6 a 17 anos", "6〜17歳")], ['crianca', t("Menos de 6 anos", "6歳未満")]]} />
            {age !== 'crianca' && <Choice legend={t("Qual é a nacionalidade?", "国籍は")} name="nat" value={nat} onChange={setNat} options={[['dupla', t("Japonesa e brasileira", "日本とブラジル")], ['japonesa', t("Só japonesa", "日本のみ")]]} />}
            {age !== 'adulto' && <div className="fields"><label className="check"><input type="checkbox" checked={apart} onChange={(e) => setApart(e.target.checked)} /><span>{t("Os pais não moram juntos, ou um deles não concorda", "両親が別居している、または一方が同意していない")}</span></label></div>}
          </div>
          <div className="checklist">
            <h2 className="print-only">{t("Passaporte japonês: minha lista", "旅券申請の必要書類")}</h2>
            <div className="checklist-head">
              <p role="status"><b>{t(`${ready} de ${items.length}`, `${ready} / ${items.length}`)}</b> {t('prontos', '準備できました')}</p>
              <span className="stamp small" lang="ja" aria-hidden="true" data-kind="済" data-on={ready === items.length}>済</span>
            </div>
            <ul>
              {items.map((i) => (
                <li key={i.id}>
                  <label><input type="checkbox" checked={done.includes(i.id)} onChange={() => toggle(i.id)} /><span><strong>{i.title}</strong>{i.detail}</span></label>
                  {i.link && <A href={i.link.href}>{i.link.title}</A>}
                </li>
              ))}
            </ul>
            <p className="no-print"><button type="button" className="btn" onClick={() => print()}>{t("Imprimir lista", "一覧を印刷")}</button><small>{t("As marcações ficam salvas neste aparelho.", "チェックはこの端末に保存されます。")}</small></p>
          </div>
        </section>
        <section id="foto" className="band">
          <div className="wrap split">
            <div>
              <h2>{t("A foto", "写真")}</h2>
              <ul className="plain">
                <li>{t("Tirada nos últimos 6 meses, de frente, sem óculos.", "6か月以内に正面から撮影したもの。眼鏡は外してください。")}</li>
                <li>{t("Fundo branco, sem borda e sem data.", "背景は白、縁と日付のないもの。")}</li>
                <li>{t("A foto do visto americano (51 × 51 mm) também serve, se o rosto tiver 30 mm.", "米国査証用（51×51mm）も、顔の縦が30mmであれば使えます。")}</li>
              </ul>
              <p><A href={db.passport.photo}>{t("Ver exemplos oficiais (PDF)", "公式の写真見本（PDF）")}</A></p>
            </div>
            <Photo />
          </div>
        </section>
        <section id="retirada" className="wrap block">
          <h2>{t("Retirada", "受け取り")}</h2>
          <ol className="steps">
            <li><b lang="ja" aria-hidden="true">一</b><h3>{t('Espere de 3 a 4 semanas', '2〜5週間ほど待つ')}</h3><p>{t('Acompanhe pelo site oficial, em japonês.', '日本国内で作成するため、即日発給はありません。早めの申請をおすすめします。')}</p><A href={db.passport.track}>{t("Acompanhar emissão", "パスけんで受取可能日を調べる")}</A> {t(<A href={db.passport.trackHelp}>Instruções em português</A>, null)}</li>
            <li><b lang="ja" aria-hidden="true">二</b><h3>{t("Marque a retirada", "受け取りを予約する")}</h3><p>{t("O titular precisa vir, mesmo que seja bebê. Ninguém pode retirar por outra pessoa.", "乳幼児も含め、ご本人の来館が必要です。代理での受け取りはできません。")}</p></li>
            <li><b lang="ja" aria-hidden="true">三</b><h3>{t("Leve protocolo e identidade", "受領証と身分証を持参する")}</h3><p>{t("Originais. Traga também o último passaporte japonês, se tiver.", "いずれも原本です。前回の日本旅券があればお持ちください。")}</p></li>
            <li><b lang="ja" aria-hidden="true">四</b><h3>{t("Pague em dinheiro", "手数料を現金で払う")}</h3><p>{t("Em reais, no guichê. Quem pediu on-line pode usar cartão.", "窓口でレアルの現金で。オンライン申請の方はカードも使えます。")}</p><A href={db.passport.fees}>{t("Ver taxas (PDF)", "領事手数料を見る")}</A></li>
          </ol>
          <p className="aside"><strong>{t('Retire em até 6 meses.', '6か月以内にお受け取りください。')}</strong> {t('Depois disso o passaporte é invalidado, e um novo pedido em até 5 anos custa mais caro.', '過ぎると旅券は失効し、その後5年以内の申請では手数料が高くなります。')}</p>
        </section>
        <Source href={db.passport.source} updated={db.passport.updated} />
      </div>
    </>
  )
}
