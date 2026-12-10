import classNames from 'classnames';
import DemoPicker from '../../DemoPicker/DemoPicker';
import Logo from './Logo/Logo';
import ProfileSwitcher from './ProfileSwitcher';
import styles from './Sidebar.classes';

export interface SidebarProps {
  compact?: boolean;
}

const Sidebar = ({ compact = false }: SidebarProps) => (
  <aside className={classNames(styles.sidebar, compact && styles.compact)} aria-label="Application sidebar" data-sidebar>
    <Logo compact={compact} />
    <div className="sidebar-bottom-controls">
      <DemoPicker />
      <ProfileSwitcher />
    </div>
  </aside>
);

export default Sidebar;
