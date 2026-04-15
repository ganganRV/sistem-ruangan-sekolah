// generate-hash.js
const bcrypt = require('bcrypt');

const passwords = ['juru123'];

passwords.forEach(pwd => {
  bcrypt.hash(pwd, 10, (err, hash) => {
    if (err) throw err;
    console.log(`${pwd} => ${hash}`);
  });
});