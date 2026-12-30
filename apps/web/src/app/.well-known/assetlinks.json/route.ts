// 안드로이드: 명함 · 초대 주소를 누르면 브라우저 대신 Pairy 앱이 열리게
export function GET() {
  const pkg = process.env.ANDROID_PACKAGE;
  const prints = (process.env.ANDROID_CERT_SHA256 ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!pkg || !prints.length) return Response.json([], { status: 404 });
  return Response.json([
    { relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: pkg, sha256_cert_fingerprints: prints } },
  ]);
}
