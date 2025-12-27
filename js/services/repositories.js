import { dataStore } from './DataStore.js';
import { supabaseService } from './SupabaseService.js';
import { Course, Question, Test, TestResult } from '../models/entities.js';
import { errorHandler } from './ErrorHandler.js';

// Base Repository class
class BaseRepository {
    constructor(entityType, EntityClass) {
        this.entityType = entityType;
        this.EntityClass = EntityClass;
        this.dataStore = dataStore;
        this.supabase = supabaseService;
    }

    // Get all entities
    async getAll() {
        try {
            return this.dataStore.getEntities(this.entityType);
        } catch (error) {
            errorHandler.handle(error, { operation: 'getAll', entityType: this.entityType });
            throw error;
        }
    }

    // Get entity by ID
    async getById(id) {
        try {
            return this.dataStore.getEntity(this.entityType, id);
        } catch (error) {
            errorHandler.handle(error, { operation: 'getById', entityType: this.entityType, id });
            throw error;
        }
    }

    // Get entities by IDs
    async getByIds(ids) {
        try {
            const entities = this.dataStore.getEntities(this.entityType);
            return entities.filter(entity => ids.includes(entity.id));
        } catch (error) {
            errorHandler.handle(error, { operation: 'getByIds', entityType: this.entityType, ids });
            throw error;
        }
    }

    // Create new entity
    async create(data) {
        try {
            const entity = new this.EntityClass(data);
            const validation = entity.validate();
            
            if (!validation.isValid) {
                throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
            }

            const created = this.dataStore.addEntity(this.entityType, entity.toJSON());
            
            // Queue for sync if Supabase is available
            if (this.supabase.isAvailable()) {
                this.queueSync('insert', created);
            }
            
            return created;
        } catch (error) {
            errorHandler.handle(error, { operation: 'create', entityType: this.entityType, data });
            throw error;
        }
    }

    // Update entity
    async update(id, data) {
        try {
            const existing = this.dataStore.getEntity(this.entityType, id);
            if (!existing) {
                throw new Error(`${this.entityType} not found: ${id}`);
            }

            const entity = new this.EntityClass({ ...existing, ...data });
            const validation = entity.validate();
            
            if (!validation.isValid) {
                throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
            }

            const updated = this.dataStore.updateEntity(this.entityType, id, entity.toJSON());
            
            // Queue for sync if Supabase is available
            if (this.supabase.isAvailable()) {
                this.queueSync('update', updated);
            }
            
            return updated;
        } catch (error) {
            errorHandler.handle(error, { operation: 'update', entityType: this.entityType, id, data });
            throw error;
        }
    }

    // Delete entity
    async delete(id) {
        try {
            const deleted = this.dataStore.deleteEntity(this.entityType, id);
            
            // Queue for sync if Supabase is available
            if (this.supabase.isAvailable()) {
                this.queueSync('delete', { id });
            }
            
            return deleted;
        } catch (error) {
            errorHandler.handle(error, { operation: 'delete', entityType: this.entityType, id });
            throw error;
        }
    }

    // Queue operation for sync
    queueSync(action, data) {
        // This would integrate with SyncService when implemented
        console.log(`Queued ${action} for ${this.entityType}:`, data.id);
    }

    // Sync with Supabase
    async syncToRemote() {
        if (!this.supabase.isAvailable()) return { success: false, message: 'Supabase not available' };

        try {
            const localEntities = this.dataStore.getEntities(this.entityType);
            const results = [];

            for (const entity of localEntities) {
                try {
                    await this.supabase.insert(this.entityType, entity);
                    results.push({ id: entity.id, success: true });
                } catch (error) {
                    results.push({ id: entity.id, success: false, error: error.message });
                }
            }

            return { success: true, results };
        } catch (error) {
            errorHandler.handle(error, { operation: 'syncToRemote', entityType: this.entityType });
            return { success: false, error: error.message };
        }
    }
}

// Course Repository
export class CourseRepository extends BaseRepository {
    constructor() {
        super('courses', Course);
    }

