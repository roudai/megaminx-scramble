# Implementation Plan: [FEATURE]

**Branch**: `[###-feature-name]` | **Date**: [DATE] | **Spec**: [link]

**Input**: Feature specification from `/specs/[###-feature-name]/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

[Extract from feature spec: primary requirement + technical approach from research]

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: [e.g., Python 3.11, Swift 5.9, Rust 1.75 or NEEDS CLARIFICATION]

**Primary Dependencies**: [e.g., FastAPI, UIKit, LLVM or NEEDS CLARIFICATION]

**Storage**: [if applicable, e.g., PostgreSQL, CoreData, files or N/A]

**Testing**: [e.g., pytest, XCTest, cargo test or NEEDS CLARIFICATION]

**Target Platform**: [e.g., Linux server, iOS 15+, WASM or NEEDS CLARIFICATION]

**Project Type**: [e.g., library/cli/web-service/mobile-app/compiler/desktop-app or NEEDS CLARIFICATION]

**Performance Goals**: [domain-specific, e.g., 1000 req/s, 10k lines/sec, 60 fps or NEEDS CLARIFICATION]

**Constraints**: [domain-specific, e.g., <200ms p95, <100MB memory, offline-capable or NEEDS CLARIFICATION]

**Scale/Scope**: [domain-specific, e.g., 10k users, 1M LOC, 50 screens or NEEDS CLARIFICATION]

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

[Gates determined based on constitution file]

- [ ] I. 既存のサイトと同じ結果: スクランブルの形が wca-scramble.js と、状態が scramble-sim.js と一致するか（サイトから書き出した期待値で確かめるか）。違えるなら原則の変更として記録したか
- [ ] II. 同じ乱数なら同じ結果: 乱数の関数を渡せるか／乱数の使い方（回数・順番・`< 0.5`）がサイトと同じか／既定は crypto.getRandomValues で、無ければエラーか／状態の計算に乱数・時刻を使わないか
- [ ] III. 依存は megaminx-image だけ: 実行時の依存が megaminx-image だけか／その公開の API だけを使うか／配色を自分で持たないか／DOM・canvas 非依存・描画なし／型定義あり／ESM・Node 22.12 以上
- [ ] IV. 上面の状態はそのまま渡せる形: 26 個の色（Color）を Sticker order で返すか／scheme（既定は DEFAULT_SCHEME、12 面すべて）／面の回転を並べた手順で megaminx-image と照らし合わせるか
- [ ] V. テストを先に: テストを先に書いて失敗を確かめる計画か。期待値・決まった乱数・照らし合わせ・エラーのテストがあるか
- [ ] VI. 小さく安定した公開の API: 公開面は最小か。API・同じ乱数から出るスクランブル・並び順の変更はメジャー版上げか
- [ ] VII. 間違いはエラーにする: 不正な入力（手順・形式の名前・オプション・乱数・scheme）はどこが悪いか分かるエラーになるか
- [ ] VIII. 必要なものだけ作る: スクランブルを作る・読む・上面の状態の 3 つに要るものだけか。132 枚の状態を持ち、広げられる作りか
- [ ] IX. 文書: README（英語）・例の画像をパッケージで作り直せるか。開発の文書は日本語か

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)
<!--
  ACTION REQUIRED: Replace the placeholder tree below with the concrete layout
  for this feature. Delete unused options and expand the chosen structure with
  real paths (e.g., apps/admin, packages/something). The delivered plan must
  not include Option labels.
-->

```text
# [REMOVE IF UNUSED] Option 1: Single project (DEFAULT)
src/
├── models/
├── services/
├── cli/
└── lib/

tests/
├── contract/
├── integration/
└── unit/

# [REMOVE IF UNUSED] Option 2: Web application (when "frontend" + "backend" detected)
backend/
├── src/
│   ├── models/
│   ├── services/
│   └── api/
└── tests/

frontend/
├── src/
│   ├── components/
│   ├── pages/
│   └── services/
└── tests/

# [REMOVE IF UNUSED] Option 3: Mobile + API (when "iOS/Android" detected)
api/
└── [same as backend above]

ios/ or android/
└── [platform-specific structure: feature modules, UI flows, platform tests]
```

**Structure Decision**: [Document the selected structure and reference the real
directories captured above]

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |
