const swaggerJSDoc = require("swagger-jsdoc");
const { PORT } = require("../config/env");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "ServiceHub API",
      version: "2.0.0",
      description:
        "Worker booking platform — customers book verified local workers (plumbers, electricians, tutors, etc). JWT auth with role-based access (USER / WORKER / ADMIN).",
    },
    servers: [{ url: `http://localhost:${PORT}/api/v1` }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },
  apis: ["./src/routes/*.js"],
};

module.exports = swaggerJSDoc(options);
