// export default {
//   async locations(ctx) {
//     const rows = ctx.request.body.rows;

//     // 1️⃣ Fetch existing data ONCE
//     const districts = await strapi.entityService.findMany(
//       "api::district.district",
//       { fields: ["id", "district_name"] }
//     );

//     const assemblies = await strapi.entityService.findMany(
//       "api::assembly.assembly",
//       { fields: ["id", "Assembly_No"] }
//     );

//     const locations = await strapi.entityService.findMany(
//       "api::location.location",
//       { fields: ["id", "PS_No"], populate: ["assembly"] }
//     );

//     // 2️⃣ Build lookup maps (FAST)
//     const districtMap = new Map(
//       districts.map(d => [d.district_name.toLowerCase(), d.id])
//     );

//     const assemblyMap = new Map(
//       assemblies.map(a => [a.Assembly_No, a.id])
//     );

//     const locationSet = new Set(
//       locations.map(l => `${l.assembly?.id}_${l.PS_No}`)
//     );

//     // 3️⃣ Process rows
//     for (const r of rows) {
//       const districtName = r["DISTRICT_NAME"]?.trim();
//       const stateName = r["STATE_NAME"]?.trim();
//       const assemblyNo = r["LAC No."]?.toString();
//       const psNo = r["PS No."]?.toString();

//       if (!districtName || !assemblyNo || !psNo) continue;

//       // District
//       let districtId = districtMap.get(districtName.toLowerCase());
//       if (!districtId) {
//         const d = await strapi.entityService.create(
//           "api::district.district",
//           { data: { district_name: districtName,
// 		    state: stateName
// 		 } }
//         );
//         districtId = d.id;
//         districtMap.set(districtName.toLowerCase(), districtId);
//       }

//       // Assembly
//       let assemblyId = assemblyMap.get(assemblyNo);
//       if (!assemblyId) {
//         const a = await strapi.entityService.create(
//           "api::assembly.assembly",
//           {
//             data: {
//               Assembly_No: assemblyNo,
//               Assembly_Name: r["ASMBLY_NAME"],
//               district: districtId,
//             },
//           }
//         );
//         assemblyId = a.id;
//         assemblyMap.set(assemblyNo, assemblyId);
//       }

//       // Location
//       const locKey = `${assemblyId}_${psNo}`;
//       if (locationSet.has(locKey)) continue;

//       await strapi.entityService.create(
//         "api::location.location",
//         {
//           data: {
//             PS_No: psNo,
//             PS_Name: r["PS Name"],
//             PS_Location: r["PS Location"],
//             assembly: assemblyId,
//             Latitude: r["Latitude"],
//             Longitude: r["Longitude"],
//           },
//         }
//       );

//       locationSet.add(locKey);
//     }

//     ctx.send({ status: "ok" });
//   },
// };

