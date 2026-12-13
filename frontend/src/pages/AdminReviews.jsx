import { useEffect, useState } from "react";
import { FaStar, FaTrash, FaCommentAlt } from "react-icons/fa";
import API from "../api";
import "./AdminReviews.css";

function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({});
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchReviews = async () => {
    try {
      setError("");

      const response = await API.get("/reviews/admin/all", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("quickbite_token")}`,
        },
      });

      setReviews(response.data.reviews || []);
      setSummary(response.data.summary || {});
    } catch (err) {
      console.error("Fetch Admin Reviews Error:", err);
      setError(
        err.response?.data?.message || "Unable to load customer reviews."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleDelete = async (reviewId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this review?"
    );

    if (!confirmed) return;

    try {
      await API.delete(`/reviews/admin/${reviewId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("quickbite_token")}`,
        },
      });

      await fetchReviews();
      alert("Review deleted successfully!");
    } catch (err) {
      console.error("Delete Review Error:", err);
      alert(err.response?.data?.message || "Unable to delete review.");
    }
  };

  const filteredReviews =
    filter === "all"
      ? reviews
      : reviews.filter((review) => Number(review.rating) === Number(filter));

  const renderStars = (rating) => (
    <span className="admin-review-stars">
      {[1, 2, 3, 4, 5].map((star) => (
        <FaStar
          key={star}
          className={star <= Number(rating) ? "active" : ""}
        />
      ))}
    </span>
  );

  if (loading) {
    return <div className="admin-reviews-loading">Loading reviews...</div>;
  }

  return (
    <div className="admin-reviews-page">
      <div className="admin-reviews-header">
        <div>
          <h1>Customer Reviews</h1>
          <p>Manage and monitor customer feedback.</p>
        </div>
      </div>

      {error && <div className="admin-reviews-error">{error}</div>}

      <div className="admin-reviews-summary">
        <div className="admin-review-stat">
          <FaCommentAlt />
          <div>
            <h3>{Number(summary.total_reviews || 0)}</h3>
            <p>Total Reviews</p>
          </div>
        </div>

        <div className="admin-review-stat">
          <FaStar />
          <div>
            <h3>{Number(summary.average_rating || 0).toFixed(1)} / 5</h3>
            <p>Average Rating</p>
          </div>
        </div>

        <div className="admin-review-stat">
          <FaStar />
          <div>
            <h3>{Number(summary.five_star || 0)}</h3>
            <p>5 Star Reviews</p>
          </div>
        </div>

        <div className="admin-review-stat">
          <FaStar />
          <div>
            <h3>{Number(summary.one_star || 0)}</h3>
            <p>1 Star Reviews</p>
          </div>
        </div>
      </div>

      <div className="admin-reviews-toolbar">
        <h2>All Reviews ({filteredReviews.length})</h2>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All Ratings</option>
          <option value="5">5 Stars</option>
          <option value="4">4 Stars</option>
          <option value="3">3 Stars</option>
          <option value="2">2 Stars</option>
          <option value="1">1 Star</option>
        </select>
      </div>

      {filteredReviews.length === 0 ? (
        <div className="admin-reviews-empty">
          <FaCommentAlt />
          <h3>No reviews found</h3>
          <p>Customer reviews will appear here.</p>
        </div>
      ) : (
        <div className="admin-reviews-list">
          {filteredReviews.map((review) => (
            <div className="admin-review-card" key={review.id}>
              <div className="admin-review-top">
                <div>
                  <h3>{review.food_name || "Food Item"}</h3>
                  <p>By {review.customer_name || "Customer"}</p>
                </div>

                <button
                  className="admin-review-delete"
                  onClick={() => handleDelete(review.id)}
                  title="Delete review"
                >
                  <FaTrash />
                </button>
              </div>

              <div className="admin-review-details">
                {renderStars(review.rating)}
                <span className="admin-review-rating">
                  {review.rating}/5
                </span>
              </div>

              <p className="admin-review-comment">
                {review.comment || "No written comment provided."}
              </p>

              <div className="admin-review-footer">
                <span>Order #{review.order_id}</span>
                <span>
                  {review.created_at
                    ? new Date(review.created_at).toLocaleDateString()
                    : ""}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminReviews;