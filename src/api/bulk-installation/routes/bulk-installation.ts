export default {
  routes: [
    {
      method: "POST",
      path: "/locations/bulk-install",
      handler: "bulk-installation.bulkInstall",
      config: {
        auth: {},
      },
    },
  ],
};
