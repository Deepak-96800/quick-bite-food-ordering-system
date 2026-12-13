
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../api";
import "./AdminCustomers.css";

function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const token = localStorage.getItem("quickbite_token");

        const response = await API.get("/admin/customers", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setCustomers(response.data.customers || []);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load customers."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCustomers();
  }, []);

  const filteredCustomers = customers.filter((customer) => {
    const searchText = search.toLowerCase();

    return (
      customer.name.toLowerCase().includes(searchText) ||
      customer.email.toLowerCase().includes(searchText)
    );
  });

  if (loading) {
    return <div className="admin-customers-loading">Loading customers...</div>;
  }

  return (
    <div className="admin-customers-page">
      <div className="admin-customers-header">
        <div>
          <h1>Customers</h1>
          <p>Manage and view your registered customers.</p>
        </div>

        <div className="customers-total">
          <span>Total Customers</span>
          <strong>{customers.length}</strong>
        </div>
      </div>

      {error && <div className="customers-error">{error}</div>}

      <div className="customers-search">
        <input
          type="text"
          placeholder="Search by customer name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="customers-table-container">
        <table className="customers-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Email</th>
              <th>Registered Date</th>
              <th>Total Orders</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredCustomers.length > 0 ? (
              filteredCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td>{customer.name}</td>
                  <td>{customer.email}</td>
                  <td>
                    {new Date(customer.created_at).toLocaleDateString("en-IN")}
                  </td>
                  <td>
                    <span className="customer-orders-count">
                      {customer.total_orders}
                    </span>
                  </td>
                  <td>
                    <Link
                        to={`/admin/customers/${customer.id}`}
                        className="customer-details-button">
                        View Details →
                    </Link>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="customers-empty">
                  No customers found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminCustomers;
