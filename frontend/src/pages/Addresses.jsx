
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaMapMarkerAlt,
  FaPlus,
  FaHome,
  FaTrash,
  FaEdit,
} from "react-icons/fa";

import API from "../api";
import "./Addresses.css";

function Addresses() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);

  useEffect(() => {
    fetchAddresses();
  }, []);

  const fetchAddresses = async () => {
    try {
      const token = localStorage.getItem("quickbite_token");

      const response = await API.get("/addresses", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
console.log("Customer Addresses:", response.data.addresses);
      setAddresses(response.data.addresses || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load addresses."
      );
    } finally {
      setLoading(false);
    }
  };


const handleAddAddress = async (e) => {
  e.preventDefault();

  const form = e.currentTarget;

  try {
    const token = localStorage.getItem("quickbite_token");

    const formData = new FormData(form);
    const addressData = Object.fromEntries(formData.entries());

    if (editingAddress) {
      await API.put(
        `/addresses/${editingAddress.id}`,
        addressData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
    } else {
      await API.post("/addresses", addressData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    }

    form.reset();
    setShowForm(false);
    setEditingAddress(null);
    setError("");

    await fetchAddresses();

    alert(
      editingAddress
        ? "Address updated successfully!"
        : "Address saved successfully!"
    );
  } catch (err) {
    console.error("Address error:", err.response?.data || err);

    alert(
      err.response?.data?.message || "Unable to save address."
    );
  }
};


const handleDeleteAddress = async (id) => {
  const confirmed = window.confirm(
    "Are you sure you want to delete this address?"
  );

  if (!confirmed) return;

  try {
    const token = localStorage.getItem("quickbite_token");

    await API.delete(`/addresses/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    await fetchAddresses();

    alert("Address deleted successfully!");
  } catch (err) {
    console.error("Delete address error:", err.response?.data || err);

    alert(
      err.response?.data?.message || "Unable to delete address."
    );
  }
};


const handleSetDefault = async (id) => {
  try {
    const token = localStorage.getItem("quickbite_token");

    await API.patch(
      `/addresses/${id}/default`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    await fetchAddresses();

    alert("Default address updated successfully!");
  } catch (err) {
    console.error("Default address error:", err.response?.data || err);

    alert(
      err.response?.data?.message ||
      "Unable to update default address."
    );
  }
};


  return (
    <div className="addresses-page">
      <div className="addresses-container">

        <div className="addresses-heading">
          <div>
            <span>MY ACCOUNT</span>
            <h1>My Addresses</h1>
            <p>Manage your saved delivery addresses.</p>
          </div>

          <Link to="/profile" className="back-profile-button">
            Back to Profile
          </Link>
        </div>

        <div className="addresses-content">


{showForm && (
  <form key={editingAddress?.id || "new"} className="address-form" onSubmit={handleAddAddress}>
    <div className="address-form-heading">
      <h2>{editingAddress ? "Edit Address" : "Add New Address"}</h2>
      <p>Enter your delivery details below.</p>
    </div>

    <div className="address-form-grid">
      <input
        type="text"
        name="recipient_name"
        placeholder="Recipient Name"
        defaultValue={editingAddress?.recipient_name || ""}
        required
      />

      <input
        type="tel"
        name="phone"
        placeholder="Phone Number"
        defaultValue={editingAddress?.phone || ""}
        required
      />

      <input
        type="text"
        name="address_line1"
        placeholder="Address Line 1"
        defaultValue={editingAddress?.address_line1 || ""}
        required
      />

      <input
        type="text"
        name="address_line2"
        placeholder="Address Line 2 (Optional)"
        defaultValue={editingAddress?.address_line2 || ""}
      />

      <input
        type="text"
        name="city"
        placeholder="City"
        defaultValue={editingAddress?.city || ""}
        required
      />

      <input
        type="text"
        name="state"
        placeholder="State"
        defaultValue={editingAddress?.state || ""}
        required
      />

      <input
        type="text"
        name="postal_code"
        placeholder="Postal Code"
        defaultValue={editingAddress?.postal_code || ""}
        required
      />

      <input
        type="text"
        name="country"
        placeholder="Country"
        defaultValue={editingAddress?.country || "India"}
        required
      />

      <input
        type="text"
        name="landmark"
        placeholder="Landmark (Optional)"
        defaultValue={editingAddress?.landmark || ""}
      />
    </div>

    <div className="address-form-actions">

<button type="submit" className="save-address-button">
  {editingAddress ? "Update Address" : "Save Address"}
</button>

      <button
        type="button"
        className="cancel-address-button"
        onClick={() => {
  setShowForm(false);
  setEditingAddress(null);
}}
      >
        Cancel
      </button>
    </div>
  </form>
)}


          <div className="addresses-top">
            <h2>
              <FaMapMarkerAlt /> Saved Addresses
            </h2>

<button
  className="add-address-button"
  onClick={() => setShowForm(!showForm)}
>
  <FaPlus /> Add New Address
</button>

          </div>

          {loading ? (
            <p className="addresses-message">Loading addresses...</p>
          ) : error ? (
            <p className="addresses-error">{error}</p>
          ) : addresses.length === 0 ? (
            <div className="addresses-empty">
              <FaHome />
              <h3>No addresses saved yet</h3>
              <p>Add a delivery address to make ordering easier.</p>
            </div>
          ) : (
            <div className="addresses-grid">
              {addresses.map((address) => (
                <div className="address-card" key={address.id}>
                  <div className="address-card-heading">
                    <h3>{address.recipient_name}</h3>

                    {address.is_default && (
                      <span className="default-address-badge">
                        Default
                      </span>
                    )}
                  </div>

                  <p>{address.phone}</p>
                  <p>{address.address_line1}</p>

                  {address.address_line2 && (
                    <p>{address.address_line2}</p>
                  )}

                  <p>
                    {address.city}, {address.state} - {address.postal_code}
                  </p>

                  <p>{address.country}</p>

                  {address.landmark && (
                    <p>Landmark: {address.landmark}</p>
                  )}


{!address.is_default && (
  <button
    className="set-default-button"
    onClick={() => handleSetDefault(address.id)}
  >
    Set as Default Address
  </button>
)}


                  <div className="address-actions">
<button
  onClick={() => {
    setEditingAddress(address);
    setShowForm(true);
  }}
>
  <FaEdit /> Edit
</button>

<button
  className="delete-address-button"
  onClick={() => handleDeleteAddress(address.id)}
>
  <FaTrash /> Delete
</button>

                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default Addresses;
