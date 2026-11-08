# Aegora

**함께 모으고, 견고하게 지키다.**

A decentralized savings cooperative focused on transparent reserves, member participation, and verifiable asset controls.

Aegora는 이지스의 수호 개념을 계승하고, 공동 저축·상호부조·구성원 참여를 결합하는 탈중앙화 금융 시스템을 목표로 하는 개발 프로젝트입니다.

## 개발 원칙

- 작은 기능부터 구현하고 독립적으로 테스트한 뒤 모듈과 전체 시스템으로 통합합니다.
- 누적 입금액·실제 보유 자산·지급 의무를 구분합니다.
- 발행·출금·운영·업그레이드 권한을 명시하고 검증합니다.
- 공동 적립·순번 지급·탈퇴·연체·환불 등 조합 규칙은 사양과 테스트를 먼저 확정합니다.

## 현재 상태

사용자가 제공한 Aegis V3 ZIP을 바탕으로 초기 검토를 진행했습니다. 실제 소스는 Olympus V3 기반이 중심이며, README에 설명된 Aegis 전용 구현 다수가 포함되어 있지 않습니다. Aegora의 공동 저축 및 조합 기능은 앞으로 구현할 목표이며 현재 완성된 기능이 아닙니다.

원본 Solidity 527개 파일을 보존했습니다. 기초 라이브러리 일부 기능 123개 검사와 원본 ILO의 테스트 대역 연결 19개 검사가 로컬 EVM에서 통과했습니다. 기존 Foundry 테스트 192개와 전체 프로토콜 통합 검증은 미실행 상태입니다.

## 검토 자료와 실행

- [1차 검토 보고서](bottom-up/REPORT.md)
- [전체 함수·의존 파일 목록](bottom-up/FUNCTIONS.md)
- [개발 체크리스트](bottom-up/PLAN.md)
- [원본 파일 무결성 기록](bottom-up/source-integrity.json)

```bash
cd bottom-up
npm ci --ignore-scripts
npm test
```

## 출처 및 라이선스

기존 README는 `UPSTREAM_README.md`에 보존합니다. 원본 ZIP의 커밋 표기는 `b02cad4911fd2914a2298ad97fd20053994e03e3`이며 원격 저장소·실제 배포 코드와의 일치는 확인하지 않았습니다.

기존 파일의 SPDX 및 저작권 표기를 유지합니다. 원본에는 AGPL 계열·MIT·BUSL-1.1·UNLICENSED 등 여러 표기가 포함되어 있으므로 전체 코드를 하나의 신규 라이선스로 재지정하지 않습니다.

현재 연구·개발 단계이며 자산 보호는 설계 목표입니다. 현재 구현이 은행 인가, 예금자보호 또는 원금 보장을 제공한다는 의미는 아닙니다.

## 브랜치 운영

- `aegis-original`: 제공된 Aegis ZIP의 원본 스냅샷. 원본 비교 기준으로 보존합니다.
- `develop`: Aegora의 기능별 구현·테스트·통합을 진행합니다.
- `main`: 검토 및 검증을 마친 변경을 통합합니다. 초기 업로드는 draft PR에서 검토합니다.

원본 ZIP에는 Git 변경 이력이 없으므로 과거 이력을 가져온 fork는 아닙니다. 원본 커밋 표기와 파일 해시는 `bottom-up/IMPORT.md`와 `bottom-up/source-integrity.json`에 기록합니다.

## 현재 전체 검사 상태

원본 `pnpm run lint`, `pnpm build`, `pnpm run lint:check`, `pnpm run test`를 시도했지만 패키지 관리자 자동 의존성 준비 과정에서 실패했습니다. 주된 오류는 ZIP 작업 폴더에 Git 메타데이터가 없어 postinstall의 submodule 명령이 실패한 것입니다. 별도 lint 재시도는 40초 제한으로 중단됐습니다. Foundry와 Solidity 의존성, 포크 테스트 RPC 설정까지 해결한 후 전체 검사를 다시 실행해야 합니다. 현재 통과한 142개 로컬 EVM 검사는 전체 검사를 대신하지 않습니다.