export default {
  async locations(ctx) {
    const rows = ctx.request.body.rows;
    if (!Array.isArray(rows) || rows.length === 0) {
      return ctx.badRequest("Invalid or empty rows");
    }

    // Fetch districts with documentId
    const districtsResult = (await strapi.entityService.findMany(
      "api::district.district",
      {
        fields: ["documentId", "district_name"],
        pagination: { pageSize: -1 },
      },
    )) as any[];

    // Fetch assemblies with documentId and district relation
    const assembliesResult = (await strapi.entityService.findMany(
      "api::assembly.assembly",
      {
        fields: ["documentId", "Assembly_No"],
        populate: { district: { fields: ["documentId"] } },
        pagination: { pageSize: -1 },
      },
    )) as any[];

    // Fetch locations with documentId and assembly relation
    const locationsResult = (await strapi.entityService.findMany(
      "api::location.location",
      {
        fields: ["documentId", "PS_No"],
        populate: { assembly: { fields: ["documentId"] } },
        pagination: { pageSize: -1 },
      },
    )) as any[];

    // Build district map: district_name -> documentId
    const districtMap = new Map<string, string>();
    for (const d of districtsResult) {
      districtMap.set(d.district_name.toLowerCase(), d.documentId);
    }

    // Build assembly map: Assembly_No -> { documentId, districtDocumentId }
    const assemblyMap = new Map<
      string,
      { documentId: string; districtDocumentId: string }
    >();
    for (const a of assembliesResult) {
      assemblyMap.set(a.Assembly_No.toString().trim(), {
        documentId: a.documentId,
        districtDocumentId: a.district?.documentId || "",
      });
    }

    // Build location set for deduplication: assemblyDocumentId_PSNo
    const locationSet = new Set<string>();
    for (const l of locationsResult) {
      if (l.assembly?.documentId && l.PS_No) {
        // Normalize: lowercase and trim all whitespace
        const key = `${l.assembly.documentId}_${l.PS_No.toString().trim().toLowerCase()}`;
        locationSet.add(key);
      }
    }

    let createdCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    const failedRows: any[] = [];

    for (const r of rows) {
      try {
        const districtName = (r["DISTRICT_NAME"] || "").trim();
        const stateName = (r["STATE_NAME"] || "").trim();
        const assemblyNo = (r["LAC No."] || "").toString().trim();
        const psNo = (r["PS No."] || "").toString().trim();
        const psName = (r["PS Name"] || "").trim();
        const psLocation = (r["PS Location"] || "").trim();

        if (!districtName || !assemblyNo || !psNo || !psName) {
          skippedCount++;
          continue;
        }

        // Get or create district using documentId
        let districtDocumentId = districtMap.get(districtName.toLowerCase());
        if (!districtDocumentId) {
          try {
            const newDistrict = (await strapi.entityService.create(
              "api::district.district",
              {
                data: {
                  district_name: districtName,
                  state: stateName,
                },
              },
            )) as any;
            districtDocumentId = newDistrict.documentId;
            districtMap.set(districtName.toLowerCase(), districtDocumentId);
          } catch (districtErr: any) {
            console.error(
              `[Bulk Upload] Failed to create district "${districtName}":`,
              districtErr.message,
            );
            failedRows.push({
              psNo,
              psName,
              assemblyNo,
              reason: `District error: ${districtErr.message}`,
            });
            failedCount++;
            continue;
          }
        }

        // Get or create assembly using documentId
        let assemblyRef = assemblyMap.get(assemblyNo);
        if (!assemblyRef) {
          try {
            console.log(`[Bulk Upload] Creating new assembly: ${assemblyNo}`);
            const newAssembly = (await strapi.entityService.create(
              "api::assembly.assembly",
              {
                data: {
                  Assembly_No: assemblyNo,
                  Assembly_Name: (r["ASMBLY_NAME"] || "").trim(),
                  district: districtDocumentId,
                },
              },
            )) as any;

            if (!newAssembly || !newAssembly.documentId) {
              throw new Error("Assembly creation returned no documentId");
            }

            assemblyRef = {
              documentId: newAssembly.documentId,
              districtDocumentId: districtDocumentId,
            };
            assemblyMap.set(assemblyNo, assemblyRef);
            console.log(
              `[Bulk Upload] Created assembly: ${assemblyNo} with documentId ${newAssembly.documentId}`,
            );
          } catch (assemblyErr: any) {
            console.error(
              `[Bulk Upload] Failed to create assembly "${assemblyNo}":`,
              {
                message: assemblyErr.message,
                status: assemblyErr.status,
                details: assemblyErr.details,
              },
            );
            failedRows.push({
              psNo,
              psName,
              assemblyNo,
              reason: `Assembly error: ${assemblyErr.message}`,
            });
            failedCount++;
            continue;
          }
        } else {
          console.log(
            `[Bulk Upload] Assembly exists: ${assemblyNo} with documentId ${assemblyRef.documentId}`,
          );
        }

        // Verify assembly was found or created
        if (!assemblyRef || !assemblyRef.documentId) {
          console.warn(
            `[Bulk Upload] Assembly reference invalid for "${assemblyNo}"`,
          );
          failedRows.push({
            psNo,
            psName,
            assemblyNo,
            reason: "Assembly reference not found",
          });
          failedCount++;
          continue;
        }

        // Skip duplicate locations (normalize for comparison: lowercase trim)
        const locKey = `${assemblyRef.documentId}_${psNo.toLowerCase()}`;
        if (locationSet.has(locKey)) {
          console.log(
            `[Bulk Upload] Skipped duplicate location: Assembly ${assemblyNo}, PS ${psNo}`,
          );
          skippedCount++;
          continue;
        }

        // Create location using ONLY documentId for assembly relation
        try {
          const locationData = {
            PS_No: psNo,
            PS_Name: psName,
            PS_Location: psLocation || null,
            assembly: assemblyRef.documentId,
            Latitude: r["Latitude"]?.toString().trim() || null,
            Longitude: r["Longitude"]?.toString().trim() || null,
          };

          // Validate: assembly must be set
          if (!locationData.assembly) {
            throw new Error("Assembly documentId is required but missing");
          }

          await strapi.entityService.create("api::location.location", {
            data: locationData,
          });

          locationSet.add(locKey);
          createdCount++;
          console.log(
            `[Bulk Upload] Created location: Assembly ${assemblyNo}, PS ${psNo}`,
          );
        } catch (locationErr: any) {
          console.error(
            `[Bulk Upload] Failed to create location "${psNo}" in assembly "${assemblyNo}":`,
            {
              message: locationErr.message,
              status: locationErr.status,
              details: locationErr.details,
            },
          );
          failedRows.push({
            psNo,
            psName,
            assemblyNo,
            reason: `Location error: ${locationErr.message}`,
          });
          failedCount++;
        }
      } catch (rowErr: any) {
        console.error(
          "[Bulk Upload] Unexpected error processing row:",
          rowErr.message,
        );
        failedCount++;
      }
    }

    if (failedRows.length > 0) {
      console.table(failedRows);
    }

    ctx.send({
      status: "ok",
      summary: {
        processed: rows.length,
        created: createdCount,
        skipped: skippedCount,
        failed: failedCount,
        totalLocations: locationSet.size,
      },
    });
  },
};
