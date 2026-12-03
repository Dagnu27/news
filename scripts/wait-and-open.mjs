import net from 'node:net';
import { exec } from 'node:child_process';

const url = 'http://127.0.0.1:3000';
const maxAttempts = 40;
let attempt = 0;

function checkPort() {
  attempt++;
  const socket = net.connect(3000, '127.0.0.1');
  socket.once('connect', () => {
    socket.end();
    exec(`start "" "${url}"`);
    process.exit(0);
  });
  socket.once('error', () => {
    socket.destroy();
    if (attempt < maxAttempts) {
      setTimeout(checkPort, 500);
    } else {
      process.exit(1);
    }
  });
}

checkPort();
