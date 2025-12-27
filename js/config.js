// Application Configuration
export const AppConfig = {
    // Application metadata
    app: {
        name: 'Questionnaire App',
        version: '1.0.0',
        description: 'Educational questionnaire management system'
    },

    // Data storage configuration
    storage: {
        key: 'questionnaire-app-data',
        version: '1.0',
        backupKey: 'questionnaire-app-backup'
    },

    // Supabase configuration (to be set by user)
    supabase: {
        url: '', // Set this to your Supabase URL
        anonKey: '', // Set this to your Supabase anon key
        enabled: false // Set to true when Supabase is configured
    },

    // Sync configuration
    sync: {
        interval: 30000, // 30 seconds
        batchSize: 10,
        retryAttempts: 3,
        retryDelay: 1000 // 1 second
    },

    // UI configuration
    ui: {
        theme: 'light',
        pageSize: 20,
        autoSave: true,
        showNotifications: true
    },

    // Validation configuration
    validation: {
        maxQuestionLength: 1000,
        maxAnswerLength: 5000,
        maxCourseNameLength: 100,
        maxTestNameLength: 200,
        maxStudentNameLength: 100
    },

    // Performance configuration
    performance: {
        cacheTimeout: 3600000, // 1 hour
        lazyLoadThreshold: 50,
        debounceDelay: 300
    },

    // Feature flags
    features: {
        offlineMode: true,
        manualSync: true,
        exportData: true,
        importData: true,
        darkMode: false
    }
};

// Environment detection
export const Environment = {
    isFileProtocol: window.location.protocol === 'file:',
    isLocalhost: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1',
    isOnline: navigator.onLine,
    hasLocalStorage: (() => {
        try {
            localStorage.setItem('test', 'test');
            localStorage.removeItem('test');
            return true;
        } catch {
            return false;
        }
    })(),
    isMobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent),
    isTouch: 'ontouchstart' in window || navigator.maxTouchPoints > 0
};

// Default data structure
export const DefaultData = {
    courses: [],
    questions: [],
    tests: [],
    results: [],
    settings: {
        studentName: '',
        lastSync: null,
        theme: 'light'
    },
    metadata: {
        version: AppConfig.storage.version,
        created: new Date().toISOString(),
        lastModified: new Date().toISOString()
    }
};
