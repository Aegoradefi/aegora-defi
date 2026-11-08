# Aegora

**함께 모으고, 견고하게 지키다.**

A decentralized savings cooperative focused on transparent reserves, member participation, and verifiable asset controls.

Aegora는 Olympus의 자산 관리 기반과 Aegis의 참여 구조를 계승해, 공동 저축·상호부조·구성원 참여를 결합하는 탈중앙화 금융 시스템을 목표로 하는 개발 프로젝트입니다.

## Olympus → Aegis → Aegora

**프로토콜의 준비금에서, 참여자의 연결로, 함께 쌓고 지키는 금융으로.**

Olympus는 Treasury와 토큰 발행, 본드와 스테이킹 등 온체인 금융의 토대를 발전시켰습니다. Aegis는 Olympus V3 저장소를 기반으로 자체 토큰·예치·보상 계약과 Membership·초기 모금 기능을 공개하며 참여자의 관계를 더했습니다.

Aegora는 이 계보를 바탕으로 공동 저축과 상호부조를 위한 탈중앙화 조합을 만들고자 합니다. 구성원이 함께 적립하고 자산과 지급 의무를 확인하며, 명확한 이용·탈퇴·환불 규칙에 따라 운영되는 시스템이 목표입니다. 작은 기능부터 구현·테스트하고 하나로 통합하는 바텀업 개발로 계승을 구체화합니다.

[계승과 발전의 이야기](bottom-up/STORY.md) · [코드로 확인한 계보](bottom-up/HISTORY.md)

## 개발 원칙

- 작은 기능부터 구현하고 독립적으로 테스트한 뒤 모듈과 전체 시스템으로 통합합니다.
- 누적 입금액·실제 보유 자산·지급 의무를 구분합니다.
- 발행·출금·운영·업그레이드 권한을 명시하고 검증합니다.
- 공동 적립·순번 지급·탈퇴·연체·환불 등 조합 규칙은 사양과 테스트를 먼저 확정합니다.

## 현재 상태

사용자가 제공한 Aegis V3 ZIP의 814개 파일이 공식 원격의 `b02cad49` 커밋과 모두 일치함을 확인했습니다. 이후 공식 `7a938cb9` 커밋에 추가된 ATH·Membership·스테이킹·Treasury 등 Solidity 24개를 가져와 현재 원본 기반 Solidity는 551개입니다. 직접 포크 원본은 OlympusDAO/olympus-v3입니다. Aegora의 공동 저축 및 조합 기능은 앞으로 구현할 목표이며 현재 완성된 기능이 아닙니다.

ZIP 기준 Solidity 527개 파일을 변경 없이 보존하고 공식 추가 소스 24개를 연결했습니다. 추가된 24개 파일은 아직 실행 검증하지 않았습니다. 기초 라이브러리 일부 기능 123개 검사와 원본 ILO의 테스트 대역 연결 19개 검사가 로컬 EVM에서 통과했습니다. 기존 Foundry 테스트 192개와 전체 프로토콜 통합 검증은 미실행 상태입니다.

## 검토 자료와 실행

- [1차 검토 보고서](bottom-up/REPORT.md)
- [ZIP 기준 함수·의존 파일 목록](bottom-up/FUNCTIONS.md)
- [공식 추가 소스 24개 기능 목록](bottom-up/AEGIS_FUNCTIONS.md)
- [원격 출처 및 과거 이력](bottom-up/HISTORY.md)
- [개발 체크리스트](bottom-up/PLAN.md)
- [원본 파일 무결성 기록](bottom-up/source-integrity.json)

```bash
cd bottom-up
npm ci --ignore-scripts
npm test
```

## 출처 및 라이선스

기존 README는 `UPSTREAM_README.md`에 보존합니다. 원본 ZIP은 공식 [aegis-defi/aegis-defi-v3](https://github.com/aegis-defi/aegis-defi-v3)의 `b02cad4911fd2914a2298ad97fd20053994e03e3`와 파일 전체가 일치합니다. 공식 추가 소스는 `7a938cb9b54bdc21b9734518335c0a6e33839602`에 고정합니다. 실제 배포 코드와의 일치는 아직 확인하지 않았습니다.

기존 파일의 SPDX 및 저작권 표기를 유지합니다. 원본에는 AGPL 계열·MIT·BUSL-1.1·UNLICENSED 등 여러 표기가 포함되어 있으므로 전체 코드를 하나의 신규 라이선스로 재지정하지 않습니다.

현재 연구·개발 단계이며 자산 보호는 설계 목표입니다. 현재 구현이 은행 인가, 예금자보호 또는 원금 보장을 제공한다는 의미는 아닙니다.

## 브랜치 운영

- `aegis-original`: 제공된 Aegis ZIP의 원본 스냅샷. 원본 비교 기준으로 보존합니다.
- `aegis-upstream`: 공식 Aegis `7a938cb9`까지의 소스 스냅샷을 보존합니다.
- `develop`: Aegora의 기능별 구현·테스트·통합을 진행합니다.
- `main`: 검토 및 검증을 마친 변경을 통합합니다. 초기 업로드는 draft PR에서 검토합니다.

공식 원격의 과거 Git 이력을 조회·확보했고 출처를 기록했습니다. Aegora 저장소 자체는 스냅샷 import로 시작했으며 과거 커밋 3,966개를 Aegora의 Git 부모 이력으로 이식한 것은 아닙니다. 원본 커밋 표기와 파일 해시는 `bottom-up/IMPORT.md`와 `bottom-up/source-integrity.json`에 기록합니다.

## 현재 전체 검사 상태

원본 `pnpm run lint`, `pnpm build`, `pnpm run lint:check`, `pnpm run test`를 시도했지만 패키지 관리자 자동 의존성 준비 과정에서 실패했습니다. 주된 오류는 ZIP 작업 폴더에 Git 메타데이터가 없어 postinstall의 submodule 명령이 실패한 것입니다. 별도 lint 재시도는 40초 제한으로 중단됐습니다. Foundry와 Solidity 의존성, 포크 테스트 RPC 설정까지 해결한 후 전체 검사를 다시 실행해야 합니다. 현재 통과한 142개 로컬 EVM 검사는 전체 검사를 대신하지 않습니다.
