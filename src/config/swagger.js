
const swaggerJsdoc = require("swagger-jsdoc");

const options = {
    definition: {
        openapi: "3.0.3",

        info: {
            title: "Authentication API",
            version: "1.0.0",
            description:
                "RESTful Authentication API built with Node.js, Express, Prisma and MySQL.",
        },

        servers: [
            {
                url: "https://auth-nodejs-w105.onrender.com",
                description: "Production Server",
            },
              {
                url: "http://localhost:3000",
                description: "Development Server",
            },
        ],

        tags: [
            {
                name: "Authentication",
                description: "Authentication and account management APIs",
            },
            {
                name: "Email Verification",
                description: "Email verification APIs",
            },
            {
                name: "Password Reset",
                description: "Forgot and reset password APIs",
            },
        ],

        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Enter your Access Token",
                },
            },
        },
    },

    apis: ["./src/routes/*.js"],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
