 const fs = require('node:fs');
 const path = require('node:path');
 function readDirectoryRecursive(dir) {
    const filesandDirs = fs.readdirSync(dir, { withFileTypes: true });
    let results = [];

    for (const entry of filesandDirs) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            results = results.concat(readDirectoryRecursive(fullPath));
            console.log(`Entering directory: ${fullPath}`);
        } else if (entry.isFile() && entry.name.endsWith('.js')) {
            results.push(fullPath);
            console.log(`Found command file: ${fullPath}`);
        }
    }
    console.log(`Total command files found so far: ${results.length}`);
    console.log(`Current list of command files: ${results}`);
    return results;
}


module.exports = {
    readDirectoryRecursive,};