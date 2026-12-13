
import { useEffect, useState } from "react";
import {
  FaSearch,
  FaShoppingBag,
  FaBell,
  FaMapMarkerAlt,
  FaStar,
  FaArrowRight,
  FaPlus,
  FaBars,
  FaTimes,
} from "react-icons/fa";

import API from "./api";
import { useCart } from "./context/CartContext";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Navigate,
} from "react-router-dom";import Cart from "./pages/Cart";
import Login from "./pages/Login";
import Register from "./pages/Register";
import { useAuth } from "./context/AuthContext";
import Profile from "./pages/Profile";
import Addresses from "./pages/Addresses";
import Orders from "./pages/Orders";
import OrderDetails from "./pages/OrderDetails";
import AdminOrders from "./pages/AdminOrders";
import Checkout from "./pages/Checkout";
import AdminDashboard from "./pages/AdminDashboard";
import AdminFoods from "./pages/AdminFoods";
import AdminCategories from "./pages/AdminCategories";
import AdminCustomers from "./pages/AdminCustomers";
import AdminCustomerDetails from "./pages/AdminCustomerDetails";
import AdminDeliveryPartners from "./pages/AdminDeliveryPartners";
import AdminDeliveryAssignments from "./pages/AdminDeliveryAssignments";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminNavbar from "./components/AdminNavbar";
import AdminSettings from "./pages/AdminSettings";
import Notifications from "./pages/Notifications";
import AdminReviews from "./pages/AdminReviews";
import "./App.css";

const categoryEmojis = {
  Burgers: "🍔",
  Pizza: "🍕",
  Biryani: "🍛",
  Rolls: "🌯",
  Desserts: "🍰",
  Drinks: "🥤",
};

const fallbackImage =
  "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600";

