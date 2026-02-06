// ===================================
// DASHBOARD DE ANÁLISIS DE FILTROS
// Universidad de Oriente
// ===================================

// Elementos del DOM - Controles
const cutoffFreqSlider = document.getElementById('cutoffFreq');
const freqDisplay = document.getElementById('freqDisplay');
const filterTypeSelect = document.getElementById('filterType');
const filterOrderSelect = document.getElementById('filterOrder');
const approximationRadios = document.getElementsByName('approximation');

// Elementos del DOM - Canvas
const magnitudeCanvas = document.getElementById('magnitudeCanvas');
const phaseCanvas = document.getElementById('phaseCanvas');
const magnitudeCtx = magnitudeCanvas.getContext('2d');
const phaseCtx = phaseCanvas.getContext('2d');

// ===================================
// GENERACIÓN DE ARRAY DE FRECUENCIAS
// ===================================
function generateFrequencyArray(fMin, fMax, numPoints) {
    const frequencies = [];
    const logMin = Math.log10(fMin);
    const logMax = Math.log10(fMax);
    const step = (logMax - logMin) / (numPoints - 1);
    
    for (let i = 0; i < numPoints; i++) {
        const logFreq = logMin + (i * step);
        frequencies.push(Math.pow(10, logFreq));
    }
    
    return frequencies;
}

// ===================================
// CÁLCULO DE RESPUESTA DE FILTROS
// ===================================
function calculateFilterResponse(filterType, order, approximation, fc, frequency) {
    let magnitude = 0;
    let phase = 0;
    
    const n = parseInt(order);
    const ratio = frequency / fc;
    
    if (approximation === 'butterworth') {
        switch (filterType) {
            case 'lowpass':
                const denomLow = Math.sqrt(1 + Math.pow(ratio, 2 * n));
                magnitude = 1 / denomLow;
                phase = -n * Math.atan(ratio);
                break;
                
            case 'highpass':
                const denomHigh = Math.sqrt(1 + Math.pow(ratio, 2 * n));
                magnitude = Math.pow(ratio, n) / denomHigh;
                phase = (Math.PI / 2) * n - n * Math.atan(ratio);
                break;
                
            case 'bandpass':
                const fc1 = fc / Math.sqrt(2);
                const fc2 = fc * Math.sqrt(2);
                const ratio1 = frequency / fc1;
                const ratio2 = frequency / fc2;
                
                const magHigh = Math.pow(ratio1, n) / Math.sqrt(1 + Math.pow(ratio1, 2 * n));
                const magLow = 1 / Math.sqrt(1 + Math.pow(ratio2, 2 * n));
                magnitude = magHigh * magLow;
                
                phase = (Math.PI / 2) * n - n * Math.atan(ratio1) - n * Math.atan(ratio2);
                break;
                
            case 'bandstop':
                const Q = 10;
                const delta = frequency / fc - fc / frequency;
                const denomNotch = Math.sqrt(1 + Math.pow(Q * delta, 2 * n));
                magnitude = 1 / denomNotch;
                
                phase = -n * Math.atan(Q * delta);
                break;
        }
        
    } else if (approximation === 'chebyshev') {
        const epsilon = 0.5;
        
        switch (filterType) {
            case 'lowpass':
                const chebyTerm = 1 + Math.pow(epsilon * ratio, 2 * n);
                magnitude = 1 / Math.sqrt(chebyTerm);
                phase = -n * Math.atan(epsilon * ratio);
                break;
                
            case 'highpass':
                const chebyTermHigh = 1 + Math.pow(epsilon / ratio, 2 * n);
                magnitude = 1 / Math.sqrt(chebyTermHigh);
                phase = (Math.PI / 2) * n - n * Math.atan(epsilon / ratio);
                break;
                
            case 'bandpass':
            case 'bandstop':
                return calculateFilterResponse(filterType, order, 'butterworth', fc, frequency);
        }
    }
    
    const magnitudeDB = 20 * Math.log10(Math.abs(magnitude));
    const phaseDegrees = (phase * 180) / Math.PI;
    
    return {
        magnitudeDB: magnitudeDB,
        phase: phaseDegrees
    };
}

