// ===============================
// YusVote — Enhanced Professional Version
// ===============================

class YusVote {
    constructor() {
        this.init();
    }

    init() {
        this.currentPoll = null;
        this.isCreating = false;

        this.initDOM();
        this.initEventListeners();
        this.loadFromHash();
        this.initStats();

        // Show welcome notification
        setTimeout(() => {
            this.showNotification('مرحباً بك في YusVote!', 'success');
        }, 100);
    }

    initDOM() {
        // Cache DOM elements
        this.elements = {
            // Creator Section
            creatorCard: document.getElementById('creator'),
            pollTitle: document.getElementById('poll-title'),
            pollDesc: document.getElementById('poll-desc'),
            optionType: document.getElementById('option-type'),
            optionsList: document.getElementById('options-list'),
            newOption: document.getElementById('new-option'),
            addOptionBtn: document.getElementById('add-option'),
            endTime: document.getElementById('end-time'),
            pollPin: document.getElementById('poll-pin'),
            createBtn: document.getElementById('create'),
            clearFormBtn: document.getElementById('clear-form'),

            // Share Section
            shareArea: document.getElementById('share-area'),
            shareLink: document.getElementById('share-link'),
            qrImg: document.getElementById('qr-img'),
            copyLinkBtn: document.getElementById('copy-link'),
            whatsappBtn: document.getElementById('whatsapp'),
            telegramBtn: document.getElementById('telegram'),
            twitterBtn: document.getElementById('twitter'),
            downloadQrBtn: document.getElementById('download-qr'),

            // Voter Section
            voterCard: document.getElementById('voter'),
            vTitle: document.getElementById('v-title'),
            vDesc: document.getElementById('v-desc'),
            vOptions: document.getElementById('v-options'),
            voteBtn: document.getElementById('vote-btn'),
            vStatus: document.getElementById('v-status'),
            pollTimer: document.getElementById('poll-timer'),
            timeRemaining: document.getElementById('time-remaining'),
            countdown: document.getElementById('countdown'),

            // Results
            resultsBox: document.getElementById('results'),
            resultsList: document.getElementById('results-list'),
            viewResultsPageBtn: document.getElementById('view-results-page'),
            refreshResultsBtn: document.getElementById('refresh-results'),

            // Stats
            statsSection: document.getElementById('stats'),
            totalPolls: document.getElementById('total-polls'),
            totalVotes: document.getElementById('total-votes'),
            activePolls: document.getElementById('active-polls'),

            // PIN Modal
            pinModal: document.getElementById('pin-modal'),
            pinInput: document.getElementById('pin-input'),
            pinSubmit: document.getElementById('pin-submit'),
            pinCancel: document.getElementById('pin-cancel'),
            pinError: document.getElementById('pin-error'),

            // Loading
            loadingSpinner: document.getElementById('loading-spinner')
        };

        this.options = [];
        this.init3DEffects();
    }

