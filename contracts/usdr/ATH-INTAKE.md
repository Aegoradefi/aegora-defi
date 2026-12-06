# Polygon USDC·ATH로 Aegora에 참여하기

현재 상태는 미배포다. BOT USDT 직접 참여와 Polygon 입금은 같은 BOT 판매 계약과 발행 계약을 사용한다. Polygon 입금에는 체인 간 확정 증명이 필요하다.

| 입금 경로 | 주문 가액 | ILO 지급 | 일반 참여 지급 |
|---|---:|---:|---:|
| BOT USDT 120개 | 120 | 108 USDR + 20 AGR | 108 USDR + 10 AGR |
| BNB Smart Chain USDT 120개 | 120 | 108 USDR + 20 AGR | 108 USDR + 10 AGR |
| Polygon 네이티브 USDC 120개 | 120 | 108 USDR + 20 AGR | 108 USDR + 10 AGR |
| Polygon Aegis ATH 12개 | 216.60 | 194.94 USDR + 36.1 AGR | 194.94 USDR + 18.05 AGR |

ATH 1개의 고정 참여 가액은 기준가 19달러에서 5%를 할인한 18.05달러다. 참여자는 가액에서 추천 재원 10%를 뺀 만큼 USDR를 받는다. AGR 수량은 차감 전 가액을 ILO에서는 6, 일반 참여에서는 12로 나눈 값이다. USDR는 소수점 이하 6자리, AGR는 9자리로 계산한다. 추천 예산을 최소 단위에서 내림한 후 나머지를 USDR로 발행한다. 정산 최소 단위로 표현할 수 없는 ATH 수량은 거절한다.

가액 120당 BOT USDT 배분액은 추천 재원 12, 운용 75.6, 출금준비금 32.4다. ILO는 모집 종료 정산 때, 일반 참여는 주문 정산 때 배분한다. 이번 참여로 발행된 USDR에는 자동 USDT 상환 함수가 없다.

## 배포 준비

1. Polygon PoS(137)의 네이티브 USDC 계약과 사용할 Aegis ATH의 공식 계약 주소 및 소수 자릿수를 확인한다. ATH에는 예치부터 인도 또는 반환까지 정확한 수량의 이체가 필요하다.
2. BOT(677)에서 발행 및 모집 계약을 배포하고 연결한다. 양 체인 확정 이벤트를 독립적으로 확인할 검증자와 서명 정족수를 정한다. 계약은 서로 다른 검증자 2명 이상이면서 등록자 과반수인 정족수를 요구한다. 양측에 같은 명단과 기준을 사용한다.
3. 계약 디렉터리에서 `node operator/compile.cjs --polygon-intake`로 ABI와 바이트코드를 얻는다. BOT 게이트웨이 배포 지갑과 사용할 nonce로 주소를 미리 계산해 PolygonSourceEscrow에 고정한다. 그 에스크로 주소로 BotPolygonGateway를 배포한다. 양쪽의 peer, ATH 주소·소수 자릿수, 검증자, 정족수 및 BOT settlement를 직접 대조한다. 이 과정은 로컬 통합 시험에 포함된다.
4. 지정 배포 지갑으로 BotSettlement.bindPolygonGateway를 한 번 호출하고 연결을 확인한다. 참여 화면 설정 파일의 bot-usdt.sale 및 gsAGR와 pol-usdc.intake의 source, gateway, settlement, ath에 검증한 주소를 등록한다. 설정 전에는 Polygon 탭에서 예상 수량만 볼 수 있다.

## 예약부터 지급까지

