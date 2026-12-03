import type { OnboardingTask, ScenarioMessage } from '@shared/types';

/**
 * A static likeness of the animated onboarding table (`onboarding_table`): the
 * header facts, then each section with its tasks. Pure render — in Slack the
 * table animates task by task via chat.update.
 */
const taskName = (task: string | OnboardingTask) => (typeof task === 'string' ? task : task.name);

export function OnboardingTablePreview({ step }: { step: ScenarioMessage }) {
  const table = step.onboardingTable;
  if (!table) return <p className="sdc-msg-preview__text sdc-msg-preview__text--muted">No table configured.</p>;
  const facts = [
    table.supplier ? ['Supplier', table.supplier] : null,
    table.initiatedBy ? ['Initiated by', table.initiatedBy] : null,
    table.supplierId ? ['Supplier ID', table.supplierId] : null,
    table.region ? ['Region', table.region] : null,
  ].filter(Boolean) as string[][];
  return (
    <div className="sdc-onb-preview">
      {step.text ? <p className="sdc-onb-preview__title">{step.text}</p> : null}
      {facts.length ? (
        <dl className="sdc-onb-preview__facts">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <ol className="sdc-onb-preview__sections">
        {(table.sections ?? []).map((section, i) => (
          <li key={i} className="sdc-onb-preview__section">
            <div className="sdc-onb-preview__section-head">
              <span className="sdc-onb-preview__dot" aria-hidden />
              <strong>{section.name || 'Untitled section'}</strong>
              <span className="sdc-onb-preview__count">
                0/{section.tasks.length}
              </span>
            </div>
            {section.description ? <p className="sdc-onb-preview__desc">{section.description}</p> : null}
            <ul className="sdc-onb-preview__tasks">
              {section.tasks.map((task, j) => (
                <li key={j}>
                  <span aria-hidden>○</span> {taskName(task) || 'Untitled task'}
                  {typeof task !== 'string' && task.agent ? (
                    <span className="sdc-onb-preview__agent"> · {task.agent}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}
