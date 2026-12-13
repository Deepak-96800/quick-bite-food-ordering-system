
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaBell, FaCheckDouble, FaCheckCircle } from "react-icons/fa";
import API from "../api";
import "./Notifications.css";

function Notifications() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

  const token = localStorage.getItem("quickbite_token");

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const fetchNotifications = async () => {
    try {
      const response = await API.get("/notifications", { headers });

      setNotifications(response.data.notifications || []);
      setError("");
    } catch (err) {
      console.error("Fetch Notifications Error:", err);
      setError("Unable to load notifications. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAsRead = async (notificationId) => {
    try {
      await API.patch(
        `/notifications/${notificationId}/read`,
        {},
        { headers }
      );

      setNotifications((prev) =>
        prev.map((notification) =>
          notification.id === notificationId
            ? { ...notification, is_read: true }
            : notification
        )
      );
    } catch (err) {
      console.error("Mark Notification Read Error:", err);
      alert("Unable to update notification.");
    }
  };

  const markAllAsRead = async () => {
    try {
      setUpdating(true);

      await API.patch("/notifications/read-all", {}, { headers });

      setNotifications((prev) =>
        prev.map((notification) => ({
          ...notification,
          is_read: true,
        }))
      );
    } catch (err) {
      console.error("Mark All Notifications Read Error:", err);
      alert("Unable to update notifications.");
    } finally {
      setUpdating(false);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }

    if (notification.order_id) {
      navigate(`/orders/${notification.order_id}`);
    }
  };

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  if (loading) {
    return <div className="notifications-loading">Loading notifications...</div>;
  }

  return (
    <div className="notifications-page">
      <div className="notifications-header">
        <div>
          <span className="notifications-label">YOUR UPDATES</span>
          <h1>Notifications</h1>
          <p>
            Stay updated with your Quick Bite orders.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            className="mark-all-btn"
            onClick={markAllAsRead}
            disabled={updating}
          >
            <FaCheckDouble />
            {updating ? "Updating..." : "Mark all as read"}
          </button>
        )}
      </div>

      {error && <div className="notifications-error">{error}</div>}

      {!error && notifications.length === 0 ? (
        <div className="notifications-empty">
          <FaBell />
          <h2>No notifications yet</h2>
          <p>Your order updates will appear here.</p>
        </div>
      ) : (
        <div className="notifications-list">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`notification-card ${
                notification.is_read ? "read" : "unread"
              }`}
              onClick={() => handleNotificationClick(notification)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  handleNotificationClick(notification);
                }
              }}
            >
              <div className="notification-icon">
                <FaBell />
              </div>

              <div className="notification-content">
                <div className="notification-title-row">
                  <h3>{notification.title}</h3>
                  {!notification.is_read && (
                    <span className="unread-dot"></span>
                  )}
                </div>

                <p>{notification.message}</p>

                <span className="notification-date">
                  {new Date(notification.created_at).toLocaleString()}
                </span>
              </div>

              {!notification.is_read && (
                <button
                  className="mark-read-btn"
                  title="Mark as read"
                  onClick={(event) => {
                    event.stopPropagation();
                    markAsRead(notification.id);
                  }}
                >
                  <FaCheckCircle />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Notifications;
