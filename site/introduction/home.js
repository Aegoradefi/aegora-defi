'use strict';

const translations = {
  "회원 대시보드 열기": ["Open member dashboard", "打开会员仪表板", "会員ダッシュボードを開く", "Ouvrir le tableau de bord membres", "Открыть панель участника"],
  "회원 ILO 열기": ["Open member ILO", "打开会员 ILO", "会員向けILOを開く", "Ouvrir l’ILO membres", "Открыть ILO для участников"],
  "공개 ILO 조건 보기 (한국어)": ["Read public ILO terms (Korean)", "查看公开 ILO 条款（韩语）", "公開ILO条件を読む（韓国語）", "Lire les conditions publiques de l’ILO (coréen)", "Читать открытые условия ILO (корейский)"],
  "참여금 배분": ["Allocation of contributions", "参与资金分配", "参加金の配分", "Répartition des apports", "Распределение взносов"],
  "신규 BOT ILO 납입금 기준: 시스템 운영자금 17.5% (추천 재원 포함), 준비금 및 기타 운용자금 82.5%. 82.5% 전체가 출금준비금인 것은 아닙니다.": ["New BOT ILO contributions: 17.5% for system operations (including referrals); 82.5% for reserves and other allocations. The full 82.5% is not a withdrawal reserve.", "新 BOT ILO 缴款：17.5% 用于系统运营（含推荐费用），82.5% 为准备金及其他运营资金。82.5% 并非全为提现准备金。", "新規BOT ILO払込額の17.5%はシステム運営費（紹介原資を含む）、82.5%は準備金とその他の運用資金です。82.5%の全額が出金準備金ではありません。", "Nouveaux apports ILO sur BOT : 17,5 % pour le fonctionnement (parrainage compris), 82,5 % pour les réserves et autres affectations. La totalité de ces 82,5 % ne constitue pas une réserve de retrait.", "Новые взносы ILO на BOT: 17,5% на работу системы (включая рекомендации), 82,5% в резервы и на другие цели. Не все 82,5% являются резервом для вывода."],
  "배분 내역 보기 (한국어)": ["Read allocation details (Korean)", "查看分配详情（韩语）", "配分の詳細を読む（韓国語）", "Lire le détail des affectations (coréen)", "Читать детали распределения (корейский)"],
  "아고라는 참여 자산별 권리와 회수 조건을 확인할 수 있는 기반을 만들고자 합니다. 이번 ILO에서 발행되는 USDR에는 USDT 자동 상환 기능이 없습니다.": ["Aegora aims to make asset rights and exit terms easy to check. USDR issued in this ILO cannot be automatically redeemed for USDT.", "Aegora 旨在让参与者查看各资产的权利和退出条件。本次 ILO 发行的 USDR 不支持自动赎回为 USDT。", "Aegoraは資産ごとの権利と回収条件を確認できる仕組みを目指します。今回のILOで発行されるUSDRはUSDTに自動償還できません。", "Aegora vise à rendre vérifiables les droits et les conditions de sortie. L’USDR émis lors de cet ILO ne peut pas être converti automatiquement en USDT.", "Aegora стремится сделать права и условия выхода понятными. Автоматический выкуп USDR этого ILO за USDT не предусмотрен."],

  "어느 체인에서 시작하든, 함께 모은 자금을 어디에 쓸지 참여자가 정하는 금융을 만듭니다.": ["Our goal is to let people choose how pooled funds are used, whichever chain they start on.", "我们的目标是让参与者从不同链加入，共同决定资金的用途。", "どのチェーンから参加しても、集めた資金の使い道を参加者が選べる金融を目指します。", "Notre objectif est de permettre aux participants de choisir comment utiliser les fonds communs, quelle que soit leur chaîne de départ.", "Наша цель — дать участникам возможность выбирать, куда направлять общие средства, независимо от сети входа."],
  "참여금 1,000 USDT의 쓰임": ["How a 1,000 USDT contribution is allocated", "1,000 USDT 参与资金的用途", "参加金1,000 USDTの内訳", "Répartition d’un apport de 1 000 USDT", "Как распределяется взнос в 1 000 USDT"],
  "출금준비금": ["Withdrawal reserve", "提现准备金", "出金準備金", "Réserve de retrait", "Резерв для вывода"],
  "운용자금": ["Operating capital", "运营资金", "運用資金", "Capital à investir", "Средства в управлении"],
  "마케팅·추천 재원": ["Marketing and referrals", "市场推广与推荐预算", "マーケティング・紹介原資", "Marketing et parrainage", "Маркетинг и рекомендации"],
  "신규 BOT ILO 정산 기준입니다. 출금에 쓸 준비금을 최소 27%로 유지하는 것이 목표이며, 실제 가용액과 담보 비율은 별도로 확인합니다. 10%는 현행 계약에서 추천 재원으로 배정합니다.": ["These figures apply to new BOT ILO settlement. The target is a withdrawal reserve of at least 27%. Available reserves and collateral coverage are verified separately. The current contract earmarks the 10% for referrals.", "以上是新 BOT ILO 的结算规则。提现准备金目标至少为 27%，可用余额与抵押覆盖率另行核实。现行合约将 10% 列为推荐预算。", "新規BOT ILOの精算基準です。出金準備金は最低27%の維持を目指し、利用可能額と担保比率は別途確認します。現行契約では10%を紹介原資に充てます。", "Ces chiffres concernent le règlement des nouveaux apports à l’ILO BOT. L’objectif de réserve de retrait est d’au moins 27 %. Le solde disponible et la couverture sont vérifiés séparément. Le contrat actuel affecte les 10 % au parrainage.", "Так распределяются новые взносы в ILO на BOT. Цель — поддерживать резерв для вывода на уровне не менее 27%. Доступный остаток и покрытие залогом проверяются отдельно. Действующий контракт выделяет 10% на рекомендации."],
  "기본 금리와 선택형 사업 참여": ["Base interest and optional projects", "基础利息与自选项目", "基本金利と選択制の事業参加", "Intérêt de base et projets au choix", "Базовые проценты и участие в проектах"],
  "설계안에서는 개별 사업을 선택하지 않은 사람에게 기본 금리 기준을 적용합니다. 사업에 참여하는 사람은 손실 가능성과 회수 조건을 먼저 보고, 해당 사업에서 비용을 뺀 실현이익을 약정에 따라 배분받습니다.": ["Under the proposed model, the base rate applies to people who opt out of individual projects. Those opting in review the risk of loss and exit terms, then share in realized profits after costs according to the project agreement.", "按设计，未选择具体项目的参与者适用基础利率。选择项目的人先了解亏损风险和退出条件，再按约定分享扣除成本后的已实现利润。", "個別事業に参加しない人には基本金利を適用する設計です。参加する人は損失リスクと回収条件を確認し、費用控除後の実現利益から契約に応じた分配を受けます。", "Le modèle proposé prévoit un taux de base pour ceux qui ne choisissent pas de projet. Les autres examinent le risque de perte et les conditions de sortie, puis partagent le bénéfice réalisé après frais selon l’accord du projet.", "По проекту базовая ставка применяется к тем, кто не выбирает отдельный проект. Его участники сначала оценивают риск убытков и условия выхода, а затем получают долю фактической прибыли после расходов по условиям соглашения."],
  "기본 이자의 재원": ["Funding for base interest", "基础利息的资金来源", "基本利息の原資", "Financement de l’intérêt de base", "Источники базовых процентов"],
  "바이비트와 BOT에서 실현한 운용 순수익을 재원 후보로 봅니다. BNB·POL 가입 대행은 받은 수수료에서 실제 대행 비용을 뺀 금액을 따로 집계합니다. 기본 이자의 지급 여부와 금액은 확인된 재원에 달려 있습니다.": ["Realized net returns from Bybit and BOT are potential funding sources. For BNB and POL enrollment, service fees are tracked net of actual processing costs. Base interest payments depend on verified funds.", "候选资金来源包括在 Bybit 和 BOT 上实现的运营净收益。BNB、POL 代办注册的服务费扣除实际成本后单独核算。基础利息的支付取决于已核实的资金。", "BybitとBOTでの運用による実現純益を原資候補とします。BNB・POLの登録代行は受取手数料から実費を差し引いて別途集計します。基本利息の支払いは確認できた原資によります。", "Les gains nets réalisés sur Bybit et BOT sont des sources envisagées. Les frais de service des inscriptions en BNB ou POL sont suivis après déduction des coûts réels. Le versement des intérêts dépend des fonds vérifiés.", "Возможные источники — реализованный чистый доход от операций на Bybit и BOT. Сервисные сборы за регистрацию в BNB и POL учитываются за вычетом фактических расходов. Выплата базовых процентов зависит от подтверждённых средств."],
  "DAO 투표와 내 자금의 선택": ["DAO voting and individual consent", "DAO 投票与个人选择", "DAO投票と個別の参加判断", "Vote de la DAO et choix individuel", "Голосование DAO и личный выбор"],
  "충분한 자금이 모이면 운용처와 회수 조건을 안건으로 공개하고 참여자가 투표하는 구조를 준비합니다. 안건이 통과돼도 해당 사업에 자금을 넣을지는 각자가 결정합니다.": ["Once enough funds are available, the plan is to put investment venues and exit terms to a participant vote. Each person chooses whether to commit funds to an approved project.", "资金达到要求后，计划公布资金用途和退出条件，由参与者投票。即使提案通过，是否实际投入仍由个人决定。", "十分な資金が集まった段階で、運用先と回収条件を議案として公表し、参加者が投票する仕組みを準備しています。可決後も資金を出すかは本人が選びます。", "Une fois les fonds suffisants, il est prévu de soumettre les placements et les conditions de sortie au vote. Chacun choisit ensuite de financer ou non un projet approuvé.", "Когда средств будет достаточно, направления вложений и условия выхода планируется выносить на голосование. После одобрения каждый сам решит, вкладываться ли в проект."],
  "호텔 건설에 참여한다면": ["A hotel construction proposal", "以酒店建设提案为例", "ホテル建設を例に", "Exemple d’un projet hôtelier", "Пример со строительством отеля"],
  "예를 들어 호텔 건설안을 검토할 때, 숙박 서비스나 회원권을 참여금액에 따라 제공하는 조건을 제안할 수 있습니다. 실제 참여를 받기 전에 제휴사, 이용 기간, 예약 제한과 공사 지연 시 처리 방식을 공개하는 구상입니다.": ["A hotel construction proposal could offer stays or membership benefits tied to the amount contributed. The plan is to disclose the partner, validity period, booking limits and arrangements for construction delays before accepting contributions.", "酒店建设提案可按参与金额设计住宿服务或会员权益。计划在接受出资前公布合作方、有效期、预订限制及工期延误的处理办法。", "ホテル建設案では参加額に応じた宿泊サービスや会員権を提案できます。募集前に提携先、利用期間、予約制限、工事遅延時の対応を公表する構想です。", "Un projet de construction hôtelière pourrait proposer des séjours ou une adhésion selon le montant engagé. Le partenaire, la durée de validité, les restrictions de réservation et le traitement des retards seraient publiés avant tout apport.", "В предложении о строительстве отеля можно предусмотреть проживание или клубное членство соразмерно взносу. До сбора средств планируется раскрыть партнёра, срок действия, ограничения бронирования и порядок действий при задержке стройки."],
  "BOT에서 회원으로 등록합니다. BNB 또는 POL로 가입 가스비를 결제할 수도 있습니다.": ["Membership is recorded on BOT. The enrollment gas can also be paid in BNB or POL.", "会员资格登记在 BOT 上，也可用 BNB 或 POL 支付注册所需燃料费。", "会員登録はBOT上で行います。登録ガス代はBNBまたはPOLでも支払えます。", "L’adhésion est enregistrée sur BOT. Les frais de gaz d’inscription peuvent aussi être réglés en BNB ou en POL.", "Членство регистрируется в BOT. Газ для регистрации можно оплатить в BNB или POL."],
  "현재 모집 화면에서 연결된 납입 경로는 BOT USDT입니다. BNB USDT와 Polygon USDC의 ILO 납입은 계약 연결을 준비하고 있습니다.": ["BOT USDT is the connected ILO contribution route. ILO contracts for BNB USDT and Polygon USDC are being prepared.", "当前已连接的 ILO 缴款路径为 BOT USDT。BNB USDT 和 Polygon USDC 的 ILO 合约仍在准备中。", "現在接続済みのILO払込経路はBOT USDTです。BNB USDTとPolygon USDCのILO契約は接続準備中です。", "Le versement ILO est connecté en USDT sur BOT. Les contrats pour les USDT sur BNB et les USDC sur Polygon sont en préparation.", "Для взносов ILO подключён USDT в сети BOT. Контракты для USDT в BNB и USDC в Polygon готовятся к подключению."],
  "자금 배분과 사업 참여 조건 읽기": ["Read the allocation and project terms", "阅读资金分配和项目参与条件", "資金配分と事業参加条件を読む", "Lire les conditions de répartition et de participation", "Условия распределения средств и участия"],
  "사전 납입 시작일 · 2026-12-06 · 정식 오픈 · 2026-12-14": ["Early payments from 2026-12-06 · Official opening 2026-12-14","提前认购起始日 2026-12-06 · 正式开放 2026-12-14","事前払込開始日 2026-12-06 · 正式オープン 2026-12-14","Début des versements anticipés le 06/12/2026 · Ouverture officielle le 14/12/2026","Начало предварительных взносов 06.12.2026 · Официальное открытие 14.12.2026"],
  "아고라 AI 앱 다운로드": ["Download Aegora AI app", "下载 Aegora AI 应用", "Aegora AIアプリをダウンロード", "Télécharger l’application Aegora AI", "Скачать приложение Aegora AI"],
  "Aegora 공동 적립 프로토콜의 참여 방법과 토큰 구조를 살펴보고 ILO와 대시보드를 이용하세요.": [
    "Explore Aegora’s collective savings protocol, token model, ILO and dashboard.",
    "了解 Aegora 共同储蓄协议的参与方式与代币结构，并访问 ILO 和仪表板。",
    "Aegoraの共同積立プロトコルへの参加方法とトークンの仕組みを確認し、ILOとダッシュボードをご利用ください。",
    "Découvrez le protocole d’épargne collective Aegora, ses jetons, son ILO et son tableau de bord.",
    "Узнайте, как устроен протокол совместных накоплений Aegora, его токены, ILO и панель управления."
  ],
  "Aegora · 함께 성장하는 프로토콜": [
    "Aegora · A protocol for growing together",
    "Aegora · 共同成长的协议",
    "Aegora · 共に成長するプロトコル",
    "Aegora · Un protocole pour grandir ensemble",
    "Aegora · Протокол для совместного развития"
  ],
  "본문으로 이동": [
    "Skip to content",
    "跳转到正文",
    "本文へ移動",
    "Aller au contenu",
    "Перейти к содержанию"
  ],
  "Aegora 홈": [
    "Aegora home",
    "Aegora 首页",
    "Aegora ホーム",
    "Accueil d’Aegora",
    "Главная Aegora"
  ],
  "주 메뉴": [
    "Main menu",
    "主菜单",
    "メインメニュー",
    "Menu principal",
    "Главное меню"
  ],
  "아고라 정신": [
    "The Aegora approach",
    "Aegora 理念",
    "Aegoraの理念",
    "L’approche Aegora",
    "Подход Aegora"
  ],
  "소개": [
    "About",
    "简介",
    "概要",
    "Présentation",
    "О протоколе"
  ],
  "생태계": [
    "Ecosystem",
    "生态系统",
    "エコシステム",
    "Écosystème",
    "Экосистема"
  ],
  "백서": [
    "Whitepaper",
    "白皮书",
    "ホワイトペーパー",
    "Livre blanc",
    "Белая книга"
  ],
  "지갑 연결 화면 열기": [
    "Open wallet connection screen",
    "打开钱包连接页面",
    "ウォレット接続画面を開く",
    "Ouvrir l’écran de connexion du portefeuille",
    "Открыть экран подключения кошелька"
  ],
  "지갑 연결": [
    "Connect wallet",
    "连接钱包",
    "ウォレットを接続",
    "Connecter un portefeuille",
    "Подключить кошелёк"
  ],
  "메뉴 열기 또는 닫기": [
    "Open or close menu",
    "打开或关闭菜单",
    "メニューを開閉",
    "Ouvrir ou fermer le menu",
    "Открыть или закрыть меню"
  ],
  "모바일 메뉴": [
    "Mobile menu",
    "移动端菜单",
    "モバイルメニュー",
    "Menu mobile",
    "Мобильное меню"
  ],
  "함께 모여,": [
    "Come together,",
    "汇聚在一起，",
    "共に集い、",
    "Se rassembler,",
    "Объединяемся,"
  ],
  "함께 만들고,": [
    "Build together,",
    "携手共建，",
    "共につくり、",
    "Construire ensemble,",
    "Создаём вместе,"
  ],
  "함께 성장하다": [
    "Grow together",
    "共同成长",
    "共に成長する",
    "Grandir ensemble",
    "Развиваемся вместе"
  ],
  "ILO 참여 조건 보기": [
    "View ILO terms",
    "查看 ILO 参与条件",
    "ILOの参加条件を見る",
    "Voir les conditions de l’ILO",
    "Условия участия в ILO"
  ],
  "대시보드 보기": [
    "Open dashboard",
    "打开仪表板",
    "ダッシュボードを見る",
    "Ouvrir le tableau de bord",
    "Открыть панель управления"
  ],
  "소개 덱 다운로드": [
    "Download overview (Korean)",
    "下载介绍资料（韩文）",
    "紹介資料をダウンロード（韓国語）",
    "Télécharger la présentation (en coréen)",
    "Скачать презентацию (на корейском)"
  ],
  "높은 수익률보다": [
    "Beyond high yields:",
    "相比追求高收益，",
    "高い利回りよりも",
    "Au-delà des hauts rendements :",
    "Вместо погони за доходностью:"
  ],
  "지속 가능한 운영을 먼저.": [
    "Sustainable operations come first.",
    "可持续运营优先。",
    "持続可能な運営を優先。",
    "Priorité à la pérennité des opérations.",
    "Устойчивость работы прежде всего."
  ],
  "아고라는 단기 유입을 위해 높은 리베이스를 약속하지 않습니다. 토큰 수량의 변화와 실제 운용 손익을 구분하고, 충분한 예탁자산과 회수 조건을 확인한 뒤 운용을 시작하는 것을 원칙으로 삼습니다.": [
    "Aegora does not promise high rebases to attract short-term inflows. Changes in token balances are distinct from actual gains or losses. Our principle is to begin deployment of funds only after checking that sufficient assets have been deposited and reviewing recovery conditions.",
    "Aegora 不以承诺高额余额调整来吸引短期资金流入。我们区分代币数量变化与实际运营损益，并以确认托管资产充足及资金回收条件后才开始运作为原则。",
    "Aegoraは短期的な資金流入のために高いリベース率を約束しません。トークン数量の変化と実際の運用損益を区別し、預託資産が十分であることと回収条件を確認してから運用を開始する方針です。",
    "Aegora ne promet pas de rebasages élevés pour attirer des capitaux à court terme. La variation du nombre de jetons est distincte des gains ou pertes réels. Notre principe est de ne commencer à engager des fonds qu’après avoir vérifié que les actifs confiés sont suffisants et examiné les conditions de récupération.",
    "Aegora не обещает высоких ставок ребейза ради краткосрочного притока средств. Изменение количества токенов не равно фактической прибыли или убытку. Планируется начинать размещение средств только после проверки достаточности внесённых активов и условий их возврата."
  ],
  "USDT·USDC·USD1 같은 달러 연동 자산과 XAUT·PAXG 같은 금 연동 자산이 일상에 더 가까워질 때를 내다봅니다. 아고라는 USDR를 통해 개인이 함께 적립하고 자신의 담보와 상환 조건을 확인할 수 있는 기반을 만들고자 합니다.": [
    "We anticipate wider use of dollar-linked assets such as USDT, USDC and USD1 and gold-linked assets such as XAUT and PAXG. With USDR, Aegora aims to enable people to save collectively and check their collateral and redemption terms.",
    "我们预见到 USDT、USDC、USD1 等美元挂钩资产和 XAUT、PAXG 等黄金挂钩资产将更贴近日常使用。Aegora 希望借助 USDR 为共同储蓄以及查询个人抵押品和赎回条件提供基础。",
    "USDT、USDC、USD1などの米ドル連動資産や、XAUT、PAXGなどの金連動資産が生活に浸透することを見据えています。AegoraはUSDRを通じ、共同で積み立て、自分の担保と償還条件を確認できる基盤づくりを目指します。",
    "Nous anticipons un usage plus courant des actifs liés au dollar, comme USDT, USDC et USD1, et à l’or, comme XAUT et PAXG. Avec USDR, Aegora vise à faciliter l’épargne collective et à permettre à chacun de vérifier ses garanties et ses conditions de remboursement.",
    "Мы ожидаем более широкого использования активов, привязанных к доллару (USDT, USDC, USD1) и золоту (XAUT, PAXG). С помощью USDR Aegora стремится создать основу для совместных накоплений и проверки собственного залога и условий погашения."
  ],
  "아고라는 대수의 법칙에서 꾸준히 쌓이는 경험의 가치를 봅니다. 여러 사람이 모이면 혼자서는 제안하기 어려운 조건도 함께 협의할 수 있습니다. 공동구매 할인이나 제휴 서비스 이용 혜택으로 그 힘을 참여자에게 돌려주는 것이 목표입니다.": [
    "Aegora draws on the idea that experience accumulates over time, as illustrated by the law of large numbers. Together, people can negotiate terms that are harder to secure alone. The goal is to pass these benefits on through group discounts and access to partner services.",
    "Aegora 重视大数定律所体现的持续积累经验的价值。多人可以共同协商个人难以提出的条件。我们希望通过团购折扣和合作服务权益，将这些好处回馈给参与者。",
    "Aegoraは、大数の法則に通じる着実な経験の積み重ねを大切にします。複数人であれば、個人では提案しにくい条件も交渉できます。共同購入の割引や提携サービスの利用特典を参加者に還元することが目標です。",
    "Aegora valorise l’expérience accumulée, comme l’illustre la loi des grands nombres. Ensemble, les participants peuvent négocier des conditions plus difficiles à obtenir seuls. L’objectif est de leur en faire bénéficier par des remises groupées ou des services partenaires.",
    "Aegora ценит постепенное накопление опыта, которое иллюстрирует закон больших чисел. Вместе проще договариваться об условиях, недоступных поодиночке. Цель — передавать эту выгоду участникам в виде групповых скидок и доступа к услугам партнёров."
  ],
  "금고는 스마트컨트랙트에 명시된 규칙으로 관리하는 것을 목표로 합니다. 검증 후 계약 주소와 관리자 권한을 공개하고, 멀티시그 권한 축소 또는 포기를 단계적으로 검토합니다. 이 계획은 이미 구현됐다는 뜻이 아닙니다.": [
    "The goal is to manage the vault under smart-contract rules. After verification, Aegora plans to publish contract addresses and administrator permissions and consider gradually reducing or relinquishing multisig powers. This has not yet been implemented.",
    "目标是按智能合约规则管理金库。验证后将公布合约地址及管理员权限，并逐步评估缩减或放弃多签权限。这些计划尚未实施。",
    "金庫をスマートコントラクトの規則に基づいて管理することを目指します。検証後にコントラクトアドレスと管理者権限を公開し、マルチシグ権限の縮小・放棄を段階的に検討します。これらは未実装の計画です。",
    "L’objectif est de gérer le coffre conformément aux règles des contrats intelligents. Après vérification, Aegora prévoit de publier les adresses des contrats et les droits d’administration, puis d’examiner la réduction ou l’abandon progressif des pouvoirs multisignatures. Ce plan n’est pas encore mis en œuvre.",
    "Цель — управлять хранилищем по правилам смарт-контрактов. После проверки планируется опубликовать адреса контрактов и права администраторов, затем рассмотреть поэтапное сокращение полномочий мультиподписи или отказ от них. Этот план ещё не реализован."
  ],
  "백서에서 운영 원칙 읽기": [
    "Read the operating principles (Korean)",
    "阅读运营原则（韩文）",
    "運営方針を読む（韓国語）",
    "Lire les principes d’exploitation (en coréen)",
    "Принципы работы (на корейском)"
  ],
  "참여 방법": [
    "How to participate",
    "参与方式",
    "参加方法",
    "Comment participer",
    "Как участвовать"
  ],
  "참여에 사용할 지갑을 연결하세요.": [
    "Connect the wallet you plan to use.",
    "连接用于参与的钱包。",
    "参加に使うウォレットを接続してください。",
    "Connectez le portefeuille que vous utiliserez.",
    "Подключите кошелёк для участия."
  ],
  "ILO 참여": [
    "Join the ILO",
    "参与 ILO",
    "ILOに参加",
    "Participer à l’ILO",
    "Участвовать в ILO"
  ],
  "네트워크와 참여 자산을 선택하세요.": [
    "Select a network and an asset.",
    "选择网络和参与资产。",
    "ネットワークと対象資産を選択してください。",
    "Sélectionnez un réseau et un actif.",
    "Выберите сеть и актив."
  ],
  "AGR 배정 확인": [
    "Review AGR allocation",
    "查看 AGR 分配",
    "AGRの割当を確認",
    "Vérifier l’allocation d’AGR",
    "Проверить распределение AGR"
  ],
  "입금 시 받을 USDR와 AGR를 확인하세요.": [
    "Check the USDR and AGR issued on deposit.",
    "查看入金时发放的 USDR 和 AGR。",
    "入金時に受け取るUSDRとAGRを確認します。",
    "Consultez les montants de USDR et AGR émis au versement.",
    "Посмотрите, сколько USDR и AGR будет зачислено."
  ],
  "아고라는 어떻게 작동하나요?": [
    "How does Aegora work?",
    "Aegora 如何运作？",
    "Aegoraの仕組み",
    "Comment fonctionne Aegora ?",
    "Как работает Aegora?"
  ],
  "투자 여부는 참여자가 직접 결정하며, 그 결정에 따른 손익은 참여자 본인에게 귀속됩니다. 투자 원금의 일부 또는 전부를 잃을 수 있습니다.": [
    "You decide whether to invest and bear the resulting gains or losses. You may lose some or all of your invested principal.",
    "参与者自行决定是否投资，并自行承担盈亏。投资本金可能部分或全部损失。",
    "投資の判断は参加者自身が行い、その損益は参加者に帰属します。投資元本の一部または全部を失う可能性があります。",
    "Vous décidez d’investir ou non et assumez les gains ou pertes qui en découlent. Vous pouvez perdre une partie ou la totalité de votre capital investi.",
    "Решение об инвестициях принимаете вы и сами несёте связанные с ним прибыли или убытки. Возможна частичная или полная потеря вложенных средств."
  ],
  "아고라는 커뮤니티를 위한 공동 적립 프로토콜입니다. 초기 유동성 모집에 참여하거나, 담보를 맡기고 그에 대한 권리를 토큰으로 보유하도록 설계했습니다.": [
    "Aegora is a collective savings protocol for communities. It is designed to let you participate in the initial liquidity offering or post collateral and hold the corresponding rights as tokens.",
    "Aegora 是面向社区的共同储蓄协议，旨在让用户参与初始流动性募集，或存入抵押品并以代币形式持有相应权利。",
    "Aegoraはコミュニティ向けの共同積立プロトコルです。初期流動性募集に参加するか、担保を預けて対応する権利をトークンとして保有する設計です。",
    "Aegora est un protocole d’épargne collective pour les communautés. Il permet, par sa conception, de participer à l’offre initiale de liquidité ou de déposer une garantie et de détenir les droits correspondants sous forme de jetons.",
    "Aegora — протокол совместных накоплений для сообществ. По его модели можно принять участие в первичном привлечении ликвидности или внести залог и получить связанные с ним права в виде токенов."
  ],
  "초기 유동성 모집": [
    "Initial liquidity offering",
    "初始流动性募集",
    "初期流動性募集",
    "Offre initiale de liquidité",
    "Первичное привлечение ликвидности"
  ],
  "참여 조건 보기": [
    "View participation terms",
    "查看参与条件",
    "参加条件を見る",
    "Voir les conditions de participation",
    "Условия участия"
  ],
  "담보 금고": [
    "Collateral vault",
    "抵押金库",
    "担保金庫",
    "Coffre de garantie",
    "Хранилище залога"
  ],
  "참여금 120 USDT당 출금준비금에 배정되는 금액은 32.4 USDT입니다.": [
    "Of each 120 USDT subscription, 32.4 USDT is allocated to the withdrawal reserve.",
    "每笔 120 USDT 的认购中有 32.4 USDT 划入提款准备金。",
    "参加額 120 USDT ごとに 32.4 USDT を出金準備金に配分します。",
    "Sur chaque souscription de 120 USDT, 32,4 USDT sont affectés à la réserve de retrait.",
    "Из каждого взноса в 120 USDT на резерв для вывода выделяется 32,4 USDT."
  ],
  "토큰 구조 보기": [
    "Explore the token model",
    "查看代币结构",
    "トークンの仕組みを見る",
    "Voir le modèle des jetons",
    "Модель токенов"
  ],
  "투자풀 운용과 담보": [
    "Investment pool and collateral",
    "投资池运营与抵押品",
    "投資プールの運用と担保",
    "Gestion du pool et garanties",
    "Управление пулом и обеспечение"
  ],
  "담보 비율 확인 중": [
    "Collateral ratio under review",
    "抵押比例待核实",
    "担保比率を確認中",
    "Ratio de garantie en cours de vérification",
    "Коэффициент обеспечения проверяется"
  ],
  "같은 기준일의 투자 원금과 인출 가능한 예치금을 대조합니다. 사업 담보는 처분 예상액에서 선순위 채권과 처분 비용을 뺀 뒤, 회수할 권리가 확인된 금액만 반영합니다. 대조를 마치면 기준일과 실측 비율을 함께 공개합니다.": [
    "We compare invested principal and withdrawable deposits on the same date. For business collateral, we subtract senior claims and disposal costs from estimated proceeds and count only amounts for which recovery rights are verified. After reconciliation, we will publish the observed ratio with its date.",
    "我们以同一基准日核对投资本金与可提取存款。企业抵押品按预计变现额扣除优先债权和处置成本后，仅计入已确认享有追偿权的金额。核对后将公布基准日和实测比例。",
    "同じ基準日の投資元本と引き出し可能な預託金を照合します。事業担保は処分見込額から優先債権と処分費用を引き、回収権が確認できた金額だけを計上します。照合後、基準日と実測比率を公開します。",
    "Nous comparons à la même date le capital investi et les dépôts pouvant être retirés. Pour les garanties d’entreprise, nous déduisons les créances prioritaires et les frais de cession du produit estimé, puis ne retenons que les montants dont le droit de recouvrement est vérifié. Nous publierons ensuite le ratio mesuré et sa date.",
    "На одну дату сверяются вложенный капитал и доступные к выводу средства. При оценке бизнес-залога из ожидаемой выручки вычитаются приоритетные требования и расходы на реализацию, а учитываются лишь суммы с подтверждённым правом взыскания. После сверки будут опубликованы дата и фактический коэффициент."
  ],
  "운용처로는 바이비트·바이낸스와 Polygon·BOT의 온체인 프로토콜을 검토하고 있습니다.": [
    "Bybit, Binance and on-chain protocols on Polygon and BOT are being evaluated as potential venues.",
    "正在评估 Bybit、Binance 及 Polygon、BOT 上的链上协议作为潜在运作渠道。",
    "運用先候補としてBybit、Binanceのほか、PolygonとBOT上のオンチェーンプロトコルを検討しています。",
    "Bybit, Binance et des protocoles sur Polygon et BOT sont étudiés comme options de placement.",
    "Bybit, Binance и ончейн-протоколы Polygon и BOT рассматриваются как возможные площадки."
  ],
  "백서에서 담보 평가 기준 보기": [
    "Read the collateral criteria (Korean)",
    "阅读抵押品评估标准（韩文）",
    "担保評価基準を読む（韓国語）",
    "Lire les critères d’évaluation des garanties (en coréen)",
    "Критерии оценки залога (на корейском)"
  ],
  "운용처의 위험 판단 기준": [
    "How we assess venue risk",
    "运作渠道风险评估标准",
    "運用先のリスク判断基準",
    "Évaluation des risques des plateformes",
    "Оценка рисков площадок"
  ],
  "자금을 어떻게 투자하고 회수할 수 있는지, 추가 자금을 어떤 조건에서 투입할 수 있는지 확인합니다. 세 가지 중 하나라도 방법을 확인할 수 없는 운용처는 위험 대상으로 분류합니다.": [
    "We check how funds can be invested and recovered and when additional funds can be committed. If any of these three processes cannot be verified, we classify the venue as risky.",
    "我们核实资金如何投入、如何收回，以及追加资金的条件。如其中任一项无法核实，即将该渠道列为风险对象。",
    "投資と回収の方法、追加資金を投入できる条件を確認します。いずれかが確認できない運用先はリスクのある対象と分類します。",
    "Nous vérifions comment les fonds peuvent être investis et récupérés, ainsi que les conditions d’un apport supplémentaire. Si l’un de ces trois points ne peut être vérifié, la plateforme est classée comme risquée.",
    "Проверяется, как вложить и вернуть средства и на каких условиях их можно довнести. Если хотя бы один из трёх процессов не подтверждён, площадка считается рискованной."
  ],
  "백서에서 운용 기준 보기": [
    "Read the operating criteria (Korean)",
    "阅读运营标准（韩文）",
    "運用基準を読む（韓国語）",
    "Lire les critères de gestion (en coréen)",
    "Критерии управления (на корейском)"
  ],
  "Aegora 생태계": [
    "Aegora ecosystem",
    "Aegora 生态系统",
    "Aegoraエコシステム",
    "Écosystème Aegora",
    "Экосистема Aegora"
  ],
  "토큰마다 보유자가 행사할 수 있는 권리가 다릅니다.": [
    "Each token grants its holder different rights.",
    "不同代币赋予持有人不同的权利。",
    "トークンごとに保有者が行使できる権利が異なります。",
    "Chaque jeton confère des droits différents à son détenteur.",
    "Каждый токен даёт держателю разные права."
  ],
  "프로토콜의 기본 자산": [
    "Base protocol asset",
    "协议基础资产",
    "プロトコルの基本資産",
    "Actif de base du protocole",
    "Базовый актив протокола"
  ],
  "초기 모집의 정산과 예치 보상에 쓰입니다.": [
    "Used for initial offering settlement and deposit rewards.",
    "用于初始募集结算和存入资产奖励。",
    "初期募集の精算と預託報酬に使われます。",
    "Sert au règlement de l’offre initiale et aux récompenses de dépôt.",
    "Используется для расчётов по первичному предложению и вознаграждений за внесённые активы."
  ],
  "참여금 정산 단위": [
    "Participation settlement unit",
    "参与结算单位",
    "参加額の精算単位",
    "Unité de règlement des souscriptions",
    "Расчётная единица взноса"
  ],
  "이번 참여로 발행된 USDR에는 USDT 자동 상환 기능이 없습니다.": [
    "USDR issued for this subscription has no automatic USDT redemption function.",
    "本次认购发行的 USDR 无自动赎回 USDT 功能。",
    "今回の参加で発行される USDR には USDT 自動償還機能がありません。",
    "Les USDR émis pour cette souscription ne permettent pas de remboursement automatique en USDT.",
    "Для выпущенных по этой подписке USDR автоматическое погашение в USDT не предусмотрено."
  ],
  "프로젝트별 참여 권리": [
    "Project-specific participation rights",
    "项目参与权",
    "プロジェクトごとの参加権",
    "Droits de participation par projet",
    "Права участия в отдельных проектах"
  ],
  "독립 프로젝트의 납입 시리즈와 만기를 기록합니다.": [
    "Records contribution series and maturities for independent projects.",
    "记录独立项目的缴款系列和到期日。",
    "独立したプロジェクトの払込シリーズと満期を記録します。",
    "Consigne les séries de versements et les échéances des projets indépendants.",
    "Фиксирует серии взносов и сроки погашения независимых проектов."
  ],
  "Aegora 기술 백서": [
    "Aegora technical whitepaper",
    "Aegora 技术白皮书",
    "Aegora技術ホワイトペーパー",
    "Livre blanc technique d’Aegora",
    "Техническая белая книга Aegora"
  ],
  "ILO 정산, 신규 운용금 배분, 수당과 투자 위험을 확인하세요.": [
    "Review ILO settlement, allocation of new funds, compensation and investment risks.",
    "查看 ILO 结算、新增运营资金的分配、报酬和投资风险。",
    "ILOの精算、新規運用資金の配分、報酬と投資リスクを確認できます。",
    "Consultez le règlement de l’ILO, l’affectation des nouveaux fonds, les rémunérations et les risques d’investissement.",
    "Сведения о расчётах ILO, распределении новых средств, вознаграждениях и инвестиционных рисках."
  ],
  "2026.12 · 한국어 · 웹 문서": [
    "2026.12 · Korean · Web document",
    "2026.12 · 韩文 · 网页文档",
    "2026.12 · 韓国語 · ウェブ文書",
    "2026.12 · Coréen · Document web",
    "2026.12 · Корейский · Веб-документ"
  ],
  "현재 백서 읽기": [
    "Read the current whitepaper (Korean)",
    "阅读当前白皮书（韩文）",
    "現行のホワイトペーパーを読む（韓国語）",
    "Lire le livre blanc actuel (en coréen)",
    "Читать действующую белую книгу (на корейском)"
  ],
  "소개 덱 PDF 다운로드": [
    "Download the overview PDF (Korean)",
    "下载介绍资料 PDF（韩文）",
    "紹介資料PDFをダウンロード（韓国語）",
    "Télécharger la présentation PDF (en coréen)",
    "Скачать PDF-презентацию (на корейском)"
  ],
  "백서 목록 보기": [
    "Browse whitepapers",
    "查看白皮书列表",
    "ホワイトペーパー一覧",
    "Voir les livres blancs",
    "Список белых книг"
  ],
  "하단 메뉴": [
    "Footer menu",
    "页脚菜单",
    "フッターメニュー",
    "Menu de pied de page",
    "Нижнее меню"
  ],
  "대시보드": [
    "Dashboard",
    "仪表板",
    "ダッシュボード",
    "Tableau de bord",
    "Панель управления"
  ]
};

