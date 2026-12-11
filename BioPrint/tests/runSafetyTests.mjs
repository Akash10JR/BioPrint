import { execSync } from "node:child_process";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const __dirname = path.dirname(Module.createRequire(import.meta.url).resolve("./runSafetyTests.mjs"));
const projectRoot = path.resolve(__dirname, "..");
const outDir = path.join(projectRoot, ".test-dist");

// 1. Compile test + donorService to CommonJS in .test-dist
fs.rmSync(outDir, { recursive: true, force: true });
execSync(
  [
    "npx tsc",
    "--outDir .test-dist",
    "--module commonjs",
    "--moduleResolution node",
    "--target es2022",
    "--esModuleInterop",
    "--skipLibCheck",
    "tests/donorSafety.test.ts",
  ].join(" "),
  { cwd: projectRoot, stdio: "inherit" }
);

// 2. Provide lightweight in-memory mocks for AsyncStorage and Firebase so donorService
//    executes its exact production logic without a React Native / Metro runtime.
const memoryStore = new Map();
const asyncStorageMock = {
  getItem: async (k) => (memoryStore.has(k) ? memoryStore.get(k) : null),
  setItem: async (k, v) => {
    memoryStore.set(k, v);
  },
  removeItem: async (k) => {
    memoryStore.delete(k);
  },
  clear: async () => {
    memoryStore.clear();
  },
};

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "@react-native-async-storage/async-storage") {
    return { __esModule: true, default: asyncStorageMock };
  }
  if (request.endsWith("/config/firebase") || request.endsWith("\\config\\firebase")) {
    return { __esModule: true, auth: { currentUser: null }, db: {} };
  }
  if (request === "firebase/firestore") {
    return {};
  }
  if (request === "expo-constants") {
    return { __esModule: true, default: { expoConfig: {} } };
  }
  if (request === "react-native") {
    return { __esModule: true, Platform: { OS: "web" } };
  }
  return originalLoad.apply(this, arguments);
};

// 3. Execute compiled Node tests and clean up .test-dist afterward
try {
  await import(pathToFileURL(path.join(outDir, "tests", "donorSafety.test.js")).href);
} finally {
  // Cleanup runs after process finishes via exit hook so node:test completes first
  process.on("exit", () => {
    fs.rmSync(outDir, { recursive: true, force: true });
  });
}
