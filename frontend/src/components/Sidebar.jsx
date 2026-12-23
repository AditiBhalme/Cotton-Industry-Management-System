import NavLink from "./RoleNavLink";
import Brand from "./Brand";

function Sidebar({ isOpen, closeSidebar }) {

  const operations = [
    { name: "Suppliers", path: "/suppliers" },
    { name: "Purchases", path: "/purchases" },
    { name: "Inventory", path: "/inventory" },
    { name: "Production", path: "/production" },
    { name: "Quality Control", path: "/quality" }
  ];

  const business = [
    { name: "Customers", path: "/customers" },
    { name: "Sales", path: "/sales" },
    { name: "Payments", path: "/payments" },
    { name: "Employees", path: "/employees" },
    { name: "Reports", path: "/reports" }
  ];

  return (
    <aside className={`sidebar ${isOpen ? "open" : ""}`}>

      <Brand />

      <nav className="sidebar-menu">

        <p className="menu-heading">OVERVIEW</p>

        <NavLink
          to="/dashboard"
          onClick={closeSidebar}
        >
          Dashboard
        </NavLink>

        <p className="menu-heading">OPERATIONS</p>

        {operations.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={closeSidebar}
          >
            {item.name}
          </NavLink>
        ))}

        <p className="menu-heading">BUSINESS</p>

        {business.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={closeSidebar}
          >
            {item.name}
          </NavLink>
        ))}

      </nav>

    </aside>
  );
}

export default Sidebar;