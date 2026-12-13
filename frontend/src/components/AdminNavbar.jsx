
import { NavLink } from "react-router-dom";
import "./AdminNavbar.css";

function AdminNavbar() {
  const links = [
    { name: "Dashboard", path: "/admin/dashboard" },
    { name: "Analytics", path: "/admin/analytics" },
    { name: "Orders", path: "/admin/orders" },
    { name: "Foods", path: "/admin/foods" },
    { name: "Categories", path: "/admin/categories" },
    { name: "Customers", path: "/admin/customers" },
    { name: "Delivery Partners", path: "/admin/delivery-partners" },
    { name: "Delivery Assignments", path: "/admin/delivery-assignments" },
    { name: "Reviews", path: "/admin/reviews" },
    { name: "Settings", path: "/admin/settings" },
  ];

  return (
    <nav className="admin-navbar">
      <div className="admin-navbar-title">
        Admin Panel
      </div>

      <div className="admin-navbar-links">
        {links.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            className={({ isActive }) =>
              isActive ? "admin-nav-link active" : "admin-nav-link"
            }
          >
            {link.name}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export default AdminNavbar;