    // Get courses by status
    async getByStatus(status = 'active') {
        try {
            const courses = this.dataStore.getEntities(this.entityType);
            return courses.filter(course => course.status === status);
        } catch (error) {
            errorHandler.handle(error, { operation: 'getByStatus', entityType: this.entityType, status });
            throw error;
        }
    }

    // Check if course name is unique
    async isNameUnique(name, excludeId = null) {
        try {
            const courses = this.dataStore.getEntities(this.entityType);
            return !courses.some(course => 
                course.name.toLowerCase() === name.toLowerCase() && 
                course.id !== excludeId
            );
        } catch (error) {
            errorHandler.handle(error, { operation: 'isNameUnique', entityType: this.entityType, name });
            throw error;
        }
    }
}

// Question Repository
export class QuestionRepository extends BaseRepository {
    constructor() {
        super('questions', Question);
    }

    // Get questions by course
    async getByCourse(courseId) {
        try {
            const questions = this.dataStore.getEntities(this.entityType);
            return questions.filter(question => question.course_id === courseId);
        } catch (error) {
            errorHandler.handle(error, { operation: 'getByCourse', entityType: this.entityType, courseId });
            throw error;
        }
    }

    // Get questions by type
    async getByType(type) {
        try {
            const questions = this.dataStore.getEntities(this.entityType);
            return questions.filter(question => question.type === type);
        } catch (error) {
            errorHandler.handle(error, { operation: 'getByType', entityType: this.entityType, type });
            throw error;
        }
    }

    // Get questions by course and type
    async getByCourseAndType(courseId, type) {
        try {
            const questions = this.dataStore.getEntities(this.entityType);
            return questions.filter(question => 
                question.course_id === courseId && question.type === type
            );
        } catch (error) {
            errorHandler.handle(error, { operation: 'getByCourseAndType', entityType: this.entityType, courseId, type });
            throw error;
        }
    }
}

// Test Repository
export class TestRepository extends BaseRepository {
    constructor() {
        super('tests', Test);
    }

    // Get tests by course
    async getByCourse(courseId) {
        try {
            const tests = this.dataStore.getEntities(this.entityType);
            return tests.filter(test => test.course_id === courseId);
        } catch (error) {
            errorHandler.handle(error, { operation: 'getByCourse', entityType: this.entityType, courseId });
            throw error;
        }
    }

    // Get tests by status
    async getByStatus(status) {
        try {
            const tests = this.dataStore.getEntities(this.entityType);
            return tests.filter(test => test.status === status);
        } catch (error) {
            errorHandler.handle(error, { operation: 'getByStatus', entityType: this.entityType, status });
            throw error;
        }
    }

    // Get published tests (available to students)
    async getPublished() {
        return this.getByStatus('published');
    }
}

// TestResult Repository
export class TestResultRepository extends BaseRepository {
    constructor() {
        super('test_results', TestResult);
    }

    // Get results by test
    async getByTest(testId) {
        try {
            const results = this.dataStore.getEntities(this.entityType);
            return results.filter(result => result.test_id === testId);
        } catch (error) {
            errorHandler.handle(error, { operation: 'getByTest', entityType: this.entityType, testId });
            throw error;
        }
    }

    // Get results by student
    async getByStudent(studentName) {
        try {
            const results = this.dataStore.getEntities(this.entityType);
            return results.filter(result => 
                result.student_name.toLowerCase() === studentName.toLowerCase()
            );
        } catch (error) {
            errorHandler.handle(error, { operation: 'getByStudent', entityType: this.entityType, studentName });
            throw error;
        }
    }

    // Get results by status
    async getByStatus(status) {
        try {
            const results = this.dataStore.getEntities(this.entityType);
            return results.filter(result => result.status === status);
        } catch (error) {
            errorHandler.handle(error, { operation: 'getByStatus', entityType: this.entityType, status });
            throw error;
        }
    }

    // Get results needing scoring
    async getNeedingScoring() {
        return this.getByStatus('completed');
    }
}

// Create singleton instances
export const courseRepository = new CourseRepository();
export const questionRepository = new QuestionRepository();
export const testRepository = new TestRepository();
export const testResultRepository = new TestResultRepository();
