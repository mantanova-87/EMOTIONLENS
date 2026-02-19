// Simple emotion word dictionary
const emotionWords = {
  positive: ['happy', 'good', 'great', 'excellent', 'wonderful', 'amazing', 'love', 'awesome', 'fantastic', 'perfect', 'brilliant', 'delighted', 'pleased', 'thrilled', 'joyful', 'cheerful', 'optimistic', 'confident', 'proud', 'grateful', 'satisfied', 'content', 'success', 'win', 'celebrate', 'thanks', 'appreciate', 'beautiful', 'best', 'positive', 'bright', 'hopeful'],
  negative: ['sad', 'angry', 'bad', 'terrible', 'awful', 'horrible', 'hate', 'dislike', 'annoyed', 'upset', 'mad', 'furious', 'depressed', 'miserable', 'unhappy', 'worried', 'concerned', 'anxious', 'stress', 'difficult', 'problem', 'issue', 'trouble', 'fail', 'failure', 'mistake', 'error', 'wrong', 'sorry', 'regret', 'pain', 'hurt'],
  joy: ['joy', 'joyful', 'delight', 'rejoice', 'celebration', 'euphoric', 'ecstatic', 'bliss', 'elated', 'jubilation', 'glee', 'mirth', 'cheer', 'exhilarated', 'overjoyed', 'rapture', 'enthralled', 'gleeful', 'jubilant', 'merry'],
  anger: ['angry', 'rage', 'furious', 'irate', 'enraged', 'livid', 'incensed', 'outraged', 'resentful', 'indignant', 'wrath', 'fury', 'annoyed', 'irritated', 'frustrated', 'aggravated', 'exasperated', 'infuriated', 'mad', 'hostile'],
  sadness: ['sad', 'sorrow', 'grief', 'melancholy', 'depressed', 'dejection', 'despair', 'heartbreak', 'misery', 'unhappy', 'gloomy', 'somber', 'blue', 'downcast', 'forlorn', 'wistful', 'pensive', 'mournful', 'doleful', 'dismal'],
  fear: ['afraid', 'scared', 'fear', 'terrified', 'frightened', 'anxious', 'worried', 'nervous', 'panic', 'dread', 'horror', 'terror', 'apprehensive', 'uneasy', 'concerned', 'alarmed', 'startled', 'shocked', 'timid'],
  surprise: ['surprised', 'amazed', 'astonished', 'shocked', 'stunned', 'bewildered', 'astounded', 'flabbergasted', 'speechless', 'wonder', 'curious', 'unexpected', 'sudden', 'abrupt', 'startling', 'unforeseen', 'unanticipated', 'remarkable', 'incredible', 'unbelievable'],
  neutral: ['okay', 'fine', 'alright', 'normal', 'regular', 'standard', 'typical', 'usual', 'ordinary', 'common', 'average', 'moderate', 'reasonable', 'acceptable', 'satisfactory', 'adequate', 'sufficient', 'decent', 'fair', 'passable']
};

// Emotion colors, emojis, and text labels
const emotionStyles = {
  positive: { color: '#28a745', emoji: '😊', text: 'Positive' },
  negative: { color: '#dc3545', emoji: '😠', text: 'Negative' },
  joy: { color: '#ffc107', emoji: '😂', text: 'Joy' },
  anger: { color: '#dc3545', emoji: '😡', text: 'Anger' },
  sadness: { color: '#007bff', emoji: '😢', text: 'Sadness' },
  fear: { color: '#6f42c1', emoji: '😨', text: 'Fear' },
  surprise: { color: '#17a2b8', emoji: '😮', text: 'Surprise' },
  neutral: { color: '#6c757d', emoji: '😐', text: 'Neutral' }
};

// Extension state
let isEnabled = true;
let activeEmotions = ['positive', 'negative', 'joy', 'anger', 'sadness', 'fear', 'surprise'];
let sensitivity = 5;

// Initialize extension
console.log('EmotionLens content script loaded');

// Load settings from storage
chrome.storage.sync.get({
  enabled: true,
  sensitivity: 5,
  emotions: ['positive', 'negative', 'joy', 'anger', 'sadness', 'fear', 'surprise']
}, function(result) {
  console.log('Settings loaded:', result);
  isEnabled = result.enabled;
  sensitivity = result.sensitivity;
  activeEmotions = result.emotions;
  
  if (isEnabled) {
    // Wait for page to load
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', analyzePage);
    } else {
      // Page already loaded
      setTimeout(analyzePage, 1000);
    }
  }
});

