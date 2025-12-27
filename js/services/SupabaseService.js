import { AppConfig } from '../config.js';
import { errorHandler } from './ErrorHandler.js';
import { dataStore } from './DataStore.js';

// Supabase integration service
export class SupabaseService {
    constructor() {
        this.client = null;
        this.isInitialized = false;
        this.isOnline = navigator.onLine;
        
        window.addEventListener('online', () => { this.isOnline = true; });
        window.addEventListener('offline', () => { this.isOnline = false; });
    }

    async initialize() {
        if (!AppConfig.supabase.enabled || !AppConfig.supabase.url || !AppConfig.supabase.anonKey) {
            console.warn('Supabase not configured. Running in offline-only mode.');
            return false;
        }

        try {
            // Use the CDN-loaded Supabase library
            if (typeof window.supabase === 'undefined') {
                throw new Error('Supabase library not loaded from CDN');
            }
            
            this.client = window.supabase.createClient(AppConfig.supabase.url, AppConfig.supabase.anonKey);
            this.isInitialized = true;
            console.log('Supabase client initialized successfully');
            return true;
        } catch (error) {
            errorHandler.handleNetworkError(error, 'Supabase initialization');
            return false;
        }
    }

    async initializeClient() {
        console.log('initializeClient: Starting initialization');
        
        // First try to get config from DataStore (user-entered config)
        let config = dataStore.getSetting('supabaseConfig');
        console.log('initializeClient: Config from DataStore:', config);
        
        // If no user config, try AppConfig (config.js)
        if (!config || !config.url || !config.anonKey) {
            console.log('initializeClient: Trying AppConfig fallback');
            if (AppConfig.supabase.enabled && AppConfig.supabase.url && AppConfig.supabase.anonKey) {
                config = {
                    url: AppConfig.supabase.url,
                    anonKey: AppConfig.supabase.anonKey
                };
                console.log('initializeClient: Using AppConfig:', config);
            }
        }
        
        if (!config || !config.url || !config.anonKey) {
            console.error('initializeClient: No valid config found');
            return false;
        }

        try {
            // Use the CDN-loaded Supabase library
            console.log('initializeClient: Checking for window.supabase:', typeof window.supabase);
            
            if (typeof window.supabase === 'undefined') {
                console.error('initializeClient: Supabase library not loaded');
                throw new Error('Supabase library not loaded');
            }
            
            console.log('initializeClient: Creating client with URL:', config.url);
            this.client = window.supabase.createClient(config.url, config.anonKey);
            console.log('initializeClient: Client created:', !!this.client);
            
            this.isInitialized = true;
            console.log('initializeClient: Initialization complete');
            return true;
        } catch (error) {
            console.error('initializeClient: Failed to initialize Supabase client:', error);
            this.isInitialized = false;
            return false;
        }
    }

    async testConnection(configOverride = null) {
        try {
            let config;
            if (configOverride) {
                config = configOverride;
            } else {
                const settings = JSON.parse(localStorage.getItem('app_settings') || '{}');
                config = settings.supabaseConfig;
            }
            
            if (!config || !config.url || !config.anonKey) {
                console.error('Supabase test - No config found');
                return false;
            }

            console.log('Supabase test - Testing connection to:', config.url);

            // Use the CDN-loaded Supabase library
            if (typeof window.supabase === 'undefined') {
                console.error('Supabase test - Library not loaded');
                return false;
            }

            // Create client with the config
            const testClient = window.supabase.createClient(config.url, config.anonKey);

            // Test with a simple query that works on any Supabase instance
            const { data, error } = await testClient
                .from('_supabase_migrations')
                .select('*')
                .limit(1);

            console.log('Supabase test - Response:', { data, error });

            // If we get here without throwing, connection works
            if (error) {
                // Check if it's a "relation does not exist" error, which means connection is working
                if (error.code === 'PGRST116' || error.code === 'PGRST205' || 
                    error.message.includes('relation') || 
                    error.message.includes('does not exist') ||
                    error.message.includes('Could not find the table')) {
                    console.log('Supabase test - Connection successful (table not found is expected)');
                    return true;
                }
                console.error('Supabase test - Error:', error);
                return false;
            }

            console.log('Supabase test - Connection successful');
            return true;
        } catch (error) {
            console.error('Supabase connection test failed:', error);
            return false;
        }
    }

    isAvailable() {
        return this.isInitialized && this.isOnline && this.client;
    }

    async query(table, filters = {}) {
        if (!this.isAvailable()) throw new Error('Supabase not available');

        try {
            let query = this.client.from(table).select('*');
            
            Object.entries(filters).forEach(([key, value]) => {
                if (value !== null && value !== undefined) {
                    query = query.eq(key, value);
                }
            });

            const { data, error } = await query;
            if (error) throw new Error(`Supabase query error: ${error.message}`);
            return data || [];
        } catch (error) {
            errorHandler.handleNetworkError(error, `Query ${table}`);
            throw error;
        }
    }

    async insert(table, data) {
        if (!this.isAvailable()) throw new Error('Supabase not available');

        try {
            const { data: result, error } = await this.client
                .from(table)
                .insert(data)
                .select()
                .single();
            
            if (error) throw new Error(`Supabase insert error: ${error.message}`);
            return result;
        } catch (error) {
            errorHandler.handleNetworkError(error, `Insert into ${table}`);
            throw error;
        }
    }

    async update(table, id, data) {
        if (!this.isAvailable()) throw new Error('Supabase not available');

        try {
            const { data: result, error } = await this.client
                .from(table)
                .update(data)
                .eq('id', id)
                .select()
                .single();
            
            if (error) throw new Error(`Supabase update error: ${error.message}`);
            return result;
        } catch (error) {
            errorHandler.handleNetworkError(error, `Update ${table}/${id}`);
            throw error;
        }
    }

    async delete(table, id) {
        if (!this.isAvailable()) throw new Error('Supabase not available');

        try {
            const { error } = await this.client.from(table).delete().eq('id', id);
            if (error) throw new Error(`Supabase delete error: ${error.message}`);
            return true;
        } catch (error) {
            errorHandler.handleNetworkError(error, `Delete ${table}/${id}`);
            throw error;
        }
    }
}

export const supabaseService = new SupabaseService();
