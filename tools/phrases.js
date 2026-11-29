// Prints every model clip the app can play as JSON: [{id, kind, text}]
const GV = require('../src/lessons.js');
process.stdout.write(JSON.stringify(GV.allClips(), null, 1));
