# Agent Instructions

## Implementation and Verification

- 착수·검증 차단·재개·리뷰 시 [CODING_STANDARDS.md](CODING_STANDARDS.md)를 읽는다.
- `pnpm test`는 `tests/debate-recovery.test.mjs`의 SIGKILL 복구 테스트 때문에 약 125초 걸려 도구의 기본 120초 제한을 넘는다. 300초 이상의 도구 제한을 주거나 백그라운드에서 실행한다.
- 작업트리에는 `.env`가 없어 `pnpm dev`·`vite preview`가 `Missing required secrets` 경고 뒤 오류 화면을 낸다. 화면을 확인하거나 측정할 때는 `VISITOR_ID_SECRET="$(openssl rand -hex 32)"`를 명령에 주입하고, 측정 전에 HTTP 200과 정상 화면(입력 폼)부터 확인한다. 이때 남는 `Missing required secrets: BRAVE_API_KEY` 경고는 웹 검색만 실패시킬 뿐 화면에는 영향이 없다.
- At every implementation step, do not perform excessive testing or proactively introduce complexity without confirmed requirements.
- Implement the simplest solution that satisfies confirmed requirements and follows existing project conventions.
- Do not add speculative abstractions, dependencies, configuration options, or support for hypothetical future use cases.
- Run checks proportionate to the scope and risk of the change, including required project checks. Repeat or broaden verification only when new changes, failures, or unresolved concerns justify additional checks.
- Before completing a task, verify that the changes stay within confirmed requirements and that relevant checks have been completed.

## Active Octocode Usage

- Actively use available Octocode skills and tools throughout implementation when their documented purpose matches the task.
- Before implementing code changes, use relevant Octocode capabilities to locate existing patterns, understand affected code paths, and ground implementation decisions in repository evidence.
- During implementation, use relevant Octocode capabilities for targeted code research, debugging, and change review.
- Do not skip applicable, available Octocode capabilities in favor of unsupported assumptions. Keep Octocode usage focused on the task and proportionate to the change.
- If an Octocode capability is unavailable, use available repository navigation and inspection tools, and report the limitation without claiming Octocode was used.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for `illuwa-soft/debate-agent` via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: root `GLOSSARY.md` plus `docs/adr/`, created lazily. See `docs/agents/domain.md`.
