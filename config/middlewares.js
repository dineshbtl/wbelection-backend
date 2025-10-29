"use strict";

Object.defineProperty(exports, "__esModule", { value: true });

exports.default = [
  "strapi::logger",
  "strapi::errors",
  {
    name: "strapi::cors",
    config: {
      enabled: true,
      origin: ["*"],
      headers: "*",
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      credentials: true,
    },
  },
  "strapi::security",
  "strapi::poweredBy",
  "strapi::query",
{
  name: "strapi::body",
  config: {
    formLimit: "200mb",
    jsonLimit: "200mb",
    textLimit: "200mb",
    formidable: {
      maxFileSize: 200 * 1024 * 1024,
    },
  },
},

  "strapi::session",
  "strapi::favicon",
  "strapi::public",
];
