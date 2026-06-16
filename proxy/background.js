// ==========================================
// 辅助函数：动态生成代理配置对象
// ==========================================
function createProxyConfig(host, port) {
  return {
    mode: "fixed_servers",
    rules: {
      singleProxy: {
        scheme: "socks5",
        host: host || "127.0.0.1",
        port: parseInt(port, 10) || 18079
      },
      bypassList: ["localhost", "127.0.0.1"]
    }
  };
}

// ==========================================
// ⭐ 核心逻辑：根据状态动态改变图标颜色
// ==========================================
function updateIconStatus(isEnabled) {
  // 清除可能残留的文字角标
  chrome.action.setBadgeText({ text: "" });

  if (isEnabled) {
    // 开启状态下：切换为绿色 GFW 图标
    chrome.action.setIcon({
      path: {
        "16": "icon-green-16.png",
        "32": "icon-green-32.png"
      }
    });
  } else {
    // 🎯 关闭状态下：统一切换为原本的默认灰色 GFW 图标
    chrome.action.setIcon({
      path: {
        "16": "icon-16.png",
        "32": "icon-32.png"
      }
    });
  }
}

// ==========================================
// 核心监听：接收指令并动态设置代理和图标
// ==========================================
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  
  if (request.action === "enableProxy") {
    chrome.storage.local.get(['proxyHost', 'proxyPort'], (result) => {
      const config = createProxyConfig(result.proxyHost, result.proxyPort);
      
      chrome.proxy.settings.set({ value: config, scope: 'regular' }, () => {
        console.log(`SOCKS5 代理已开启: ${result.proxyHost}:${result.proxyPort}`);
        updateIconStatus(true); // 变成绿色
        sendResponse({ status: "success" });
      });
    });
    return true; 
  } 
  
  if (request.action === "disableProxy") {
    chrome.proxy.settings.clear({ scope: 'regular' }, () => {
      console.log("代理已关闭，恢复直连");
      updateIconStatus(false); // 🎯 变成灰色
      sendResponse({ status: "success" });
    });
    return true; 
  }

  return false; 
});

// ==========================================
// 额外保障：同步状态
// ==========================================
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['proxyEnabled', 'proxyHost', 'proxyPort'], (result) => {
    const isEnabled = !!result.proxyEnabled;
    if (isEnabled) {
      const config = createProxyConfig(result.proxyHost, result.proxyPort);
      chrome.proxy.settings.set({ value: config, scope: 'regular' });
    } else {
      chrome.proxy.settings.clear({ scope: 'regular' });
    }
    updateIconStatus(isEnabled); // 🎯 初始化图标（如果是关闭状态，也会完美显示为灰色）
  });
});

chrome.runtime.onStartup.addListener(() => {
  chrome.storage.local.get(['proxyEnabled'], (result) => {
    updateIconStatus(!!result.proxyEnabled); // 🎯 浏览器启动时同步图标
  });
});