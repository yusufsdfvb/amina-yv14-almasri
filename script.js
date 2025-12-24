// =====================
// Results Page JavaScript - Real Data Edition
// =====================

// =====================
// Global State Management
// =====================
const AppState = {
    pollId: null,
    pollData: null,
    currentSort: 'votes-desc'
};

// =====================
// DOM Elements Cache
// =====================
const elements = {
    // Main elements
    resultsSection: document.getElementById('resultsSection'),
    emptyState: document.getElementById('emptyState'),
    loadingSpinner: document.getElementById('loadingSpinner'),
    loadingOverlay: document.getElementById('loadingOverlay'),
    headerTitle: document.querySelector('.header-content h1'),

    // Notification
    notification: document.getElementById('notification'),
    notificationText: document.getElementById('notificationText'),
    notificationClose: document.getElementById('notificationClose'),

    // Statistics
    totalResults: document.getElementById('totalResults'),
    leadingOption: document.getElementById('leadingOption'),
    activeUsers: document.getElementById('activeUsers'),

    // Progress Bars
    totalProgress: document.getElementById('totalProgress'),
    successProgress: document.getElementById('successProgress'),
    usersProgress: document.getElementById('usersProgress'),

    // Buttons
    exportPdfBtn: document.getElementById('exportPdfBtn'),
    printBtn: document.getElementById('printBtn'),
    refreshBtn: document.getElementById('refreshBtnHeader'),
    shareBtn: document.getElementById('shareBtn'),
    resetBtn: document.getElementById('resetBtn'),

    // Table
    resultsTableBody: document.getElementById('resultsTableBody'),
    resultsCount: document.getElementById('resultsCount'),

    // Charts
    chartsSection: document.getElementById('dashboardGrid')
};

// =====================
// Utility Functions
// =====================

function showLoading() {
    if (elements.loadingSpinner) elements.loadingSpinner.style.display = 'block';
    if (elements.loadingOverlay) elements.loadingOverlay.style.display = 'block';
}

function hideLoading() {
    if (elements.loadingSpinner) elements.loadingSpinner.style.display = 'none';
    if (elements.loadingOverlay) elements.loadingOverlay.style.display = 'none';
}

function showNotification(message, type = 'success', duration = 5000) {
    if (!elements.notification || !elements.notificationText) return;

    elements.notificationText.textContent = message;
    elements.notification.className = `notification ${type} show`;
    setTimeout(() => {
        elements.notification.className = 'notification';
    }, duration);
}

function getQueryParam(param) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(param);
}

// =====================
// Main Logic
// =====================

function init() {
    // 1. Get Poll ID from URL
    const pollId = getQueryParam('poll');

    if (!pollId) {
        showEmptyState('لم يتم تحديد تصويت للعرض. يرجى فتح النتائج من صفحة التصويت.');
        return;
    }

    AppState.pollId = pollId;
    loadPollData();
}

function loadPollData() {
    showLoading();

    setTimeout(() => {
        try {
            // 2. Fetch from localStorage
            const polls = JSON.parse(localStorage.getItem('yusvote_polls') || '{}');
            const poll = polls[AppState.pollId];

            if (!poll) {
                showEmptyState('التصويت غير موجود أو تم حذفه.');
                hideLoading();
                return;
            }

            AppState.pollData = poll;
            renderDashboard();
            hideLoading();
            showNotification('تم تحديث البيانات بنجاح', 'success');

        } catch (error) {
            console.error('Data Load Error:', error);
            showEmptyState('حدث خطأ أثناء تحميل البيانات');
            hideLoading();
        }
    }, 500);
}

function renderDashboard() {
    const poll = AppState.pollData;

    // Update Header
    if (elements.headerTitle) elements.headerTitle.textContent = `نتائج: ${poll.title}`;

    // 1. Calculate Stats
    const totalVotes = poll.totalVotes || 0;

    // Participants: Calculated as unique users who voted
    // In app.js, votedUsers is an array of IDs.
    const participants = poll.votedUsers ? poll.votedUsers.length : 0;

    // Leading Option Calculation
    let leadingOption = null;
    let maxVotes = -1;
    poll.options.forEach(opt => {
        if (opt.votes > maxVotes) {
            maxVotes = opt.votes;
            leadingOption = opt;
        }
    });

    const leadingPercentage = totalVotes > 0 ? Math.round((maxVotes / totalVotes) * 100) : 0;

    // 2. Update Stats Cards
    // Card 1: Total Results (Votes)
    if (elements.totalResults) elements.totalResults.textContent = totalVotes;
    if (elements.totalProgress) elements.totalProgress.style.width = '100%';

    // Card 2: Leading Option
    if (elements.leadingOption) {
        const leadingStatsEl = document.getElementById('leadingOptionStats');
        const leadingProgress = document.getElementById('successProgress');

        if (leadingOption) {
            elements.leadingOption.textContent = leadingOption.label;
            elements.leadingOption.title = leadingOption.label;

            if (leadingStatsEl) {
                leadingStatsEl.textContent = `${maxVotes} صوت (${leadingPercentage}%)`;
            }
        } else {
            elements.leadingOption.textContent = '-';
            if (leadingStatsEl) leadingStatsEl.textContent = 'لا توجد نتائج';
        }

        if (leadingProgress) leadingProgress.style.width = `${leadingPercentage}%`;
    }

    // Card 3: Active Users (Participants)
    if (elements.activeUsers) elements.activeUsers.textContent = participants;
    if (elements.usersProgress) {
        // Visual ref: maybe relative to totalVotes? (1 vote per user usually)
        elements.usersProgress.style.width = totalVotes > 0 ? '100%' : '0%';
    }

    // 3. Show Dashboard
    if (elements.resultsSection) elements.resultsSection.classList.remove('hidden');
    if (elements.emptyState) {
        elements.emptyState.style.display = 'none'; // Ensure explicit hide
        elements.emptyState.classList.add('hidden');
    }

    // 4. Populate Table
    populateTable(poll.options, totalVotes);

    // 5. Check Low Data Condition
    if (participants < 1) { // e.g. 0 participants
        handleInsufficientData();
    } else {
        // Enable Charts
        if (elements.chartsSection) {
            elements.chartsSection.style.display = 'grid'; // Restore grid
            elements.chartsSection.style.opacity = '1';
            elements.chartsSection.style.pointerEvents = 'auto';
        }
        initializeCharts(poll.options, totalVotes);
    }
}