// ===================================
// OBTENER CONFIGURACIÓN ACTUAL
// ===================================
function getCurrentFilterConfig() {
    const filterType = filterTypeSelect.value;
    const order = filterOrderSelect.value;
    
    let approximation = 'butterworth';
    for (const radio of approximationRadios) {
        if (radio.checked) {
            approximation = radio.value;
            break;
        }
    }
    
    const logValue = parseFloat(cutoffFreqSlider.value);
    const fc = logToFreq(logValue);
    
    return {
        filterType,
        order,
        approximation,
        fc
    };
}

// ===================================
// CALCULAR DATOS PARA GRÁFICAS
// ===================================
function calculateChartData() {
    const config = getCurrentFilterConfig();
    const frequencies = generateFrequencyArray(10, 1000000, 200);
    
    const magnitudeData = [];
    const phaseData = [];
    
    for (const freq of frequencies) {
        const response = calculateFilterResponse(
            config.filterType,
            config.order,
            config.approximation,
            config.fc,
            freq
        );
        
        magnitudeData.push({
            frequency: freq,
            value: response.magnitudeDB
        });
        
        phaseData.push({
            frequency: freq,
            value: response.phase
        });
    }
    
    return {
        frequencies,
        magnitude: magnitudeData,
        phase: phaseData,
        config
    };
}

// ===================================
// ACTUALIZAR GRÁFICAS
// ===================================
function updateCharts() {
    const data = calculateChartData();
    
    drawMagnitudeChart(data);
    drawPhaseChart(data);
}

// ===================================
// FUNCIONES DE DIBUJO - GRÁFICA DE MAGNITUD
// ===================================
function drawMagnitudeChart(data) {
    const canvas = magnitudeCanvas;
    const ctx = magnitudeCtx;
    
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    
    const margin = {
        top: 20,
        right: 40,
        bottom: 50,
        left: 60
    };
    
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;
    
    ctx.fillStyle = '#0f0f1e';
    ctx.fillRect(0, 0, width, height);
    
    const fMin = 10;
    const fMax = 1000000;
    const logFMin = Math.log10(fMin);
    const logFMax = Math.log10(fMax);
    
    const magMin = -80;
    const magMax = 10;
    
    function freqToX(freq) {
        const logFreq = Math.log10(freq);
        return margin.left + ((logFreq - logFMin) / (logFMax - logFMin)) * chartWidth;
    }
    
    function magToY(mag) {
        return margin.top + chartHeight - ((mag - magMin) / (magMax - magMin)) * chartHeight;
    }
    
    ctx.strokeStyle = '#333344';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);
    
    for (let logF = 1; logF <= 6; logF++) {
        const freq = Math.pow(10, logF);
        const x = freqToX(freq);
        
        ctx.beginPath();
        ctx.moveTo(x, margin.top);
        ctx.lineTo(x, height - margin.bottom);
        ctx.stroke();
        
        ctx.fillStyle = '#ffffff';
        ctx.font = '12px Inter';
        ctx.textAlign = 'center';
        const label = formatFrequency(freq);
        ctx.fillText(label, x, height - margin.bottom + 20);
    }
    
    for (let mag = magMin; mag <= magMax; mag += 10) {
        const y = magToY(mag);
        
        ctx.strokeStyle = mag === 0 ? '#444466' : '#333344';
        ctx.lineWidth = mag === 0 ? 1.5 : 1;
        
        ctx.beginPath();
        ctx.moveTo(margin.left, y);
        ctx.lineTo(width - margin.right, y);
        ctx.stroke();
        
        ctx.fillStyle = '#ffffff';
        ctx.font = '11px Inter';
        ctx.textAlign = 'right';
        ctx.fillText(mag + ' dB', margin.left - 10, y + 4);
    }
    
    const y3dB = magToY(-3);
    ctx.strokeStyle = '#ff9500';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(margin.left, y3dB);
    ctx.lineTo(width - margin.right, y3dB);
    ctx.stroke();
    
    ctx.fillStyle = '#ff9500';
    ctx.font = 'bold 11px Inter';
    ctx.textAlign = 'right';
    ctx.fillText('-3dB', margin.left - 10, y3dB + 4);
    
    ctx.setLineDash([]);
    ctx.strokeStyle = '#00fff5';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    
    let firstPoint = true;
    for (const point of data.magnitude) {
        const x = freqToX(point.frequency);
        const y = magToY(point.value);
        
        if (firstPoint) {
            ctx.moveTo(x, y);
            firstPoint = false;
        } else {
            ctx.lineTo(x, y);
        }
    }
    ctx.stroke();
    
    const xCutoff = freqToX(data.config.fc);
    const yCutoff = magToY(-3);
    
    ctx.fillStyle = '#00fff5';
    ctx.beginPath();
    ctx.arc(xCutoff, yCutoff, 5, 0, 2 * Math.PI);
    ctx.fill();
    
    ctx.strokeStyle = '#00fff5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(xCutoff, yCutoff, 8, 0, 2 * Math.PI);
    ctx.stroke();
    
    ctx.fillStyle = '#00fff5';
    ctx.font = 'bold 12px Inter';
    ctx.textAlign = 'center';
    ctx.fillText('fc = ' + formatFrequency(data.config.fc), xCutoff, yCutoff - 15);
    
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top);
    ctx.lineTo(margin.left, height - margin.bottom);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(margin.left, height - margin.bottom);
    ctx.lineTo(width - margin.right, height - margin.bottom);
    ctx.stroke();
}

