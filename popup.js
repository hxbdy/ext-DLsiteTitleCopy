const manifest = chrome.runtime.getManifest();
document.getElementById('version').textContent = `バージョン ${manifest.version}`;

// background.js から ?reason=install / ?reason=update 付きで開かれた場合のみ完了表示を出す。
// アイコンから開いた通常のポップアップでは非表示（開示本文は常時表示）。
const reason = new URLSearchParams(location.search).get('reason');
const doneText = {
  install: 'インストールが完了しました',
  update: 'アップデートが完了しました'
}[reason];

if(doneText != null){
  document.getElementById('doneText').textContent = doneText;
  document.getElementById('done').hidden = false;
}

// 開示を表示したのでアイコンのバッジを消す
chrome.runtime.sendMessage({ type: 'noticeShown' });
