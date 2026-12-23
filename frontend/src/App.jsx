import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";

import Dashboard from "./pages/Dashboard";

import Suppliers from "./pages/Suppliers";

import Purchases from "./pages/Purchases";

import Inventory from "./pages/Inventory";

import Production from "./pages/Production";

import Quality from "./pages/QualityControl";

import Customers from "./pages/Customers";

import Sales from "./pages/Sales";

import Payments from "./pages/Payments";

import Employees from "./pages/Employees";

import Reports from "./pages/Reports";

import Users from "./pages/Users";

import Layout from "./components/Layout";

import ProtectedRoute from "./components/ProtectedRoute";

import AdminRoute from "./components/AdminRoute";

import { useSession } from "./utils/authSession";

// Redirect user according to role

function HomeRedirect() {
  const session = useSession();

  return (
    <Navigate
      to={
        session?.user.role === "Admin"
          ? "/dashboard"
          : "/inventory"
      }
      replace
    />
  );
}

function App() {
  return (
    <BrowserRouter>

      <Routes>

        {/* Public Login Page */}

        <Route
          path="/login"
          element={<Login />}
        />

        {/* Authenticated Pages */}

        <Route element={<ProtectedRoute />}>

          <Route element={<Layout />}>

            <Route
              path="/"
              element={<HomeRedirect />}
            />

            {/* Admin and Staff Pages */}

            <Route
              path="/suppliers"
              element={<Suppliers />}
            />

            <Route
              path="/purchases"
              element={<Purchases />}
            />

            <Route
              path="/inventory"
              element={<Inventory />}
            />

            <Route
              path="/production"
              element={<Production />}
            />

            <Route
              path="/quality"
              element={<Quality />}
            />

            <Route
              path="/customers"
              element={<Customers />}
            />

            <Route
              path="/sales"
              element={<Sales />}
            />

            {/* Administrator-only Pages */}

            <Route element={<AdminRoute />}>

              <Route
                path="/dashboard"
                element={<Dashboard />}
              />

              <Route
                path="/payments"
                element={<Payments />}
              />

              <Route
                path="/employees"
                element={<Employees />}
              />

              <Route
                path="/reports"
                element={<Reports />}
              />

              <Route
                path="/users"
                element={<Users />}
              />

            </Route>

          </Route>

        </Route>

        {/* Unknown Route */}

        <Route
          path="*"
          element={
            <Navigate
              to="/"
              replace
            />
          }
        />

      </Routes>

    </BrowserRouter>
  );
}

export default App;