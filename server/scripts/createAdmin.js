require('dotenv').config();
const readline = require('node:readline');
const { openDatabase } = require('../db');
const { hashPassword } = require('../utils/adminAuth');
const database = openDatabase();

function ask(question) {
  return new Promise((resolve) => {
    const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
    prompt.question(question, (answer) => {
      prompt.close();
      resolve(answer);
    });
  });
}

function askHidden(question) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
    throw new Error('Create an admin account from an interactive terminal.');
  }

  return new Promise((resolve, reject) => {
    process.stdout.write(question);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    let value = '';

    function finish(error) {
      process.stdin.off('data', onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    }

    function onData(buffer) {
      for (const character of buffer.toString('utf8')) {
        if (character === '\u0003') return finish(new Error('Cancelled.'));
        if (character === '\r' || character === '\n') return finish();
        if (character === '\u007f' || character === '\b') {
          value = Array.from(value).slice(0, -1).join('');
        } else if (character >= ' ' && character !== '\u007f') {
          value += character;
        }
      }
    }

    process.stdin.on('data', onData);
  });
}

async function createAdmin() {
  const username = (await ask('Admin username: ')).trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,64}$/.test(username)) {
    throw new Error('Username must be 3-64 characters: lowercase letters, numbers, dot, underscore, or hyphen.');
  }

  const password = await askHidden('Password (minimum 12 characters): ');
  if (password.length < 12) throw new Error('Password must be at least 12 characters.');
  const confirmation = await askHidden('Confirm password: ');
  if (password !== confirmation) throw new Error('Passwords do not match.');

  const passwordHash = await hashPassword(password);
  database.prepare('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)')
    .run(username, passwordHash);
  console.log(`Created admin account "${username}".`);
}

createAdmin()
  .catch((error) => {
    console.error('Could not create admin account:', error.message);
    process.exitCode = 1;
  })
  .finally(() => database.close());
