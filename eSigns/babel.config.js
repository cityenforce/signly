const fs = require('fs');
const path = require('path');

function loadDotEnv() {
  const envPath = path.join(__dirname, '.env');
  const vars = {};
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx > 0) {
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
        vars[key] = val;
      }
    }
  }
  return vars;
}

const inlineEnvPlugin = ({ types: t }) => {
  const envVars = loadDotEnv();
  return {
    visitor: {
      MemberExpression(memberPath) {
        const obj = memberPath.get('object');
        const prop = memberPath.get('property');
        if (
          obj.isMemberExpression() &&
          obj.get('object').isIdentifier({ name: 'process' }) &&
          obj.get('property').isIdentifier({ name: 'env' }) &&
          prop.isIdentifier()
        ) {
          const key = prop.node.name;
          if (Object.prototype.hasOwnProperty.call(envVars, key)) {
            memberPath.replaceWith(t.stringLiteral(envVars[key]));
          }
        }
      },
    },
  };
};

module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [inlineEnvPlugin],
};