function populateTable(options, totalVotes) {
    if (!elements.resultsTableBody) return;
    elements.resultsTableBody.innerHTML = '';

    // Sort options by votes (descending)
    const sortedOptions = [...options].sort((a, b) => b.votes - a.votes);

    if (elements.resultsCount) {
        elements.resultsCount.textContent = `${options.length} خيار`;
    }

    sortedOptions.forEach((opt, index) => {
        const percentage = totalVotes > 0 ? ((opt.votes / totalVotes) * 100).toFixed(1) : 0;
        const row = document.createElement('tr');

        let statusBadge = '';
        if (opt.votes > 0 && index === 0) statusBadge = '<span class="badge badge-success">المتصدر</span>';
        else if (opt.votes === 0) statusBadge = '<span class="badge badge-warning">لا توجد أصوات</span>';
        else statusBadge = '<span class="badge badge-info">نشط</span>';

        // Assuming fixed color palette used in app.js or generating one
        const colors = ['#00ff88', '#00eaff', '#6a00ff', '#ff0080', '#ffaa00', '#ff4444'];
        const barColor = colors[index % colors.length];

        row.innerHTML = `
            <td>${index + 1}</td>
            <td class="font-bold">${opt.label}</td>
            <td>${opt.votes}</td>
            <td>
                <div class="flex-center gap-sm" style="justify-content: flex-start;">
                    <div class="progress" style="width: 100px; height: 6px; background: rgba(255,255,255,0.1);">
                        <div class="progress-bar" style="width: ${percentage}%; background: ${barColor};"></div>
                    </div>
                    <span>${percentage}%</span>
                </div>
            </td>
            <td>${statusBadge}</td>
        `;
        elements.resultsTableBody.appendChild(row);
    });
}

function handleInsufficientData() {
    showNotification('حالة اختبار داخلي: لا توجد بيانات كافية لعرض الرسوم البيانية', 'warning', 6000);

    // Hide Charts
    if (elements.chartsSection) {
        // Option 1: Hide completely
        // elements.chartsSection.style.display = 'none';

        // Option 2: Opacity and disable (as per prompt "disable or hide")
        elements.chartsSection.style.opacity = '0.3';
        elements.chartsSection.style.pointerEvents = 'none';
    }

    // Destroy charts
    if (window.resultsChartInstance) window.resultsChartInstance.destroy();
    if (window.trendsChartInstance) window.trendsChartInstance.destroy();
}

