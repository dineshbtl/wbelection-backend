export default {
  routes: [
    {
      method: 'POST',
      path: '/app-user/register',
      handler: 'auth.register',
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/app-user/login',
      handler: 'auth.login',
      config: { auth: false },
    },
  ],
};
