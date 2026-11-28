const { createApp } = require('./app');

const { server, config } = createApp();

server.listen(config.port, config.host, () => {
  console.log(`MH3rd server running at http://${config.host}:${config.port}`);
  console.log(`Serving frontend from: ${config.frontendDir}`);
});