function initializeCharts(options, totalVotes) {
    if (totalVotes === 0) {
        handleInsufficientData();
        return;
    }

    Chart.defaults.color = '#a8b8cc';
    Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.1)';
    Chart.defaults.font.family = 'Cairo';

    const labels = options.map(o => o.label);
    const data = options.map(o => o.votes);
    const backgroundColors = [
        '#00ff88', '#00eaff', '#6a00ff', '#ff0080', '#ffaa00', '#ff4444',
        '#00ff88', '#00eaff', '#6a00ff', '#ff0080', '#ffaa00', '#ff4444' // Repeat if many options
    ];

    // 1. Distribution Chart (Doughnut)
    const ctxResults = document.getElementById('resultsChart');
    if (ctxResults) {
        if (window.resultsChartInstance) window.resultsChartInstance.destroy();

        // Generate Gradients
        const ctx = ctxResults.getContext('2d');
        const gradients = backgroundColors.map(c => {
            const gradient = ctx.createLinearGradient(0, 0, 0, 400);
            gradient.addColorStop(0, c);
            gradient.addColorStop(1, c + '44'); // Transparent version
            return gradient;
        });

        window.resultsChartInstance = new Chart(ctxResults, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: backgroundColors,
                    borderColor: '#1a1f3c', // Match background
                    borderWidth: 2,
                    hoverOffset: 15
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    animateScale: true,
                    animateRotate: true
                },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            font: { family: 'Cairo', size: 14 },
                            color: '#e2e8f0',
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        titleColor: '#00eaff',
                        bodyFont: { family: 'Cairo' },
                        titleFont: { family: 'Cairo', weight: 'bold' },
                        padding: 12,
                        cornerRadius: 8,
                        displayColors: true,
                        callbacks: {
                            label: function (context) {
                                const value = context.raw;
                                const percentage = Math.round((value / totalVotes) * 100) + '%';
                                return ` ${context.label}: ${value} صوت (${percentage})`;
                            }
                        }
                    }
                },
                cutout: '70%',
                layout: {
                    padding: 20
                }
            }
        });
    }

    // 2. Bar Chart (Replacing Trends)
    const ctxTrends = document.getElementById('trendsChart');
    if (ctxTrends) {
        if (window.trendsChartInstance) window.trendsChartInstance.destroy();

        const ctx2 = ctxTrends.getContext('2d');
        const barGradient = ctx2.createLinearGradient(0, 0, 400, 0);
        barGradient.addColorStop(0, '#00c6ff'); // Light Blue
        barGradient.addColorStop(1, '#0072ff'); // Dark Blue

        window.trendsChartInstance = new Chart(ctxTrends, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'عدد الأصوات',
                    data: data,
                    backgroundColor: barGradient,
                    borderRadius: 6,
                    barPercentage: 0.6,
                    categoryPercentage: 0.8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y', // Horizontal Bar
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        titleColor: '#00eaff',
                        bodyFont: { family: 'Cairo' },
                        callbacks: {
                            label: function (context) {
                                return ` الأصوات: ${context.raw}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(255, 255, 255, 0.05)',
                            drawBorder: false
                        },
                        ticks: {
                            stepSize: 1,
                            color: '#94a3b8',
                            font: { family: 'Cairo' }
                        }
                    },
                    y: {
                        grid: { display: false },
                        ticks: {
                            color: '#e2e8f0',
                            font: { family: 'Cairo', weight: 'bold' }
                        }
                    }
                }
            }
        });
    }
}

function showEmptyState(message) {
    if (elements.resultsSection) elements.resultsSection.classList.add('hidden');
    if (elements.emptyState) {
        elements.emptyState.style.display = 'flex';
        elements.emptyState.classList.remove('hidden');
        const desc = elements.emptyState.querySelector('.empty-state-description');
        if (desc) desc.textContent = message;
    }
}

// =====================
// 📄 PDF EXPORT LOGIC
// =====================
async function exportToPDF() {
    const { jsPDF } = window.jspdf;
    const section = document.getElementById('resultsSection');

    showLoading();
    showNotification('جاري تجهيز ملف PDF...', 'info');

    try {
        // Optimization for PDF capture
        const canvas = await html2canvas(section, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#02040d', // Match theme background
            logging: false
        });

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'px',
            format: [canvas.width, canvas.height]
        });

        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save(`YusVote_Results_${AppState.pollId}.pdf`);

        showNotification('تم تصدير PDF بنجاح', 'success');
    } catch (error) {
        console.error('PDF Export Error:', error);
        showNotification('فشل تصدير ملف PDF', 'error');
    } finally {
        hideLoading();
    }
}

// =====================
// Event Listeners
// =====================
document.addEventListener('DOMContentLoaded', () => {
    init();

    // PDF Export
    if (elements.exportPdfBtn) {
        elements.exportPdfBtn.addEventListener('click', exportToPDF);
    }

    // Reset Results
    if (elements.resetBtn) {
        elements.resetBtn.addEventListener('click', () => {
            if (confirm('هل أنت متأكد من حذف جميع النتائج لهذا التصويت؟ لا يمكن التراجع عن هذا الإجراء.')) {
                const polls = JSON.parse(localStorage.getItem('yusvote_polls') || '{}');
                if (polls[AppState.pollId]) {
                    polls[AppState.pollId].totalVotes = 0;
                    polls[AppState.pollId].options.forEach(o => o.votes = 0);
                    polls[AppState.pollId].votedUsers = [];

                    localStorage.setItem('yusvote_polls', JSON.stringify(polls));
                    AppState.pollData = polls[AppState.pollId];
                    renderDashboard();
                    showNotification('تم حذف النتائج بنجاح', 'success');
                }
            }
        });
    }

    // Refresh
    if (elements.refreshBtn) {
        elements.refreshBtn.addEventListener('click', loadPollData);
    }

    // Notification close
    if (elements.notificationClose) {
        elements.notificationClose.addEventListener('click', () => {
            elements.notification.classList.remove('show');
        });
    }

    // Print
    if (elements.printBtn) {
        elements.printBtn.addEventListener('click', () => window.print());
    }

    // Share
    if (elements.shareBtn) {
        elements.shareBtn.addEventListener('click', () => {
            const url = window.location.href;
            navigator.clipboard.writeText(url).then(() => {
                showNotification('تم نسخ رابط النتائج');
            });
        });
    }
});