// Listen for messages from popup
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  console.log('Message received:', request);
  
  switch(request.action) {
    case 'toggle':
      isEnabled = request.enabled;
      if (isEnabled) {
        analyzePage();
      } else {
        removeHighlights();
      }
      sendResponse({ success: true });
      break;
      
    case 'updateEmotions':
      activeEmotions = request.emotions;
      if (isEnabled) {
        removeHighlights();
        analyzePage();
      }
      sendResponse({ success: true });
      break;
      
    case 'analyze':
      removeHighlights();
      const count = analyzePage();
      sendResponse({ success: true, count: count });
      break;
  }
  
  return true;
});

// Main analysis function
function analyzePage() {
  console.log('Analyzing page...');
  let highlightCount = 0;
  
  // Remove existing highlights
  removeHighlights();
  
  // Get all text nodes in the body
  const textNodes = getTextNodes(document.body);
  console.log('Found', textNodes.length, 'text nodes');
  
  // Process each text node
  textNodes.forEach(node => {
    const result = highlightEmotionsInNode(node);
    highlightCount += result;
  });
  
  console.log('Highlighted', highlightCount, 'emotional words');
  return highlightCount;
}

// Get all text nodes from an element
function getTextNodes(element) {
  const textNodes = [];
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: function(node) {
        // Skip script, style, and our own elements
        if (node.parentElement.tagName === 'SCRIPT' || 
            node.parentElement.tagName === 'STYLE' ||
            node.parentElement.classList.contains('emotion-highlight') ||
            node.parentElement.classList.contains('emotion-tooltip')) {
          return NodeFilter.FILTER_REJECT;
        }
        
        // Only process nodes with actual text content
        if (node.textContent.trim().length === 0) {
          return NodeFilter.FILTER_REJECT;
        }
        
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );
  
  let node;
  while (node = walker.nextNode()) {
    textNodes.push(node);
  }
  
  return textNodes;
}

// Highlight emotions in a text node
function highlightEmotionsInNode(textNode) {
  const text = textNode.textContent;
  const words = text.split(/(\s+)/); // Keep spaces as separate tokens
  
  let modified = false;
  let highlightCount = 0;
  
  // Process each word
  const processedWords = words.map(word => {
    // Skip empty strings and pure whitespace
    if (!word || word.trim() === '') {
      return word;
    }
    
    // Clean the word for detection
    const cleanWord = word.toLowerCase().replace(/[^\w]/g, '');
    
    // Check if it's an emotional word
    const emotion = detectEmotion(cleanWord);
    
    if (emotion && activeEmotions.includes(emotion)) {
      // Create highlighted element
      const span = document.createElement('span');
      span.className = `emotion-highlight emotion-${emotion}`;
      span.textContent = word;
      
      // Create emotion indicator container
      const indicator = document.createElement('span');
      indicator.className = 'emotion-indicator';
      
      // Add emoji
      const emoji = document.createElement('span');
      emoji.className = 'emotion-emoji';
      emoji.textContent = emotionStyles[emotion].emoji;
      indicator.appendChild(emoji);
      
      // Add text label
      const textLabel = document.createElement('span');
      textLabel.className = 'emotion-text';
      textLabel.textContent = emotionStyles[emotion].text;
      indicator.appendChild(textLabel);
      
      // Add the indicator to the span
      span.appendChild(indicator);
      
      // Add tooltip
      const tooltip = document.createElement('span');
      tooltip.className = 'emotion-tooltip';
      tooltip.textContent = `${emotionStyles[emotion].text} emotion detected`;
      span.appendChild(tooltip);
      
      modified = true;
      highlightCount++;
      return span.outerHTML;
    }
    
    return word;
  });
  
  // If we made changes, replace the node
  if (modified) {
    const fragment = document.createDocumentFragment();
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = processedWords.join('');
    
    while (tempDiv.firstChild) {
      fragment.appendChild(tempDiv.firstChild);
    }
    
    // Replace the text node with our processed content
    textNode.parentNode.replaceChild(fragment, textNode);
  }
  
  return highlightCount;
}

// Detect emotion in a word
function detectEmotion(word) {
  // Skip very short words
  if (word.length < 3) return null;
  
  // Check each emotion category
  for (const [emotion, words] of Object.entries(emotionWords)) {
    if (words.includes(word)) {
      // Apply sensitivity filter
      if (Math.random() < (sensitivity / 10)) {
        return emotion;
      }
    }
  }
  
  return null;
}

// Remove all highlights
function removeHighlights() {
  const highlights = document.querySelectorAll('.emotion-highlight');
  console.log('Removing', highlights.length, 'highlights');
  
  highlights.forEach(highlight => {
    const parent = highlight.parentNode;
    
    // Get the text content (without our added elements)
    const text = highlight.childNodes[0].textContent;
    
    // Replace with a simple text node
    const textNode = document.createTextNode(text);
    parent.replaceChild(textNode, highlight);
    
    // Normalize the parent to merge adjacent text nodes
    parent.normalize();
  });
}