
import { useEffect, useState } from "react";
import { FaPlus, FaEdit, FaTrash } from "react-icons/fa";

import API from "../api";
import "./AdminFoods.css";

function AdminFoods() {
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const initialForm = {
    name: "",
    description: "",
    price: "",
    category_id: "",
    image_url: "",
    is_available: true,
  };

  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const getHeaders = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("quickbite_token")}`,
    },
  });

  const fetchData = async () => {
    try {
      setLoading(true);

      const [foodsResponse, categoriesResponse] = await Promise.all([
        API.get("/foods"),
        API.get("/categories"),
      ]);

      setFoods(foodsResponse.data.foods || []);
      setCategories(categoriesResponse.data.categories || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load food management data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setError("");
      setSuccess("");

      const payload = {
        ...form,
        price: Number(form.price),
        category_id: form.category_id
          ? Number(form.category_id)
          : null,
      };

      if (editingId) {
        await API.put(`/foods/${editingId}`, payload, getHeaders());
        setSuccess("Food item updated successfully!");
      } else {
        await API.post("/foods", payload, getHeaders());
        setSuccess("Food item added successfully!");
      }

      setForm(initialForm);
      setEditingId(null);
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save food item."
      );
    }
  };

  const handleEdit = (food) => {
    setEditingId(food.id);

    setForm({
      name: food.name || "",
      description: food.description || "",
      price: food.price || "",
      category_id: food.category_id || "",
      image_url: food.image_url || "",
      is_available: food.is_available,
    });

    setSuccess("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this food item?")) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await API.delete(`/foods/${id}`, getHeaders());

      setSuccess("Food item deleted successfully!");

      if (editingId === id) {
        handleCancel();
      }

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete food item."
      );
    }
  };

  const handleCancel = () => {
    setForm(initialForm);
    setEditingId(null);
    setError("");
  };

  if (loading) {
    return <div className="admin-foods-loading">Loading food items...</div>;
  }

  return (
    <div className="admin-foods-page">
      <div className="admin-foods-header">
        <div>
          <span>QUICK BITE ADMIN</span>
          <h1>Manage Foods</h1>
          <p>Add, edit and manage your restaurant food items.</p>
        </div>
      </div>

      {error && <div className="admin-foods-error">{error}</div>}
      {success && <div className="admin-foods-success">{success}</div>}

      <div className="admin-foods-form-card">
        <h2>
          {editingId ? "Edit Food Item" : "Add New Food"}
        </h2>

        <form onSubmit={handleSubmit}>
          <div className="admin-foods-form-grid">
            <div className="admin-foods-field">
              <label>Food Name</label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter food name"
                required
              />
            </div>

            <div className="admin-foods-field">
              <label>Category</label>
              <select
                name="category_id"
                value={form.category_id}
                onChange={handleChange}
              >
                <option value="">Select Category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-foods-field">
              <label>Price (₹)</label>
              <input
                type="number"
                name="price"
                value={form.price}
                onChange={handleChange}
                placeholder="Enter price"
                min="0.01"
                step="0.01"
                required
              />
            </div>

            <div className="admin-foods-field">
              <label>Image URL</label>
              <input
                type="url"
                name="image_url"
                value={form.image_url}
                onChange={handleChange}
                placeholder="Enter image URL"
              />
            </div>

            <div className="admin-foods-field admin-foods-full">
              <label>Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Enter food description"
                rows="3"
              />
            </div>

            <div className="admin-foods-availability admin-foods-full">
              <label>
                <input
                  type="checkbox"
                  name="is_available"
                  checked={form.is_available}
                  onChange={handleChange}
                />
                Food is available
              </label>
            </div>
          </div>

          <div className="admin-foods-form-actions">
            <button type="submit" className="admin-foods-submit">
              <FaPlus />
              {editingId ? "Update Food" : "Add Food"}
            </button>

            {editingId && (
              <button
                type="button"
                className="admin-foods-cancel"
                onClick={handleCancel}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="admin-foods-list-card">
        <h2>All Food Items ({foods.length})</h2>

        {foods.length === 0 ? (
          <p className="admin-foods-empty">No food items found.</p>
        ) : (
          <div className="admin-foods-table-wrapper">
            <table className="admin-foods-table">
              <thead>
                <tr>
                  <th>Food</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Availability</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {foods.map((food) => (
                  <tr key={food.id}>
                    <td>
                      <div className="admin-foods-product">
                        {food.image_url ? (
                          <img src={food.image_url} alt={food.name} />
                        ) : (
                          <div className="admin-foods-no-image">🍔</div>
                        )}
                        <strong>{food.name}</strong>
                      </div>
                    </td>

                    <td>{food.category_name || "Uncategorized"}</td>
                    <td>₹{Number(food.price).toFixed(2)}</td>

                    <td>
                      <span
                        className={
                          food.is_available
                            ? "admin-foods-status available"
                            : "admin-foods-status unavailable"
                        }
                      >
                        {food.is_available ? "Available" : "Unavailable"}
                      </span>
                    </td>

                    <td>
                      <div className="admin-foods-actions">
                        <button
                          className="admin-foods-edit"
                          onClick={() => handleEdit(food)}
                          title="Edit food"
                        >
                          <FaEdit />
                        </button>

                        <button
                          className="admin-foods-delete"
                          onClick={() => handleDelete(food.id)}
                          title="Delete food"
                        >
                          <FaTrash />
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

export default AdminFoods;
