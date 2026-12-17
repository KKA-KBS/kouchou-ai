const nextJest = require("next/jest");

const createJestConfig = nextJest({
  dir: "./",
});

const customJestConfig = {
  // jest.fork-skips.js: このフォークで意図して変えた動作を確かめるテストを飛ばす
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js", "<rootDir>/jest.fork-skips.js"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
    // lucide-react は ESM-only の main を公開しており、jest がトランスパイルせず
    // "Cannot use import statement outside a module" になるため CJS ビルドへ解決する。
    "^lucide-react$": "<rootDir>/node_modules/lucide-react/dist/cjs/lucide-react.js",
  },
  testEnvironment: "jest-environment-jsdom",
};

module.exports = createJestConfig(customJestConfig);
