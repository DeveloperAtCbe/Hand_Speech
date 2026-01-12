/**
 * UI State Manager
 * Manages screen transitions and UI state
 */

const UIState = {
    LANDING: 'landing',
    CREATE: 'create',
    JOIN: 'join',
    COMM: 'comm'
};

class UIStateManager {
    constructor() {
        this.currentState = UIState.LANDING;
        this.screens = {
            [UIState.LANDING]: document.getElementById('landing-screen'),
            [UIState.CREATE]: document.getElementById('create-screen'),
            [UIState.JOIN]: document.getElementById('join-screen'),
            [UIState.COMM]: document.getElementById('comm-screen')
        };
    }

    transitionTo(state) {
        console.log(`Transitioning from ${this.currentState} to ${state}`);

        // Hide current screen
        if (this.screens[this.currentState]) {
            this.screens[this.currentState].classList.remove('active');
        }

        // Show new screen
        if (this.screens[state]) {
            this.screens[state].classList.add('active');
            this.currentState = state;
        } else {
            console.error(`Invalid state: ${state}`);
        }
    }

    showLanding() {
        this.transitionTo(UIState.LANDING);
    }

    showCreate() {
        this.transitionTo(UIState.CREATE);
    }

    showJoin() {
        this.transitionTo(UIState.JOIN);
    }

    showComm() {
        this.transitionTo(UIState.COMM);
    }

    // Helper method to show screen by name
    showScreen(screenName) {
        const stateMap = {
            'landing': UIState.LANDING,
            'create': UIState.CREATE,
            'join': UIState.JOIN,
            'comm': UIState.COMM
        };

        const state = stateMap[screenName];
        if (state) {
            this.transitionTo(state);
        } else {
            console.error(`Unknown screen: ${screenName}`);
        }
    }
}

// Global UI state manager
window.uiState = new UIStateManager();

// Status message helper
function showStatus(message, type = 'info') {
    const statusEl = document.getElementById('status-message');
    statusEl.textContent = message;
    statusEl.className = 'status-message show ' + type;

    setTimeout(() => {
        statusEl.classList.remove('show');
    }, 3000);
}

window.showStatus = showStatus;
