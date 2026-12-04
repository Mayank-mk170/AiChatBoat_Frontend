
import api from "./api";

const authService = {

  // Register new user
  register: async (userData) => {
    const response = await api.post(
      "/api/auth/register",
      userData
    );

    return response.data;
  },

  // Login existing user
  login: async (credentials) => {
    const response = await api.post(
      "/api/auth/login",
      credentials
    );

    return response.data;
  },

  // Save authentication details
  saveAuth: (authData) => {
    if (!authData?.token || !authData?.email) {
      throw new Error("Invalid authentication response from server");
    }

    localStorage.setItem("token", authData.token);
    localStorage.setItem("email", authData.email);
  },

  // Logout
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
  },

  // Check authentication
  isAuthenticated: () => {
    return Boolean(localStorage.getItem("token"));
  }

};

export default authService;
