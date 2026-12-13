import { useEffect, useState } from "react";
import API from "../api";
import "./AdminSettings.css";

function AdminSettings() {
  const [settings, setSettings] = useState({
    restaurant_name: "",
    logo_url: "",
    phone: "",
    email: "",
    address: "",
    delivery_fee: "",
    minimum_order_amount: "",
    is_open: true,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const token = localStorage.getItem("quickbite_token");

const response = await API.get("/admin/settings", {
  headers: {
    Authorization: `Bearer ${token}`,
  },
});
        setSettings(response.data.settings);
      } catch (error) {
        setMessage(
          error.response?.data?.message || "Failed to load settings."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setSettings((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
const token = localStorage.getItem("quickbite_token");

const response = await API.put(
  "/admin/settings",
  {
    ...settings,
    delivery_fee: Number(settings.delivery_fee),
    minimum_order_amount: Number(settings.minimum_order_amount),
  },
  {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
);

      setSettings(response.data.settings);
      setMessage("Restaurant settings updated successfully!");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Failed to update settings."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="admin-settings-loading">Loading settings...</div>;
  }

  return (
    <div className="admin-settings-page">
      <div className="admin-settings-header">
        <h1>Restaurant Settings</h1>
        <p>Manage your restaurant information and delivery settings.</p>
      </div>

      {message && <div className="admin-settings-message">{message}</div>}

      <form className="admin-settings-form" onSubmit={handleSubmit}>
        <div className="admin-settings-section">
          <h2>Restaurant Information</h2>

          <label>
            Restaurant Name
            <input
              type="text"
              name="restaurant_name"
              value={settings.restaurant_name}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Logo URL
            <input
              type="url"
              name="logo_url"
              value={settings.logo_url || ""}
              onChange={handleChange}
              placeholder="https://example.com/logo.png"
            />
          </label>

          <label>
            Phone
            <input
              type="text"
              name="phone"
              value={settings.phone || ""}
              onChange={handleChange}
            />
          </label>

          <label>
            Email
            <input
              type="email"
              name="email"
              value={settings.email || ""}
              onChange={handleChange}
            />
          </label>

          <label>
            Address
            <textarea
              name="address"
              value={settings.address || ""}
              onChange={handleChange}
              rows="3"
            />
          </label>
        </div>

        <div className="admin-settings-section">
          <h2>Order & Delivery Settings</h2>

          <label>
            Delivery Fee (₹)
            <input
              type="number"
              name="delivery_fee"
              min="0"
              step="0.01"
              value={settings.delivery_fee}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Minimum Order Amount (₹)
            <input
              type="number"
              name="minimum_order_amount"
              min="0"
              step="0.01"
              value={settings.minimum_order_amount}
              onChange={handleChange}
              required
            />
          </label>

          <label className="admin-settings-toggle">
            <input
              type="checkbox"
              name="is_open"
              checked={settings.is_open}
              onChange={handleChange}
            />
            Restaurant is Open
          </label>
        </div>

        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </form>
    </div>
  );
}

export default AdminSettings;