const fs = require('fs');

const content = fs.readFileSync('universities.csv', 'utf-8');
const lines = content.split('\n');

let univs = 0;
let faculties = 0;
let depts = 0;

for (let i = 0; i < 50; i++) {
    console.log(lines[i]);
}
