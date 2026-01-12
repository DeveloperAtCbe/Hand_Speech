/**
 * Landing Page JavaScript
 * Handles navigation from landing page to app screens
 */

document.addEventListener('DOMContentLoaded', () => {
    // Get landing buttons
    const createBtn = document.getElementById('create-session-landing');
    const joinBtn = document.getElementById('join-session-landing');

    if (createBtn) {
        createBtn.addEventListener('click', () => {
            // Navigate to create session screen
            window.location.href = '/app?action=create';
        });
    }

    if (joinBtn) {
        joinBtn.addEventListener('click', () => {
            // Navigate to join session screen
            window.location.href = '/app?action=join';
        });
    }

    // Add smooth entrance animations
    const card = document.querySelector('.card-content');
    if (card) {
        setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, 100);
    }
});
