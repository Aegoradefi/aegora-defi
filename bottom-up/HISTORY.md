# 공식 출처와 과거 이력

확인일: 2026-11-08. 직접 확인한 기준과 추정 또는 미확인 사항을 구분한다.

## 계승의 의미

Olympus의 자산·권한 관리 기반, Aegis의 토큰·예치·보상 및 회원 관계, Aegora가 목표로 하는 공동 저축·상호부조 규칙을 순서대로 설명한다. [계승과 발전의 이야기](STORY.md)에 서술한 Aegora 조합 기능은 개발 목표이며 현재 완료된 구현으로 표시하지 않는다. 이 계보는 운영팀의 제휴나 공식 승계를 뜻하지 않는다.

Aegis 저장소는 Olympus V3의 fork이지만, Aegis 전용 스테이킹·sATH에는 Olympus V1 유래 구현도 있으므로 저장소 계보와 개별 기능의 유래를 구분한다.

## 확인한 저장소 계보

GitHub 저장소 메타데이터의 parent/source는 Aegis가 OlympusDAO/olympus-v3의 fork임을 표시한다. 이 문서는 Olympus → Aegis → Aegora의 코드 계보를 다룬다.

| 단계                                                              | 기준 커밋                                                                                                                               | 확인한 변경                                                  |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| [OlympusDAO/olympus-v3](https://github.com/OlympusDAO/olympus-v3) | [ab021c3ce817c6c26c566d5fde1d29c1b271f131](https://github.com/OlympusDAO/olympus-v3/commit/ab021c3ce817c6c26c566d5fde1d29c1b271f131)    | Aegis 초기 변경 직전 부모. Olympus에서 동일 SHA 조회 확인    |
| [Aegis](https://github.com/aegis-defi/aegis-defi-v3)              | [97f47992a68630da2238d3daec713002baad09f2](https://github.com/aegis-defi/aegis-defi-v3/commit/97f47992a68630da2238d3daec713002baad09f2) | README 변경                                                  |
| Aegis / 제공 ZIP                                                  | [b02cad4911fd2914a2298ad97fd20053994e03e3](https://github.com/aegis-defi/aegis-defi-v3/commit/b02cad4911fd2914a2298ad97fd20053994e03e3) | ILOV1.sol 추가. ZIP 814개 파일 모두 원격 Git blob SHA 일치   |
| Aegis / 공식 추가 소스                                            | [7a938cb9b54bdc21b9734518335c0a6e33839602](https://github.com/aegis-defi/aegis-defi-v3/commit/7a938cb9b54bdc21b9734518335c0a6e33839602) | 2026-10-11 UTC. Solidity 24개 추가, 기존 파일 수정·삭제 없음 |
| [Aegora](https://github.com/Aegoradefi/aegora-defi/tree/develop)    | develop                                                                                                                                 | 원본 보존, 기능 분해, 개별 테스트 후 통합                    |

공식 Aegis HEAD의 도달 가능한 Git 커밋은 3,966개이며 로컬 전체 commit history를 가져와 확인했다. 이 개수의 대부분은 fork 이전 Olympus 이력으로, 전부 Aegis 팀이 작성한 변경이라는 뜻이 아니다. 현재 clone은 blob 필터를 사용하므로 모든 과거 파일 본문까지 다운로드한 상태는 아니다.

## ZIP 이후 새로 확보한 기능

ATH, GATH, SenatorNFT, MembershipV1, AdminAggregatorV1, Proxies, AegisTreasury, AegisBondDepository/NoteKeeper, sATH, AegisStaking/V4, AegisDistributor/V2, 관련 인터페이스와 테스트용 계약 등 24개 파일이다. 함수 선언 237개를 보조 목록으로 정리했다. 상속 함수와 자동 getter는 별도다.

[ZIP → 최신 공식 소스 비교](https://github.com/aegis-defi/aegis-defi-v3/compare/b02cad4911fd2914a2298ad97fd20053994e03e3...7a938cb9b54bdc21b9734518335c0a6e33839602)

README에만 적혔던 모듈의 일부를 이제 실제 코드로 검토할 수 있다. SpiderWeb·EnergyAccumulator·Turbine·Turbocharger·BurnHandler·AegisLongStake 및 다른 명시 버전의 구현은 이번 추가 목록에서 확보되지 않았다. 최신 커밋 메시지가 빌드 설정·Hardhat 테스트·참조 proxy 사본을 언급하더라도 실제 diff에 추가된 것은 Solidity 24개뿐이므로 포함 여부는 파일로 판단한다.

## Aegora의 기록 방식

- aegis-original: 제공 ZIP 기준 기존 import를 변경 없이 보존한다.
- aegis-upstream: 공식 7a938cb9 소스를 기존 원본 스냅샷 위에 추가한다.
- develop: 기존 Aegora 변경과 aegis-upstream을 두 부모 커밋으로 연결한다.
- main: 초안 PR에서 검토한다. 자동 병합하지 않는다.

Aegora의 import 커밋은 새로 만든 커밋이다. 공식 upstream 과거 이력을 Aegora의 과거 Git 부모로 재작성하거나 복구한 것으로 표시하지 않는다. 원격 공식 커밋 링크와 파일 해시를 provenance 근거로 사용한다.

## 검증 범위

추가 24개 공식 파일은 원격 Git blob SHA 일치를 확인한다. 기존 142개 로컬 EVM 검사는 기초 라이브러리 일부와 기존 ILO 대역 연결에만 해당한다. 새 토큰·스테이킹·본드·Treasury·Membership 동작, 전체 빌드·포크 및 배포 일치는 아직 검증하지 않았다. 1차 REPORT.md와 FUNCTIONS.md는 제공 ZIP 당시의 분석 기록이다.
