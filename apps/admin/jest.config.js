const nextJest = require("next/jest");

const createJestConfig = nextJest({
  dir: "./",
});

const customJestConfig = {
  // jest.fork-skips.js: このフォークで意図して変えた動作を確かめるテストを飛ばす
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js", "<rootDir>/jest.fork-skips.js"],
  moduleFileExtensions: ["js", "jsx", "ts", "tsx", "json", "node", "d.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
  },
  testEnvironment: "jest-environment-jsdom",
};

module.exports = createJestConfig(customJestConfig);
