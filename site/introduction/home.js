'use strict';

const translations = {
  "Polygon 지갑 연결": ["Connect Polygon wallet", "连接 Polygon 钱包", "Polygon ウォレットを接続", "Connecter Polygon", "Подключить Polygon"],
  "Polygon 또는 BOT 지갑으로 연결하세요. 가입 가능 여부는 연결 후 확인할 수 있습니다.": ["Connect with Polygon or BOT to check enrollment availability.", "连接 Polygon 或 BOT 钱包，查看是否可以注册。", "Polygon または BOT で接続して登録状況を確認します。", "Connectez Polygon ou BOT pour vérifier les inscriptions.", "Подключите Polygon или BOT, чтобы проверить доступность регистрации."],
  "어느 체인에서 시작하든, 함께 모은 자금을 어디에 쓸지 참여자가 정하는 금융을 만듭니다.": ["Our goal is to let people choose how pooled funds are used, whichever chain they start on.", "我们的目标是让参与者从不同链加入，共同决定资金的用途。", "どのチェーンから参加しても、集めた資金の使い道を参加者が選べる金融を目指します。", "Notre objectif est de permettre aux participants de choisir comment utiliser les fonds communs, quelle que soit leur chaîne de départ.", "Наша цель — дать участникам возможность выбирать, куда направлять общие средства, независимо от сети входа."],
  "참여금 1,000 USDT의 쓰임": ["How a 1,000 USDT contribution is allocated", "1,000 USDT 参与资金的用途", "参加金1,000 USDTの内訳", "Répartition d’un apport de 1 000 USDT", "Как распределяется взнос в 1 000 USDT"],
  "출금준비금": ["Withdrawal reserve", "提现准备金", "出金準備金", "Réserve de retrait", "Резерв для вывода"],
  "운용자금": ["Operating capital", "运营资金", "運用資金", "Capital à investir", "Средства в управлении"],
  "마케팅·추천 재원": ["Marketing and referrals", "市场推广与推荐预算", "マーケティング・紹介原資", "Marketing et parrainage", "Маркетинг и рекомендации"],
  "신규 BOT ILO 정산 기준입니다. 출금에 쓸 준비금을 최소 27%로 유지하는 것이 목표이며, 실제 가용액과 담보 비율은 별도로 확인합니다. 10%는 현행 계약에서 추천 재원으로 배정합니다.": ["These figures apply to new BOT ILO settlement. The target is a withdrawal reserve of at least 27%. Available reserves and collateral coverage are verified separately. The current contract earmarks the 10% for referrals.", "以上是新 BOT ILO 的结算规则。提现准备金目标至少为 27%，可用余额与抵押覆盖率另行核实。现行合约将 10% 列为推荐预算。", "新規BOT ILOの精算基準です。出金準備金は最低27%の維持を目指し、利用可能額と担保比率は別途確認します。現行契約では10%を紹介原資に充てます。", "Ces chiffres concernent le règlement des nouveaux apports à l’ILO BOT. L’objectif de réserve de retrait est d’au moins 27 %. Le solde disponible et la couverture sont vérifiés séparément. Le contrat actuel affecte les 10 % au parrainage.", "Так распределяются новые взносы в ILO на BOT. Цель — поддерживать резерв для вывода на уровне не менее 27%. Доступный остаток и покрытие залогом проверяются отдельно. Действующий контракт выделяет 10% на рекомендации."],
  "기본 금리와 선택형 사업 참여": ["Base interest and optional projects", "基础利息与自选项目", "基本金利と選択制の事業参加", "Intérêt de base et projets au choix", "Базовые проценты и участие в проектах"],
  "설계안에서는 개별 사업을 선택하지 않은 사람에게 기본 금리 기준을 적용합니다. 사업에 참여하는 사람은 손실 가능성과 회수 조건을 먼저 보고, 해당 사업에서 비용을 뺀 실현이익을 약정에 따라 배분받습니다.": ["Under the proposed model, the base rate applies to people who opt out of individual projects. Those opting in review the risk of loss and exit terms, then share in realized profits after costs according to the project agreement.", "按设计，未选择具体项目的参与者适用基础利率。选择项目的人先了解亏损风险和退出条件，再按约定分享扣除成本后的已实现利润。", "個別事業に参加しない人には基本金利を適用する設計です。参加する人は損失リスクと回収条件を確認し、費用控除後の実現利益から契約に応じた分配を受けます。", "Le modèle proposé prévoit un taux de base pour ceux qui ne choisissent pas de projet. Les autres examinent le risque de perte et les conditions de sortie, puis partagent le bénéfice réalisé après frais selon l’accord du projet.", "По проекту базовая ставка применяется к тем, кто не выбирает отдельный проект. Его участники сначала оценивают риск убытков и условия выхода, а затем получают долю фактической прибыли после расходов по условиям соглашения."],
  "기본 이자의 재원": ["Funding for base interest", "基础利息的资金来源", "基本利息の原資", "Financement de l’intérêt de base", "Источники базовых процентов"],
  "DAO 투표와 내 자금의 선택": ["DAO voting and individual consent", "DAO 投票与个人选择", "DAO投票と個別の参加判断", "Vote de la DAO et choix individuel", "Голосование DAO и личный выбор"],
  "충분한 자금이 모이면 운용처와 회수 조건을 안건으로 공개하고 참여자가 투표하는 구조를 준비합니다. 안건이 통과돼도 해당 사업에 자금을 넣을지는 각자가 결정합니다.": ["Once enough funds are available, the plan is to put investment venues and exit terms to a participant vote. Each person chooses whether to commit funds to an approved project.", "资金达到要求后，计划公布资金用途和退出条件，由参与者投票。即使提案通过，是否实际投入仍由个人决定。", "十分な資金が集まった段階で、運用先と回収条件を議案として公表し、参加者が投票する仕組みを準備しています。可決後も資金を出すかは本人が選びます。", "Une fois les fonds suffisants, il est prévu de soumettre les placements et les conditions de sortie au vote. Chacun choisit ensuite de financer ou non un projet approuvé.", "Когда средств будет достаточно, направления вложений и условия выхода планируется выносить на голосование. После одобрения каждый сам решит, вкладываться ли в проект."],
  "호텔 건설에 참여한다면": ["A hotel construction proposal", "以酒店建设提案为例", "ホテル建設を例に", "Exemple d’un projet hôtelier", "Пример со строительством отеля"],
  "예를 들어 호텔 건설안을 검토할 때, 숙박 서비스나 회원권을 참여금액에 따라 제공하는 조건을 제안할 수 있습니다. 실제 참여를 받기 전에 제휴사, 이용 기간, 예약 제한과 공사 지연 시 처리 방식을 공개하는 구상입니다.": ["A hotel construction proposal could offer stays or membership benefits tied to the amount contributed. The plan is to disclose the partner, validity period, booking limits and arrangements for construction delays before accepting contributions.", "酒店建设提案可按参与金额设计住宿服务或会员权益。计划在接受出资前公布合作方、有效期、预订限制及工期延误的处理办法。", "ホテル建設案では参加額に応じた宿泊サービスや会員権を提案できます。募集前に提携先、利用期間、予約制限、工事遅延時の対応を公表する構想です。", "Un projet de construction hôtelière pourrait proposer des séjours ou une adhésion selon le montant engagé. Le partenaire, la durée de validité, les restrictions de réservation et le traitement des retards seraient publiés avant tout apport.", "В предложении о строительстве отеля можно предусмотреть проживание или клубное членство соразмерно взносу. До сбора средств планируется раскрыть партнёра, срок действия, ограничения бронирования и порядок действий при задержке стройки."],
  "현재는 Polygon 네이티브 USDC 기준으로 예상 수량만 계산할 수 있습니다. 금고 검증 전에는 송금하지 마세요.": [
    "Currently you can only estimate amounts using native USDC on Polygon. Do not send funds before vault verification.",
    "目前只能按 Polygon 原生 USDC 估算数量。金库验证完成前请勿转账。",
    "現在は Polygon のネイティブ USDC に基づく試算のみ可能です。金庫の検証が終わるまで送金しないでください。",
    "Pour le moment, seul le calcul des montants estimés en USDC natif sur Polygon est disponible. N’envoyez pas de fonds avant la vérification du coffre.",
    "Сейчас доступен только расчёт на основе нативного USDC в сети Polygon. Не переводите средства до проверки хранилища."
  ],
  "자금 배분과 사업 참여 조건 읽기": ["Read the allocation and project terms", "阅读资金分配和项目参与条件", "資金配分と事業参加条件を読む", "Lire les conditions de répartition et de participation", "Условия распределения средств и участия"],
  "신규 납입 준비 중": [
    "Deposits are not open yet",
    "新入金暂未开放",
    "新規入金の準備中",
    "Ouverture des versements en préparation",
    "Приём взносов готовится к открытию"
  ],
  "아고라 AI 앱 다운로드": ["Download Aegora AI app", "下载 Aegora AI 应用", "Aegora AIアプリをダウンロード", "Télécharger l’application Aegora AI", "Скачать приложение Aegora AI"],
  "아고라의 POL·BNB·BOT 담보금 분산 예치 계획과 참여 방법, 토큰 구조를 확인하세요.": [
    "Explore Aegora’s plan to distribute collateral across POL, BNB and BOT, how to participate and how the tokens work.",
    "了解 Aegora 在 POL、BNB 和 BOT 三条链上分散存放抵押资金的计划、参与方式及代币结构。",
    "Aegora が POL・BNB・BOT に担保資金を分散して預ける計画、参加方法、トークンの仕組みをご覧ください。",
    "Découvrez le projet d’Aegora de répartir les garanties entre POL, BNB et BOT, les modalités de participation et le fonctionnement des jetons.",
    "Узнайте, как Aegora планирует распределить обеспечение между сетями POL, BNB и BOT, как участвовать и как устроены токены."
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
  "ILO 미리보기": ["ILO preview", "预览 ILO", "ILO プレビュー", "Aperçu ILO", "Просмотр ILO"],
  "현재 납입 가능 여부를 확인하세요.": [
    "Check whether deposits are open.",
    "查看当前是否开放入金。",
    "入金の受付状況を確認できます。",
    "Vérifiez si les versements sont ouverts.",
    "Проверьте, открыт ли приём взносов."
  ],
  "AGR 배정 확인": [
    "Review AGR allocation",
    "查看 AGR 分配",
    "AGRの割当を確認",
    "Vérifier l’allocation d’AGR",
    "Проверить распределение AGR"
  ],
  "예상 USDR와 AGR 수량을 계산해 보세요.": ["Estimate USDR and AGR amounts.", "计算预计的 USDR 和 AGR 数量。", "USDR と AGR の見込み数量を計算できます。", "Estimez les montants en USDR et en AGR.", "Рассчитайте ожидаемое количество USDR и AGR."],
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
  "아고라는 커뮤니티를 위한 공동 적립 프로토콜입니다. 담보금을 안전하게 보관하기 위해 POL·BNB·BOT 세 체인의 금고에 나누어 예치할 계획입니다.": [
    "Aegora is a community savings protocol. To help safeguard collateral, Aegora plans to distribute it across vaults on three networks, POL, BNB and BOT.",
    "Aegora 是面向社区的共同储蓄协议。为妥善保管抵押资金，Aegora 计划将其分散存入 POL、BNB 和 BOT 三条链上的金库。",
    "Aegora はコミュニティのための共同積立プロトコルです。担保資金を安全に保管するため、POL・BNB・BOT の3つのチェーンの金庫に分けて預ける計画です。",
    "Aegora est un protocole d’épargne collective. Pour mieux protéger les garanties, Aegora prévoit de les répartir dans des coffres sur les trois réseaux POL, BNB et BOT.",
    "Aegora — протокол совместных накоплений. Для защиты залоговых средств Aegora планирует распределить их между хранилищами в трёх сетях — POL, BNB и BOT."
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
  "담보금 분산 예치": [
    "Distributing collateral",
    "抵押资金分散存放",
    "担保資金の分散保管",
    "Répartition des garanties",
    "Распределение обеспечения"
  ],
  "한 체인에서 출금이 지연될 때 담보금 전체가 묶일 위험을 줄이는 것이 목표입니다. 체인별 금고 주소와 인출 권한, 실제 출금 가능액을 확인할 계획입니다.": [
    "The aim is to limit how much collateral a withdrawal delay on one chain could affect. We plan to verify each vault’s address, withdrawal permissions and available balance.",
    "分散存放旨在降低单条链提现延迟影响全部抵押资金的风险。我们计划逐链核实金库地址、提现权限和实际可提取金额。",
    "一つのチェーンで出金が遅れた際に、担保資金全体に影響が及ぶリスクを抑えることが目的です。各チェーンの金庫のアドレス、出金権限、実際に引き出せる金額を確認する予定です。",
    "L’objectif est de limiter le risque qu’un retard de retrait sur un réseau bloque toutes les garanties. Nous prévoyons de vérifier l’adresse de chaque coffre, les droits de retrait et le montant disponible.",
    "Цель — снизить риск блокировки всего обеспечения при задержке вывода в одной сети. Для каждого хранилища планируется проверять адрес, права на вывод и доступную сумму."
  ],
  "백서에서 예치 계획 보기": [
    "Read the custody plan",
    "查看白皮书中的保管计划",
    "ホワイトペーパーで保管計画を確認",
    "Lire le plan de conservation",
    "План хранения в белой книге"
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
  "기존 BOT ILO 계약에서 발행하는 USDR에는 USDT 자동 상환 기능이 없습니다.": ["USDR issued under the existing BOT ILO contract has no automatic USDT redemption.", "原 BOT ILO 合约发行的 USDR 无法自动兑回 USDT。", "既存の BOT ILO コントラクトで発行する USDR には USDT の自動償還機能はありません。", "Les USDR du contrat ILO BOT existant ne permettent pas de remboursement automatique en USDT.", "USDR, выпущенные по действующему контракту BOT ILO, не предусматривают автоматического погашения в USDT."],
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
  "담보금 분산 예치 계획과 ILO 정산, 자금 배분, 수당 및 투자 위험을 확인하세요.": [
    "Review the collateral custody plan, ILO settlement, fund allocation, rewards and investment risks.",
    "查看抵押资金分散存放计划、ILO 结算、资金分配、奖励及投资风险。",
    "担保資金の分散保管計画、ILO 精算、資金配分、報酬、投資リスクを確認できます。",
    "Découvrez la répartition prévue des garanties, le règlement de l’ILO, l’affectation des fonds, les rémunérations et les risques.",
    "Изучите план распределения обеспечения, расчёты по ILO, распределение средств, вознаграждения и инвестиционные риски."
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
  for (const key of ['ref','recommId','sig','chain']) {
    if (!incoming.has(key)) continue;
    target.searchParams.delete(key);
    for (const value of incoming.getAll(key)) target.searchParams.append(key,value);
  }
  if (target.pathname==='/membership/' && !incoming.has('chain') &&
      (incoming.has('ref') || incoming.has('recommId'))) target.searchParams.delete('chain');
  if (current !== 'ko' || incoming.has('lang')) target.searchParams.set('lang', current);
  if (target.pathname==='/membership/' && link.matches('.hero-actions .primary')) {
    // Older signed invitations predate chain selection and belong to BOT.
    const id = target.searchParams.get('chain') || '677';
    const network = id==='56' ? 'BNB' : id==='677' ? 'BOT' : 'Polygon';
    const directed = incoming.has('chain') || incoming.has('ref') || incoming.has('recommId');
    link.textContent = directed ? translate('Polygon 지갑 연결').replace('Polygon', network) : translate('지갑 연결');
  }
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
