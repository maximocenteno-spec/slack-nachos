import type { ReactNode } from 'react';
import type { ScenarioMessage } from '@shared/types';
import { Icon, Text } from '../../ui';

/**
 * The structured thinking-block card (Ticket 005, R2). It restyles the
 * `code_channel_stream` render the timeline already draws (the plan/steps +
 * final message) into the mockup's three labelled sections — **What I checked**,
 * **Evidence** (with file/artifact chips) and **Next action** — accented with
 * `--sdc-color-info`. Pure render: the model is derived from the step's `stream`
 * with no side effects.
 */

export interface ThinkingCheck {
  label: string;
  done: boolean;
}

export interface ThinkingModel {
  checks: ThinkingCheck[];
  evidence: string[];
  files: string[];
  nextAction: string | null;
}

/**
 * Filenames / artifacts referenced in the stream, shown as chips (e.g.
 * `dxdiag.txt`, `setupapi.dev.log`). Conservative on purpose: the extension
 * must be alphabetic, so version strings like `552.22` are never mistaken for
 * files.
 */
const FILE_RE = /\b[\w-]+(?:\.[A-Za-z][\w-]*)*\.[A-Za-z]{2,5}\b/g;

const asText = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/** Project a stream step into the sectioned model the card renders. */
export function deriveThinking(step: ScenarioMessage): ThinkingModel {
  const stream = step.stream ?? {};
  const steps = stream.steps ?? [];

  const checks: ThinkingCheck[] = steps.map((planStep) => ({
    label: planStep.title ?? '',
    done: String(planStep.status ?? '') === 'complete',
  }));

  const evidence: string[] = [];
  const files = new Set<string>();
  const scan = (value: string) => {
    for (const match of value.matchAll(FILE_RE)) files.add(match[0]);
  };

  for (const planStep of steps) {
    const detail = asText(planStep.details);
    if (detail) {
      evidence.push(detail);
      scan(detail);
    }
    scan(planStep.title ?? '');
  }
  const nextAction = asText(stream.finalMessage) || null;
  if (nextAction) scan(nextAction);

  return { checks, evidence, files: [...files], nextAction };
}

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="sdc-think__section">
      <Text as="h4" variant="overline" className="sdc-think__section-label">
        {label}
      </Text>
      {children}
    </div>
  );
}

export function ThinkingBlockCard({ step }: { step: ScenarioMessage }) {
  const { checks, evidence, files, nextAction } = deriveThinking(step);

  return (
    <div className="sdc-think">
      <div className="sdc-think__head">
        <Icon name="sparkle" className="sdc-think__glyph" />
        <Text as="span" variant="body-strong" className="sdc-think__title">
          Thinking block
        </Text>
      </div>

      {checks.length > 0 ? (
        <Section label="What I checked">
          <ul className="sdc-think__list">
            {checks.map((check, index) => (
              <li key={index} className="sdc-think__item">
                <Icon
                  name={check.done ? 'check' : 'clock'}
                  size="sm"
                  className={check.done ? 'sdc-think__mark sdc-think__mark--done' : 'sdc-think__mark'}
                />
                <span>{check.label}</span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {evidence.length > 0 || files.length > 0 ? (
        <Section label="Evidence">
          {evidence.length > 0 ? (
            <ul className="sdc-think__list sdc-think__list--plain">
              {evidence.map((line, index) => (
                <li key={index} className="sdc-think__item sdc-think__item--evidence">
                  {line}
                </li>
              ))}
            </ul>
          ) : null}
          {files.length > 0 ? (
            <div className="sdc-think__files">
              {files.map((file) => (
                <span key={file} className="sdc-think__chip">
                  {file}
                </span>
              ))}
            </div>
          ) : null}
        </Section>
      ) : null}

      {nextAction ? (
        <Section label="Next action">
          <Text as="p" variant="body" className="sdc-think__next">
            {nextAction}
          </Text>
        </Section>
      ) : null}
    </div>
  );
}
