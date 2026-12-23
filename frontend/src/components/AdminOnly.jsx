import { useSession } from "../utils/authSession";

function AdminOnly({
  children,
  fallback = null,
}) {
  const session = useSession();

  if (session?.user.role === "Admin") {
    return children;
  }

  return fallback;
}

export default AdminOnly;
