const os = require('os');

const totalMemGB = os.totalmem() / (1024 * 1024 * 1024);
const cpuCount = os.cpus().length || 1;

// Auto-size PM2 workers by server RAM to avoid OOM on 2GB-4GB VPS (1Panel + DB + Redis)
// Override anytime via: PM2_INSTANCES=2 pm2 reload ecosystem.config.js --update-env
const defaultInstances =
  totalMemGB <= 2.5
    ? 1
    : totalMemGB <= 5.5
      ? Math.min(2, cpuCount)
      : Math.min(4, cpuCount);

const parsedOverride = process.env.PM2_INSTANCES ? Number(process.env.PM2_INSTANCES) : 0;
const instances = parsedOverride > 0 ? parsedOverride : defaultInstances;
const maxMemoryRestart = totalMemGB <= 2.5 ? '512M' : totalMemGB <= 5.5 ? '768M' : '1G';

module.exports = {
  apps: [
    {
      name: 'armor-therm',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000',
      cwd: './',
      instances,
      exec_mode: 'cluster',
      autorestart: true,
      watch: false,
      max_memory_restart: maxMemoryRestart,
      listen_timeout: 10000,
      kill_timeout: 5000,
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};
