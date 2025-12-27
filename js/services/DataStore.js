import { AppConfig, DefaultData } from '../config.js';
import { Utils } from '../utils/helpers.js';

// Central data storage service
export class DataStore {
    constructor() {
        this.data = null;
        this.listeners = new Map();
        this.init();
    }

    // Initialize data store
    init() {
        try {
            this.data = this.load();
            this.migrate();
            this.convertDrawingQuestions(); // Convert essay questions back to drawing
        } catch (error) {
            console.error('Failed to initialize data store:', error);
            this.data = Utils.deepClone(DefaultData);
            this.save();
        }
    }

    // Convert essay questions with is_drawing flag back to drawing type
    convertDrawingQuestions() {
        if (this.data.questions) {
            this.data.questions.forEach(question => {
                if (question.type === 'essay' && question.question_data?.is_drawing) {
                    question.type = 'drawing';
                    // Remove the flag to clean up the data
                    delete question.question_data.is_drawing;
                }
            });
        }
        
        // Convert test result status back from Supabase format
        if (this.data.test_results) {
            this.data.test_results.forEach(result => {
                // No conversion needed as 'submitted' and 'scored' are valid locally
                // This is just a placeholder for future status conversions if needed
            });
        }
    }

    // Load data from localStorage
    load() {
        const stored = localStorage.getItem(AppConfig.storage.key);
        if (stored) {
            const data = JSON.parse(stored);
            return { ...Utils.deepClone(DefaultData), ...data };
        }
        return Utils.deepClone(DefaultData);
    }

    // Save data to localStorage
    save() {
        try {
            this.data.metadata.lastModified = Utils.formatDate();
            localStorage.setItem(AppConfig.storage.key, JSON.stringify(this.data));
            this.notifyListeners('save', this.data);
            return true;
        } catch (error) {
            console.error('Failed to save data:', error);
            throw new Error('Storage quota exceeded or localStorage unavailable');
        }
    }

    // Migrate data structure if needed
    migrate() {
        const currentVersion = this.data.metadata.version;
        const targetVersion = AppConfig.storage.version;
        
        if (currentVersion !== targetVersion) {
            console.log(`Migrating data from ${currentVersion} to ${targetVersion}`);
            // Add migration logic here if needed in future versions
            this.data.metadata.version = targetVersion;
            this.save();
        }
    }

    // Get all data
    getData() {
        return Utils.deepClone(this.data);
    }

    // Get specific entity type
    getEntities(type) {
        return Utils.deepClone(this.data[type] || []);
    }

    // Get entity by ID
    getEntity(type, id) {
        const entities = this.data[type] || [];
        return Utils.deepClone(entities.find(entity => entity.id === id));
    }

    // Add entity
    addEntity(type, entity) {
        if (!this.data[type]) {
            this.data[type] = [];
        }
        
        const newEntity = {
            ...entity,
            id: entity.id || Utils.generateId(),
            created_at: Utils.formatDate(),
            updated_at: Utils.formatDate()
        };
        
        this.data[type].push(newEntity);
        this.save();
        this.notifyListeners('add', { type, entity: newEntity });
        return newEntity;
    }

    // Update entity
    updateEntity(type, id, updates) {
        const entities = this.data[type] || [];
        const index = entities.findIndex(entity => entity.id === id);
        
        if (index === -1) {
            throw new Error(`Entity not found: ${type}/${id}`);
        }
        
        const updatedEntity = {
            ...entities[index],
            ...updates,
            updated_at: Utils.formatDate()
        };
        
        entities[index] = updatedEntity;
        this.save();
        this.notifyListeners('update', { type, entity: updatedEntity });
        return updatedEntity;
    }

    // Delete entity
    deleteEntity(type, id) {
        const entities = this.data[type] || [];
        const index = entities.findIndex(entity => entity.id === id);
        
        if (index === -1) {
            throw new Error(`Entity not found: ${type}/${id}`);
        }
        
        const deletedEntity = entities.splice(index, 1)[0];
        this.save();
        this.notifyListeners('delete', { type, entity: deletedEntity });
        return deletedEntity;
    }

    // Get settings
    getSetting(key) {
        return this.data.settings[key];
    }

    // Set setting
    setSetting(key, value) {
        this.data.settings[key] = value;
        this.save();
        this.notifyListeners('setting', { key, value });
    }

    // Remove setting
    removeSetting(key) {
        delete this.data.settings[key];
        this.save();
        this.notifyListeners('setting', { key, value: undefined });
    }

    // Clear all data
    clear() {
        this.data = Utils.deepClone(DefaultData);
        this.save();
        this.notifyListeners('clear', null);
    }

    // Export data
    export() {
        return {
            ...this.data,
            exportedAt: Utils.formatDate(),
            version: AppConfig.app.version
        };
    }

    // Import data
    import(importedData) {
        // Validate imported data structure
        if (!importedData || typeof importedData !== 'object') {
            throw new Error('Invalid import data');
        }

        // Merge with default structure to ensure all required fields exist
        this.data = { ...Utils.deepClone(DefaultData), ...importedData };
        this.data.metadata.lastModified = Utils.formatDate();
        this.save();
        this.notifyListeners('import', this.data);
    }

    // Create backup
    createBackup() {
        const backup = this.export();
        localStorage.setItem(AppConfig.storage.backupKey, JSON.stringify(backup));
        return backup;
    }

    // Restore from backup
    restoreBackup() {
        const backup = localStorage.getItem(AppConfig.storage.backupKey);
        if (!backup) {
            throw new Error('No backup found');
        }
        
        const backupData = JSON.parse(backup);
        this.import(backupData);
        return backupData;
    }

    // Get storage statistics
    getStats() {
        return {
            courses: this.data.courses.length,
            questions: this.data.questions.length,
            tests: this.data.tests.length,
            results: this.data.results.length,
            storageSize: Utils.getStorageUsage(),
            lastModified: this.data.metadata.lastModified,
            version: this.data.metadata.version
        };
    }

    // Add event listener
    addEventListener(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    // Remove event listener
    removeEventListener(event, callback) {
        if (this.listeners.has(event)) {
            const callbacks = this.listeners.get(event);
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
    }

    // Notify listeners
    notifyListeners(event, data) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error('Error in data store listener:', error);
                }
            });
        }
    }
}

// Create singleton instance
export const dataStore = new DataStore();
