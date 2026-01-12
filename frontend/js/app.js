/**
 * Main Application Entry Point
 * Initializes all modules and starts the application
 */

document.addEventListener('DOMContentLoaded', () => {
    console.log('VoxaSign - Assistive Communication Platform');
    console.log('Initializing application...');

    // Connect to WebSocket server
    window.socketClient.connect();

    // Check URL parameters for navigation from landing page
    const urlParams = new URLSearchParams(window.location.search);
    const action = urlParams.get('action');

    if (action === 'create') {
        // Show create session screen
        console.log('Navigating to Create Session');
        window.uiState.showScreen('create');
    } else if (action === 'join') {
        // Show join session screen
        console.log('Navigating to Join Session');
        window.uiState.showScreen('join');
    }

    console.log('Application ready!');
    console.log('✅ Phase 1: Text-based communication');
    console.log('✅ Phase 2: Voice input');
    console.log('⚠️  Phase 3: Sign language input (partial - 9 letters)');
});
