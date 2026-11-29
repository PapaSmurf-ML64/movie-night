// logger.js: Central logging utility to avoid circular dependencies
const rfs = require('rotating-file-stream');
const path = require('path');
const fs = require('fs');

// All logs live in logs/ (daily rotation, 14 kept; *.log.txt files track rotated logs)
const LOG_DIR = path.join(__dirname, '..', 'logs');
fs.mkdirSync(LOG_DIR, { recursive: true });

const logStream = rfs.createStream('bot.log', {
  interval: '1d', // rotate daily
  path: LOG_DIR,
  maxFiles: 14
});

function logBot(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  logStream.write(line + '\n');
  if (process.env.NODE_ENV !== 'production') {
    console.log(line);
  }
}

module.exports = { logBot, LOG_DIR };
