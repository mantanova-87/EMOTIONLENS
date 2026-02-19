// Extension background script
chrome.runtime.onInstalled.addListener(function() {
  // Set default settings
  chrome.storage.sync.set({
    enabled: true,
    sensitivity: 5,
    emotions: ['positive', 'negative', 'joy', 'anger', 'sadness', 'fear', 'surprise']
  });
  
  console.log('EmotionLens extension installed');
});