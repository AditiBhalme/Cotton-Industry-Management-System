import UserMenu from "./UserMenu";

function Navbar({ toggleSidebar }) {

  const currentDate = new Date().toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "long",
      year: "numeric"
    }
  );

  return (
    <header className="navbar">

      <div className="navbar-left">

        <button
          className="menu-button"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
        >
          ☰
        </button>

        <h3>Cotton Industry Management</h3>

      </div>

      <div className="navbar-right">

        <span className="current-date">
          {currentDate}
        </span>

        <UserMenu />

      </div>

    </header>
  );
}

export default Navbar;