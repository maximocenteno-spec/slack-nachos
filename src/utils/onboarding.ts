import type {
  OnboardingCtaButton,
  OnboardingSection,
  OnboardingTableSpec,
  ScenarioMessage,
} from '@shared/types';

export type OnboardingStatus = 'pending' | 'in_progress' | 'complete' | 'error';
export type OnboardingPhase = 'in_progress' | 'stalled' | 'complete';

export interface OnboardingTaskView {
  name: string;
  agent?: string;
  done: boolean;
}

export interface OnboardingSectionView {
  name: string;
  icon?: string;
  status: OnboardingStatus;
  tasks: OnboardingTaskView[];
  sourceLabel?: string;
}

export interface OnboardingView {
  supplier: string;
  initiatedBy?: string;
  supplierId?: string;
  region?: string;
  phase: OnboardingPhase;
  step: number;
  totalSteps: number;
  stepName: string;
  stepDescription: string;
  sections: OnboardingSectionView[];
  buttons: OnboardingCtaButton[];
}

const taskOf = (task: OnboardingSection['tasks'][number]) =>
  typeof task === 'string' ? { name: task } : { name: task.name, agent: task.agent };

// Mirrors renderOnboardingBlocks on the server: the table after `doneTasks` advances.
export const onboardingView = (spec: OnboardingTableSpec, doneTasks: number): OnboardingView => {
  let start = 0;
  const ranges = spec.sections.map((section) => {
    const range = { section, start, end: start + section.tasks.length };
    start = range.end;
    return range;
  });
  const total = start;
  const stallRange = ranges.find((range) => range.section.stall);
  const stallAt = stallRange ? stallRange.start + (stallRange.section.stallAfter ?? 0) : total;
  const complete = doneTasks >= total;
  const stalled = !complete && doneTasks === stallAt;

  const currentIndex = ranges.findIndex((range) => doneTasks < range.end);
  const step = currentIndex === -1 ? ranges.length : currentIndex + 1;
  const current = ranges[step - 1]?.section;

  const sections = ranges.map(({ section, start: from, end }) => {
    const sectionComplete = doneTasks >= end;
    const active = !sectionComplete && doneTasks >= from;
    const sectionStalled = !!section.stall && stalled && stallAt >= from && stallAt < end;
    const status: OnboardingStatus = sectionComplete
      ? 'complete'
      : sectionStalled
        ? 'error'
        : active
          ? 'in_progress'
          : 'pending';
    return {
      name: section.name,
      icon: section.icon,
      status,
      sourceLabel: sectionComplete ? section.sourceLabel : undefined,
      tasks: section.tasks.map((task, index) => ({
        ...taskOf(task),
        done: sectionComplete || (active && index < doneTasks - from),
      })),
    };
  });

  const stallSection = stallRange?.section;
  const defaultButtons: OnboardingCtaButton[] = [
    { text: 'Open in Agentforce Operations', actionId: 'actionId-resolve', style: 'primary' },
  ];
  const buttons = complete
    ? [...defaultButtons, ...(spec.completeCta?.buttons ?? [])]
    : stalled
      ? (stallSection?.stallCta?.buttons ?? [
          ...defaultButtons,
          { text: 'Resume Onboarding', actionId: 'actionId-resume' },
        ])
      : [...defaultButtons, { text: 'Pause Onboarding', actionId: 'actionId-resume' }];

  return {
    supplier: spec.supplier,
    initiatedBy: spec.initiatedBy,
    supplierId: spec.supplierId,
    region: spec.region,
    phase: complete ? 'complete' : stalled ? 'stalled' : 'in_progress',
    step,
    totalSteps: ranges.length,
    stepName: stalled ? (stallSection?.name ?? current?.name ?? '') : (current?.name ?? ''),
    stepDescription: complete
      ? (spec.completeCta?.message ?? '')
      : stalled
        ? (stallSection?.stallDescription ?? '')
        : (current?.description ?? ''),
    sections,
    buttons,
  };
};

export interface OnboardingStepInfo {
  table: ScenarioMessage;
  doneTasks: number;
}

// The onboarding table a step draws, and how many tasks it will have completed once it runs.
export const onboardingStep = (
  messages: ScenarioMessage[],
  index: number,
): OnboardingStepInfo | null => {
  const message = messages[index];
  if (message?.type === 'onboarding_table' && message.onboardingTable) {
    return { table: message, doneTasks: 0 };
  }
  if (message?.type !== 'onboarding_advance') return null;

  let tableIndex = index;
  while (tableIndex >= 0 && messages[tableIndex]?.type === 'onboarding_advance') tableIndex--;
  const table = messages[tableIndex];
  if (table?.type !== 'onboarding_table' || !table.onboardingTable) return null;
  return { table, doneTasks: index - tableIndex };
};
