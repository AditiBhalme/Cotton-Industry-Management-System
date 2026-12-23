import { Link } from "react-router-dom";

import {
  useSession,
  clearSession,
} from "../utils/authSession";

import "../styles/login-auth.css";

function UserMenu() {
  const session = useSession();

  if (!session) {
    return null;
  }

  const user = session.user;

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0))
    .join("")
    .toUpperCase();

  const handleLogout = () => {
    clearSession();
  };

  return (
    <div className="auth-user-menu">

      <div className="auth-user-avatar">
        {initials || "U"}
      </div>

      <div className="auth-user-info">

        <strong>{user.name}</strong>

        <small>{user.role}</small>

      </div>

      {user.role === "Admin" && (

        <Link
          to="/users"
          className="auth-logout-button"
          style={{
            textDecoration: "none",
          }}
        >
          Manage Users
        </Link>

      )}

      <button
        type="button"
        className="auth-logout-button"
        onClick={handleLogout}
      >
        Logout
      </button>

    </div>
  );
}

export default UserMenu;