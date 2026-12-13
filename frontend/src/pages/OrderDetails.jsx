
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaBox,
  FaCheckCircle,
  FaClock,
  FaMapMarkerAlt,
  FaShoppingBag,
  FaStar,
} from "react-icons/fa";

import API from "../api";
import "./OrderDetails.css";

function OrderDetails() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [myReviews, setMyReviews] = useState([]);
  const [ratings, setRatings] = useState({});
  const [comments, setComments] = useState({});
  const [submittingFoodId, setSubmittingFoodId] = useState(null);
  const [reviewMessage, setReviewMessage] = useState("");

  const getToken = () => localStorage.getItem("quickbite_token");

  const fetchOrderDetails = async () => {
    try {
      const token = getToken();

      const response = await API.get(`/orders/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setOrder(response.data.order);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load order details."
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchMyReviews = async () => {
    try {
      const token = getToken();

      const response = await API.get("/reviews/my", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setMyReviews(response.data.reviews || []);
    } catch (err) {
      console.error("Unable to load your reviews:", err);
    }
  };

  useEffect(() => {
    fetchOrderDetails();
    fetchMyReviews();

    const interval = setInterval(() => {
      fetchOrderDetails();
    }, 10000);

    return () => clearInterval(interval);
  }, [id]);

  const handleSubmitReview = async (foodId) => {
    const rating = ratings[foodId] || 5;
    const comment = comments[foodId] || "";

    try {
      setSubmittingFoodId(foodId);
      setReviewMessage("");

      const token = getToken();

      await API.post(
        "/reviews",
        {
          order_id: order.id,
          food_id: foodId,
          rating,
          comment,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      await fetchMyReviews();

      setReviewMessage("Your review has been submitted successfully!");
    } catch (err) {
      setReviewMessage(
        err.response?.data?.message ||
          "Unable to submit your review. Please try again."
      );
    } finally {
      setSubmittingFoodId(null);
    }
  };

  const statuses = [
    "Pending",
    "Confirmed",
    "Preparing",
    "Out for Delivery",
    "Delivered",
  ];

  const currentStatus = statuses.indexOf(order?.order_status);

  const formatDate = (date) =>
    new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  if (loading) {
    return <div className="order-details-message">Loading order...</div>;
  }

  if (error || !order) {
    return (
      <div className="order-details-message">
        {error || "Order not found."}
        <br />
        <Link to="/orders">Back to My Orders</Link>
      </div>
    );
  }

  const isCancelled = order.order_status === "Cancelled";
  const isDelivered = order.order_status === "Delivered";

  return (
    <div className="order-details-page">
      <div className="order-details-container">

        <Link to="/orders" className="order-back-link">
          <FaArrowLeft /> Back to My Orders
        </Link>

        <div className="details-heading">
          <span>ORDER DETAILS</span>
          <h1>Order #{order.id}</h1>
          <p>Placed on {formatDate(order.created_at)}</p>
        </div>

        <div className="tracking-card">
          <h2><FaBox /> Order Tracking</h2>

          {isCancelled ? (
            <div className="cancelled-message">
              <FaClock />
              <h3>Order Cancelled</h3>
              <p>This order has been cancelled.</p>
            </div>
          ) : (
            <div className="tracking-timeline">
              {statuses.map((status, index) => {
                const completed = index <= currentStatus;

                return (
                  <div
                    className={`tracking-step ${
                      completed ? "completed" : ""
                    }`}
                    key={status}
                  >
                    <div className="tracking-icon">
                      {completed ? (
                        <FaCheckCircle />
                      ) : (
                        <FaClock />
                      )}
                    </div>

                    <div className="tracking-info">
                      <strong>{status}</strong>
                      <p>
                        {index === currentStatus
                          ? "Current order status"
                          : completed
                          ? "Completed"
                          : "Waiting"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="tracking-card">
          <h2><FaShoppingBag /> Ordered Items</h2>

          {order.items?.map((item, index) => (
            <div className="details-item" key={item.id || index}>
              <div>
                <h3>{item.food_name}</h3>
                <p>
                  ₹{Number(item.unit_price).toFixed(2)} × {item.quantity}
                </p>
              </div>

              <strong>
                ₹{Number(item.line_total).toFixed(2)}
              </strong>
            </div>
          ))}
        </div>

        {/* Customer Reviews */}
        <div className="tracking-card reviews-card">
          <h2><FaStar /> Rate Your Food</h2>

          {!isDelivered ? (
            <p className="review-info">
              You can rate and review your food after your order is delivered.
            </p>
          ) : (
            <>
              {order.items?.map((item) => {
                const existingReview = myReviews.find(
                  (review) =>
                    Number(review.order_id) === Number(order.id) &&
                    Number(review.food_id) === Number(item.food_id)
                );

                return (
                  <div className="review-item" key={item.id}>
                    <h3>{item.food_name}</h3>

                    {existingReview ? (
                      <div className="submitted-review">
                        <div className="review-stars">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <FaStar
                              key={star}
                              className={
                                star <= existingReview.rating
                                  ? "star-active"
                                  : "star-inactive"
                              }
                            />
                          ))}
                        </div>

                        <p>
                          {existingReview.comment || "No comment added."}
                        </p>

                        <span>Thanks for sharing your review!</span>
                      </div>
                    ) : (
                      <div className="review-form">
                        <p>How would you rate this food?</p>

                        <div className="rating-selector">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              type="button"
                              key={star}
                              className={
                                star <= (ratings[item.food_id] || 5)
                                  ? "rating-star active"
                                  : "rating-star"
                              }
                              onClick={() =>
                                setRatings((prev) => ({
                                  ...prev,
                                  [item.food_id]: star,
                                }))
                              }
                            >
                              <FaStar />
                            </button>
                          ))}
                        </div>

                        <textarea
                          placeholder="Write your review (optional)..."
                          value={comments[item.food_id] || ""}
                          onChange={(e) =>
                            setComments((prev) => ({
                              ...prev,
                              [item.food_id]: e.target.value,
                            }))
                          }
                          rows="3"
                        />

                        <button
                          type="button"
                          className="submit-review-button"
                          disabled={submittingFoodId !== null}
                          onClick={() =>
                            handleSubmitReview(item.food_id)
                          }
                        >
                          {submittingFoodId === item.food_id
                            ? "Submitting..."
                            : "Submit Review"}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {reviewMessage && (
                <p className="review-message">{reviewMessage}</p>
              )}
            </>
          )}
        </div>

        <div className="tracking-card">
          <h2><FaMapMarkerAlt /> Delivery Details</h2>

          <h3>{order.delivery_name}</h3>
          <p>{order.delivery_phone}</p>
          <p>
            {order.delivery_address}, {order.delivery_city},{" "}
            {order.delivery_state} - {order.delivery_postal_code}
          </p>
        </div>

        <div className="tracking-card">
          <h2>Payment Summary</h2>

          <div className="summary-row">
            <span>Subtotal</span>
            <strong>₹{Number(order.subtotal).toFixed(2)}</strong>
          </div>

          <div className="summary-row">
            <span>Delivery Fee</span>
            <strong>₹{Number(order.delivery_fee).toFixed(2)}</strong>
          </div>

          <div className="summary-row">
            <span>Discount</span>
            <strong>₹{Number(order.discount).toFixed(2)}</strong>
          </div>

          <div className="summary-row total-row">
            <span>Total Amount</span>
            <strong>
              ₹{Number(order.total_amount).toFixed(2)}
            </strong>
          </div>

          <div className="payment-status">
            Payment Status: <strong>{order.payment_status}</strong>
          </div>
        </div>

      </div>
    </div>
  );
}

export default OrderDetails;
