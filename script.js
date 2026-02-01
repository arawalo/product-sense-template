document.addEventListener('DOMContentLoaded', () => {
    // Auto-expand textarea logic
    const textareas = document.querySelectorAll('textarea.auto-expand');

    function resize() {
        this.style.height = 'auto'; // Reset height to recalculate
        this.style.height = this.scrollHeight + 'px';
    }

    textareas.forEach(textarea => {
        textarea.addEventListener('input', resize);
        // Initial resize for placeholder/content
        resize.call(textarea);
    });

    // Modal Logic
    function setupModalByScope(triggerId, modalId) {
        const modal = document.getElementById(modalId);
        const btn = document.getElementById(triggerId);
        const closeBtn = modal.querySelector('.close-btn');

        if (btn) {
            btn.onclick = () => modal.style.display = "block";
        }
        if (closeBtn) {
            closeBtn.onclick = () => modal.style.display = "none";
        }
        window.addEventListener('click', (e) => {
            if (e.target == modal) modal.style.display = "none";
        });
    }

    setupModalByScope("open-tips-btn", "tips-modal");
    setupModalByScope("open-seg-tips-btn", "seg-tips-modal");
    setupModalByScope("open-prob-tips-btn", "prob-tips-modal");

    // Mode Toggle Logic
    const modeSwitch = document.getElementById('mode-switch');
    if (modeSwitch) {
        modeSwitch.addEventListener('change', function () {
            if (this.checked) {
                document.body.classList.add('interview-mode');
            } else {
                document.body.classList.remove('interview-mode');
            }
        });
    }

    // Timer Logic
    let isTimerRunning = false;
    let totalSeconds = 0;
    let sectionTimers = {}; // Object to store seconds for each section
    let currentSection = null;
    let timerInterval = null;

    const totalTimerDisplay = document.getElementById('total-timer');
    const startBtn = document.getElementById('start-timer-btn');
    const stopBtn = document.getElementById('stop-timer-btn');
    const currentSectionNameDisplay = document.getElementById('current-section-name');
    const currentSectionTimerDisplay = document.getElementById('current-section-timer');

    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
        const secs = (seconds % 60).toString().padStart(2, '0');
        return `${mins}:${secs}`;
    }

    function updateDisplay() {
        totalTimerDisplay.textContent = formatTime(totalSeconds);

        if (currentSection) {
            currentSectionNameDisplay.textContent = currentSection;
            const sectionTime = sectionTimers[currentSection] || 0;
            currentSectionTimerDisplay.textContent = formatTime(sectionTime);
        } else {
            currentSectionNameDisplay.textContent = "Waiting...";
            currentSectionTimerDisplay.textContent = "00:00";
        }
    }

    function startTimer() {
        if (isTimerRunning) return;
        isTimerRunning = true;
        startBtn.disabled = true;
        stopBtn.disabled = false;
        startBtn.textContent = "Running...";

        timerInterval = setInterval(() => {
            totalSeconds++;

            if (currentSection) {
                if (!sectionTimers[currentSection]) {
                    sectionTimers[currentSection] = 0;
                }
                sectionTimers[currentSection]++;
            }

            updateDisplay();
        }, 1000);
    }

    function stopTimer() {
        isTimerRunning = false;
        clearInterval(timerInterval);
        startBtn.disabled = false;
        stopBtn.disabled = true;
        startBtn.textContent = "▶ Resume";
    }

    // End Interview Logic
    const endBtn = document.getElementById('end-interview-btn');
    const summaryModal = document.getElementById('summary-modal');
    const summaryContent = document.getElementById('summary-content');

    // Helper to close summary
    const closeSummaryBtn = document.getElementById('close-summary');
    if (closeSummaryBtn) {
        closeSummaryBtn.onclick = () => summaryModal.style.display = 'none';
    }

    if (endBtn) {
        endBtn.addEventListener('click', () => {
            stopTimer();

            // Generate Summary
            let summaryHTML = `<p><strong>Total Time:</strong> ${formatTime(totalSeconds)}</p>`;
            summaryHTML += `<h3>Section Breakdown:</h3><ul>`;

            for (const [section, seconds] of Object.entries(sectionTimers)) {
                if (seconds > 0) {
                    summaryHTML += `<li><strong>${section}:</strong> ${formatTime(seconds)}</li>`;
                }
            }
            summaryHTML += `</ul>`;

            if (Object.keys(sectionTimers).length === 0) {
                summaryHTML += `<p>No section activity recorded.</p>`;
            }

            summaryContent.innerHTML = summaryHTML;
            summaryModal.style.display = "block";
        });
    }

    if (startBtn && stopBtn) {
        startBtn.addEventListener('click', startTimer);
        stopBtn.addEventListener('click', stopTimer);
    }

    // PDF Export Logic
    const pdfBtn = document.getElementById('download-pdf-btn');
    if (pdfBtn) {
        pdfBtn.addEventListener('click', function () {
            // Options for html2pdf
            // We want to capture the .main-container.
            // But we need to make sure textareas show all their content.

            // 1. Temporarily expand all textareas to scrollHeight to show full text
            const textareas = document.querySelectorAll('textarea');
            const originalHeights = [];

            textareas.forEach((ta, index) => {
                originalHeights[index] = ta.style.height;
                ta.style.height = 'auto'; // Reset to measure
                ta.style.height = ta.scrollHeight + 'px'; // Set to full content height
            });

            // 2. Hide controls that shouldn't be in the PDF
            document.body.classList.add('pdf-generating');

            const element = document.querySelector('.main-container');
            const opt = {
                margin: [10, 10, 10, 10], // top, left, bottom, right
                filename: 'product-sense-interview.pdf',
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2, useCORS: true },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };

            // 3. Generate PDF
            html2pdf().set(opt).from(element).save().then(() => {
                // 4. Restore state
                textareas.forEach((ta, index) => {
                    ta.style.height = originalHeights[index];
                });
                document.body.classList.remove('pdf-generating');
            });
        });
    }

    // Section Tracking
    // Detect which section the user is working in based on input focus
    const inputElements = document.querySelectorAll('input, textarea, select');

    inputElements.forEach(el => {
        el.addEventListener('focus', () => {
            if (!isTimerRunning) return; // Only switch sections if timer is running? Or switch anyway? Let's switch anyway so it's ready.

            // Find closest section title
            const section = el.closest('.section') || el.closest('.question-box') || el.closest('.exist-new-box');
            let sectionName = "General";

            if (section) {
                const titleEl = section.querySelector('.section-title') || section.querySelector('.q-label') || section.querySelector('span');
                if (titleEl) {
                    sectionName = titleEl.textContent.trim();
                }
            }

            // Special case for Introduction/Questions if not in a .section
            if (el.classList.contains('q-input')) sectionName = "Interview Question";

            currentSection = sectionName;
            updateDisplay();
        });

        // Also trigger on input to be sure
        el.addEventListener('input', () => {
            // Find closest section title (duplicated logic for robustness)
            const section = el.closest('.section') || el.closest('.question-box') || el.closest('.exist-new-box');
            let sectionName = "General";
            if (section) {
                const titleEl = section.querySelector('.section-title') || section.querySelector('.q-label') || section.querySelector('span');
                if (titleEl) sectionName = titleEl.textContent.trim();
            }
            if (el.classList.contains('q-input')) sectionName = "Interview Question";

            if (currentSection !== sectionName) {
                currentSection = sectionName;
                updateDisplay();
            }
        });
    });
});
