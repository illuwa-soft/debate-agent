# #26 재개 인계 — 구현완료·검증대기

## 범위와 보존

- 실행일: 2026-11-23, macOS 로컬 호스트.
- 이슈: illuwa-soft/debate-agent #26, 부모 스펙 #21. 실제 GitHub 본문과 기존 issue-26.md, issue-26-retry.md, spec.md, REPO-1~5를 다시 읽었다.
- 작업 위치: `/Users/cinos81/works/debate-agent/.worktrees/issue-26-search-locale`
- 브랜치: `feat/issue-26-search-locale`
- 재개 전 SHA: `39f2b0509a70ccc0ea1cde5eabb37f6f74e7cb06`
- 보존 기능 SHA: `c326ce55f8926acd34c1b4b2e6019dea82711e6c`
- 병합한 통합 tip: `24371e1f6341dfcfd6c69773d39d75043e371e1c`
- 병합 후 검증 SHA: `4bccd936185143f6d5b1a4ac313f48b4c3680fa0`
- `git fetch origin` 후 `git merge spec/i18n-a11y` 실행. 충돌 없이 기존 검색 구현과 출처 lang을 보존했다. 검사 후 다시 merge하여 이미 최신임을 확인했다.
- 기능 재작성 없음. 부모 통합 브랜치로 역병합하지 않았다. 현재 재개 변경은 로컬 보존이며 원격 게시와 이슈/PR 영구 기록은 부모 담당자에게 인계한다.

## 즉시 보고한 인증 차단

승인 selector는 `env/cf/talk.illuwa.click/AI_GATEWAY_TOKEN`이다. 설치된 `/Users/cinos81/.local/bin/rbw-env` 소스를 읽었다. `--help`는 지원되지 않고 폴더명으로 해석되어 실패했다. 이 오류는 실제 승인 selector 조회 결과가 아니다.

그 뒤 다음 메타데이터 전용 조회를 실행한 결과는 `[]`였다.

```sh
rbw list --raw | jq '[.[] | select(.folder == "env/cf/talk.illuwa.click" and .name == "AI_GATEWAY_TOKEN") | {id,name,folder,type}]'
```

현재 로컬 rbw 목록에서 정확히 일치하는 항목이 0건이라는 증거다. 서버 저장소에도 없다고 단정하지 않는다. 비밀값 조회·출력·파일 기록·프로세스 주입은 하지 않았다. 검색 HTTP 요청은 0회다. 동일 인증 경로를 반복 시도하지 않았다.

앱 경로도 직접 확인했다.

- `workers/agents/webSearch.ts:6,63-79`: Brave Web Search 직접 URL과 `BRAVE_API_KEY`, `x-subscription-token`을 사용한다.
- `workers/providers/aiBindingFetch.ts:31-39`: AI 모델은 `dynamic/mix`, AI Gateway는 `default`이며 AI binding으로 실행한다. Brave 검색을 이 Gateway로 보내는 구현은 아니다.
- `.env.example:6-9`: `AI_GATEWAY_TOKEN`은 AI Gateway Read 권한의 조회·진단용이며 AI binding 실행에는 필요하지 않다고 명시한다.
- 따라서 승인된 Gateway 토큰을 Brave 직접 API 키로 간주하거나 검색 경로를 임의 변경하지 않았다.

필요한 사람 조치(담당자 미정): 승인 selector의 정확한 폴더·키 또는 동기화 상태를 확인하고, 현재 앱의 Brave 검색 요청에 사용할 인증 주입 경로를 승인해야 한다. Gateway 경유 검색이 의도라면 실제 검색 endpoint와 인증 계약부터 제공해야 한다. 토큰을 채팅으로 전달할 필요는 없다.

## 이번에 실행한 검사

기존 결과를 재사용하지 않았다. tdd, octocode-research, codebase-design을 읽고 Octocode 19.1.0 localSearch로 인증 사용처를 확인했다. 새 동작 변경이 없어 테스트를 새로 쓰지 않았다.

| 명령                                                                                 | 이번 결과                                         |
| ------------------------------------------------------------------------------------ | ------------------------------------------------- |
| `pnpm exec eslint ...` 최초 시도                                                     | 의존성 미설치로 eslint 없음                       |
| `pnpm install --frozen-lockfile`                                                     | 성공                                              |
| `node --test tests/web-search.test.mjs tests/ai-locale.test.mjs`                     | 6/6 성공                                          |
| `pnpm typecheck`                                                                     | 성공                                              |
| `pnpm build`                                                                         | 성공, BRAVE_API_KEY/VISITOR_ID_SECRET 미설정 경고 |
| `pnpm exec eslint workers/agents/webSearch.ts app/features/debate/CitationPanel.tsx` | 설치 후 성공                                      |
| `pnpm test`                                                                          | 94개 중 93 성공, 1 실패                           |

전체 테스트 실패는 `tests/debate-recovery.test.mjs:99` root SIGKILL 복구에서 actual `null`, expected `debate-begin-once`다. 이전 인계와 같은 실패를 이번에도 관찰했지만 기준 브랜치에서 별도로 재현하지 않았으므로 원인을 이번 작업에서 확정하지 않았다. 로그는 `node_modules/.cache/resume-26-test.log`이며 위 요약만으로 인계 가능하다. 전체 lint와 Storybook·브라우저·실제 모델 상담은 이번 실행에서 수행하지 않았다.

## 남은 인수와 재개

- 실제 검색 성공과 `web.results[*].language` 존재·값 형식은 미검증이다. 모의 `language: 'ja'`를 실제 관찰로 취급하지 않는다.
- 다섯 로캘 검색 매개변수, 원문 보존, 선택적 language 전달은 이번 모의 계약 테스트가 통과했다.
- 정확한 인증 경로 복구·승인 알림 후 같은 worktree에서 `git fetch origin`, `git status --short --branch`, `git merge spec/i18n-a11y`로 시작한다.
- 승인된 비밀은 설치 소스에서 확인한 rbw-env의 프로세스 주입 계약으로만 전달한다. 응답 전체나 토큰 대신 HTTP 상태, 항목 수, 항목별 language 유무·값만 기록한다.
- 실제 요청 성공 후 관련 테스트와 typecheck를 다시 실행하고 인수 증거를 이슈/PR에 게시한다. 필수 인수 미충족 동안 draft를 유지한다.
- 자동 재개 없음 — 복구 알림 또는 명시적 재개 요청 필요. 이번 실행에서 자동 재개 실행기는 확인하지 않았다.
- main 병합·배포·이슈 본문 수정·PR ready·이슈 닫기는 수행하지 않았다.
