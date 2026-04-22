const { env } = require('process');

const target = env["services__tuzik-server__https__0"] ?? env["services__tuzik-server__http__0"] ?? 'http://localhost:5186';

const PROXY_CONFIG = [
  {
    context: [
      "/api",
    ],
    target,
    secure: false,
    changeOrigin: true
  }
]

module.exports = PROXY_CONFIG;
