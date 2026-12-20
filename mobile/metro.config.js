const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "..");

const config = getDefaultConfig(projectRoot);

// Watch ONLY the pure shared source directories (NOT .next or root node_modules) to stay super fast.
config.watchFolders = [
  path.resolve(workspaceRoot, "src/types"),
  path.resolve(workspaceRoot, "src/lib/domain"),
  path.resolve(workspaceRoot, "src/lib/content"),
  path.resolve(workspaceRoot, "src/lib/firebase"),
  path.resolve(workspaceRoot, "src/lib"),
];

config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];

// Support importing @shared/* directly from ../src/* and resolving @/* inside shared files.
const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.startsWith("@shared/")) {
    const mapped = path.resolve(workspaceRoot, "src", moduleName.slice("@shared/".length));
    return context.resolveRequest(context, mapped, platform);
  }
  if (
    moduleName.startsWith("@/types") ||
    moduleName.startsWith("@/lib/domain/") ||
    moduleName.startsWith("@/lib/content/") ||
    moduleName === "@/lib/firebase/collections" ||
    moduleName === "@/lib/security" ||
    moduleName === "@/lib/errors"
  ) {
    const mapped = path.resolve(workspaceRoot, "src", moduleName.slice(2));
    return context.resolveRequest(context, mapped, platform);
  }
  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
