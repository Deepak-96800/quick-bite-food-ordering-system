require("dotenv").config();

const authMiddleware = require("./middleware/authMiddleware");
const adminMiddleware = require("./middleware/adminMiddleware");
const categoryRoutes = require("./routes/categories");
const foodRoutes = require("./routes/foods");
const addressRoutes = require("./routes/addresses");
const orderRoutes = require("./routes/orders");
const paymentRoutes = require("./routes/payments");
const adminCustomerRoutes = require("./routes/adminCustomers");
const deliveryPartnerRoutes = require("./routes/deliveryPartners");
const deliveryAssignmentRoutes = require("./routes/deliveryAssignments");
const adminAnalyticsRoutes = require("./routes/adminAnalytics");
const adminSettingsRoutes = require("./routes/adminSettings");
const notificationRoutes = require("./routes/notifications");
const reviewsRoutes = require("./routes/reviews");
const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");

const app = express();

app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://quick-bite-food-ordering-system.vercel.app",
  ],
}));

app.use(express.json());


/* ===========================
   Health Check
=========================== */
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Quick Bite Backend is Running!",
  });
});


/* ===========================
   Database Connection Test
=========================== */
app.get("/db-test", async (req, res) => {
  try {
    const db = require("./db");

    const result = await db.query(
      "SELECT NOW() AS current_time, current_database() AS database"
    );

    res.json({
      success: true,
      message: "Database connected successfully!",
      database: result.rows[0].database,
      serverTime: result.rows[0].current_time,
    });

  } catch (error) {
    console.error("Database Error:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed.",
    });
  }
});

app.get(
  "/api/admin/test",
  authMiddleware,
  adminMiddleware,
  (req, res) => {
    res.json({
      success: true,
      message: "Welcome to Quick Bite Admin Dashboard!",
    });
  }
);

/* ===========================
   Authentication Routes
=========================== */
app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/foods", foodRoutes);
app.use("/api/addresses", addressRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/admin/customers", adminCustomerRoutes);
app.use("/api/delivery-partners", deliveryPartnerRoutes);
app.use("/api/delivery-assignments", deliveryAssignmentRoutes);
app.use("/api/admin/analytics", adminAnalyticsRoutes);
app.use("/api/admin/settings", adminSettingsRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reviews", reviewsRoutes);

/* ===========================
   Server
=========================== */
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Quick Bite Backend running on port ${PORT}`);
});