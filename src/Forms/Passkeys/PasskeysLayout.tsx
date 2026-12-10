import { NavLink, Outlet } from 'react-router-dom';

const TABS = [
  { to: '/passkeys', label: 'Tester', end: true },
  { to: '/passkeys/features', label: 'Feature Detection', end: false },
  { to: '/passkeys/decoder', label: 'Response Decoder', end: false },
  { to: '/passkeys/related-origins', label: 'Related Origins', end: false },
];

export const PasskeysLayout = () => (
  <div>
    <nav aria-label="Passkey tools" className="tabs tabs-border justify-center pt-4">
      {TABS.map(({ to, label, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `tab ${isActive ? 'tab-active' : ''}`}
        >
          {label}
        </NavLink>
      ))}
    </nav>
    <Outlet />
  </div>
);
