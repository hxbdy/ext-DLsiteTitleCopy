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

// execCommand('copy') でコピーする。permissions policy の影響を受けない（クリック操作中なら動く）
function copyByExecCommand(text){
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.cssText = 'position: fixed; top: 0; left: 0; opacity: 0;';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  textarea.remove();
  return ok;
}

// クリップボードへコピーする。
// Chrome / Edge ではページの permissions policy で Clipboard API (clipboard-write) が
// ブロックされることがあるため、使えないときは execCommand で代替する。
async function copyText(text){
  // 禁止されているのに Clipboard API を呼ぶと違反エラーが出るので、先に確認する
  const policy = document.permissionsPolicy ?? document.featurePolicy;
  const clipboardAllowed = policy == null || policy.allowsFeature('clipboard-write');

  if(clipboardAllowed && navigator.clipboard != null){
    try{
      await navigator.clipboard.writeText(text);
      return;
    }catch(err){
      // 拒否された場合は下の execCommand で再試行する
    }
  }
  if(!copyByExecCommand(text)) throw new Error('クリップボードへのコピーに失敗しました');
}

// 挿入したボタンの目印（重複挿入の防止と、消された場合の検出に使う）
const BUTTON_MARK = 'dlsite-title-copy-button';

// タイトル/IDコピーボタンを設置する。
// DLsite の商品ページは Vue で描画されており、ハイドレーションや再描画で
// 挿入したボタンが消されることがあるため、何度呼んでも安全（冪等）にしてある。
function getTitleAndId(){
  const title = document.getElementById("work_name");
  if(title == null || title.parentNode == null) return;

  // 既にタイトルの直前にボタンがあれば何もしない
  const prev = title.previousElementSibling;
  if(prev != null && prev.classList.contains(BUTTON_MARK)) return;

  // 1. URLから商品IDを抽出 (例: RJ01234567)
  // .html の直前の英数字（主に RJ/BJ/VJ等 + 数字）をマッチさせます
  const match = window.location.pathname.match(/([A-Z]{2}\d+)\.html/i);
  const productId = match ? match[1].toUpperCase() : null;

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

  const createButton = (label, svg, getText, errorLabel) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = BUTTON_MARK;
    button.title = label;
    button.style.cssText = baseButtonStyle;
    // innerHTML ではなく DOMParser で SVG を組み立てる（Firefox のアドオン検査で警告されないように）
    const svgEl = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
    button.appendChild(document.importNode(svgEl, true));
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      copyText(getText())
        .then(() => applyFeedback(button))
        .catch(err => console.error(errorLabel, err));
    });
    return button;
  };

  // 2. タイトルコピーボタン（クリック時点のタイトルを読む。再描画で要素が差し替わっても追従する）
  const titleCopyButton = createButton(
    'copy the title',
    `<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="currentColor">
      <path d="M360-240q-33 0-56.5-23.5T280-320v-480q0-33 23.5-56.5T360-880h360q33 0 56.5 23.5T800-800v480q0 33-23.5 56.5T720-240H360Zm0-80h360v-480H360v480ZM200-80q-33 0-56.5-23.5T120-160v-560h80v560h440v80H200Zm160-240v-480 480Z"/>
    </svg>`,
    () => (document.getElementById("work_name") ?? title).textContent.trim(),
    'タイトルコピー失敗:'
  );

  // 3. 商品IDコピーボタン（IDが取得できた場合のみ）
  // 識別しやすいように角丸の外枠の中に「RJ」の文字を入れたアイコンを使用
  const idCopyButton = productId == null ? null : createButton(
    `copy (${productId})`,
    `<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="currentColor">
      <rect x="120" y="-800" width="720" height="640" rx="100" ry="100"
            fill="none" stroke="currentColor" stroke-width="80"/>
      <text x="480" y="-476" text-anchor="middle" dominant-baseline="central"
            font-family="Arial, Helvetica, sans-serif" font-size="380" font-weight="700"
            fill="currentColor">RJ</text>
    </svg>`,
    () => productId,
    '商品IDコピー失敗:'
  );

  // 古いボタンが別の場所に残っていれば取り除く
  title.parentNode.querySelectorAll(`.${BUTTON_MARK}`).forEach((b) => b.remove());

  // タイトルの左側に [ID] [タイトル] の順で挿入
  if(idCopyButton != null) title.parentNode.insertBefore(idCopyButton, title);
  title.parentNode.insertBefore(titleCopyButton, title);
}

// 初回：ページ内の商品ページリンクをすべてアフィリエイトリンクへ書き換え
rewriteProductLinks(document);

// タイトル/IDコピーボタンの設置
getTitleAndId();

// 無限スクロール・AJAX等で後から追加されるリンクにも追従して書き換える。
// また Vue の再描画でコピーボタンが消された場合は差し直す。
const linkObserver = new MutationObserver((mutations) => {
  for(const mutation of mutations){
    mutation.addedNodes.forEach((node) => {
      if(node.nodeType === Node.ELEMENT_NODE){
        rewriteProductLinks(node);
      }
    });
  }
  getTitleAndId();
});
if(document.body != null){
  linkObserver.observe(document.body, { childList: true, subtree: true });
}
