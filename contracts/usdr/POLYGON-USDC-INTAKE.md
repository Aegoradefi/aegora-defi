# Polygon 네이티브 USDC 시작 금고

신규 자금의 시작 금고는 Polygon PoS 메인넷(137)에서 **Circle 네이티브 USDC**를 받아 보관한다. 이 금고로 납입한 자금은 Polygon에 남는다. POL은 이 네트워크의 가스비에 사용한다. USDC.e는 시작 금고의 납입 자산에서 제외한다.

기존 BOT 회원 자격, 예치금과 ILO 납입·정산 기록은 BOT에 유지한다. 새 금고 잔액과 기존 BOT 준비금은 각각 해당 체인의 자산으로 기록한다. 이 결정은 토큰 발행, 출금 조건 또는 수익 배분을 새로 정하지 않는다.

현재 저장소의 설정에는 신규 자금 금고 주소가 없다. 입금 화면을 열기 전에 Polygon의 실제 금고 주소와 자산 보관·인출 권한을 확인해야 한다. Circle이 공시한 주소는 USDC 토큰 계약 주소이므로 금고 수취 주소로 사용할 수 없다.

[Circle 네이티브 USDC 안내](https://developers.circle.com/stablecoins/usdc-contract-addresses) · [Polygon 메인넷 정보](https://docs.polygon.technology/pos/reference/rpc-endpoints)

## 입금 준비 상태 확인

회원 계약 주소, USDC 토큰 주소, 입금 금고 주소를 따로 관리한다. 회원 계약을 배포하거나 기본 초대 서명을 등록해도 자산 납입은 열리지 않는다. 지갑에 표시되는 USDC는 개인 잔액이다.

기존 USDRVault 방식의 후보가 있을 때 저장소 루트에서 `node contracts/operator/polygon-check.mjs`를 실행한다. 파일에 금고와 AGR이 미지정이면 `unconfigured`와 종료 코드 2를 반환한다. 두 주소가 있으면 Polygon 확정 블록에서 네이티브 USDC, 자릿수, 수수료, 보상 정책 계약과 담보 잔액을 확인한다. 담보 잔액이 해당 체인의 USDR 공급량보다 작으면 실패한다. 이 검사는 거래를 만들거나 입금을 허용하지 않는다.

이 방식에는 Polygon에 배포된 AGR과 정책 계약이 필요하다. 다른 보관 방식을 택한다면 별도의 인터페이스와 인출 권한을 검토한다. 조회가 성공해도 출금 권한, 프록시 변경 권한, 실제 사용 조건은 별도로 대조해야 한다. 기존 BOT 잔액을 Polygon의 담보로 합산하지 않는다.
