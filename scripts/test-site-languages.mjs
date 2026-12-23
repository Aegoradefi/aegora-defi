import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import worker from '../worker/access.mjs';
const get=path=>readFile(new URL('../dist/'+path, import.meta.url),'utf8');
const pages=['membership/index.html','dashboard/index.html','whitepapers/terms/index.html','settlement/index.html','rwa-launch/index.html','ilo-access/index.html','ilo-launch/index.html'];
const mainNavigationLabels={
  en:'Main navigation',
  zh:'主导航',
  ja:'メインナビゲーション',
  fr:'Navigation principale',
  ru:'Основная навигация',
};
test('every service page includes six-language support without new access routes',async()=>{
  for(const name of pages){
    const text=await get(name);
    const m=text.match(/<script type="application\/json" data-site-language-messages>([\s\S]+?)<\/script>/);
    assert.ok(m,name);
    const d=JSON.parse(m[1]);
    assert.deepEqual(Object.keys(d),['en','zh','ja','fr','ru']);
    assert.ok(Object.values(d).every(messages=>Object.keys(messages).length>0));
    assert.deepEqual(Object.fromEntries(Object.entries(d).map(([lang,messages])=>[lang,messages['주요 메뉴']])),mainNavigationLabels,name);
    assert.match(text,/src="\/site-language\.js\?v=1"/);
  }
});
test('English ILO stays behind the same member policy and retains its original locale',async()=>{
  for(const path of ['/en/ilo/?asset=pol-usdc','/dashboard/?lang=en','/rwa-launch/?lang=fr','/settlement/?lang=ja']){
    const result=await worker.fetch(new Request('https://example.com'+path),{});
    assert.equal(result.status,303);
    const gate=new URL(result.headers.get('Location'),'https://example.com');
    assert.equal(gate.pathname,'/membership/');
    assert.equal(gate.searchParams.get('next'),path);
  }
});
test('built signup quotes and principal labels preserve reviewed meanings',async()=>{
  const dict=async page=>JSON.parse((await get(page+'/index.html')).match(/<script type="application\/json" data-site-language-messages>([\s\S]+?)<\/script>/)[1]);
  const signup=await dict('membership');
  const dashboard=await dict('dashboard');
  const quote=Object.keys(signup.en).find(k=>k.startsWith('운영자가 환율을 입력하면 15분'));
  assert.ok(quote);
  const labels={
    en:['Request signup fee quote','Per 1 BOT','Pending redemptions','Requested principal','Principal withdrawal · Net amount received'],
    zh:['申请注册费用报价','每 1 BOT','待赎回记录','申请提取的本金','本金提取 · 实际到账金额'],
    ja:['登録費用の見積もりを依頼','1 BOTあたり','償還待ちの明細','出金申請元本','元本出金 · 実際の受取額'],
    fr:['Demander un devis pour les frais d’inscription','Par BOT','Remboursements en attente','Montant du principal demandé','Retrait du principal · Montant net reçu'],
    ru:['Запросить расчёт стоимости регистрации','За 1 BOT','Ожидающие погашения','Запрошенная сумма основного капитала','Вывод основной суммы · К получению'],
  };
  const separateGas={
    en:'Transaction gas on the payment network is charged separately.',
    zh:'付款网络的交易 Gas 费另计。',
    ja:'支払いネットワークの取引ガス代は別途かかります。',
    fr:'Le gas de la transaction sur le réseau de paiement est facturé séparément.',
    ru:'Комиссия за транзакцию в сети оплаты взимается отдельно.',
  };
  for(const lang of Object.keys(labels)){
    const s=signup[lang],d=dashboard[lang];
    assert.deepEqual([s['가입비 견적 요청'],s['1 BOT당'],d['상환 대기 내역'],d['요청 원금'],d['원금 출금 · 실수령']],labels[lang],lang);
    assert.match(s[quote],/15/);
    assert.match(s[quote],/5\s*%/);
    assert.ok(s[quote].endsWith(separateGas[lang]),lang);
  }
  assert.match(signup.en[quote],/converted signup gas cost and a 5% service fee/);
  assert.doesNotMatch(signup.en[quote],/refund/i);
});
test('translated prices and deployment checks preserve their operational meaning',async()=>{
  const dict=async page=>JSON.parse((await get(page+'/index.html')).match(/<script type="application\/json" data-site-language-messages>([\s\S]+?)<\/script>/)[1]);
  const dashboard=await dict('dashboard');
  const access=await dict('ilo-access');
  const launch=await dict('ilo-launch');
  const mismatch='배포한 계약의 운용금 또는 출금준비금 수령 주소가 확정된 주소와 다릅니다.';
  const staleRecord='다른 창에서 배포 기록이 변경되었습니다. 다시 연결해 주세요.';
  const changedIdentity='운영 계정 또는 네트워크가 변경됐습니다. 다시 연결해 주세요.';
  const reconnectOperator='BOT 메인넷의 운영 계정을 다시 연결해 주세요.';
  const mismatchedRecord='저장된 배포 기록과 다른 거래입니다.';
  const mismatchedOffering='정산 계약에 연결된 모집 주소가 다릅니다.';
  const mismatchedDeploymentPair='두 배포 거래가 같은 모집에 속하지 않습니다.';
  const referralFunding='두 주소는 첫 배포 때 고정됩니다. 납입액의 10%를 모집 계약에 보관하며, 정산 후 실제 적립된 추천수당을 청구할 수 있습니다. 미배정 추천 재원을 인출하는 기능은 없습니다.';
  const participationPrice='참여 가격 · 24 USDT = 4 AGR + 21.6 USDR · 1~10대 추천수당 합계 최대 10%';
  const receiptAllocation='실제 모집액 정산 · 추천 재원 10% · 운용금 63% · 출금준비금 27%';
  const recipientLabels=['운용금 63%','운용금 63% 수령 주소','출금준비금 27%','출금준비금 27% 수령 주소'];
  const deploymentSummary=['· 운용','· 출금준비금','· 출금준비금 27%','· 배포 후 수령 주소 변경 불가'];
  const recipientCheck='운용금과 출금준비금의 수령 지갑 주소를 확인해 주세요.';
  const signingReview='수취처와 금액을 확인한 후 계정에서 서명하세요.';
  const pendingTransactionStates=['이전 거래가 블록에 포함되기를 기다리고 있습니다.','이전 거래가 실패했습니다. 다음 거래를 다시 검토하세요.'];
  const transactionNavigationLabels=['다음 거래 검토로 이동','최근 거래 보기'];
  const signWithAccount='계정에서 서명';
  const signingWallet='서명 지갑';
  const deploymentSignerWallet='배포 서명 지갑';
  const transactionReviewLabels=['호출 계약','네트워크 BOT (677) · 예상 가스','현재 가스 가격 기준 약'];
  const agrPauseTreasury='AGR 정지·재개 권한 금고';
  const regularIssuance='일반 발행';
  const spendingApproval='사용 승인';
  const approvalSpender='· 승인 대상';
  const deployedAddresses='배포한 주소';
  const deploymentRecovery=[
    '기존 배포 거래 복구',
    '배포 거래 해시를 입력하세요. 기존 운영 지갑에서 서명한 이번 버전의 거래를 확인합니다.',
    '정산 계약 배포 거래',
    'ILO 배포 거래',
    '온체인 기록 확인',
  ];
  const deploymentRecoveryStates=[
    '배포 거래 해시를 확인해 주세요.',
    '배포 거래의 블록 확인을 기다리고 있습니다.',
    '배포 주소와 계약 연결을 확인했습니다.',
  ];
  const deploymentRecoveryInputs=[
    '이미 연결된 모집 계약이 있습니다. 기존 ILO 배포 거래 해시를 입력해 주세요.',
    '정산 계약 배포 거래 해시를 입력해 주세요.',
    '정산 계약 배포 거래도 입력해 주세요.',
  ];
  const deploymentRecoveryRejections=[
    '현재 ILO 버전과 운영 지갑의 배포 거래인지 확인해 주세요.',
    '이 배포 거래는 실패했습니다.',
    '배포된 계약 코드를 찾을 수 없습니다.',
  ];
  const deploymentArtifactLoad=[
    '배포 파일 다운로드',
    '서명한 계정으로 배포 파일을 불러오는 중입니다.',
    '배포 파일 다운로드에 실패했습니다. 운영 계정을 다시 연결해 주세요.',
    '운영 화면과 배포 코드의 버전이 다릅니다. 새로고침 후 다시 연결해 주세요.',
  ];
  const connectOperator='운영 계정 연결';
  const lockOperator='운영 페이지 잠금';
  const operatorWallet='운영 지갑';
  const reconfirmOperatorWallet='운영 지갑 재확인';
  const deploymentSequence='운영 계정에서 정산 계약 배포, ILO 계약 배포, 두 계약 연결 순서로 세 번 서명합니다. 각 거래가 블록에 포함되면 주소를 확인할 수 있습니다.';
  const operatorConnected='운영 계정이 연결됐습니다. 다음 거래를 검토할 수 있습니다.';
  const reviewConditions='운영 조건을 확인하고 다음 거래 검토를 눌러 주세요.';
  const operatorConnectionRequired='운영 계정 연결 후 거래를 검토할 수 있습니다.';
  const operatorConnectionFallback='연결 화면을 불러오는 중입니다. 이 문구가 계속 보이면 페이지를 새로고침해 주세요.';
  const connectBotOperator='BOT 메인넷의 운영 계정을 연결해 주세요.';
  const tokenPocketOperatorInstruction='TokenPocket에서 BOT 메인넷을 선택한 뒤 운영 계정 연결을 눌러 주세요.';
  const botUsdtLookup='BOT 메인넷 USDT 조회';
  const checkingBotUsdt='BOT 메인넷의 USDT 계약을 확인하는 중입니다.';
  const openTokenPocket='TokenPocket에서 열기';
  const appOpenAddress='· 앱에서 열 주소';
  const preparingWalletConnection='지갑 연결을 준비하고 있습니다.';
  const operatorAccessTitles=['Aegora · 운영 지갑 인증','운영 지갑 인증'];
  const missingOperatorWallet='지갑을 찾지 못했습니다. 아래 링크로 TokenPocket에서 이 페이지를 연 뒤 운영 계정 연결을 눌러 주세요.';
  const cancelledOperatorWallet='지갑 요청을 취소했습니다. 운영 계정 연결을 다시 눌러 주세요.';
  const pendingOperatorWallet='TokenPocket에 처리 중인 요청이 있습니다. 지갑에서 기존 요청을 확인해 주세요.';
  const signatureTimeout='TokenPocket에서 서명 결과를 받지 못했습니다. 지갑에서 처리 중인 요청을 확인한 뒤 다시 연결하세요.';
  const operatorSessionStorage='이 탭에서 세션을 저장할 수 없습니다. 브라우저 저장소를 허용한 뒤 다시 연결해 주세요.';
  const wrongOperatorWallet='다른 지갑이 선택됐습니다. TokenPocket에서 운영 지갑({address})을 선택한 뒤 다시 연결해 주세요.';
  const invalidOperatorProof='서명이 만료되었거나 계정이 변경됐습니다. 다시 연결해 주세요.';
  const wrongPolOperatorSignature='지정된 POL 운영 지갑의 계정 서명이 일치하지 않습니다.';
  const wrongBotLookupChain='BOT 조회 서버의 체인 ID가 677과 다릅니다. 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.';
  const botLookupHttpError='BOT 조회 서버가 오류를 반환했습니다 (HTTP {status}). 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.';
  const invalidBotLookupResponse='BOT 조회 서버의 응답 형식을 확인할 수 없습니다. 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.';
  const missingBotLookupResult='BOT 조회 서버의 결과가 없습니다. 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.';
  const invalidBotLookupJson='BOT 조회 서버가 올바른 JSON 응답을 반환하지 않았습니다. 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.';
  const botLookupJsonRpcError='BOT 조회 서버가 JSON-RPC 오류를 반환했습니다 (코드 {code}). 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.';
  const operatorNetworkFailure='{stage} 단계에서 네트워크 응답을 받지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.';
  const operatorAuthenticationRefusal='{stage} 단계에서 아고라 인증 서버가 요청을 승인하지 않았습니다. 운영 계정을 다시 연결해 주세요.';
  const operatorNetworkMismatch=[
    'POL 운영에는 Polygon PoS(137)가 필요합니다. TokenPocket에서 전환한 다음 다시 연결하세요.',
    '현재 Polygon PoS(137)에 연결돼 있습니다. POL 운영을 선택하고 다시 연결하세요.',
    '현재 지갑이 BOT 메인넷(677)에 연결돼 있지 않습니다. TokenPocket에서 BOT 메인넷(677)을 선택한 뒤 다시 연결해 주세요.',
  ];
  const operatorAccessCopy=[
    '운영 전용 대시보드에서 BOT와 Polygon 계약을 관리합니다.',
    '운영 네트워크','운영 네트워크 선택','BOT 운영','POL 운영',
    'TokenPocket에서 BOT 메인넷(677)을 선택하고 지정된 운영 지갑으로 서명하세요.',
    'TokenPocket에서 Polygon PoS(137)을 선택하고 지정된 운영 지갑으로 서명하세요.',
    '인증은 30분 동안 유효합니다. 로그인 서명에는 가스비가 들지 않습니다.',
  ];
  const linkOffering='모집 계약 연결';
  const deploymentCreationPlan=[
    'Aegora · BOT ILO 계약 배포',
    'BOT 메인넷 계약 배포',
    'BOT 정산 계약 배포',
    'ILO 계약 배포',
    '새 계약 생성',
  ];
  assert.equal(dashboard.en['100만 토큰당'],'Per 1 million tokens');
  assert.equal(launch.en['거래 검토'],'Transaction review');
  assert.equal(launch.en['다음 거래 검토'],'Review next transaction');
  assert.equal(launch.en['거래를 보냈습니다. 블록 확인을 기다리고 있습니다.'],'Transaction sent. Waiting for block confirmation.');
  assert.equal(launch.en['거래가 확인됐습니다. 다음 거래 검토로 계속할 수 있습니다.'],'Transaction confirmed. You can continue by reviewing the next transaction.');
  assert.equal(launch.en['다음 거래 검토로 이동'],'Go to next transaction review');
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,[
    messages[operatorConnectionRequired],messages[operatorConnected],messages[reviewConditions],
  ]])),{
    en:['Connect the operator account before reviewing a transaction.','The operator account is connected. You can review the next transaction.','Check the operating conditions, then select Review next transaction.'],
    zh:['连接运营账户后即可核对交易。','运营账户已连接。您可以核对下一笔交易。','核对运营条件后，选择“核对下一笔交易”。'],
    ja:['運営アカウントを接続すると、取引を確認できます。','運営アカウントが接続されました。次の取引を確認できます。','運営条件を確認してから、「次の取引を確認」を選んでください。'],
    fr:['Connectez le compte opérateur avant de vérifier une transaction.','Le compte opérateur est connecté. Vous pouvez vérifier la transaction suivante.','Vérifiez les conditions d’exploitation, puis sélectionnez « Vérifier la transaction suivante ».'],
    ru:['Подключите аккаунт оператора, чтобы проверить транзакцию.','Аккаунт оператора подключён. Можно проверить следующую транзакцию.','Проверьте условия работы, затем выберите «Проверить следующую транзакцию».'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,[
    messages[operatorConnectionFallback],messages[connectBotOperator],messages[tokenPocketOperatorInstruction],
  ]])),{
    en:['Loading the connection screen. If this message remains visible, refresh the page.','Connect the operator account on BOT mainnet.','In TokenPocket, select BOT mainnet, then select Connect operator account.'],
    zh:['正在加载连接页面。如果此消息一直显示，请刷新页面。','请连接 BOT 主网运营账户。','在 TokenPocket 中选择 BOT 主网，然后选择“连接运营账户”。'],
    ja:['接続画面を読み込んでいます。このメッセージが表示されたままの場合は、ページを再読み込みしてください。','BOT メインネットの運営アカウントを接続してください。','TokenPocketでBOTメインネットを選択し、「運営アカウントを接続」を選んでください。'],
    fr:['Chargement de l’écran de connexion. Si ce message reste affiché, actualisez la page.','Connectez le compte opérateur au réseau principal BOT.','Dans TokenPocket, sélectionnez le réseau principal BOT, puis « Connecter le compte opérateur ».'],
    ru:['Загрузка экрана подключения. Если это сообщение не исчезает, обновите страницу.','Подключите аккаунт оператора в основной сети BOT.','В TokenPocket выберите основную сеть BOT, затем «Подключить аккаунт оператора».'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,[
    messages[botUsdtLookup],messages[checkingBotUsdt],
  ]])),{
    en:['BOT mainnet USDT lookup','Checking the USDT contract on BOT mainnet.'],
    zh:['BOT 主网 USDT 查询','正在检查 BOT 主网的 USDT 合约。'],
    ja:['BOTメインネットのUSDT照会','BOTメインネットのUSDTコントラクトを確認しています。'],
    fr:['Consultation de l’USDT sur le réseau principal BOT','Vérification du contrat USDT sur le réseau principal BOT.'],
    ru:['Проверка USDT в основной сети BOT','Проверка контракта USDT в основной сети BOT.'],
  });
  const openTokenPocketLabels={
    en:'Open in TokenPocket',
    zh:'在 TokenPocket 中打开',
    ja:'TokenPocketで開く',
    fr:'Ouvrir dans TokenPocket',
    ru:'Открыть в TokenPocket',
  };
  for(const page of [access,launch])
    assert.deepEqual(Object.fromEntries(Object.entries(page).map(([lang,messages])=>[lang,messages[openTokenPocket]])),openTokenPocketLabels);
  const appOpenAddressLabels={
    en:'· Address to open in the app',
    zh:'· 在应用中打开的地址',
    ja:'・アプリで開くアドレス',
    fr:'· Adresse à ouvrir dans l’application',
    ru:'· Адрес для открытия в приложении',
  };
  for(const page of [access,launch])
    assert.deepEqual(Object.fromEntries(Object.entries(page).map(([lang,messages])=>[lang,messages[appOpenAddress]])),appOpenAddressLabels);
  assert.deepEqual(Object.fromEntries(Object.entries(access).map(([lang,messages])=>[lang,messages[preparingWalletConnection]])),{
    en:'Preparing the wallet connection.',
    zh:'正在准备连接钱包。',
    ja:'ウォレット接続を準備しています。',
    fr:'Préparation de la connexion au portefeuille.',
    ru:'Подготовка подключения кошелька.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(access).map(([lang,messages])=>[lang,operatorAccessTitles.map(label=>messages[label])])),{
    en:['Aegora · Operator wallet authentication','Operator wallet authentication'],
    zh:['Aegora · 运营钱包认证','运营钱包认证'],
    ja:['Aegora・運営ウォレット認証','運営ウォレット認証'],
    fr:['Aegora · Authentification du portefeuille opérateur','Authentification du portefeuille opérateur'],
    ru:['Aegora · Аутентификация кошелька оператора','Аутентификация кошелька оператора'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(access).map(([lang,messages])=>[lang,messages[missingOperatorWallet]])),{
    en:'No wallet was found. Open this page in TokenPocket using the link below, then select Connect operator account.',
    zh:'未检测到钱包。请使用下方链接在 TokenPocket 中打开此页面，然后选择“连接运营账户”。',
    ja:'ウォレットが見つかりません。下のリンクからTokenPocketでこのページを開き、「運営アカウントを接続」を選択してください。',
    fr:'Aucun portefeuille n’a été détecté. Ouvrez cette page dans TokenPocket à l’aide du lien ci-dessous, puis sélectionnez « Connecter le compte opérateur ».',
    ru:'Кошелёк не найден. Откройте эту страницу в TokenPocket по ссылке ниже, затем выберите «Подключить аккаунт оператора».',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(access).map(([lang,messages])=>[lang,messages[cancelledOperatorWallet]])),{
    en:'The wallet request was cancelled. Select Connect operator account to try again.',
    zh:'钱包请求已取消。请再次选择“连接运营账户”。',
    ja:'ウォレットのリクエストがキャンセルされました。もう一度「運営アカウントを接続」を選択してください。',
    fr:'La demande du portefeuille a été annulée. Sélectionnez à nouveau « Connecter le compte opérateur ».',
    ru:'Запрос в кошельке отменён. Снова выберите «Подключить аккаунт оператора».',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(access).map(([lang,messages])=>[lang,messages[pendingOperatorWallet]])),{
    en:'TokenPocket already has a request in progress. Check the existing request in your wallet.',
    zh:'TokenPocket 中已有待处理请求。请在钱包中查看现有请求。',
    ja:'TokenPocketで処理中のリクエストがあります。ウォレットで既存のリクエストを確認してください。',
    fr:'Une demande est déjà en cours dans TokenPocket. Vérifiez la demande existante dans votre portefeuille.',
    ru:'В TokenPocket уже обрабатывается запрос. Проверьте существующий запрос в кошельке.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(access).map(([lang,messages])=>[lang,messages[signatureTimeout]])),{
    en:'TokenPocket did not return the signature result. Check the pending request in your wallet, then reconnect.',
    zh:'未收到 TokenPocket 返回的签名结果。请先在钱包中查看待处理请求，然后重新连接。',
    ja:'TokenPocketから署名結果を受信できませんでした。ウォレットで処理中のリクエストを確認してから、再接続してください。',
    fr:'Le résultat de la signature n’a pas été reçu de TokenPocket. Vérifiez la demande en cours dans votre portefeuille, puis reconnectez-vous.',
    ru:'Результат подписи не получен от TokenPocket. Проверьте обрабатываемый запрос в кошельке, затем подключитесь снова.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(access).map(([lang,messages])=>[lang,messages[operatorSessionStorage]])),{
    en:'This tab could not save the session. Allow browser storage, then reconnect.',
    zh:'此标签页无法保存会话。请允许浏览器存储，然后重新连接。',
    ja:'このタブでセッションを保存できませんでした。ブラウザのストレージを許可してから、再接続してください。',
    fr:'Cet onglet n’a pas pu enregistrer la session. Autorisez le stockage du navigateur, puis reconnectez-vous.',
    ru:'В этой вкладке не удалось сохранить сеанс. Разрешите браузеру использовать хранилище, затем подключитесь снова.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(access).map(([lang,messages])=>[lang,messages[wrongOperatorWallet]])),{
    en:'A different wallet is selected. In TokenPocket, select the operator wallet ({address}), then reconnect.',
    zh:'当前选择了其他钱包。请在 TokenPocket 中选择运营钱包（{address}），然后重新连接。',
    ja:'別のウォレットが選択されています。TokenPocketで運営ウォレット（{address}）を選択してから、再接続してください。',
    fr:'Un autre portefeuille est sélectionné. Dans TokenPocket, sélectionnez le portefeuille opérateur ({address}), puis reconnectez-vous.',
    ru:'Выбран другой кошелёк. В TokenPocket выберите кошелёк оператора ({address}), затем подключитесь снова.',
  });
  const invalidOperatorProofTranslations={
    en:'The signature has expired or the account changed. Reconnect.',
    zh:'签名已过期或账户已更改。请重新连接。',
    ja:'署名の有効期限が切れているか、アカウントが変更されています。再接続してください。',
    fr:'La signature a expiré ou le compte a changé. Reconnectez-vous.',
    ru:'Срок действия подписи истёк или аккаунт был изменён. Подключитесь снова.',
  };
  for(const page of [access,launch])
    assert.deepEqual(Object.fromEntries(Object.entries(page).map(([lang,messages])=>[lang,messages[invalidOperatorProof]])),invalidOperatorProofTranslations);
  const wrongPolOperatorSignatureTranslations={
    en:'The account signature does not match the designated POL operator wallet.',
    zh:'账户签名与指定的 POL 运营钱包不匹配。',
    ja:'アカウント署名が指定されたPOL運営ウォレットと一致しません。',
    fr:'La signature du compte ne correspond pas au portefeuille opérateur POL désigné.',
    ru:'Подпись аккаунта не соответствует назначенному кошельку оператора POL.',
  };
  for(const page of [access,launch])
    assert.deepEqual(Object.fromEntries(Object.entries(page).map(([lang,messages])=>[lang,messages[wrongPolOperatorSignature]])),wrongPolOperatorSignatureTranslations);
  const wrongBotLookupChainTranslations={
    en:'The BOT lookup server chain ID is not 677. The connection was stopped. Try again later.',
    zh:'BOT 查询服务器的链 ID 不是 677。连接已停止，请稍后重试。',
    ja:'BOT照会サーバーのチェーンIDが677ではありません。接続を中止しました。しばらくしてからもう一度お試しください。',
    fr:'L’ID de chaîne du serveur de consultation BOT n’est pas 677. La connexion a été interrompue. Réessayez plus tard.',
    ru:'Идентификатор сети сервера проверки BOT отличается от 677. Подключение остановлено. Повторите попытку позже.',
  };
  for(const page of [access,launch])
    assert.deepEqual(Object.fromEntries(Object.entries(page).map(([lang,messages])=>[lang,messages[wrongBotLookupChain]])),wrongBotLookupChainTranslations);
  const botLookupHttpErrorTranslations={
    en:'The BOT lookup server returned an error (HTTP {status}). The connection was stopped. Try again later.',
    zh:'BOT 查询服务器返回错误（HTTP {status}）。连接已停止，请稍后重试。',
    ja:'BOT照会サーバーがエラーを返しました（HTTP {status}）。接続を中止しました。しばらくしてからもう一度お試しください。',
    fr:'Le serveur de consultation BOT a renvoyé une erreur (HTTP {status}). La connexion a été interrompue. Réessayez plus tard.',
    ru:'Сервер проверки BOT вернул ошибку (HTTP {status}). Подключение остановлено. Повторите попытку позже.',
  };
  for(const page of [access,launch])
    assert.deepEqual(Object.fromEntries(Object.entries(page).map(([lang,messages])=>[lang,messages[botLookupHttpError]])),botLookupHttpErrorTranslations);
  const invalidBotLookupResponseTranslations={
    en:'The BOT lookup server response format could not be verified. The connection was stopped. Try again later.',
    zh:'无法验证 BOT 查询服务器的响应格式。连接已停止，请稍后重试。',
    ja:'BOT照会サーバーの応答形式を確認できませんでした。接続を中止しました。しばらくしてからもう一度お試しください。',
    fr:'Le format de la réponse du serveur de consultation BOT n’a pas pu être vérifié. La connexion a été interrompue. Réessayez plus tard.',
    ru:'Не удалось проверить формат ответа сервера BOT. Подключение остановлено. Повторите попытку позже.',
  };
  for(const page of [access,launch])
    assert.deepEqual(Object.fromEntries(Object.entries(page).map(([lang,messages])=>[lang,messages[invalidBotLookupResponse]])),invalidBotLookupResponseTranslations);
  const missingBotLookupResultTranslations={
    en:'The BOT lookup server returned no result. The connection was stopped. Try again later.',
    zh:'BOT 查询服务器未返回结果。连接已停止，请稍后重试。',
    ja:'BOT照会サーバーから結果が返されませんでした。接続を中止しました。しばらくしてからもう一度お試しください。',
    fr:'Le serveur de consultation BOT n’a renvoyé aucun résultat. La connexion a été interrompue. Réessayez plus tard.',
    ru:'Сервер BOT не вернул результат. Подключение остановлено. Повторите попытку позже.',
  };
  for(const page of [access,launch])
    assert.deepEqual(Object.fromEntries(Object.entries(page).map(([lang,messages])=>[lang,messages[missingBotLookupResult]])),missingBotLookupResultTranslations);
  const invalidBotLookupJsonTranslations={
    en:'The BOT lookup server did not return valid JSON. The connection was stopped. Try again later.',
    zh:'BOT 查询服务器未返回有效的 JSON。连接已停止，请稍后重试。',
    ja:'BOT照会サーバーから有効なJSON応答が返されませんでした。接続を中止しました。しばらくしてからもう一度お試しください。',
    fr:'Le serveur de consultation BOT n’a pas renvoyé de JSON valide. La connexion a été interrompue. Réessayez plus tard.',
    ru:'Сервер BOT не вернул корректный JSON. Подключение остановлено. Повторите попытку позже.',
  };
  for(const page of [access,launch])
    assert.deepEqual(Object.fromEntries(Object.entries(page).map(([lang,messages])=>[lang,messages[invalidBotLookupJson]])),invalidBotLookupJsonTranslations);
  const botLookupJsonRpcErrorTranslations={
    en:'The BOT lookup server returned a JSON-RPC error (code {code}). The connection was stopped. Try again later.',
    zh:'BOT 查询服务器返回 JSON-RPC 错误（代码 {code}）。连接已停止，请稍后重试。',
    ja:'BOT照会サーバーがJSON-RPCエラー（コード {code}）を返しました。接続を中止しました。しばらくしてからもう一度お試しください。',
    fr:'Le serveur de consultation BOT a renvoyé une erreur JSON-RPC (code {code}). La connexion a été interrompue. Réessayez plus tard.',
    ru:'Сервер BOT вернул ошибку JSON-RPC (код {code}). Подключение остановлено. Повторите попытку позже.',
  };
  for(const page of [access,launch])
    assert.deepEqual(Object.fromEntries(Object.entries(page).map(([lang,messages])=>[lang,messages[botLookupJsonRpcError]])),botLookupJsonRpcErrorTranslations);
  const operatorNetworkFailureTranslations={
    en:'The network did not respond. Check your connection and try again.',
    zh:'网络未响应。请检查连接后重试。',
    ja:'ネットワークから応答がありません。接続状態を確認して、もう一度お試しください。',
    fr:'Le réseau n’a pas répondu. Vérifiez votre connexion, puis réessayez.',
    ru:'Сеть не ответила. Проверьте подключение и повторите попытку.',
  };
  for(const page of [access,launch])
    assert.deepEqual(Object.fromEntries(Object.entries(page).map(([lang,messages])=>[lang,messages[operatorNetworkFailure]])),operatorNetworkFailureTranslations);
  const operatorAuthenticationRefusalTranslations={
    en:'The Aegora authentication server did not approve the request. Reconnect the operator account.',
    zh:'Aegora 认证服务器未批准该请求。请重新连接运营账户。',
    ja:'Aegora認証サーバーがリクエストを承認しませんでした。運営アカウントを再接続してください。',
    fr:'Le serveur d’authentification Aegora n’a pas approuvé la demande. Reconnectez le compte opérateur.',
    ru:'Сервер аутентификации Aegora не одобрил запрос. Повторно подключите аккаунт оператора.',
  };
  for(const page of [access,launch])
    assert.deepEqual(Object.fromEntries(Object.entries(page).map(([lang,messages])=>[lang,messages[operatorAuthenticationRefusal]])),operatorAuthenticationRefusalTranslations);
  assert.deepEqual(Object.fromEntries(Object.entries(access).map(([lang,messages])=>[lang,operatorNetworkMismatch.map(message=>messages[message])])),{
    en:['POL operations require Polygon PoS (137). Switch networks in TokenPocket, then reconnect.','The wallet is connected to Polygon PoS (137). Select POL operations, then reconnect.','The wallet is not connected to BOT mainnet (677). Select BOT mainnet (677) in TokenPocket, then reconnect.'],
    zh:['POL 运营需要 Polygon PoS（137）。请在 TokenPocket 中切换网络，然后重新连接。','钱包当前连接到 Polygon PoS（137）。请选择“POL 运营”，然后重新连接。','钱包未连接到 BOT 主网（677）。请在 TokenPocket 中选择 BOT 主网（677），然后重新连接。'],
    ja:['POL運営にはPolygon PoS（137）が必要です。TokenPocketでネットワークを切り替えてから、再接続してください。','ウォレットは現在Polygon PoS（137）に接続されています。「POL 運営」を選択してから、再接続してください。','ウォレットはBOTメインネット（677）に接続されていません。TokenPocketでBOTメインネット（677）を選択してから、再接続してください。'],
    fr:['Les opérations POL nécessitent Polygon PoS (137). Changez de réseau dans TokenPocket, puis reconnectez-vous.','Le portefeuille est connecté à Polygon PoS (137). Sélectionnez « Opérations POL », puis reconnectez-vous.','Le portefeuille n’est pas connecté au réseau principal BOT (677). Sélectionnez le réseau principal BOT (677) dans TokenPocket, puis reconnectez-vous.'],
    ru:['Для операций POL требуется Polygon PoS (137). Переключите сеть в TokenPocket, затем подключитесь снова.','Кошелёк подключён к Polygon PoS (137). Выберите «Управление POL», затем подключитесь снова.','Кошелёк не подключён к основной сети BOT (677). Выберите основную сеть BOT (677) в TokenPocket, затем подключитесь снова.'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(access).map(([lang,messages])=>[lang,operatorAccessCopy.map(label=>messages[label])])),{
    en:['Manage BOT and Polygon contracts from the operator-only dashboard.','Operator network','Select operator network','BOT operations','POL operations','In TokenPocket, select BOT mainnet (677), then sign with the designated operator wallet.','In TokenPocket, select Polygon PoS (137), then sign with the designated operator wallet.','Authentication is valid for 30 minutes. The login signature does not incur a gas fee.'],
    zh:['在运营专用控制面板中管理 BOT 和 Polygon 合约。','运营网络','选择运营网络','BOT 运营','POL 运营','在 TokenPocket 中选择 BOT 主网（677），然后使用指定的运营钱包签名。','在 TokenPocket 中选择 Polygon PoS（137），然后使用指定的运营钱包签名。','身份验证有效期为 30 分钟。登录签名无需支付 Gas 费。'],
    ja:['運営者専用ダッシュボードでBOTとPolygonのコントラクトを管理します。','運営ネットワーク','運営ネットワークを選択','BOT 運営','POL 運営','TokenPocketでBOTメインネット（677）を選択し、指定された運営ウォレットで署名してください。','TokenPocketでPolygon PoS（137）を選択し、指定された運営ウォレットで署名してください。','認証は30分間有効です。ログイン署名にガス代はかかりません。'],
    fr:['Gérez les contrats BOT et Polygon depuis le tableau de bord réservé aux opérateurs.','Réseau opérateur','Sélectionner le réseau opérateur','Opérations BOT','Opérations POL','Dans TokenPocket, sélectionnez le réseau principal BOT (677), puis signez avec le portefeuille opérateur désigné.','Dans TokenPocket, sélectionnez Polygon PoS (137), puis signez avec le portefeuille opérateur désigné.','L’authentification est valable pendant 30 minutes. La signature de connexion n’entraîne pas de frais de gas.'],
    ru:['Управляйте контрактами BOT и Polygon в панели оператора.','Сеть оператора','Выбрать сеть оператора','Управление BOT','Управление POL','В TokenPocket выберите основную сеть BOT (677), затем подпишите запрос указанным кошельком оператора.','В TokenPocket выберите Polygon PoS (137), затем подпишите запрос указанным кошельком оператора.','Авторизация действует 30 минут. За подпись для входа комиссия за gas не взимается.'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[linkOffering]])),{
    en:'Link offering contract',
    zh:'连接募集合同',
    ja:'募集コントラクトを接続',
    fr:'Connecter le contrat d’offre',
    ru:'Подключить контракт сбора',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[lockOperator]])),{
    en:'Lock operator page',
    zh:'锁定运营页面',
    ja:'運営ページをロック',
    fr:'Verrouiller la page opérateur',
    ru:'Заблокировать страницу оператора',
  });
  const operatorWalletLabels={
    en:'Operator wallet',
    zh:'运营钱包',
    ja:'運営ウォレット',
    fr:'Portefeuille opérateur',
    ru:'Кошелёк оператора',
  };
  for(const page of [await dict('settlement'),await dict('rwa-launch'),launch])
    assert.deepEqual(Object.fromEntries(Object.entries(page).map(([lang,messages])=>[lang,messages[operatorWallet]])),operatorWalletLabels);
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[reconfirmOperatorWallet]])),{
    en:'Reconfirm operator wallet',
    zh:'重新确认运营钱包',
    ja:'運営ウォレットを再確認',
    fr:'Revérifier le portefeuille opérateur',
    ru:'Повторно проверить кошелёк оператора',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[deploymentSequence]])),{
    en:'Using the operator account, sign three transactions in order: deploy the settlement contract, deploy the ILO contract, and link the two contracts. You can verify each address after its transaction is included in a block.',
    zh:'使用运营账户按顺序签署三笔交易：部署结算合约、部署 ILO 合约、连接两个合约。每笔交易被区块确认后即可核对地址。',
    ja:'運営アカウントで、精算コントラクトのデプロイ、ILOコントラクトのデプロイ、2つのコントラクトの接続の順に3件の取引へ署名します。各取引がブロックに取り込まれると、アドレスを確認できます。',
    fr:'Avec le compte opérateur, signez trois transactions dans l’ordre : déployer le contrat de règlement, déployer le contrat ILO, puis relier les deux contrats. Vous pourrez vérifier chaque adresse une fois sa transaction incluse dans un bloc.',
    ru:'С аккаунта оператора подпишите три транзакции по порядку: разверните расчётный контракт, разверните контракт ILO и свяжите два контракта. После включения каждой транзакции в блок можно проверить соответствующий адрес.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,deploymentCreationPlan.map(label=>messages[label])])),{
    en:['Aegora · Deploy BOT ILO contracts','Deploy BOT mainnet contracts','Deploy BOT settlement contract','Deploy ILO contract','Create a new contract'],
    zh:['Aegora · 部署 BOT ILO 合约','部署 BOT 主网合约','部署 BOT 结算合约','部署 ILO 合约','创建新合同'],
    ja:['Aegora・BOT ILOコントラクトのデプロイ','BOTメインネットのコントラクトをデプロイ','BOT精算コントラクトをデプロイ','ILOコントラクトをデプロイ','新規契約の作成'],
    fr:['Aegora · Déploiement des contrats BOT ILO','Déployer les contrats sur le réseau principal BOT','Déployer le contrat de règlement BOT','Déployer le contrat ILO','Créer un nouveau contrat'],
    ru:['Aegora · Развёртывание контрактов BOT ILO','Развёртывание контрактов в основной сети BOT','Развернуть расчётный контракт BOT','Развернуть контракт ILO','Создать новый контракт'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[operatorConnected]])),{
    en:'The operator account is connected. You can review the next transaction.',
    zh:'运营账户已连接。您可以核对下一笔交易。',
    ja:'運営アカウントが接続されました。次の取引を確認できます。',
    fr:'Le compte opérateur est connecté. Vous pouvez vérifier la transaction suivante.',
    ru:'Аккаунт оператора подключён. Можно проверить следующую транзакцию.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[reviewConditions]])),{
    en:'Check the operating conditions, then select Review next transaction.',
    zh:'核对运营条件后，选择“核对下一笔交易”。',
    ja:'運営条件を確認してから、「次の取引を確認」を選んでください。',
    fr:'Vérifiez les conditions d’exploitation, puis sélectionnez « Vérifier la transaction suivante ».',
    ru:'Проверьте условия работы, затем выберите «Проверить следующую транзакцию».',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages['납입 0건으로 모집 마감']])),{
    en:'Close offering with zero contributions',
    zh:'零缴款结束募集',
    ja:'入金0件で募集を終了',
    fr:'Clôturer l’offre sans aucun versement',
    ru:'Закрыть сбор без взносов',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages['모집 기간이 끝났습니다.']])),{
    en:'The offering period has ended.',
    zh:'募集期已结束。',
    ja:'募集期間が終了しました。',
    fr:'La période de souscription est terminée.',
    ru:'Период сбора завершён.',
  });
  assert.equal(launch.en['모집이 마감되어 신규 담보 예치를 할 수 없습니다.'],'The offering has closed, so no new collateral can be deposited.');
  assert.equal(launch.en['모집이 종료되었습니다. 참여 화면에서 청구 가능한 금액을 확인하세요.'],'The offering has ended. Check your participation page for any amount available to claim.');
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[mismatch]])),{
    en:'The operating funds or withdrawal reserve recipient address in the deployed contract does not match the confirmed address.',
    zh:'已部署合约的运营资金或提现准备金收款地址与已确认的地址不一致。',
    ja:'デプロイ済みコントラクトの運用資金または出金準備金の受取アドレスが、確定済みのアドレスと一致しません。',
    fr:'L’adresse de réception des fonds d’exploitation ou de la réserve de retrait du contrat déployé ne correspond pas à l’adresse confirmée.',
    ru:'Адрес получателя операционных средств или резерва для вывода в развернутом контракте не совпадает с подтвержденным адресом.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[staleRecord]])),{
    en:'The deployment record changed in another window. Reconnect the operator account.',
    zh:'部署记录已在另一个窗口中更改。请重新连接运营账户。',
    ja:'別のウィンドウでデプロイ記録が変更されました。運営アカウントを再接続してください。',
    fr:'L’enregistrement du déploiement a été modifié dans une autre fenêtre. Reconnectez le compte opérateur.',
    ru:'Запись о развёртывании была изменена в другом окне. Повторно подключите аккаунт оператора.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[changedIdentity]])),{
    en:'The operator account or network changed. Reconnect the operator account.',
    zh:'运营账户或网络已变化，请重新连接。',
    ja:'運営アカウントまたはネットワークが変わりました。再接続してください。',
    fr:'Le compte opérateur ou le réseau a changé. Reconnectez-vous.',
    ru:'Аккаунт оператора или сеть изменились. Подключитесь заново.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[reconnectOperator]])),{
    en:'Reconnect the operator account on BOT mainnet.',
    zh:'请重新连接 BOT 主网运营账户。',
    ja:'BOTメインネットの運営アカウントを再接続してください。',
    fr:'Reconnectez le compte opérateur au réseau principal BOT.',
    ru:'Повторно подключите аккаунт оператора в основной сети BOT.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[mismatchedRecord]])),{
    en:'This transaction does not match the saved deployment record.',
    zh:'该交易与已保存的部署记录不符。',
    ja:'保存されたデプロイ記録と異なる取引です。',
    fr:'La transaction diffère du déploiement enregistré.',
    ru:'Транзакция не соответствует сохранённой записи.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[mismatchedOffering]])),{
    en:'The offering address linked to the settlement contract does not match.',
    zh:'结算合约中连接的募集地址不匹配。',
    ja:'精算コントラクトに接続されている募集アドレスが一致しません。',
    fr:'L’adresse de l’offre liée au contrat de règlement ne correspond pas.',
    ru:'Адрес сбора, связанный с расчётным контрактом, не совпадает.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[mismatchedDeploymentPair]])),{
    en:'The two deployment transactions do not belong to the same offering.',
    zh:'这两笔部署交易不属于同一轮募集。',
    ja:'この 2 件は同一募集のデプロイ取引ではありません。',
    fr:'Les deux déploiements ne correspondent pas à la même collecte.',
    ru:'Эти транзакции развёртывания относятся к разным сборам.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[referralFunding]])),{
    en:'The two addresses are fixed at the first deployment. The offering contract retains 10% of contributions, and referrers can claim only the referral rewards actually accrued after settlement. There is no function to withdraw unallocated referral funds.',
    zh:'两个地址在首次部署时固定。募集合约保留缴款额的 10%，结算后只能领取实际累计的推荐奖励。没有提取未分配推荐资金的功能。',
    ja:'2つのアドレスは初回デプロイ時に固定されます。募集コントラクトには払込額の10%が保管され、精算後に実際に積み立てられた紹介報酬のみ請求できます。未配分の紹介原資を引き出す機能はありません。',
    fr:'Les deux adresses sont fixées lors du premier déploiement. Le contrat d’offre conserve 10 % des versements et seuls les bonus de parrainage réellement accumulés peuvent être réclamés après le règlement. Aucune fonction ne permet de retirer les fonds de parrainage non attribués.',
    ru:'Два адреса фиксируются при первом развёртывании. Контракт сбора удерживает 10% взносов, а после расчёта можно получить только фактически начисленные реферальные вознаграждения. Функции вывода нераспределённых реферальных средств нет.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[participationPrice]])),{
    en:'Participation price · 24 USDT = 4 AGR + 21.6 USDR · Total referral rewards across levels 1–10: up to 10%',
    zh:'参与价格 · 24 USDT = 4 AGR + 21.6 USDR · 1至10级推荐奖励合计最高10%',
    ja:'参加価格 · 24 USDT = 4 AGR + 21.6 USDR · 1～10段階の紹介報酬合計は最大10%',
    fr:'Prix de participation · 24 USDT = 4 AGR + 21,6 USDR · Total des récompenses de recommandation des niveaux 1 à 10 : au plus 10 %',
    ru:'Цена участия · 24 USDT = 4 AGR + 21,6 USDR · Суммарное вознаграждение за рекомендации на уровнях 1–10 — до 10%',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[receiptAllocation]])),{
    en:'Settle actual contributions · Referral budget 10% · Operating funds 63% · Withdrawal reserve 27%',
    zh:'按实际募集金额结算 · 推荐资金 10% · 运营资金 63% · 提现准备金 27%',
    ja:'実際の募集額で精算 · 紹介原資 10% · 運用資金 63% · 出金準備金 27%',
    fr:'Règlement sur le montant effectivement collecté · Budget de parrainage 10 % · Fonds d’exploitation 63 % · Réserve de retrait 27 %',
    ru:'Расчёт по фактически собранной сумме · Реферальный бюджет 10% · Операционные средства 63% · Резерв для вывода 27%',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,recipientLabels.map(label=>messages[label])])),{
    en:['Operating funds 63%','Operating funds 63% recipient address','Withdrawal reserve 27%','Withdrawal reserve 27% recipient address'],
    zh:['运营资金 63%','运营资金 63% 收款地址','提现准备金 27%','提现准备金 27% 收款地址'],
    ja:['運用資金 63%','運用資金 63% 受取アドレス','出金準備金 27%','出金準備金 27% 受取アドレス'],
    fr:['Fonds d’exploitation 63 %','Adresse de réception des fonds d’exploitation (63 %)','Réserve de retrait 27 %','Adresse de réception de la réserve de retrait (27 %)'],
    ru:['Операционные средства 63%','Адрес получателя операционных средств (63%)','Резерв для вывода 27%','Адрес получателя резерва для вывода (27%)'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,deploymentSummary.map(label=>messages[label])])),{
    en:['· Operating funds','· Withdrawal reserve','· Withdrawal reserve 27%','· Recipient addresses cannot be changed after deployment'],
    zh:['· 运营资金','· 提现准备金','· 提现准备金 27%','· 部署后无法更改收款地址'],
    ja:['· 運用資金','· 出金準備金','· 出金準備金 27%','· デプロイ後は受取アドレスを変更できません'],
    fr:['· Fonds d’exploitation','· Réserve de retrait','· Réserve de retrait 27 %','· Les adresses de réception ne peuvent pas être modifiées après le déploiement'],
    ru:['· Операционные средства','· Резерв для вывода','· Резерв для вывода 27%','· Адреса получателей нельзя изменить после развёртывания'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[recipientCheck]])),{
    en:'Check the operating funds and withdrawal reserve recipient wallet addresses.',
    zh:'请检查运营资金和提现准备金的收款钱包地址。',
    ja:'運用資金と出金準備金の受取ウォレットアドレスを確認してください。',
    fr:'Vérifiez les adresses des portefeuilles destinataires des fonds d’exploitation et de la réserve de retrait.',
    ru:'Проверьте адреса кошельков-получателей операционных средств и резерва для вывода.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[signingReview]])),{
    en:'Verify the recipient and amount, then sign with the connected account.',
    zh:'请核对收款方和金额，然后使用已连接的账户签名。',
    ja:'受取先と金額を確認し、接続中のアカウントで署名してください。',
    fr:'Vérifiez le destinataire et le montant, puis signez avec le compte connecté.',
    ru:'Проверьте получателя и сумму, затем подпишите транзакцию подключённым аккаунтом.',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,pendingTransactionStates.map(label=>messages[label])])),{
    en:['Waiting for the previous transaction to be included in a block.','The previous transaction failed. Review the next transaction again.'],
    zh:['正在等待上一笔交易被打包。','上一笔交易失败，请重新核对下一笔。'],
    ja:['前の取引がブロックに収録されるのを待っています。','前の取引は失敗しました。次の取引を再確認してください。'],
    fr:['En attente de l’inclusion de la transaction précédente dans un bloc.','La transaction précédente a échoué. Vérifiez de nouveau la suivante.'],
    ru:['Ожидание включения предыдущей транзакции в блок.','Предыдущая транзакция не удалась. Повторите проверку следующей.'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,transactionNavigationLabels.map(label=>messages[label])])),{
    en:['Go to next transaction review','View latest transaction'],
    zh:['进行以下交易审查','查看最近交易'],
    ja:['次の取引レビューに行く','直近の取引を見る'],
    fr:['Aller à l’examen de la transaction suivante','Voir la dernière transaction'],
    ru:['Перейти к проверке следующей транзакции','Посмотреть последнюю транзакцию'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[signWithAccount]])),{
    en:'Sign with connected account',
    zh:'使用已连接的账户签名',
    ja:'接続中のアカウントで署名',
    fr:'Signer avec le compte connecté',
    ru:'Подписать через подключённый аккаунт',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[signingWallet]])),{
    en:'Signing wallet',
    zh:'签名钱包',
    ja:'署名ウォレット',
    fr:'Portefeuille signataire',
    ru:'Кошелёк подписанта',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[deploymentSignerWallet]])),{
    en:'Deployment signer wallet',
    zh:'部署签名钱包',
    ja:'デプロイ署名ウォレット',
    fr:'Portefeuille signataire du déploiement',
    ru:'Кошелёк подписанта развёртывания',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,transactionReviewLabels.map(label=>messages[label])])),{
    en:['Contract to call','Network BOT (677) · Expected Gas','Estimated cost at current gas price'],
    zh:['调用合约','BOT 网络 (677) · 预计 Gas 用量','按当前 Gas 价格约为'],
    ja:['呼び出し先コントラクト','BOT ネットワーク (677) · 推定ガス量','現在のガス価格で約'],
    fr:['Contrat appelé','Réseau BOT (677) · gaz estimé','Coût estimé au prix actuel du gaz'],
    ru:['Вызываемый контракт','Сеть BOT (677) · оценка газа','Стоимость по текущей цене газа, около'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[agrPauseTreasury]])),{
    en:'AGR pause/unpause authority treasury',
    zh:'AGR 暂停／恢复权限金库',
    ja:'AGR一時停止・再開権限の金庫',
    fr:'Trésorerie habilitée à suspendre et reprendre AGR',
    ru:'Казначейство с правом приостанавливать и возобновлять AGR',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[regularIssuance]])),{
    en:'Regular issuance',
    zh:'常规发行',
    ja:'通常発行',
    fr:'Émission standard',
    ru:'Обычный выпуск',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[spendingApproval]])),{
    en:'Spending approval',
    zh:'使用授权',
    ja:'使用承認',
    fr:'Autorisation de dépense',
    ru:'Разрешение на расходование',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[approvalSpender]])),{
    en:'· Approved spender',
    zh:'· 授权支出方',
    ja:'· 使用承認先',
    fr:'· Adresse autorisée à dépenser',
    ru:'· Адрес с разрешением на расходование',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[deployedAddresses]])),{
    en:'Deployed contract addresses',
    zh:'已部署地址',
    ja:'デプロイ済みアドレス',
    fr:'Adresses déployées',
    ru:'Адреса контрактов',
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,deploymentRecovery.map(label=>messages[label])])),{
    en:['Recover existing deployment transactions','Enter the deployment transaction hashes. This verifies transactions from this release signed by the existing operator wallet.','Settlement contract deployment transaction','ILO contract deployment transaction','Verify on-chain deployment records'],
    zh:['恢复已有部署交易','输入部署交易哈希。系统将验证由现有运营钱包签署的本版本交易。','结算合约部署交易','ILO 部署交易','核对链上部署记录'],
    ja:['既存のデプロイ取引を復元','デプロイ取引のハッシュを入力してください。既存の運営ウォレットが署名したこのバージョンの取引を検証します。','精算コントラクトのデプロイ取引','ILOコントラクトのデプロイ取引','オンチェーンのデプロイ記録を確認'],
    fr:['Récupérer des transactions de déploiement existantes','Saisissez les hachages des transactions de déploiement. Le système vérifie les transactions de cette version signées par le portefeuille opérateur existant.','Transaction de déploiement du contrat de règlement','Transaction de déploiement du contrat ILO','Vérifier les déploiements sur la chaîne'],
    ru:['Восстановить существующие транзакции развёртывания','Введите хеши транзакций развёртывания. Система проверит транзакции этой версии, подписанные существующим кошельком оператора.','Транзакция развёртывания расчётного контракта','Транзакция развёртывания контракта ILO','Проверить записи о развёртывании в сети'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,deploymentRecoveryStates.map(label=>messages[label])])),{
    en:['Check the deployment transaction hash.','Waiting for the deployment transaction to be confirmed in a block.','Deployment addresses and the contract link have been verified.'],
    zh:['检查部署交易哈希。','正在等待部署交易被区块确认。','已核验部署地址和合约连接。'],
    ja:['デプロイ取引のハッシュを確認してください。','デプロイ取引がブロックで確認されるのを待っています。','デプロイ済みアドレスとコントラクトの接続を確認しました。'],
    fr:['Vérifiez le hachage de la transaction de déploiement.','En attente de la confirmation de la transaction de déploiement dans un bloc.','Les adresses de déploiement et la liaison entre les contrats ont été vérifiées.'],
    ru:['Проверьте хеш транзакции развёртывания.','Ожидается подтверждение транзакции развёртывания в блоке.','Адреса развёртывания и связь между контрактами проверены.'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,deploymentRecoveryInputs.map(label=>messages[label])])),{
    en:['An offering contract is already linked. Enter the existing ILO deployment transaction hash.','Enter the settlement contract deployment transaction hash.','Also enter the settlement contract deployment transaction.'],
    zh:['已连接募集合约。请输入现有 ILO 部署交易哈希。','请输入结算合约部署交易哈希。','还需填写结算合约部署交易。'],
    ja:['既に募集コントラクトが接続されています。既存のILOデプロイ取引ハッシュを入力してください。','精算コントラクトのデプロイ取引ハッシュを入力してください。','精算コントラクトのデプロイ取引も入力してください。'],
    fr:['Un contrat d’offre est déjà lié. Saisissez le hachage de la transaction de déploiement ILO existante.','Saisissez le hachage de la transaction de déploiement du contrat de règlement.','Saisissez également la transaction de déploiement du contrat de règlement.'],
    ru:['Контракт сбора уже подключён. Введите хеш существующей транзакции развёртывания ILO.','Введите хеш транзакции развёртывания расчётного контракта.','Укажите также транзакцию развёртывания расчётного контракта.'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,deploymentRecoveryRejections.map(label=>messages[label])])),{
    en:['Verify that this is a deployment transaction for the current ILO release signed by the operator wallet.','This deployment transaction failed.','No deployed contract code was found.'],
    zh:['请确认这是由运营钱包签署的当前 ILO 版本部署交易。','部署交易失败。','未找到已部署合约的代码。'],
    ja:['現行のILOバージョンを運営ウォレットがデプロイした取引か確認してください。','このデプロイ取引は失敗しました。','デプロイ済みコントラクトのコードが見つかりません。'],
    fr:['Vérifiez qu’il s’agit d’une transaction de déploiement de la version ILO actuelle signée par le portefeuille opérateur.','La transaction de déploiement a échoué.','Aucun code de contrat déployé n’a été trouvé.'],
    ru:['Убедитесь, что это транзакция развёртывания текущей версии ILO, подписанная кошельком оператора.','Транзакция развёртывания завершилась с ошибкой.','Код развёрнутого контракта не найден.'],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,deploymentArtifactLoad.map(label=>messages[label])])),{
    en:['Download deployment files','Loading deployment files for the verified operator account.','Failed to download deployment files. Reconnect the operator account.','The operator screen and deployment code versions do not match. Refresh the page, then reconnect.'],
    zh:['下载部署文件','正在为已验证的运营账户加载部署文件。','部署文件下载失败。请重新连接运营账户。','运营页面与部署代码的版本不一致。请刷新页面后重新连接。'],
    ja:['デプロイファイルをダウンロード','確認済みの運営アカウント用デプロイファイルを読み込んでいます。','デプロイファイルをダウンロードできませんでした。運営アカウントを再接続してください。','運営画面とデプロイコードのバージョンが一致しません。ページを更新してから再接続してください。'],
    fr:['Télécharger les fichiers de déploiement','Chargement des fichiers de déploiement pour le compte opérateur vérifié.','Échec du téléchargement des fichiers de déploiement. Reconnectez le compte opérateur.','Les versions de l’écran opérateur et du code de déploiement ne correspondent pas. Actualisez la page, puis reconnectez-vous.'],
    ru:['Скачать файлы развёртывания','Загрузка файлов развёртывания для проверенного аккаунта оператора.','Не удалось скачать файлы развёртывания. Повторно подключите аккаунт оператора.','Версии страницы оператора и кода развёртывания не совпадают. Обновите страницу и подключитесь повторно.'],
  });
  assert.match(await get('ilo-launch/operator.mjs'),/Error\('배포 파일 다운로드에 실패했습니다\. 운영 계정을 다시 연결해 주세요\.'\),\{status:raw\.status\}/);
  assert.match(await get('ilo-launch/index.html'),/AGR 정지·재개 권한 금고/);
  assert.match(await get('ilo-launch/operator.mjs'),/AGR 정지·재개 권한 금고/);
  assert.deepEqual(Object.fromEntries(Object.entries(launch).map(([lang,messages])=>[lang,messages[connectOperator]])),{
    en:'Connect operator account',
    zh:'连接运营账户',
    ja:'運営アカウントを接続',
    fr:'Connecter le compte opérateur',
    ru:'Подключить аккаунт оператора',
  });
});
test('built service dictionaries contain no known raw template or misspelled BOT tokens',async()=>{
  for(const page of pages){
    const m=(await get(page)).match(/<script type="application\/json" data-site-language-messages>([\s\S]+?)<\/script>/);
    for(const [lang, d] of Object.entries(JSON.parse(m[1]))){
      for(const [key,value] of Object.entries(d)){
        assert.doesNotMatch(value,/\{\{|Shopify\.formatMoney|filesizeHumanReadable|\bBOTM\b/i,page+' '+lang+' '+key);
      }
    }
  }
});

test('dashboard runtime applies English wallet copy when the dialog is added',async()=>{
  const html=await get('dashboard/index.html');
  const dictionary=html.match(/<script type="application\/json" data-site-language-messages>([\s\S]+?)<\/script>/)[1];
  const nodes=[], window={};
  let change;
  const document={
    title:'Dashboard', documentElement:{}, body:{querySelectorAll:()=>[]},
    querySelector(sel){return sel==='[data-site-language-messages]'?{textContent:dictionary}:null;},
    createElement(){return {dataset:{},setAttribute(){},append(){},addEventListener(){}};},
    createTreeWalker(){let i=0;return {nextNode:()=>nodes[i++]};},
  };
  // Simulate the site-language observer seeing the dialog text after the wallet UI is opened.
  vm.runInNewContext(await get('site-language.js'),{URL,location:{href:'https://example.com/dashboard/?lang=en'},document,window,NodeFilter:{SHOW_TEXT:4},queueMicrotask,MutationObserver:class{constructor(cb){change=cb;}observe(){}}});
  const label={nodeValue:'입금 출처 · 출금 수령 주소'}, amount={nodeValue:'사용 가능 잔액을 초과했습니다.'};
  const address={nodeValue:'0x'+'a'.repeat(40)},network={nodeValue:'Polygon PoS'};
  nodes.push(label,address,network,amount);
  change();
  await new Promise(resolve=>queueMicrotask(resolve));
  assert.equal(label.nodeValue,'Deposit source / withdrawal recipient address');
  assert.equal(amount.nodeValue,'The amount exceeds your available balance.');
  assert.equal(address.nodeValue,'0x'+'a'.repeat(40));
  assert.equal(network.nodeValue,'Polygon PoS');
});
test('membership runtime translates the Polygon existing-member access status',async()=>{
  const html=await get('membership/index.html');
  const dictionary=html.match(/<script type="application\/json" data-site-language-messages>([\s\S]+?)<\/script>/)[1];
  const expected={
    en:'The Polygon signup contract is being connected. Existing members can still access the service using the address they registered with.',
    zh:'Polygon 注册合约正在连接中。现有会员仍可使用注册时的地址访问服务。',
    ja:'Polygonの登録コントラクトを接続準備中です。既存会員は登録時のアドレスで引き続きサービスにアクセスできます。',
    fr:'La connexion du contrat d’inscription Polygon est en cours. Les membres existants peuvent toujours accéder au service avec l’adresse utilisée lors de leur inscription.',
    ru:'Подключение контракта регистрации Polygon ещё готовится. Существующие участники могут продолжать пользоваться сервисом с адреса, использованного при регистрации.',
  };
  for(const [lang,translation] of Object.entries(expected)){
    const nodes=[],window={};
    let change;
    const document={
      title:'Membership',documentElement:{},body:{querySelectorAll:()=>[]},
      querySelector(sel){return sel==='[data-site-language-messages]'?{textContent:dictionary}:null;},
      createElement(){return {dataset:{},setAttribute(){},append(){},addEventListener(){}};},
      createTreeWalker(){let i=0;return {nextNode:()=>nodes[i++]};},
    };
    vm.runInNewContext(await get('site-language.js'),{URL,location:{href:`https://example.com/membership/?lang=${lang}`},document,window,NodeFilter:{SHOW_TEXT:4},queueMicrotask,MutationObserver:class{constructor(cb){change=cb;}observe(){}}});
    const status={nodeValue:'Polygon 가입 계약 연결을 준비하고 있습니다. 기존 회원은 가입한 주소로 접속할 수 있습니다.'};
    nodes.push(status);
    change();
    await new Promise(resolve=>queueMicrotask(resolve));
    assert.equal(status.nodeValue,translation,lang);
  }
});
test('all five signup translations retain both reasons a BOT quote cannot be used',async()=>{
  const html=await get('membership/index.html');
  const d=JSON.parse(html.match(/<script type="application\/json" data-site-language-messages>([\s\S]+?)<\/script>/)[1]);
  const message='견적이 변경됐거나 운영 지갑의 BOT 지급 가능 잔액이 부족합니다.';
  for(const [lang,quote,amount] of [
    ['en',/quote has changed/,/does not have enough BOT/],
    ['zh',/报价已变更/,/BOT 余额不足/],
    ['ja',/見積もりが変更/,/BOT残高が必要額に足りません/],
    ['fr',/devis a changé/,/pas assez de BOT/],
    ['ru',/Расчёт изменился/,/недостаточно BOT/],
  ]){
    assert.match(d[lang][message],quote);
    assert.match(d[lang][message],amount);
  }
});
