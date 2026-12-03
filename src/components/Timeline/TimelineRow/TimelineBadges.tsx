import { Fragment, type ReactElement } from "react";
import Badge from "../../common/Badge/Badge";
import Icon from "../../common/Icon/Icon";
import Tooltip from "../../common/Tooltip/Tooltip";
import { type TimelineBadge } from "./getTimelineBadges";
import styles from "./TimelineRow.classes";

export type { TimelineBadge } from "./getTimelineBadges";
export { getTimelineBadges } from "./getTimelineBadges";

const badgeNode = (badge: TimelineBadge): ReactElement => (
  <Badge
    color={badge.color}
    dot={badge.dot}
    className={`${styles.tag} conversation-badge conversation-badge-${badge.id}`}
  >
    {badge.icon ? <Icon name={badge.icon} size="sm" /> : null}
    {badge.label}
  </Badge>
);

const TimelineBadges = ({ badges }: { badges: TimelineBadge[] }) => (
  <>
    {badges.map((badge) => {
      const node = badgeNode(badge);
      return (
        <Fragment key={badge.id}>
          {badge.tooltip ? (
            <Tooltip label={badge.tooltip} variant={badge.tooltipVariant}>
              {node}
            </Tooltip>
          ) : (
            node
          )}
        </Fragment>
      );
    })}
  </>
);

export default TimelineBadges;
