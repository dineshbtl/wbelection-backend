import NodeCache from "node-cache";
const cache = new NodeCache({ stdTTL: 300 }); // 5 minutes cache

export default {
  // 🧠 1️⃣ Superadmin Dashboard

  async superadmin(ctx) {
    try {
      console.log("🟢 Hit /dashboard/superadmin endpoint");

      // ✅ STEP 1: Check cache first
      // const cached = cache.get("superadmin-dashboard");
      // if (cached) {
      //   console.log("⚡ Returning cached dashboard data");
      //   ctx.body = { data: cached };
      //   return;
      // }

      // ✅ STEP 2: Run DB queries only if no cache
      const [districts, assemblies, locations, surveys, boqs] =
        await Promise.all([
          strapi.db
            .query("api::district.district")
            .findMany({
              where: { publishedAt: { $notNull: true } },
              select: ["id"],
            })
            .then((r) => new Set(r.map((x) => x.id)).size),

          strapi.db
            .query("api::assembly.assembly")
            .findMany({
              where: { publishedAt: { $notNull: true } },
              select: ["id"],
            })
            .then((r) => new Set(r.map((x) => x.id)).size),

          strapi.db
            .query("api::location.location")
            .findMany({
              where: { publishedAt: { $notNull: true } },
              select: ["id"],
            })
            .then((r) => new Set(r.map((x) => x.id)).size),

          strapi.db
            .query("api::survey.survey")
            .findMany({
              where: { publishedAt: { $notNull: true } },
              select: ["id"],
            })
            .then((r) => new Set(r.map((x) => x.id)).size),

          strapi.db
            .query("api::boq.boq")
            .findMany({
              where: { publishedAt: { $notNull: true } },
              select: ["id"],
            })
            .then((r) => new Set(r.map((x) => x.id)).size),
        ]);

      const raisedSurveys = await strapi.db.query("api::survey.survey").count({
        where: { state: "Raised", publishedAt: { $notNull: true } },
      });

      const completedSurveys = await strapi.db
        .query("api::survey.survey")
        .count({
          where: { state: "Completed", publishedAt: { $notNull: true } },
        });

      const totalSurveys = surveys;

      // ✅ STEP 3: Fetch cameras
      const cameras = await strapi.db.query("api::camera.camera").findMany({
        where: { publishedAt: { $notNull: true } },
        populate: {
          assigned_booth: {
            populate: {
              assembly: {
                populate: {
                  district: true,
                },
              },
            },
          },
        },
      });

      const installedIn =
        cameras?.filter(
          (c: any) => c.Position === "IN" && c.state === "Installed",
        ).length || 0;
      const installedOut =
        cameras?.filter(
          (c: any) => c.Position === "OUT" && c.state === "Installed",
        ).length || 0;

      // ✅ STEP 4: Prepare final response
      const result = {
        totalDistricts: districts,
        totalAssemblies: assemblies,
        totalLocations: locations,
        totalSurveys: totalSurveys,
        raisedSurveys: raisedSurveys,
        completedSurveys: completedSurveys,
        totalBoqs: boqs,
        totalInCameras: locations,
        installedInCameras: installedIn,
        totalOutCameras: locations,
        installedOutCameras: installedOut,
      };

      // ✅ STEP 5: Save to cache
      cache.set("superadmin-dashboard", result);
      console.log("✅ Cached new dashboard data");

      // ✅ STEP 6: Return response
      ctx.body = { data: result };
    } catch (error: any) {
      console.error("❌ Error in superadmin dashboard:", error);
      ctx.throw(500, `Error in superadmin dashboard: ${error.message}`);
    }
  },

  // 🧠 2️⃣ District Dashboard
  async district(ctx) {
    try {
      console.log("🟢 Hit /dashboard/district endpoint");

      const { districtId } = ctx.params;

      // ✅ Verify ID exists
      if (!districtId) {
        ctx.throw(400, "Missing districtId parameter");
      }

      // ✅ Count assemblies under district
      const assemblies = await strapi.db.query("api::assembly.assembly").count({
        where: {
          district: { documentId: districtId },
          publishedAt: { $notNull: true },
        },
      });

      // ✅ Count locations
      const locations = await strapi.db.query("api::location.location").count({
        where: {
          assembly: { district: { documentId: districtId } },
          publishedAt: { $notNull: true },
        },
      });

      // ✅ Count Raised surveys (from survey collection)
      const raisedSurveys = await strapi.db.query("api::survey.survey").count({
        where: {
          booth: { assembly: { district: { documentId: districtId } } },
          state: "Raised",
          publishedAt: { $notNull: true },
        },
      });

      // ✅ Count Completed surveys (from survey collection)
      const completedSurveys = await strapi.db
        .query("api::survey.survey")
        .count({
          where: {
            booth: { assembly: { district: { documentId: districtId } } },
            state: "Completed",
            publishedAt: { $notNull: true },
          },
        });

      // ✅ Count Total surveys (from survey collection)
      const totalSurveys = await strapi.db.query("api::survey.survey").count({
        where: {
          booth: { assembly: { district: { documentId: districtId } } },
          publishedAt: { $notNull: true },
        },
      });

      // ✅ Count raised boqs
      const boqs = await strapi.db.query("api::boq.boq").count({
        where: {
          location: { assembly: { district: { documentId: districtId } } },
          publishedAt: { $notNull: true },
        },
      });

      // ✅ Cameras installed
      const cameras = await strapi.db.query("api::camera.camera").findMany({
        where: {
          assigned_booth: {
            assembly: { district: { documentId: districtId } },
          },
          publishedAt: { $notNull: true },
        },
      });

      const installedIn = cameras.filter(
        (c: any) => c.Position === "IN" && c.state === "Installed",
      ).length;
      const installedOut = cameras.filter(
        (c: any) => c.Position === "OUT" && c.state === "Installed",
      ).length;

      ctx.body = {
        data: {
          totalAssemblies: assemblies,
          totalLocations: locations,
          raisedSurveys,
          totalSurveys,
          completedSurveys,
          totalBoqs: locations,
          raisedBoqs: boqs,
          totalInCameras: locations,
          installedInCameras: installedIn,
          totalOutCameras: locations,
          installedOutCameras: installedOut,
        },
      };
    } catch (error: any) {
      console.error("❌ Error in district dashboard:", error);
      ctx.throw(500, `Error in district dashboard: ${error.message}`);
    }
  },

  // 🧠 3️⃣ Assembly Dashboard

  // async assembly(ctx) {
  //   try {
  //     console.log("🟢 Hit /dashboard/assembly endpoint");

  //     const { assemblyId } = ctx.params;
  //     if (!assemblyId) {
  //       ctx.throw(400, "Missing assemblyId parameter");
  //     }

  //     // ✅ 1️⃣ Validate that assembly exists
  //     const assembly = await strapi.db.query("api::assembly.assembly").findOne({
  //       where: { documentId: assemblyId },
  //       populate: { district: true },
  //     });

  //     if (!assembly) {
  //       ctx.throw(404, `Assembly not found for ID: ${assemblyId}`);
  //     }

  //     // ✅ 2️⃣ Fetch counts
  //     const [blocks, locations, surveys, boqs] = await Promise.all([
  //       // Count blocks related to this assembly
  //       strapi.db.query("api::block.block").count({
  //         where: {
  //           Assembly: { documentId: assemblyId },
  //           publishedAt: { $notNull: true },
  //         },
  //       }),

  //       // Count locations in this assembly
  //       strapi.db.query("api::location.location").count({
  //         where: {
  //           assembly: { documentId: assemblyId },
  //           publishedAt: { $notNull: true },
  //         },
  //       }),

  //       // Count surveys linked to this assembly
  //       strapi.db.query("api::survey.survey").count({
  //         where: {
  //           booth: { assembly: { documentId: assemblyId } },
  //           publishedAt: { $notNull: true },
  //         },
  //       }),

  //       // Count BOQs linked to this assembly
  //       strapi.db.query("api::boq.boq").count({
  //         where: {
  //           location: { assembly: { documentId: assemblyId } },
  //           publishedAt: { $notNull: true },
  //         },
  //       }),
  //     ]);

  //     // ✅ 3️⃣ Cameras installed
  //     const cameras = await strapi.db.query("api::camera.camera").findMany({
  //       where: {
  //         assigned_booth: { assembly: { documentId: assemblyId } },
  //         publishedAt: { $notNull: true },
  //       },
  //     });

  //     const installedIn =
  //       cameras.filter((c) => c.Position === "IN" && c.state === "Installed")
  //         .length || 0;
  //     const installedOut =
  //       cameras.filter((c) => c.Position === "OUT" && c.state === "Installed")
  //         .length || 0;

  //     // ✅ 4️⃣ Build response
  //     ctx.body = {
  //       data: {
  //         totalBlocks: blocks,
  //         totalLocations: locations,
  //         totalSurveys: locations,
  //         raisedSurveys: surveys,
  //         totalBoqs: locations,
  //         raisedBoqs: boqs,
  //         totalInCameras: locations,
  //         installedInCameras: installedIn,
  //         totalOutCameras: locations,
  //         installedOutCameras: installedOut,
  //       },
  //     };
  //   } catch (error) {
  //     console.error("❌ Error in assembly dashboard:", error);
  //     ctx.throw(500, `Error in assembly dashboard: ${error.message}`);
  //   }
  // },

  async assembly(ctx) {
    try {
      console.log("🟢 Hit /dashboard/assembly endpoint");

      const { assemblyId } = ctx.params;
      if (!assemblyId) {
        ctx.throw(400, "Missing assemblyId parameter");
      }

      // ✅ Validate assembly exists
      const assembly = await strapi.db.query("api::assembly.assembly").findOne({
        where: { documentId: assemblyId },
        populate: { district: true },
      });

      if (!assembly) {
        ctx.throw(404, `Assembly not found for ID: ${assemblyId}`);
      }

      // ✅ Count blocks
      const blocks = await strapi.db.query("api::block.block").count({
        where: {
          Assembly: { documentId: assemblyId },
          publishedAt: { $notNull: true },
        },
      });

      // ✅ Count locations
      const locations = await strapi.db.query("api::location.location").count({
        where: {
          assembly: { documentId: assemblyId },
          publishedAt: { $notNull: true },
        },
      });

      // ✅ Count Raised Surveys (from survey collection)
      const raisedSurveys = await strapi.db.query("api::survey.survey").count({
        where: {
          booth: { assembly: { documentId: assemblyId } },
          state: "Raised",
          publishedAt: { $notNull: true },
        },
      });

      // ✅ Count Completed Surveys (from survey collection)
      const completedSurveys = await strapi.db
        .query("api::survey.survey")
        .count({
          where: {
            booth: { assembly: { documentId: assemblyId } },
            state: "Completed",
            publishedAt: { $notNull: true },
          },
        });

      // ✅ Total surveys (from survey collection)
      const totalSurveys = await strapi.db.query("api::survey.survey").count({
        where: {
          booth: { assembly: { documentId: assemblyId } },
          publishedAt: { $notNull: true },
        },
      });

      // ✅ Count BOQs
      const boqs = await strapi.db.query("api::boq.boq").count({
        where: {
          location: { assembly: { documentId: assemblyId } },
          publishedAt: { $notNull: true },
        },
      });

      // ✅ Cameras
      const cameras = await strapi.db.query("api::camera.camera").findMany({
        where: {
          assigned_booth: { assembly: { documentId: assemblyId } },
          publishedAt: { $notNull: true },
        },
      });

      const installedIn = cameras.filter(
        (c) => c.Position === "IN" && c.state === "Installed",
      ).length;

      const installedOut = cameras.filter(
        (c) => c.Position === "OUT" && c.state === "Installed",
      ).length;

      // ✅ Final Response
      ctx.body = {
        data: {
          totalBlocks: blocks,
          totalLocations: locations,
          totalSurveys,
          raisedSurveys,
          completedSurveys,
          totalBoqs: boqs,
          totalInCameras: locations,
          installedInCameras: installedIn,
          totalOutCameras: locations,
          installedOutCameras: installedOut,
        },
      };
    } catch (error) {
      console.error("❌ Error in assembly dashboard:", error);
      ctx.throw(500, `Error in assembly dashboard: ${error.message}`);
    }
  },
  // 🧠 4️⃣ Block Dashboard
  async block(ctx) {
    try {
      console.log("🟢 Hit /dashboard/block endpoint");

      const { blockId } = ctx.params;
      if (!blockId) {
        ctx.throw(400, "Missing blockId parameter");
      }

      // ✅ 1️⃣ Ensure block exists
      const block = await strapi.db.query("api::block.block").findOne({
        where: { documentId: blockId },
        populate: {
          Locations: true, // If your relation name differs, adjust this
        },
      });

      if (!block) {
        ctx.throw(404, `Block not found for ID: ${blockId}`);
      }

      // ✅ 2️⃣ Fetch related data counts
      const totalLocations = block.Locations ? block.Locations.length : 0;

      const [surveys, boqs] = await Promise.all([
        // Count surveys linked to booths in this block
        strapi.db.query("api::survey.survey").count({
          where: {
            booth: { block: { documentId: blockId } },
            publishedAt: { $notNull: true },
          },
        }),

        // Count BOQs linked to locations in this block
        strapi.db.query("api::boq.boq").count({
          where: {
            location: { block: { documentId: blockId } },
            publishedAt: { $notNull: true },
          },
        }),
      ]);

      // ✅ 3️⃣ Cameras in this block
      const cameras = await strapi.db.query("api::camera.camera").findMany({
        where: {
          assigned_booth: { block: { documentId: blockId } },
          publishedAt: { $notNull: true },
        },
      });

      const installedIn =
        cameras.filter((c) => c.Position === "IN" && c.state === "Installed")
          .length || 0;
      const installedOut =
        cameras.filter((c) => c.Position === "OUT" && c.state === "Installed")
          .length || 0;

      // ✅ 4️⃣ Build response
      ctx.body = {
        data: {
          totalLocations,
          totalSurveys: totalLocations,
          raisedSurveys: surveys,
          totalBoqs: totalLocations,
          raisedBoqs: boqs,
          totalInCameras: totalLocations,
          installedInCameras: installedIn,
          totalOutCameras: totalLocations,
          installedOutCameras: installedOut,
        },
      };
    } catch (error) {
      console.error("❌ Error in block dashboard:", error);
      ctx.throw(500, `Error in block dashboard: ${error.message}`);
    }
  },

  // 🧠 5️⃣ Batch District Dashboard (fixed, no double counts)
  async districts(ctx) {
    try {
      console.log(
        "📊 Hit /dashboard/districts (safe ORM version, no schema change)",
      );

      // ✅ 1. Fetch all districts (published only)
      const rawDistricts = await strapi.db
        .query("api::district.district")
        .findMany({
          where: { publishedAt: { $notNull: true } },
          populate: { assemblies: true },
        });

      // ✅ 2. Deduplicate in case populate creates duplicates
      const seen = new Set();
      const allDistricts = rawDistricts.filter((d) => {
        const id = d.documentId || d.id;
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      });

      // ✅ 3. Map district stats safely
      const results = await Promise.all(
        allDistricts.map(async (district) => {
          const districtId = district.documentId || district.id;

          // Fetch assemblies under this district
          const assemblies = await strapi.db
            .query("api::assembly.assembly")
            .findMany({
              where: {
                district: { documentId: districtId },
                publishedAt: { $notNull: true },
              },
              select: ["documentId"],
            });

          const assemblyIds = assemblies.map((a) => a.documentId);
          if (assemblyIds.length === 0) {
            return {
              id: districtId,
              name: district.district_name,
              assemblies: 0,
              totalLocations: 0,
              raisedSurveys: 0,
              raisedBoqs: 0,
              totalInCameras: 0,
              installedInCameras: 0,
              totalOutCameras: 0,
              installedOutCameras: 0,
            };
          }

          // ✅ Count related records with filtered queries
          // ✅ Count all locations in this district
          const totalLocations = await strapi.db
            .query("api::location.location")
            .count({
              where: {
                assembly: { documentId: { $in: assemblyIds } },
                publishedAt: { $notNull: true },
              },
            });

          // ✅ Count raised surveys
          const raisedSurveys = await strapi.db
            .query("api::location.location")
            .count({
              where: {
                assembly: { documentId: { $in: assemblyIds } },
                survey: { state: "Raised" },
                publishedAt: { $notNull: true },
              },
            });

          // ✅ Count completed surveys
          const completedSurveys = await strapi.db
            .query("api::location.location")
            .count({
              where: {
                assembly: { documentId: { $in: assemblyIds } },
                survey: { state: "Completed" },
                publishedAt: { $notNull: true },
              },
            });

          // ✅ Count total surveys (clean way)
          const totalSurveys = await strapi.db
            .query("api::location.location")
            .count({
              where: {
                assembly: { documentId: { $in: assemblyIds } },
                Survey_Status: { $notNull: true },
                publishedAt: { $notNull: true },
              },
            });

          // ✅ Count BOQs
          const raisedBoqs = await strapi.db.query("api::boq.boq").count({
            where: {
              location: { assembly: { documentId: { $in: assemblyIds } } },
              publishedAt: { $notNull: true },
            },
          });

          // ✅ Cameras
          const cameras = await strapi.db.query("api::camera.camera").findMany({
            where: {
              assigned_booth: {
                assembly: { documentId: { $in: assemblyIds } },
              },
              publishedAt: { $notNull: true },
            },
          });

          const installedIn = cameras.filter(
            (c) => c.Position === "IN" && c.state === "Installed",
          ).length;
          const installedOut = cameras.filter(
            (c) => c.Position === "OUT" && c.state === "Installed",
          ).length;

          return {
            id: districtId,
            name: district.district_name,
            assemblies: assemblyIds.length,
            totalLocations,
            totalSurveys,
            raisedSurveys,
            completedSurveys,
            raisedBoqs,
            totalInCameras: totalLocations,
            installedInCameras: installedIn,
            totalOutCameras: totalLocations,
            installedOutCameras: installedOut,
          };
        }),
      );

      // ✅ Deduplicate results again just in case (safety net)
      const uniqueResults = Array.from(
        new Map(results.map((r) => [r.id, r])).values(),
      );

      ctx.body = { data: uniqueResults };
    } catch (error) {
      console.error("❌ Error in /dashboard/districts:", error);
      ctx.throw(500, `Error in /dashboard/districts: ${error.message}`);
    }
  },

  // 🧠 6️⃣ Batch Assembly Dashboard
  // 🧠 Assemblies Dashboard (Batch)
  async assemblies(ctx) {
    try {
      console.log("📊 Hit /dashboard/assemblies (deduped + correct counts)");

      // ✅ 1️⃣ Fetch all assemblies with district populated
      const allAssemblies = await strapi.db
        .query("api::assembly.assembly")
        .findMany({
          where: { publishedAt: { $notNull: true } },
          populate: { district: true },
          select: ["documentId", "Assembly_Name", "Assembly_No"],
        });

      // ✅ 2️⃣ Deduplicate assembly IDs
      const seen = new Set();
      const assemblies = allAssemblies.filter((asm) => {
        const id = asm.documentId || asm.id;
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      });

      // ✅ 3️⃣ Loop through assemblies and calculate stats
      const results = await Promise.all(
        assemblies.map(async (asm) => {
          const asmId = asm.documentId || asm.id;

          // 🔹 Count locations under this assembly
          const totalLocations = await strapi.db
            .query("api::location.location")
            .count({
              where: {
                assembly: { documentId: asmId },
                publishedAt: { $notNull: true },
              },
            });

          // 🔹 Count Raised surveys
          const raisedSurveys = await strapi.db
            .query("api::location.location")
            .count({
              where: {
                assembly: { documentId: asmId },
                survey: { state: "Raised" },
                publishedAt: { $notNull: true },
              },
            });

          // 🔹 Count Completed surveys
          const completedSurveys = await strapi.db
            .query("api::location.location")
            .count({
              where: {
                assembly: { documentId: asmId },
                Survey_Status: "Completed",
                publishedAt: { $notNull: true },
              },
            });

          // 🔹 Count Total surveys
          const totalSurveys = await strapi.db
            .query("api::location.location")
            .count({
              where: {
                assembly: { documentId: asmId },
                Survey_Status: { $notNull: true },
                publishedAt: { $notNull: true },
              },
            });

          // 🔹 Count BOQs
          const raisedBoqs = await strapi.db.query("api::boq.boq").count({
            where: {
              location: { assembly: { documentId: asmId } },
              publishedAt: { $notNull: true },
            },
          });

          // 🔹 Count cameras
          const cameras = await strapi.db.query("api::camera.camera").findMany({
            where: {
              assigned_booth: { assembly: { documentId: asmId } },
              publishedAt: { $notNull: true },
            },
          });

          const installedIn =
            cameras.filter(
              (c) => c.Position === "IN" && c.state === "Installed",
            ).length || 0;
          const installedOut =
            cameras.filter(
              (c) => c.Position === "OUT" && c.state === "Installed",
            ).length || 0;

          return {
            id: asmId,
            assemblyName: asm.Assembly_Name,
            assemblyNo: asm.Assembly_No,
            district: asm.district?.district_name || "N/A",
            totalLocations,
            totalSurveys,
            raisedSurveys,
            completedSurveys,
            raisedBoqs,
            totalInCameras: totalLocations,
            installedInCameras: installedIn,
            totalOutCameras: totalLocations,
            installedOutCameras: installedOut,
          };
        }),
      );

      // ✅ 4️⃣ Remove duplicates again (if any remain)
      const uniqueResults = Array.from(
        new Map(results.map((r) => [r.id, r])).values(),
      );

      ctx.body = { data: uniqueResults };
    } catch (err) {
      console.error("❌ Error in /dashboard/assemblies:", err);
      ctx.throw(500, `Error in /dashboard/assemblies: ${err.message}`);
    }
  },

  // 🧠 7️⃣ Survey Insights Dashboard
  async surveyInsights(ctx) {
    try {
      console.log("🟢 Hit /dashboard/survey-insights endpoint");

      const surveys = await strapi.db.query("api::survey.survey").findMany({
        where: { publishedAt: { $notNull: true } },
        populate: {
          sim_speeds: true,
          booth: true,
        },
      });

      let total = 0;
      let raised = 0;
      let completed = 0;
      let powerAvailable = 0;
      let powerNotAvailable = 0;
      let networkAvailable = 0;
      let networkNotAvailable = 0;

      let betterJio = 0;
      let betterAirtel = 0;
      let tied = 0;
      let bothZero = 0;
      let noSpeedData = 0;
      const bothZeroList: any[] = [];
      const noSpeedDataList: any[] = [];

      let siteGood = 0;
      let siteAverage = 0;
      let sitePoor = 0;

      surveys.forEach((survey) => {
        total++;

        if (survey.state === "Raised") raised++;
        if (survey.state === "Completed") completed++;

        if (survey.Power_Available === true) powerAvailable++;
        if (survey.Power_Available === false) powerNotAvailable++;

        if (survey.Network_Available === true) networkAvailable++;
        if (survey.Network_Available === false) networkNotAvailable++;

        if (survey.site_condition === "Good") siteGood++;
        if (survey.site_condition === "Average") siteAverage++;
        if (survey.site_condition === "Poor") sitePoor++;

        let maxJioSpeed = -1;
        let maxAirtelSpeed = -1;
        let maxOverallSpeed = -1;
        let hasSimData = false;

        if (survey.sim_speeds && Array.isArray(survey.sim_speeds)) {
          survey.sim_speeds.forEach((sim) => {
            if (!sim || (sim.provider === null && sim.upload_speed === null))
              return;
            hasSimData = true;
            const provider = (sim.provider || "").toLowerCase();
            const speed = parseFloat(sim.upload_speed) || 0;

            if (speed > maxOverallSpeed) {
              maxOverallSpeed = speed;
            }

            if (provider.includes("jio")) {
              if (speed > maxJioSpeed) maxJioSpeed = speed;
            } else if (provider.includes("airtel")) {
              if (speed > maxAirtelSpeed) maxAirtelSpeed = speed;
            }
          });
        }

        // Compare which one is better
        if (!hasSimData) {
          noSpeedData++;
          noSpeedDataList.push({
            simprovider:
              survey.sim_speeds?.map((sim) => sim?.provider).filter(Boolean) ||
              [],
            id: survey.id,
            documentId: survey.documentId,
            locationName: survey.locationName,
            boothName: survey.booth?.PS_Name || null,
          });
        } else if (maxOverallSpeed <= 0) {
          bothZero++;
          bothZeroList.push({
            simprovider:
              survey.sim_speeds?.map((sim) => sim?.provider).filter(Boolean) ||
              [],
            id: survey.id,
            documentId: survey.documentId,
            locationName: survey.locationName,
            boothName: survey.booth?.PS_Name || null,
          });
        } else if (maxJioSpeed > maxAirtelSpeed) {
          betterJio++;
        } else if (maxAirtelSpeed > maxJioSpeed) {
          betterAirtel++;
        } else if (maxJioSpeed > 0 && maxJioSpeed === maxAirtelSpeed) {
          tied++;
        } else {
          // Speed is > 0 but it's neither Jio nor Airtel (e.g. 'sim1' with 5Mbps or 'BSNL')
          // So it still lacks Jio/Airtel data for comparison
          noSpeedData++;
          noSpeedDataList.push({
            simprovider:
              survey.sim_speeds?.map((sim) => sim?.provider).filter(Boolean) ||
              [],
            id: survey.id,
            documentId: survey.documentId,
            locationName: survey.locationName,
            boothName: survey.booth?.PS_Name || null,
          });
        }
      });

      ctx.body = {
        data: {
          total,
          raised,
          completed,
          power: {
            available: powerAvailable,
            notAvailable: powerNotAvailable,
          },
          network: {
            available: networkAvailable,
            notAvailable: networkNotAvailable,
          },
          signal: {
            betterJio,
            betterAirtel,
            tied,
            bothZeroCount: bothZero,
            noSpeedData,
            noSpeedDataList,
            bothZeroList,
          },
          siteCondition: {
            good: siteGood,
            average: siteAverage,
            poor: sitePoor,
          },
        },
      };
    } catch (err) {
      console.error("❌ Error in /dashboard/survey-insights:", err);
      ctx.throw(500, `Error in /dashboard/survey-insights: ${err.message}`);
    }
  },
};
