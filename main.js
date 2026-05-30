function getTitleAndId(){
  let title = document.getElementById("work_name");
  if(title != null){
    const titleText = title.textContent.trim();

    // 1. URLから商品IDを抽出 (例: RJ01234567)
    // .html の直前の英数字（主に RJ/BJ/VJ等 + 数字）をマッチさせます
    const match = window.location.pathname.match(/([A-Z]{2}\d+)\.html/i);
    const productId = match ? match[1] : null;

    // 共通のボタンスタイル
    const baseButtonStyle = `
      background: none;
      border: none;
      cursor: pointer;
      padding: 0;
      margin-right: 8px;
      vertical-align: middle;
      display: inline-flex;
      align-items: center;
    `;

    // 共通のクリックフィードバック関数
    const applyFeedback = (button) => {
      const svgPath = button.querySelector('path');
      const originalFill = svgPath.getAttribute('fill');
      svgPath.setAttribute('fill', '#00cc66'); // 成功時に緑色へ
      setTimeout(() => svgPath.setAttribute('fill', originalFill), 1000);
    };

    // 3. タイトルコピーボタンの作成
    const titleCopyButton = document.createElement('button');
    titleCopyButton.type = 'button';
    titleCopyButton.title = 'copy the title';
    titleCopyButton.style.cssText = baseButtonStyle;
    titleCopyButton.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#5f6368">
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
      // 識別しやすいようにタグ（IDカード型）のアイコンを使用
      idCopyButton.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#5f6368">
          <path d="M480-480q33 0 56.5-23.5T560-560q0-33-23.5-56.5T480-640q-33 0-56.5 23.5T400-560q0 33 23.5 56.5T480-480Zm0 240q-83 0-156-31.5T197-357q-7-6-7-15t7-15q58-52 131-82.5T480-500q81 0 154 30.5T765-387q7 6 6.5 15t-7.5 15q-54 54-127 85.5T480-240ZM200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-880h560q33 0 56.5 23.5T820-780v560q0 33-23.5 56.5T760-120H200Zm0-80h560v-560H200v560Zm0 0v-560 560Z"/>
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

getTitleAndId();
