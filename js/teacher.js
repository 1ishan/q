import { dataStore } from './services/DataStore.js';
import { errorHandler } from './services/ErrorHandler.js';
import { courseRepository } from './services/repositories.js';
import { DOM } from './utils/helpers.js';

// Teacher interface controller
class TeacherController {
    constructor() {
        this.currentSection = 'welcome';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateSyncStatus();
        
        // Update sync status periodically
        setInterval(() => this.updateSyncStatus(), 5000);
    }

    setupEventListeners() {
        // Section navigation buttons
        DOM.$('courses-btn')?.addEventListener('click', () => this.showSection('courses'));
        DOM.$('questions-btn')?.addEventListener('click', () => this.showSection('questions'));
        DOM.$('tests-btn')?.addEventListener('click', () => this.showSection('tests'));
        DOM.$('results-btn')?.addEventListener('click', () => this.showSection('results'));
    }

    showSection(section) {
        this.currentSection = section;
        const content = DOM.$('content');
        
        switch(section) {
            case 'courses':
                this.renderCoursesSection(content);
                break;
            case 'questions':
                this.renderQuestionsSection(content);
                break;
            case 'tests':
                this.renderTestsSection(content);
                break;
            case 'results':
                this.renderResultsSection(content);
                break;
        }
    }

    renderCoursesSection(container) {
        container.innerHTML = `
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-800 mb-4">Manage Courses</h2>
                <button id="add-course-btn" class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
                    Add New Course
                </button>
            </div>
            
            <div id="course-form" class="hidden mb-6 p-4 border rounded-lg bg-gray-50">
                <h3 class="text-lg font-semibold mb-4">Course Details</h3>
                <div class="space-y-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Course Name</label>
                        <input type="text" id="course-name" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Description</label>
                        <textarea id="course-description" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" rows="3"></textarea>
                    </div>
                    <div class="flex space-x-2">
                        <button id="save-course-btn" class="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600">Save</button>
                        <button id="cancel-course-btn" class="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600">Cancel</button>
                    </div>
                </div>
            </div>
            
            <div id="courses-list" class="space-y-4"></div>
        `;

        this.setupCourseHandlers();
        this.loadCourses();
    }

    setupCourseHandlers() {
        DOM.$('add-course-btn')?.addEventListener('click', () => {
            DOM.show(DOM.$('course-form'));
            DOM.$('course-name').value = '';
            DOM.$('course-description').value = '';
        });

        DOM.$('cancel-course-btn')?.addEventListener('click', () => {
            DOM.hide(DOM.$('course-form'));
        });

        DOM.$('save-course-btn')?.addEventListener('click', async () => {
            try {
                const name = DOM.$('course-name').value.trim();
                const description = DOM.$('course-description').value.trim();
                
                if (!name) {
                    alert('Course name is required');
                    return;
                }

                await courseRepository.create({ name, description });
                DOM.hide(DOM.$('course-form'));
                this.loadCourses();
                this.showNotification('Course created successfully', 'success');
            } catch (error) {
                this.showNotification(error.message, 'error');
            }
        });
    }

