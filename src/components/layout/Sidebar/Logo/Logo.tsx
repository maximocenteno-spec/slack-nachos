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
    <Tooltip placement="right" variant="rich" offset={18} label={<span id={descriptionId} className="sidebar-logo-tooltip"><strong>Slack Demo Control</strong><span>Build and present Slack demos.</span></span>}>
      <span className="sidebar-logo-trigger" tabIndex={0} role="img" aria-label="Slack Demo Control" aria-describedby={descriptionId}>
        <img className={styles.image} src="/logo/scp-logo-periwinkle.png" alt="" aria-hidden="true" />
      </span>
    </Tooltip>
    <span className={styles.title}><span>Slack Demo</span><span>Control</span></span>
  </div>
  );
};

export default Logo;
