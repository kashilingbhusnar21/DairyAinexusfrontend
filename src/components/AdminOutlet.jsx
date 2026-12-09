import { Navigate, Outlet } from "react-router-dom";
import { getRole } from "../utils/auth";

function AdminOutlet() {
  const role = getRole();
  console.log("AdminOutlet - Role check:", role);

  if (role !== "ADMIN") {
    console.log("AdminOutlet - Role is not ADMIN, redirecting to /farmer/feed-roi");
    return <Navigate to="/farmer/feed-roi" replace />;
  }

  console.log("AdminOutlet - Role is ADMIN, rendering Outlet");
  return <Outlet />;
}

export default AdminOutlet;
