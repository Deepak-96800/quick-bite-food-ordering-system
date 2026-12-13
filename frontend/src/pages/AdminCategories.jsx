
import { useEffect, useState } from "react";
import { FaPlus, FaEdit, FaTrash } from "react-icons/fa";

import API from "../api";
import "./AdminCategories.css";

function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const initialForm = {
    name: "",
    image_url: "",
  };

  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const getHeaders = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("quickbite_token")}`,
    },
  });

  const fetchCategories = async () => {
    try {
      const response = await API.get("/categories");

      setCategories(response.data.categories || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to fetch categories."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setError("");
      setSuccess("");

      if (editingId) {
        await API.put(
          `/categories/${editingId}`,
          form,
          getHeaders()
        );

        setSuccess("Category updated successfully!");
      } else {
        await API.post("/categories", form, getHeaders());

        setSuccess("Category added successfully!");
      }

      setForm(initialForm);
      setEditingId(null);

      await fetchCategories();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save category."
      );
    }
  };

  const handleEdit = (category) => {
    setEditingId(category.id);

    setForm({
      name: category.name || "",
      image_url: category.image_url || "",
    });

    setSuccess("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this category?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await API.delete(`/categories/${id}`, getHeaders());

      setSuccess("Category deleted successfully!");

      if (editingId === id) {
        handleCancel();
      }

      await fetchCategories();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete category."
      );
    }
  };

  const handleCancel = () => {
    setForm(initialForm);
    setEditingId(null);
    setError("");
  };

  if (loading) {
    return (
      <div className="admin-categories-loading">
        Loading categories...
      </div>
    );
  }

  return (
    <div className="admin-categories-page">
      <div className="admin-categories-header">
        <div>
          <span>QUICK BITE ADMIN</span>
          <h1>Manage Categories</h1>
          <p>Add, edit and manage your food categories.</p>
        </div>
      </div>

      {error && (
        <div className="admin-categories-error">{error}</div>
      )}

      {success && (
        <div className="admin-categories-success">{success}</div>
      )}

      <div className="admin-categories-form-card">
        <h2>{editingId ? "Edit Category" : "Add New Category"}</h2>

        <form onSubmit={handleSubmit}>
          <div className="admin-categories-field">
            <label>Category Name</label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter category name"
              required
            />
          </div>

          <div className="admin-categories-field">
            <label>Category Image URL</label>
            <input
              type="url"
              name="image_url"
              value={form.image_url}
              onChange={handleChange}
              placeholder="Enter image URL"
            />
          </div>

          <div className="admin-categories-form-actions">
            <button type="submit" className="admin-categories-submit">
              <FaPlus />
              {editingId ? "Update Category" : "Add Category"}
            </button>

            {editingId && (
              <button
                type="button"
                className="admin-categories-cancel"
                onClick={handleCancel}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="admin-categories-list-card">
        <h2>All Active Categories ({categories.length})</h2>

        {categories.length === 0 ? (
          <p className="admin-categories-empty">
            No active categories found.
          </p>
        ) : (
          <div className="admin-categories-table-wrapper">
            <table className="admin-categories-table">
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Category Name</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>
                      {category.image_url ? (
                        <img
                          className="admin-category-image"
                          src={category.image_url}
                          alt={category.name}
                        />
                      ) : (
                        <div className="admin-category-no-image">
                          🍽️
                        </div>
                      )}
                    </td>

                    <td>
                      <strong>{category.name}</strong>
                    </td>

                    <td>
                      <span className="admin-category-status">
                        Active
                      </span>
                    </td>

                    <td>
                      <div className="admin-categories-actions">
                        <button
                          className="admin-category-edit"
                          onClick={() => handleEdit(category)}
                          title="Edit category"
                        >
                          <FaEdit />
                        </button>

                        <button
                          className="admin-category-delete"
                          onClick={() => handleDelete(category.id)}
                          title="Delete category"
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

export default AdminCategories;
