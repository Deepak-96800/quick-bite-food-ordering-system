
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import {
  FaPlus,
  FaMinus,
  FaTrash,
  FaShoppingBag,
} from "react-icons/fa";
import "./Cart.css";

function Cart() {
  const navigate = useNavigate();

  const {
    cartItems,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    cartTotal,
  } = useCart();

  return (
    <div className="cart-page">
      <div className="cart-container">
        <h1>Your Cart 🛒</h1>

        <p className="cart-subtitle">
          Review your delicious choices.
        </p>

        {cartItems.length === 0 ? (
          <div className="empty-cart">
            <FaShoppingBag />
            <h2>Your cart is empty</h2>
            <p>Add some delicious food to get started!</p>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-items">
              {cartItems.map((item) => (
                <div className="cart-item" key={item.id}>
                  <img
                    src={
                      item.image_url ||
                      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=300"
                    }
                    alt={item.name}
                  />

                  <div className="cart-item-info">
                    <h3>{item.name}</h3>
                    <p>₹{Number(item.price).toFixed(0)}</p>

                    <div className="quantity-controls">
                      <button onClick={() => decreaseQuantity(item.id)}>
                        <FaMinus />
                      </button>

                      <span>{item.quantity}</span>

                      <button onClick={() => increaseQuantity(item.id)}>
                        <FaPlus />
                      </button>
                    </div>
                  </div>

                  <div className="cart-item-right">
                    <strong>
                      ₹{(
                        Number(item.price) * item.quantity
                      ).toFixed(0)}
                    </strong>

                    <button
                      className="remove-item"
                      onClick={() => removeFromCart(item.id)}
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="cart-summary">
              <h2>Order Summary</h2>

              <div className="summary-row">
                <span>Subtotal</span>
                <span>₹{cartTotal.toFixed(0)}</span>
              </div>

              <div className="summary-row">
                <span>Delivery Fee</span>
                <span>Calculated at checkout</span>
              </div>

              <div className="summary-total">
                <span>Total</span>
                <strong>₹{cartTotal.toFixed(0)}</strong>
              </div>

              <button
                className="checkout-btn"
                onClick={() => navigate("/checkout")}
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Cart;