const localeOptions = Object.freeze({
  ko: ['ko', '언어 선택'], en: ['en', 'Select language'], zh: ['zh-Hans', '选择语言'],
  ja: ['ja', '言語を選択'], fr: ['fr', 'Choisir la langue'], ru: ['ru', 'Выбрать язык']
});
const column = ['en', 'zh', 'ja', 'fr', 'ru'];
const storageKey = 'aegora.language';
const supported = code => Object.hasOwn(localeOptions, code);
const incoming = new URLSearchParams(location.search);
let saved;
try { saved = localStorage.getItem(storageKey); } catch {}
const requested = incoming.get('lang');
const current = supported(requested) ? requested : supported(saved) ? saved : 'ko';

const translate = value => {
  const core = value.trim();
  return Object.hasOwn(translations, core)
    ? value.replace(core, () => translations[core][column.indexOf(current)] ?? core)
    : value;
};
document.documentElement.lang = localeOptions[current][0];
if (current !== 'ko') {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.parentElement.closest('option,script,style')) node.nodeValue = translate(node.nodeValue);
  }
  for (const element of document.querySelectorAll('[aria-label],[title],meta[name="description"]')) {
    for (const attr of ['aria-label', 'title', 'content']) {
      if (element.hasAttribute(attr)) element.setAttribute(attr, translate(element.getAttribute(attr)));
    }
  }
  document.title = translate(document.title);
}

const selector = document.querySelector('[data-home-language]');
selector.value = current;
selector.setAttribute('aria-label', localeOptions[current][1]);
selector.hidden = false;
selector.addEventListener('change', () => {
  if (!supported(selector.value)) return;
  try { localStorage.setItem(storageKey, selector.value); } catch {}
  const next = new URL(location.href);
  next.searchParams.set('lang', selector.value);
  location.assign(next.href);
});

// Preserve a referral and locale without introducing duplicate parameters.
for (const link of document.querySelectorAll('[data-app-link], .home-brand-lockup')) {
  const target = new URL(link.href);
  if (target.pathname === '/ilo/' && current !== 'en'
      && document.documentElement.hasAttribute('data-localized-ilo-routes')) {
    target.pathname = '/' + current + '/ilo/';
  }
  if (incoming.has('ref')) target.searchParams.set('ref', incoming.get('ref'));
  if (current !== 'ko' || incoming.has('lang')) target.searchParams.set('lang', current);
  link.href = target.href;
}

const menu = document.querySelector('.mobile-menu');
document.addEventListener('click', event => {
  if (menu.open && (!menu.contains(event.target) || event.target.closest('a'))) menu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