    async loadCourses() {
        try {
            const courses = await courseRepository.getAll();
            const container = DOM.$('courses-list');
            
            if (courses.length === 0) {
                container.innerHTML = '<p class="text-gray-500">No courses found. Create your first course!</p>';
                return;
            }

            container.innerHTML = courses.map(course => `
                <div class="bg-white p-4 rounded-lg shadow border">
                    <div class="flex justify-between items-start">
                        <div>
                            <h3 class="text-lg font-semibold text-gray-800">${course.name}</h3>
                            <p class="text-gray-600 mt-1">${course.description || 'No description'}</p>
                            <p class="text-sm text-gray-500 mt-2">Created: ${new Date(course.created_at).toLocaleDateString()}</p>
                        </div>
                        <div class="flex space-x-2">
                            <button onclick="teacherController.editCourse('${course.id}')" class="text-blue-600 hover:text-blue-800">Edit</button>
                            <button onclick="teacherController.deleteCourse('${course.id}')" class="text-red-600 hover:text-red-800">Delete</button>
                        </div>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            this.showNotification('Failed to load courses', 'error');
        }
    }

    renderQuestionsSection(container) {
        container.innerHTML = `
            <div class="mb-6">
                <div class="flex justify-between items-center mb-4">
                    <h2 class="text-2xl font-bold text-gray-800">Manage Questions</h2>
                    <button id="add-question-btn" class="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600">
                        Add Question
                    </button>
                </div>
            </div>
            
            <div id="question-form" class="hidden bg-white p-6 rounded-lg shadow border mb-6">
                <h3 class="text-lg font-semibold mb-4">Add/Edit Question</h3>
                <form id="question-form-element">
                    <div class="mb-4">
                        <label class="block text-sm font-medium text-gray-700 mb-2">Course</label>
                        <select id="question-course" class="w-full px-3 py-2 border rounded-lg" required>
                            <option value="">Select Course</option>
                        </select>
                    </div>
                    <div class="mb-4">
                        <label class="block text-sm font-medium text-gray-700 mb-2">Question Type</label>
                        <select id="question-type" class="w-full px-3 py-2 border rounded-lg" required>
                            <option value="multiple_choice">Multiple Choice</option>
                            <option value="true_false">True/False</option>
                            <option value="short_answer">Short Answer</option>
                            <option value="essay">Essay</option>
                            <option value="drawing">Drawing/Math Problem</option>
                        </select>
                    </div>
                    <div class="mb-4">
                        <label class="block text-sm font-medium text-gray-700 mb-2">Question Text</label>
                        <textarea id="question-text" class="w-full px-3 py-2 border rounded-lg" rows="3" required placeholder="Enter your question. Use $ for inline math: $x^2$ or $$ for display math: $$\frac{a}{b}$$"></textarea>
                        <div class="mt-2">
                            <button type="button" id="preview-math-btn" class="text-sm text-blue-600 hover:text-blue-800">Preview Math</button>
                            <div id="math-preview" class="hidden mt-2 p-3 bg-gray-50 border rounded-lg">
                                <div class="text-sm text-gray-600 mb-2">Preview:</div>
                                <div id="math-preview-content"></div>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Multiple Choice Options -->
                    <div id="multiple-choice-options" class="mb-4">
                        <label class="block text-sm font-medium text-gray-700 mb-2">Options</label>
                        <div id="options-container">
                            <input type="text" class="w-full px-3 py-2 border rounded-lg mb-2" placeholder="Option 1">
                            <input type="text" class="w-full px-3 py-2 border rounded-lg mb-2" placeholder="Option 2">
                            <input type="text" class="w-full px-3 py-2 border rounded-lg mb-2" placeholder="Option 3">
                            <input type="text" class="w-full px-3 py-2 border rounded-lg mb-2" placeholder="Option 4">
                        </div>
                        <div class="mt-2">
                            <label class="block text-sm font-medium text-gray-700 mb-2">Correct Answer (0-based index)</label>
                            <input type="number" id="correct-answer-index" class="w-full px-3 py-2 border rounded-lg" min="0" max="3">
                        </div>
                    </div>
                    
                    <!-- True/False Options -->
                    <div id="true-false-options" class="mb-4 hidden">
                        <label class="block text-sm font-medium text-gray-700 mb-2">Correct Answer</label>
                        <div class="flex space-x-4">
                            <label class="flex items-center">
                                <input type="radio" name="true-false-answer" value="true" class="mr-2">
                                True
                            </label>
                            <label class="flex items-center">
                                <input type="radio" name="true-false-answer" value="false" class="mr-2">
                                False
                            </label>
                        </div>
                    </div>
                    
                    <!-- Short Answer Options -->
                    <div id="short-answer-options" class="mb-4 hidden">
                        <div class="mb-3">
                            <label class="block text-sm font-medium text-gray-700 mb-2">Sample Answers (optional)</label>
                            <textarea id="sample-answers" class="w-full px-3 py-2 border rounded-lg" rows="2" placeholder="Enter sample answers, one per line"></textarea>
                            <p class="text-sm text-gray-500 mt-1">These will help with manual scoring</p>
                        </div>
                        <div>
                            <label class="flex items-center">
                                <input type="checkbox" id="case-sensitive" class="mr-2">
                                Case sensitive matching
                            </label>
                        </div>
                    </div>
                    
                    <!-- Essay Options -->
                    <div id="essay-options" class="mb-4 hidden">
                        <div class="mb-3">
                            <label class="block text-sm font-medium text-gray-700 mb-2">Word Limit (optional)</label>
                            <input type="number" id="word-limit" class="w-full px-3 py-2 border rounded-lg" min="1" placeholder="Leave empty for no limit">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-2">Grading Rubric (optional)</label>
                            <textarea id="rubric" class="w-full px-3 py-2 border rounded-lg" rows="3" placeholder="Enter grading criteria and expectations"></textarea>
                        </div>
                    </div>
                    
                    <!-- Drawing Options -->
                    <div id="drawing-options" class="mb-4 hidden">
                        <div class="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                            <p class="text-sm text-blue-800">
                                <strong>Drawing Question:</strong> Students will be able to draw or write their solution using a digital canvas with pen, eraser, and color tools. Perfect for math problems, diagrams, or sketches.
                            </p>
                        </div>
                    </div>
                    
                    <div class="mb-4">
                        <label class="block text-sm font-medium text-gray-700 mb-2">Points</label>
                        <input type="number" id="question-points" class="w-full px-3 py-2 border rounded-lg" min="1" value="10" required>
                    </div>
                    <div class="flex space-x-2">
                        <button type="submit" class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">Save</button>
                        <button type="button" id="cancel-question-btn" class="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600">Cancel</button>
                    </div>
                </form>
            </div>
            
            <div id="questions-list" class="space-y-4"></div>
        `;

        this.setupQuestionHandlers();
        this.loadQuestionsData();
    }

    renderTestsSection(container) {
        container.innerHTML = `
            <div class="mb-6">
                <div class="flex justify-between items-center mb-4">
                    <h2 class="text-2xl font-bold text-gray-800">Manage Tests</h2>
                    <button id="add-test-btn" class="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600">
                        Create Test
                    </button>
                </div>
            </div>
            
            <div id="test-form" class="hidden bg-white p-6 rounded-lg shadow border mb-6">
                <h3 class="text-lg font-semibold mb-4">Create/Edit Test</h3>
                <form id="test-form-element">
                    <div class="mb-4">
                        <label class="block text-sm font-medium text-gray-700 mb-2">Course</label>
                        <select id="test-course" class="w-full px-3 py-2 border rounded-lg" required>
                            <option value="">Select Course</option>
                        </select>
                    </div>
                    <div class="mb-4">
                        <label class="block text-sm font-medium text-gray-700 mb-2">Test Name</label>
                        <input type="text" id="test-name" class="w-full px-3 py-2 border rounded-lg" required>
                    </div>
                    <div class="mb-4">
                        <label class="block text-sm font-medium text-gray-700 mb-2">Description</label>
                        <textarea id="test-description" class="w-full px-3 py-2 border rounded-lg" rows="2"></textarea>
                    </div>
                    <div class="mb-4">
                        <label class="block text-sm font-medium text-gray-700 mb-2">Time Limit (minutes, 0 for no limit)</label>
                        <input type="number" id="test-time-limit" class="w-full px-3 py-2 border rounded-lg" min="0" value="0">
                    </div>
                    <div class="mb-4">
                        <label class="block text-sm font-medium text-gray-700 mb-2">Select Questions</label>
                        <div id="questions-selector" class="max-h-60 overflow-y-auto border rounded-lg p-4">
                            <p class="text-gray-500">Loading questions...</p>
                        </div>
                    </div>
                    <div class="flex space-x-2">
                        <button type="submit" class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">Save Test</button>
                        <button type="button" id="cancel-test-btn" class="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600">Cancel</button>
                    </div>
                </form>
            </div>
            
            <div id="tests-list" class="space-y-4"></div>
        `;

        this.setupTestHandlers();
        this.loadTestsData();
    }

    renderResultsSection(container) {
        container.innerHTML = `
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-800 mb-4">View Results</h2>
                <div class="flex space-x-4 mb-4">
                    <select id="results-filter" class="px-3 py-2 border rounded-lg">
                        <option value="all">All Results</option>
                        <option value="submitted">Submitted</option>
                        <option value="scored">Scored</option>
                    </select>
                    <button id="refresh-results-btn" class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
                        Refresh
                    </button>
                </div>
            </div>
            
            <div id="results-list" class="space-y-4"></div>
        `;

        this.setupResultsHandlers();
        this.loadResultsData();
    }

    setupQuestionHandlers() {
        DOM.$('add-question-btn')?.addEventListener('click', () => {
            DOM.show(DOM.$('question-form'));
            this.loadCoursesForSelect();
            this.clearQuestionForm();
        });

        DOM.$('cancel-question-btn')?.addEventListener('click', () => {
            DOM.hide(DOM.$('question-form'));
        });

        // Handle question type changes
        DOM.$('question-type')?.addEventListener('change', (e) => {
            this.toggleQuestionTypeOptions(e.target.value);
        });

        // Handle math preview
        DOM.$('preview-math-btn')?.addEventListener('click', () => {
            this.toggleMathPreview();
        });

        DOM.$('question-form-element')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.saveQuestion();
        });
    }

    toggleMathPreview() {
        const previewDiv = DOM.$('math-preview');
        const previewContent = DOM.$('math-preview-content');
        const questionText = DOM.$('question-text').value;
        
        if (previewDiv.classList.contains('hidden')) {
            previewContent.textContent = questionText;
            DOM.show(previewDiv);
            // Render math after showing
            if (window.renderMath) {
                setTimeout(() => window.renderMath(), 100);
            }
        } else {
            DOM.hide(previewDiv);
        }
    }

    toggleQuestionTypeOptions(questionType) {
        // Hide all option sections and remove required attributes
        DOM.hide(DOM.$('multiple-choice-options'));
        DOM.hide(DOM.$('true-false-options'));
        DOM.hide(DOM.$('short-answer-options'));
        DOM.hide(DOM.$('essay-options'));
        DOM.hide(DOM.$('drawing-options'));
        
        // Remove required from all inputs
        DOM.$('options-container').querySelectorAll('input').forEach(input => input.removeAttribute('required'));
        DOM.$('correct-answer-index').removeAttribute('required');

        // Show relevant section and set required attributes
        switch (questionType) {
            case 'multiple_choice':
                DOM.show(DOM.$('multiple-choice-options'));
                DOM.$('options-container').querySelectorAll('input[placeholder*="Option 1"], input[placeholder*="Option 2"]').forEach(input => input.setAttribute('required', ''));
                DOM.$('correct-answer-index').setAttribute('required', '');
                break;
            case 'true_false':
                DOM.show(DOM.$('true-false-options'));
                break;
            case 'short_answer':
                DOM.show(DOM.$('short-answer-options'));
                break;
            case 'essay':
                DOM.show(DOM.$('essay-options'));
                break;
            case 'drawing':
                DOM.show(DOM.$('drawing-options'));
                break;
        }
    }

    async loadCoursesForSelect() {
        try {
            const courses = await courseRepository.getAll();
            const select = DOM.$('question-course');
            select.innerHTML = '<option value="">Select Course</option>' +
                courses.map(course => `<option value="${course.id}">${course.name}</option>`).join('');
        } catch (error) {
            this.showNotification('Failed to load courses', 'error');
        }
    }

    clearQuestionForm() {
        DOM.$('question-text').value = '';
        DOM.$('question-points').value = '10';
        DOM.$('question-type').value = 'multiple_choice';
        
        // Clear multiple choice options
        const options = DOM.$('options-container').querySelectorAll('input');
        options.forEach(input => input.value = '');
        DOM.$('correct-answer-index').value = '';
        
        // Clear true/false options
        const trueFalseRadios = document.querySelectorAll('input[name="true-false-answer"]');
        trueFalseRadios.forEach(radio => radio.checked = false);
        
        // Clear short answer options
        DOM.$('sample-answers').value = '';
        DOM.$('case-sensitive').checked = false;
        
        // Clear essay options
        DOM.$('word-limit').value = '';
        DOM.$('rubric').value = '';
        
        // Show default (multiple choice) options and set required attributes
        this.toggleQuestionTypeOptions('multiple_choice');
    }

    async saveQuestion() {
        try {
            const courseId = DOM.$('question-course').value;
            const questionText = DOM.$('question-text').value.trim();
            const questionType = DOM.$('question-type').value;
            const points = parseInt(DOM.$('question-points').value);
            
            if (!courseId || !questionText) {
                this.showNotification('Please fill all required fields', 'error');
                return;
            }

            let questionData = {};
            
            // Build question data based on type
            switch (questionType) {
                case 'multiple_choice':
                    const options = Array.from(DOM.$('options-container').querySelectorAll('input'))
                        .map(input => input.value.trim())
                        .filter(option => option);
                    const correctAnswerIndex = parseInt(DOM.$('correct-answer-index').value);
                    
                    if (options.length < 2) {
                        this.showNotification('Multiple choice questions need at least 2 options', 'error');
                        return;
                    }
                    
                    if (isNaN(correctAnswerIndex) || correctAnswerIndex < 0 || correctAnswerIndex >= options.length) {
                        this.showNotification('Please select a valid correct answer', 'error');
                        return;
                    }
                    
                    questionData = {
                        options: options,
                        correct_answer: correctAnswerIndex
                    };
                    break;
                    
                case 'true_false':
                    const trueFalseAnswer = document.querySelector('input[name="true-false-answer"]:checked');
                    if (!trueFalseAnswer) {
                        this.showNotification('Please select the correct answer for true/false question', 'error');
                        return;
                    }
                    
                    questionData = {
                        correct_answer: trueFalseAnswer.value === 'true'
                    };
                    break;
                    
                case 'short_answer':
                    const sampleAnswers = DOM.$('sample-answers').value.trim();
                    const caseSensitive = DOM.$('case-sensitive').checked;
                    
                    questionData = {
                        sample_answers: sampleAnswers ? sampleAnswers.split('\n').map(a => a.trim()).filter(a => a) : [],
                        case_sensitive: caseSensitive
                    };
                    break;
                    
                case 'essay':
                    const wordLimit = DOM.$('word-limit').value ? parseInt(DOM.$('word-limit').value) : null;
                    const rubric = DOM.$('rubric').value.trim();
                    
                    questionData = {};
                    if (wordLimit) questionData.word_limit = wordLimit;
                    if (rubric) questionData.rubric = rubric;
                    break;
                    
                case 'drawing':
                    questionData = {
                        canvas_width: 600,
                        canvas_height: 400
                    };
                    break;
            }

            const { questionRepository } = await import('./services/repositories.js');
            await questionRepository.create({
                course_id: courseId,
                type: questionType,
                question_text: questionText,
                question_data: questionData,
                max_score: points
            });

            DOM.hide(DOM.$('question-form'));
            this.loadQuestionsData();
            this.showNotification('Question created successfully', 'success');
        } catch (error) {
            this.showNotification(error.message, 'error');
        }
    }

    async loadQuestionsData() {
        try {
            const { questionRepository } = await import('./services/repositories.js');
            const questions = await questionRepository.getAll();
            const courses = await courseRepository.getAll();
            const container = DOM.$('questions-list');
            
            if (questions.length === 0) {
                container.innerHTML = '<p class="text-gray-500">No questions found. Create your first question!</p>';
                return;
            }

            container.innerHTML = questions.map(question => {
                const course = courses.find(c => c.id === question.course_id);
                let questionDetails = '';
                
                // Format question details based on type
                switch (question.type) {
                    case 'multiple_choice':
                        const options = question.question_data.options || [];
                        const correctIndex = question.question_data.correct_answer;
                        questionDetails = `
                            <div class="text-sm text-gray-600 mb-2">
                                Options: ${options.join(', ')}
                            </div>
                            <div class="text-sm text-gray-500">
                                Correct: ${options[correctIndex] || 'N/A'} | Points: ${question.max_score}
                            </div>
                        `;
                        break;
                        
                    case 'true_false':
                        questionDetails = `
                            <div class="text-sm text-gray-500">
                                Correct Answer: ${question.question_data.correct_answer ? 'True' : 'False'} | Points: ${question.max_score}
                            </div>
                        `;
                        break;
                        
                    case 'short_answer':
                        const sampleAnswers = question.question_data.sample_answers || [];
                        const caseSensitive = question.question_data.case_sensitive ? 'Yes' : 'No';
                        questionDetails = `
                            <div class="text-sm text-gray-600 mb-2">
                                ${sampleAnswers.length > 0 ? `Sample answers: ${sampleAnswers.join(', ')}` : 'No sample answers provided'}
                            </div>
                            <div class="text-sm text-gray-500">
                                Case sensitive: ${caseSensitive} | Points: ${question.max_score}
                            </div>
                        `;
                        break;
                        
                    case 'essay':
                        const wordLimit = question.question_data.word_limit;
                        const hasRubric = question.question_data.rubric ? 'Yes' : 'No';
                        questionDetails = `
                            <div class="text-sm text-gray-600 mb-2">
                                ${wordLimit ? `Word limit: ${wordLimit}` : 'No word limit'}
                            </div>
                            <div class="text-sm text-gray-500">
                                Rubric provided: ${hasRubric} | Points: ${question.max_score}
                            </div>
                        `;
                        break;
                }
                
                return `
                    <div class="bg-white p-4 rounded-lg shadow border">
                        <div class="flex justify-between items-start">
                            <div class="flex-1">
                                <div class="flex items-center gap-2 mb-1">
                                    <span class="text-sm text-blue-600">${course?.name || 'Unknown Course'}</span>
                                    <span class="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded">${this.getQuestionTypeLabel(question.type)}</span>
                                </div>
                                <h3 class="text-lg font-semibold text-gray-800 mb-2 math-content">${question.question_text}</h3>
                                ${questionDetails}
                            </div>
                            <div class="flex space-x-2">
                                <button onclick="teacherController.deleteQuestion('${question.id}')" class="text-red-600 hover:text-red-800">Delete</button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
            
            // Render math equations after content is loaded
            if (window.renderMath) {
                setTimeout(() => window.renderMath(), 100);
            }
        } catch (error) {
            this.showNotification('Failed to load questions', 'error');
        }
    }

    renderDrawingCanvas(canvasId, answerData) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.error('Canvas not found:', canvasId);
            return;
        }
        
