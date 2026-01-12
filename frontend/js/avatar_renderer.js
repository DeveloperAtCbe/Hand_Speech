/**
 * Avatar Renderer (Phase 2 v1)
 * Displays sign language tokens as emoji with sequential animation
 */

class AvatarRenderer {
    constructor() {
        this.avatarDisplay = null;
        this.signEmoji = null;
        this.signLabel = null;
        this.signType = null;
        this.progressBar = null;
        this.progressText = null;
        this.originalText = null;
        this.closeBtn = null;
        this.isPlaying = false;

        this.init();
        console.log('AvatarRenderer initialized');
    }

    init() {
        // Create avatar display elements
        this.createAvatarDisplay();
        this.setupEventListeners();
    }

    createAvatarDisplay() {
        // Create main container
        const container = document.createElement('div');
        container.id = 'avatar-display';
        container.className = 'avatar-display';
        container.style.display = 'none';

        container.innerHTML = `
            <div class="avatar-header">
                <span class="avatar-title">🤟 Sign Language Display</span>
                <button id="avatar-close" class="avatar-close">✕</button>
            </div>
            
            <div class="avatar-content">
                <div id="avatar-sign" class="avatar-sign">
                    <div class="sign-emoji">👋</div>
                    <div class="sign-label">HELLO</div>
                    <div class="sign-type">Phrase</div>
                </div>
                
                <div class="avatar-progress">
                    <div class="progress-bar">
                        <div class="progress-fill"></div>
                    </div>
                    <div class="progress-text">Token 1 of 1</div>
                </div>
            </div>
            
            <div class="avatar-footer">
                <span class="original-text">Original: ""</span>
            </div>
        `;

        document.body.appendChild(container);

        // Store references
        this.avatarDisplay = container;
        this.signEmoji = container.querySelector('.sign-emoji');
        this.signLabel = container.querySelector('.sign-label');
        this.signType = container.querySelector('.sign-type');
        this.progressBar = container.querySelector('.progress-fill');
        this.progressText = container.querySelector('.progress-text');
        this.originalText = container.querySelector('.original-text');
        this.closeBtn = container.querySelector('#avatar-close');
    }

    setupEventListeners() {
        if (this.closeBtn) {
            this.closeBtn.addEventListener('click', () => {
                this.hide();
            });
        }
    }

    async showTokens(tokens, originalText = '') {
        if (!tokens || tokens.length === 0) {
            console.log('No tokens to display');
            return;
        }

        this.isPlaying = true;

        // Show avatar display
        this.show();

        // Set original text
        this.originalText.textContent = `Original: "${originalText}"`;

        // Play each token sequentially
        for (let i = 0; i < tokens.length; i++) {
            if (!this.isPlaying) break;

            const token = tokens[i];

            // Update progress
            this.updateProgress(i + 1, tokens.length);

            // Display token
            this.displayToken(token);

            // Wait for duration
            await this.sleep(token.duration * 1000);
        }

        // Wait 2 seconds before hiding
        await this.sleep(2000);
        this.hide();
        this.isPlaying = false;
    }

    displayToken(token) {
        const content = this.getEmojiForToken(token);
        const label = this.getLabelForToken(token);
        const type = this.getTypeLabel(token.type);

        // Update display with animation
        this.signEmoji.style.animation = 'none';
        setTimeout(() => {
            this.signEmoji.innerHTML = content;
            this.signLabel.textContent = label;
            this.signType.textContent = type;
            this.signEmoji.style.animation = 'tokenPulse 0.5s ease';
        }, 10);
    }

    getEmojiForToken(token) {
        if (token.type === 'PHRASE') {
            // Try video formats first (mp4, webm), then image formats (webp, png, jpg)
            const videoFormats = ['mp4', 'webm'];
            const imageFormats = ['webp', 'png', 'jpg'];

            // Create video elements
            const videos = videoFormats.map(ext =>
                `<video src="/assets/signs/phrases/${token.phrase_id}.${ext}" class="sign-video" autoplay muted loop playsinline onerror="this.style.display='none';"></video>`
            ).join('');

            // Create image elements as fallback
            const images = imageFormats.map(ext =>
                `<img src="/assets/signs/phrases/${token.phrase_id}.${ext}" alt="${token.value}" class="sign-image" onerror="this.style.display='none';">`
            ).join('');

            return `${videos}${images}<div class="sign-emoji-fallback" style="display:none;">👋</div>`;
        }
        else if (token.type === 'ALPHABET') {
            // Images only for alphabet (no motion needed)
            const formats = ['webp', 'png', 'jpg'];
            const images = formats.map(ext =>
                `<img src="/assets/signs/alphabet/${token.value.toLowerCase()}.${ext}" alt="${token.value}" class="sign-image" onerror="this.style.display='none';">`
            ).join('');
            return `${images}<div class="sign-emoji-fallback" style="display:none;">✋</div>`;
        }
        else if (token.type === 'NUMBER') {
            // Images only for numbers
            const formats = ['webp', 'png', 'jpg'];
            const images = formats.map(ext =>
                `<img src="/assets/signs/numbers/${token.value}.${ext}" alt="${token.value}" class="sign-image" onerror="this.style.display='none';">`
            ).join('');
            return `${images}<div class="sign-emoji-fallback" style="display:none;">🔢</div>`;
        }
        else if (token.type === 'PAUSE') {
            // Keep emoji for pause
            return '⏸️';
        }
        return '✋';
    }

    getLabelForToken(token) {
        if (token.type === 'PHRASE') {
            return token.value.toUpperCase().replace(/_/g, ' ');
        }
        else if (token.type === 'ALPHABET') {
            return token.value.toUpperCase();
        }
        else if (token.type === 'NUMBER') {
            return token.value;
        }
        else if (token.type === 'PAUSE') {
            return '...';
        }
        return token.value.toUpperCase();
    }

    getTypeLabel(type) {
        const labels = {
            'PHRASE': 'Phrase',
            'ALPHABET': 'Letter',
            'NUMBER': 'Number',
            'PAUSE': 'Pause'
        };
        return labels[type] || type;
    }

    updateProgress(current, total) {
        const percentage = (current / total) * 100;
        this.progressBar.style.width = `${percentage}%`;
        this.progressText.textContent = `Token ${current} of ${total}`;
    }

    show() {
        this.avatarDisplay.style.display = 'block';
        this.avatarDisplay.style.animation = 'slideIn 0.3s ease';
    }

    hide() {
        this.avatarDisplay.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            this.avatarDisplay.style.display = 'none';
            this.isPlaying = false;
        }, 300);
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Global avatar renderer instance
window.avatarRenderer = new AvatarRenderer();
