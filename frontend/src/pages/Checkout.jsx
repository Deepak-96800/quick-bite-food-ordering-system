
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaMapMarkerAlt, FaShoppingBag } from "react-icons/fa";
import API from "../api";
import { useCart } from "../context/CartContext";
import "./Checkout.css";

function Checkout() {
  const navigate = useNavigate();

  const { cartItems, cartTotal } = useCart();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  // Restaurant settings
  const [restaurantSettings, setRestaurantSettings] = useState(null);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState("");

  // Fetch customer addresses
  useEffect(() => {
    const fetchAddresses = async () => {
      try {
        const token = localStorage.getItem("quickbite_token");

        if (!token) {
          navigate("/login");
          return;
        }

        const response = await API.get("/addresses", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const customerAddresses = response.data.addresses || [];

        setAddresses(customerAddresses);

        const defaultAddress = customerAddresses.find(
          (address) => address.is_default
        );

        if (defaultAddress) {
          setSelectedAddress(String(defaultAddress.id));
        } else if (customerAddresses.length > 0) {
          setSelectedAddress(String(customerAddresses[0].id));
        }
      } catch (error) {
        console.error("Error fetching addresses:", error);
        setError("Unable to load your delivery addresses.");
      } finally {
        setLoading(false);
      }
    };

    fetchAddresses();
  }, [navigate]);

  // Fetch public restaurant settings
  useEffect(() => {
    const fetchRestaurantSettings = async () => {
      try {
        const response = await API.get("/admin/settings/public");

        setRestaurantSettings(response.data.settings);
        setSettingsError("");
      } catch (error) {
        console.error("Error fetching restaurant settings:", error);

        setSettingsError(
          "Unable to load restaurant settings. Please refresh the page."
        );
      } finally {
        setSettingsLoading(false);
      }
    };

    fetchRestaurantSettings();
  }, []);

  // Dynamic pricing calculations
  const subtotal = Number(cartTotal);

  const deliveryFee = restaurantSettings
    ? Number(restaurantSettings.delivery_fee)
    : 0;

  const minimumOrderAmount = restaurantSettings
    ? Number(restaurantSettings.minimum_order_amount)
    : 0;

  const finalTotal = Number(
    (subtotal + deliveryFee).toFixed(2)
  );

  const isBelowMinimum = subtotal < minimumOrderAmount;

  const isRestaurantOpen = restaurantSettings?.is_open === true;

  // Place order and complete Razorpay payment
  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      setError("Please select a delivery address.");
      return;
    }

    if (cartItems.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    if (!restaurantSettings) {
      setError("Restaurant settings are unavailable. Please refresh.");
      return;
    }

    if (!isRestaurantOpen) {
      setError("Sorry! The restaurant is currently closed.");
      return;
    }

    if (isBelowMinimum) {
      setError(
        `Minimum order amount is ₹${minimumOrderAmount.toFixed(2)}.`
      );
      return;
    }

    try {
      setProcessing(true);
      setError("");

      const token = localStorage.getItem("quickbite_token");

      const config = {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      };

      // Step 1: Create customer order.
      const orderResponse = await API.post(
        "/orders",
        {
          address_id: Number(selectedAddress),
          items: cartItems.map((item) => ({
            food_id: item.id,
            quantity: item.quantity,
          })),
        },
        config
      );

      const order = orderResponse.data.order;

      if (!order?.id) {
        throw new Error("Unable to create your order.");
      }

      // Step 2: Create Razorpay payment order.
      const paymentResponse = await API.post(
        "/payments/create-order",
        {
          order_id: order.id,
        },
        config
      );

      const paymentData = paymentResponse.data;

      // Step 3: Open Razorpay Checkout.
      if (!window.Razorpay) {
        throw new Error(
          "Razorpay SDK is not loaded. Please refresh the page."
        );
      }

      const selectedAddressDetails = addresses.find(
        (address) => String(address.id) === selectedAddress
      );

      const options = {
        key: paymentData.key_id,
        amount: paymentData.amount,
        currency: paymentData.currency,
        name: restaurantSettings.restaurant_name || "Quick Bite",
        description: `Payment for Order #${order.id}`,
        order_id: paymentData.razorpay_order_id,

        prefill: {
          name: selectedAddressDetails?.recipient_name || "",
          contact: selectedAddressDetails?.phone || "",
        },

        theme: {
          color: "#f47721",
        },

        // Step 4: Verify payment on backend.
        handler: async function (razorpayResponse) {
          try {
            const verifyResponse = await API.post(
              "/payments/verify",
              {
                order_id: order.id,
                razorpay_payment_id:
                  razorpayResponse.razorpay_payment_id,
                razorpay_order_id:
                  razorpayResponse.razorpay_order_id,
                razorpay_signature:
                  razorpayResponse.razorpay_signature,
              },
              config
            );

            if (
              verifyResponse.data.payment_status === "Paid"
            ) {
              alert(
                "Payment successful! Your order is confirmed."
              );

              navigate(`/orders/${order.id}`);
            } else if (
              verifyResponse.data.payment_status === "Pending"
            ) {
              setError(
                "Payment received but confirmation is pending. Please check your order details."
              );
            } else {
              setError(
                verifyResponse.data.message ||
                "Payment was not completed."
              );
            }
          } catch (verificationError) {
            console.error(
              "Payment verification error:",
              verificationError
            );

            setError(
              "Payment verification failed. Please check your order status before trying again."
            );
          } finally {
            setProcessing(false);
          }
        },

        modal: {
          ondismiss: function () {
            setProcessing(false);
            setError(
              "Payment window closed. Your order is still pending payment."
            );
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", function (response) {
        console.error("Payment failed:", response.error);

        setProcessing(false);

        setError(
          response.error.description ||
          "Payment failed. Please try again."
        );
      });

      razorpay.open();
    } catch (error) {
      console.error("Checkout error:", error);

      setError(
        error.response?.data?.message ||
        error.message ||
        "Unable to process your order."
      );

      setProcessing(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="checkout-page">
        <div className="checkout-empty">
          <FaShoppingBag />
          <h2>Your cart is empty</h2>
          <p>Add some food before proceeding to checkout.</p>

          <button onClick={() => navigate("/")}>
            Browse Food
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <div className="checkout-container">
        <h1>Checkout</h1>

        <p className="checkout-subtitle">
          Almost there! Confirm your delivery details.
        </p>

        {loading ? (
          <p>Loading your addresses...</p>
        ) : (
          <div className="checkout-layout">
            <div className="checkout-address-section">
              <div className="checkout-section-heading">
                <FaMapMarkerAlt />
                <h2>Delivery Address</h2>
              </div>

              {addresses.length === 0 ? (
                <div className="no-addresses">
                  <p>
                    You haven't added a delivery address yet.
                  </p>

                  <button onClick={() => navigate("/addresses")}>
                    Add Delivery Address
                  </button>
                </div>
              ) : (
                <div className="checkout-address-list">
                  {addresses.map((address) => (
                    <label
                      className={`checkout-address-card ${
                        selectedAddress === String(address.id)
                          ? "selected"
                          : ""
                      }`}
                      key={address.id}
                    >
                      <input
                        type="radio"
                        name="deliveryAddress"
                        value={address.id}
                        checked={
                          selectedAddress === String(address.id)
                        }
                        onChange={(e) =>
                          setSelectedAddress(e.target.value)
                        }
                      />

                      <div>
                        <h3>{address.recipient_name}</h3>
                        <p>{address.phone}</p>

                        <p>
                          {address.address_line1}
                          {address.address_line2
                            ? `, ${address.address_line2}`
                            : ""}
                        </p>

                        <p>
                          {address.city}, {address.state} -{" "}
                          {address.postal_code}
                        </p>

                        <p>{address.country}</p>

                        {address.is_default && (
                          <span className="default-address-label">
                            Default Address
                          </span>
                        )}
                      </div>
                    </label>
                  ))}

                  <button
                    className="add-address-link"
                    onClick={() => navigate("/addresses")}
                  >
                    + Add or Manage Addresses
                  </button>
                </div>
              )}
            </div>

            <div className="checkout-summary">
              <h2>Order Summary</h2>

              {cartItems.map((item) => (
                <div className="checkout-item" key={item.id}>
                  <div>
                    <h4>{item.name}</h4>
                    <p>Quantity: {item.quantity}</p>
                  </div>

                  <strong>
                    ₹
                    {(
                      Number(item.price) * item.quantity
                    ).toFixed(2)}
                  </strong>
                </div>
              ))}

              <div className="checkout-summary-row">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>

              <div className="checkout-summary-row">
                <span>Delivery Fee</span>

                <span>
                  {settingsLoading
                    ? "Loading..."
                    : `₹${deliveryFee.toFixed(2)}`}
                </span>
              </div>

              <div className="checkout-total">
                <span>Total</span>
                <strong>
                  ₹{finalTotal.toFixed(2)}
                </strong>
              </div>

              {settingsLoading && (
                <p>Loading restaurant settings...</p>
              )}

              {settingsError && (
                <p className="checkout-error">
                  {settingsError}
                </p>
              )}

              {!settingsLoading && restaurantSettings && (
                <>
                  <p className="checkout-minimum-note">
                    Minimum order amount: ₹
                    {minimumOrderAmount.toFixed(2)}
                  </p>

                  {!isRestaurantOpen && (
                    <p className="checkout-error">
                      Sorry! The restaurant is currently closed.
                    </p>
                  )}

                  {isBelowMinimum && (
                    <p className="checkout-error">
                      Add ₹
                      {(minimumOrderAmount - subtotal).toFixed(2)}
                      {" "}more to place your order.
                    </p>
                  )}
                </>
              )}

              {error && (
                <p className="checkout-error">{error}</p>
              )}

              <button
                className="checkout-pay-btn"
                onClick={handlePlaceOrder}
                disabled={
                  processing ||
                  loading ||
                  settingsLoading ||
                  !restaurantSettings ||
                  addresses.length === 0 ||
                  !selectedAddress ||
                  !isRestaurantOpen ||
                  isBelowMinimum
                }
              >
                {processing
                  ? "Processing..."
                  : "Place Order & Pay"}
              </button>

              <p className="checkout-payment-note">
                Secure payment powered by Razorpay.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Checkout;
