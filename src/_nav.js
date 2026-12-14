import { CNavItem } from "@coreui/react";

const _nav = [
  {
    component: CNavItem,
    name: "Clinic",
    to: "/clinics",
  },
  {
    component: CNavItem,
    name: "Patient",
    to: "/patients",
  },
  {
    component: CNavItem,
    name: "Users",
    to: "/users",
  },
  {
    component: CNavItem,
    name: "Content Management",
    to: "/contentManagement",
  },
  {
    component: CNavItem,
    name: "Reports &\nAnalytics",
    to: "/report",
  },
  {
    component: CNavItem,
    name: "Dashboard",
    to: "/dashboard",
  },
  {
    component: CNavItem,
    name: "Journey Templates",
    to: "/Task",
  },
  {
    component: CNavItem,
    name: "Audit Log",
    to: "/audit-log",
  },
  // Billing Reports is a Clinic Admin screen (see _clinicnav.js), not part of the Admin design.
];

export default _nav;
