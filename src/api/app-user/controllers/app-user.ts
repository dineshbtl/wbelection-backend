import { factories } from "@strapi/strapi";
import jwt from "jsonwebtoken";

export default factories.createCoreController("api::app-user.app-user", ({ strapi }) => ({
  // ✅ Get logged-in app user
  async me(ctx) {
    try {
      const authHeader = ctx.request.header.authorization;
      if (!authHeader) return ctx.unauthorized("Missing Authorization header");

      const token = authHeader.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || "default_secret") as { id: number };

      const user = await strapi.db.query("api::app-user.app-user").findOne({
        where: { id: decoded.id },
        populate: {
          createdby: {
            fields: ["id", "documentId", "username", "email"], // safe fields only
          },
          Photo: true,
          assemblies: true,
	  verified_certificate: true,
        },
      });

      if (!user) return ctx.notFound("User not found");

      if ((user as any).password) delete (user as any).password;

      ctx.body = { user };
    } catch (err: any) {
      console.error("🔥 Error in /app-user/me:", err.message);
      ctx.internalServerError("Failed to fetch current user");
    }
  },

	 async find(ctx) {
  console.log("🔥 Custom find() triggered — returning both createdby and createdby_appuser");

  try {
    // Fetch all app-users and always populate both creator types
    const entities = await strapi.entityService.findMany("api::app-user.app-user", {
      populate: {
        createdby: {
          fields: ["id", "documentId", "username", "email"],
        },
        createdby_appuser: {
          fields: ["id", "documentId", "Full_Name", "email"],
        },
        Photo: true,
        assemblies: true,
        verified_certificate: true,
      },
      sort: { createdAt: "desc" },
    });

    // Optionally, you can clean up the response a little:
    const sanitized = entities.map((user) => ({
      id: user.id,
      documentId: user.documentId,
      Full_Name: user.Full_Name,
      email: user.email,
      Phone_Number: user.Phone_Number,
      Assembly: user.Assembly,
      District: user.District,
      Father_Name:user.Father_Name,
      Mother_Name:user.Mother_Name,
      Village:user.Village,
      Aadhar:user.Aadhar,
      verified_certificate:user.verified_certificate,
      address:user.address,
      aadhar_verified:user.aadhar_verified,
      State: user.State,
      Photo: user.Photo,
      assemblies: user.assemblies,
      createdby: user.createdby || null, // 👈 show null if not linked
      createdby_appuser: user.createdby_appuser || null, // 👈 show null if not linked
    }));

    ctx.body = { data: sanitized };
  } catch (err) {
    console.error("🔥 Error in /app-users/find:", err);
    ctx.internalServerError("Failed to fetch app users");
  }
},

async uploadCertificate(ctx) {
  try {
    const { documentId } = ctx.request.body;
    const { files } = ctx.request;

    if (!documentId) return ctx.badRequest("Missing documentId");
    if (!files || !files.verified_certificate)
      return ctx.badRequest("No certificate file uploaded");

    // 1️⃣ Find the user by documentId
    const user = await strapi.db.query("api::app-user.app-user").findOne({
      where: { documentId },
      populate: ["verified_certificate"],
    });

    if (!user) return ctx.notFound("User not found");

    // 2️⃣ Upload the file(s)
    const uploadedFilesRaw = await strapi.plugins.upload.services.upload.upload({
      data: {
        ref: "api::app-user.app-user",
        refId: user.id,
        field: "verified_certificate",
      },
      files: files.verified_certificate,
    });

    // Normalize result to always be an array
    const uploadedFiles = Array.isArray(uploadedFilesRaw)
      ? uploadedFilesRaw
      : [uploadedFilesRaw];

    // 3️⃣ Manually ensure file relation exists
    for (const file of uploadedFiles) {
      const existingFile = await strapi.db.query("plugin::upload.file").findOne({
        where: { id: file.id },
      });

      if (
        !existingFile.ref ||
        !existingFile.refId ||
        !existingFile.field ||
        existingFile.field !== "verified_certificate"
      ) {
        // 🔧 Manually patch the file record
        await strapi.db.query("plugin::upload.file").update({
          where: { id: file.id },
          data: {
            ref: "api::app-user.app-user",
            refId: user.id,
            field: "verified_certificate",
          },
        });
      }
    }

    // 4️⃣ Update user record with all file IDs
    const updatedUser = await strapi.entityService.update(
      "api::app-user.app-user",
      user.id,
      {
        data: {
        // @ts-ignore
verified_certificate: [
  ...(user.verified_certificate || []).map((f: any) => f.id),
  ...uploadedFiles.map((f: any) => f.id),
],

        },
        populate: ["verified_certificate"],
      }
    );

    ctx.body = {
      message: "Certificate uploaded successfully , working good",
      data: updatedUser,
    };
  } catch (err: any) {
    console.error("🔥 Error in uploadCertificate:", err);
    ctx.internalServerError("Failed to upload certificate");
  }
},


async updateAadharVerified(ctx) {
  try {
    const { documentId, verified } = ctx.request.body;

    // 🔸 Validate input
    if (!documentId)
      return ctx.badRequest("Missing documentId");
    if (typeof verified !== "boolean")
      return ctx.badRequest("Invalid verification status");

    // 🔹 Find the user by documentId
    const user = await strapi.db.query("api::app-user.app-user").findOne({
      where: { documentId },
    });

    if (!user) return ctx.notFound("User not found");

    // 🔹 Update aadhar_verified field
    const updatedUser = await strapi.db.query("api::app-user.app-user").update({
      where: { id: user.id },
      data: { aadhar_verified: verified },
    });

    ctx.body = {
      message: `Aadhaar verification ${verified ? "confirmed ✅" : "revoked ❌"}`,
      data: updatedUser,
    };
  } catch (err) {
    console.error("🔥 Error in /updateAadharVerified:", err);
    ctx.internalServerError("Failed to update Aadhaar verification status");
  }
},
 

}));