// ===================================
// FUNCIONES DE DIBUJO - GRÁFICA DE FASE
// ===================================
function drawPhaseChart(data) {
    const canvas = phaseCanvas;
    const ctx = phaseCtx;
    
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    
    const margin = {
        top: 20,
        right: 40,
        bottom: 50,
        left: 60
    };
    
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;
    
    ctx.fillStyle = '#0f0f1e';
    ctx.fillRect(0, 0, width, height);
    
    const fMin = 10;
    const fMax = 1000000;
    const logFMin = Math.log10(fMin);
    const logFMax = Math.log10(fMax);
    
    const phaseMin = -180;
    const phaseMax = 180;
    
    function freqToX(freq) {
        const logFreq = Math.log10(freq);
        return margin.left + ((logFreq - logFMin) / (logFMax - logFMin)) * chartWidth;
    }
    
    function phaseToY(phase) {
        return margin.top + chartHeight - ((phase - phaseMin) / (phaseMax - phaseMin)) * chartHeight;
    }
    
    ctx.strokeStyle = '#333344';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);
    
    for (let logF = 1; logF <= 6; logF++) {
        const freq = Math.pow(10, logF);
        const x = freqToX(freq);
        
        ctx.beginPath();
        ctx.moveTo(x, margin.top);
        ctx.lineTo(x, height - margin.bottom);
        ctx.stroke();
        
        ctx.fillStyle = '#ffffff';
        ctx.font = '12px Inter';
        ctx.textAlign = 'center';
        const label = formatFrequency(freq);
        ctx.fillText(label, x, height - margin.bottom + 20);
    }
    
    for (let phase = phaseMin; phase <= phaseMax; phase += 45) {
        const y = phaseToY(phase);
        
        ctx.strokeStyle = phase === 0 ? '#444466' : '#333344';
        ctx.lineWidth = phase === 0 ? 1.5 : 1;
        
        ctx.beginPath();
        ctx.moveTo(margin.left, y);
        ctx.lineTo(width - margin.right, y);
        ctx.stroke();
        
        ctx.fillStyle = '#ffffff';
        ctx.font = '11px Inter';
        ctx.textAlign = 'right';
        ctx.fillText(phase + '°', margin.left - 10, y + 4);
    }
    
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ff006e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    
    let firstPoint = true;
    for (const point of data.phase) {
        const x = freqToX(point.frequency);
        const y = phaseToY(point.value);
        
        if (firstPoint) {
            ctx.moveTo(x, y);
            firstPoint = false;
        } else {
            ctx.lineTo(x, y);
        }
    }
    ctx.stroke();
    
    const xCutoff = freqToX(data.config.fc);
    
    let phaseCutoff = 0;
    for (let i = 0; i < data.phase.length; i++) {
        if (data.phase[i].frequency >= data.config.fc) {
            phaseCutoff = data.phase[i].value;
            break;
        }
    }
    
    const yCutoff = phaseToY(phaseCutoff);
    
    ctx.fillStyle = '#ff006e';
    ctx.beginPath();
    ctx.arc(xCutoff, yCutoff, 5, 0, 2 * Math.PI);
    ctx.fill();
    
    ctx.strokeStyle = '#ff006e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(xCutoff, yCutoff, 8, 0, 2 * Math.PI);
    ctx.stroke();
    
    ctx.fillStyle = '#ff006e';
    ctx.font = 'bold 12px Inter';
    ctx.textAlign = 'center';
    ctx.fillText('fc', xCutoff, yCutoff - 15);
    
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top);
    ctx.lineTo(margin.left, height - margin.bottom);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(margin.left, height - margin.bottom);
    ctx.lineTo(width - margin.right, height - margin.bottom);
    ctx.stroke();
}

