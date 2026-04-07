export default ({ strapi }) => ({
  async bulkProcessInstallations(items) {
    // 1. Pre-fetch all Assemblies for mapping AC No
    const assemblies = await strapi.db
      .query("api::assembly.assembly")
      .findMany({
        select: ["documentId", "Assembly_No"],
      });
    const assemblyMap = assemblies.reduce((acc, a) => {
      acc[a.Assembly_No] = a.documentId;
      return acc;
    }, {});
    let count = 0;
    let errors = [];
    // 2. Wrap in a high-speed loop (or database transaction if supported)
    for (const item of items) {
      try {
        const { acNo, psNo, category, streamId, status } = item;
        const assemblyId = assemblyMap[acNo];
        if (!assemblyId) throw new Error(`Assembly ${acNo} not found`);
        // 3. Find Polling Station
        const ps = await strapi.db.query("api::location.location").findOne({
          where: { PS_No: psNo, assembly: assemblyId },
          select: ["id", "documentId"],
        });
        if (!ps) throw new Error(`PS ${psNo} not found in AC ${acNo}`);
        // 4. Create Camera
        await strapi.db.query("api::camera.camera").create({
          data: {
            Camera_ID: streamId,
            Position: category,
            state: "Installed",
            assigned_booth: ps.id,
            camera_status: status || "Active",
            publishedAt: new Date(),
          },
        });
        // 5. Check and Update Installation Status
        // Optimized: only update if needed.
        const allCams = await strapi.db.query("api::camera.camera").findMany({
          where: { assigned_booth: ps.id },
          select: ["Position"],
        });

        const hasIn = allCams.some((c) => c.Position === "IN");
        const hasOut = allCams.some((c) => c.Position === "OUT");
        let newStatus = hasIn && hasOut ? "Installed" : "Partial";
        await strapi.db.query("api::location.location").update({
          where: { id: ps.id },
          data: { Installation_Status: newStatus },
        });
        count++;
      } catch (err) {
        errors.push({ row: item, error: err.message });
      }
    }
    return { count, errors };
  },
});
