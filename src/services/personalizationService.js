import api from "./api";

const personalizationService = {

  // Get saved personalization settings
  getPreferences: async () => {
    const response = await api.get("/api/personalization");
    return response.data;
  },

  // Update personalization settings
  updatePreferences: async (preferences) => {
    const response = await api.put(
      "/api/personalization",
      preferences
    );

    return response.data;
  }

};

export default personalizationService;