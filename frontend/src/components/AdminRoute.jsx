import {
  Navigate,
  Outlet,
} from "react-router-dom";

import { useSession } from "../utils/authSession";

function AdminRoute() {
  const session = useSession();

  if (session?.user.role !== "Admin") {
    return (
      <Navigate
        to="/inventory"
        replace
      />
    );
  }

  return <Outlet />;
}

export default AdminRoute;
