
import { useEffect, useState } from "react";
import API from "../api";
import "./AdminDeliveryPartners.css";

function AdminDeliveryPartners() {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    vehicle_type: "",
    vehicle_number: "",
  });

  const token = localStorage.getItem("quickbite_token");

  const fetchPartners = async () => {
    try {
      const response = await API.get("/delivery-partners", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setPartners(response.data.deliveryPartners || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load delivery partners."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      vehicle_type: "",
      vehicle_number: "",
    });

    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingId) {
        await API.put(`/delivery-partners/${editingId}`, formData, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      } else {
        await API.post("/delivery-partners", formData, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }

      resetForm();
      fetchPartners();
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to save delivery partner."
      );
    }
  };

  const handleEdit = (partner) => {
    setFormData({
      name: partner.name,
      email: partner.email,
      phone: partner.phone,
      vehicle_type: partner.vehicle_type || "",
      vehicle_number: partner.vehicle_number || "",
    });

    setEditingId(partner.id);
    setShowForm(true);
  };

  const toggleAvailability = async (partner) => {
    try {
      await API.patch(
        `/delivery-partners/${partner.id}/availability`,
        {
          is_available: !partner.is_available,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      fetchPartners();
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to update availability."
      );
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this delivery partner?")) {
      return;
    }

    try {
      await API.delete(`/delivery-partners/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      fetchPartners();
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to delete delivery partner."
      );
    }
  };

  if (loading) {
    return (
      <div className="delivery-partners-loading">
        Loading delivery partners...
      </div>
    );
  }

  return (
    <div className="delivery-partners-page">
      <div className="delivery-partners-header">
        <div>
          <h1>Delivery Partners</h1>
          <p>Manage your Quick Bite delivery team.</p>
        </div>

        <button
          className="add-delivery-partner-button"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          + Add Partner
        </button>
      </div>

      {error && <div className="delivery-partners-error">{error}</div>}

      {showForm && (
        <form className="delivery-partner-form" onSubmit={handleSubmit}>
          <h2>{editingId ? "Edit Partner" : "Add New Partner"}</h2>

          <div className="delivery-form-grid">
            <input
              name="name"
              placeholder="Full Name"
              value={formData.name}
              onChange={handleChange}
              required
            />

            <input
              name="email"
              type="email"
              placeholder="Email Address"
              value={formData.email}
              onChange={handleChange}
              required
            />

            <input
              name="phone"
              placeholder="Phone Number"
              value={formData.phone}
              onChange={handleChange}
              required
            />

            <input
              name="vehicle_type"
              placeholder="Vehicle Type (Bike, Scooter, etc.)"
              value={formData.vehicle_type}
              onChange={handleChange}
            />

            <input
              name="vehicle_number"
              placeholder="Vehicle Number"
              value={formData.vehicle_number}
              onChange={handleChange}
            />
          </div>

          <div className="delivery-form-actions">
            <button type="submit" className="save-partner-button">
              {editingId ? "Update Partner" : "Save Partner"}
            </button>

            <button
              type="button"
              className="cancel-partner-button"
              onClick={resetForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="delivery-partner-stats">
        <div className="delivery-stat-card">
          <span>Total Partners</span>
          <strong>{partners.length}</strong>
        </div>

        <div className="delivery-stat-card">
          <span>Available</span>
          <strong>
            {partners.filter((partner) => partner.is_available).length}
          </strong>
        </div>

        <div className="delivery-stat-card">
          <span>Unavailable</span>
          <strong>
            {partners.filter((partner) => !partner.is_available).length}
          </strong>
        </div>
      </div>

      <div className="delivery-partners-list">
        {partners.length === 0 ? (
          <div className="no-delivery-partners">
            No delivery partners added yet.
          </div>
        ) : (
          <div className="delivery-partners-table-container">
            <table className="delivery-partners-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Vehicle</th>
                  <th>Availability</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {partners.map((partner) => (
                  <tr key={partner.id}>
                    <td>{partner.name}</td>
                    <td>{partner.email}</td>
                    <td>{partner.phone}</td>
                    <td>
                      {partner.vehicle_type || "-"}
                      <br />
                      <small>{partner.vehicle_number || ""}</small>
                    </td>

                    <td>
                      <button
                        className={
                          partner.is_available
                            ? "partner-available"
                            : "partner-unavailable"
                        }
                        onClick={() => toggleAvailability(partner)}
                      >
                        {partner.is_available ? "Available" : "Unavailable"}
                      </button>
                    </td>

                    <td>
                      <div className="partner-action-buttons">
                        <button onClick={() => handleEdit(partner)}>
                          Edit
                        </button>

                        <button
                          className="delete-partner-button"
                          onClick={() => handleDelete(partner.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDeliveryPartners;
