export default {
  routes: [
    {
      method: 'POST',
      path: '/auth/local/custom-register',
      handler: 'auth.customRegister',
      config: {
        auth: false,
      },
    },
  ],
};
