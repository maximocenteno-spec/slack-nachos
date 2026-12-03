import { Button, Icon, Text } from '../ui';
import type { SaveState } from '../../stores/editDraftStore';

export interface SaveStateIndicatorProps {
  state: SaveState;
  /** Retry a failed save. */
  onRetry?: () => void;
  /** Review a newer server revision (conflict). */
  onReview?: () => void;
}

/**
 * The save-state indicator for the Edit top bar (spec §5.3). Every state pairs a
 * colour with an icon AND text (never colour alone, §4/§10), and drives its copy
 * straight off the draft store so `All changes saved` can never show while the
 * Save button can still commit edits.
 */
export function SaveStateIndicator({ state, onRetry, onReview }: SaveStateIndicatorProps) {
  return (
    <div className={`sdc-savestate sdc-savestate--${state}`} role="status" aria-live="polite">
      {state === 'clean' ? (
        <>
          <Icon name="check" className="sdc-savestate__icon" />
          <Text variant="supporting" className="sdc-savestate__label">
            All changes saved
          </Text>
        </>
      ) : null}

      {state === 'dirty' ? (
        <>
          <span className="sdc-savestate__dot" aria-hidden />
          <Text variant="supporting" className="sdc-savestate__label">
            Unsaved changes
          </Text>
        </>
      ) : null}

      {state === 'saving' ? (
        <>
          <span className="sdc-spinner sdc-savestate__spinner" aria-hidden />
          <Text variant="supporting" className="sdc-savestate__label">
            Saving…
          </Text>
        </>
      ) : null}

      {state === 'save-failed' ? (
        <>
          <Icon name="info" className="sdc-savestate__icon" />
          <Text variant="supporting" className="sdc-savestate__label">
            Couldn’t save
          </Text>
          <Button variant="ghost" size="xs" onClick={onRetry}>
            Retry
          </Button>
        </>
      ) : null}

      {state === 'conflict' ? (
        <>
          <Icon name="info" className="sdc-savestate__icon" />
          <Text variant="supporting" className="sdc-savestate__label">
            Newer version available
          </Text>
          <Button variant="ghost" size="xs" onClick={onReview}>
            Review conflict
          </Button>
        </>
      ) : null}
    </div>
  );
}
