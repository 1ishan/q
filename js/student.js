import { dataStore } from './services/DataStore.js';
import { errorHandler } from './services/ErrorHandler.js';
import { testRepository, testResultRepository } from './services/repositories.js';
import { DOM } from './utils/helpers.js';

// Student interface controller
class StudentController {
    constructor() {
        this.currentSection = 'welcome';
        this.studentName = '';
        this.init();
    }

    init() {
        this.loadStudentName();
        this.setupEventListeners();
        this.updateSyncStatus();
        
        // Update sync status periodically
        setInterval(() => this.updateSyncStatus(), 5000);
    }

    loadStudentName() {
        this.studentName = dataStore.getSetting('studentName') || '';
        if (this.studentName) {
            DOM.$('student-name').value = this.studentName;
        }
    }

    setupEventListeners() {
        // Section navigation buttons
        DOM.$('tests-btn')?.addEventListener('click', () => this.showSection('tests'));
        DOM.$('results-btn')?.addEventListener('click', () => this.showSection('results'));
        
        // Student name handling
        DOM.$('save-name-btn')?.addEventListener('click', () => this.saveStudentName());
    }

    saveStudentName() {
        const name = DOM.$('student-name').value.trim();
        if (name) {
            this.studentName = name;
            dataStore.setSetting('studentName', name);
            this.showNotification('Name saved successfully', 'success');
        } else {
            this.showNotification('Please enter your name', 'error');
        }
    }

    showSection(section) {
        this.currentSection = section;
        const content = DOM.$('content');
        
        if (!this.studentName) {
            this.showNotification('Please enter your name first', 'error');
            return;
        }
        
        switch(section) {
            case 'tests':
                this.renderTestsSection(content);
                break;
            case 'results':
                this.renderResultsSection(content);
                break;
        }
    }

    async renderTestsSection(container) {
        container.innerHTML = `
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-800 mb-4">Available Tests</h2>
                <p class="text-gray-600 mb-4">Hello ${this.studentName}! Here are the tests you can take:</p>
            </div>
            
            <div id="tests-list" class="space-y-4"></div>
        `;

        await this.loadAvailableTests();
    }

    async loadAvailableTests() {
        try {
            const tests = await testRepository.getPublished();
            const container = DOM.$('tests-list');
            
            if (tests.length === 0) {
                container.innerHTML = '<p class="text-gray-500">No tests available at this time.</p>';
                return;
            }

            container.innerHTML = tests.map(test => `
                <div class="bg-white p-4 rounded-lg shadow border">
                    <div class="flex justify-between items-start">
                        <div>
                            <h3 class="text-lg font-semibold text-gray-800">${test.name}</h3>
                            <p class="text-gray-600 mt-1 math-content">${test.description || 'No description'}</p>
                            <p class="text-sm text-gray-500 mt-2">
                                Questions: ${test.questions.length} | 
                                Max Score: ${test.total_max_score} | 
                                ${test.time_limit ? `Time Limit: ${test.time_limit} min` : 'No time limit'}
                            </p>
                        </div>
                        <button onclick="studentController.startTest('${test.id}')" 
                                class="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600">
                            Start Test
                        </button>
                    </div>
                </div>
            `).join('');
            
            // Render math equations
            if (window.renderMath) {
                setTimeout(() => window.renderMath(), 100);
            }
        } catch (error) {
            this.showNotification('Failed to load tests', 'error');
        }
    }

    async renderResultsSection(container) {
        container.innerHTML = `
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-800 mb-4">My Results</h2>
                <p class="text-gray-600 mb-4">Your test scores and performance:</p>
            </div>
            
            <div id="results-list" class="space-y-4"></div>
        `;

        await this.loadStudentResults();
    }

    async loadStudentResults() {
        try {
            const results = await testResultRepository.getByStudent(this.studentName);
            const container = DOM.$('results-list');
            
            if (results.length === 0) {
                container.innerHTML = '<p class="text-gray-500">No test results found. Take some tests to see your scores!</p>';
                return;
            }

            // Only show scored results to students
            const scoredResults = results.filter(result => result.status === 'scored');
            
            if (scoredResults.length === 0) {
                container.innerHTML = '<p class="text-gray-500">Your tests are being scored. Check back later!</p>';
                return;
            }

            container.innerHTML = scoredResults.map(result => `
                <div class="bg-white p-4 rounded-lg shadow border">
                    <div class="flex justify-between items-center">
                        <div>
                            <h3 class="text-lg font-semibold text-gray-800">Test Result</h3>
                            <p class="text-gray-600">Completed: ${new Date(result.completed_at).toLocaleDateString()}</p>
                        </div>
                        <div class="text-right">
                            <div class="text-2xl font-bold ${result.percentage >= 70 ? 'text-green-600' : result.percentage >= 50 ? 'text-yellow-600' : 'text-red-600'}">
                                ${result.percentage}%
                            </div>
                            <div class="text-sm text-gray-500">
                                ${result.total_score}/${result.total_max_score} points
                            </div>
                        </div>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            this.showNotification('Failed to load results', 'error');
        }
    }

    async startTest(testId) {
        if (!this.studentName) {
            this.showNotification('Please enter your name first', 'error');
            return;
        }
        
        // Navigate to test taking page
        window.location.href = `take-test.html?testId=${testId}`;
    }

    updateSyncStatus() {
        const syncStatusElement = DOM.$('sync-status');
        if (syncStatusElement) {
            const isOnline = navigator.onLine;
            const stats = dataStore.getStats();
            
            syncStatusElement.innerHTML = `
                <span class="${isOnline ? 'text-green-400' : 'text-red-400'}">
                    ${isOnline ? '🟢 Online' : '🔴 Offline'}
                </span>
                <span class="ml-2 text-green-200">
                    ${stats.courses}C ${stats.questions}Q ${stats.tests}T ${stats.results}R
                </span>
            `;
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm ${
            type === 'error' ? 'bg-red-500 text-white' : 
            type === 'success' ? 'bg-green-500 text-white' : 
            'bg-blue-500 text-white'
        }`;
        notification.textContent = message;

        document.body.appendChild(notification);

        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    }
}

// Initialize student controller when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.studentController = new StudentController();
});
