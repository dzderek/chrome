const proxyBtn = document.getElementById('proxyBtn');
const statusText = document.getElementById('statusText');
const proxyHostInput = document.getElementById('proxyHost');
const proxyPortInput = document.getElementById('proxyPort');

// 1. 页面初始化：读取保存的状态、IP 和端口
chrome.storage.local.get(['proxyEnabled', 'proxyHost', 'proxyPort'], (result) => {
  const isEnabled = result.proxyEnabled || false;
  
  // 回显用户之前输入的值，如果没有，提供默认值
  proxyHostInput.value = result.proxyHost || "127.0.0.1";
  proxyPortInput.value = result.proxyPort || "1080"; // 保持你之前代码里用的端口
  
  updateUI(isEnabled);
});

// 2. 监听按钮点击事件
proxyBtn.addEventListener('click', () => {
  const host = proxyHostInput.value.trim() || "127.0.0.1";
  const port = parseInt(proxyPortInput.value, 10) || 1080;

  chrome.storage.local.get(['proxyEnabled'], (result) => {
    const currentState = result.proxyEnabled || false;
    const newState = !currentState; // 切换状态

    const actionType = newState ? "enableProxy" : "disableProxy";

    // 先把用户当前输入的最新 IP 和端口保存起来
    chrome.storage.local.set({ proxyHost: host, proxyPort: port }, () => {
      // 向 background.js 发送指令
      chrome.runtime.sendMessage({ action: actionType }, (response) => {
        
        // 关键排错机制：防止后台休眠
        if (chrome.runtime.lastError) {
          console.warn("通信唤醒中...", chrome.runtime.lastError.message);
          chrome.storage.local.set({ proxyEnabled: newState }, () => {
            updateUI(newState);
          });
          return;
        }

        if (response && response.status === "success") {
          chrome.storage.local.set({ proxyEnabled: newState }, () => {
            updateUI(newState);
          });
        }
      });
    });
  });
});

// 3. 封装更新 UI 界面的函数
function updateUI(isEnabled) {
  if (isEnabled) {
    proxyBtn.textContent = "已开启 (点击关闭)";
    proxyBtn.className = "btn-on";
    statusText.textContent = "已开启代理";
    // 开启状态下，禁用输入框防止误修改，关闭后才能改
    proxyHostInput.disabled = true;
    proxyPortInput.disabled = true;
  } else {
    proxyBtn.textContent = "已关闭 (点击开启)";
    proxyBtn.className = "btn-off";
    statusText.textContent = "直连中";
    proxyHostInput.disabled = false;
    proxyPortInput.disabled = false;
  }
}