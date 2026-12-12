# Polygon 원터치 ILO 운영 검토

## 현재 상태

원터치의 기본 네트워크는 Polygon PoS(137)다. 판매가 연결되기 전에는 추천인을 확인한 뒤 기존 Polygon 가입 페이지로 이동한다. 회원 가입에는 USDC 승인이 필요 없다. 신규 회원만 이용할 수 있는 원터치 정책상 먼저 가입을 마친 지갑은 추후 원터치 ILO를 이용할 수 없다. 운영 전 기존 회원용 Polygon 참여 경로를 별도로 확인한다. BOT과 Polygon 중 한 곳에 이미 가입한 경우에도 같은 제한을 적용한다.

명시적인 BOT 초대와 체인 표시가 없는 예전 초대는 BOT에 유지한다. 추천인 주소만 입력할 때는 선택한 네트워크를 따른다. 기존 BOT 회원 계약, USDT 납입, USDR·AGR 발행 및 청구는 변경하지 않는다. Polygon과 BOT은 각각 토큰을 발행하며 자동 교환과 잔액 이전을 지원하지 않는다.

## 계약과 지갑

| 용도 | Polygon PoS 주소 |
| --- | --- |
| Circle 네이티브 USDC | `0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359` |
| 기존 회원·추천인 계약 | `0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d` |
| 배포 및 판매 개시 지갑 | `0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C` |
| 운용금 | `0x1fb7376BE2fCf9c02D4F59f6A8f46D023ba66489` |
| 출금준비금 | `0x04BB135F464671d5F61Dc10b3348C13aFa4d80bb` |
| 금고 및 향후 gsAGR 투표 개설 권한 | `0x5dC9cd28dBe17DC11e3DcEB0623C22b551b102b4` |

위 회원 계약 주소는 BOT의 정산 계약과 문자열이 같다. 네트워크와 용도까지 함께 확인한다. 회원 계약에 USDC를 보내지 않는다. Polygon 신규 ILO는 납입과 정산을 한 계약에서 처리한다. 이 계약이 USDC 승인 대상이고, 신규 Polygon USDR·AGR·gsAGR을 생성한다. 승인만으로 자산을 발행하지 않는다.

## 납입 및 정산 예시

- 120 네이티브 USDC 납입 한 건에서 108 USDR과 20 gsAGR을 지급한다. 20 AGR은 gsAGR 계약이 보관한다. 담보 적립이나 발행이 실패하면 같은 거래의 USDC 이체도 취소된다. USDR의 USDC 자동 상환은 지원하지 않는다.
- 기존 gsAGR 규칙을 적용해 양도를 제한하며 AGR로 교환할 때 5%를 소각한다. 20 gsAGR 전량 교환 시 19 AGR을 받는다. 자동 스테이킹은 없다.
- 모집 중에는 USDC를 계약이 보관한다. 마감 시 누구나 한 번 정산할 수 있고 운용금 75.6 USDC와 출금준비금 32.4 USDC가 지정 주소로 간다. 추천 재원은 총 12 USDC다. 유효한 추천인이 직접 추천인 1명뿐이면 6 USDC를 청구할 수 있고 미배정 6 USDC는 계약에 남는다. 이 버전에는 미배정액을 옮기는 별도 권한이 없다.
- 원터치 웹은 신규 회원에게만 열리지만, 판매 개시 후 계약의 직접 납입은 Polygon 등록 회원에게 허용된다. 계약은 지갑당 누적 한도와 주문 중복을 확인한다. 웹과 직접 호출의 차이를 판매 개시 전에 검토한다.

## 운영자가 결정할 조건

1회 최소 100 USDC, 지갑당 누적 50,000 USDC, 기존 판매와 같은 종료일인 2027년 2월 5일 00시 UTC를 적용했다. Polygon 판매 한도는 배포 인자로 100~200,000 USDC 범위에서 별도로 정한다. BOT과 실시간 합산되지 않는다. 합산 한도가 필요하면 두 체인의 별도 판매 한도와 정책을 먼저 결정한다. 남은 자리가 최소 납입액보다 적으면 마감 정산할 수 있다.

## 확인 절차

저장소 루트에서 실행한다. 운영 명령은 미서명 데이터 또는 검증 결과를 출력하며 개인 키를 읽거나 거래를 전송하지 않는다.

```sh
npm install --prefix contracts --no-package-lock
npm test
npm --prefix contracts test
node contracts/operator/compile.cjs --polygon-receipts > /tmp/polygon-ilo-artifacts.json
```

1. 승인된 한도를 USDC 단위로 지정해 `node contracts/operator/polygon-receipts.cjs plan CAP_USDC`를 실행한다. 운영 지갑에서 체인 137, 발신자, 생성 코드, 전송액 0과 수수료를 확인한다. 구형 `--polygon` 재고 정산용 배포 코드를 사용하지 않는다.
2. 별도 승인 후 배포했다면 `node contracts/operator/polygon-receipts.cjs verify CAP_USDC DEPLOY_TX`로 확정 거래, 배포 바이트코드와 지갑, 토큰·회원 계약, 미개시 상태를 확인한다. 이 단계에서 실제 납입은 계속 닫혀 있다.
3. 판매 개시 결정 후에만 위 검증 결과의 `activation`을 운영 지갑에서 확인한다. 개시 직후에는 웹 전환 전에도 등록 회원이 계약에 직접 납입할 수 있다. 개시를 되돌리거나 운영 지갑이 임의 인출하는 기능은 없다.
4. `node contracts/operator/polygon-receipts.cjs verify CAP_USDC DEPLOY_TX ACTIVATION_TX`에서 반환한 `record`로 `site/one-touch/polygon.mjs`의 `release`를 교체하는 별도 PR을 검토한다. 계약별 주소와 금고 잔액을 대조하고 회원용 안내, 정산·청구 경로, 약관 및 대시보드 표시를 확인한다. 확인 전에는 `null`을 유지한다.
5. 원터치에서 승인 대상과 납입 대상이 두 거래 모두 같은 Polygon 판매 계약인지 확인한다. 수령량을 확인할 때는 주문 ID, 정확한 USDC 입금, 두 발행 기록과 담보 이체를 모두 확인한다. 이미 제출한 거래는 다시 보내지 않는다.
