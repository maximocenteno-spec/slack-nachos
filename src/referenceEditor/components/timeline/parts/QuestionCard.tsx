import type { ScenarioMessage } from '@shared/types';
import { emojify } from '../../../domain/format';

/**
 * The AskUserQuestion card (`type: "question"`) as a likeness of Slack's guided
 * form: header chip, question, radio or checkbox options with descriptions, the
 * native free-text hint, and Submit. Mirrors `buildQuestionBlocks` on the server.
 */
export function QuestionCard({ step, live }: { step: ScenarioMessage; live: boolean }) {
  return (
    <div className="msg-question">
      {(step.questions || []).map((question, index) => {
        const multi = question.multiSelect === true;
        return (
          <div key={index} className="msg-q-block">
            {question.header ? <span className="msg-q-header">{question.header}</span> : null}
            <div className="msg-q-text">{question.question || ''}</div>
            {(question.options || []).map((option, optionIndex) => (
              <div key={optionIndex} className="msg-q-opt">
                <span className={multi ? 'msg-q-radio msg-q-check' : 'msg-q-radio'} />
                <span className="msg-q-opt-body">
                  <span className="msg-q-opt-label">{emojify(option.label)}</span>
                  {option.description ? (
                    <span className="msg-q-opt-desc">{option.description}</span>
                  ) : null}
                </span>
              </div>
            ))}
            <div className="msg-q-free">Write your own answer…</div>
          </div>
        );
      })}
      <span className="msg-q-submit">Submit</span>
      {live ? (
        <span className="msg-q-live" title={`Live card (Socket Mode, onClick: ${step.onClick})`}>
          • live
        </span>
      ) : null}
    </div>
  );
}
