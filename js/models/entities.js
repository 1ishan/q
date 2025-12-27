import { Utils, Validator } from '../utils/helpers.js';
import { AppConfig } from '../config.js';

// Base Entity class with common functionality
export class BaseEntity {
    constructor(data = {}) {
        this.id = data.id || Utils.generateId();
        this.created_at = data.created_at || Utils.formatDate();
        this.updated_at = data.updated_at || Utils.formatDate();
    }

    update(data) {
        Object.assign(this, data);
        this.updated_at = Utils.formatDate();
        return this;
    }

    toJSON() {
        return { ...this };
    }

    validate() {
        return { isValid: true, errors: [] };
    }
}

// Course Entity
export class Course extends BaseEntity {
    constructor(data = {}) {
        super(data);
        this.name = data.name || '';
        this.description = data.description || '';
        this.status = data.status || 'active';
    }

    validate() {
        const errors = [];
        
        const nameError = Validator.required(this.name, 'Course name');
        if (nameError) errors.push(nameError);
        
        const nameLengthError = Validator.length(this.name, 1, AppConfig.validation.maxCourseNameLength, 'Course name');
        if (nameLengthError) errors.push(nameLengthError);
        
        if (this.description) {
            const descLengthError = Validator.length(this.description, 0, 500, 'Course description');
            if (descLengthError) errors.push(descLengthError);
        }

        return { isValid: errors.length === 0, errors };
    }
}

// Question Entity
export class Question extends BaseEntity {
    constructor(data = {}) {
        super(data);
        this.course_id = data.course_id || '';
        this.type = data.type || 'multiple_choice';
        this.question_text = data.question_text || '';
        this.question_data = data.question_data || {};
        this.max_score = data.max_score || 10;
        this.status = data.status || 'active';
    }

    validate() {
        const errors = [];
        
        const courseError = Validator.required(this.course_id, 'Course');
        if (courseError) errors.push(courseError);
        
        const questionError = Validator.required(this.question_text, 'Question text');
        if (questionError) errors.push(questionError);
        
        const questionLengthError = Validator.length(this.question_text, 1, AppConfig.validation.maxQuestionLength, 'Question text');
        if (questionLengthError) errors.push(questionLengthError);
        
        const validTypes = ['multiple_choice', 'true_false', 'short_answer', 'essay', 'drawing'];
        if (!validTypes.includes(this.type)) {
            errors.push('Invalid question type');
        }
        
        const scoreError = Validator.range(this.max_score, 1, 100, 'Max score');
        if (scoreError) errors.push(scoreError);
        
        const typeValidation = this.validateQuestionData();
        if (!typeValidation.isValid) {
            errors.push(...typeValidation.errors);
        }

        return { isValid: errors.length === 0, errors };
    }

    validateQuestionData() {
        const errors = [];
        
        switch (this.type) {
            case 'multiple_choice':
                if (!this.question_data.options || !Array.isArray(this.question_data.options)) {
                    errors.push('Multiple choice questions must have options array');
                } else {
                    if (this.question_data.options.length < 2 || this.question_data.options.length > 6) {
                        errors.push('Multiple choice questions must have 2-6 options');
                    }
                    
                    // Check for empty options
                    this.question_data.options.forEach((option, index) => {
                        if (!option || option.trim().length === 0) {
                            errors.push(`Option ${index + 1} cannot be empty`);
                        }
                    });
                }
                
                if (typeof this.question_data.correct_answer !== 'number' || 
                    this.question_data.correct_answer < 0 || 
                    (this.question_data.options && this.question_data.correct_answer >= this.question_data.options.length)) {
                    errors.push('Correct answer must be valid option index');
                }
                break;
                
            case 'true_false':
                if (typeof this.question_data.correct_answer !== 'boolean') {
                    errors.push('True/false questions must have boolean correct answer');
                }
                break;
                
            case 'short_answer':
                // Sample answers are optional, but if provided should be valid
                if (this.question_data.sample_answers && !Array.isArray(this.question_data.sample_answers)) {
                    errors.push('Sample answers must be an array');
                }
                
                if (this.question_data.case_sensitive !== undefined && 
                    typeof this.question_data.case_sensitive !== 'boolean') {
                    errors.push('Case sensitive must be boolean');
                }
                break;
                
            case 'essay':
                // Word limit is optional, but if provided should be positive
                if (this.question_data.word_limit !== undefined) {
                    if (typeof this.question_data.word_limit !== 'number' || 
                        this.question_data.word_limit < 1 || 
                        this.question_data.word_limit > 5000) {
                        errors.push('Word limit must be between 1 and 5000');
                    }
                }
                
                // Rubric is optional, but if provided should not be too long
                if (this.question_data.rubric && this.question_data.rubric.length > 1000) {
                    errors.push('Rubric must be 1000 characters or less');
                }
                break;
        }
        
        return { isValid: errors.length === 0, errors };
    }
}

