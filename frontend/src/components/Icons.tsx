import type { ReactNode } from "react";

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const HomeIcon = () => (
  <Svg>
    <path d="M4 11l8-7 8 7" />
    <path d="M6 10v10h12V10" />
  </Svg>
);
export const BuildingIcon = () => (
  <Svg>
    <rect x="5" y="3" width="14" height="18" rx="1.5" />
    <path d="M9 8h2M13 8h2M9 12h2M13 12h2M10 21v-4h4v4" />
  </Svg>
);
export const PeopleIcon = () => (
  <Svg>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 20c0-3.4 2.7-5.5 6-5.5s6 2.1 6 5.5" />
    <path d="M16 5.5a3 3 0 010 5.5M18 15c2 .6 3 2.3 3 5" />
  </Svg>
);
export const DealIcon = () => (
  <Svg>
    <path d="M12 3v18M16.5 7.5C16 6 14.3 5 12 5S8 6.2 8 8c0 4 8.5 2.5 8.5 7 0 1.9-2 3-4.5 3s-4.2-1-4.7-2.6" />
  </Svg>
);
export const PipelineIcon = () => (
  <Svg>
    <rect x="3" y="4" width="5" height="16" rx="1.2" />
    <rect x="9.5" y="4" width="5" height="10" rx="1.2" />
    <rect x="16" y="4" width="5" height="13" rx="1.2" />
  </Svg>
);
export const EditIcon = () => (
  <Svg>
    <path d="M4 20h4L19 9l-4-4L4 16v4z" />
    <path d="M13.5 6.5l4 4" />
  </Svg>
);
export const TrashIcon = () => (
  <Svg>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
  </Svg>
);
export const SortIcon = ({ dir }: { dir: false | "asc" | "desc" }) => (
  <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true" fill="currentColor" opacity={dir ? 1 : 0.3}>
    {dir !== "desc" && <path d="M6 1l4 5H2z" />}
    {dir !== "asc" && <path d="M6 11L2 6h8z" />}
  </svg>
);
