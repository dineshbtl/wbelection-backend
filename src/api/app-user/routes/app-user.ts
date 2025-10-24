/**
 * app-user router
 */

export default {
  routes: [
    {
      method: "GET",
      path: "/app-user/me",
      handler: "app-user.me",
      config: {
        auth: false, // set true if you want to secure with JWT
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/app-users",
      handler: "app-user.find", // keeps default GET all
      config: {
        auth: false,
      },
    },
    {
      method: "GET",
      path: "/app-users/:id",
      handler: "app-user.findOne", // keeps default GET by ID
      config: {
        auth: false,
      },
    },
    // 🆕 Custom Route for Certificate Upload
    {
      method: "POST",
      path: "/app-user/upload-certificate",
      handler: "app-user.uploadCertificate",
      config: {
        auth: false, // ✅ Set to true if you want JWT protection
        description: "Upload police verification certificate for app-user",
        policies: [],
      },
     },
     {
      method: "PUT",
      path: "/app-users/updateAadharVerified",
      handler: "app-user.updateAadharVerified",
      config: {
        auth: false, // or true if only logged-in users should update
      },
     },
  ],
};

