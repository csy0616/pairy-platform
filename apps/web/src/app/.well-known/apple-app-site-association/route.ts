// iPhone: 명함 · 초대 주소를 누르거나 키링 NFC 를 대면 Pairy 앱이 열리게
export function GET() {
  const appId = process.env.IOS_APP_ID; // 팀ID.번들ID
  if (!appId) return Response.json({}, { status: 404 });
  return Response.json({
    applinks: { details: [{ appIDs: [appId], components: [{ "/": "/card/*" }, { "/": "/f/*" }, { "/": "/friends/add" }] }] },
  });
}
