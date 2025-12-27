import { AppConfig } from '../config.js';
import { Utils } from '../utils/helpers.js';

// Centralized error handling service
export class ErrorHandler {
    constructor() {
        this.errors = [];
        this.maxErrors = 100;
        this.setupGlobalHandlers();
    }

    // Setup global error handlers
    setupGlobalHandlers() {
        // Handle uncaught JavaScript errors
        window.addEventListener('error', (event) => {
            this.handle(new Error(event.message), {
                type: 'javascript',
                filename: event.filename,
                lineno: event.lineno,
                colno: event.colno
            });
        });

        // Handle unhandled promise rejections
        window.addEventListener('unhandledrejection', (event) => {
            this.handle(new Error(event.reason), {
                type: 'promise',
                promise: event.promise
            });
        });
    }

    // Main error handling method
    handle(error, context = {}) {
        const errorInfo = {
            id: Utils.generateId(),
            message: error.message,
            name: error.name,
            stack: error.stack,
            context,
            timestamp: Utils.formatDate(),
            userAgent: navigator.userAgent,
            url: window.location.href
        };

        // Log to console
        console.error('Application Error:', errorInfo);

        // Store error for analysis
        this.logError(errorInfo);

        // Show user-friendly message
        this.showUserMessage(this.getUserMessage(error));

        return errorInfo;
    }

    // Get user-friendly error message
    getUserMessage(error) {
        const messages = {
            'NetworkError': 'Connection problem. Your changes are saved locally and will sync when connection is restored.',
            'ValidationError': 'Please check your input and try again.',
            'StorageError': 'Storage is full. Please clear some data or export your work.',
            'NotFoundError': 'The requested item was not found.',
            'PermissionError': 'You don\'t have permission to perform this action.',
            'TimeoutError': 'The operation timed out. Please try again.',
            'QuotaExceededError': 'Storage quota exceeded. Please clear some data.',
            'SyntaxError': 'Invalid data format. Please check your input.',
            'TypeError': 'Invalid operation. Please refresh the page and try again.',
            'ReferenceError': 'Application error. Please refresh the page.',
            'default': 'Something went wrong. Please try again or refresh the page.'
        };

        return messages[error.name] || messages.default;
    }

    // Log error for later analysis
    logError(errorInfo) {
        try {
            this.errors.push(errorInfo);
            
            // Keep only the most recent errors
            if (this.errors.length > this.maxErrors) {
                this.errors = this.errors.slice(-this.maxErrors);
            }

            // Store in localStorage for persistence
            localStorage.setItem('questionnaire-app-errors', JSON.stringify(this.errors));
        } catch (storageError) {
            console.warn('Failed to log error to storage:', storageError);
        }
    }

    // Show user message (will be implemented by NotificationService)
    showUserMessage(message) {
        // Create a simple notification if NotificationService is not available
        if (typeof window.notificationService === 'undefined') {
            this.createSimpleNotification(message, 'error');
        } else {
            window.notificationService.showError(message);
        }
    }

    // Create simple notification fallback
    createSimpleNotification(message, type = 'error') {
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm ${
            type === 'error' ? 'bg-red-500 text-white' : 'bg-blue-500 text-white'
        }`;
        notification.textContent = message;

        document.body.appendChild(notification);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 5000);

        // Allow manual close
        notification.addEventListener('click', () => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        });
    }

    // Get all logged errors
    getErrors() {
        return [...this.errors];
    }

    // Clear error log
    clearErrors() {
        this.errors = [];
        localStorage.removeItem('questionnaire-app-errors');
    }

    // Load errors from storage
    loadErrors() {
        try {
            const stored = localStorage.getItem('questionnaire-app-errors');
            if (stored) {
                this.errors = JSON.parse(stored);
            }
        } catch (error) {
            console.warn('Failed to load errors from storage:', error);
            this.errors = [];
        }
    }

    // Export errors for analysis
    exportErrors() {
        const exportData = {
            errors: this.errors,
            exportedAt: Utils.formatDate(),
            appVersion: AppConfig.app.version,
            userAgent: navigator.userAgent
        };

        Utils.exportToFile(exportData, `questionnaire-app-errors-${new Date().toISOString().split('T')[0]}.json`);
    }

    // Validate and handle specific error types
    validateAndHandle(operation, data, validationRules = []) {
        try {
            // Run validation rules
            for (const rule of validationRules) {
                const error = rule(data);
                if (error) {
                    throw new ValidationError(error);
                }
            }

            // Execute operation
            return operation(data);
        } catch (error) {
            this.handle(error, { operation: operation.name, data });
            throw error;
        }
    }

    // Wrap async operations with error handling
    async wrapAsync(asyncOperation, context = {}) {
        try {
            return await asyncOperation();
        } catch (error) {
            this.handle(error, context);
            throw error;
        }
    }

    // Create specific error types
    createError(type, message, context = {}) {
        const error = new Error(message);
        error.name = type;
        return this.handle(error, context);
    }

    // Network error helper
    handleNetworkError(error, operation) {
        const networkError = new Error(`Network error during ${operation}: ${error.message}`);
        networkError.name = 'NetworkError';
        return this.handle(networkError, { operation, originalError: error.message });
    }

    // Validation error helper
    handleValidationError(errors, context = {}) {
        const message = Array.isArray(errors) ? errors.join(', ') : errors;
        const validationError = new Error(message);
        validationError.name = 'ValidationError';
        return this.handle(validationError, context);
    }

    // Storage error helper
    handleStorageError(error, operation) {
        const storageError = new Error(`Storage error during ${operation}: ${error.message}`);
        storageError.name = 'StorageError';
        return this.handle(storageError, { operation, originalError: error.message });
    }
}

// Custom error types
export class ValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'ValidationError';
    }
}

export class NetworkError extends Error {
    constructor(message) {
        super(message);
        this.name = 'NetworkError';
    }
}

export class StorageError extends Error {
    constructor(message) {
        super(message);
        this.name = 'StorageError';
    }
}

// Create singleton instance
export const errorHandler = new ErrorHandler();

// Load existing errors on initialization
errorHandler.loadErrors();
