import { dataStore } from './services/DataStore.js';
import { errorHandler } from './services/ErrorHandler.js';
import { DOM } from './utils/helpers.js';

// Main application initialization
class App {
    constructor() {
        this.init();
    }

    async init() {
        try {
            // Initialize services
            await this.initializeServices();
            
            // Setup UI
            this.setupUI();
            
            // Setup sync status
            this.updateSyncStatus();
            
            console.log('Questionnaire App initialized successfully');
        } catch (error) {
            errorHandler.handle(error, { context: 'app-initialization' });
        }
    }

    async initializeServices() {
        // Data store is already initialized
        // Add other service initializations here
    }

    setupUI() {
        // Update sync status periodically
        setInterval(() => {
            this.updateSyncStatus();
        }, 5000);

        // Handle online/offline events
        window.addEventListener('online', () => {
            this.updateSyncStatus();
        });

        window.addEventListener('offline', () => {
            this.updateSyncStatus();
        });
    }

    updateSyncStatus() {
        const syncStatusElement = DOM.$('sync-status');
        if (syncStatusElement) {
            const isOnline = navigator.onLine;
            const stats = dataStore.getStats();
            
            syncStatusElement.innerHTML = `
                <span class="${isOnline ? 'text-green-600' : 'text-red-600'}">
                    ${isOnline ? '🟢 Online' : '🔴 Offline'}
                </span>
                <span class="ml-2 text-gray-500">
                    ${stats.courses}C ${stats.questions}Q ${stats.tests}T ${stats.results}R
                </span>
            `;
        }
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new App();
});
