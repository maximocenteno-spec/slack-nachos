import { useRef, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import Card from '../common/Card/Card';
import DefaultTimeline from './DefaultTimeline';
import PresenterTimeline from './PresenterTimeline';
import TimelineHeader from './TimelineHeader';
import { useTimelineAutoScroll } from './useTimelineAutoScroll';
import { useTimelineModel } from './useTimelineModel';
import styles from './Timeline.classes';

export type TimelineVariant = 'default' | 'presenter';

export interface TimelineProps {
  stickyRef?: RefObject<HTMLElement | null>;
  preview?: number | null;
  previewRequest?: number;
  variant?: TimelineVariant;
  guideOpen?: boolean;
}

const Timeline = ({
  stickyRef,
  preview = null,
  previewRequest = 0,
  variant = 'default',
  guideOpen = false,
}: TimelineProps) => {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLLIElement>(null);
  const presenter = variant === 'presenter';
  const model = useTimelineModel({ preview, presenter });

  useTimelineAutoScroll({
    suspended: guideOpen && model?.currentBeat === 0 && model.activePreview === null,
    rootRef,
    currentRef,
    stickyRef,
    activePreview: model?.activePreview ?? null,
    currentBeat: model?.currentBeat ?? -1,
    previewRequest,
    presenter,
    presenterCurrentBeat: model?.presenterCurrentBeat,
  });

  if (!model) return null;

  return (
    <Card
      className={classNames(styles.root, presenter && styles.presenter)}
      padding="md"
      aria-label={t('timeline.label')}
      ref={rootRef}
    >
      <TimelineHeader hasHistory={model.hasHistory} />

      <div className={styles.groups}>
        {presenter && model.buckets ? (
          <PresenterTimeline buckets={model.buckets} groups={model.groups} currentRef={currentRef} />
        ) : (
          <DefaultTimeline
            historyGroups={model.historyGroups}
            groups={model.groups}
            activePreview={model.activePreview}
            previewRequest={previewRequest}
            currentBeat={model.currentBeat}
          />
        )}
      </div>
    </Card>
  );
};

export default Timeline;
