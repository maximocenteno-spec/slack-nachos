import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ROUTES } from '../../../routes';
import Icon from '../../common/Icon/Icon';

type Profile = { id: string; name: string };
type Profiles = { profiles: Profile[]; activeId: string };
const KEY = 'slack-control-panel-v2.profiles.v1';
const initial = (): Profiles => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (Array.isArray(saved?.profiles) && saved.profiles.length && saved.profiles.every((p: Profile) => typeof p.id === 'string' && typeof p.name === 'string' && p.name.trim()) && saved.profiles.some((p: Profile) => p.id === saved.activeId)) return saved;
  } catch { /* Use the sample profile. */ }
  return { profiles: [{ id: 'john-smith', name: 'John Smith' }], activeId: 'john-smith' };
};
export default function ProfileSwitcher() {
  const navigate = useNavigate();
  const [state, setState] = useState(initial);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'account' | 'switch'>('account');
  const [signedOut, setSignedOut] = useState(() => sessionStorage.getItem(`${KEY}.signed-out`) === 'true');
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(hoverTimer.current), []);
  const cancelClose = () => clearTimeout(hoverTimer.current);
  const scheduleClose = () => {
    cancelClose();
    hoverTimer.current = setTimeout(() => {
      if (view === 'account' && !popup.current?.contains(document.activeElement)) popup.current?.hidePopover();
    }, 250);
  };
  const id = useId();
  const popup = useRef<HTMLDivElement>(null);
  const active = state.profiles.find(p => p.id === state.activeId)!;
  const initials = active.name.trim().split(/\s+/).filter(Boolean).map(word => word[0]).filter((_, i, parts) => i === 0 || i === parts.length - 1).join('').toUpperCase();
  const update = (next: Profiles) => {
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* In-session switching still works. */ }
    sessionStorage.removeItem(`${KEY}.signed-out`); setSignedOut(false);
    setState(next); setView('account'); popup.current?.hidePopover();
  };
  return <div className="sidebar-profile" onMouseEnter={() => { cancelClose(); popup.current?.showPopover(); }} onMouseLeave={scheduleClose}>
    <button type="button" className="sidebar-profile-button" onClick={() => { cancelClose(); popup.current?.showPopover(); }}
      aria-label={signedOut ? 'Sign in' : `Account · ${active.name}`} aria-haspopup="dialog" aria-expanded={open} aria-controls={id}>
      <span className="sidebar-profile-avatar">{signedOut ? '—' : initials}</span>
    </button>
    <div ref={popup} id={id} popover="auto" role="dialog" aria-label="App account"
      className="sidebar-profile-popover" onMouseEnter={cancelClose} onMouseLeave={scheduleClose}
      onToggle={event => { setOpen(event.newState === 'open'); if (event.newState === 'closed') setView('account'); }}>
      {view === 'account' ? <>
        <div className="sidebar-account-heading"><strong>{signedOut ? 'Signed out' : active.name}</strong><span>{signedOut ? 'Choose a user to sign in to this prototype.' : 'App account'}</span></div>
        <div className="sidebar-profile-list">
          <button type="button" onClick={() => { if (signedOut) { popup.current?.hidePopover(); void navigate(ROUTES.login); } else setView('switch'); }}>{signedOut ? 'Sign in' : 'Switch user'}<Icon name="chevron-down" size="sm" /></button>
          {!signedOut && <button type="button" onClick={() => {
            sessionStorage.setItem(`${KEY}.signed-out`, 'true'); setSignedOut(true); popup.current?.hidePopover(); void navigate(ROUTES.login);
          }}>Log out</button>}
        </div>
      </> : <>
      <strong>Switch user</strong>
      <div className="sidebar-profile-list">
        {state.profiles.map(profile => <button key={profile.id} type="button" aria-pressed={profile.id === active.id}
          onClick={() => update({ ...state, activeId: profile.id })}>
          <span>{profile.name}</span>{profile.id === active.id && <Icon name="check" size="sm" />}
        </button>)}
      </div>
      </>}
    </div>
  </div>;
}