1. 공급자와 참여자가 payer(Polygon 납입 지갑), beneficiary(BOT 수령 지갑), provider(양 체인에서 사용하는 공급자 주소), asset, amount(원토큰 최소 단위), depositBy, settleBy(UTC Unix 초), ilo(참 또는 거짓), nonce(32바이트)로 주문을 구성한다. amount는 JSON에서 정수 문자열로 전달한다. 정산 기한은 납입 기한보다 늦어야 한다. 두 기한 사이에 체인 확정과 증명 제출에 필요한 시간을 둔다. BOT 수령 지갑은 판매 계약에 가입된 회원이어야 한다.
2. 공급자는 BOT 게이트웨이에 가액 전액의 USDT를 승인하고 reserve(order)를 실행한다. 12 ATH 주문에서는 216.60 USDT가 실제로 예약된다. 예약이 확정된 후에 참여자가 예약 증명이 담긴 주문 파일을 받는다. 파일 형식은 `{"order": {…}, "reservation": {"blockHash": "0x…", "txHash": "0x…", "logIndex": 0, "signatures": ["0x…", "0x…"]}}`이다.
3. 참여자는 Polygon USDC 또는 ATH 탭에서 파일을 열고 원토큰 수량, 수령 지갑, 지급 수량과 기한을 확인한다. 화면은 연결 계약, 실제 예약 상태, 예약 증명, BOT 가입·모집 조건을 조회한다. 필요하면 기존 부족한 승인을 0으로 초기화하고 해당 수량을 승인한 후 deposit(order, reservation)에 서명한다.
4. Polygon 입금이 확정되면 누구나 해당 증명으로 BOT에서 settle(order, depositProof)를 호출할 수 있다. BOT 거래는 예약한 USDT를 모집 계약으로 옮기고 주문 조건을 검증해 USDR와 AGR를 수령 지갑에 한 번에 발행한다. 모집 단계 변경, 한도 초과 등으로 실패하면 같은 거래의 자금 이동과 발행도 함께 되돌아간다.
5. BOT 지급이 확정되면 누구나 Polygon에서 close(order, true, settlementProof)를 호출해 원토큰을 공급자에게 인도할 수 있다. 미정산 상태로 기한이 지난 경우에는 BOT에서 cancel(order)를 실행해 공급자의 예약 USDT를 반환한다. 이미 Polygon에 납입했다면 취소 확정 후 close(order, false, cancellationProof)가 원토큰을 납입자에게 돌려준다. 이미 지급한 주문은 취소할 수 없다.

## 확정 증명

검증자는 본인이 신뢰하는 원본 체인의 RPC와 운영자가 검증한 설정 파일로 다음 읽기 전용 명령을 실행한다. order.json에는 order 필드의 내용만 넣는다. 지원 이벤트는 BOT의 Reserved, Settled, Cancelled와 Polygon의 SourceDeposited다.

```sh
AEGORA_ORIGIN_RPC="$VALIDATOR_RPC_URL" node operator/polygon-evidence.cjs ../closed-beta/ilo-config.json order.json Reserved "$RESERVATION_TX_HASH"
```

이 도구는 네트워크, 상대 계약, ATH 주소, 성공 영수증, finalized 블록과 해당 높이의 블록 해시, 계약·이벤트·주문 ID가 일치하는 로그를 확인하고 서명 전 digest와 빈 proof를 출력한다. RPC가 최종 확정 블록을 제공하지 않으면 증명을 생성할 수 없다. 각 검증자는 검증한 digest의 32바이트에 EIP-191 메시지 서명을 한다. 제출자는 검증자 주소의 숫자값 오름차순으로 정확히 정족수만큼의 서로 다른 서명을 proof.signatures에 넣는다. 주문 ID는 양 체인, 두 계약, ATH 설정과 전체 주문을 묶는다.

체인 간 사실 확인은 검증자 정족수에 의존한다. 이 버전의 계약에는 검증자 교체 기능이 없다. 정족수가 중단되면 BOT 지급 또는 Polygon 원토큰 반환도 지연될 수 있다. 메인넷 가동에는 공급자의 실제 BOT 재원, 양 체인 최종성 검증, 독립 서명자 운영 및 증명 전달 담당자가 필요하다. 로컬 테스트는 실제 검증자 운영이나 외부 보안감사를 대신하지 않는다.

## BNB Smart Chain USDT

BNB USDT는 체인 56의 Binance-Peg USDT(0x55d398326f99059fF775485246999027B3197955, 18자리)만 받는다. 120 USDT 주문에는 BOT USDT 120개가 예약되어야 한다. 6자리 BOT USDT로 정확히 환산되지 않는 수량은 거절한다. 네이티브 BNB는 원본 체인의 가스비에 사용한다.

계약 디렉터리에서 `node operator/compile.cjs --source-intake`를 실행한다. BNB의 BnbUsdtSourceEscrow와 BOT의 BotBnbUsdtGateway에 상대 주소, 같은 검증자 명단과 정족수를 고정한다. 환산 단위, 양쪽 sourceChainId(56), peer, BOT settlement를 대조한 후 운영 지갑으로 bindBnbGateway를 호출한다. bnb-usdt.intake에는 검증한 source, gateway, settlement를 등록한다. 검증 도구의 마지막 인수에 `bnb-usdt`를 지정한다. 각 주문의 ID는 원본 체인, 자산과 계약 쌍에 묶인다. 입금, 확정, 지급 및 취소에 따른 반환 절차는 Polygon과 같다.
