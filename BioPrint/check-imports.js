const fs = require('fs');
const path = require('path');

function checkFile(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      checkFile(fullPath);
    } else if (fullPath.endsWith('.ts') || fullPath.endsWith('.tsx')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const importRegex = /import\s+.*?\s+from\s+['"](.*?)['"]/g;
      let match;
      while ((match = importRegex.exec(content)) !== null) {
        let importPath = match[1];
        if (importPath.startsWith('.')) {
          let resolvedPath = path.resolve(path.dirname(fullPath), importPath);
          let found = false;
          const extensions = ['.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx', '/index.js', ''];
          let matchedExt = '';
          for (const ext of extensions) {
            if (fs.existsSync(resolvedPath + ext)) {
              found = true;
              matchedExt = ext;
              break;
            }
          }
          if (found) {
            const actualPath = resolvedPath + matchedExt;
            const basename = path.basename(actualPath);
            const actualDir = fs.readdirSync(path.dirname(actualPath));
            if (!actualDir.includes(basename)) {
              console.log(`CASE MISMATCH in ${fullPath}: imported '${importPath}' but actual file is '${basename}'`);
            }
          } else {
            console.log(`NOT FOUND in ${fullPath}: imported '${importPath}'`);
          }
        }
      }
    }
  }
}

checkFile(path.join(__dirname, 'src'));
console.log('Done checking imports.');