    initEventListeners() {
        // Creator
        this.elements.addOptionBtn.addEventListener('click', () => this.addOption());
        this.elements.newOption.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addOption();
        });
        this.elements.createBtn.addEventListener('click', () => this.createPoll());
        this.elements.clearFormBtn.addEventListener('click', () => this.clearForm());

        // Share
        this.elements.copyLinkBtn.addEventListener('click', () => this.copyLink());
        this.elements.whatsappBtn.addEventListener('click', () => this.shareOnWhatsApp());
        this.elements.telegramBtn.addEventListener('click', () => this.shareOnTelegram());
        this.elements.twitterBtn.addEventListener('click', () => this.shareOnTwitter());
        this.elements.downloadQrBtn.addEventListener('click', () => this.downloadQR());

        // Voting
        this.elements.voteBtn.addEventListener('click', () => this.showPinModal());

        // PIN Modal
        this.elements.pinSubmit.addEventListener('click', () => this.submitVote());
        this.elements.pinCancel.addEventListener('click', () => this.hidePinModal());
        this.elements.pinInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.submitVote();
        });

        // Results
        this.elements.viewResultsPageBtn.addEventListener('click', () => this.openResultsPage());
        this.elements.refreshResultsBtn.addEventListener('click', () => this.refreshResults());

        // Global Events
        window.addEventListener('hashchange', () => this.loadFromHash());
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-option')) {
                this.removeOption(parseInt(e.target.dataset.index));
            }
        });
    }

    init3DEffects() {
        const tiltElements = document.querySelectorAll('[data-tilt]');
        tiltElements.forEach(el => {
            el.addEventListener('mousemove', (e) => {
                const rect = el.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width;
                const y = (e.clientY - rect.top) / rect.height;

                const rotateY = (x - 0.5) * 1;
                const rotateX = (0.5 - y) * 1;

                el.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
            });

            el.addEventListener('mouseleave', () => {
                el.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale3d(1, 1, 1)';
            });
        });
    }

    // ==================== NOTIFICATIONS ====================
    showNotification(message, type = 'success') {
        const container = document.getElementById('notification-container');
        const notif = document.createElement('div');
        notif.className = `notification ${type}`;
        notif.textContent = message;

        container.appendChild(notif);

        // Trigger animation
        setTimeout(() => notif.classList.add('show'), 10);

        // Remove after 3 seconds
        setTimeout(() => {
            notif.classList.remove('show');
            setTimeout(() => notif.remove(), 300);
        }, 3000);
    }

    showLoading(show) {
        this.elements.loadingSpinner.style.display = show ? 'block' : 'none';
    }

    // ==================== OPTIONS MANAGEMENT ====================
    addOption() {
        const value = this.elements.newOption.value.trim();
        if (!value) return;

        this.options.push(value);
        this.elements.newOption.value = '';
        this.renderOptions();
        this.elements.newOption.focus();
    }

    removeOption(index) {
        this.options.splice(index, 1);
        this.renderOptions();
    }

    renderOptions() {
        this.elements.optionsList.innerHTML = '';

        this.options.forEach((option, index) => {
            const optionElement = document.createElement('div');
            optionElement.className = 'option-item';
            optionElement.innerHTML = `
                <span class="option-number">${index + 1}</span>
                <input type="text" value="${option}" class="option-input" 
                       onchange="yusVote.updateOption(${index}, this.value)">
                <button type="button" class="remove-option small ghost" data-index="${index}">
                    <i class="fas fa-times"></i>
                </button>
            `;
            this.elements.optionsList.appendChild(optionElement);
        });

        // Add empty state if no options
        if (this.options.length === 0) {
            const emptyStateDiv = document.createElement('div');
            emptyStateDiv.className = 'empty-state';
            emptyStateDiv.innerHTML = `
                <i class="fas fa-list-ul"></i>
                <span>لا توجد خيارات مضافة بعد</span>
            `;
            this.elements.optionsList.appendChild(emptyStateDiv);
        }
    }

    updateOption(index, value) {
        this.options[index] = value.trim();
    }

    // ==================== POLL CREATION ====================
    async createPoll() {
        if (this.isCreating) return;

        const title = this.elements.pollTitle.value.trim();
        if (!title) {
            this.showNotification('يرجى إدخال سؤال التصويت', 'error');
            return;
        }

        if (this.options.length === 0) {
            this.showNotification('يرجى إضافة خيار واحد على الأقل', 'error');
            return;
        }

        this.isCreating = true;
        this.showLoading(true);

        try {
            const pollData = {
                id: this.generatePollId(),
                title: title,
                description: this.elements.pollDesc.value.trim(),
                type: this.elements.optionType.value,
                options: this.options.map((label, index) => ({
                    id: index,
                    label: label,
                    votes: 0
                })),
                settings: {
                    pin: this.elements.pollPin.value.trim() || null,
                    endTime: this.elements.endTime.value ? new Date(this.elements.endTime.value).toISOString() : null,
                    allowMultipleVotes: false,
                    showResults: true
                },
                createdAt: new Date().toISOString(),
                votedUsers: [],
                totalVotes: 0
            };

            // Save to localStorage
            this.savePoll(pollData);

            // Show share section
            this.showShareSection(pollData);

            this.showNotification('تم إنشاء التصويت بنجاح!', 'success');
            this.updateStats();

        } catch (error) {
            console.error('Error creating poll:', error);
            this.showNotification('حدث خطأ أثناء إنشاء التصويت', 'error');
        } finally {
            this.isCreating = false;
            this.showLoading(false);
        }
    }

    generatePollId() {
        return 'poll_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    savePoll(poll) {
        const polls = JSON.parse(localStorage.getItem('yusvote_polls') || '{}');
        polls[poll.id] = poll;
        localStorage.setItem('yusvote_polls', JSON.stringify(polls));
        localStorage.setItem('yusvote_last_poll', poll.id);
    }

    showShareSection(poll) {
        const url = `${window.location.origin}${window.location.pathname}#poll=${poll.id}`;

        this.elements.shareLink.textContent = url;
        this.elements.shareArea.classList.remove('hidden');

        // Generate QR Code
        this.generateQRCode(url);

        // Scroll to share section
        this.elements.shareArea.scrollIntoView({ behavior: 'smooth' });
    }

    generateQRCode(url) {
        // Clear previous QR
        this.elements.qrImg.src = '';

        // Use QR server API
        this.elements.qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&format=png&data=${encodeURIComponent(url)}&margin=10`;

        // Fallback to local QR generation
        this.elements.qrImg.onerror = () => {
            this.generateLocalQRCode(url);
        };
    }

    generateLocalQRCode(url) {
        // Simple fallback - in production, use a proper QR library
        const canvas = document.createElement('canvas');
        // ... QR generation logic would go here
        this.elements.qrImg.src = canvas.toDataURL();
    }

    // ==================== POLL LOADING ====================
    loadFromHash() {
        const hash = window.location.hash;
        if (!hash.startsWith('#poll=')) {
            this.showCreator();
            return;
        }

        const pollId = hash.replace('#poll=', '');
        this.loadPoll(pollId);
    }

    loadPoll(pollId) {
        const polls = JSON.parse(localStorage.getItem('yusvote_polls') || '{}');
        const poll = polls[pollId];

        if (!poll) {
            this.showNotification('التصويت غير موجود!', 'error');
            this.showCreator();
            return;
        }

        this.currentPoll = poll;
        this.showVoter();
        this.updatePollDisplay();
    }

    showCreator() {
        this.elements.creatorCard.classList.remove('hidden');
        this.elements.voterCard.classList.add('hidden');
        this.elements.statsSection.classList.remove('hidden');
    }

    showVoter() {
        this.elements.creatorCard.classList.add('hidden');
        this.elements.voterCard.classList.remove('hidden');
        this.elements.statsSection.classList.add('hidden');
    }

    updatePollDisplay() {
        if (!this.currentPoll) return;

        // Update title and description
        this.elements.vTitle.textContent = this.currentPoll.title;
        this.elements.vDesc.textContent = this.currentPoll.description || '';

        // Render options
        this.renderVotingOptions();

        // Update timer if exists
        this.updateTimer();

        // Show results if already voted or poll ended
        this.checkVotingStatus();
    }

    renderVotingOptions() {
        this.elements.vOptions.innerHTML = '';

        this.currentPoll.options.forEach((option, index) => {
            const optionElement = document.createElement('div');
            optionElement.className = 'voting-option';
            optionElement.innerHTML = `
                <input type="radio" name="voteOption" id="option_${index}" value="${index}" class="vote-radio">
                <label for="option_${index}" class="vote-label">
                    <span class="option-prefix">${this.getOptionPrefix(index)}</span>
                    <span class="option-text">${option.label}</span>
                </label>
            `;
            this.elements.vOptions.appendChild(optionElement);
        });
    }

    getOptionPrefix(index) {
        const type = this.currentPoll.type;
        switch (type) {
            case 'number': return `${index + 1}.`;
            case 'letter': return `${String.fromCharCode(65 + index)}.`;
            case 'emoji':
                const emojis = ['👍', '❤️', '⭐', '🔥', '🚀', '💡', '🎯', '🏆'];
                return emojis[index] || '•';
            default: return '•';
        }
    }

    // ==================== VOTING SYSTEM ====================
    showPinModal() {
        const selectedOption = document.querySelector('input[name="voteOption"]:checked');
        if (!selectedOption) {
            this.showNotification('يرجى اختيار خيار', 'error');
            return;
        }

        this.selectedOptionIndex = parseInt(selectedOption.value);

        // Check if PIN is required
        if (this.currentPoll.settings.pin) {
            this.elements.pinModal.classList.remove('hidden');
            this.elements.pinInput.focus();
        } else {
            this.submitVote();
        }
    }

    hidePinModal() {
        this.elements.pinModal.classList.add('hidden');
        this.elements.pinInput.value = '';
        this.elements.pinError.classList.add('hidden');
    }

    submitVote() {
        // Validate PIN if required
        if (this.currentPoll.settings.pin) {
            const enteredPin = this.elements.pinInput.value.trim();
            if (enteredPin !== this.currentPoll.settings.pin) {
                this.elements.pinError.classList.remove('hidden');
                return;
            }
            this.hidePinModal();
        }

        // Check if user already voted
        if (this.hasUserVoted()) {
            this.showNotification('لقد قمت بالتصويت مسبقاً!', 'warning');
            this.showResults();
            return;
        }

        // Record vote
        this.recordVote();
        this.showNotification('تم التصويت بنجاح!', 'success');
        this.showResults();
        this.updateStats();
    }

    hasUserVoted() {
        const voterId = this.getVoterId();
        return this.currentPoll.votedUsers.includes(voterId);
    }

    getVoterId() {
        let voterId = localStorage.getItem('yusvote_voter_id');
        if (!voterId) {
            voterId = 'voter_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('yusvote_voter_id', voterId);
        }
        return voterId;
    }

    recordVote() {
        const polls = JSON.parse(localStorage.getItem('yusvote_polls') || '{}');
        const poll = polls[this.currentPoll.id];

        // Update vote count
        poll.options[this.selectedOptionIndex].votes++;
        poll.totalVotes++;
        poll.votedUsers.push(this.getVoterId());

        // Save updated poll
        polls[this.currentPoll.id] = poll;
        localStorage.setItem('yusvote_polls', JSON.stringify(polls));

        // Update current poll
        this.currentPoll = poll;
    }

    // ==================== RESULTS SYSTEM ====================
    showResults() {
        this.elements.resultsBox.classList.remove('hidden');
        this.renderResults();
    }

    renderResults() {
        this.elements.resultsList.innerHTML = '';

        const totalVotes = this.currentPoll.totalVotes;

        this.currentPoll.options.forEach((option, index) => {
            const percentage = totalVotes > 0 ? Math.round((option.votes / totalVotes) * 100) : 0;

            // Plural form
            const votesText = option.votes === 1 ? 'صوت' : 'أصوات';

            const resultElement = document.createElement('div');
            resultElement.className = 'result-item';
            resultElement.innerHTML = `
                <div class="result-header">
                    <span class="result-label">${this.getOptionPrefix(index)} ${option.label}</span>
                    <span class="result-stats">${option.votes} ${votesText} (${percentage}%)</span>
                </div>
                <div class="result-bar">
                    <div class="result-fill" style="width: ${percentage}%"></div>
                </div>
            `;
            this.elements.resultsList.appendChild(resultElement);
        });

        // Add total votes summary
        const summaryElement = document.createElement('div');
        summaryElement.className = 'results-summary';
        summaryElement.innerHTML = `
            <div class="total-votes">
                <i class="fas fa-users"></i>
                <span>مجموع الأصوات:</span>
                <strong>${totalVotes}</strong>
            </div>
        `;
        this.elements.resultsList.appendChild(summaryElement);
    }

    refreshResults() {
        // Reload poll data
        const polls = JSON.parse(localStorage.getItem('yusvote_polls') || '{}');
        this.currentPoll = polls[this.currentPoll.id];
        this.renderResults();
        this.showNotification('تم تحديث النتائج', 'info');
    }

    // ==================== TIMER SYSTEM ====================
    updateTimer() {
        if (!this.currentPoll.settings.endTime) {
            this.elements.pollTimer.classList.add('hidden');
            return;
        }

        const endTime = new Date(this.currentPoll.settings.endTime);
        const now = new Date();

        if (now >= endTime) {
            this.elements.pollTimer.innerHTML = `<span>انتهى التصويت</span>`;
            this.elements.voteBtn.disabled = true;
            this.showResults();
            return;
        }

        this.elements.pollTimer.classList.remove('hidden');
        this.startCountdown(endTime);
    }

    startCountdown(endTime) {
        const updateCountdown = () => {
            const now = new Date();
            const timeLeft = endTime - now;

            if (timeLeft <= 0) {
                clearInterval(this.countdownInterval);
                this.updateTimer();
                return;
            }

            const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
            const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

            this.elements.countdown.textContent = `${days}ي ${hours}س ${minutes}د ${seconds}ث`;
        };

        updateCountdown();
        this.countdownInterval = setInterval(updateCountdown, 1000);
    }

    // ==================== SHARING SYSTEM ====================
    copyLink() {
        navigator.clipboard.writeText(this.elements.shareLink.textContent)
            .then(() => this.showNotification('تم نسخ الرابط!', 'success'))
            .catch(err => console.error('Copy failed:', err));
    }

    shareOnWhatsApp() {
        const url = encodeURIComponent(this.elements.shareLink.textContent);
        const text = encodeURIComponent(this.currentPoll?.title || 'شاهد هذا التصويت!');
        window.open(`https://wa.me/?text=${text}%20${url}`, '_blank');
    }

    shareOnTelegram() {
        const url = encodeURIComponent(this.elements.shareLink.textContent);
        const text = encodeURIComponent(this.currentPoll?.title || 'شاهد هذا التصويت!');
        window.open(`https://t.me/share/url?url=${url}&text=${text}`, '_blank');
    }

    shareOnTwitter() {
        const url = encodeURIComponent(this.elements.shareLink.textContent);
        const text = encodeURIComponent(this.currentPoll?.title || 'شاهد هذا التصويت!');
        window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank');
    }

    downloadQR() {
        const link = document.createElement('a');
        link.download = `yusvote_qr_${this.currentPoll?.id || 'poll'}.png`;
        link.href = this.elements.qrImg.src;
        link.click();
    }

    // ==================== UTILITIES ====================
    clearForm() {
        this.elements.pollTitle.value = '';
        this.elements.pollDesc.value = '';
        this.elements.newOption.value = '';
        this.elements.endTime.value = '';
        this.elements.pollPin.value = '';
        this.options = [];
        this.renderOptions();
        this.elements.shareArea.classList.add('hidden');

        this.showNotification('تم مسح النموذج', 'info');
    }

    openResultsPage() {
        if (!this.currentPoll) return;
        window.open(`results.html?poll=${this.currentPoll.id}`, '_blank');
    }

    checkVotingStatus() {
        if (this.hasUserVoted() || this.isPollEnded(this.currentPoll)) {
            this.showResults();
            this.elements.voteBtn.disabled = true;
        }
    }

    isPollEnded(poll) {
        if (!poll.settings.endTime) return false;
        return new Date() >= new Date(poll.settings.endTime);
    }

    // ==================== STATISTICS ====================
    initStats() {
        this.updateStats();
    }

    updateStats() {
        const polls = JSON.parse(localStorage.getItem('yusvote_polls') || '{}');
        const pollArray = Object.values(polls);

        this.elements.totalPolls.textContent = pollArray.length;
        this.elements.totalVotes.textContent = pollArray.reduce((sum, poll) => sum + poll.totalVotes, 0);
        this.elements.activePolls.textContent = pollArray.filter(poll => !this.isPollEnded(poll)).length;
    }
}

// Initialize
const yusVote = new YusVote();