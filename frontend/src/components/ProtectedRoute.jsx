import {
  Navigate,
  Outlet,
} from "react-router-dom";

import {
  useSession,
} from "../utils/authSession";

function ProtectedRoute() {
  const session = useSession();

  if (!session) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  return <Outlet />;
}

export default ProtectedRoute;