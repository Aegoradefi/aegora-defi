# 바텀업 구현·검증 계획

- [x] ZIP 구조와 README 불일치 확인
- [x] 하위 계산·형변환·문자열·배열 구현 읽기
- [x] 전체 Solidity 파일의 함수·import·기존 테스트 목록 생성
- [x] 외부 의존성이 없는 기초 라이브러리 7개 일부 함수를 실제 EVM에서 실행 (123개 통과)
- [x] ILO와 테스트 대역의 연결을 실제 EVM에서 실행 (19개 통과)
- [x] 결과·누락 기능·통합 순서를 보고서로 정리
- [ ] Kernel 및 ROLES → MINTR/TRSRY → PRICE/RANGE 순서로 기존 테스트 실행
- [ ] ILO의 USDC·gATH·NFT·추천인 연결 테스트
- [ ] 누락된 Aegis 전용 기능의 사양 확정 후 구현
- [ ] 상위 정책 및 전체 시나리오 통합 검증

원본 구현은 우선 보존한다. 새 하네스는 기존 Solidity 함수를 직접 호출한다.
현재 검증은 로컬 EVM 검증이며 실배포 코드나 온체인 담보 검증을 의미하지 않는다.

## 공식 소스 확보 후 진행 상태

- [x] 공식 Aegis 저장소와 ZIP 814개 파일의 Git blob SHA 일치 확인
- [x] Olympus → Aegis의 실제 부모 커밋 및 도달 가능한 3,966개 commit history 조회
- [x] 공식 추가 Solidity 24개 확보 및 함수 선언 237개 목록화
- [x] aegis-original 보존, aegis-upstream 추가 및 develop에 통합
- [ ] 추가 24개 소스의 의존성·컴파일 설정을 확인하고 테스트 작성·실행
- [ ] ATH/GATH/NFT/Membership/Treasury를 대역 대신 연결한 ILO 검증
- [ ] 새 스테이킹·본드·보상 기능을 바텀업으로 검증

## 계승과 발전의 문서화

- [x] Olympus → Aegis → Aegora의 기술적 계보와 개발 이야기를 README 및 STORY.md에 반영
- [x] 공개된 코드, 로컬 검사 결과, 앞으로 구현할 조합 기능을 구분
- [ ] 공동 적립·지급·탈퇴·환불·의사결정 사양을 기능별 테스트 조건으로 구체화
