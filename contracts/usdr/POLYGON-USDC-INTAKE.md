# Polygon USDC 주문 정산
Polygon PoS(137) 네이티브 USDC만 수령하며 BOT(677)의 예약 USDT로 정산한다. BNB USDT 경로와 BOT 직접 납입은 별도다. USDC 120개 주문은 정산 기준액 120이고, 추천 재원 10% 차감 후 108 USDR와 ILO 20 AGR(일반 10 AGR)을 받는다.

배포 전 양쪽 peer, paymentAsset, sourceChainId, 검증자 정족수와 BOT settlement 연결을 확인한다. 배포는 여기서 수행하지 않는다. 공급자의 BOT USDT 예약을 먼저 확정하고, Polygon에서 지정된 USDC를 납입한다. 확정 영수증의 주문 ID와 블록 해시를 검증한 정족수 증명으로 BOT에서 정산한다. 만료된 미정산 주문은 검증된 취소 증명으로 원토큰을 환불한다.

`node operator/compile.cjs --polygon-intake`로 ABI를 만들고, `operator/polygon-evidence.cjs`로 확정 영수증의 증명 입력을 검증한다.
