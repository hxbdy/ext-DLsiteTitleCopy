// アフィリエイトID（自分のIDに書き換えて使用）
const AFFILIATE_ID = "hxbdy541";

// 商品ページのURLから商品ID（RJ/RE/VJ/BJ等 + 数字）を抽出する正規表現
const PRODUCT_ID_RE = /\/product_id\/([A-Z]{2}\d+)\.html/i;

// 単一リンクを、商品IDベースのアフィリエイトリンクへ書き換える
function rewriteAnchor(a){
  const match = a.href.match(PRODUCT_ID_RE);
  if(match == null) return;
  const productId = match[1].toUpperCase();
  // dlaf.jp のID指定リンク。元パス（work/announce・maniax/home等）に依存せず、
  // 現行の正しい商品ページへ計測パラメータ付きでリダイレクトされる
  a.href = `https://dlaf.jp/home/dlaf/=/t/s/link/work/aid/${AFFILIATE_ID}/id/${productId}.html`;
}

// root配下（およびroot自身）の商品ページリンクをすべて書き換える。
// 書き換え後のhrefには /product_id/ が含まれなくなるため、再実行しても冪等。
function rewriteProductLinks(root){
  if(root.matches != null && root.matches('a[href*="/product_id/"]')){
    rewriteAnchor(root);
  }
  if(root.querySelectorAll != null){
    root.querySelectorAll('a[href*="/product_id/"]').forEach(rewriteAnchor);
  }
}

function getTitleAndId(){
  let title = document.getElementById("work_name");
  if(title != null){
    const titleText = title.textContent.trim();

    // 1. URLから商品IDを抽出 (例: RJ01234567)
    // .html の直前の英数字（主に RJ/BJ/VJ等 + 数字）をマッチさせます
    const match = window.location.pathname.match(/([A-Z]{2}\d+)\.html/i);
    const productId = match ? match[1] : null;

    // 共通のボタンスタイル
    // アイコンは currentColor で描画するため、色は button 側の color で制御する
    const baseButtonStyle = `
      background: none;
      border: none;
      cursor: pointer;
      padding: 0;
      margin-right: 8px;
      vertical-align: middle;
      display: inline-flex;
      align-items: center;
      color: #5f6368;
    `;

    // 共通のクリックフィードバック関数
    const applyFeedback = (button) => {
      button.style.color = '#00cc66'; // 成功時に緑色へ
      setTimeout(() => { button.style.color = '#5f6368'; }, 1000);
    };

    // 3. タイトルコピーボタンの作成
    const titleCopyButton = document.createElement('button');
    titleCopyButton.type = 'button';
    titleCopyButton.title = 'copy the title';
    titleCopyButton.style.cssText = baseButtonStyle;
    titleCopyButton.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="currentColor">
        <path d="M360-240q-33 0-56.5-23.5T280-320v-480q0-33 23.5-56.5T360-880h360q33 0 56.5 23.5T800-800v480q0 33-23.5 56.5T720-240H360Zm0-80h360v-480H360v480ZM200-80q-33 0-56.5-23.5T120-160v-560h80v560h440v80H200Zm160-240v-480 480Z"/>
      </svg>
    `;
    titleCopyButton.addEventListener('click', () => {
      navigator.clipboard.writeText(titleText)
        .then(() => applyFeedback(titleCopyButton))
        .catch(err => console.error('タイトルコピー失敗:', err));
    });

    // 4. タイトルの左側に要素を挿入するためのコンテナ（または基準点）
    // 先にタイトルコピーボタンを挿入
    title.parentNode.insertBefore(titleCopyButton, title);

    // 5. 商品IDコピーボタンの作成（IDが取得できた場合のみ）
    if(productId) {
      const idCopyButton = document.createElement('button');
      idCopyButton.type = 'button';
      idCopyButton.title = `copy (${productId})`;
      idCopyButton.style.cssText = baseButtonStyle;
      // 識別しやすいように角丸の外枠の中に「RJ」の文字を入れたアイコンを使用
      idCopyButton.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="currentColor">
          <rect x="120" y="-800" width="720" height="640" rx="100" ry="100"
                fill="none" stroke="currentColor" stroke-width="80"/>
          <text x="480" y="-476" text-anchor="middle" dominant-baseline="central"
                font-family="Arial, Helvetica, sans-serif" font-size="380" font-weight="700"
                fill="currentColor">RJ</text>
        </svg>
      `;
      idCopyButton.addEventListener('click', () => {
        navigator.clipboard.writeText(productId)
          .then(() => applyFeedback(idCopyButton))
          .catch(err => console.error('商品IDコピー失敗:', err));
      });

      // 商品IDボタンをタイトルコピーボタンの「さらに左」に挿入
      title.parentNode.insertBefore(idCopyButton, titleCopyButton);
    }

    // ラップされているID差し替え
    title.id = "dummy";
  }
}

// 初回：ページ内の商品ページリンクをすべてアフィリエイトリンクへ書き換え
rewriteProductLinks(document);

// タイトル/IDコピーボタンの設置
getTitleAndId();

// 無限スクロール・AJAX等で後から追加されるリンクにも追従して書き換える
const linkObserver = new MutationObserver((mutations) => {
  for(const mutation of mutations){
    mutation.addedNodes.forEach((node) => {
      if(node.nodeType === Node.ELEMENT_NODE){
        rewriteProductLinks(node);
      }
    });
  }
});
if(document.body != null){
  linkObserver.observe(document.body, { childList: true, subtree: true });
}
