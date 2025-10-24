import customAuth from './custom-auth';
import customUser from './custom-user';

export default {
  routes: [
    ...customAuth.routes,
    ...customUser.routes,
  ],
};
