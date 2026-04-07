export default {
  routes: [
    {
      method: "GET",
      path: "/dashboard/superadmin",
      handler: "dashboard.superadmin",
      config: {
        auth: false,
      },
    },
    {
      method: "GET",
      path: "/dashboard/district/:districtId",
      handler: "dashboard.district",
      config: {
        auth: false,
      },
    },
    {
      method: "GET",
      path: "/dashboard/assembly/:assemblyId",
      handler: "dashboard.assembly",
      config: {
        auth: false,
      },
    },
    {
      method: "GET",
      path: "/dashboard/block/:blockId",
      handler: "dashboard.block",
      config: {
        auth: false,
      },
    },
    {
      method: "GET",
      path: "/dashboard/districts",
      handler: "dashboard.districts",
    },
    {
      method: "GET",
      path: "/dashboard/assemblies",
      handler: "dashboard.assemblies",
    },
    {
      method: "GET",
      path: "/dashboard/survey-insights",
      handler: "dashboard.surveyInsights",
    },
  ],
};
