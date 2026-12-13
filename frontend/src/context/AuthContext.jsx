
import {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";

import API from "../api";

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(
    localStorage.getItem("quickbite_token")
  );
  const [loading, setLoading] = useState(true);

  // Restore logged-in customer
  useEffect(() => {
    const fetchProfile = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await API.get("/auth/profile", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setUser(response.data.user);
      } catch (error) {
        console.error("Profile Error:", error);

        localStorage.removeItem("quickbite_token");
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [token]);

  // Customer registration
  const register = async (name, email, password) => {
    const response = await API.post("/auth/register", {
      name,
      email,
      password,
    });

    return response.data;
  };

  // Customer login
  const login = async (email, password) => {
    const response = await API.post("/auth/login", {
      email,
      password,
    });

    const newToken = response.data.token;

    localStorage.setItem("quickbite_token", newToken);

    setToken(newToken);
    setUser(response.data.user);

    return response.data;
  };

  // Customer logout
  const logout = () => {
    localStorage.removeItem("quickbite_token");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        register,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
