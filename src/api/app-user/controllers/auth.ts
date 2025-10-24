import { factories } from "@strapi/strapi";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export default factories.createCoreController("api::app-user.app-user", ({ strapi }) => ({
   async register(ctx) {
  try {
    const { username, email, password, createdby, ...rest } = ctx.request.body;
    const { files } = ctx.request;

    if (!username || !email || !password) {
      return ctx.badRequest("Missing required fields");
    }

    let creator = null;

    if (createdby) {
      // 🔍 Try finding the creator in the main Users collection
      let foundUser =
        await strapi.db.query("plugin::users-permissions.user").findOne({
          where: { documentId: createdby },
        });

      // 🔍 If not found, try in the App-User collection
      if (!foundUser) {
        foundUser = await strapi.db.query("api::app-user.app-user").findOne({
          where: { documentId: createdby },
        });
      }

      if (foundUser) {
        creator = {
          id: foundUser.id,
          type: foundUser.collectionName === "app_users" ? "app" : "main",
        };
      }
    }

    // 🧩 Prepare data for new user creation
    const data = {
      username,
      email,
      password,
      ...rest,
    };

    // 🔗 Set creator relation dynamically
    if (creator) {
      if (creator.type === "main") {
        data.createdby = creator.id; // relation to main user
      } else {
        data.createdby_appuser = creator.id; // relation to app-user
      }
    }

    // 🧠 Create the new App User
    const newUser = await strapi.entityService.create("api::app-user.app-user", {
      data,
    });

    // 📸 If photo uploaded, link it
    if (files && files.Photo) {
      await strapi.plugins.upload.services.upload.uploadToEntity({
        id: newUser.id,
        data: { field: "Photo", ref: "api::app-user.app-user" },
        files: files.Photo,
      });
    }

    // 🧾 Return populated data
    const populatedUser = await strapi.entityService.findOne(
      "api::app-user.app-user",
      newUser.id,
      { populate: ["createdby", "createdby_appuser", "Photo"] }
    );

    ctx.body = {
      message: "User registered successfully",
      data: populatedUser,
    };
  } catch (err) {
    console.error("🔥 Register error:", err);
    ctx.status = 500;
    ctx.body = { error: true, message: err.message };
  }
},



  async login(ctx) {
  try {
    const { email, password } = ctx.request.body;

    if (!email || !password) {
      return ctx.badRequest("Email and password are required");
    }

    const user = await strapi.db.query("api::app-user.app-user").findOne({
      where: { email: email.toLowerCase() },
    });

    if (!user) return ctx.unauthorized("User not found");
    console.log("🟡 Login attempt password:", password);
console.log("🟢 Stored hash from DB:", user.password);

    const passwordMatch = await bcrypt.compare(password, user.password);
    console.log("🔍 Password match result:", passwordMatch);

    if (!passwordMatch) return ctx.unauthorized("Invalid credentials");

    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET || "default_secret",
      { expiresIn: "7d" }
    );

    delete user.password;

    ctx.send({
      message: "Login successful",
      jwt: token,
      user,
    });
  } catch (err) {
    console.error("🔥 Login error:", err);
    ctx.internalServerError("Login failed");
  }
}

,
}));

