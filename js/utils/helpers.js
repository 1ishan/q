// Utility helper functions
export const Utils = {
    // Generate UUID v4
    generateId() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c == 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    },

    // Format date to ISO string
    formatDate(date = new Date()) {
        return date.toISOString();
    },

    // Format date for display
    formatDisplayDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
    },

    // Debounce function
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Deep clone object
    deepClone(obj) {
        return JSON.parse(JSON.stringify(obj));
    },

    // Validate email format
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    // Sanitize HTML to prevent XSS
    sanitizeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    },

    // Truncate text with ellipsis
    truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength - 3) + '...';
    },

    // Calculate percentage
    calculatePercentage(value, total) {
        if (total === 0) return 0;
        return Math.round((value / total) * 100);
    },

    // Format file size
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    },

    // Check if object is empty
    isEmpty(obj) {
        return Object.keys(obj).length === 0;
    },

    // Get storage usage
    getStorageUsage() {
        let total = 0;
        for (let key in localStorage) {
            if (localStorage.hasOwnProperty(key)) {
                total += localStorage[key].length;
            }
        }
        return total;
    },

    // Export data as JSON file
    exportToFile(data, filename) {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    // Import data from file
    importFromFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    resolve(data);
                } catch (error) {
                    reject(new Error('Invalid JSON file'));
                }
            };
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsText(file);
        });
    }
};

// DOM utility functions
export const DOM = {
    // Get element by ID
    $(id) {
        return document.getElementById(id);
    },

    // Query selector
    find(selector) {
        return document.querySelector(selector);
    },

    // Query selector all
    findAll(selector) {
        return document.querySelectorAll(selector);
    },

    // Create element with attributes
    create(tag, attributes = {}, textContent = '') {
        const element = document.createElement(tag);
        Object.entries(attributes).forEach(([key, value]) => {
            element.setAttribute(key, value);
        });
        if (textContent) {
            element.textContent = textContent;
        }
        return element;
    },

    // Add event listener with cleanup
    on(element, event, handler) {
        element.addEventListener(event, handler);
        return () => element.removeEventListener(event, handler);
    },

    // Show element
    show(element) {
        element.style.display = '';
        element.classList.remove('hidden');
    },

    // Hide element
    hide(element) {
        element.classList.add('hidden');
    },

    // Toggle element visibility
    toggle(element) {
        element.classList.toggle('hidden');
    },

    // Clear element content
    clear(element) {
        element.innerHTML = '';
    },

    // Set loading state
    setLoading(element, isLoading) {
        if (isLoading) {
            element.classList.add('opacity-50', 'pointer-events-none');
        } else {
            element.classList.remove('opacity-50', 'pointer-events-none');
        }
    }
};

// Validation utilities
export const Validator = {
    // Required field validation
    required(value, fieldName) {
        if (!value || value.toString().trim() === '') {
            return `${fieldName} is required`;
        }
        return null;
    },

    // Length validation
    length(value, min, max, fieldName) {
        const len = value ? value.toString().length : 0;
        if (len < min) {
            return `${fieldName} must be at least ${min} characters`;
        }
        if (len > max) {
            return `${fieldName} must be no more than ${max} characters`;
        }
        return null;
    },

    // Number validation
    number(value, fieldName) {
        if (isNaN(value) || value === '') {
            return `${fieldName} must be a valid number`;
        }
        return null;
    },

    // Range validation
    range(value, min, max, fieldName) {
        const num = parseFloat(value);
        if (num < min || num > max) {
            return `${fieldName} must be between ${min} and ${max}`;
        }
        return null;
    },

    // Validate multiple rules
    validate(value, rules, fieldName) {
        for (const rule of rules) {
            const error = rule(value, fieldName);
            if (error) return error;
        }
        return null;
    }
};