function HomePage() {
  const [categories, setCategories] = useState([]);
  const [foods, setFoods] = useState([]);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const { addToCart, cartCount } = useCart();
  const { user, logout } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const [mobileMenu, setMobileMenu] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch real categories and food items from backend
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const [categoryResponse, foodResponse] =
          await Promise.all([
            API.get("/categories"),
            API.get("/foods"),
          ]);

        setCategories(categoryResponse.data.categories || []);
        setFoods(foodResponse.data.foods || []);
      } catch (error) {
        console.error("Homepage API Error:", error);

        setError(
          "Unable to load menu. Please check your backend server."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

// Fetch unread notification count
useEffect(() => {
  if (!user) {
    setUnreadCount(0);
    return;
  }

  const fetchUnreadCount = async () => {
    try {
      const token = localStorage.getItem("quickbite_token");

      const response = await API.get(
        "/notifications/unread-count",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setUnreadCount(response.data.unread_count || 0);
    } catch (error) {
      console.error("Unread Notification Count Error:", error);
    }
  };

  fetchUnreadCount();

  const interval = setInterval(fetchUnreadCount, 30000);

  return () => clearInterval(interval);
}, [user]);

  // Search and category filtering
  const filteredFoods = foods.filter((food) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      food.name.toLowerCase().includes(searchText) ||
      (food.description || "").toLowerCase().includes(searchText) ||
      (food.category_name || "").toLowerCase().includes(searchText);

    const matchesCategory =
      selectedCategory === "All" ||
      food.category_name === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="app">

      {/* NAVBAR */}
      <header className="navbar">
        <a href="#" className="brand">
          <span className="brand-icon">Q</span>
          <span>
            quick<span className="brand-highlight">bite.</span>
          </span>
        </a>

        <div className="delivery-location">
          <FaMapMarkerAlt />
          <div>
            <small>Delivering to</small>
            <strong>Chennai, India</strong>
          </div>
        </div>

        <nav className={mobileMenu ? "nav-links active" : "nav-links"}>
          <a href="#home" onClick={() => setMobileMenu(false)}>Home</a>
          <a href="#categories" onClick={() => setMobileMenu(false)}>Categories</a>
          <a href="#menu" onClick={() => setMobileMenu(false)}>Explore Menu</a>
          <a href="#about" onClick={() => setMobileMenu(false)}>About</a>
        </nav>

        <div className="nav-actions">
<Link to="/cart" className="cart-button">
  <FaShoppingBag />
  <span>Cart</span>
  <span className="cart-count">{cartCount}</span>
</Link>

{user && (
  <Link to="/notifications" className="notification-button">
    <FaBell />

    {unreadCount > 0 && (
      <span className="notification-badge">
        {unreadCount > 99 ? "99+" : unreadCount}
      </span>
    )}
  </Link>
)}

{user ? (
  <div className="user-nav">
    <span className="welcome-user">Hi, {user.name}</span>

    <Link to="/profile" className="login-button">
      My Account
    </Link>

    <button className="login-button" onClick={logout}>
      Logout
    </button>
  </div>
) : (
  <Link to="/login" className="login-button">
    Sign In
  </Link>
)}

          <button
            className="mobile-menu-button"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle menu"
          >
            {mobileMenu ? <FaTimes /> : <FaBars />}
          </button>
        </div>
      </header>

      <main>

        {/* HERO SECTION */}
        <section className="hero-section" id="home">
          <div className="hero-content">
            <span className="hero-label">
              <span className="live-dot"></span>
              FRESH FOOD. FAST DELIVERY.
            </span>

            <h1>
              Cravings don't
              <br />
              wait. <span>We deliver.</span>
            </h1>

            <p>
              Delicious food from your favourite restaurants,
              delivered fresh and fast right to your doorstep.
            </p>

            <div className="hero-search">
              <FaSearch />

              <input
                type="text"
                placeholder="Search burgers, pizza, biryani..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <a href="#menu" className="search-button">
                Search
              </a>
            </div>

            <div className="hero-info">
              <div>
                <strong>30 min</strong>
                <small>Average delivery</small>
              </div>

              <div className="hero-divider"></div>

              <div>
                <strong>100%</strong>
                <small>Fresh ingredients</small>
              </div>

              <div className="hero-divider"></div>

              <div>
                <strong>Fresh</strong>
                <small>Made with love</small>
              </div>
            </div>
          </div>

          <div className="hero-image">
            <img
              src={fallbackImage}
              alt="Delicious fresh burger"
            />

            <div className="floating-card delivery-card">
              <span className="delivery-icon">🛵</span>
              <div>
                <strong>Fast delivery</strong>
                <small>At your doorstep</small>
              </div>
            </div>

            <div className="floating-card rating-card">
              <FaStar />
              <div>
                <strong>Fresh food</strong>
                <small>Loved by foodies</small>
              </div>
            </div>
          </div>
        </section>

        {/* CATEGORIES */}
        <section className="category-section" id="categories">
          <div className="section-heading">
            <div>
              <span className="section-label">
                WHAT ARE YOU CRAVING?
              </span>
              <h2>Explore categories</h2>
            </div>

            <a href="#menu" className="view-all">
              View menu <FaArrowRight />
            </a>
          </div>

          <div className="category-list">
            <button
              className={
                selectedCategory === "All"
                  ? "category-card selected"
                  : "category-card"
              }
              onClick={() => setSelectedCategory("All")}
            >
              <span>🍽️</span>
              <strong>All Food</strong>
            </button>

            {categories.map((category) => (
              <button
                key={category.id}
                className={
                  selectedCategory === category.name
                    ? "category-card selected"
                    : "category-card"
                }
                onClick={() =>
                  setSelectedCategory(category.name)
                }
              >
                <span>
                  {categoryEmojis[category.name] || "🍴"}
                </span>
                <strong>{category.name}</strong>
              </button>
            ))}
          </div>
        </section>

        {/* FOOD MENU */}
        <section className="menu-section" id="menu">
          <div className="section-heading">
            <div>
              <span className="section-label">
                HANDPICKED FOR YOU
              </span>
              <h2>Our delicious menu 🔥</h2>
            </div>

            <span className="menu-subtitle">
              Made fresh. Delivered with love.
            </span>
          </div>

          {loading && (
            <div className="empty-food">
              <h3>Loading delicious food...</h3>
              <p>Please wait while we fetch our menu.</p>
            </div>
          )}

          {!loading && error && (
            <div className="empty-food">
              <h3>Oops! Something went wrong.</h3>
              <p>{error}</p>
            </div>
          )}

          {!loading && !error && (
            <>
              <div className="food-grid">
                {filteredFoods.map((food) => (
                  <article className="food-card" key={food.id}>
                    <div className="food-image">
                      <img
                        src={food.image_url || fallbackImage}
                        alt={food.name}
                      />

                      <span className="food-tag">
                        {food.category_name || "Quick Bite"}
                      </span>
                    </div>

                    <div className="food-details">
<div className="food-name-row">
  <h3>{food.name}</h3>
</div>

<div className="food-rating">
  {Number(food.total_reviews) > 0 ? (
    <>
      <FaStar className="food-rating-star" />
      <strong>{Number(food.average_rating).toFixed(1)}</strong>
      <span>({food.total_reviews} reviews)</span>
    </>
  ) : (
    <span className="no-food-rating">New · No reviews yet</span>
  )}
</div>

                      <p>{food.description}</p>

                      <div className="food-meta">
                        <span>
                          ◷ Freshly prepared
                        </span>

                        <span>
                          {food.category_name}
                        </span>
                      </div>

                      <div className="food-bottom">
                        <strong className="food-price">
                          ₹{Number(food.price).toFixed(0)}
                        </strong>

                        <button
                          className="add-button"
                          onClick={() => addToCart(food)}
                        >
                          <FaPlus /> Add
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {filteredFoods.length === 0 && (
                <div className="empty-food">
                  <span>🍽️</span>
                  <h3>No food found</h3>
                  <p>
                    Try another search or category.
                  </p>

                  <button
                    onClick={() => {
                      setSearch("");
                      setSelectedCategory("All");
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* PROMOTIONAL BANNER */}
        <section className="promo-section" id="about">
          <div className="promo-content">
            <span>GOOD FOOD. GREAT MOOD.</span>

            <h2>
              Your next favourite meal is just a click away.
            </h2>

            <a href="#menu">
              Order something delicious <FaArrowRight />
            </a>
          </div>

          <div className="promo-emoji">🍔</div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="footer">
        <a href="#" className="brand">
          <span className="brand-icon">Q</span>
          <span>
            quick<span className="brand-highlight">bite.</span>
          </span>
        </a>

        <p>Good food. Good mood. Delivered fresh.</p>

        <span>© 2026 Quick Bite. All rights reserved.</span>
      </footer>

    </div>
  );
}

function AdminLayout({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Checking admin access...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.is_admin !== true) {
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <AdminNavbar />
      {children}
    </>
  );
}

function App() {
  return (
<BrowserRouter>
  <Routes>
    {/* Customer Routes */}
    <Route path="/" element={<HomePage />} />
    <Route path="/cart" element={<Cart />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/profile" element={<Profile />} />
    <Route path="/addresses" element={<Addresses />} />
    <Route path="/orders" element={<Orders />} />
    <Route path="/orders/:id" element={<OrderDetails />} />
    <Route path="/checkout" element={<Checkout />} />

    {/* Admin Routes */}
    <Route path="/admin/orders" element={ <AdminLayout> <AdminOrders /> </AdminLayout> } />
    <Route path="/admin/dashboard" element={ <AdminLayout> <AdminDashboard /> </AdminLayout> } />
    <Route path="/admin/analytics" element={ <AdminLayout> <AdminAnalytics /> </AdminLayout> } />
    <Route path="/admin/foods" element={ <AdminLayout> <AdminFoods /> </AdminLayout> } />
    <Route path="/admin/categories" element={ <AdminLayout> <AdminCategories /> </AdminLayout> } />
    <Route path="/admin/customers" element={ <AdminLayout> <AdminCustomers /> </AdminLayout> } />
    <Route path="/admin/customers/:id" element={ <AdminLayout> <AdminCustomerDetails /> </AdminLayout> } />
    <Route path="/admin/delivery-partners" element={ <AdminLayout> <AdminDeliveryPartners /> </AdminLayout> } />
    <Route path="/admin/delivery-assignments" element={ <AdminLayout> <AdminDeliveryAssignments /> </AdminLayout> } />
    <Route path="/admin/settings" element={ <AdminLayout> <AdminSettings /> </AdminLayout> } />
    <Route path="/notifications" element={<Notifications />} />
    <Route path="/admin/reviews" element={<AdminLayout> <AdminReviews /> </AdminLayout> } />
    </Routes>
</BrowserRouter>
  );
}

export default App;
