import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

function Layout() {

  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="dashboard-layout">

      <Sidebar
        isOpen={isOpen}
        closeSidebar={() => setIsOpen(false)}
      />

      {isOpen && (
        <button
          className="sidebar-overlay"
          onClick={() => setIsOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      <div className="main-area">

        <Navbar
          toggleSidebar={() => setIsOpen(!isOpen)}
        />

        <main className="dashboard-content">
          <Outlet />
        </main>

      </div>

    </div>
  );
}

export default Layout;