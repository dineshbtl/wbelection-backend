import { factories } from '@strapi/strapi';
import fetch from 'node-fetch';
const _fetch = (fetch as any).default || fetch;


export default factories.createCoreController('api::otp.otp', ({ strapi }) => ({
  async sendOtp(ctx) {
    try {
      const { phone, name } = ctx.request.body as { phone: string; name: string };

      if (!phone || !name) {
        return ctx.badRequest('Phone and Name are required');
      }

      // 1️⃣ Check if user already exists
      const existingUser = await strapi.db.query('plugin::users-permissions.user').findOne({
        where: { phone },
      });
      if (existingUser) {
        return ctx.send({ resp: true, msg: 'User Already Exist' });
      }

      // 2️⃣ Generate a new OTP
      const otp = Math.floor(1000 + Math.random() * 9000);
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // expires in 5 min

      // 3️⃣ Send OTP via SMS API
      const smsUrl = `https://pgapi.vispl.in/fe/api/v1/multiSend?username=btrak.trans&password=H6pxA&unicode=false&from=BTRACK&to=91${phone}&dltPrincipalEntityId=${process.env.ENTITY_ID}&dltContentId=1207161517681422152&text=Dear ${name} Your OTP is. ${otp} Regards, Brihaspathi Technologies`;

      await fetch(smsUrl);

      // 4️⃣ Store or update in Strapi DB
      const existingOtp = await strapi.db.query('api::otp.otp').findOne({ where: { phone } });

      if (existingOtp) {
        await strapi.db.query('api::otp.otp').update({
          where: { id: existingOtp.id },
          data: { otp_value: otp, expiresAt },
        });
      } else {
        await strapi.db.query('api::otp.otp').create({
          data: { phone, otp_value: otp, expiresAt },
        });
      }

      return ctx.send({ msg: 'OTP sent successfully' });
    } catch (error) {
      strapi.log.error('Error sending OTP:', error);
      return ctx.internalServerError('Failed to send OTP');
    }
  },

  async verifyOtp(ctx) {
    try {
      const { phone, otp, name, email, password } = ctx.request.body as {
        phone: string;
        otp: string;
        name: string;
        email: string;
        password: string;
      };

      if (!phone || !otp) {
        return ctx.badRequest('Phone and OTP are required');
      }

      const otpEntry = await strapi.db.query('api::otp.otp').findOne({ where: { phone } });

      if (!otpEntry) return ctx.notFound('OTP not found');

      // ⏳ Check expiry
      if (otpEntry.expiresAt && new Date(otpEntry.expiresAt) < new Date()) {
        return ctx.badRequest('OTP expired');
      }

      if (otpEntry.otp_value.toString() !== otp.toString()) {
        return ctx.badRequest('Invalid OTP');
      }

      // ✅ Register new user
      await strapi.db.query('plugin::users-permissions.user').create({
        data: {
          username: name,
          email,
          phone,
          password: password || '123456',
        },
      });

      // 🧹 Cleanup OTP entry
      await strapi.db.query('api::otp.otp').delete({ where: { id: otpEntry.id } });

      return ctx.send({ resp: true, msg: 'Registration Successful!' });
    } catch (error) {
      strapi.log.error('Error verifying OTP:', error);
      return ctx.internalServerError('Failed to verify OTP');
    }
  },
}));
