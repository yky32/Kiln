# Data Model

Mirrors `docs/adr/ADR-005` (five-state loop), `ADR-006` (GitHub is truth), `ADR-008` (agents never block, humans decide at the verdict).

## WorkItem

```ts
type WorkItemStatus =
  | 'building' | 'ci' | 'review' | 'green' | 'merged'
  | 'stopped' | 'merged_out_of_band'

type FixReason = 'ci' | 'review'

/**
 * Exactly two. Neither is "the agent wants to ask something" — an ambiguity
 * produces a DecisionRecord and the agent proceeds (ADR-008 §2).
 */
type BlockerType = 'verification-missing' | 'agent-blocked'

type Blocker = {
  type: BlockerType
  /** The agent's own words about why it cannot proceed. Only for agent-blocked. */
  note?: string
  openedAt: string
}

type Playbook = 'feature' | 'bug-fix' | 'refactoring' | 'investigation' | 'prototype' | 'babysit' | 'shipping'

type WorkItem = {
  id: string
  repo: string
  prNumber: number
  title: string
  branch: string
  status: WorkItemStatus
  loopCount: number
  lastFixReason: FixReason | null
  /** Non-empty blockers hold the item in `building`. Checked before every forward transition. */
  blockers: Blocker[]
  /** Declared in v1 (PR body); enforced in v2. */
  playbook: Playbook
  playbookStep: number
  playbookStepCount: number
  /**
   * `git patch-id` of the head that reached green. A later synchronize with
   * the same patch-id keeps the verdict and does not loop back (ADR-008 §4).
   */
  greenPatchId: string | null
  /** Features whose paths this PR touches. Drives the verification-missing check. */
  featureRefs: string[]
  createdAt: string
  updatedAt: string
  greenAt: string | null
}
```

## LoopEvent

```ts
type LoopEvent = {
  id: string
  workItemId: string
  fromStatus: WorkItemStatus | null
  toStatus: WorkItemStatus
  actorRole: 'builder' | 'qa' | 'human' | 'system'
  fixReason?: FixReason
  evidenceId?: string
  note?: string
  createdAt: string
}
```

## Evidence

```ts
type EvidenceType = 'ci' | 'review' | 'test' | 'diff' | 'journey'

type Evidence = {
  id: string
  workItemId: string
  type: EvidenceType
  status: 'pass' | 'fail' | 'pending'
  summary: string
  link?: string
  /** For type === 'journey': which feature file this ran. */
  featureRef?: string
  /** The head SHA the evidence was produced at. Verdicts are per-head. */
  headSha?: string
  /**
   * For type === 'review': normalized key for the rule the comment expresses.
   * v1: first sentence, lowercased. v2: AI-extracted intent. Read by the
   * Rules Ladder Detector (v3).
   */
  ruleKey?: string
  createdAt: string
}
```

## DecisionRecord

A fact about a decision the agent already made. Not a request, not a status — there is nothing to decide because it was decided. The human reviews it at verdict time and overrides via review comment if they disagree.

```ts
type DecisionOption = {
  id: string
  label: string
  consequence: string
}

type DecisionRecord = {
  id: string
  workItemId: string
  question: string
  chosen: string            // option id
  options: DecisionOption[] // 2–4, including the chosen one
  rationale: string
  /** Parsed from `## Tradeoffs` in the PR body. */
  source: 'pr-tradeoffs'
  createdAt: string
  /** Head SHA when this record was written. A changed patch may replace it with a new record. */
  headSha: string
}
```

Records are immutable. If the human overrides ("pick B"), the agent writes a **new** record on the new head. Both remain in the history — what was asked, what was chosen, what was overridden.

## FeatureMap

Adopted from pstack `create-verification-skill`. A feature file is a user-POV journey, not a spec heading.

```ts
type JourneyStep = {
  n: number
  /** What the user does. */
  action: string
  /** The exact command that drives it. */
  command: string
  /** The observable end state that proves the step. */
  expect: string
}

type FeatureEntry = {
  /** `verify-<app>/features/<feature>.md` */
  ref: string
  title: string
  /** Four H2s from the file, verbatim. */
  subFeatures: string[]
  howToReach: string[]
  /** The Driving section parsed into steps. Empty = unmapped. */
  journey: JourneyStep[]
  gotchas: string[]
  /** Glob paths this feature owns. A PR touching them owes a journey run. */
  paths: string[]
  lastJourneyAt: string | null
  lastJourneyHead: string | null
  lastJourneyResult: 'pass' | 'fail' | null
}

