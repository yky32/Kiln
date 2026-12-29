import type {
  PrincipleGroup,
  ReasoningBudget,
  ThinkingPlaybook,
  ThinkingProcess,
} from "@kiln/types";

/** Runtime copies of the shared thinking-process constants. The web bundler cannot load values from @kiln/types. */
export const PRINCIPLE_GROUPS: PrincipleGroup[] = ["core", "architecture", "verification", "delegation", "meta"];

export const THINKING_PLAYBOOKS: ThinkingPlaybook[] = ["auto", "feature", "bug-fix", "refactoring", "investigation"];

export const REASONING_BUDGETS: ReasoningBudget[] = ["large", "medium", "small"];

export const DEFAULT_THINKING_PROCESS: ThinkingProcess = {
  playbook: "auto",
  principleGroups: ["core", "architecture", "verification", "delegation", "meta"],
  reasoningBudget: "large",
  ownerNotes: "",
  neverBlockOnHuman: true,
  proveItWorks: true,
};
