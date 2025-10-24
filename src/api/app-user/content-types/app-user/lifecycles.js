import bcrypt from "bcryptjs";

export default {
  async beforeCreate(event) {
    const { data } = event.params;
    if (data.password) {
      console.log("🔐 Hashing password (beforeCreate)...");
      data.password = await bcrypt.hash(data.password, 10);
    }
  },

  async beforeUpdate(event) {
    const { data } = event.params;
    if (data.password) {
      console.log("🔐 Hashing password (beforeUpdate)...");
      data.password = await bcrypt.hash(data.password, 10);
    }
  },
};
