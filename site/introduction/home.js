'use strict';

const translations = {
  "Polygon이나 BOT에서 가입할 수 있습니다. 가입만으로는 납입이나 스테이킹이 진행되지 않습니다.": ["Register on Polygon or BOT. Registration alone does not deposit or stake funds.", "可在 Polygon 或 BOT 注册。仅注册不会缴款或质押。", "PolygonまたはBOTで会員登録できます。登録だけでは入金やステーキングは行われません。", "Inscrivez-vous sur Polygon ou BOT. L’inscription seule ne déclenche aucun dépôt ni staking.", "Зарегистрируйтесь в сети Polygon или BOT. Сама регистрация не приводит к внесению средств или стейкингу."],
  "기존 BOT ILO에서 120 USDT를 납입한 경우 발행량은 108 USDR와 20 AGR입니다. 정산 시 출금준비금에 32.4 USDT를 배정합니다.": ["Under the original BOT ILO, a 120 USDT deposit issued 108 USDR and 20 AGR. At settlement, 32.4 USDT goes to the withdrawal reserve.", "按原 BOT ILO 规则，缴纳 120 USDT 可获得 108 USDR 和 20 AGR。结算时，32.4 USDT 划入提现准备金。", "従来のBOT ILOでは、120 USDTの入金に対して108 USDRと20 AGRを発行し、精算時に32.4 USDTを出金準備金に充てます。", "Dans le cadre de l’ILO initiale sur BOT, un dépôt de 120 USDT donnait droit à 108 USDR et 20 AGR. Au règlement, 32,4 USDT alimentent la réserve de retrait.", "По прежним условиям ILO в сети BOT за взнос в 120 USDT начислялись 108 USDR и 20 AGR. При расчёте в резерв для вывода направляется 32,4 USDT."],
  "사이트에서 신규 납입과 이를 위한 USDT 승인을 일시 중단했습니다.": ["The site has paused new deposits and the USDT approvals required for them.", "网站已暂停新缴款及相关的 USDT 授权。", "サイトでは新規入金とそのためのUSDT承認を一時停止しています。", "Le site a suspendu les nouveaux dépôts et les autorisations USDT correspondantes.", "На сайте приостановлены новые взносы и связанные с ними разрешения на списание USDT."],
  "아고라 AI 앱 다운로드": ["Download Aegora AI app", "下载 Aegora AI 应用", "Aegora AIアプリをダウンロード", "Télécharger l’application Aegora AI", "Скачать приложение Aegora AI"],
  "아고라의 가입 방법과 BOT ILO 현황을 확인하고, Polygon V2 검토안에서 내 자금이 어떻게 보관·운용되는지 살펴보세요.": [
    "Learn how to join Aegora, check the BOT ILO status and explore how the Polygon V2 proposal would hold and allocate your funds.",
    "了解如何加入 Aegora，查看 BOT ILO 状态，并了解 Polygon V2 提案中的资金保管和运用方式。",
    "Aegoraへの登録方法とBOT ILOの状況を確認し、Polygon V2案での資金の保管・運用方法をご覧ください。",
    "Découvrez comment rejoindre Aegora, consultez l’état de l’ILO sur BOT et explorez les règles de conservation et de gestion proposées pour Polygon V2.",
    "Узнайте, как вступить в Aegora, проверьте статус ILO в сети BOT и изучите предложенные правила хранения и размещения средств в Polygon V2."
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
  "대시보드 보기": [
    "Open dashboard",
    "打开仪表板",
    "ダッシュボードを見る",
    "Ouvrir le tableau de bord",
    "Открыть панель управления"
  ],
  "소개 덱 다운로드": [
    "Download deck (KO)",
    "下载介绍材料（韩文）",
    "紹介資料をダウンロード（韓国語）",
    "Présentation (coréen)",
    "Презентация (кор.)"
  ],
  "함께 모으고,": [
    "We pool funds.",
    "共同积累，",
    "一緒に積み立て、",
    "Épargner ensemble,",
    "Копим вместе."
  ],
  "각자 선택합니다.": [
    "You choose how to participate.",
    "自主选择。",
    "参加は自分で決める。",
    "décider pour soi.",
    "Решаем каждый за себя."
  ],
  "아고라는 여러 사람이 자산을 함께 모으는 프로토콜입니다. 회원들의 수요를 모아 공동구매나 제휴 서비스의 조건을 협의하는 것이 목표입니다.": [
    "Aegora is a protocol for pooling funds. We aim to bring members’ demand together to negotiate terms for group purchases and partner services.",
    "Aegora 是一个共同积累资产的协议。我们希望汇集会员需求，协商团购和合作服务的条件。",
    "Aegoraは共同で資産を積み立てるプロトコルです。会員の需要をまとめ、共同購入や提携サービスの条件を交渉することを目指します。",
    "Aegora est un protocole de mise en commun de fonds. L’objectif est de regrouper les besoins des membres pour négocier les conditions d’achats groupés et de services partenaires.",
    "Aegora — протокол для совместного накопления средств. Мы хотим объединить спрос участников, чтобы договариваться об условиях совместных закупок и услуг партнёров."
  ],
  "지금은 Polygon과 BOT에서 회원 가입을 할 수 있습니다. BOT의 신규 납입은 일시 중단됐고, Polygon과 BNB에서는 아직 납입을 받지 않습니다.": [
    "Registration is open on Polygon and BOT. New deposits are paused on BOT and have yet to open on Polygon and BNB.",
    "Polygon 和 BOT 均可注册。BOT 已暂停新缴款，Polygon 和 BNB 尚未开放缴款。",
    "PolygonとBOTで会員登録を受け付けています。BOTは新規入金を一時停止中で、PolygonとBNBは入金開始前です。",
    "Les inscriptions sont ouvertes sur Polygon et BOT. Les nouveaux dépôts sont suspendus sur BOT et ne sont pas encore ouverts sur Polygon et BNB.",
    "Зарегистрироваться можно в сетях Polygon и BOT. Новые взносы в сети BOT временно приостановлены, а в сетях Polygon и BNB приём средств ещё не начался."
  ],
  "Polygon V2는 미리보기 단계입니다. 예시 금액을 바꿔 가며 금고에 남는 금액과 외부에서 운용할 금액을 비교해 보세요.": [
    "Polygon V2 is a preview. Change the sample amount to compare how much would stay in the vault and how much would be invested externally.",
    "Polygon V2 目前仅供预览。调整示例金额，即可比较金库留存和外部投资的金额。",
    "Polygon V2はプレビュー段階です。試算額を変えて、金庫に残る額と外部で運用する額を比較できます。",
    "Polygon V2 est en démonstration. Faites varier le montant pour comparer la part qui resterait dans le coffre et celle qui serait investie à l’extérieur.",
    "Polygon V2 доступна в режиме предварительного просмотра. Измените сумму примера и сравните, сколько останется в хранилище и сколько будет инвестировано вне его."
  ],
  "V2 검토안에서는 DAO가 운용 안건을 가결해도 본인이 동의한 금액만 운용 대상이 됩니다.": [
    "Under the V2 proposal, even after a DAO vote passes, only the amount you agree to commit is eligible for investment.",
    "根据 V2 提案，即使 DAO 投票通过，也只有您同意投入的金额才可用于投资。",
    "V2案では、DAOが運用案を可決しても、本人が同意した金額だけが運用対象になります。",
    "Selon le projet V2, même après un vote favorable de la DAO, seul le montant que vous acceptez d’engager peut être investi.",
    "По проекту V2 даже после одобрения предложения со стороны DAO инвестировать можно только согласованную с вами сумму."
  ],
  "백서에서 운영 원칙 읽기": [
    "Read the operating principles (Korean)",
    "阅读运营原则（韩文）",
    "運営方針を読む（韓国語）",
    "Lire les principes d’exploitation (en coréen)",
    "Принципы работы (на корейском)"
  ],
  "아고라의 개발 방식": [
    "How we build Aegora",
    "我们如何开发 Aegora",
    "Aegoraの開発体制",
    "Comment nous développons Aegora",
    "Как мы создаём Aegora"
  ],
  "AI가 개발을 이끌고,": [
    "AI leads development.",
    "AI 主导开发，",
    "AIが開発を主導し、",
    "L’IA pilote le développement.",
    "ИИ ведёт разработку."
  ],
  "사람이 방향을 정합니다.": [
    "People set the direction.",
    "人来决定方向。",
    "人が方針を決めます。",
    "L’équipe fixe le cap.",
    "Люди задают направление."
  ],
  "아고라의 AI는 회원이 겪는 문제를 꾸준히 찾아 코드를 고칩니다. 예를 들어 모바일에서 지갑 인증을 마친 뒤 원래 보던 화면으로 돌아오는지 확인합니다.": [
    "Aegora’s AI regularly looks for problems members encounter and fixes the code. For example, it checks whether members return to the same screen after verifying their wallet on a phone.",
    "Aegora 的 AI 持续查找会员遇到的问题并修复代码。例如，它会检查会员在手机上完成钱包验证后能否返回原来的页面。",
    "AegoraのAIは、会員が利用中に遭遇する問題を継続的に調べ、コードを修正します。例えば、スマートフォンでウォレット認証を終えた後、元の画面に戻れるかを確認します。",
    "L’IA d’Aegora recherche régulièrement les problèmes que rencontrent les membres et corrige le code. Elle vérifie par exemple si, sur mobile, le membre retrouve le même écran après avoir authentifié son portefeuille.",
    "ИИ Aegora регулярно выявляет проблемы, с которыми сталкиваются участники, и исправляет код. Например, он проверяет, возвращается ли пользователь на прежний экран после подтверждения кошелька на телефоне."
  ],
  "AI는 같은 오류가 되풀이되지 않도록 테스트를 추가하고 결과를 기록합니다. 운영팀은 수정안을 검토하고 서비스에 반영할지 결정합니다.": [
    "AI adds tests to catch recurring bugs and records the results. The team reviews each proposed fix and decides whether to release it.",
    "AI 会添加测试以防同类错误再次出现，并记录结果。运营团队审核修复方案并决定是否上线。",
    "AIは再発を検知するためのテストを追加し、結果を記録します。運営チームが修正案を確認し、サービスへの反映を判断します。",
    "L’IA ajoute des tests pour détecter les régressions et consigne les résultats. L’équipe examine chaque correctif et décide de sa mise en ligne.",
    "ИИ добавляет тесты для выявления повторных ошибок и записывает результаты. Команда проверяет предложенные исправления и решает, выпускать ли их."
  ],
  "백서에서 AI 개발 과정 읽기": [
    "Read about AI development in the whitepaper (Korean)",
    "阅读白皮书中的 AI 开发流程（韩文）",
    "ホワイトペーパーでAIの開発手順を読む（韓国語）",
    "Voir le rôle de l’IA dans le livre blanc (en coréen)",
    "Разработка с ИИ в техническом документе (на корейском)"
  ],
  "지금 할 수 있는 일": [
    "What you can do today",
    "当前可用功能",
    "今できること",
    "Ce que vous pouvez faire aujourd’hui",
    "Что доступно сейчас"
  ],
  "ILO 현황 보기": [
    "Check ILO status",
    "查看 ILO 状态",
    "ILOの状況を確認",
    "État de l’ILO",
    "Статус ILO"
  ],
  "기존 BOT 납입 내역과 청구·환급 가능 여부를 확인하세요.": [
    "Review past BOT deposits and check eligibility for claims and refunds.",
    "查看已有 BOT 缴款记录及领取、退款资格。",
    "過去のBOT入金履歴と受け取り・返金の可否を確認できます。",
    "Consultez vos dépôts sur BOT et vos droits au versement ou au remboursement.",
    "Проверьте историю взносов в сети BOT и возможность получения выплат или возврата средств."
  ],
  "BOT 발행 기준 보기": [
    "BOT token amounts",
    "查看 BOT 发行规则",
    "BOTの発行基準",
    "Émission sur BOT",
    "Выпуск токенов в BOT"
  ],
  "기존 ILO의 USDR·AGR 발행량과 출금준비금 예시를 확인하세요.": [
    "See an example of USDR and AGR issuance and the withdrawal reserve under the original ILO.",
    "查看原 ILO 的 USDR、AGR 发行量及提现准备金示例。",
    "従来のILOにおけるUSDR・AGR発行量と出金準備金の例をご覧ください。",
    "Consultez un exemple d’émission d’USDR et d’AGR et de réserve de retrait pour l’ILO initiale.",
    "Посмотрите пример расчёта выпуска USDR и AGR и резерва для вывода по прежним условиям ILO."
  ],
  "기존 BOT와 Polygon V2는 어떻게 다른가요?": [
    "How does Polygon V2 differ from the original BOT ILO?",
    "Polygon V2 与原 BOT ILO 有何不同？",
    "従来のBOT ILOとPolygon V2の違いは？",
    "Qu’est-ce qui distingue Polygon V2 de l’ILO initiale sur BOT ?",
    "Чем Polygon V2 отличается от прежней ILO в сети BOT?"
  ],
  "투자 여부는 참여자가 직접 결정하며, 그 결정에 따른 손익은 참여자 본인에게 귀속됩니다. 투자 원금의 일부 또는 전부를 잃을 수 있습니다.": [
    "You decide whether to invest and bear the resulting gains or losses. You may lose some or all of your invested principal.",
    "参与者自行决定是否投资，并自行承担盈亏。投资本金可能部分或全部损失。",
    "投資の判断は参加者自身が行い、その損益は参加者に帰属します。投資元本の一部または全部を失う可能性があります。",
    "Vous décidez d’investir ou non et assumez les gains ou pertes qui en découlent. Vous pouvez perdre une partie ou la totalité de votre capital investi.",
    "Решение об инвестициях принимаете вы и сами несёте связанные с ним прибыли или убытки. Возможна частичная или полная потеря вложенных средств."
  ],
  "기존 BOT는 USDT, Polygon V2 검토안은 네이티브 USDC를 기준으로 합니다. V2 조건은 기존 BOT 납입에 소급 적용되지 않습니다.": [
    "The original BOT ILO uses USDT. The Polygon V2 proposal uses native USDC. Existing BOT deposits keep their original terms.",
    "原 BOT ILO 使用 USDT，Polygon V2 提案使用原生 USDC。已有 BOT 缴款仍适用原规则。",
    "従来のBOT ILOはUSDT、Polygon V2案はネイティブUSDCを使います。既存のBOT入金には従来の条件が適用されます。",
    "L’ILO initiale sur BOT utilise l’USDT. Le projet Polygon V2 prévoit l’USDC natif. Les dépôts existants sur BOT conservent leurs conditions d’origine.",
    "В прежней ILO в сети BOT используется USDT. Проект Polygon V2 предусматривает нативный USDC. Для прежних взносов в BOT сохраняются исходные условия."
  ],
  "기존 BOT ILO": [
    "Original BOT ILO",
    "原 BOT ILO",
    "従来のBOT ILO",
    "ILO initiale sur BOT",
    "Прежняя ILO в BOT"
  ],
  "기존 ILO 조건 보기": [
    "Review original ILO terms",
    "查看原 ILO 条件",
    "従来のILO条件を確認",
    "Conditions de l’ILO initiale",
    "Прежние условия ILO"
  ],
  "Polygon V2 미리보기": [
    "Polygon V2 preview",
    "Polygon V2 预览",
    "Polygon V2プレビュー",
    "Aperçu de Polygon V2",
    "Предпросмотр Polygon V2"
  ],
  "120 USDC를 납입한다고 가정하면 추천 재원 공제 없이 120 USDR와 120 AGR를 발행하고, 120 USDC 전액을 금고에 보관합니다.": [
    "A sample deposit of 120 USDC would issue 120 USDR and 120 AGR. The full 120 USDC would go into the vault without any referral deduction.",
    "假设缴纳 120 USDC，将发行 120 USDR 和 120 AGR。120 USDC 全额存入金库，不扣除推荐费用。",
    "120 USDCを入金する例では、120 USDRと120 AGRを発行します。紹介報酬分を差し引かず、120 USDC全額を金庫で保管します。",
    "Pour un dépôt simulé de 120 USDC, le protocole émettrait 120 USDR et 120 AGR. Les 120 USDC resteraient dans le coffre, sans prélèvement pour le parrainage.",
    "При условном взносе в 120 USDC протокол выпустил бы 120 USDR и 120 AGR. Все 120 USDC поступили бы в хранилище без отчислений за приглашения."
  ],
  "토큰 구조 보기": [
    "Explore the token model",
    "查看代币结构",
    "トークンの仕組みを見る",
    "Voir le modèle des jetons",
    "Модель токенов"
  ],
  "V2에서 운용을 시작하는 조건": [
    "When V2 funds could be invested",
    "V2 启动投资的条件",
    "V2で運用を始める条件",
    "Conditions d’investissement en V2",
    "Условия начала инвестирования в V2"
  ],
  "초기 금고 보관 100%": [
    "Initially, 100% stays in the vault",
    "初始金库留存 100%",
    "当初は100%を金庫で保管",
    "Au départ, 100 % dans le coffre",
    "Изначально 100 % в хранилище"
  ],
  "일반 납입 후에는 안건과 참여 금액을 선택합니다. 원클릭은 해당 주문의 AGR 전량을 자동으로 스테이킹하므로 가입과 별도로 운용처·금액·회수 조건·손실 위험을 확인하고 동의해야 합니다.": [
    "After a standard deposit, you would choose a proposal and an amount. One-click would automatically stake all AGR from that order. Separate from registration, you must review and accept the investment destination, amount, exit terms and risk of loss.",
    "普通缴款后可选择提案和参与金额。一键操作将自动质押该笔订单的全部 AGR，因此须在注册之外另行确认并同意投资去向、金额、资金回收条件及亏损风险。",
    "通常入金後は議案と参加額を選びます。ワンクリックではその注文のAGR全量を自動でステーキングするため、会員登録とは別に、運用先・金額・回収条件・損失リスクを確認し、同意する必要があります。",
    "Après un dépôt classique, vous choisiriez une proposition et un montant. Le mode en un clic placerait automatiquement en staking tous les AGR de l’ordre. Un accord distinct de l’inscription est requis sur la destination, le montant, les conditions de sortie et le risque de perte.",
    "После обычного взноса можно выбрать предложение и сумму. При участии в один клик все AGR по заявке автоматически отправятся в стейкинг. Отдельно от регистрации нужно ознакомиться с направлением и суммой инвестиций, условиями возврата и риском потерь и дать согласие."
  ],
  "모집 정산과 DAO 안건의 가결·실행이 끝난 뒤 실제 운용을 시작할 때, 동의한 원금의 30%를 금고에 두고 70%를 외부에서 운용합니다. 미참여분은 전액 금고에 남습니다.": [
    "Once the offering settles and the DAO proposal is approved and executed, investment can begin. At that point, 30% of the principal you committed would stay in the vault and 70% would be invested externally. All uncommitted funds would stay in the vault.",
    "募集结算完成且 DAO 提案获批并执行后，方可开始投资。届时，您同意参与的本金中，30% 留在金库，70% 用于外部投资。未参与部分全额留在金库。",
    "募集の精算とDAO議案の可決・執行が完了した後、運用開始時に参加に同意した元本の30%を金庫に残し、70%を外部で運用します。不参加分は全額金庫に残ります。",
    "L’investissement peut commencer après le règlement de la collecte, l’approbation et l’exécution de la proposition de la DAO. À ce moment, 30 % du capital engagé resteraient dans le coffre et 70 % seraient investis à l’extérieur. Les fonds non engagés resteraient intégralement dans le coffre.",
    "После расчётов по сбору, одобрения и исполнения предложения DAO можно начинать инвестирование. В этот момент 30 % согласованной суммы останутся в хранилище, а 70 % будут инвестированы за его пределами. Остальные средства полностью останутся в хранилище."
  ],
  "백서에서 운용 개시 조건 보기": [
    "Read the investment conditions",
    "查看白皮书中的投资启动条件",
    "白書で運用開始条件を確認",
    "Conditions de mise en gestion",
    "Условия начала инвестирования"
  ],
  "V2에서 120 USDC 전액을 선택하면": [
    "If you commit all 120 USDC in V2",
    "V2 全额参与 120 USDC 的示例",
    "V2で120 USDC全額を選ぶ場合",
    "Exemple avec 120 USDC engagés en V2",
    "Если направить все 120 USDC в V2"
  ],
  "금고에 36 USDC를 남기고 84 USDC를 외부에서 운용합니다. 원금은 보장되지 않습니다. 집행 후 출금 가능액은 해당 주문의 금고 잔액과 회수액에 따라 달라지며, 손실이나 출금 지연이 생길 수 있습니다.": [
    "The vault would keep 36 USDC and 84 USDC would be invested externally. Principal is not guaranteed. After execution, withdrawals depend on the vault balance and funds recovered for that order. Losses and delays are possible.",
    "金库留存 36 USDC，外部投资 84 USDC。本金不受保障。执行后可提现金额取决于该笔订单的金库余额和已收回的资金，可能出现亏损或提现延迟。",
    "金庫に36 USDCを残し、84 USDCを外部で運用します。元本の保証はありません。執行後の出金可能額は注文ごとの金庫残高と回収額により変わり、損失や出金の遅れが生じることがあります。",
    "Le coffre conserverait 36 USDC et 84 USDC seraient investis à l’extérieur. Le capital n’est pas garanti. Après exécution, les retraits dépendent du solde du coffre et des fonds récupérés pour cet ordre. Des pertes et des retards sont possibles.",
    "В хранилище останутся 36 USDC, а 84 USDC будут инвестированы вне его. Сохранность капитала не гарантируется. После исполнения доступная для вывода сумма зависит от остатка в хранилище и возврата средств по заявке. Возможны потери и задержки вывода."
  ],
  "백서에서 출금 조건 보기": [
    "Read the withdrawal terms",
    "查看白皮书中的提现条件",
    "白書で出金条件を確認",
    "Conditions de retrait",
    "Условия вывода"
  ],
  "Aegora 생태계": [
    "Aegora ecosystem",
    "Aegora 生态系统",
    "Aegoraエコシステム",
    "Écosystème Aegora",
    "Экосистема Aegora"
  ],
  "USDR와 AGR는 역할이 다릅니다. 두 토큰의 수량을 더해 출금 가능액을 계산할 수 없습니다.": [
    "USDR and AGR serve different roles. Adding their balances does not give you the amount you can withdraw.",
    "USDR 和 AGR 的用途不同。两者余额之和不代表可提现金额。",
    "USDRとAGRは役割が異なります。両方の残高を足しても出金可能額にはなりません。",
    "L’USDR et l’AGR ont des fonctions distinctes. Additionner leurs soldes ne permet pas de calculer le montant disponible au retrait.",
    "USDR и AGR выполняют разные функции. По сумме их остатков нельзя определить, сколько средств доступно для вывода."
  ],
  "V2 스테이킹에 쓰는 토큰": [
    "Staking token in V2",
    "V2 质押代币",
    "V2のステーキング用トークン",
    "Jeton de staking en V2",
    "Токен для стейкинга в V2"
  ],
  "V2 검토안에서 AGR는 외부로 전송할 수 없고 별도 상환권도 없습니다. 원금을 출금하면 그 비율만큼 AGR가 소각됩니다.": [
    "Under the V2 proposal, AGR cannot be transferred or redeemed separately. A principal withdrawal burns the corresponding proportion of AGR.",
    "按 V2 提案，AGR 不可转账，也没有独立赎回权。提取本金时，按相同比例销毁 AGR。",
    "V2案ではAGRを送金することはできず、独自の償還権もありません。元本の出金割合に応じてAGRを焼却します。",
    "Dans le projet V2, l’AGR est incessible et ne donne aucun droit de remboursement distinct. Un retrait de capital entraîne la destruction de la même proportion d’AGR.",
    "Проект V2 не предусматривает перевода AGR или их отдельного погашения. При выводе основной суммы сжигается соответствующая доля AGR."
  ],
  "참여금 정산 단위": [
    "Participation settlement unit",
    "参与结算单位",
    "参加額の精算単位",
    "Unité de règlement des souscriptions",
    "Расчётная единица взноса"
  ],
  "기존 BOT ILO의 USDR는 USDT로 자동 상환되지 않습니다. V2 검토안에서는 USDR를 양도해도 원금 출금 권리는 최초 납입 지갑에 남습니다.": [
    "USDR from the original BOT ILO has no automatic USDT redemption. In the V2 proposal, the original depositing wallet keeps the right to withdraw principal even if USDR is transferred.",
    "原 BOT ILO 发行的 USDR 不支持自动兑回 USDT。按 V2 提案，即使转让 USDR，本金提取权仍属于最初缴款的钱包。",
    "従来のBOT ILOのUSDRはUSDTに自動償還されません。V2案ではUSDRを譲渡しても、元本の出金権は最初に入金したウォレットに残ります。",
    "L’USDR de l’ILO initiale sur BOT n’est pas automatiquement remboursé en USDT. Dans le projet V2, le droit de retirer le capital reste lié au portefeuille du dépôt initial, même si les USDR sont transférés.",
    "USDR прежней ILO в сети BOT не погашаются автоматически в USDT. По проекту V2 право на вывод основной суммы остаётся у кошелька, с которого внесены средства, даже после перевода USDR."
  ],
  "프로젝트별 참여 권리": [
    "Project-specific participation rights",
    "项目参与权",
    "プロジェクトごとの参加権",
    "Droits de participation par projet",
    "Права участия в отдельных проектах"
  ],
  "프로젝트별 참여 권리를 기록하기 위해 구상 중인 토큰입니다.": [
    "AGS is a proposed token for recording participation rights in each project.",
    "AGS 是拟用于记录各项目参与权益的代币。",
    "プロジェクトごとの参加権を記録するために構想中のトークンです。",
    "L’AGS est un projet de jeton qui enregistrerait les droits de participation à chaque projet.",
    "AGS — предлагаемый токен для учёта прав участия в каждом проекте."
  ],
  "Aegora 기술 백서": [
    "Aegora technical whitepaper",
    "Aegora 技术白皮书",
    "Aegora技術ホワイトペーパー",
    "Livre blanc technique d’Aegora",
    "Техническая белая книга Aegora"
  ],
  "소개 덱으로 전체 흐름을 살펴보고, 백서에서 기존 BOT 정산 기준과 Polygon V2의 운용·출금 조건, 수수료와 위험을 확인하세요.": [
    "Start with the deck for an overview. The whitepaper covers the original BOT settlement rules, proposed Polygon V2 investment and withdrawal terms, fees and risks.",
    "先通过介绍材料了解整体流程，再查阅白皮书，了解原 BOT 结算规则及 Polygon V2 拟议的资金运用与提现条件、费用和风险。",
    "紹介資料で全体像をつかみ、白書で従来のBOT精算ルールとPolygon V2案の運用・出金条件、手数料、リスクをご確認ください。",
    "La présentation donne une vue d’ensemble. Le livre blanc détaille le règlement initial sur BOT, les conditions d’investissement et de retrait proposées pour Polygon V2, les frais et les risques.",
    "Начните с обзорной презентации. В техническом документе приведены прежние правила расчётов в BOT, предлагаемые условия инвестирования и вывода в Polygon V2, комиссии и риски."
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
    "Download deck (PDF in Korean)",
    "下载介绍材料（韩文 PDF）",
    "紹介資料をダウンロード（韓国語PDF）",
    "Télécharger la présentation (PDF en coréen)",
    "Скачать презентацию (PDF на корейском)"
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
  ],
  "V2 배분 미리보기": [
    "Preview the V2 split (Korean)",
    "预览 V2 分配（韩文）",
    "V2の配分を試算（韓国語）",
    "Simuler la répartition V2 (coréen)",
    "Расчёт распределения в V2 (на корейском)"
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
    link.textContent = translate('지갑 연결');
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
