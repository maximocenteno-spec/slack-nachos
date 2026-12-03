import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useMatches } from "react-router";
import classNames from "classnames";
import { useScenarioStore } from "../../../stores/scenarioStore";
import { useShellStore } from "../../../stores/shellStore";
import LogPopout from "../../pages/RunPage/RunRightPanel/ExecutionLog/LogPopout";
import ConversationPreview from "../../pages/RunPage/ConversationPreview/ConversationPreview";
import Sidebar from "../Sidebar/Sidebar";
import TopBar from "../TopBar/TopBar";
import styles from "./AppLayout.classes";

export type AppTheme = "ocean" | "plum";

export interface AppRouteHandle {
  rightPanel?: ReactNode;
}

export interface AppLayoutProps {
  theme: AppTheme;
}

const AppLayout = ({ theme }: AppLayoutProps) => {
  const { t } = useTranslation();
  const scenario = useScenarioStore((state) => state.scenario);
  const scenarioName = scenario?.metadata.name || scenario?.filename || "";
  const presenterMode = useShellStore((state) => state.presenterMode);
  const containerClassName = classNames(
    styles.container,
    "slack-inspired",
    presenterMode && styles.presenter,
  );
  const conversationOpen = useShellStore((s) => s.conversationPreviewOpen);
  const layoutMode = presenterMode ? "presenter" : "default";
  const rightPanel = useMatches()
    .map((match) => (match.handle as AppRouteHandle | undefined)?.rightPanel)
    .findLast((panel) => panel != null);

  return (
    <div
      className={containerClassName}
      data-theme={theme}
      data-layout={layoutMode}
    >
      <LogPopout />
      <Sidebar compact={presenterMode} />
      <div className={styles.column}>
        <TopBar title={scenarioName ?? ""} />
        <div
          className={classNames(
            styles.workspace,
            !rightPanel && styles.fullWidth,
            presenterMode &&
              conversationOpen &&
              rightPanel &&
              "presenter-conversation-open",
          )}
        >
          <div id="workspace-quick-guide-slot" className="workspace-quick-guide-slot" />
          <main className={styles.main}>
            <Outlet />
          </main>
          {presenterMode && conversationOpen && rightPanel && (
            <aside
              className="presenter-conversation-panel"
              id="presenter-conversation-panel"
            >
              <ConversationPreview />
            </aside>
          )}
          {!presenterMode && rightPanel && (
            <aside className={styles.panel} aria-label={t("inspector.label")}>
              {rightPanel}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppLayout;
