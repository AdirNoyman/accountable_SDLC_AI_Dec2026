import { NavLink, Outlet } from "react-router-dom";
import { BuildingIcon, DealIcon, HomeIcon, PeopleIcon, PipelineIcon } from "./Icons";
import { ToastHost } from "./Toast";

const NAV = [
  { to: "/", label: "Home", icon: <HomeIcon />, end: true },
  { to: "/organizations", label: "Orgs", icon: <BuildingIcon /> },
  { to: "/contacts", label: "People", icon: <PeopleIcon /> },
  { to: "/deals", label: "Deals", icon: <DealIcon /> },
  { to: "/pipeline", label: "Pipeline", icon: <PipelineIcon /> },
];

export function Layout() {
  return (
    <div className="app">
      <nav className="rail" aria-label="Main">
        <div className="mark" aria-hidden="true">
          A
        </div>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => (isActive ? "active" : "")}>
            {n.icon}
            {n.label}
          </NavLink>
        ))}
      </nav>
      <main className="main">
        <Outlet />
      </main>
      <ToastHost />
    </div>
  );
}
