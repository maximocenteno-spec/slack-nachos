import classNames from 'classnames';
import { useId } from 'react';
import Tooltip from '../../../common/Tooltip/Tooltip';
import styles from './Logo.classes';

export interface LogoProps {
  compact?: boolean;
}

const Logo = ({ compact = false }: LogoProps) => {
  const descriptionId = useId();
  return (
  <div className={classNames(styles.logo, compact && styles.compact)}>
    <Tooltip placement="right" variant="rich" offset={0} anchorSelector="[data-sidebar]" label={<span id={descriptionId} className="sidebar-logo-tooltip"><strong>Slack N.A.C.H.O.S.</strong><span>Build and present Slack demos.</span></span>}>
      <span className="sidebar-logo-trigger" tabIndex={0} role="img" aria-label="Slack N.A.C.H.O.S." aria-describedby={descriptionId}>
        <img className={styles.image} src="/logo/scp-logo-periwinkle.png" alt="" aria-hidden="true" />
      </span>
    </Tooltip>
  </div>
  );
};

export default Logo;
