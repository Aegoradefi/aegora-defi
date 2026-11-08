"""Reproducible lexical inventory; not an AST or a coverage measurement."""
from pathlib import Path
import re
import json
from collections import Counter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'bottom-up'

def mask_comments(text):
    return re.sub(r'/\*.*?\*/|//[^\n]*', lambda m: ''.join('\n' if c == '\n' else ' ' for c in m.group()), text, flags=re.S)

def main():
    tests = sorted((ROOT / 'src/test').rglob('*.t.sol'))
    test_text = {p.relative_to(ROOT).as_posix(): mask_comments(p.read_text()) for p in tests}
    records = []
    for folder in ['src', 'contracts']:
        for file in sorted((ROOT / folder).rglob('*.sol')):
            rel = file.relative_to(ROOT).as_posix()
            text = mask_comments(file.read_text())
            funcs = []
            for m in re.finditer(r'\b(function\s+\w+|constructor|receive|fallback)\s*\([^)]*\)[^;{]*', text):
                signature = ' '.join(m.group().split())
                funcs.append({'line': text.count('\n',0,m.start())+1, 'signature': signature})
            definitions = re.findall(r'\b(?:abstract\s+contract|contract|library|interface)\s+(\w+)',text)
            # Name/import reference is a candidate only: it does not establish test execution or coverage.
            references = [p for p,t in test_text.items() if any(re.search(r'\b'+re.escape(n)+r'\b',t) for n in definitions)] if '/test/' not in rel else []
            records.append({'path':rel,'kind':'test' if rel.startswith('src/test/') else 'script' if rel.startswith('src/scripts/') else 'proposal' if rel.startswith('src/proposals/') else 'source', 'definitions':definitions,'spdx':re.findall(r'SPDX-License-Identifier:\s*(\S+)',file.read_text()),'imports':re.findall(r'\bimport\s+(?:[^;]*?\bfrom\s+)?[\"\']([^\"\']+)[\"\']\s*;',text),'functions':funcs,'candidate_test_files':references})
    summary = {'total_solidity_files':len(records),'kinds':dict(Counter(x['kind'] for x in records)),'foundry_test_files':len(tests),'function_declarations':sum(len(x['functions']) for x in records),'method':'lexical scan; overloads retained, comment-free; candidates are not coverage'}
    (OUT/'inventory.json').write_text(json.dumps({'summary':summary,'files':records},ensure_ascii=False,indent=2)+'\n')
    lines=['# 전체 기능 목록','', '함수 선언과 import를 주석 제거 후 정규식으로 수집했다. AST 분석이나 테스트 커버리지가 아니다. 자동 getter와 상속 함수는 별도로 펼치지 않았다. 함수 없는 파일도 포함한다.','',f"Solidity {len(records)}개 / 기존 Foundry 테스트 {len(tests)}개",'']
    for rec in records:
        lines += [f"## {rec['path']}",'',f"구분: {rec['kind']} / 정의: {', '.join(rec['definitions']) or '파일 수준 함수'}",'','의존 import: '+(', '.join('`'+x+'`' for x in rec['imports']) or '없음'),'']
        lines += [f"- L{f['line']}: `{f['signature']}`" for f in rec['functions']]
        lines += ['', '기존 테스트 참조 후보: '+(', '.join(rec['candidate_test_files']) or '자동 탐지 없음'),'']
    (OUT/'FUNCTIONS.md').write_text('\n'.join(lines))
    print(json.dumps(summary,ensure_ascii=False))

if __name__=='__main__':
    main()