// Test Entity  
export class Test extends BaseEntity {
    constructor(data = {}) {
        super(data);
        this.name = data.name || '';
        this.course_id = data.course_id || '';
        this.description = data.description || '';
        this.questions = data.questions || [];
        this.total_max_score = data.total_max_score || 0;
        this.time_limit = data.time_limit || null;
        this.instructions = data.instructions || '';
        this.status = data.status || 'draft';
    }

    validate() {
        const errors = [];
        
        const nameError = Validator.required(this.name, 'Test name');
        if (nameError) errors.push(nameError);
        
        const courseError = Validator.required(this.course_id, 'Course');
        if (courseError) errors.push(courseError);
        
        if (this.status === 'published' && this.questions.length === 0) {
            errors.push('Published test must have at least one question');
        }

        return { isValid: errors.length === 0, errors };
    }

    addQuestion(questionId, maxScore) {
        this.questions.push({
            question_id: questionId,
            max_score: maxScore,
            order: this.questions.length + 1
        });
        this.calculateTotalScore();
        return this;
    }

    calculateTotalScore() {
        this.total_max_score = this.questions.reduce((total, q) => total + (q.max_score || 0), 0);
        return this.total_max_score;
    }
}

// TestResult Entity
export class TestResult extends BaseEntity {
    constructor(data = {}) {
        super(data);
        this.test_id = data.test_id || '';
        this.student_name = data.student_name || '';
        this.answers = data.answers || [];
        this.total_score = data.total_score || null;
        this.total_max_score = data.total_max_score || 0;
        this.percentage = data.percentage || null;
        this.status = data.status || 'completed';
        this.started_at = data.started_at || Utils.formatDate();
        this.completed_at = data.completed_at || null;
        this.scored_at = data.scored_at || null;
    }

    validate() {
        const errors = [];
        
        const testError = Validator.required(this.test_id, 'Test');
        if (testError) errors.push(testError);
        
        const studentError = Validator.required(this.student_name, 'Student name');
        if (studentError) errors.push(studentError);

        return { isValid: errors.length === 0, errors };
    }

    addAnswer(questionId, questionOrder, answer, maxScore) {
        this.answers.push({
            question_id: questionId,
            question_order: questionOrder,
            answer: answer,
            score: null,
            max_score: maxScore,
            feedback: null
        });
        return this;
    }

    calculateFinalScore() {
        if (this.answers.every(a => a.score !== null)) {
            this.total_score = this.answers.reduce((total, a) => total + (a.score || 0), 0);
            this.total_max_score = this.answers.reduce((total, a) => total + (a.max_score || 0), 0);
            this.percentage = this.total_max_score > 0 ? Math.round((this.total_score / this.total_max_score) * 100) : 0;
            this.status = 'scored';
            this.scored_at = Utils.formatDate();
        }
        return this;
    }
}
