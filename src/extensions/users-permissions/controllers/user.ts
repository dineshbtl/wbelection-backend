import { factories } from '@strapi/strapi';
import { Context } from 'koa';

export default factories.createCoreController('plugin::users-permissions.user', ({ strapi }) => ({
  async updateUserDetails(ctx: Context) {
    try {
      const { id } = ctx.params;
      const data = ctx.request.body;

      if (!id) {
        return ctx.badRequest('User ID is required');
      }

      const updatedUser = await strapi.db
        .query('plugin::users-permissions.user')
        .update({
          where: { id: Number(id) },
          data,
        });

      if (!updatedUser) {
        return ctx.notFound('User not found');
      }

      ctx.send({
        message: 'User updated successfully',
        data: updatedUser,
      });
    } catch (error: any) {
      strapi.log.error('Error updating user:', error);
      ctx.internalServerError('Unable to update user');
    }
  },
}));
