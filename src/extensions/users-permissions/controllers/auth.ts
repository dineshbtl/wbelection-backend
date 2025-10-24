import { factories } from '@strapi/strapi';

export default factories.createCoreController('plugin::users-permissions.user', ({ strapi }) => ({
  async customRegister(ctx) {
    try {
      const { username, email, password, ...rest } = ctx.request.body;

      if (!username || !email || !password) {
        return ctx.badRequest('username, email, and password are required');
      }

      const newUser = await strapi.db.query('plugin::users-permissions.user').create({
        data: {
          username,
          email,
          password,
          ...rest,
          confirmed: true,
        },
      });

      ctx.body = {
        message: 'User created successfully',
        data: newUser,
      };
    } catch (error) {
      strapi.log.error('Error creating user:', error);
      ctx.internalServerError('Error creating user');
    }
  },
}));
