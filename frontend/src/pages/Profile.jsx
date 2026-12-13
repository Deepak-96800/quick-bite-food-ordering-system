
import { Link, useNavigate } from "react-router-dom";
import {
  FaUser,
  FaEnvelope,
  FaShoppingBag,
  FaMapMarkerAlt,
  FaSignOutAlt,
} from "react-icons/fa";

import { useAuth } from "../context/AuthContext";
import "./Profile.css";

function Profile() {
  const { user, logout, loading } = useAuth();
  
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="profile-loading">
        Loading your account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="profile-loading">
        <h2>Please login to view your account.</h2>
        <Link to="/login">Login Now</Link>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-container">

        <div className="profile-heading">
          <span>MY ACCOUNT</span>
          <h1>Welcome, {user.name}! 👋</h1>
          <p>Manage your Quick Bite account.</p>
        </div>

        <div className="profile-layout">

          <div className="profile-card">
            <div className="profile-avatar">
              <FaUser />
            </div>

            <h2>{user.name}</h2>
            <p>{user.email}</p>

            <span className="profile-badge">
              {user.is_admin ? "Administrator" : "Customer"}
            </span>

            <button
              className="profile-logout"
              onClick={handleLogout}
            >
              <FaSignOutAlt /> Logout
            </button>
          </div>

          <div className="profile-details">
            <h2>Account Information</h2>

            <div className="profile-info-item">
              <div className="profile-info-icon">
                <FaUser />
              </div>

              <div>
                <small>Full Name</small>
                <strong>{user.name}</strong>
              </div>
            </div>

            <div className="profile-info-item">
              <div className="profile-info-icon">
                <FaEnvelope />
              </div>

              <div>
                <small>Email Address</small>
                <strong>{user.email}</strong>
              </div>
            </div>

            <h2 className="profile-links-heading">
              Quick Links
            </h2>

            <Link to="/" className="profile-link">
              <FaShoppingBag />
              <span>Continue Shopping</span>
            </Link>

            <Link to="/cart" className="profile-link">
              <FaShoppingBag />
              <span>View My Cart</span>
            </Link>

<Link to="/orders" className="profile-link">
  <FaShoppingBag />
  <span>My Orders</span>
</Link>

<Link to="/addresses" className="profile-link">
  <FaMapMarkerAlt />
  <span>My Addresses</span>
</Link>

          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;