// ===================================
// CONFIGURACIÓN DE CANVAS
// ===================================
function setupCanvas(canvas, ctx) {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    
    ctx.scale(dpr, dpr);
    
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    
    ctx.fillStyle = '#0f0f1e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// ===================================
// CONVERSIÓN LOGARÍTMICA DE FRECUENCIA
// ===================================
function logToFreq(logValue) {
    return Math.pow(10, logValue);
}

function formatFrequency(freq) {
    if (freq >= 1000000) {
        return (freq / 1000000).toFixed(2) + ' MHz';
    } else if (freq >= 1000) {
        return (freq / 1000).toFixed(2) + ' kHz';
    }
    return freq.toFixed(0) + ' Hz';
}

function updateFrequencyDisplay() {
    const logValue = parseFloat(cutoffFreqSlider.value);
    const frequency = logToFreq(logValue);
    
    if (freqDisplay) {
        freqDisplay.textContent = formatFrequency(frequency);
    }
    
    cutoffFreqSlider.setAttribute('aria-valuenow', frequency.toFixed(0));
    cutoffFreqSlider.setAttribute('aria-valuetext', formatFrequency(frequency));
    
    const min = parseFloat(cutoffFreqSlider.min);
    const max = parseFloat(cutoffFreqSlider.max);
    const percentage = ((logValue - min) / (max - min)) * 100;
    
    cutoffFreqSlider.style.background = `linear-gradient(to right, var(--cyan) 0%, var(--cyan) ${percentage}%, var(--border-color) ${percentage}%, var(--border-color) 100%)`;
    
    updateCharts();
    saveConfiguration();
}

// ===================================
// INICIALIZACIÓN DE CANVAS
// ===================================
function initializeCanvases() {
    setupCanvas(magnitudeCanvas, magnitudeCtx);
    setupCanvas(phaseCanvas, phaseCtx);
}

// ===================================
// MANEJO DE REDIMENSIONAMIENTO
// ===================================
window.addEventListener('resize', () => {
    initializeCanvases();
    updateCharts();
});

// ===================================
// EXPORTACIÓN A CSV
// ===================================
function exportToCSV() {
    const exportBtn = document.getElementById('exportBtn');
    const data = calculateChartData();
    
    let csvContent = "Frecuencia (Hz),Magnitud (dB),Fase (grados)\n";
    
    for (let i = 0; i < data.frequencies.length; i++) {
        const freq = data.frequencies[i].toFixed(2);
        const mag = data.magnitude[i].value.toFixed(4);
        const phase = data.phase[i].value.toFixed(4);
        
        csvContent += `${freq},${mag},${phase}\n`;
    }
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const filterType = data.config.filterType;
    const order = data.config.order;
    const filename = `filtro_${filterType}_orden${order}_${timestamp}.csv`;
    
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 100);
    
    showExportFeedback(exportBtn);
    
    console.log(`CSV exportado: ${filename}`);
}

