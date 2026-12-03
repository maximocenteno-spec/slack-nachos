import type { TFunction } from "i18next";
import type { Hold } from "../../../stores/runStore";
import type { BeatState } from "../../../utils/run";
import type { ExpectedHold } from "../../../utils/timeline";
import type { BadgeColor } from "../../common/Badge/Badge";
import type { IconName } from "../../common/Icon/Icon";
import type { TooltipVariant } from "../../common/Tooltip/Tooltip";
import type { TimelineRowEmphasis } from "../timelineView";

export interface TimelineBadge {
  id: string;
  label: string;
  color: BadgeColor;
  tooltip?: string;
  tooltipVariant?: TooltipVariant;
  icon?: IconName;
  dot?: boolean;
}

export interface TimelineBadgeInput {
  state: BeatState;
  disabled?: boolean;
  typedLive?: boolean;
  role?: string;
  expectedHold: ExpectedHold | null;
  waiting: boolean;
  hold: Hold | null;
  sending: boolean;
  emphasis: TimelineRowEmphasis | null;
  sendingNow: boolean;
  t: TFunction;
}

const timelineStatus = (
  waiting: boolean,
  sendingNow: boolean,
  sending: boolean,
  emphasis: TimelineRowEmphasis | null,
  runnerNext: boolean,
): "waiting" | "sending" | "presenter-current" | "current" | "next" | null => {
  if (waiting) return "waiting";
  if (sendingNow) return "sending";

  const presenterCurrent = emphasis === "current";
  const defaultCurrent = runnerNext && emphasis == null;
  if ((presenterCurrent || defaultCurrent) && sending) return "sending";
  if (presenterCurrent) return "presenter-current";
  if (defaultCurrent) return "current";
  if (emphasis === "next") return "next";
  return null;
};

const statusBadge = ({
  state,
  waiting,
  hold,
  sending,
  emphasis,
  sendingNow,
  t,
}: TimelineBadgeInput): TimelineBadge | null => {
  if (state === "sent" && !waiting && !sendingNow) {
    return { id: "sent", label: t("timeline.sentLabel"), color: "neutral", icon: "check" };
  }
  switch (
    timelineStatus(waiting, sendingNow, sending, emphasis, state === "next")
  ) {
    case "waiting":
      return hold
        ? {
            id: "status",
            label: hold.waitShort ?? t(`timeline.waiting.${hold.kind}`),
            color: "warning",
            dot: true,
          }
        : null;
    case "sending":
      return {
        id: "status",
        label: t("timeline.sending"),
        color: "info",
        dot: true,
      };
    case "presenter-current":
      return { id: "status", label: "Up next", color: "info" };
    case "current":
      return { id: "status", label: "Up next", color: "info" };
    case "next":
      return null;
    default:
      return null;
  }
};

export const getTimelineBadges = ({
  state,
  disabled,
  typedLive,
  role,
  expectedHold,
  waiting,
  sendingNow,
  hold,
  sending,
  emphasis,
  t,
}: TimelineBadgeInput): TimelineBadge[] => {
  const badges: TimelineBadge[] = [];

  if (role === "app" || role === "agent") {
    badges.push({
      id: "role",
      label: t(`timeline.role.${role}`),
      color: "neutral",
    });
  }
  if (state === "skipped" || typedLive) {
    badges.push({
      id: disabled ? "disabled" : "typed-live",
      label: disabled ? "Disabled" : t("timeline.typedLiveInSlack"),
      icon: disabled ? undefined : "keyboard",
      color: "neutral",
      tooltip: disabled ? "Enable this message in Edit to include it in the run." : t("timeline.typedLiveHint"),
    });
  }
  if (state === "bypassed") {
    badges.push({
      id: "bypassed",
      label: t("timeline.bypassed"),
      color: "neutral",
      tooltip: t("timeline.bypassedHint"),
    });
  }
  if (!disabled && !waiting && expectedHold) {
    badges.push({
      id: "expected-hold",
      label: t(`timeline.expectedHold.${expectedHold}`),
      color: "warning",
      tooltip: t(`timeline.expectedHoldHint.${expectedHold}`),
      tooltipVariant: "rich",
    });
  }

  const status = statusBadge({
    state,
    role,
    expectedHold,
    waiting,
    hold,
    sending,
    emphasis,
    sendingNow,
    t,
  });
  if (status) badges.push(status);

  return badges;
};
