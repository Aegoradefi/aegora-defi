# AGR 발행 테스트

```bash
cd bottom-up
npm ci --ignore-scripts
node run-agr.cjs
```

Aegora(AGR)는 9자리 소수 정밀도를 사용하는 ERC-20입니다. 로컬 Ganache에서 AGR와 기존 AegisTreasury를 프록시로 배포하고, Treasury를 통해 테스트 계정에 10,000 AGR를 발행합니다. 서명에 쓰이는 permit 도메인 이름도 Aegora로 설정합니다.

발행 권한과 초기화 잠금, 발행량, 전송 및 잔액을 검사합니다. 스왑·스테이킹 테스트에서는 같은 체인에서 AGR 배포와 발행을 재현해 잔액을 사용합니다. 이 스크립트의 메모리 체인은 실행 종료 시 함께 종료됩니다.