function showExportFeedback(button) {
    const originalText = button.innerHTML;
    const originalStyle = button.style.background;
    
    button.style.background = 'linear-gradient(135deg, #00ff88 0%, #00cc66 100%)';
    button.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M13.333 4L6 11.333 2.667 8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        ¡Exportado!
    `;
    
    setTimeout(() => {
        button.style.background = originalStyle;
        button.innerHTML = originalText;
    }, 1500);
}

// ===================================
// PRESETS DE CONFIGURACIÓN
// ===================================
const presets = {
    audio: {
        filterType: 'lowpass',
        cutoffFreq: 3,
        order: '2',
        approximation: 'butterworth'
    },
    rf: {
        filterType: 'bandpass',
        cutoffFreq: 4.699,
        order: '3',
        approximation: 'butterworth'
    },
    power: {
        filterType: 'lowpass',
        cutoffFreq: 2.778,
        order: '4',
        approximation: 'butterworth'
    }
};

function setupPresets() {
    const presetBtns = document.querySelectorAll('.preset-btn');
    
    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const presetName = btn.dataset.preset;
            applyPreset(presetName);
            
            presetBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            setTimeout(() => {
                btn.classList.remove('active');
            }, 2000);
        });
    });
}

function applyPreset(presetName) {
    const preset = presets[presetName];
    if (!preset) return;
    
    filterTypeSelect.value = preset.filterType;
    cutoffFreqSlider.value = preset.cutoffFreq;
    filterOrderSelect.value = preset.order;
    
    approximationRadios.forEach(radio => {
        radio.checked = radio.value === preset.approximation;
    });
    
    updateFrequencyDisplay();
    
    console.log(`Preset "${presetName}" aplicado:`, {
        tipo: preset.filterType,
        fc: formatFrequency(logToFreq(preset.cutoffFreq)),
        orden: preset.order
    });
}

// ===================================
// LOCALSTORAGE - PERSISTENCIA
// ===================================
function saveConfiguration() {
    const config = getCurrentFilterConfig();
    const configToSave = {
        ...config,
        cutoffFreqLog: parseFloat(cutoffFreqSlider.value)
    };
    
    try {
        localStorage.setItem('filterDashboardConfig', JSON.stringify(configToSave));
    } catch (e) {
        console.warn('No se pudo guardar en localStorage:', e);
    }
}

function loadConfiguration() {
    try {
        const saved = localStorage.getItem('filterDashboardConfig');
        if (saved) {
            const config = JSON.parse(saved);
            
            filterTypeSelect.value = config.filterType || 'lowpass';
            cutoffFreqSlider.value = config.cutoffFreqLog || 3;
            filterOrderSelect.value = config.order || '2';
            
            approximationRadios.forEach(radio => {
                radio.checked = radio.value === (config.approximation || 'butterworth');
            });
            
            return true;
        }
    } catch (e) {
        console.warn('No se pudo cargar configuración:', e);
    }
    return false;
}

// ===================================
// EVENT LISTENERS
// ===================================
cutoffFreqSlider.addEventListener('input', updateFrequencyDisplay);

filterTypeSelect.addEventListener('change', () => {
    updateCharts();
    saveConfiguration();
});

filterOrderSelect.addEventListener('change', () => {
    updateCharts();
    saveConfiguration();
});

approximationRadios.forEach(radio => {
    radio.addEventListener('change', () => {
        updateCharts();
        saveConfiguration();
    });
});

document.getElementById('exportBtn').addEventListener('click', exportToCSV);

// ===================================
// INICIALIZACIÓN
// ===================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('='.repeat(50));
    console.log('Dashboard de Análisis de Filtros - Iniciando...');
    
    loadConfiguration();
    setupPresets();
    initializeCanvases();
    updateFrequencyDisplay();
    
    console.log('✓ Sistema completamente inicializado');
    console.log('='.repeat(50));
});
