export default {
  async bulkInstall(ctx) {
    const { data } = ctx.request.body;
    if (!Array.isArray(data)) {
      return ctx.badRequest('Data must be an array of installation records.');
    }
    try {
      const result = await strapi.service('api::bulk-installation.bulk-installation').bulkProcessInstallations(data);
      return { success: true, processed: result.count, errors: result.errors };
    } catch (err) {
      ctx.throw(500, err);
    }
  },
};