        const ctx = canvas.getContext('2d');
        
        try {
            console.log('Rendering drawing for canvas:', canvasId);
            console.log('Answer data:', answerData);
            
            const data = JSON.parse(answerData);
            const paths = data.paths || [];
            
            console.log('Paths to render:', paths.length);
            
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            if (paths.length === 0) {
                ctx.fillStyle = '#999';
                ctx.fillText('No drawing data', 10, 30);
                return;
            }
            
            paths.forEach((path, index) => {
                console.log(`Rendering path ${index}:`, path.points?.length, 'points');
                
                if (path.points && path.points.length >= 2) {
                    ctx.strokeStyle = path.color || '#000000';
                    ctx.lineWidth = path.size || 3;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    
                    ctx.beginPath();
                    ctx.moveTo(path.points[0].x, path.points[0].y);
                    
                    for (let i = 1; i < path.points.length; i++) {
                        ctx.lineTo(path.points[i].x, path.points[i].y);
                    }
                    
                    ctx.stroke();
                }
            });
            
            console.log('Drawing rendering complete');
            
        } catch (e) {
            console.error('Error rendering drawing:', e);
            ctx.fillStyle = '#ff0000';
            ctx.fillText('Error: ' + e.message, 10, 30);
        }
    }

    getQuestionTypeLabel(type) {
        const labels = {
            'multiple_choice': 'Multiple Choice',
            'true_false': 'True/False',
            'short_answer': 'Short Answer',
            'essay': 'Essay',
            'drawing': 'Drawing/Math'
        };
        return labels[type] || type;
    }

    setupTestHandlers() {
        DOM.$('add-test-btn')?.addEventListener('click', () => {
            DOM.show(DOM.$('test-form'));
            this.loadCoursesForTestSelect();
            this.loadQuestionsForTest();
            this.clearTestForm();
        });

        DOM.$('cancel-test-btn')?.addEventListener('click', () => {
            DOM.hide(DOM.$('test-form'));
        });

        DOM.$('test-form-element')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.saveTest();
        });
    }

    async loadCoursesForTestSelect() {
        try {
            const courses = await courseRepository.getAll();
            const select = DOM.$('test-course');
            select.innerHTML = '<option value="">Select Course</option>' +
                courses.map(course => `<option value="${course.id}">${course.name}</option>`).join('');
        } catch (error) {
            this.showNotification('Failed to load courses', 'error');
        }
    }

    async loadQuestionsForTest() {
        try {
            const { questionRepository } = await import('./services/repositories.js');
            const questions = await questionRepository.getAll();
            const courses = await courseRepository.getAll();
            const container = DOM.$('questions-selector');
            
            if (questions.length === 0) {
                container.innerHTML = '<p class="text-gray-500">No questions available. Create questions first.</p>';
                return;
            }

            container.innerHTML = questions.map(question => {
                const course = courses.find(c => c.id === question.course_id);
                return `
                    <label class="flex items-start p-2 hover:bg-gray-50 rounded">
                        <input type="checkbox" value="${question.id}" class="mt-1 mr-3">
                        <div class="flex-1">
                            <div class="flex items-center gap-2 mb-1">
                                <span class="text-sm text-blue-600">${course?.name || 'Unknown Course'}</span>
                                <span class="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded">${this.getQuestionTypeLabel(question.type)}</span>
                            </div>
                            <div class="text-sm text-gray-800">${question.question_text}</div>
                            <div class="text-xs text-gray-500">${question.max_score} points</div>
                        </div>
                    </label>
                `;
            }).join('');
        } catch (error) {
            this.showNotification('Failed to load questions', 'error');
        }
    }

    clearTestForm() {
        DOM.$('test-course').value = '';
        DOM.$('test-name').value = '';
        DOM.$('test-description').value = '';
        DOM.$('test-time-limit').value = '0';
    }

    async saveTest() {
        try {
            const courseId = DOM.$('test-course').value;
            const name = DOM.$('test-name').value.trim();
            const description = DOM.$('test-description').value.trim();
            const timeLimit = parseInt(DOM.$('test-time-limit').value) || null;
            
            const selectedQuestions = Array.from(DOM.$('questions-selector').querySelectorAll('input:checked'))
                .map(input => input.value);

            if (!courseId || !name || selectedQuestions.length === 0) {
                this.showNotification('Please select course, provide test name and select at least one question', 'error');
                return;
            }

            const { testRepository, questionRepository } = await import('./services/repositories.js');
            const questions = await questionRepository.getByIds(selectedQuestions);
            
            await testRepository.create({
                course_id: courseId,
                name,
                description,
                time_limit: timeLimit,
                questions,
                total_max_score: questions.reduce((sum, q) => sum + q.max_score, 0),
                status: 'draft'
            });

            DOM.hide(DOM.$('test-form'));
            this.loadTestsData();
            this.showNotification('Test created successfully', 'success');
        } catch (error) {
            this.showNotification(error.message, 'error');
        }
    }

    async loadTestsData() {
        try {
            const { testRepository } = await import('./services/repositories.js');
            const tests = await testRepository.getAll();
            const container = DOM.$('tests-list');
            
            if (tests.length === 0) {
                container.innerHTML = '<p class="text-gray-500">No tests found. Create your first test!</p>';
                return;
            }

            container.innerHTML = tests.map(test => `
                <div class="bg-white p-4 rounded-lg shadow border">
                    <div class="flex justify-between items-start">
                        <div class="flex-1">
                            <h3 class="text-lg font-semibold text-gray-800">${test.name}</h3>
                            <p class="text-gray-600 mt-1">${test.description || 'No description'}</p>
                            <div class="text-sm text-gray-500 mt-2">
                                Questions: ${test.questions.length} | 
                                Max Score: ${test.total_max_score} | 
                                ${test.time_limit ? `Time Limit: ${test.time_limit} min` : 'No time limit'} |
                                Status: ${test.status}
                            </div>
                        </div>
                        <div class="flex space-x-2">
                            <button onclick="teacherController.toggleTestStatus('${test.id}')" 
                                    class="text-blue-600 hover:text-blue-800">
                                ${test.status === 'published' ? 'Unpublish' : 'Publish'}
                            </button>
                            <button onclick="teacherController.deleteTest('${test.id}')" class="text-red-600 hover:text-red-800">Delete</button>
                        </div>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            this.showNotification('Failed to load tests', 'error');
        }
    }

    setupResultsHandlers() {
        DOM.$('refresh-results-btn')?.addEventListener('click', () => {
            this.loadResultsData();
        });

        DOM.$('results-filter')?.addEventListener('change', () => {
            this.loadResultsData();
        });
    }

    async loadResultsData() {
        try {
            const { testResultRepository } = await import('./services/repositories.js');
            const results = await testResultRepository.getAll();
            const filter = DOM.$('results-filter').value;
            const container = DOM.$('results-list');
            
            const filteredResults = filter === 'all' ? results : results.filter(r => r.status === filter);
            
            if (filteredResults.length === 0) {
                container.innerHTML = '<p class="text-gray-500">No results found.</p>';
                return;
            }

            container.innerHTML = filteredResults.map(result => `
                <div class="bg-white p-4 rounded-lg shadow border">
                    <div class="flex justify-between items-start">
                        <div class="flex-1">
                            <h3 class="text-lg font-semibold text-gray-800">${result.student_name}</h3>
                            <div class="text-sm text-gray-600 mt-1">
                                Completed: ${new Date(result.completed_at).toLocaleString()}
                            </div>
                            <div class="text-sm text-gray-500 mt-1">
                                Duration: ${Math.floor(result.duration_seconds / 60)}m ${result.duration_seconds % 60}s |
                                Status: ${result.status}
                            </div>
                            ${result.status === 'scored' ? `
                                <div class="text-lg font-semibold mt-2 ${result.percentage >= 70 ? 'text-green-600' : result.percentage >= 50 ? 'text-yellow-600' : 'text-red-600'}">
                                    Score: ${result.total_score}/${result.total_max_score} (${result.percentage}%)
                                </div>
                            ` : ''}
                        </div>
                        <div class="flex space-x-2">
                            ${result.status === 'submitted' ? `
                                <button onclick="teacherController.scoreResult('${result.id}')" class="text-blue-600 hover:text-blue-800">Score</button>
                            ` : ''}
                            <button onclick="teacherController.viewResultDetails('${result.id}')" class="text-green-600 hover:text-green-800">View</button>
                        </div>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            this.showNotification('Failed to load results', 'error');
        }
    }

    async deleteQuestion(id) {
        if (confirm('Are you sure you want to delete this question?')) {
            try {
                const { questionRepository } = await import('./services/repositories.js');
                await questionRepository.delete(id);
                this.loadQuestionsData();
                this.showNotification('Question deleted successfully', 'success');
            } catch (error) {
                this.showNotification('Failed to delete question', 'error');
            }
        }
    }

    async toggleTestStatus(id) {
        try {
            const { testRepository } = await import('./services/repositories.js');
            const test = await testRepository.getById(id);
            const newStatus = test.status === 'published' ? 'draft' : 'published';
            await testRepository.update(id, { status: newStatus });
            this.loadTestsData();
            this.showNotification(`Test ${newStatus} successfully`, 'success');
        } catch (error) {
            this.showNotification('Failed to update test status', 'error');
        }
    }

    async deleteTest(id) {
        if (confirm('Are you sure you want to delete this test?')) {
            try {
                const { testRepository } = await import('./services/repositories.js');
                await testRepository.delete(id);
                this.loadTestsData();
                this.showNotification('Test deleted successfully', 'success');
            } catch (error) {
                this.showNotification('Failed to delete test', 'error');
            }
        }
    }

    async scoreResult(id) {
        try {
            const { testResultRepository, testRepository, questionRepository } = await import('./services/repositories.js');
            const result = await testResultRepository.getById(id);
            const test = await testRepository.getById(result.test_id);
            
            let totalScore = 0;
            let totalMaxScore = 0;
            
            for (const question of test.questions) {
                totalMaxScore += question.max_score;
                const studentAnswer = result.answers[question.id];
                
                // Auto-score only multiple choice and true/false questions
                if (question.type === 'multiple_choice' || question.type === 'true_false') {
                    if (studentAnswer !== undefined && studentAnswer === question.question_data.correct_answer) {
                        totalScore += question.max_score;
                    }
                }
                // Short answer and essay questions need manual scoring
            }
            
            const percentage = Math.round((totalScore / totalMaxScore) * 100);
            
            await testResultRepository.update(id, {
                total_score: totalScore,
                total_max_score: totalMaxScore,
                percentage,
                status: 'scored'
            });
            
            this.loadResultsData();
            this.showNotification('Result scored successfully', 'success');
        } catch (error) {
            this.showNotification('Failed to score result', 'error');
        }
    }

    async viewResultDetails(id) {
        try {
            const { testResultRepository, testRepository, questionRepository } = await import('./services/repositories.js');
            const result = await testResultRepository.getById(id);
            const test = await testRepository.getById(result.test_id);
            const questions = await questionRepository.getByIds(test.questions.map(q => q.question_id || q.id));
            
            const content = DOM.$('content');
            content.innerHTML = `
                <div class="mb-6">
                    <div class="flex justify-between items-center mb-4">
                        <h2 class="text-2xl font-bold text-gray-800">Test Result Details</h2>
                        <button onclick="teacherController.showSection('results')" class="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600">
                            Back to Results
                        </button>
                    </div>
                    
                    <div class="bg-white p-6 rounded-lg shadow border mb-6">
                        <h3 class="text-lg font-semibold mb-4">Student Information</h3>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div><strong>Student:</strong> ${result.student_name}</div>
                            <div><strong>Test:</strong> ${test.name}</div>
                            <div><strong>Completed:</strong> ${new Date(result.completed_at).toLocaleString()}</div>
                            <div><strong>Status:</strong> ${result.status}</div>
                            ${result.total_score !== null ? `
                                <div><strong>Score:</strong> ${result.total_score}/${result.total_max_score} (${result.percentage}%)</div>
                            ` : ''}
                        </div>
                    </div>
                    
                    <div class="space-y-6">
                        ${this.renderAnswerDetails(questions, result.answers)}
                    </div>
                </div>
            `;
            
            // Render math equations
            if (window.renderMath) {
                setTimeout(() => window.renderMath(), 100);
            }
            
        } catch (error) {
            this.showNotification('Failed to load result details', 'error');
        }
    }

    renderAnswerDetails(questions, answers) {
        return questions.map((question, index) => {
            const answer = answers[question.id];
            let answerDisplay = '';
            
            switch (question.type) {
                case 'multiple_choice':
                    const options = question.question_data.options || [];
                    const selectedOption = options[answer];
                    const correctOption = options[question.question_data.correct_answer];
                    const isCorrect = answer === question.question_data.correct_answer;
                    
                    answerDisplay = `
                        <div class="mb-2">
                            <strong>Student Answer:</strong> 
                            <span class="${isCorrect ? 'text-green-600' : 'text-red-600'}">
                                ${selectedOption || 'No answer'}
                            </span>
                        </div>
                        <div class="mb-2">
                            <strong>Correct Answer:</strong> 
                            <span class="text-green-600">${correctOption}</span>
                        </div>
                        <div class="text-sm text-gray-600">
                            Options: ${options.join(', ')}
                        </div>
                    `;
                    break;
                    
                case 'true_false':
                    const isCorrectTF = answer === question.question_data.correct_answer;
                    answerDisplay = `
                        <div class="mb-2">
                            <strong>Student Answer:</strong> 
                            <span class="${isCorrectTF ? 'text-green-600' : 'text-red-600'}">
                                ${answer === true ? 'True' : answer === false ? 'False' : 'No answer'}
                            </span>
                        </div>
                        <div class="mb-2">
                            <strong>Correct Answer:</strong> 
                            <span class="text-green-600">${question.question_data.correct_answer ? 'True' : 'False'}</span>
                        </div>
                    `;
                    break;
                    
                case 'short_answer':
                    const sampleAnswers = question.question_data.sample_answers || [];
                    answerDisplay = `
                        <div class="mb-2">
                            <strong>Student Answer:</strong> 
                            <div class="p-2 bg-gray-50 border rounded">${answer || 'No answer'}</div>
                        </div>
                        ${sampleAnswers.length > 0 ? `
                            <div class="mb-2">
                                <strong>Sample Answers:</strong> 
                                <div class="text-sm text-gray-600">${sampleAnswers.join(', ')}</div>
                            </div>
                        ` : ''}
                    `;
                    break;
                    
                case 'essay':
                    answerDisplay = `
                        <div class="mb-2">
                            <strong>Student Answer:</strong> 
                            <div class="p-3 bg-gray-50 border rounded whitespace-pre-wrap">${answer || 'No answer'}</div>
                        </div>
                        ${question.question_data.rubric ? `
                            <div class="mb-2">
                                <strong>Grading Rubric:</strong> 
                                <div class="text-sm text-gray-600 p-2 bg-blue-50 border rounded">${question.question_data.rubric}</div>
                            </div>
                        ` : ''}
                    `;
                    break;
                    
                case 'drawing':
                    const canvasId = `result-canvas-${question.id}`;
                    answerDisplay = `
                        <div class="mb-2">
                            <strong>Student Drawing:</strong> 
                            ${answer ? `
                                <div class="mt-2">
                                    <canvas id="${canvasId}" class="border rounded bg-white" width="600" height="400"></canvas>
                                </div>
                            ` : '<div class="p-2 bg-gray-50 border rounded text-gray-500">No drawing submitted</div>'}
                        </div>
                    `;
                    
                    // Store the drawing data to render after DOM update
                    if (answer) {
                        setTimeout(() => {
                            this.renderDrawingCanvas(canvasId, answer);
                        }, 200);
                    }
                    break;
                    
                default:
                    answerDisplay = `
                        <div class="mb-2">
                            <strong>Answer:</strong> ${answer || 'No answer'}
                        </div>
                    `;
            }
            
            return `
                <div class="bg-white p-6 rounded-lg shadow border">
                    <div class="mb-4">
                        <h4 class="text-lg font-semibold text-gray-800 mb-2">
                            Question ${index + 1} 
                            <span class="text-sm bg-gray-200 text-gray-700 px-2 py-1 rounded ml-2">${this.getQuestionTypeLabel(question.type)}</span>
                        </h4>
                        <p class="text-gray-700 math-content">${question.question_text}</p>
                    </div>
                    
                    ${answerDisplay}
                    
                    <div class="mt-4 pt-4 border-t">
                        <div class="text-sm text-gray-500">
                            Max Score: ${question.max_score} points
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    async editCourse(id) {
        try {
            const course = await courseRepository.getById(id);
            if (course) {
                DOM.$('course-name').value = course.name;
                DOM.$('course-description').value = course.description || '';
                DOM.show(DOM.$('course-form'));
                
                // Update save handler for editing
                const saveBtn = DOM.$('save-course-btn');
                saveBtn.onclick = async () => {
                    try {
                        const name = DOM.$('course-name').value.trim();
                        const description = DOM.$('course-description').value.trim();
                        
                        await courseRepository.update(id, { name, description });
                        DOM.hide(DOM.$('course-form'));
                        this.loadCourses();
                        this.showNotification('Course updated successfully', 'success');
                    } catch (error) {
                        this.showNotification(error.message, 'error');
                    }
                };
            }
        } catch (error) {
            this.showNotification('Failed to load course', 'error');
        }
    }

    async deleteCourse(id) {
        if (confirm('Are you sure you want to delete this course?')) {
            try {
                await courseRepository.delete(id);
                this.loadCourses();
                this.showNotification('Course deleted successfully', 'success');
            } catch (error) {
                this.showNotification('Failed to delete course', 'error');
            }
        }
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
                <span class="ml-2 text-blue-200">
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

// Initialize teacher controller when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.teacherController = new TeacherController();
});
