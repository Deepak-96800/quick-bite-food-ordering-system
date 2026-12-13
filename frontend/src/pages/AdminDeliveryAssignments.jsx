import { useEffect, useState } from "react";
import API from "../api";
import "./AdminDeliveryAssignments.css";

function AdminDeliveryAssignments() {
  const [orders, setOrders] = useState([]);
  const [partners, setPartners] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPartners, setSelectedPartners] = useState({});

  const token = localStorage.getItem("quickbite_token");

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const fetchData = async () => {
    try {
      const [ordersResponse, partnersResponse, assignmentsResponse] =
        await Promise.all([
          API.get("/delivery-assignments/available-orders", { headers }),
          API.get("/delivery-partners", { headers }),
          API.get("/delivery-assignments", { headers }),
        ]);

      setOrders(ordersResponse.data.orders);
setPartners(
  partnersResponse.data.deliveryPartners.filter(
    (partner) => partner.is_available
  )
);
      setAssignments(assignmentsResponse.data.assignments);
    } catch (error) {
      console.error("Delivery management error:", error);
      alert(
        error.response?.data?.message ||
          "Unable to load delivery management data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handlePartnerChange = (orderId, partnerId) => {
    setSelectedPartners((prev) => ({
      ...prev,
      [orderId]: partnerId,
    }));
  };

  const handleAssign = async (orderId) => {
    const partnerId = selectedPartners[orderId];

    if (!partnerId) {
      alert("Please select a delivery partner.");
      return;
    }

    try {
      await API.post(
        "/delivery-assignments",
        {
          order_id: orderId,
          delivery_partner_id: partnerId,
        },
        { headers }
      );

      alert("Delivery partner assigned successfully!");
      setSelectedPartners((prev) => ({
        ...prev,
        [orderId]: "",
      }));

      fetchData();
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to assign delivery partner."
      );
    }
  };

  const handleStatusChange = async (assignmentId, deliveryStatus) => {
    try {
      await API.patch(
        `/delivery-assignments/${assignmentId}/status`,
        { delivery_status: deliveryStatus },
        { headers }
      );

      alert("Delivery status updated successfully!");
      fetchData();
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to update delivery status."
      );
    }
  };

  if (loading) {
    return <div className="delivery-loading">Loading delivery management...</div>;
  }

  return (
    <div className="delivery-management-page">
      <div className="delivery-management-header">
        <div>
          <span className="delivery-eyebrow">ADMIN MANAGEMENT</span>
          <h1>Delivery Assignments</h1>
          <p>Assign orders and monitor your delivery operations.</p>
        </div>

        <button onClick={fetchData} className="delivery-refresh-button">
          Refresh
        </button>
      </div>

      <section className="delivery-section">
        <h2>Orders Awaiting Assignment</h2>

        {orders.length === 0 ? (
          <p className="delivery-empty">No orders are waiting for assignment.</p>
        ) : (
          <div className="delivery-order-grid">
            {orders.map((order) => (
              <div className="delivery-order-card" key={order.id}>
                <h3>Order #{order.id}</h3>
                <p><strong>Customer:</strong> {order.customer_name}</p>
                <p><strong>Phone:</strong> {order.delivery_phone}</p>
                <p>
                  <strong>Address:</strong>{" "}
                  {order.delivery_address}, {order.delivery_city}
                </p>
                <p>
                  <strong>Total:</strong> ₹
                  {Number(order.total_amount).toFixed(2)}
                </p>
                <p><strong>Status:</strong> {order.order_status}</p>

                <div className="delivery-assign-controls">
                  <select
                    value={selectedPartners[order.id] || ""}
                    onChange={(event) =>
                      handlePartnerChange(order.id, event.target.value)
                    }
                  >
                    <option value="">Select delivery partner</option>

                    {partners.map((partner) => (
                      <option key={partner.id} value={partner.id}>
                        {partner.name} - {partner.phone}
                      </option>
                    ))}
                  </select>

                  <button onClick={() => handleAssign(order.id)}>
                    Assign Partner
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="delivery-section">
        <h2>All Delivery Assignments</h2>

        {assignments.length === 0 ? (
          <p className="delivery-empty">No delivery assignments yet.</p>
        ) : (
          <div className="delivery-table-wrapper">
            <table className="delivery-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Delivery Partner</th>
                  <th>Vehicle</th>
                  <th>Delivery Status</th>
                  <th>Update Status</th>
                </tr>
              </thead>

              <tbody>
                {assignments.map((assignment) => (
                  <tr key={assignment.id}>
                    <td>#{assignment.order_id}</td>
                    <td>
                      {assignment.customer_name}
                      <br />
                      <small>{assignment.delivery_phone}</small>
                    </td>
                    <td>
                      {assignment.partner_name}
                      <br />
                      <small>{assignment.partner_phone}</small>
                    </td>
                    <td>
                      {assignment.vehicle_type || "-"}
                      <br />
                      <small>{assignment.vehicle_number || "-"}</small>
                    </td>
                    <td>{assignment.delivery_status}</td>
                    <td>
                      <select
                        value={assignment.delivery_status}
                        disabled={["Delivered", "Failed"].includes(
                          assignment.delivery_status
                        )}
                        onChange={(event) =>
                          handleStatusChange(
                            assignment.id,
                            event.target.value
                          )
                        }
                      >
                        <option value="Assigned">Assigned</option>
                        <option value="Picked Up">Picked Up</option>
                        <option value="Out for Delivery">Out for Delivery</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Failed">Failed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default AdminDeliveryAssignments;