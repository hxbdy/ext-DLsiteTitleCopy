// インストール時／アップデート完了時に、アフィリエイト利用の開示ページを必ず一度表示する。
// action の default_popup と同じ popup.html を使い、クエリで表示文言を切り替える。
chrome.runtime.onInstalled.addListener((details) => {
  if(details.reason !== 'install' && details.reason !== 'update') return;

  // 開示を見落とされないよう、アイコンにバッジを出して次回ポップアップを開くまで残す
  chrome.action.setBadgeText({ text: '!' });
  chrome.action.setBadgeBackgroundColor({ color: '#d93025' });

  chrome.tabs.create({ url: chrome.runtime.getURL(`popup.html?reason=${details.reason}`) });
});

// ポップアップ側から「開示を表示した」通知を受けてバッジを消す
chrome.runtime.onMessage.addListener((message) => {
  if(message != null && message.type === 'noticeShown'){
    chrome.action.setBadgeText({ text: '' });
  }
});