type FeatureLink = {
  featureRef: string
  workItemId: string
}
```

**States of a feature, derived:**

| State | Meaning |
|---|---|
| `unmapped` | `journey.length === 0` — spec exists, nobody can prove it works |
| `unverified` | journey exists, `lastJourneyAt === null` |
| `stale` | journey ran, but at a head older than the latest touch |
| `verified` | journey passed at the current head |

## Approval

```ts
type Approval = {
  id: string
  workItemId: string
  action: 'merge' | 'deploy' | 'config-change' | 'force-push'
  approvedBy: string
  status: 'approved' | 'rejected'
  reason?: string
  createdAt: string
}
```

## Session

A signed-in person. Hosted sign-in uses GitHub OAuth so the board can identify who submitted the use case. Local operator sign-in remains available only in local development when GitHub OAuth credentials are not set.

```ts
type Session = {
  id: string
  displayName: string
  githubLogin: string | null
  githubId: number | null
  createdAt: string
}

type SignInOptions = {
  github: boolean
  local: boolean
}
```

## UseCase

A person's request. The board shows it before a pull request exists.

```ts
type UseCaseStatus =
  | 'queued' | 'starting' | 'building' | 'testing'
  | 'opening_pr' | 'pr_open' | 'failed' | 'waiting_human'

type UseCase = {
  id: string
  request: string
  acceptanceExamples: string[]
  requestedBy: string
  repo: string
  /** Project this use case belongs to. Null only on rows created before projects existed. */
  projectId: string | null
  status: UseCaseStatus
  stage: string
  issueNumber: number | null
  issueUrl: string | null
  prNumber: number | null
  prUrl: string | null
  error: string | null
  runId: string | null
  createdAt: string
  updatedAt: string
  /** Thinking process the factory will use, copied from the project at read time. */
  thinkingProcess?: ThinkingProcess
  /** Optional API spec supplied at intake. */
  apiSpec?: string | null
  architectureProposal?: ArchitectureProposal | null
  architectureStatus?: 'pending' | 'proposed' | 'approved' | 'sent_back'
  architectureNote?: string | null
}

type ArchitectureProposal = {
  architecture: string
  dataDesign: string
  taskSplit: Array<{ id: string; title: string; dependsOn: string[] }>
  summary?: string
}
```

`waiting_human` means a person must decide. Before product code, that decision is the architecture plan: approve or send back. After the loop, merge stays on GitHub.

## FactoryRun

One attempt by kiln-agent to work a use case. Core starts the run. The agent reports stage events. The run never merges.

```ts
type FactoryRun = {
  id: string
  useCaseId: string
  status: UseCaseStatus
  stage: string
  error: string | null
  startedAt: string
  updatedAt: string
}

type RunEvent = {
  id: string
  runId: string
  useCaseId: string
  stage: string
  note?: string
  createdAt: string
}
```

## Project

The product people work on. One project is one line on the control room. A signed-in person creates a project and names it. The project then connects one or more existing GitHub `owner/name` repos that person can reach. A use case belongs to one project and targets one repo on that project.

Core seeds one default project named Factory whose repos are today's `GITHUB_REPOS` (or `yky32/kiln-core`). Existing use cases attach to that project, so the current single-factory path keeps working.

```ts
type Project = {
  id: string
  name: string
  repos: string[]
  thinkingProcess: ThinkingProcess
  createdAt: string
  updatedAt: string
}

type GitHubRepoOption = {
  fullName: string
  private: boolean
  description: string | null
}
```

`GET /projects` lists projects. `POST /projects` creates one. `GET /projects/:id/repos` lists attached repos. `POST /projects/:id/repos` connects a repo. `GET /github-repos` lists GitHub repos the signed-in person can reach. GitHub stays the source of truth. Kiln attaches repos that already exist. It does not create a GitHub repo.

## Thinking process

The factory owner's configuration of the agent's thinking process. One process per project. Taken from the pstack skills: playbook match, principle groups, reasoning budget, owner notes, whether the agent proceeds on reversible choices, and whether proof on the real artifact is required. The skills do not describe a pyramid.

```ts
type PrincipleGroup = 'core' | 'architecture' | 'verification' | 'delegation' | 'meta'
type ThinkingPlaybook = 'auto' | 'feature' | 'bug-fix' | 'refactoring' | 'investigation'
type ReasoningBudget = 'large' | 'medium' | 'small'

type ThinkingProcess = {
  playbook: ThinkingPlaybook
  principleGroups: PrincipleGroup[]
  reasoningBudget: ReasoningBudget
  ownerNotes: string
  neverBlockOnHuman: boolean
  proveItWorks: boolean
}
```

`GET /projects/:id/thinking-processes` reads it. `PUT /projects/:id/thinking-processes` updates it. Defaults: playbook `auto`, all five principle groups, budget `large`, empty owner notes, `neverBlockOnHuman` true, `proveItWorks` true. Investigation is read-only. Merge is not configurable. Kiln never merges.

## Control room

Derived on `GET /runs`. Not stored. Home, Inbox, and Jobs read this board. One project is a line. Each use case or unlinked pull request on that project's repos is a train.

```ts
type HoldReason = 'check_failed' | 'review_open' | 'person_must_act'
type TrainMotion = 'moving' | 'held' | 'arrived'

