// 재고 일괄 등록: node scripts/seed-inventory.mjs [--quantity=100] [--overwrite]
// .env 의 관리자 키 설정(FIREBASE_SERVICE_ACCOUNT_JSON / _PATH 또는 server/serviceAccountKey.json)을 그대로 쓴다.
import process from "node:process";
import { createServer, loadEnv } from "vite";

const arg = (name) => process.argv.find((value) => value.startsWith(`--${name}`));
const quantity = Number(arg("quantity")?.split("=")[1] ?? 100);
const overwrite = Boolean(arg("overwrite"));
if (!Number.isSafeInteger(quantity) || quantity < 0) {
    console.error("--quantity 는 0 이상의 정수여야 합니다.");
    process.exit(1);
}

const env = loadEnv("development", process.cwd(), "");
for (const key of ["FIREBASE_SERVICE_ACCOUNT_JSON", "FIREBASE_SERVICE_ACCOUNT_PATH", "GCLOUD_PROJECT", "FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST"]) {
    if (env[key]) process.env[key] ??= env[key];
}

// TypeScript 서버 코드를 그대로 불러오기 위해 플러그인 없이 Vite 만 잠깐 띄운다
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error" });
try {
    const { seedInventory } = await server.ssrLoadModule("/server/seedInventory.ts");
    const result = await seedInventory(quantity, overwrite);
    console.log(`재고 등록 완료: SKU ${result.total}개 중 ${result.written}개를 ${quantity}개로 등록, ${result.kept}개는 기존 수량 유지`);
} catch (error) {
    console.error("재고 등록 실패", error);
    process.exitCode = 1;
} finally {
    await server.close();
}
