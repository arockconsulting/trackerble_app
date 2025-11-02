// react-native.config.js
// Configuração para o React Native CLI detectar corretamente o packageName
// Necessário para o autolinking funcionar no EAS Build

const path = require('path');
const fs = require('fs');

// Lê o app.json para obter o packageName
const appJsonPath = path.join(__dirname, 'app.json');
let packageName = 'com.safetytag.app'; // valor padrão

if (fs.existsSync(appJsonPath)) {
  try {
    const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
    packageName = appJson.expo?.android?.package || packageName;
  } catch (e) {
    // Ignora erros e usa o valor padrão
  }
}

// Lê também do build.gradle como fallback
const buildGradlePath = path.join(__dirname, 'android', 'app', 'build.gradle');
if (fs.existsSync(buildGradlePath)) {
  try {
    const buildGradleContent = fs.readFileSync(buildGradlePath, 'utf8');
    const namespaceMatch = buildGradleContent.match(/namespace\s+['"]([^'"]+)['"]/);
    if (namespaceMatch) {
      packageName = namespaceMatch[1];
    }
  } catch (e) {
    // Ignora erros
  }
}

module.exports = {
  project: {
    android: {
      packageName: packageName,
      sourceDir: './android',
      appName: 'app',
    },
    ios: {
      project: './ios/BLESaaSTracker.xcworkspace',
    },
  },
};

