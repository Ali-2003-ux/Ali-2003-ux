// Initialize Lucide icons
lucide.createIcons();

// DOM Elements
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const uploadPlaceholder = document.getElementById('upload-placeholder');
const previewContainer = document.getElementById('preview-container');
const imagePreview = document.getElementById('image-preview');
const removeBtn = document.getElementById('remove-btn');
const analyzeBtn = document.getElementById('analyze-btn');
const uploadSection = document.getElementById('upload-section');
const loadingSection = document.getElementById('loading-section');
const reportSection = document.getElementById('report-section');
const resetBtn = document.getElementById('reset-btn');

// Settings Elements
const settingsBtn = document.getElementById('settings-btn');
const settingsModal = document.getElementById('settings-modal');
const closeModal = document.getElementById('close-modal');
const saveKeyBtn = document.getElementById('save-key-btn');
const apiKeyInput = document.getElementById('api-key');

// State
let currentImageBase64 = null;

// Event Listeners
dropZone.addEventListener('click', (e) => {
    if (e.target !== removeBtn && !previewContainer.contains(e.target)) {
        fileInput.click();
    }
});

fileInput.addEventListener('change', handleFileSelect);

// Drag & Drop
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-active');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-active');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-active');
    if (e.dataTransfer.files.length) {
        handleFile(e.dataTransfer.files[0]);
    }
});

removeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    resetUpload();
});

analyzeBtn.addEventListener('click', startAnalysis);
resetBtn.addEventListener('click', resetApp);

// Settings Events
settingsBtn.addEventListener('click', () => {
    apiKeyInput.value = localStorage.getItem('gemini_api_key') || '';
    settingsModal.classList.remove('hidden');
});

closeModal.addEventListener('click', () => {
    settingsModal.classList.add('hidden');
});

saveKeyBtn.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    if (key) {
        localStorage.setItem('gemini_api_key', key);
        settingsModal.classList.add('hidden');
        alert('تم حفظ المفتاح بنجاح!');
    } else {
        alert('الرجاء إدخال مفتاح صحيح');
    }
});

// Close modal on outside click
settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) {
        settingsModal.classList.add('hidden');
    }
});

// Functions
function handleFileSelect(e) {
    if (e.target.files.length) {
        handleFile(e.target.files[0]);
    }
}

function handleFile(file) {
    if (!file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        imagePreview.src = e.target.result;
        // Store base64 without the data prefix for API
        currentImageBase64 = e.target.result.split(',')[1];

        uploadPlaceholder.classList.add('hidden');
        previewContainer.classList.remove('hidden');
        analyzeBtn.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
}

function resetUpload() {
    fileInput.value = '';
    imagePreview.src = '';
    currentImageBase64 = null;
    uploadPlaceholder.classList.remove('hidden');
    previewContainer.classList.add('hidden');
    analyzeBtn.classList.add('hidden');
}

async function startAnalysis() {
    const apiKey = localStorage.getItem('gemini_api_key');

    if (!apiKey) {
        alert('الرجاء إدخال مفتاح API أولاً من الإعدادات (أيقونة الترس في الأعلى)');
        settingsBtn.click();
        return;
    }

    uploadSection.classList.add('hidden');
    loadingSection.classList.remove('hidden');

    try {
        const data = await callGeminiAPI(apiKey, currentImageBase64);
        showReport(data);
    } catch (error) {
        console.error('Error:', error);
        alert('حدث خطأ أثناء التحليل: ' + error.message);
        loadingSection.classList.add('hidden');
        uploadSection.classList.remove('hidden');
    }
}

async function callGeminiAPI(key, imageBase64) {
    const url = `https://generativelanguage.googleapis.com/v1/models/gemini-pro-vision:generateContent?key=${key}`;

    const prompt = `
    Analyze this plant image and provide a care guide in JSON format.
    Respond ONLY with raw JSON, no markdown formatting.
    The JSON structure must be exactly:
    {
        "name": "Arabic Name (English Name)",
        "scientificName": "Scientific Name",
        "description": "Brief description in Arabic (2-3 sentences)",
        "water": "Watering instructions in Arabic",
        "light": "Light requirements in Arabic",
        "env": "Temperature/Humidity requirements in Arabic",
        "tips": ["Tip 1 in Arabic", "Tip 2 in Arabic", "Tip 3 in Arabic"]
    }
    `;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            contents: [{
                parts: [
                    { text: prompt },
                    { inline_data: { mime_type: "image/jpeg", data: imageBase64 } }
                ]
            }]
        })
    });

    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || 'Failed to fetch from Gemini API');
    }

    const result = await response.json();
    const text = result.candidates[0].content.parts[0].text;

    // Clean up markdown code blocks if present
    const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(jsonString);
}

function showReport(data) {
    loadingSection.classList.add('hidden');
    reportSection.classList.remove('hidden');

    // Fill Data
    document.getElementById('plant-name').textContent = data.name;
    document.getElementById('scientific-name').textContent = data.scientificName;
    document.getElementById('plant-desc').textContent = data.description;
    document.getElementById('water-info').textContent = data.water;
    document.getElementById('light-info').textContent = data.light;
    document.getElementById('env-info').textContent = data.env;

    const tipsList = document.getElementById('tips-list');
    tipsList.innerHTML = data.tips.map(tip => `<li>${tip}</li>`).join('');

    // Re-initialize icons
    lucide.createIcons();
}

function resetApp() {
    reportSection.classList.add('hidden');
    uploadSection.classList.remove('hidden');
    resetUpload();
}
