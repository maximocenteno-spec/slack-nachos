import { useState, type ReactNode } from 'react';
import { nextIndex } from '@shared/rules';
import { useRunStore } from '../../../stores/runStore';
import { useScenarioStore } from '../../../stores/scenarioStore';
import { runService } from '../../../services/runService';
import { runProgress } from '../../../utils/run';
import JumpForm from '../JumpForm/JumpForm';
import StartFromModal from '../StartFromModal/StartFromModal';

export default function RunnerNavigation({ children }: { children?: ReactNode }) {
  const scenario = useScenarioStore(state => state.scenario);
  const { pending, hold, previewBeat, previewFile, setPreview } = useRunStore();
  const [startFromBeat, setStartFromBeat] = useState<number | null>(null);
  if (!scenario) return null;

  const progress = runProgress(scenario.messages, hold?.stepId);
  const selected = previewFile === scenario.filename ? previewBeat : null;
  const executing = !!pending || !!hold;
  const displayedBeat = selected ?? (progress.current >= 0 ? progress.current : null);
  const clearPreview = () => setPreview(null, null);
  const runStartFrom = (beat: number, clearMessages: boolean) => {
    const stepId = progress.heads[beat]?.id;
    if (stepId == null) return;
    clearPreview();
    void runService.startFrom(stepId, beat, clearMessages);
  };
  const startFrom = (beat: number) => {
    const start = scenario.messages.indexOf(progress.heads[beat]!);
    const next = nextIndex(scenario.messages);
    if ((next === -1 || start < next) && scenario.messages.slice(start).some(message => message.displayed))
      setStartFromBeat(beat);
    else runStartFrom(beat, false);
  };

  return <div className="developer-runner-navigation" aria-label="Message navigation">
    <div className="developer-runner-navigation-row">
    <JumpForm compact total={progress.total} previewing={selected !== null} showBack={selected !== null && selected !== progress.current}
      messageNumber={displayedBeat === null ? null : displayedBeat + 1}
      jumpIndex={selected} disabled={executing || progress.total === 0}
      onJump={beat => setPreview(beat, scenario.filename)} onBack={clearPreview} onStartFrom={startFrom}
      canStartFrom={beat => progress.heads[beat]?.id != null && !progress.heads[beat]?.skip} />
    {children}
    </div>
    {startFromBeat !== null && <StartFromModal open beat={startFromBeat + 1}
      onClose={() => setStartFromBeat(null)} onConfirm={clear => {
        setStartFromBeat(null);
        runStartFrom(startFromBeat, clear);
      }} />}
  </div>;
}