type ControlTrain = {
  id: string
  useCaseId: string | null
  runId: string | null
  request: string
  requestedBy: string
  mine: boolean
  repo: string
  status: string
  stage: string
  station: number
  motion: TrainMotion
  held: boolean
  holdReasons: HoldReason[]
  waitingOnYou: boolean
  prUrl: string | null
  prNumber: number | null
  workItemStatus: WorkItemStatus | null
  error: string | null
  /** True after the AI reviewer recorded a verdict on this run. */
  reviewerRan?: boolean
  reviewVerdict?: 'approved' | 'changes_requested' | null
  reviewSummary?: string | null
  loopCount?: number
  loopLimit?: number
  lastFixReason?: 'ci' | 'review' | null
  /** Original acceptance examples from the use case. */
  acceptanceExamples?: string[]
  /** Latest CI result a person needs before merging. */
  ciStatus?: 'pass' | 'fail' | 'pending' | null
  ciSummary?: string | null
  /** Notes from the last CI or review retry, when a retry happened. */
  failureNotes?: string | null
  /** Playbook the builder matched or the owner pinned. */
  thinkingPlaybook?: string | null
  /** Current thinking-process step, such as restating or proving. */
  thinkingStep?: string | null
  /** Latest thinking-process note from the run. */
  thinkingNote?: string | null
  /**
   * A mid-run question. Present only when a decision cannot be undone,
   * or when the request is unclear. The train holds until a person answers.
   */
  humanQuestion?: {
    prompt: string
    reason: 'irreversible' | 'unclear'
    options: string[]
  } | null
  updatedAt: string
}

type ControlLine = {
  id: string
  name: string
  trains: ControlTrain[]
}

type RunsResponse = {
  live: boolean
  lines: ControlLine[]
}
```

A train is held when a check failed, a review is open, or a person must act. `waiting_human` is a person-must-act hold. After CI, a factory train stays at CI until the AI reviewer records a verdict. Review then means that reviewer ran. If CI fails or review asks for changes, the factory restarts the builder on the same branch until the loop limit. After that limit the train is held for a person. `waitingOnYou` is true when that held train was requested by the signed-in person. A waiting train shows the title, one status, the ask, the next action, the original request, CI result, AI reviewer verdict, and Open pull request. `humanQuestion` is present only when the agent stopped because a decision cannot be undone, or because the request is unclear. Merge stays on GitHub. Kiln never merges.

## Pull request graph

Derived on `GET /pull-requests/:owner/:repo/:number`. Not stored. Nested collections are `GET .../commits`, `GET .../checks`, and `GET .../reviews`. The job drawer opens the GitHub pull request; merge stays on GitHub. Kiln never merges.

```ts
type CheckVerdict = 'pass' | 'fail' | 'pending' | 'none'

type PullRequestCommit = {
  sha: string
  shortSha: string
  message: string
  author: string
  committedAt: string
  htmlUrl: string
  parents: string[]
}

type PullRequestCheck = {
  name: string
  status: string
  conclusion: string | null
  state: CheckVerdict
  htmlUrl: string | null
}

type PullRequestReview = {
  id: number
  reviewer: string
  state: 'approved' | 'changes_requested' | 'commented' | 'dismissed' | 'pending'
  submittedAt: string | null
  htmlUrl: string | null
}

type PullRequestSummary = {
  repo: string
  number: number
  title: string
  branch: string
  state: 'open' | 'closed'
  merged: boolean
  htmlUrl: string
  headSha: string
  author: string
  checksState: CheckVerdict
  reviewState: 'approved' | 'changes_requested' | 'none'
  updatedAt: string
}

type PullRequestGraph = {
  live: boolean
  pullRequest: PullRequestSummary
  commits: PullRequestCommit[]
  checks: PullRequestCheck[]
  reviews: PullRequestReview[]
}
```

## Notes

- Keep models simple at first
- Prefer append-only events for auditability
- **A non-empty `blockers` array overrides evidence.** But there are only two blocker types, and neither is a question.
- **Decision records are not blockers.** They are what the human reads *instead of* the diff.
- **Verdicts are per-head and per-patch.** A changed patch-id resets; an unchanged one preserves.
- A decision record is *during* the build (written by the agent, read by the human). An approval is *after* green. Do not merge the concepts.
