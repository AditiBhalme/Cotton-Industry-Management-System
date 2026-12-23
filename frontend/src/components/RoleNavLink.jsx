import { NavLink } from "react-router-dom";

import { useSession } from "../utils/authSession";

const adminPaths = [
  "/dashboard",
  "/payments",
  "/employees",
  "/reports",
  "/users",
];

function RoleNavLink({ to, ...props }) {
  const session = useSession();

  const destination =
    typeof to === "string"
      ? to
      : to?.pathname ?? "";

  const path = "/" + destination
    .split(/[?#]/)[0]
    .replace(/^\/+|\/+$/g, "")
    .toLowerCase();

  const isAdminPath = adminPaths.some(
    (item) =>
      path === item ||
      path.startsWith(`${item}/`)
  );

  if (!session) {
    return null;
  }

  if (
    isAdminPath &&
    session.user.role !== "Admin"
  ) {
    return null;
  }

  return (
    <NavLink
      to={to}
      {...props}
    />
  );
}

export default RoleNavLink;