export default {
  routes: [
    {
      method: "POST",
      path: "/bulk-upload/locations",
      handler: "bulk-upload.locations",
      config: {
        auth: {}, // ✅ must be an object
      },
    },
  ],
};

