// 利用浏览器原生的 Web Speech API 实现实时语音播报，无需额外下载音频文件
export function speakNotification(text: string = '您有新的外卖订单，请注意查收') {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'zh-CN';
      utterance.rate = 1; // 语速
      utterance.pitch = 1; // 音调
      window.speechSynthesis.speak(utterance);
    } else {
      console.warn('当前浏览器不支持语音合成功能');
    }
  }