export default {
  routes: [
    {
      method: 'PUT',
      path: '/users/update/:id',
      handler: 'user.updateUserDetails',
      config: {
        auth: false, // change to true if you want JWT protection
      },
    },
  ],
};
