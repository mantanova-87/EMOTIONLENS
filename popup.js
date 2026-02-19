document.addEventListener('DOMContentLoaded', function() {
  const enableToggle = document.getElementById('enableToggle');
  const sensitivitySlider = document.getElementById('sensitivitySlider');
  const analyzeButton = document.getElementById('analyzeButton');
  const statusMessage = document.getElementById('statusMessage');
  const emotionChips = document.querySelectorAll('.emotion-chip');
  
  // Load saved settings
  chrome.storage.sync.get({
    enabled: true,
    sensitivity: 5,
    emotions: ['positive', 'negative', 'joy', 'anger', 'sadness', 'fear', 'surprise']
  }, function(result) {
    enableToggle.checked = result.enabled;
    sensitivitySlider.value = result.sensitivity;
    
    // Update emotion chips
    emotionChips.forEach(chip => {
      const emotion = chip.dataset.emotion;
      chip.classList.toggle('active', result.emotions.includes(emotion));
    });
  });
  
  // Save enable toggle state
  enableToggle.addEventListener('change', function() {
    chrome.storage.sync.set({ enabled: enableToggle.checked });
    
    // Notify content script
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      chrome.tabs.sendMessage(tabs[0].id, {
        action: 'toggle',
        enabled: enableToggle.checked
      });
    });
    
    showStatus(enableToggle.checked ? 'Extension enabled' : 'Extension disabled', 'info');
  });
  
  // Save sensitivity
  sensitivitySlider.addEventListener('input', function() {
    chrome.storage.sync.set({ sensitivity: parseInt(sensitivitySlider.value) });
  });
  
  // Handle emotion chip clicks
  emotionChips.forEach(chip => {
    chip.addEventListener('click', function() {
      this.classList.toggle('active');
      saveEmotionSettings();
    });
  });
  
  function saveEmotionSettings() {
    const activeEmotions = Array.from(document.querySelectorAll('.emotion-chip.active'))
      .map(chip => chip.dataset.emotion);
    
    chrome.storage.sync.set({ emotions: activeEmotions });
    
    // Notify content script
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      chrome.tabs.sendMessage(tabs[0].id, {
        action: 'updateEmotions',
        emotions: activeEmotions
      });
    });
  }
  
  // Analyze button
  analyzeButton.addEventListener('click', function() {
    analyzeButton.disabled = true;
    analyzeButton.textContent = 'Analyzing...';
    
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      chrome.tabs.sendMessage(tabs[0].id, {
        action: 'analyze'
      }, function(response) {
        analyzeButton.disabled = false;
        analyzeButton.textContent = 'Analyze Current Page';
        
        if (response && response.success) {
          showStatus(`Found ${response.count} emotional segments`, 'success');
        } else {
          showStatus('Analysis complete', 'info');
        }
      });
    });
  });
  
  function showStatus(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = `status-message status-${type}`;
    statusMessage.style.display = 'block';
    
    setTimeout(() => {
      statusMessage.style.display = 'none';
    }, 3000);
  }
});