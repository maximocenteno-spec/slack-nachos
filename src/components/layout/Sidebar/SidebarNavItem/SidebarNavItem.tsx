import classNames from 'classnames';
import Button from '../../../common/buttons/Button/Button';
import Icon, { type IconName } from '../../../common/Icon/Icon';

export interface SidebarNavItemProps {
  icon: IconName;
  label: string;
  selected?: boolean;
  compact?: boolean;
  onClick?: () => void;
}

const SidebarNavItem = ({ icon, label, selected = false, onClick }: SidebarNavItemProps) => (
  <Button
    className={classNames('rail-nav-button', selected && 'rail-nav-selected')}
    variant="simple"
    aria-current={selected ? 'page' : undefined}
    onClick={onClick}
  >
    <span className="rail-nav-icon"><Icon name={icon} size="md" /></span>
    <span className="rail-nav-label">{label}</span>
  </Button>
);

export default SidebarNavItem;
